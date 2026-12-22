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

/* Mode essai (ESSAI, voir b-core) : la vraie base est lue (tes données, à jour), mais chaque écriture reste dans ce
   téléphone (localStorage 'bx-essaidb') et passe devant la vraie donnée. Rien n'est envoyé : TNR Athletics ne voit rien. */
function makeEssaiDb(real) {
  const over = store.get('essaidb', {}), L = new Set();
  const snapDoc = (path, v) => ({id: path.slice(path.indexOf('/') + 1), exists: v != null, data: () => v == null ? undefined : structuredClone(v), metadata: {fromCache: false}});
  const mineOf = c => Object.keys(over).filter(p => p.startsWith(c + '/'));
  const mix = (c, s) => { const docs = (s?.docs || []).filter(d => !((c + '/' + d.id) in over)).concat(mineOf(c).filter(p => over[p] != null).map(p => snapDoc(p, over[p])));
    return {docs, size: docs.length, empty: !docs.length, metadata: s?.metadata || {fromCache: false}}; };
  const notify = path => { for (const l of L) if (l.path === path || l.col === path.split('/')[0]) l.fire(); };
  const api = {
    collection: c => ({path: c,
      onSnapshot(fn, err) { let last = null; const l = {col: c, fire: () => { if (last) fn(mix(c, last)); }}; L.add(l);
        const un = real.collection(c).onSnapshot(s => { last = s; l.fire(); }, err); return () => { L.delete(l); un?.(); }; },
      async get() { return mix(c, await real.collection(c).get()); },
      doc: id => api.doc(c + '/' + id)}),
    doc: path => ({path,
      onSnapshot(fn, err) { let last = null; const l = {path, fire: () => { if (path in over) fn(snapDoc(path, over[path])); else if (last) fn(last); }}; L.add(l);
        if (path in over) setTimeout(l.fire, 0);
        const un = real.doc(path).onSnapshot(s => { last = s; l.fire(); }, err); return () => { L.delete(l); un?.(); }; },
      async get() { return path in over ? snapDoc(path, over[path]) : real.doc(path).get(); },
      async one() { return path in over ? structuredClone(over[path]) : real.doc(path).one(); },
      async set(data) { over[path] = structuredClone(data);
        try { store.set('essaidb', over); } catch (e) { toast('Mémoire du mode essai pleine : touche « Effacer mes essais » dans Réglages'); }
        notify(path); }})
  };
  return api;
}
const essaiCount = () => Object.keys(store.get('essaidb', {})).length;
ACT.essaiReset = el => {
  if (!el.dataset.sure) { el.dataset.sure = '1'; el.querySelector('b').textContent = 'Touche encore pour tout effacer'; setTimeout(() => { if (el.isConnected) { delete el.dataset.sure; sheetRender(SH.at(-1)); } }, 4000); return; }
  store.set('essaidb', {}); toast('Essais effacés : tu repars de tes vraies données'); setTimeout(() => location.reload(), 700);
};
ACT.essaiSet = el => {
  const on = el.dataset.arg === '1'; if (on === ESSAI) return;
  if (!on && !el.dataset.sure) { el.dataset.sure = '1'; el.textContent = 'Sûr ? Touche encore'; setTimeout(() => { if (el.isConnected) sheetRender(SH.at(-1)); }, 4000); return; }
  store.set('essai', on); toast(on ? 'Mode essai allumé' : 'Mode réel : tes choix seront enregistrés pour de vrai'); setTimeout(() => location.reload(), 800);
};
