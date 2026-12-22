// TNR Athletics â€” offline fallback only. Every same-origin file is network-first, so the phone
// always runs one consistent version when online; the cache only serves when there is no network.
// Supabase data is never cached here: the app reads it live.
const CACHE = 'recup-v235';
const SHELL = ['./', './index.html', './supabase-db.js', './manifest.webmanifest', './icon-192.png', './icon-256.png', './splash-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== 'jump-share' && !/^(fam|boites|corbeille|tnr2)-/.test(k)).map(k => caches.delete(k)))));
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
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // The LABO test version (labo/) is never cached: it can never take the place of the real app offline.
  if (url.pathname.includes('/labo/')) return;
  const key = e.request.mode === 'navigate' ? './index.html' : e.request;
  e.respondWith(fetch(e.request, {cache: 'no-cache'})
    .then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(key, copy)); return r; })
    .catch(() => caches.match(key)));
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
