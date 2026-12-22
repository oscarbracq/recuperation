'use strict';
/* TNR Boîtes · la boîte Assiette : Repas (les glucides suivent la charge du jour), Menu, Courses, Corps.
   Même journal que TNR Athletics : fuel/<jour> {items, wb, water}, réglages settings/fuel (menus, menuDated, menuWeek). */

/* ---------- les aliments : base de l'appli, table Ciqual (Anses 2020), puis tes produits ---------- */
let FB = null, FBP = null;
function fbLoad() { return FB ? Promise.resolve(FB) : FBP ||= fetch('foods.json?v=1').then(r => r.json()).then(j => { FB = {B: j.B.map(([n, kcal, p, c, f, g, unit], i) => ({id: 'b' + i, n, kcal, p, c, f, g, unit})), C: j.C.map(([n, kcal, p, c, f], i) => ({id: 'c' + i, n, kcal, p, c, f, g: 100}))}; return FB; }).catch(() => { FBP = null; return null; }); }
const foodById = id => D.foods?.[id] || FB?.B.find(f => f.id === id) || (/^c\d+$/.test(id || '') ? FB?.C[+id.slice(1)] : null);
const fnorm = s => String(s || '').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9%]+/g, ' ').trim();
const FSTOP = new Set(['de', 'du', 'des', 'd', 'la', 'le', 'les', 'l', 'a', 'au', 'aux', 'en', 'et', 'avec', 'sans', 'un', 'une', 'pour', 'sur']);
const fstem = x => x.length > 3 ? x.replace(/[sx]$/, '') : x;
function fsearch(q) {
  const W = fnorm(q).split(' ').filter(w => w && !FSTOP.has(w)).map(fstem); if (!W.length) return [];
  const mine = Object.entries(D.foods || {}).map(([id, f]) => ({...f, id})), all = [...mine.map(f => ({f, src: 0})), ...(FB?.B || []).map(f => ({f, src: 1})), ...(FB?.C || []).map(f => ({f, src: 2}))];
  const out = [];
  for (const x of all) { const t = fnorm(x.f.n).split(' ').map(fstem); if (!W.every(w => t.some(y => y.startsWith(w)))) continue;
    out.push({...x, sc: x.src * 10 + (t[0]?.startsWith(W[0]) ? 0 : 3) + t.length / 20}); }
  return out.sort((a, b) => a.sc - b.sc).slice(0, 30).map(x => x.f);
}
const itemOf = (f, g, meal) => { const k = g / 100, r = v => Math.round((+v || 0) * k * 10) / 10; return {food: f.id, n: f.n, g: Math.round(g), kcal: Math.round((+f.kcal || 0) * k), p: r(f.p), c: r(f.c), f: r(f.f), meal}; };
async function daySet(k, fn) { const d = structuredClone(fday(k)); d.items ||= []; d.date = k; delete d.fromPlan; fn(d); await dbSet('fuel/' + k, d); }

/* ---------- les objectifs du jour ---------- */
function goals(k = TODAY) {
  const E = energyNeed(k), C = carbNeed(k), w = E.w, adj = {cut: -400, maintain: 0, gain: 250}[D.fset?.goal || 'maintain'] || 0;
  const kcal = Math.round((E.total + adj) / 10) * 10, p = Math.round(w * (+D.fset?.protein || 2)), f = Math.round(Math.max(w * .9, kcal * .22 / 9));
  return {kcal, p, f, c: C, E, w, plan: totals(menuFor(k))};
}

/* ---------- l'eau : 2 gourdes de 1 L, 3 gourdes d'entraînement, 3 verres des compléments ---------- */
const BTL = (v, big) => `<svg viewBox="0 0 30 64" width="${big ? 30 : 24}" height="${big ? 60 : 46}" aria-hidden="true"><rect x="10" y="2" width="10" height="6" rx="2" fill="currentColor" opacity=".5"/><rect x="5" y="9" width="20" height="52" rx="7" fill="none" stroke="currentColor" stroke-width="2" opacity=".55"/>${v > 0 ? `<rect x="7" y="${11 + 48 * (1 - v)}" width="16" height="${48 * v}" rx="5" fill="#3E9BFF"/>` : ''}</svg>`;
const GLS = on => `<svg viewBox="0 0 30 40" width="22" height="30" aria-hidden="true"><path d="M5 6h20l-2.5 30a3 3 0 0 1-3 2.7h-9a3 3 0 0 1-3-2.7z" fill="none" stroke="currentColor" stroke-width="2" opacity=".55"/>${on ? '<path d="M7.2 14h15.6l-2 22a2 2 0 0 1-2 1.8h-7.6a2 2 0 0 1-2-1.8z" fill="#3E9BFF"/>' : ''}</svg>`;
function waterUI(k = TODAY) {
  const w = waterOf(k), wb = w.wb || {b1: 0, b2: 0, t: 0}, g = waterGoal(k), tr = wtr(wb), c = wqC(wb, k);
  return `<div class="wat" data-noswipe><div class="hstack" style="margin-bottom:10px"><b class="big num">${fx(w.L, 1)} L</b><span class="muted">sur ${fx(g, 1)} L</span>${w.auto ? '<span class="pill" style="margin-left:auto">d\'office</span>' : ''}</div>
    <div class="btls">${[['b1', 'Gourde 1'], ['b2', 'Gourde 2']].map(([x, l]) => { const v = wnum(wb[x]); return `<button type="button" class="btl" data-act="wq" data-arg="${x}|${k}" aria-label="${l} : ${v === 1 ? '1 L' : v ? '50 cl' : 'vide'}">${BTL(v, true)}<span>${v === 1 ? '1 L' : v ? '50 cl' : 'vide'}</span></button>`; }).join('')}
      ${tr.map((v, i) => `<button type="button" class="btl" data-act="wq" data-arg="tr${i}|${k}" aria-label="Gourde d'entraînement ${i + 1} : ${v ? Math.round(v * 80) + ' cl' : 'vide'}">${BTL(v)}<span>${v ? Math.round(v * 80) + ' cl' : 'entraîn.'}</span></button>`).join('')}</div>
    ${k >= WQ_FROM ? `<div class="btls gl">${c.map((v, i) => `<button type="button" class="btl" data-act="wq" data-arg="c${i}|${k}" aria-pressed="${!!v}" aria-label="Verre des compléments ${i + 1}, ${Math.round(WQ_CL[i] * 100)} cl">${GLS(!!v)}<span>${Math.round(WQ_CL[i] * 100)} cl</span></button>`).join('')}<span class="small muted" style="align-self:center">verres des compléments</span></div>` : ''}</div>`;
}
ACT.wq = el => {
  const [q, k] = el.dataset.arg.split('|'), wb = waterOf(k).wb || {b1: 0, b2: 0, t: 0};
  hap('tick');
  if (/^tr/.test(q)) { const tr = wtr(wb).slice(), i = +q.slice(2); tr[i] = tr[i] >= 1 ? 0 : Math.min(1, Math.round((tr[i] + .25) * 4) / 4); setWater(k, {tr}); }
  else if (/^c/.test(q)) { const c = wqC(wb, k).slice(), i = +q.slice(1); c[i] = c[i] ? 0 : 1; setWater(k, {c}); }
  else { const v = wnum(wb[q]); setWater(k, {[q]: v >= 1 ? 0 : v > 0 ? 1 : .5}); }
};

/* ---------- Repas ---------- */
const MACROC = {p: '#f2c6a0', c: '#a6d39a', f: '#8fb6f0'};
function asRepas() {
  const k = NAV.fk || TODAY, d = fday(k), T = totals(d.items || []), G = goals(k), C = G.c, sup = SUPP.filter(([id]) => suppOn(id));
  const cTxt = `${C.lo} à ${C.hi} g`, man = D.manual[k]?.nutrition, NUTN = ['Au plan', 'Minime', 'Petit écart', 'Repas libre'];
  const meals = MEALS.map(([m, n]) => { const L = (d.items || []).map((x, i) => ({...x, i})).filter(x => (x.meal || 'lunch') === m), t = totals(L);
    return card(n + (L.length ? ` · ${fx(t.kcal)} kcal` : ''), `${L.length ? `<div class="list" style="margin:0">${L.map(x => `<button type="button" class="row" data-act="fEdit" data-arg="${k}|${x.i}"><span class="tx"><b>${esc(x.n)}</b><span>${fx(x.g)} g · ${fx(x.p, 0)} g prot. · ${fx(x.c, 0)} g gluc.</span></span><span class="val">${fx(x.kcal)}</span></button>`).join('')}</div>` : '<p class="small muted" style="margin:0">Rien de noté.</p>'}
      <div class="btns" style="margin-top:10px"><button type="button" class="btn ghost sm" data-act="fAdd" data-arg="${k}|${m}">${ic('plus')}Ajouter</button></div>`); }).join('');
  return `<h1 class="title">Repas</h1>
    <div class="hstack" style="margin:-6px 0 12px"><button type="button" class="ibtn" data-act="fDay" data-arg="-1" aria-label="Jour d'avant">${ic('back')}</button><b class="grow center">${k === TODAY ? 'Aujourd\'hui' : cap(fmtDay(k))}</b><button type="button" class="ibtn" data-act="fDay" data-arg="1" aria-label="Jour d'après" ${k >= TODAY ? 'disabled' : ''}>${ic('chev')}</button></div>
    ${card('Les glucides suivent ta charge', `<div class="hstack">${ring(T.c, C.hi, {txt: fx(T.c), sub: 'g', size: 96, c: 'var(--N)', fs: 22})}<div class="grow"><b class="mid">${cap(C.txt)} : ${cTxt}</b><p class="small muted" style="margin:4px 0 0">${fx(C.gkg[0])} à ${fx(C.gkg[1])} g par kilo (${fx(C.w, 1)} kg)${C.fast ? ' · ' + fx(C.fast) + ' m rapides' : ''}</p>
      <p class="small" style="margin:6px 0 0">${T.c < C.lo ? `Il manque ${fx(C.lo - T.c)} g : riz, pâtes, pain, fruits.` : T.c > C.hi * 1.1 ? `${fx(T.c - C.hi)} g de plus que le haut de la fourchette.` : 'Dans la fourchette.'}</p></div></div>
      <p class="tiny dim" style="margin:8px 0 0">Jour bas 3–4 g/kg · entraînement 4–6 · grosse journée 5–7 (Burke 2011).</p>`, {cls: 'acc'})}
    <div class="st3">${stat(fx(T.kcal), 'kcal', 'sur ' + fx(G.kcal))}${stat(fx(T.p, 0), 'g', 'protéines · ' + fx(G.p))}${stat(fx(T.f, 0), 'g', 'lipides · ' + fx(G.f))}</div>
    <div style="margin:10px 0 14px">${barLine(T.kcal, Math.max(G.kcal, T.kcal) * 1.05, {mk: G.kcal, c: 'var(--N)', label: 'Calories du jour'})}<div class="barl"><span>${d.fromPlan ? 'rempli depuis ton menu' : 'noté'}</span><span>besoin ${fx(G.kcal)} kcal${G.plan.kcal ? ' · menu ' + fx(Math.round(G.plan.kcal / 10) * 10) : ''}</span></div></div>
    ${d.fromPlan ? `<p class="small muted" style="margin:0 4px 12px">Ton menu remplit la journée : corrige ce qui a changé.</p>` : ''}
    ${meals}
    ${card('Eau', waterUI(k))}
    ${card('Écart du jour', `<div class="scale4" role="group" aria-label="Écart du jour">${NUTN.map((n, i) => `<button type="button" class="c${[5, 4, 2, 1][i]}" data-act="fNut" data-arg="${k}|${i}" aria-pressed="${man === i}"><b>${n}</b></button>`).join('')}</div>`)}
    ${sup.length ? card('Compléments', `<div class="list" style="margin:0">${sup.map(([id, n, dose]) => `<div class="row" style="min-height:46px"><span class="tx"><b>${esc(n)}</b><span>${esc(D.fset?.supps?.[id]?.dose || dose)}</span></span></div>`).join('')}</div>`) : ''}
    ${coachBlock('N', {title: 'Le coach nutrition'})}${backBlocks('N')}`;
}
ACT.fDay = el => { const k = addDays(NAV.fk || TODAY, +el.dataset.arg); NAV.fk = k > TODAY ? TODAY : k; hap('tick'); dirty('N'); };
ACT.fNut = async el => { const [k, i] = el.dataset.arg.split('|'); const m = {...(D.manual[k] || {}), date: k}; if (m.nutrition === +i) delete m.nutrition; else m.nutrition = +i; hap('tick'); await dbSet('manual/' + k, m); };
// Ajouter un aliment : recherche (tes produits, la base, la table Ciqual), puis la quantité.
const FA = {q: '', k: TODAY, meal: 'lunch', pick: null, g: 100};
ACT.fAdd = el => { const [k, m] = el.dataset.arg.split('|'); Object.assign(FA, {k, meal: m, q: '', pick: null}); fbLoad().then(() => SH.at(-1)?.fa && sheetRender(SH.at(-1)));
  openSheet({title: 'Ajouter · ' + (MEALS.find(x => x[0] === m)?.[1] || ''), fa: true, render: faView}); setTimeout(() => $('[data-fq]')?.focus(), 380); };
function faView() {
  if (FA.pick) { const f = FA.pick, it = itemOf(f, FA.g, FA.meal);
    return `<p class="mid" style="margin:0">${esc(f.n)}</p><p class="small muted" style="margin:4px 0 12px">${fx(f.kcal)} kcal pour 100 g${f.unit ? ' · portion : ' + esc(f.unit) + ' (' + f.g + ' g)' : ''}</p>
      <div class="hstack"><button type="button" class="btn ghost sm" data-act="faG" data-arg="-10" aria-label="10 g de moins">−10</button><input class="field center" style="max-width:120px;font-size:22px" inputmode="decimal" data-fg value="${FA.g}" aria-label="Grammes"><span class="muted">g</span><button type="button" class="btn ghost sm" data-act="faG" data-arg="10" aria-label="10 g de plus">+10</button></div>
      <div class="chips" style="margin-top:10px">${[...new Set([50, 100, 150, 200, +f.g || 0].filter(Boolean))].sort((a, b) => a - b).map(g => `<button type="button" class="chip" data-act="faSet" data-arg="${g}" aria-pressed="${FA.g === g}">${g} g</button>`).join('')}</div>
      <div class="st3" style="margin-top:12px">${stat(it.kcal, 'kcal', 'énergie')}${stat(fx(it.p, 0), 'g', 'protéines')}${stat(fx(it.c, 0), 'g', 'glucides')}</div>
      <div class="btns"><button type="button" class="btn" data-act="faOk">Ajouter</button><button type="button" class="btn ghost" data-act="faBack">Autre aliment</button></div>`; }
  const R = FA.q.length >= 2 ? fsearch(FA.q) : [], last = FA.q ? [] : recentFoods();
  return `<input class="field" type="search" enterkeyhint="search" data-fq value="${esc(FA.q)}" placeholder="riz, poulet, skyr…" aria-label="Chercher un aliment" autocomplete="off">
    <div class="list" style="margin:12px 0 0" data-far>${(R.length ? R : last).map(f => `<button type="button" class="row" data-act="faPick" data-arg="${esc(f.id)}"><span class="tx"><b>${esc(f.n)}</b><span>${fx(f.kcal)} kcal · ${fx(f.p, 0)} g prot. pour 100 g</span></span><span class="chev">${ic('plus')}</span></button>`).join('') || (FA.q.length >= 2 ? (FB ? empty('Rien trouvé.') : '<p class="small muted">Chargement des aliments…</p>') : '')}</div>`;
}
function recentFoods() { const seen = new Map(); for (const k of Object.keys(D.fuel).sort().reverse().slice(0, 14)) for (const x of D.fuel[k].items || []) if (x.food && !seen.has(x.food)) { const f = foodById(x.food) || {id: x.food, n: x.n, kcal: x.g ? x.kcal / x.g * 100 : x.kcal, p: x.g ? x.p / x.g * 100 : x.p, c: x.g ? x.c / x.g * 100 : x.c, f: x.g ? x.f / x.g * 100 : x.f, g: x.g}; seen.set(x.food, f); } return [...seen.values()].slice(0, 12); }
document.addEventListener('input', e => {
  if (e.target.matches?.('[data-fq]')) { FA.q = e.target.value; const L = $('[data-far]'); if (L) { const tmp = document.createElement('div'); tmp.innerHTML = faView(); L.replaceWith(tmp.querySelector('[data-far]')); } }
  if (e.target.matches?.('[data-fg]')) { FA.g = Math.max(0, +e.target.value.replace(',', '.') || 0); }
});
ACT.faPick = el => { const id = el.dataset.arg, f = foodById(id) || recentFoods().find(x => x.id === id); if (!f) return; FA.pick = f; FA.g = +f.g || 100; hap('tick'); sheetRender(SH.at(-1)); };
ACT.faG = el => { FA.g = Math.max(0, FA.g + +el.dataset.arg); sheetRender(SH.at(-1)); };
ACT.faSet = el => { FA.g = +el.dataset.arg; sheetRender(SH.at(-1)); };
ACT.faBack = () => { FA.pick = null; sheetRender(SH.at(-1)); };
ACT.faOk = async () => { if (!FA.pick || !(FA.g > 0)) return; const it = itemOf(FA.pick, FA.g, FA.meal); closeSheet({force: true}); hap('ok'); await daySet(FA.k, d => d.items.push(it)); toast('Ajouté : ' + it.n); };
ACT.fEdit = el => {
  const [k, i] = el.dataset.arg.split('|'), x = fday(k).items[+i]; if (!x) return;
  const FE = {k, i: +i, g: x.g};
  openSheet({title: x.n, render: () => { const per = x.g ? FE.g / x.g : 1; return `<div class="hstack"><button type="button" class="btn ghost sm" data-act="feG" data-arg="-10">−10</button><b class="big grow center" data-feg>${fx(FE.g)} g</b><button type="button" class="btn ghost sm" data-act="feG" data-arg="10">+10</button></div>
    <div class="st3" style="margin-top:12px">${stat(Math.round(x.kcal * per), 'kcal', 'énergie')}${stat(fx(x.p * per, 0), 'g', 'protéines')}${stat(fx(x.c * per, 0), 'g', 'glucides')}</div>
    <div class="btns"><button type="button" class="btn" data-act="feOk">Enregistrer</button><button type="button" class="btn danger" data-act="feDel">Retirer</button></div>`; }, fe: FE});
};
ACT.feG = el => { const S = SH.at(-1); S.fe.g = Math.max(5, S.fe.g + +el.dataset.arg); sheetRender(S); };
ACT.feOk = async () => { const {k, i, g} = SH.at(-1).fe; closeSheet({force: true}); await daySet(k, d => { const x = d.items[i]; if (!x || !x.g) return; const r = g / x.g; d.items[i] = {...x, g, kcal: Math.round(x.kcal * r), p: Math.round(x.p * r * 10) / 10, c: Math.round(x.c * r * 10) / 10, f: Math.round(x.f * r * 10) / 10}; }); };
ACT.feDel = async () => { const {k, i} = SH.at(-1).fe, x = fday(k).items[i]; closeSheet({force: true}); await daySet(k, d => d.items.splice(i, 1)); toast('Retiré', {undo: () => daySet(k, d => d.items.splice(i, 0, x))}); };

/* ---------- Menu ---------- */
function asMenu() {
  const k = TODAY, cur = menuOfDay(k), M = D.fset?.menus || [], G = goals(k), wk = M.filter(m => m.kind !== 'day' && !/^dM/.test(m.id)), dy = M.filter(m => m.kind === 'day' || /^dM/.test(m.id));
  const items = menuFor(k), T = totals(items);
  return `<h1 class="title">Menu</h1>
    ${card(cur ? esc(cur.name.split(' · ')[0]) : 'Ton menu', `${cur && cur.name.includes(' · ') ? `<p class="tiny dim" style="margin:-4px 0 10px">${esc(cur.name.split(' · ').slice(1).join(' · '))}</p>` : ''}<div class="st3">${stat(fx(Math.round(T.kcal / 10) * 10), 'kcal', 'besoin ' + fx(G.kcal))}${stat(fx(T.p, 0), 'g', 'protéines')}${stat(fx(T.c, 0), 'g', 'glucides · ' + G.c.lo + '–' + G.c.hi)}</div>
      ${T.c < G.c.lo - 15 ? `<p class="small fix" style="margin:10px 0 0">Ce menu donne ${fx(G.c.lo - T.c)} g de glucides de moins que ta charge du jour : ajoute du riz, des pâtes ou des fruits.</p>` : T.c > G.c.hi * 1.15 ? `<p class="small fix" style="margin:10px 0 0">Plus de glucides que ta journée n'en demande (${G.c.txt}).</p>` : '<p class="small ok" style="margin:10px 0 0">Il colle à ta charge du jour.</p>'}
      ${MEALS.map(([m, n]) => { const L = items.filter(x => (x.meal || 'lunch') === m); return L.length ? `<p class="lbl">${n}</p><p class="small" style="margin:0">${L.map(x => esc(x.n) + ' ' + fx(x.g) + ' g').join(' · ')}</p>` : ''; }).join('')}`, {cls: 'acc'})}
    ${menuPick(dy.concat(wk), G, cur?.id, 'day')}
    ${menuPick(wk, G, D.fset?.menuWeek?.[monday(k)], 'week')}`;
}
// Choisir un menu : chacun avec ses calories et ses glucides, ceux qui collent à la charge du jour d'abord.
function menuPick(L, G, on, w) {
  if (!L.length) return '';
  // Écart aux glucides du jour et aux calories (±8 %), chacun ramené à sa marge : le menu le plus proche des deux passe en premier.
  const tol = G.kcal * .08, span = Math.max(40, G.c.hi - G.c.lo), R = L.map(m => {
    const T = totals(m.items || []), dc = T.c < G.c.lo - 10 ? T.c - G.c.lo : T.c > G.c.hi + 10 ? T.c - G.c.hi : 0, dk = T.kcal - G.kcal, ek = Math.max(0, Math.abs(dk) - tol);
    return {m, T, dc, dk, sc: Math.abs(dc) / span + ek / tol, fit: !dc && !ek, why: Math.abs(dc) / span >= ek / tol ? 'c' : 'k'};
  }).sort((a, b) => a.sc - b.sc);
  const row = ({m, T, dc, dk, fit, why}) => `<button type="button" class="row" data-act="mPick" data-arg="${esc(m.id)}|${w}" aria-pressed="${on === m.id}"><span class="tx"><b>${esc(m.name.split(' · ')[0])}</b><span>${fx(Math.round(T.kcal / 10) * 10)} kcal · ${fx(T.c, 0)} g gluc. · ${fx(T.p, 0)} g prot.</span></span>
    <span class="val small ${fit ? 'ok' : 'fix'}">${fit ? 'colle' : why === 'c' ? (dc > 0 ? '+' : '−') + fx(Math.abs(dc), 0) + ' g gluc.' : (dk > 0 ? '+' : '−') + fx(Math.abs(Math.round(dk / 10) * 10)) + ' kcal'}</span>${on === m.id ? `<span class="chev ok">${ic('check')}</span>` : '<span class="chev"></span>'}</button>`;
  const top = R.slice(0, 4), rest = R.slice(4).sort((a, b) => a.m.name.localeCompare(b.m.name, 'fr', {numeric: true}));
  const cur = R.find(x => x.m.id === on), title = w === 'day' ? 'Pour aujourd\'hui' : 'Pour la semaine';
  return card(title, `<p class="small muted" style="margin:0 0 8px">${w === 'day' ? `Ta journée demande ${G.c.lo}–${G.c.hi} g de glucides et ${fx(G.kcal)} kcal.` : 'Le menu de toute la semaine. Le menu du jour passe avant.'}</p>
    <div class="list" style="margin:0">${top.map(row).join('')}</div>
    ${rest.length ? `<details class="more" data-keep="menu-${w}"${KEEP_OPEN.has('menu-' + w) ? ' open' : ''}><summary>${cur && !top.includes(cur) ? 'Ton choix et les ' : 'Les '}${rest.length} autres menus</summary><div class="list" style="margin:8px 0 0">${rest.map(row).join('')}</div></details>` : ''}`);
}
ACT.mPick = async el => {
  const [id, w] = el.dataset.arg.split('|'), f = {...D.fset}, k = TODAY;
  if (w === 'day') { f.menuDated = {...(f.menuDated || {})}; if (f.menuDated[k] === id) delete f.menuDated[k]; else f.menuDated[k] = id; }
  else { f.menuWeek = {...(f.menuWeek || {})}; const m = monday(k); if (f.menuWeek[m] === id) delete f.menuWeek[m]; else f.menuWeek[m] = id; }
  hap('tick'); await dbSet('settings/fuel', f);
};

/* ---------- Courses : ce que demandent tes menus des 7 prochains jours ---------- */
function asCourses() {
  const days = [...Array(7)].map((_, i) => addDays(TODAY, i)), need = {};
  for (const k of days) for (const x of menuFor(k)) { const id = x.food || x.n; (need[id] ||= {id, n: x.n, g: 0}).g += +x.g || 0; }
  for (const x of D.fset?.shopExtra || []) { const f = D.foods?.[x.id]; if (f && !need[x.id]) need[x.id] = {id: x.id, n: f.n, g: 0, extra: x.n}; }
  const wk = monday(TODAY), done = D.bx?.shop?.[wk] || {}, P = D.fset?.prices || {};
  const L = Object.values(need).map(x => { const f = D.foods?.[x.id], pack = +f?.pack || 0, packs = pack ? Math.max(1, Math.ceil(x.g / pack)) : x.extra || null, price = P[x.id] ? +P[x.id] * (packs || 1) : null; return {...x, pack, packs, price}; }).sort((a, b) => a.n.localeCompare(b.n, 'fr'));
  const left = L.filter(x => !done[x.id]), tot = sum(L.map(x => x.price || 0)), rest = sum(left.map(x => x.price || 0)), some = left.length < L.length;
  return `<h1 class="title">Courses</h1>
    ${card('Pour 7 jours', `<div class="st2">${stat(left.length, '', 'à prendre')}${stat(tot ? fx(some ? rest : tot, 0) : '–', '€', some ? 'reste, sur ' + fx(tot, 0) + ' €' : 'environ')}</div>`, {cls: 'acc'})}
    ${card('', `<div style="margin:-4px 0">${L.map(x => `<button type="button" class="todo${done[x.id] ? ' on' : ''}" data-act="shopTick" data-arg="${esc(x.id)}" aria-pressed="${!!done[x.id]}"><span class="chk${done[x.id] ? ' on' : ''}">${ic('check')}</span><span class="tx">${esc(x.n)}<span class="small muted" style="display:block">${x.g ? fx(Math.round(x.g / 10) * 10) + ' g' : ''}${x.packs ? ' · ' + x.packs + ' ' + plural(x.packs, 'paquet') : ''}${x.price ? ' · ' + fx(x.price, 2) + ' €' : ''}</span></span></button>`).join('') || empty('Pas de menu prévu.')}</div>`)}
    ${Object.keys(done).length ? `<div class="btns"><button type="button" class="btn ghost" data-act="shopReset">Tout décocher</button></div>` : ''}`;
}
ACT.shopTick = async el => { const id = el.dataset.arg, wk = monday(TODAY), sh = {...(D.bx?.shop || {})}, cur = {...(sh[wk] || {})}; if (cur[id]) delete cur[id]; else cur[id] = 1; sh[wk] = cur; for (const w of Object.keys(sh)) if (w < addDays(wk, -21)) delete sh[w]; hap('tick'); await dbSet('settings/boites', {...D.bx, shop: sh}); };
ACT.shopReset = async () => { const wk = monday(TODAY), sh = {...(D.bx?.shop || {})}, keep = sh[wk]; delete sh[wk]; await dbSet('settings/boites', {...D.bx, shop: sh}); toast('Liste remise à zéro', {undo: () => dbSet('settings/boites', {...D.bx, shop: {...(D.bx?.shop || {}), [wk]: keep}})}); };

/* ---------- Corps : la balance (mêmes chiffres que Tendances) ---------- */
function asCorps() {
  const k = lastKey('weight', TODAY, 60), w = k ? D.w[k] : null, wk = x => avgN(x, 7, TODAY), wk2 = x => avgN(x, 7, addDays(TODAY, -28));
  const S3 = ['weight', 'fat', 'muscle'].map(x => ({x, now: wk(x), then: wk2(x)}));
  const pts = f => series(f, 120);
  const u = {weight: 'kg', fat: '%', muscle: 'kg'}, n = {weight: 'Poids', fat: 'Masse grasse', muscle: 'Masse musculaire'};
  return `<h1 class="title">Corps</h1>
    ${card(k ? 'Pesée du ' + fmtDM(k) : 'Balance', k ? `<div class="st3">${S3.map(s => stat(s.now != null ? fx(s.now, 1) : '–', u[s.x], n[s.x] + (s.now != null && s.then != null ? ` · ${s.now - s.then >= 0 ? '+' : ''}${fx(s.now - s.then, 1)} en 4 sem.` : ''))).join('')}</div>
      <p class="tiny dim" style="margin:8px 0 0">Moyenne de 7 jours ${rel(true)} · masse grasse et muscle par impédance ${rel(false)} (± 3 %, selon l'eau du corps).</p>` : empty('Pas de pesée ces 60 jours.'))}
    ${['weight', 'fat', 'muscle'].map(f => { const P = pts(f); return P.filter(p => p.v != null).length >= 3 ? card(n[f] + ' · 4 mois', lineChart(P, {h: 120, avg7: true, c: 'var(--N)', fmt: v => fx(v, 1), label: n[f]})) : ''; }).join('')}
    ${w?.pwv ? card('Vitesse d\'onde de pouls', `<p class="big" style="margin:0">${fx(w.pwv, 1)} <span class="mid muted">m/s</span></p><p class="small muted" style="margin:4px 0 0">Rigidité des artères : sous 7 m/s, c'est bien à ton âge.</p>`) : ''}
    ${D.fset?.allergies?.length ? `<p class="small muted" style="margin:0 4px">Allergies notées : ${esc(D.fset.allergies.join(', '))}.</p>` : ''}`;
}

BOXES.N = {name: 'Assiette', icon: 'bowl', tabs: [['repas', 'Repas', 'fork', asRepas], ['menu', 'Menu', 'book', asMenu], ['courses', 'Courses', 'bag', asCourses], ['corps', 'Corps', 'scale', asCorps]]};
