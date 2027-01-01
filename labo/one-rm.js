/* ================= Un max = une page : sa courbe, puis 1 à 5 répétitions (bêta v225, décembre 2026) =================
   Un max de musculation est de la force, un max d'haltérophilie de l'explosivité : ils sont rangés dans ces deux
   qualités de la page Tests (labo/one-tests.js). Chaque max garde la salle où il a été fait ; une machine a un max par salle.
   Courbe : point plein = vrai test (1 à 5 répétitions), point creux = calculé sur une série de séance.
   Résultats : settings/training.tests ({type: '5rm', ex, kg, reps, gym, side} ou {type: 'olym', n, …}) et la fiche tset.rm. */
const XR = {id: null, g: null, side: '', r: 1, kg: '', date: ''};
const xrBg = id => /^bg\d+$/.test(id) ? BAROGA.find(b => b[0] === +id.slice(2)) : null;
const xrName = id => xrBg(id)?.[1] || exOf(id).n;
const xrGymS = g => g ? gymName(g).replace('Decathlon ', '').replace('Marcq-en-Barœul', 'Decathlon Marcq').replace(/^Lille$/, 'Decathlon Lille') : '';
const xrPill = g => g ? `<i class="xgym">${esc(xrGymS(g))}</i>` : '';
const xrKey = (id, g, side) => id + (side ? '|' + side : '') + (machineEx(id) && g ? '@' + g : '');
const xrTests = (id, g, side = '') => { const b = xrBg(id); return tests().filter(t => b ? t.type === 'olym' && t.n === b[0] : t.type === '5rm' && t.ex === id && (t.side || '') === side && (!machineEx(id) || (t.gym || null) === (g || null))); };
const xrOne = t => +t.reps > 1 || (t.type === '5rm' && !t.reps) ? Math.round(rmEst(+t.kg, (+t.reps || 5) + (+t.rir || 0)) * 2) / 2 : +t.kg;
// Le max d'une séance : la meilleure série de 5 répétitions ou moins, avec 3 en réserve au plus ; au-delà, ce serait trop flou.
function xrLog(id, g) {
  const by = {};
  for (const {it, date, gym} of exHistory(id, g)) if (!it.test && unitOf(it) === 'reps') for (const s of it.sets || []) {
    const kg = +s.kg, r = +s.reps, rpe = +s.rpe || (s.rir != null && s.rir !== '' ? 10 - +s.rir : 0); if (!(kg > 0 && r > 0 && r <= 5) || setEasy(s)) continue;
    const v = e1rm(kg, r + rirOf(s)); if (!by[date] || v > by[date].v) by[date] = {d: date, v: Math.round(v * 2) / 2, ok: false, gym, rpe, s: `${xKg(kg)} kg × ${r}`}; }
  return Object.values(by);
}
// Tous les points d'un exercice, du plus ancien au plus récent.
function xrPts(id, g, side = '') {
  const b = xrBg(id), T = xrTests(id, g, side).map(t => ({d: t.date, v: xrOne(t), ok: true, gym: t.gym || null, t, off: !!(t.wait || t.no), s: (t.real ? 'vrai max' : t.est ? `${xKg(t.kg)} kg × ${t.reps}, ${t.rir} en réserve, estimé` : (t.reps || 5) + 'RM à ' + xKg(t.kg) + ' kg') + (t.wait ? ', à valider' : t.no ? ', pas utilisé' : '')})), days = new Set(T.map(x => x.d));
  if (b) { const o = +bgData().done?.[b[0]]; if (o && !T.length) T.push({d: '', v: o, ok: true, gym: null, s: 'noté dans ta table'}); return T.sort((x, y) => x.d.localeCompare(y.d)); }
  const c = S.tset?.rm?.[xrKey(id, g, side)]; if (c?.kg && !(c.date && days.has(c.date))) T.push({d: c.date || '', v: +c.kg, ok: !c.est, est: !!c.est, gym: machineEx(id) ? g : null, key: xrKey(id, g, side), s: c.est ? 'max suivi en séance' : 'max noté'});
  const all = new Set(T.map(x => x.d)); if (!side) for (const x of xrLog(id, g)) if (!all.has(x.d)) T.push(x);
  T.sort((x, y) => x.d.localeCompare(y.d));
  // Une série légère ne dit rien du max : on ne garde un calcul que s'il approche le meilleur connu à cette date.
  let top = Math.max(0, ...T.filter(x => x.ok).slice(0, 1).map(x => x.v)); return T.filter(x => { if (x.ok || x.est) { top = x.v; return true; } if (x.v < top * .9) return false; top = Math.max(top, x.v); return true; });
}
// Le max à afficher : le dernier vrai test, ou plus haut si une série faite depuis le dépasse.
function xrNow(id, g, side = '') {
  const P = xrPts(id, g, side).filter(x => !x.off), t0 = P.filter(x => x.ok).at(-1), e = P.filter(x => x.est).at(-1), t = e && (!t0 || e.d >= t0.d) ? e : t0, no = S.tset?.rmNo?.[xrKey(id, g, side)] || '', up = P.filter(x => !x.ok && !x.est && x.d > no && (!t || x.d > t.d)).sort((a, b) => b.v - a.v)[0], m = t && up ? (up.v > t.v ? up : t) : t || up;
  const a = xrBg(id) || side || t ? 0 : bestE1rm(id, g); if (m && !(a > m.v + .5)) return m;
  return a ? {d: '', v: Math.round(a * 2) / 2, ok: false, gym: g || null, s: 'séries de plus de 5 répétitions', far: true} : null;
}
const xrLastGym = id => (tests().filter(t => t.type === '5rm' && t.ex === id && t.gym).at(-1) || exHistory(id, null).filter(x => x.gym).sort((a, b) => b.date.localeCompare(a.date))[0])?.gym || null;
const xrWhere = (id, m) => m.gym || (m.d ? exHistory(id, null).find(x => x.date === m.d && x.gym)?.gym : null) || null;
// Tous les exercices avec un max : une ligne par exercice, et une par salle pour les machines.
function xrKnown(olym) {
  const out = [];
  for (const e of EX) { if (e.t !== 'gym' || e.u !== 'kg' || (e.cat === 'Haltérophilie') !== olym) continue;
    const G = machineEx(e.id) ? [...GYMS.map(x => x[0]).filter(g => S.tset?.rm?.[e.id + '@' + g] || exHistory(e.id, g).some(x => x.gym === g)), ...(S.tset?.rm?.[e.id] ? [null] : [])] : [null];
    for (const g of G) { const m = xrNow(e.id, g); if (m) out.push({id: e.id, n: e.n, g, m}); } }
  if (olym) { const o = bgData().done || {}; for (const b of BAROGA) if (+o[b[0]]) { const m = xrNow('bg' + b[0], null); if (m) out.push({id: 'bg' + b[0], n: b[1], g: null, m}); } }
  const rk = x => { const i = MAIN_LIFTS.indexOf(x.id); return x.id === 'bg1' ? -2 : x.id === 'bg17' ? -1 : i < 0 ? 99 : i; };
  return out.sort((a, b) => rk(a) - rk(b) || b.m.v - a.m.v);
}
const xrTag = m => m.ok ? `<i class="xtag ok">test</i>` : `<i class="xtag no">calculé</i>`;
const xrRow = x => `<button type="button" class="rowbtn xr nx" data-xrm="${x.id}${x.g ? '@' + x.g : ''}"><span class="xm"><b>${esc(x.n)}</b><span class="meta">${xrPill(x.g || xrWhere(x.id, x.m))}${x.m.d ? esc(cap(xAgo(x.m.d))) + ' ' : ''}${xrTag(x.m)}</span></span><span class="xval"><b>${xKg(x.m.v)} kg</b></span>${ICON.chev}</button>`;

function xrPane(key) {
  const [id, g0] = String(key).split('@'), mach = !xrBg(id) && machineEx(id);
  Object.assign(XR, {id, g: g0 || xrLastGym(id), side: '', kg: '', date: '', r: 1}); if (mach && !XR.g) XR.g = GYMS.find(x => gymHas(x[0], id))?.[0] || GYMS[0][0];
  const l = xrTests(id, XR.g).at(-1); if (l) XR.r = Math.min(5, +l.reps || 5); else if (!xrBg(id)) XR.r = 3;
  openPane({title: xrName(id), render: xrHtml});
}
function xrHtml() {
  const {id, side} = XR, b = xrBg(id), mach = !b && machineEx(id), g = mach ? XR.g : null, P = xrPts(id, g, side), m = xrNow(id, g, side), bw = bodyKg(), w = m && xrWhere(id, m), D = P.filter(x => x.d).slice(-14), T = P.filter(x => x.ok), up = D.length > 1 ? D.at(-1).v - D[0].v : null;
  const gyms = GYMS.filter(([x]) => b || !mach || gymHas(x, id) || S.tset?.rm?.[id + '@' + x]);
  return `<div class="card xlast">${m ? `<b class="xbigv">${xKg(m.v)} kg</b><p>${m.ok ? 'Ton max' : 'Max calculé'}${m.d ? ' · ' + esc(xAgo(m.d)) : ''}${bw ? ' · ' + fx(m.v / bw, 2) + ' × ton poids' : ''}${iB(m.ok ? 'rmt' : 'rme')}</p><p>${xrPill(mach ? g : w)}${xrTag(m)}</p>${m.ok ? '' : `<p class="xwhy">${m.est ? 'Revu d\'après tes séances. Un vrai test est plus sûr.' : m.far ? 'Séries de plus de 5 répétitions : fais un vrai test.' : 'Depuis ta série ' + esc(m.s) + '. Un vrai test est plus sûr.'}</p>`}` : `<b class="xbigv no">Pas encore de max</b><p>${mach ? 'Pas de donnée dans cette salle.' : 'Note ton premier résultat dessous.'}</p>`}
      ${D.length > 1 ? xCurve(D, v => xKg(v) + ' kg') + `<p class="xleg"><i class="ok"></i>vrai test <i class="no"></i>calculé sur une série${up ? ` · ${up > 0 ? '+' : '−'}${xKg(Math.abs(up))} kg depuis ${esc(fmtShort(D[0].d))}` : ''}</p>` : '<p class="xleg">La courbe apparaît à partir de 2 résultats.</p>'}</div>
    ${mach && gyms.length > 1 ? `<div class="chipsx xrg">${gyms.map(([x]) => `<button type="button" class="chip" data-xrg="${x}" aria-pressed="${XR.g === x}">${esc(xrGymS(x))}</button>`).join('')}</div>` : ''}
    <div class="sec-label">Noter un résultat</div>
    <div class="card rmc">${!b && UNI.includes(id) ? `<div class="seg" style="margin-bottom:10px">${[['', 'Les deux'], ['G', 'Gauche'], ['D', 'Droite']].map(([v, n]) => `<button type="button" data-xrside="${v}" aria-pressed="${side === v}">${n}</button>`).join('')}</div>` : ''}
      <div class="seg rmseg" role="group" aria-label="Nombre de répétitions">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-xrr="${n}" aria-pressed="${XR.r === n}">${n}RM</button>`).join('')}</div>
      <div class="rmin"><input class="mini-in big" inputmode="decimal" id="xr-kg" placeholder="kg" aria-label="Charge en kilos" value="${esc(XR.kg)}"><button type="button" class="btn" data-xrsave>Enregistrer</button></div>
      <div class="xrf"><label>Date<input type="date" class="mini-in" id="xr-date" max="${TODAY}" value="${esc(XR.date || TODAY)}"></label><label>Salle<select class="mini-in" id="xr-gym"${mach ? ' disabled' : ''}><option value="">–</option>${GYMS.map(([x]) => `<option value="${x}"${XR.g === x ? ' selected' : ''}>${esc(xrGymS(x))}</option>`).join('')}</select></label></div></div>
    <details class="card xfilm"><summary>Le protocole</summary><table><tr><td>Montée</td><td>5 rép. à 40 %, 3 à 55 %, 2 à 70 %, 1 à 80 %, 2 min de repos</td></tr><tr><td>Max estimé</td><td>puis 2 ou 3 rép. lourdes, 1 en réserve, toutes les 4 à 6 semaines</td></tr><tr><td>Vrai max</td><td>1 à 90 %, puis 3 essais au plus, + 2,5 à 5 kg, 3 à 5 min de repos ; 2 à 3 fois par an</td></tr><tr><td>Fiabilité</td><td>1RM : la vraie valeur. 2 à 5RM : la formule ajoute quelques %</td></tr><tr><td>Vrai progrès</td><td>+ 2,5 à 5 % au moins</td></tr><tr><td>Arrêt</td><td>douleur, ou technique qui se casse</td></tr></table></details>
    ${P.length ? `<div class="sec-label">Historique</div><div class="list">${[...P].reverse().slice(0, 24).map(x => `<div class="row xhist"><span class="l"><b>${xKg(x.v)} kg</b><span class="xsub">${x.d ? esc(cap(fmtShort(x.d))) + ' · ' : ''}${esc(x.s)}</span></span>${xrPill(mach ? g : xrWhere(id, x))}${x.t ? oX(x.t).replace('data-otdel', 'data-xrdel') : x.key ? `<button type="button" class="chip" data-xrdel="rm" aria-label="Supprimer ce max">×</button>` : ''}</div>`).join('')}</div>` : ''}
    ${b ? '<button type="button" class="btn ghost" style="margin-top:14px" data-baroga>Voir ma table d\'haltérophilie</button>' : `<button type="button" class="btn ghost" style="margin-top:14px" data-tex="${id}">Voir l'exercice</button>`}`;
}
const xrKeep = () => { XR.kg = $('#xr-kg')?.value || ''; XR.date = $('#xr-date')?.value || ''; const s = $('#xr-gym'); if (s && !s.disabled) XR.g = s.value || null; };
// Après un ajout ou un effacement : la fiche du max suit le test le plus récent.
function xrSync(L, id, g, side) {
  const b = xrBg(id), T = L.filter(t => !t.wait && !t.no).filter(t => b ? t.type === 'olym' && t.n === b[0] : t.type === '5rm' && t.ex === id && (t.side || '') === side && (!machineEx(id) || (t.gym || null) === (g || null))).sort((x, y) => x.date.localeCompare(y.date)), t = T.at(-1);
  if (b) { const done = {...(bgData().done || {})}; if (t) done[b[0]] = xrOne(t); else delete done[b[0]]; return {olym: {...bgData(), done}}; }
  const rm = {...(S.tset?.rm || {})}, k = xrKey(id, g, side); if (t) rm[k] = {kg: xrOne(t), date: t.date, ...(t.est ? {est: true} : {}), from: (t.reps || 5) + 'RM'}; else delete rm[k]; return {rm};
}
async function xrSave() {
  xrKeep(); const kg = +String(XR.kg).replace(',', '.'), {id, side, r} = XR, b = xrBg(id), g = XR.g; if (!(kg > 0)) { toast('Écris la charge en kilos'); return; }
  if (kg > 500) { toast('Charge impossible : vérifie le chiffre'); return; } if (!S.tsetReady) { toast('Tes données ne sont pas encore chargées : réessaie'); return; }
  const t = {type: b ? 'olym' : '5rm', ...(b ? {n: b[0]} : {ex: id}), kg, reps: r, date: XR.date || TODAY, ...(g ? {gym: g} : {}), ...(side ? {side} : {})}, L = [...tests(), t], c = !b && S.tset?.rm?.[xrKey(id, g, side)], newer = c?.date && c.date > t.date;
  await saveTset({tests: L, ...(newer ? {} : xrSync(L, id, g, side))}); XR.kg = ''; XR.date = ''; toast(`${xrName(id)} : ${r}RM à ${xKg(kg)} kg${r > 1 ? ' · max ' + xKg(xrOne(t)) + ' kg' : ''}`, 3600); if (P.stack.length) paneRender();
}
async function xrDel(v) {
  const {id, side} = XR, mach = !xrBg(id) && machineEx(id), g = mach ? XR.g : null;
  if (v === 'rm') { const rm = {...(S.tset?.rm || {})}; delete rm[xrKey(id, g, side)]; await saveTset({rm}); }
  else { const [i, t, d] = v.split('|'), h = tests()[+i]; if (!h || h.type !== t || h.date !== d) return; const L = tests().filter(x => x !== h); await saveTset({tests: L, ...xrSync(L, id, g, side)}); }
  toast('Résultat supprimé'); paneRender();
}
document.addEventListener('click', e => {
  const at = q => e.target.closest?.(q); let b;
  if ((b = at('[data-xrm]'))) { xrPane(b.dataset.xrm); return; }
  if ((b = at('[data-xrg]'))) { xrKeep(); XR.g = b.dataset.xrg; paneRender(); return; }
  if ((b = at('[data-xrside]'))) { xrKeep(); XR.side = b.dataset.xrside; paneRender(); return; }
  if ((b = at('[data-xrr]'))) { xrKeep(); XR.r = +b.dataset.xrr; paneRender(); return; }
  if (at('[data-xrsave]')) { xrSave(); return; }
  if ((b = at('[data-xrdel]'))) xrDel(b.dataset.xrdel);
});
