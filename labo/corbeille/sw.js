'use strict';
/* TNR Corbeille · hors ligne : le réseau d'abord, la copie si le réseau manque (les fichiers viennent de ../boites/). */
const CACHE = 'corbeille-v1';
const JS = ['core', 'body', 'calc', 'bilan', 'quest', 'terrain', 'video', 'assiette', 'recup', 'corb', 'test', 'boot'].map(f => `../boites/b-${f}.js?v=1`);
const SHELL = ['./', '../boites/b.css?v=1', ...JS, 'c.webmanifest', 'icon-192.png', '../boites/wu.json?v=1', '../../supabase-db.js?v=68'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('corbeille-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
const keep = (req, res) => { if (res && res.ok) { const c = res.clone(); caches.open(CACHE).then(x => x.put(req, c)).catch(() => {}); } return res; };
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.hostname.endsWith('cdn.jsdelivr.net')) { e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => keep(r, res)))); return; }
  if (u.origin !== location.origin) return;
  const mine = u.pathname.includes('/labo/corbeille/') || u.pathname.includes('/labo/boites/') || u.pathname.endsWith('/supabase-db.js') || u.pathname.endsWith('/icon-192.png');
  if (!mine) return;
  e.respondWith(fetch(r).then(res => keep(r, res)).catch(async () =>
    (await caches.match(r)) || (await caches.match(r, {ignoreSearch: true})) || (r.mode === 'navigate' ? (await caches.match('./')) : undefined) || Response.error()));
});
