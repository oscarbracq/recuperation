// TNR Athletics · le gardien. Fabriqué par labo/build-leger.py à partir de labo/leger/gardien.js : c'est là-bas qu'il se change.
// Dans sw.js, on ne touche qu'au numéro de version, avant de reconstruire.
// L'appli s'ouvre toujours avec ce que le téléphone garde déjà : pas d'attente du réseau, jamais deux versions mélangées. Une nouvelle
// version se prépare derrière, dans sa propre réserve, avec une fiche posée en dernier (PRETE) : la page qui s'ouvre est toujours celle
// de la version la plus récente rangée en entier, quel que soit le gardien en service.
// Les données (Supabase) ne passent jamais par ici : l'appli les lit en direct et garde sa propre copie.
const CACHE = 'recup-v252-b574fe7857', INDEX = 'index.adbfb46997.html', FILES = ["index.adbfb46997.html", "app.8c8d0b2e31.css", "db.99860615a6.js", "app.09fa67be9f.js", "en.2dfd52b5c2.js", "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js", "manifest.webmanifest", "icon-192.png", "icon-256.png", "apple-touch-icon.png"];
const MOI = '7edfac8905', PRETE = new URL('./prete.json', self.location.href).href;
const ROOT = new URL('./', self.location.href).pathname, EMPREINTE = /\.[0-9a-f]{10}\.(js|css|html)$/, FIXE = u => EMPREINTE.test(u) || /^http/.test(u);
const abs = u => new URL(u, self.location.href).href, MIENS = new Map(FILES.map(u => [abs(u), u]));
const autres = async () => (await caches.keys()).filter(k => k.startsWith('recup-') && k !== CACHE);   // jamais celles des autres applis de la même adresse
const fiche = async k => { const p = await (await caches.open(k)).match(PRETE); return p ? p.json() : null; };
const bon = r => r?.ok ? r : null;                  // une page d'erreur rangée par un ancien gardien ne ressort jamais
// La page à ouvrir : celle de la version la plus récente rangée en entier.
async function entree() {
  const L = await autres(); let m = L.length ? await fiche(CACHE) : null, ou = CACHE;
  for (const k of L) { const f = await fiche(k); if (f && (!m || f.t > m.t)) { m = f; ou = k; } }
  return (m && ou !== CACHE && await (await caches.open(ou)).match(abs(m.i))) || (await caches.open(CACHE)).match(abs(INDEX));
}
// Range la version en entier, puis pose sa fiche.
async function range() {
  const c = await caches.open(CACHE), avant = await autres();
  await Promise.all(FILES.map(async u => {
    if (FIXE(u) && bon(await c.match(abs(u)))) return;   // préparation coupée en route (réseau perdu, appli fermée) : ce qui est déjà rangé ne se reprend pas
    // Un fichier dont le nom porte son empreinte n'a pas changé : on le reprend de la version d'avant, sans rien télécharger.
    if (FIXE(u)) for (const k of avant) { const r = bon(await (await caches.open(k)).match(abs(u))); if (r) return c.put(abs(u), r); }
    const r = await fetch(abs(u), FIXE(u) ? {} : {cache: 'reload'}); if (!r.ok) throw new Error(u + ' ' + r.status);
    return c.put(abs(u), r);
  }));
  await c.put(PRETE, new Response(JSON.stringify({t: Date.now(), i: INDEX, m: MOI})));
}
// Les réserves plus anciennes que la sienne s'effacent. Une réserve sans fiche est peut-être celle d'une version qui se prépare : on n'y touche alors pas.
async function menage() {
  const moi = await fiche(CACHE), occupe = self.registration.installing || self.registration.waiting;
  if (!moi && !occupe) return range();              // sa propre réserve a été vidée (par le téléphone, ou par le bouton d'une ancienne version) : elle se refait
  for (const k of await autres()) { const f = await fiche(k); if (f ? moi && f.t < moi.t : !occupe) await caches.delete(k); }
}

self.addEventListener('install', e => e.waitUntil((async () => {
  // Les gardiens d'avant la version 238 n'ont pas de fiche, et leurs pages ne savent pas demander la relève : elle est alors immédiate.
  const premier = !(await Promise.all((await autres()).map(fiche))).some(Boolean);
  await range(); if (premier) self.skipWaiting();
})()));
// Le ménage se fait quand la page le demande, une dizaine de secondes après l'ouverture : effacer prend une seconde au téléphone, et l'ouverture attendrait.
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('message', e => { if (e.data === 'maj') self.skipWaiting(); if (e.data === 'menage') e.waitUntil(menage().catch(() => {})); });

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url), chez = u.origin === location.origin && u.pathname.startsWith(ROOT);
  // Un fichier My Jump ou une vidéo partagés vers l'appli (manifest, share_target) : on le garde, puis on ouvre l'appli pour le lire.
  if (r.method === 'POST' && chez && u.pathname.endsWith('/share-jump')) {
    e.respondWith((async () => {
      let ou = './?jumpshare=1';
      try { const fd = await r.formData(), f = fd.get('file'), c = await caches.open('jump-share');
        if (f && typeof f !== 'string' && /^video\//.test(f.type)) { ou = './?videoshare=1'; await c.put('./video-share', new Response(f, {headers: {'content-type': f.type, 'x-nom': encodeURIComponent(f.name || ''), 'x-date': String(f.lastModified || 0)}})); }
        else await c.put('./jump-share.txt', new Response(f && typeof f !== 'string' ? await f.text() : String(fd.get('text') || '')));
      } catch (err) { /* rien à lire */ }
      return Response.redirect(ou, 303);
    })());
    return;
  }
  if (r.method !== 'GET') return;
  // Seulement la page de l'appli : les autres pages du même site (TNR Famille, coach, essais dans labo/) vont droit au réseau.
  const page = r.mode === 'navigate'; if (page && !(chez && ['', 'index.html'].includes(u.pathname.slice(ROOT.length)))) return;
  u.search = ''; u.hash = '';
  const k = page ? abs(INDEX) : MIENS.has(u.href) ? u.href : MIENS.has(r.url) ? r.url : chez && EMPREINTE.test(u.href) ? u.href : null;
  if (!k) return;                                   // tout le reste (données, sw.js, petites vidéos…) aussi
  e.respondWith((async () => {
    // Un fichier dont le nom porte son empreinte est bon, quelle que soit la réserve où il se trouve.
    const c = await caches.open(CACHE), hit = page ? await entree() : await c.match(k) || (EMPREINTE.test(k) ? bon(await caches.match(k)) : null); if (hit) return hit;
    // Réserve vidée par le téléphone : elle se refait. Et si cette version n'est plus en ligne, on ouvre celle qui y est.
    const x = await fetch(k).catch(() => null); if (x?.ok) { if (page || MIENS.has(k)) c.put(k, x.clone()).catch(() => {}); return x; }
    return page ? fetch(abs('index.html'), {cache: 'reload'}) : x || Response.error();
  })());
});
// Les rappels du matin et du soir (envoyés par la fonction Supabase « notify ») : les montrer, et ouvrir l'appli quand on les touche.
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch (err) { d = {body: e.data ? e.data.text() : ''}; }
  // Grande icône = l'icône de l'appli ; petite icône de la barre d'état = « TNR » blanc (Android n'en garde que la forme) ;
  // image = la bannière du matin ou du soir ; un bouton qui ouvre directement le questionnaire.
  const la = u => new URL(u, self.registration.scope).href;
  e.waitUntil(self.registration.showNotification(d.title || 'TNR Athletics', {body: d.body || '', tag: d.tag || 'tnr', renotify: true,
    icon: la('icon-192.png?v=tnr'), badge: la('notif-badge.png?v=1'), ...(d.image ? {image: la(d.image)} : {}),
    ...(d.action ? {actions: [{action: 'open', title: d.action}]} : {}), vibrate: [80, 40, 80], data: {url: d.url || './'}}));
});
// Une page endormie par le téléphone, ou bloquée, ne répond pas : on en ouvre alors une neuve. La demande est aussi rangée dans le téléphone :
// si la page se recharge en revenant (nouveau jour, nouvelle version), elle la retrouve (labo/one-ouvre.js).
const reveillee = w => new Promise(ok => { const c = new MessageChannel(), t = setTimeout(() => ok(false), 700); c.port1.onmessage = () => { clearTimeout(t); ok(true); }; try { w.postMessage({toc: 1}, [c.port2]); } catch (err) { clearTimeout(t); ok(false); } });
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = e.notification.data?.url || './', t = Date.now();
  e.waitUntil((async () => {
    try { await (await caches.open('tnr-ouvre')).put(abs('./demande.json'), new Response(JSON.stringify({u: url, t}))); } catch (err) { /* rien */ }
    // Seulement l'appli : une autre page du même site (TNR Famille, essais) ne saurait pas quoi en faire.
    const L = (await self.clients.matchAll({type: 'window', includeUncontrolled: true})).filter(c => { const u = new URL(c.url); return u.origin === location.origin && u.pathname.startsWith(ROOT) && ['', 'index.html'].includes(u.pathname.slice(ROOT.length)); });
    const w = L.find(c => c.focused) || L.find(c => c.visibilityState === 'visible') || L[0];
    if (w && await reveillee(w)) try { await w.focus(); w.postMessage({open: url, t}); return; } catch (err) { /* une neuve, alors */ }
    return self.clients.openWindow(url);
  })());
});
