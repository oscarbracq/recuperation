/* ================= Ses repas de course (v241, 26 décembre 2026) =================
   Oscar : « si tu as besoin de changer certaines choses sur le planning alimentaire par rapport à la course, que ce soit le jour d'avant
   ou le jour J, n'hésite pas » et « le but, c'est quand même de tester les aliments avant de les utiliser en course ».
   · Deux vrais menus dans son onglet Menu, modifiables comme les autres : « Veille de course » et « Jour de course ». L'appli les écrit
     avec SES produits et les pose sur la veille et le jour de la course, 35 jours avant. Planning, courses et objectif suivent seuls.
   · Le jour de course dépend de l'heure de la série : matin, après-midi ou soir. Dès qu'il change un menu, l'appli n'y touche plus (« sig »).
   · Course déplacée ou retirée : ses menus d'avant reviennent. settings/fuel.crsm[date] = {e, j : les menus d'avant ; t, tp : le jour de test}.
   · Repères : 4 à 6 g de glucides par kilo la veille, un vrai repas 3 à 4 h avant, peu de fibres et peu de gras. Pas de recharge en
     glucides pour un 60 m (Burke et coll. 2019, consensus World Athletics ; Thomas et coll. 2016, ACSM).
   Tout est en « function » et en « var » : la première page s'affiche avant la fin du chargement de ce fichier. */
var CMB = 0;
// Son produit pour chaque aliment : celui de son menu du moment, sinon celui de ses aliments, sinon la base. [mots, nom dans la base, en court]
var CM_F = {sky: [/skyr/i, 'Skyr', 'skyr'], pom: [/compote|pomme.*andros/i, 'Compote sans sucre ajouté', 'compote'], riz: [/^riz(?! au lait)/i, 'Riz blanc cuit', 'riz'], pou: [/poulet|dinde/i, 'Blanc de poulet cuit', 'poulet'], rat: [/ratatouille/i, 'Ratatouille', 'ratatouille'], hui: [/huile.*olive/i, 'Huile d\'olive', ''], soj: [/soja|soy sauce/i, 'Sauce soja salée', ''], noi: [/noix/i, 'Cerneaux de noix', 'noix'], cho: [/chocolat|cocoa/i, 'Chocolat noir 85 %', 'chocolat noir'], pai: [/baguette|pain blanc/i, 'Pain baguette', 'pain blanc'], mie: [/^miel/i, 'Miel', 'miel'], gal: [/galettes? de riz/i, 'Galette de riz', 'galettes de riz']};
function cmFood(id) {
  const F = CM_F[id]; if (!F) return null; const m = menuFor(TODAY).find(x => F[0].test(x.n)), f = (m && foodAny(m.food || m.n)) || myFoods().find(x => F[0].test(x.n)) || FOODS.find(x => x.n === F[1]);
  return f && !noGo().some(w => f.n.toLowerCase().includes(w)) ? f : null;
}
function cmKg() { return bsTry(() => bodyWk(TODAY).w, 0) || 80; }
// Un pot de compote : le sien (107 g), sinon 100 g.
function cmPot() { const x = menuFor(TODAY).find(x => CM_F.pom[0].test(x.n)); return x && x.g <= 150 ? x.g : 100; }
// Matin, après-midi ou soir : la place du dernier vrai repas (crsPlan). Sans heure, l'après-midi, comme la plupart des courses en salle.
function cmKind(d) { const p = crsPlan(d); return !p ? 'A' : !p.two ? 'M' : p.meal >= 900 ? 'S' : 'A'; }
var CM_J = {
  A: {breakfast: 'sky 250,pai 60,mie 20', lunch: 'riz 250,pou 120,pom 1,hui 5,soj 10', snack: 'pom 2,gal 30,sky 300', dinner: 'riz 300,pou 210,rat 250,hui 10,soj 10,noi 15,cho 10'},
  M: {breakfast: 'sky 250,pai 80,mie 20,pom 2', lunch: 'riz 300,pou 210,rat 250,hui 10,soj 10', snack: 'sky 300,pom 1,noi 15,cho 10', dinner: 'riz 250,pou 150,rat 250,hui 5,soj 10'},
  S: {breakfast: 'sky 300,pai 60,mie 15,noi 15', lunch: 'riz 250,pou 150,pom 1,hui 5,soj 10', snack: 'riz 250,pou 120,hui 5,soj 10,pom 2,gal 20', dinner: 'riz 200,pou 150,rat 200,hui 5,soj 10'}};
var CM_V = {breakfast: 'sky 300,pai 80,mie 15,pom 1,noi 15,cho 10', lunch: 'riz 300,pou 150,rat 200,hui 5,soj 10', snack: 'sky 300,pai 60,pom 1', dinner: 'riz 300,pou 150,pom 1,hui 5,soj 10'};
function cmItems(T, rice) {
  const k = Math.min(1.25, Math.max(.75, cmKg() / 80)), out = [];
  for (const m in T) for (const s of T[m].split(',')) { const [id, n] = s.split(' '), f = cmFood(id); if (!f) continue;
    const g = id === 'pom' ? +n * cmPot() : id === 'riz' ? rice || Math.round(+n * k / 25) * 25 : ['pou', 'pai'].includes(id) ? Math.round(+n * k / 10) * 10 : +n; out.push(itemOf(f, g, m)); }
  return out;
}
// La veille : le riz complète jusqu'à 4,5 g de glucides par kilo.
function cmEve() { const L = cmItems(CM_V, 300), r = L.filter(x => CM_F.riz[0].test(x.n)), f = cmFood('riz'); if (!r.length || !f?.c) return L; const rest = menuTot(L).c - menuTot(r).c, g = Math.round((4.5 * cmKg() - rest) / r.length / f.c * 100 / 50) * 50; return cmItems(CM_V, Math.min(350, Math.max(200, g))); }
function cmMake(id, d) { return id === 'crsV' ? cmEve() : cmItems(CM_J[cmKind(d)]); }
function cmSig(L) { let h = 7; for (const c of (L || []).map(x => x.meal[0] + x.n + x.g).join('|')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h.toString(36); }
function cmMine(m) { return !!m && m.sig !== cmSig(m.items); }
// Pose, met à jour ou remet ses menus. N'écrit que si quelque chose change, et seulement avec les données fraîches du serveur.
function cmSync() {
  const F = S.fset; if (CMB || !F || !S.rd?.fsetSrv || !S.rd?.appSrv || !S.tsetSrv || !FOODS.length) return;
  const K = {...(F.crsm || {})}, md = {...(F.menuDated || {})}, R = crsAll().filter(r => r.d > TODAY && daysBetween(TODAY, r.d) <= 35), put = (k, id) => { if (id) md[k] = id; else delete md[k]; }; let M = null, ch = 0;
  const back = (k, id, old) => { if (k >= TODAY && md[k] === id) { put(k, old); ch = 1; } };
  for (const d of Object.keys(K)) {
    const on = crsOn(d), o = K[d]; if (o.t && (o.t < TODAY || !on)) { if (!on) back(o.t, 'crsJ', o.tp); if (o.t < addDays(TODAY, -40) || !on) { K[d] = {...o}; delete K[d].t; delete K[d].tp; ch = 1; } }
    if (on ? d < addDays(TODAY, -40) : true) { if (!on) { back(addDays(d, -1), 'crsV', o.e); back(d, 'crsJ', o.j); } delete K[d]; ch = 1; }
  }
  for (const r of R) { if (K[r.d]) continue; const e = addDays(r.d, -1), old = k => ['crsV', 'crsJ'].includes(md[k]) ? '' : md[k] || ''; K[r.d] = {e: old(e), j: old(r.d)}; ch = 1; if (e > TODAY && !crsOn(e)) put(e, 'crsV'); put(r.d, 'crsJ'); M ||= {}; }
  // Le contenu suit l'heure de la prochaine série et ses produits, tant qu'il n'y a pas touché.
  const nx = crsAll().find(r => r.d >= TODAY && K[r.d]);
  if (nx) { const L = [...myMenus()]; for (const [id, name, short] of [['crsV', 'Veille de course', 'J-1'], ['crsJ', 'Jour de course', 'Jour J']]) {
    const i = L.findIndex(m => m.id === id), m = L[i]; if (i < 0 ? !M : cmMine(m) || nx.d === TODAY && id === 'crsV') continue; const it = bsTry(() => cmMake(id, nx.d), []); if (!it.length) continue; const s = cmSig(it); if (m && m.sig === s) continue;
    const x = {...(m || {}), id, kind: 'day', name, short, items: it, sig: s}; if (i < 0) L.push(x); else L[i] = x; M = L; } }
  if (!ch && !Array.isArray(M)) return; CMB = 1; Promise.resolve(saveFset({crsm: K, menuDated: md, ...(Array.isArray(M) ? {menus: M} : {})})).catch(() => {}).then(() => { CMB = 0; if (P.stack.length) paneRender(); });
}

/* ---------- en mots ---------- */
function cmNm(n) { for (const k in CM_F) if (CM_F[k][0].test(n)) return CM_F[k][2]; return n.replace(/ cuit(e|s|es)?$/i, '').toLowerCase(); }
function cmTxt(x) { const n = cmNm(x.n); if (!n) return ''; if (n === 'compote') { const q = Math.max(1, Math.round(x.g / 105)); return q > 1 ? q + '\u00a0compotes' : '1\u00a0compote'; } return `${n} ${fx(x.g)} g`.replace(/ /g, '\u00a0'); }
function cmLine(k, m) { const L = menuFor(k).filter(x => x.meal === m).map(cmTxt).filter(Boolean); return L.length ? cap(L.join(', ')) : ''; }
// Pour la journée de course et la veille : ce qu'il y a dans son menu à ce repas-là. Rien si l'appli n'a pas posé de menu de course.
function cmEat(k, m) { const K = S.fset?.crsm || {}; if (!K[k] && !K[addDays(k, 1)]) return ''; const t = cmLine(k, m); return t ? t + '.' : ''; }

/* ---------- la page ---------- */
function cmDays(d) { const L = []; for (let k = addDays(TODAY, 1); k <= addDays(d, -2) && L.length < 5; k = addDays(k, 1)) if (planForK(k, 'track') && !kindSkip(k, 'track') && !crsOn(k) && !crsOn(addDays(k, 1))) L.push(k); return L; }
function cmHtml(d) {
  const r = crsOn(d); if (!r) return '<div class="empty" style="margin-top:14px">Cette course a été retirée.</div>';
  const e = addDays(d, -1), g = crsGet(d), p = crsPlan(d), K = S.fset?.crsm?.[d], far = !K && daysBetween(TODAY, d) > 35;
  if (far) return `<div class="empty" style="margin-top:14px">Tes repas de course arrivent dans ton menu 35 jours avant, le ${esc(new Date(addDays(d, -35) + 'T12:00').toLocaleDateString('fr-FR', {day: 'numeric', month: 'long'}))}.</div>`;
  const card = (k, t, id) => { const M = menuOfDay(k), L = menuFor(k), T = menuTot(L), B = dayPlan(k).filter(x => x.c === 'alim'), at = m => { const x = B.find(x => plMeal(x) === m); return x ? crsH(tmin(x.a)) : ''; }, race = k === d && p;
    const nm = m => race && m === (p.two ? (p.meal >= 900 ? 'snack' : 'lunch') : 'breakfast') ? 'Dernier vrai repas' : race && m === 'snack' && p.meal < 900 ? (p.two ? 'Sur place, puis après' : 'Collation') : race && m === 'dinner' ? 'Souper, tu recharges' : mealLab(m);
    const own = M && ['crsV', 'crsJ'].includes(M.id) && cmMine(M);
    return `<div class="card cmc"><div class="cmh"><span class="eyebrow">${t}<small> · ${esc(fmtShort(k))}</small></span>${M ? `<button type="button" class="cap-mod" data-medit="${M.id}">Modifier</button>` : `<button type="button" class="cap-mod" data-cmday="${k}">Choisir</button>`}</div><div class="cmt"><b class="num">${fx(T.c)} g</b><span>de glucides<br>${fx(T.c / cmKg(), 1)} g par kilo</span><i class="num">${fx(T.kcal)} kcal<br>${fx(T.p)} g de protéines</i></div>
      <ul class="crsl vl cml">${MEALS.map(([m]) => { const s = cmLine(k, m); return s ? `<li><time>${at(m)}</time><div><b>${nm(m)}</b><p>${esc(s)}</p></div></li>` : ''; }).join('')}</ul>
      ${own ? `<button type="button" class="chip cmr" data-cmrs="${M.id}">Remettre le menu conseillé</button>` : ''}</div>`; };
  const D = cmDays(d), dt = k => new Date(k + 'T12:00').toLocaleDateString('fr-FR', {weekday: 'short', day: 'numeric'});
  return `<div class="crs cmp">${p ? '' : `<div class="card crsset"><label class="crs1"><span>Heure de ta série<small>Tes repas se placent autour</small></span><input type="time" class="mini-in" data-crsh="h" value="${esc(g.h || '')}"></label></div>`}
    ${card(e, 'La veille', 'crsV')}${card(d, 'Jour de course', 'crsJ')}
    ${D.length ? `<div class="sec-label">Teste-les avant</div><p class="cmx">Choisis un soir de piste : ton menu de course se pose ce jour-là.</p><div class="chipsx cmd">${D.map(k => `<button type="button" class="chip" data-cmt="${k}" data-cmd="${d}" aria-pressed="${K?.t === k}">${esc(cap(dt(k)))}</button>`).join('')}</div>` : ''}
    <details class="reu-d"><summary>Pourquoi ces repas</summary><ul class="cmw"><li><b>4 à 6 g de glucides par kilo la veille</b>Tes réserves sont pleines. Plus ne sert à rien pour un 60 m : tu serais seulement plus lourd.</li><li><b>Un vrai repas 3 h 30 avant</b>Le ventre a le temps de se vider.</li><li><b>Peu de fibres et peu de gras</b>Ça quitte l'estomac plus vite.</li></ul><p class="small muted">Burke 2019, World Athletics · Thomas 2016, ACSM</p></details></div>`;
}
function cmPane(d) { cmSync(); openPane({title: 'Mes repas de course', full: true, crsm: d, render: () => cmHtml(P.stack.at(-1)?.crsm || d)}); }
// Le jour de test : le menu de course prend la place du menu de ce jour-là ; un deuxième toucher remet celui d'avant.
function cmTest(d, k) {
  const K = {...(S.fset.crsm || {})}, o = {...(K[d] || {e: '', j: ''})}, md = {...(S.fset.menuDated || {})}, put = (x, id) => { if (id) md[x] = id; else delete md[x]; };
  if (o.t && md[o.t] === 'crsJ') put(o.t, o.tp); if (o.t === k) { delete o.t; delete o.tp; } else { o.t = k; o.tp = md[k] || ''; md[k] = 'crsJ'; } K[d] = o; saveFset({crsm: K, menuDated: md}); crsDraw(); toast(o.t ? 'Menu de course posé' : 'Ton menu d\'avant est revenu');
}
document.addEventListener('click', e => {
  let b; const at = q => (b = e.target.closest?.(q));
  if (at('[data-cmenu]')) { e.preventDefault(); e.stopPropagation(); try { oneHap(6); } catch (er) {} cmPane(b.dataset.cmenu); return; }
  if (at('[data-cmday]')) { menuChoose([b.dataset.cmday], cap(fmtShort(b.dataset.cmday))); return; }
  if (at('[data-cmt]')) { try { oneHap(8); } catch (er) {} cmTest(b.dataset.cmd, b.dataset.cmt); return; }
  if (at('[data-cmrs]')) { const id = b.dataset.cmrs, d = P.stack.at(-1)?.crsm, it = d ? cmMake(id, d) : []; if (!it.length) return; saveFset({menus: myMenus().map(m => m.id === id ? {...m, items: it, sig: cmSig(it)} : m)}); crsDraw(); toast('Menu conseillé remis'); }
}, true);
