'use strict';
/* TNR Boîtes · hors ligne : le réseau d'abord, la copie si le réseau manque. Les bibliothèques versionnées
   (Supabase, MediaPipe et son modèle de 30 Mo) restent en cache pour ne pas les retélécharger. Supabase lui-même
   (les données) ne passe jamais par ce cache. */
const CACHE = 'boites-v1', LIB = 'boites-lib-1';
const JS = ['core', 'body', 'calc', 'bilan', 'quest', 'terrain', 'video', 'assiette', 'recup', 'corb', 'test', 'boot'].map(f => `b-${f}.js?v=1`);
const SHELL = ['./', 'b.css?v=1', ...JS, 'b.webmanifest', 'icon-192.png', 'wu.json?v=1', '../../supabase-db.js?v=68'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('boites-') && k !== CACHE && k !== LIB) await caches.delete(k);
  await self.clients.claim();
})()));
const LONG = /(^|\.)cdn\.jsdelivr\.net$|(^|\.)storage\.googleapis\.com$/;
const keep = (name, req, res) => { if (res && res.ok) { const c = res.clone(); caches.open(name).then(x => x.put(req, c)).catch(() => {}); } return res; };
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (LONG.test(u.hostname)) { e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => keep(LIB, r, res)))); return; }
  if (u.origin !== location.origin) return;
  const mine = u.pathname.includes('/labo/boites/') || u.pathname.endsWith('/supabase-db.js') || u.pathname.endsWith('/icon-192.png');
  if (!mine) return;
  e.respondWith(fetch(r).then(res => keep(CACHE, r, res)).catch(async () =>
    (await caches.match(r)) || (await caches.match(r, {ignoreSearch: true})) || (r.mode === 'navigate' ? (await caches.match('./')) : undefined) || Response.error()));
});
