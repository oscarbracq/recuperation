// TNR copy · le gardien. L'appli s'ouvre toujours avec ce que le téléphone garde déjà : pas d'attente du réseau, pas de mélange
// de deux versions. Une nouvelle version se prépare derrière, dans sa propre réserve, avec une fiche posée en dernier (PRETE) :
// la page qui s'ouvre est toujours celle de la version la plus récente rangée en entier, quel que soit le gardien en service.
// Les données (Supabase) ne passent jamais par ici : l'appli les lit en direct et garde sa propre copie.
const CACHE = 'copy-@@VER@@', INDEX = '@@INDEX@@', FILES = ['@@FILES@@'];
const MOI = '@@MOI@@', PRETE = new URL('./prete.json', self.location.href).href;
const ROOT = new URL('./', self.location.href).pathname, EMPREINTE = /\.[0-9a-f]{10}\.(js|css|html)$/, FIXE = u => EMPREINTE.test(u) || /^http/.test(u);
const abs = u => new URL(u, self.location.href).href, MIENS = new Map(FILES.map(u => [abs(u), u]));
const mine = async () => (await caches.keys()).filter(k => k.startsWith('copy-') && k !== CACHE);
const fiche = async k => { const p = await (await caches.open(k)).match(PRETE); return p ? p.json() : null; };
// La page à ouvrir : celle de la version la plus récente rangée en entier.
async function entree() {
  const L = await mine(); let m = L.length ? await fiche(CACHE) : null, ou = CACHE;
  for (const k of L) { const f = await fiche(k); if (f && (!m || f.t > m.t)) { m = f; ou = k; } }
  return (m && ou !== CACHE && await (await caches.open(ou)).match(abs(m.i))) || (await caches.open(CACHE)).match(abs(INDEX));
}
// Les réserves plus anciennes que la sienne s'effacent. Une réserve sans fiche est peut-être celle d'une version qui se prépare : on n'y touche alors pas.
async function menage() {
  const t = (await fiche(CACHE))?.t || Infinity;
  for (const k of await mine()) { const f = await fiche(k); if (f ? f.t < t : !self.registration.installing && !self.registration.waiting) await caches.delete(k); }
}

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE), old = await mine();
  await Promise.all(FILES.map(async u => {
    if (FIXE(u) && await c.match(abs(u))) return;   // préparation coupée en route (réseau perdu, appli fermée) : ce qui est déjà rangé ne se reprend pas
    // Un fichier dont le nom porte son empreinte n'a pas changé : on le reprend de la version d'avant, sans rien télécharger.
    if (FIXE(u)) for (const k of old) { const r = await (await caches.open(k)).match(abs(u)); if (r) return c.put(abs(u), r); }
    const r = await fetch(abs(u), FIXE(u) ? {} : {cache: 'reload'}); if (!r.ok) throw new Error(u + ' ' + r.status);
    return c.put(abs(u), r);
  }));
  await c.put(PRETE, new Response(JSON.stringify({t: Date.now(), i: INDEX, m: MOI})));
})()));
// Le ménage se fait quand la page le demande, une dizaine de secondes après l'ouverture : effacer prend une seconde au téléphone, et l'ouverture attendrait.
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('message', e => { if (e.data === 'maj') self.skipWaiting(); if (e.data === 'menage') e.waitUntil(menage().catch(() => {})); });

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url), chez = u.origin === location.origin && u.pathname.startsWith(ROOT);
  // Un fichier My Jump (ou une assiette) partagé vers l'appli : on le garde, puis on ouvre l'appli pour le lire.
  if (r.method === 'POST' && chez && u.pathname.endsWith('/share-jump')) {
    e.respondWith((async () => {
      try { const fd = await r.formData(), f = fd.get('file'), txt = f && typeof f !== 'string' ? await f.text() : String(fd.get('text') || '');
        await (await caches.open('jump-share')).put('./jump-share.txt', new Response(txt)); } catch (err) { /* rien à lire */ }
      return Response.redirect('./?jumpshare=1', 303);
    })());
    return;
  }
  if (r.method !== 'GET') return;
  u.search = ''; u.hash = '';
  const page = r.mode === 'navigate' && chez, k = page ? abs(INDEX) : MIENS.has(u.href) ? u.href : MIENS.has(r.url) ? r.url : chez && EMPREINTE.test(u.href) ? u.href : null;
  if (!k) return;                                   // tout le reste (données, sw.js…) va droit au réseau
  e.respondWith((async () => {
    // Un fichier dont le nom porte son empreinte est bon, quelle que soit la réserve où il se trouve.
    const c = await caches.open(CACHE), hit = page ? await entree() : await c.match(k) || (EMPREINTE.test(k) ? await caches.match(k) : null); if (hit) return hit;
    // Réserve vidée par le téléphone : elle se refait. Et si cette version n'est plus en ligne, on ouvre celle qui y est.
    const x = await fetch(k).catch(() => null); if (x?.ok) { if (page || MIENS.has(k)) c.put(k, x.clone()).catch(() => {}); return x; }
    return page ? fetch(abs('index.html'), {cache: 'reload'}) : x || Response.error();
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(L => {
    const w = L.find(c => c.url.startsWith(self.registration.scope));
    if (w) { try { w.postMessage({open: e.notification.data?.url || './'}); } catch (err) { /* rien */ } return w.focus(); }
    return self.clients.openWindow(e.notification.data?.url || './');
  }));
});
