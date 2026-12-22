'use strict';
/* TNR Boîtes · mode test : seulement sur ce PC (localhost) avec ?test=1. Une fausse base de données remplie avec la copie
   de tes données (.trf-src/boites-fixture.json, jamais publiée). Les écritures restent dans ce navigateur (localStorage),
   rien ne part vers Supabase. ?day=AAAA-MM-JJ fait comme si on était ce jour-là. */
function makeTestDb(fix) {
  const cols = fix.cols || {}, over = store.get('testdb', {}), L = new Set();
  const get = path => { if (path in over) return over[path]; const [c, id] = path.split('/'); return cols[c]?.[id] ?? null; };
  const colDocs = c => { const ids = new Set(Object.keys(cols[c] || {})); for (const p of Object.keys(over)) if (p.startsWith(c + '/')) ids.add(p.slice(c.length + 1)); return [...ids].map(id => ({id, v: get(c + '/' + id)})).filter(x => x.v != null); };
  const snapDoc = (path, v) => ({id: path.split('/')[1], exists: v != null, data: () => v == null ? undefined : structuredClone(v), metadata: {fromCache: false}});
  const notify = path => { for (const l of L) if (l.path === path || l.col === path.split('/')[0]) l.fire(); };
  const api = {
    collection: c => ({onSnapshot(fn) { const l = {col: c, fire: () => { const docs = colDocs(c).map(x => snapDoc(c + '/' + x.id, x.v)); fn({docs, size: docs.length, empty: !docs.length, metadata: {fromCache: false}}); }}; L.add(l); setTimeout(l.fire, 0); return () => L.delete(l); },
      async get() { const docs = colDocs(c).map(x => snapDoc(c + '/' + x.id, x.v)); return {docs, size: docs.length, empty: !docs.length}; }, doc: id => api.doc(c + '/' + id)}),
    doc: path => ({onSnapshot(fn) { const l = {path, fire: () => fn(snapDoc(path, get(path)))}; L.add(l); setTimeout(l.fire, 0); return () => L.delete(l); },
      async get() { return snapDoc(path, get(path)); }, async one() { return get(path); },
      async set(data) { await new Promise(r => setTimeout(r, 40)); over[path] = structuredClone(data); try { store.set('testdb', over); } catch (e) { console.warn('test : stockage plein'); } notify(path); }})
  };
  return api;
}
async function testBoot() {
  const r = await fetch('/.trf-src/boites-fixture.json', {cache: 'no-store'}); if (!r.ok) throw new Error('fichier de test introuvable');
  const db = makeTestDb(await r.json());
  document.documentElement.dataset.test = '1';
  return db;
}
ACT.testReset = () => { store.set('testdb', {}); store.set('outbox', []); toast('Données de test remises à zéro'); setTimeout(() => location.reload(), 600); };
