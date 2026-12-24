// TNR Athletics · le gardien. Avec du réseau, le téléphone prend toujours la dernière version en ligne ; sa réserve sert quand le
// réseau est coupé, trop lent ou que le serveur est en panne. Les données (Supabase) ne passent jamais par ici.
const CACHE = 'recup-v237';
const SHELL = ['./index.html', './manifest.webmanifest', './icon-192.png', './icon-256.png', './splash-512.png', './apple-touch-icon.png'];
const LIB = new URL('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js', self.location.href).href;   // la même adresse que dans build.ps1
const ROOT = new URL('./', self.location.href).pathname;

// Une page ouverte avec la réserve prend aussi ses fichiers dans la réserve : jamais deux versions mélangées.
const HORS = new Set();
// Un programme (.js) se prend avec son numéro exact ; une image, quel que soit son numéro.
const garde = async (k, tout) => { const c = await caches.open(CACHE); return (await c.match(k)) || (tout || !/\.js(\?|$)/.test(k.url || k) ? c.match(k, {ignoreSearch: true}) : undefined); };
// Ranger un fichier, seulement s'il a changé. La page n'entre dans la réserve qu'avec son propre supabase-db.js : elle s'ouvrira entière, même sans réseau.
async function range(key, r) {
  const c = await caches.open(CACHE), old = await c.match(key), tag = r.headers.get('etag'); if (tag && old?.headers.get('etag') === tag) return;
  if (key === './index.html') { const m = (await r.clone().text()).match(/supabase-db\.js\?v=\d+/); if (m && !(await c.match('./' + m[0]))) await c.add(new Request('./' + m[0], {cache: 'no-cache'})); }
  await c.put(key, r);
}

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE); await c.addAll(SHELL.slice(1).map(u => new Request(u, {cache: 'no-cache'})));
    const r = await fetch('./index.html', {cache: 'no-cache'}); if (!r.ok) throw new Error('index.html ' + r.status); await range('./index.html', r);
    await c.add(LIB).catch(() => {});
  })());
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('recup-') && k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  // A My Jump export shared to the app (manifest share_target): keep the file, then open the app to import it.
  if (e.request.method === 'POST' && url.origin === location.origin && url.pathname.endsWith('/share-jump')) {
    e.respondWith((async () => {
      try {
        const fd = await e.request.formData(), f = fd.get('file');
        const txt = f && typeof f !== 'string' ? await f.text() : String(fd.get('text') || '');
        await (await caches.open('jump-share')).put('./jump-share.txt', new Response(txt));
      } catch (err) {}
      return Response.redirect('./?jumpshare=1', 303);
    })());
    return;
  }
  if (e.request.method !== 'GET') return;
  if (e.request.url === LIB) { e.respondWith(garde(LIB).then(r => r || fetch(e.request))); return; }   // son numéro est dans l'adresse : elle ne change jamais
  // Seulement les fichiers de l'appli : les autres pages du site (labo/, essais…) ne prennent jamais sa place.
  if (url.origin !== location.origin || !url.pathname.startsWith(ROOT) || url.pathname.slice(ROOT.length).includes('/')) return;
  if (url.pathname.slice(ROOT.length) === 'sw.js') return;   // la question « une nouvelle version ? » va toujours en ligne, jamais dans la réserve
  const page = e.request.mode === 'navigate'; if (page && !['', 'index.html'].includes(url.pathname.slice(ROOT.length))) return;
  const key = page ? './index.html' : e.request;
  e.respondWith((async () => {
    if (!page && HORS.has(e.clientId)) { const g = await garde(key); if (g) return g; }
    const net = fetch(e.request, {cache: 'no-cache'});
    e.waitUntil(net.then(r => { if (r.ok) return range(key, r.clone()); }).catch(() => {}));
    // Trois secondes sans réponse, réseau coupé ou serveur en panne : la version gardée s'ouvre, la neuve finit d'arriver derrière.
    const r = await Promise.race([net.catch(() => null), new Promise(ok => setTimeout(ok, 3000))]);
    if (r?.ok) return r;
    const g = await garde(key); if (g) { if (page) HORS.add(e.resultingClientId); return g; }
    const n = r || await net.catch(() => null); return n?.ok ? n : (await garde(key, true)) || n || Response.error();
  })());
});
// The 9 h and 20 h summaries (sent by the Supabase function `notify`): show them, and open the app when touched.
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch (err) { d = {body: e.data ? e.data.text() : ''}; }
  // Grande icône = l'icône de l'appli ; petite icône de la barre d'état = « TNR » blanc (Android n'en garde que la forme) ;
  // image = la bannière du matin ou du soir ; un bouton qui ouvre directement le questionnaire.
  const abs = u => new URL(u, self.registration.scope).href;
  e.waitUntil(self.registration.showNotification(d.title || 'TNR Athletics', {body: d.body || '', tag: d.tag || 'tnr', renotify: true,
    icon: abs('icon-192.png?v=tnr'), badge: abs('notif-badge.png?v=1'), ...(d.image ? {image: abs(d.image)} : {}),
    ...(d.action ? {actions: [{action: 'open', title: d.action}]} : {}), vibrate: [80, 40, 80], data: {url: d.url || './'}}));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(list => {
    const w = list.find(c => c.url.startsWith(self.registration.scope));
    if (w) { try { w.postMessage({open: e.notification.data?.url || './'}); } catch (err) {} return w.focus(); }
    return self.clients.openWindow(e.notification.data?.url || './');
  }));
});
