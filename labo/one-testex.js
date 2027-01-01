/* ================= Un test est un exercice de la séance =================
   Demande d'Oscar (1er janvier 2027) : jamais une simple fenêtre « inscris ton max ». Chaque test montre ses séries, une par une :
   charge, répétitions, repos, consigne ; il les valide comme d'habitude. À la fin l'appli calcule le max, l'enregistre, puis
   PROPOSE les nouvelles charges : rien ne change dans ses séances sans son accord.
   · Montée, en % du dernier max : 40 % × 5, 55 % × 3, 70 % × 2, 80 % × 1, repos 2 min.
   · Max estimé (par défaut) : puis une série lourde de 2 ou 3 répétitions, 1 en réserve.
   · Vrai max : puis 90 % × 1, et 3 essais au plus, +2,5 à 5 kg, repos 4 min. Jamais à moins de 10 jours d'une course, avec une douleur
     ou une mauvaise récupération ; 3 fois par an au plus ; squat et soulevé de terre : avec l'accord du médecin ou du kiné (L3).
   · Sauts et sprints : même chose, échauffement, essais, repos, résultat à noter.
   Le minuteur de repos n'existe QUE pour les tests (il l'a refusé ailleurs).
   Dans la séance en cours : it.tx = {id, k: 'f' (force) | 'j' (sauts, sprints…), mode, end, …}. Force : it.sets (elle compte comme un exercice).
   Sauts et sprints : it.tr (rien n'entre dans la charge de la séance). Un résultat de force pas encore validé : tests()[] avec wait: 1 ; refusé : no: 1. */
const TX_UP = [[40, 5, 120, 'Léger et rapide. Cale ta technique.'], [55, 3, 120, 'Encore facile. Même trajet.'], [70, 2, 120, 'Pousse vite, reste propre.'], [80, 1, 120, 'Lourd mais net. Une seule.']];
const TX_FEEL = ['Très léger : 5 répétitions faciles.', 'Un peu plus lourd, encore facile.', 'Tu commences à sentir la charge.', 'Lourd mais propre. Une seule.', 'Très lourd, encore propre. Une seule.'];
const TX_MULT = [0, 1.3, 1.25, 1.12, 1.1, .95];
const TXJ = (() => {
  const jump = (ty, f, u, c, w2, more) => ({ty, f, u, rw: 60, r: 150, c, w: [['3 sauts faciles', 'À moitié de ta hauteur, réception souple.'], ['2 sauts presque à fond', w2 || 'Mains sur les hanches.']], ...(more || {})});
  const reb = (ty, c) => jump(ty, 'rsi', 'RSI', c, 'Chevilles raides, contact court.', {reb: 1, r: 180});
  const run = {ty: 'spr30', f: 't', u: 's', rw: 180, r: 300, n: 2, c: '30 m à fond. Même départ à chaque essai.', w: [['30 m à 70 %', 'Relâché, grandes foulées.'], ['30 m à 90 %', 'Ton vrai départ, sans forcer la fin.']]};
  const cmj = jump('cmj', 'h', 'cm', 'Mains sur les hanches, saute le plus haut possible.');
  return {tst_cmj: cmj, tst_myjump: cmj, tst_abk: jump('abk', 'h', 'cm', 'Avec l\'élan des bras, le plus haut possible.', 'Avec les bras.'), tst_sj: jump('sj', 'h', 'cm', 'Tiens 2 s en bas, puis saute sans redescendre.'),
    tst_cmju: jump('cmju', 'h', 'cm', 'Une jambe, mains sur les hanches.', 'Un par jambe.', {two: 1, r: 60}), tst_rsimod: jump('rsimod', 'rsi', 'RSI', 'Descends vite, saute le plus haut possible.'),
    tst_broad: jump('broad', 'd', 'cm', 'Pieds joints, tiens la réception. Mesure au talon.', 'Avec les bras.'),
    tst_dj: reb('dj', 'Box de 30 cm. Contact très court, saut haut.'), tst_rj105: reb('rj105', '10 rebonds, le plus haut avec le moins de contact.'), tst_pogo: reb('pogo', 'Chevilles raides, genoux presque tendus.'),
    tst_sprint: run, tst_hfv: run, tst_fv: {ty: 'fv', f: 'h', u: 'cm'}, tst_sym: {ty: 'sym', f: 'v', u: 'kg'}};
})();
const TXX = {force: 'tst_5rm', cmj: 'tst_cmj', cmju: 'tst_cmju', react: 'tst_dj', broad: 'tst_broad', acc: 'tst_sprint'};
const txForce = id => exOf(id).test === '5rm';
const txNum = v => { const n = +String(v ?? '').replace(',', '.'); return String(v ?? '').trim() !== '' && isFinite(n) ? n : null; };
const txClock = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');

/* ---------- l'exercice testé, son max connu, ce qui interdit un vrai max ---------- */
function txOn(it, g) {
  let on = it.on && EXI[it.on]?.t === 'gym' ? it.on : 'hipthrust'; on = gymVarOf(g, on) || on;
  return g && !gymHas(g, on) && /^hipthrust/.test(on) && gymHas(g, 'hipthrust_m') ? 'hipthrust_m' : on;
}
const txOld = (ex, g) => atGym(g, () => { const r = rmOf(ex); return r ? {kg: Math.round(r.kg * 2) / 2, d: r.date || '', real: r.src === 'test'} : null; });
const TX_BACK = new Set(['squat', 'deadlift', 'rdl'].flatMap(x => FAM.find(f => f.includes(x)) || [x]).concat('hbdl', 'g_fm_tb', 'goodmorning'));
const txRace = n => [...Array(n)].map((_, i) => addDays(TODAY, i)).find(k => crsOn(k) || xIsRace(planForK(k, 'track'))) || null;
const txIn = k => { const n = daysBetween(TODAY, k); return !n ? 'aujourd\'hui' : n === 1 ? 'demain' : `dans ${n} jours`; };
function txNo(ex) {
  const out = [], r = txRace(10), pn = painFor(ex) || painNow().find(p => /dos|lomb/i.test(p.l)), low = (S.live?.form || (() => { try { return formCheck([{ex}]); } catch (e) { return null; } })())?.lvl === 'low';
  if (r) out.push({t: `course ${txIn(r)}, il faut 10 jours`});
  if (pn) out.push({t: `douleur : ${painTxt(pn.l)} ${pn.v}/10`});
  if (low) out.push({t: 'récupération trop basse'});
  const from = addDays(TODAY, -365); if (tests().filter(t => t.type === '5rm' && t.real && t.ex === ex && t.date > from).length >= 3) out.push({t: 'déjà 3 vrais max en un an'});
  if (TX_BACK.has(ex) && !S.tset?.testMed) out.push({t: 'il faut l\'accord de ton médecin ou de ton kiné (L3)', med: 1});
  return out;
}
// Ce qu'il faut savoir avant de commencer, même pour un max estimé.
function txWarn(it) {
  const out = [], J = it.tx.k === 'j', r = txRace(4), pn = J ? painNow().find(p => p.v >= 2 && /tibia|mollet|achille|cheville|pied|genou|cuisse|dos/i.test(p.l)) : painFor(it.ex);
  if (r) out.push(`Course ${txIn(r)} : garde ce test pour après.`);
  if (pn) out.push(TXJ[it.ex]?.reb ? `${cap(painTxt(pn.l))} ${pn.v}/10 : pas de test de rebond aujourd'hui.` : `${cap(painTxt(pn.l))} ${pn.v}/10 : fais ce test un autre jour.`);
  if (!J) { const l = tests().filter(t => t.type === '5rm' && t.ex === it.ex && t.id !== it.tx.id && (!machineEx(it.ex) || t.gym === S.live?.gym)).map(t => t.date).sort().at(-1), n = l ? daysBetween(l, TODAY) : 99; if (n >= 0 && n < 28) out.push(`Dernier test ${agoTxt(l)} : il en faut un toutes les 4 à 6 semaines.`); }
  return out;
}

/* ---------- les séries ---------- */
function txRows(ex, mode, n, M) {
  const kg = p => M ? wKg(ex, M * p) : '', R = TX_UP.map(([p, reps, r, c], j) => ({w: 1, p: M ? p : 0, kg: kg(p / 100), reps, r, c: M ? c : TX_FEEL[j], done: false}));
  if (mode === 'max') { R.push({w: 1, x: 1, p: M ? 90 : 0, kg: kg(.9), reps: 1, r: 240, c: M ? 'Presque ton max. Une seule, propre.' : TX_FEEL[4], done: false}); for (const a of [1, 2, 3]) R.push({a, kg: '', reps: 1, r: a < 3 ? 240 : 0, c: a === 1 ? 'Seulement si la série d\'avant était propre.' : 'Seulement si l\'essai d\'avant était propre.', done: false}); }
  else R.push({h: 1, kg: kg(pctFor(n, 9)), reps: n, rir: '', r: 0, c: `${n} répétitions, et tu aurais pu en faire 1 de plus.`, done: false});
  return R;
}
// La charge d'une ligne : la sienne, sinon celle qui suit la ligne d'avant (essais d'un vrai max, ou pas de max connu).
const txStep = k => k >= 100 ? 5 : 2.5;
function txKg(it, j) {
  const s = it.sets[j], own = txNum(s.kg); if (own != null) return own; if (!j) return null;
  const b = txKg(it, j - 1); if (!(b > 0)) return null; return s.a ? b + txStep(b) : wKg(it.ex, b * (TX_MULT[s.h ? 4 : j] || 1.1));
}
function txItem(it) {
  const g = S.live?.gym || curGym();
  if (!txForce(it.ex)) { const T = txTry(it); return T ? {ex: it.ex, tg: it, test: true, done: false, tx: {id: uid(), k: 'j'}, tr: T} : null; }
  const on = txOn(it, g), n = +it.reps === 2 ? 2 : 3, x = {ex: on, tg: {ex: on, tst: it.ex, reps: n, rir: 1}, tx: {id: uid(), k: 'f', n, mode: it.mode === 'max' && !txNo(on).length ? 'max' : 'est', want: it.mode === 'max' ? 'max' : 'est'}};
  return txFill(x, g);
}
function txFill(it, g = S.live?.gym || curGym()) { it.tx.old = txOld(it.ex, g); it.sets = txRows(it.ex, it.tx.mode, it.tx.n, it.tx.old?.kg); it.rests = it.sets.map(s => s.r); return it; }
function txTry(it) {
  const C = TXJ[it.ex]; if (!C) return null; const row = (l, c, r, o) => ({l, c, r, done: false, ...(o || {})});
  if (C.ty === 'fv') return [row('5 sauts faciles', 'Sans charge, réception souple.', 60, {w: 1}), row('2 sauts à fond', 'Sans charge. Tiens 2 s en bas.', 120, {w: 1}), ...[0, 20, 40, 60, 80].flatMap(a => [1, 2].map(n => row(`${a ? '+ ' + a + ' kg' : 'Sans charge'}, essai ${n}`, 'Tiens 2 s en bas, puis saute sans redescendre.', 120, {v: '', add: a})))].map((x, i, A) => i === A.length - 1 ? {...x, r: 0} : x);
  if (C.ty === 'sym') return SYM.flatMap(([ex, n], i) => [row(n.replace(' (s)', '') + ', montée', '5 répétitions légères de chaque côté.', 60, {w: 1}), ...['G', 'D'].map((sd, k) => row(sd === 'G' ? 'Gauche' : 'Droite', cap(SYM_HOW[ex] || '') + '.', i === SYM.length - 1 && k ? 0 : 120, {v: '', ex, side: sd, u: ex === 'copen' ? 's' : ex === 'tibkb' ? 'rép.' : 'kg'}))]);
  const n = clamp(+it.reps || C.n || 3, 1, 5), A = C.w.map(([l, c]) => row(l, c, C.rw, {w: 1}));
  for (let k = 1; k <= n; k++) for (const sd of C.two ? ['G', 'D'] : ['']) A.push(row(C.two ? `Essai ${k}, ${sd === 'G' ? 'gauche' : 'droite'}` : `Essai ${k}`, C.c, C.r, {v: '', ...(sd ? {side: sd} : {})}));
  A.at(-1).r = 0; return A;
}
const txMin = it => { const g = curGym(), A = txForce(it.ex) ? txRows(txOn(it, g), it.mode === 'max' ? 'max' : 'est', 3, 0) : txTry(it); return A ? Math.round(A.reduce((a, x) => a + x.r + 20, 0) / 60) : 5; };
const txName = it => txForce(it.ex) ? 'Test de max · ' + exOf(txOn(it, curGym())).n : exOf(it.ex).n;
const txText = it => txForce(it.ex) ? (it.mode === 'max' ? 'vrai max · 5 montées + 3 essais au plus' : `max estimé · 4 montées + 1 série lourde de ${+it.reps === 2 ? 2 : 3}`) : (T => T ? `${T.filter(x => x.w).length} échauffements + ${T.filter(x => !x.w).length} essais` : (it.reps || 3) + ' essais')(txTry(it));
// La même chose en lignes, pour « Visualiser » : [numéro, charge ou essai, répétitions, repos].
function txPlanRows(it, g) {
  if (!txForce(it.ex)) return (txTry(it) || []).map((x, j) => [j + 1, x.l, '', x.r ? fmtRest(x.r) : '']);
  const on = txOn(it, g), M = txOld(on, g)?.kg, R = txRows(on, it.mode === 'max' ? 'max' : 'est', +it.reps === 2 ? 2 : 3, M), f = {ex: on, sets: R};
  return R.map((s, j) => [s.h ? 'Lourd' : s.a ? 'Essai ' + s.a : s.p ? s.p + ' %' : 'M' + (j + 1), M ? kgT(txKg(f, j)) : 'au ressenti', s.h ? s.reps + ', 1 en réserve' : s.reps, s.r ? fmtRest(s.r) : '']);
}

/* ---------- dans la séance ---------- */
// Le test prévu par l'appli entre dans la séance dès le départ, à la place du travail lourd du même exercice.
function txAdd(id, at) {
  const L = S.live, x = txItem({ex: TXX[id], reps: id === 'acc' ? 2 : 3}); if (!x) return -1; L.removed ||= [];
  const pos = at ?? (i => i < 0 ? L.items.length : i)(L.items.findIndex(y => !y.fin && !liveRows(y).some(r => r.done)));
  L.items.splice(pos, 0, x); for (const r of L.removed) if (r.at >= pos) r.at++;
  if (x.tx.k === 'f') { const F = famOf(x.ex) || [x.ex], j = L.items.findIndex(y => y !== x && y.sets && !y.tx && !y.fin && F.includes(y.ex) && !y.sets.some(s => s.done)); if (j >= 0) { x.tx.rep = exOf(L.items[j].ex).n; liveOut(j, {txr: x.tx.id}); } }
  if (L.xt) { L.xt.in = 1; delete L.xt.later; } return L.items.indexOf(x);
}
function txStart(ver) {
  try { const L = S.live; if (!L || ver && ver !== 'full' || (L.kind !== 'gym' && L.kind !== 'track')) return; const t = xTestOf({id: L.plan, kind: L.kind}); L.xt = t ? {id: t.id, env: t.env, k: t.k} : null;
    if (t && TXX[t.id] && !(t.env === 'trk' && xBlk(t.id, liveSes().items) > -1)) txAdd(t.id, 0); } catch (e) { console.error(e); }
}
// Le test s'en va : l'exercice qu'il remplaçait revient à sa place.
function txDrop(i) {
  const L = S.live, x = L.items[i], n = liveOut(i); L.removed.splice(n, 1); const R = L.removed, r = R.findIndex(y => y.txr === x.tx.id); if (r >= 0) { const [o] = R.splice(r, 1); liveIn(o, R.slice(r)); }
  if (L.rt?.id === x.tx.id) delete L.rt;
}
const txAll = it => it.tx?.k === 'f' ? it.sets : it.tr || [];
const txBegun = it => txAll(it).some(s => s.done);
// Le résultat, ou pourquoi il n'y en a pas. v : le max ; kg, reps, rir : la série qui le donne.
function txRes(it) {
  const T = it.tx, old = T.old?.kg || 0; if (T.stop === 'pain') return {no: 'Test arrêté pour une douleur : aucun max calculé. Note-la dans ton questionnaire.'};
  if (T.mode === 'max') {
    const A = it.sets.filter(s => s.done && !s.fail && (s.a || s.x)), b = A.sort((p, q) => txNum(q.kg) - txNum(p.kg))[0]; if (!b) return {no: 'Aucun essai réussi : pas de nouveau max.'};
    const v = txNum(b.kg); if (v < old && !it.sets.some(s => s.fail) && !T.stop) return {no: `Tu as réussi ${kgT(v)} sans aller à ta limite : ton max de ${kgT(old)} reste le bon.`};
    if (!b.a && !it.sets.some(s => s.fail)) return {no: 'Arrêté avant les essais : pas de nouveau max.'}; return {v, kg: v, reps: 1, real: true};
  }
  const H = it.sets.filter(s => s.h && s.done && txNum(s.kg) > 0 && txNum(s.reps) >= 1).map(s => ({kg: txNum(s.kg), reps: txNum(s.reps), rir: txNum(s.rir) ?? 1})); if (!H.length) return {no: 'Pas de série lourde faite : pas de nouveau max.'};
  const ok = H.filter(s => s.rir <= 2 && s.reps <= 5), b = ok.map(s => ({...s, v: Math.round(rmEst(s.kg, s.reps + s.rir) * 2) / 2})).sort((p, q) => q.v - p.v)[0];
  return b || {easy: H.some(s => s.rir > 2), no: H.some(s => s.rir > 2) ? 'Trop facile pour un calcul juste : refais une série plus lourde.' : 'Plus de 5 répétitions : le calcul ne serait pas juste.'};
}
function txEnd(i) {
  const it = S.live?.items[i]; if (!it?.tx || it.tx.end) return; delete S.live.rt;
  if (it.tx.k === 'j') { txEndJ(it); return; }
  const r = txRes(it); if (r.easy && !it.tx.stop) { it.tx.easy = 1; return; } if (r.v && !S.tsetReady) { toast('Tes données ne sont pas encore chargées : réessaie'); return; }
  it.tx.end = Date.now(); delete it.tx.easy; it.tx.res = r; if (!r.v) return;
  const g = S.live.gym || null, o = it.tx.old, t = {id: it.tx.id, type: '5rm', ex: it.ex, kg: r.kg, reps: r.reps, ...(r.real ? {real: true} : {est: true, rir: r.rir}), max: r.v, date: S.live.date || TODAY, ...(g ? {gym: g} : {}), ...(o ? {old: o} : {}), wait: 1};
  saveTset({tests: [...tests().filter(x => x.id !== t.id), t]});
}
function txEndJ(it) {
  const C = TXJ[it.ex], A = it.tr.filter(x => !x.w && x.done && txNum(x.v) > 0), T = it.tx, d = S.live.date || TODAY; if (!A.length) { T.end = Date.now(); T.res = {no: T.stop === 'pain' ? 'Test arrêté pour une douleur : rien n\'est enregistré de plus.' : 'Aucun essai noté.'}; it.done = Date.now(); return; }
  if (C.ty === 'fv') {
    const p = lastTest('fv'), L = txNum(T.L ?? p?.L), H = txNum(T.H ?? p?.H), best = {}; for (const x of A) best[x.add] = Math.max(best[x.add] || 0, txNum(x.v)); const J = Object.entries(best).map(([a, h]) => ({add: +a, h: +(h / 100).toFixed(3)}));
    if (!(L > H && H > 0)) { toast('Écris d\'abord tes deux mesures'); return; } if (J.length < 2) { toast('Il faut au moins deux charges'); return; }
    saveTset({tests: [...tests().filter(x => x.id !== T.id), {id: T.id, type: 'fv', date: d, mass: +(bodyKg() || p?.mass || 0).toFixed(1), hpo: +((L - H) / 100).toFixed(3), L, H, jumps: J}]}); T.res = {ok: `${J.length} charges notées. Ton profil est dans la page Tests.`};
  } else if (C.ty === 'sym') {
    const res = {}; for (const x of A) res[x.ex + x.side] = txNum(x.v); saveTset({tests: [...tests().filter(x => x.id !== T.id), {id: T.id, type: 'sym', date: d, res}]});
    const G = SYM.map(([ex, n]) => { const a = res[ex + 'G'], b = res[ex + 'D']; return a && b ? {n: n.replace(' (s)', ''), p: Math.abs(a - b) / Math.max(a, b) * 100, low: a < b ? 'gauche' : 'droite'} : null; }).filter(Boolean).sort((a, b) => b.p - a.p)[0];
    T.res = {ok: G ? `Plus grand écart : ${G.n}, ${fx(G.p)} %${G.p > SYM_LIM ? `, ${G.low} plus faible` : ''}.` : 'Résultats enregistrés.'};
  } else {
    const ids = new Set(it.tr.map(x => x.jid).filter(Boolean)), was = jumps().filter(j => j.type === C.ty && !ids.has(j.id) && !(+j.add > 0) && xfJump(j).ok), how = T.how || xfHow(JT[C.ty].m)[0][0], add = [];
    for (const x of A) { if (x.film) continue; x.jid ||= uid(); const v = txNum(x.v); add.push({id: x.jid, type: C.ty, date: d, src: 'manuel', how, [C.f]: C.f === 'd' ? Math.round(v) : +v.toFixed(C.f === 'h' ? 1 : 2), ...(x.side ? {side: x.side} : {})}); }
    const nw = new Set(add.map(x => x.id)), top = L => L.length ? L.reduce((a, b) => jVal(b) > jVal(a) ? b : a) : null, all = [...add, ...jumps().filter(j => ids.has(j.id) && !nw.has(j.id))], txt = C.two ? ['G', 'D'].map(s => { const b = top(all.filter(j => j.side === s)); return b ? jFmt(b) : ''; }).filter(Boolean).join(', ') : jFmt(top(all)), o = C.two ? null : top(was);
    if (add.length) saveJumps([...jumps().filter(j => !nw.has(j.id)), ...add]); T.res = {ok: `Meilleur essai : ${txt}.`, was: o ? `Ton record d'avant : ${jFmt(o)}, ${esc(fmtShort(o.date))}.` : ''};
  }
  T.end = Date.now(); it.done = Date.now();
}
// Un essai filmé avec l'appli revient tout seul dans sa ligne.
function txFilmed() {
  let n = 0; for (const it of S.live?.items || []) { if (it.tx?.k !== 'j' || it.tx.end || !it.tx.film) continue; const C = TXJ[it.ex], had = new Set(it.tr.map(x => x.jid).filter(Boolean));
    for (const j of jumps().filter(j => j.type === C.ty && j.date === TODAY && !it.tx.film.includes(j.id) && !had.has(j.id) && !(+j.add > 0)).reverse()) { const r = it.tr.find(x => !x.w && !x.done && (x.v === '' || x.v == null) && (!x.side || !j.side || x.side === j.side)); if (!r) break; Object.assign(r, {v: C.f === 't' ? j.t : j[C.f], jid: j.id, film: 1, done: true, at: Date.now()}); n++; } }
  if (n) saveLive();
}

/* ---------- le bloc ---------- */
const txTag = (t, c) => `<i class="txtag${c ? ' ' + c : ''}">${t}</i>`;
function txRest(it, j, s) {
  if (!s.r || j === txAll(it).length - 1) return ''; const on = S.live.rt?.id === it.tx.id && S.live.rt.j === j;
  return on ? `<div class="txrest on" role="timer"><span>Repos</span><b data-txrest>${txClock(Math.max(0, Math.ceil((S.live.rt.e - Date.now()) / 1000)))}</b><button type="button" class="chip" data-txskip>Passer</button></div>` : `<div class="txrest"><span>Repos</span><b>${fmtRest(s.r)}</b></div>`;
}
function txBox(it, i) {
  if (it.fin) return exFinBox(it, i); txFilmed();
  const T = it.tx, F = T.k === 'f', e = exOf(it.ex), beg = txBegun(it), end = !!T.end, no = F && !beg ? txNo(it.ex) : [], g = S.live.gym, tick = (j, s, l) => `<button type="button" class="ok" data-txok="${i}.${j}" aria-pressed="${!!s.done}" aria-label="${l}"${end ? ' disabled' : ''}>${TICK}</button>`, dis = end ? ' disabled' : '';
  const head = `<h3><span class="exn">${txTag('Test')}${esc(cap(e.n.replace(/^Test (de |du )?/, '')))}</span><small>${F ? T.mode === 'max' ? 'vrai max' : 'max estimé' : `${it.tr.filter(x => !x.w).length} essais`}</small></h3>`;
  let top = '';
  if (F) {
    top = `<p class="txold">${T.old ? `Dernier max : <b>${kgT(T.old.kg)}</b>, ${T.old.real ? 'réel' : 'estimé'}${T.old.d ? ', ' + esc(fmtShort(T.old.d)) : ''}${machineEx(it.ex) && g ? ' · ' + esc(xrGymS(g)) : ''}` : 'Pas encore de max : pars léger et monte selon ton ressenti.'}</p>${T.rep ? `<p class="hint">Il remplace : ${esc(T.rep.toLowerCase())}, prévu aujourd'hui.</p>` : ''}`;
    if (!beg && !end) { const other = no.filter(x => !x.med), med = no.find(x => x.med);
      top += `<div class="seg txseg" role="group" aria-label="Type de test">${[['est', 'Max estimé'], ['max', 'Vrai max']].map(([v, n]) => `<button type="button" data-txmode="${i}.${v}" aria-pressed="${T.mode === v}"${v === 'max' && no.length ? ' disabled' : ''}>${n}</button>`).join('')}</div>${no.length ? `<p class="hint txwhy">Pas de vrai max aujourd'hui : ${esc(no.map(x => x.t).join(' ; '))}.</p>${med && !other.length ? `<button type="button" class="chip" data-txmed>J'ai l'accord de mon médecin ou de mon kiné</button>` : ''}` : T.mode === 'max' ? '<p class="hint txwhy">Rare : 2 à 3 fois par an, en fin de bloc de force.</p>' : ''}`; }
  }
  const warn = !beg && !end ? txWarn(it).map(t => `<p class="txwarn">${esc(t)}</p>`).join('') : '';
  let rows = '';
  if (F) rows = `<div class="txr hd"><span></span><span>kg</span><span>Rép.</span><span>${T.mode === 'max' ? '' : 'Réserve'}</span><span></span></div>` + it.sets.map((s, j) => { const k = txKg(it, j), lab = s.h ? 'Lourd' : s.a ? 'Essai ' + s.a : s.p ? s.p + ' %' : 'M' + (j + 1), own = txNum(s.kg) != null, dead = !s.done && it.sets.slice(0, j).some(x => x.fail);
      if (dead) return ''; const inp = (f, v, ph, l, m) => `<input class="mini-in" inputmode="${m}" data-txv="${i}.${j}.${f}" value="${esc(numFr(v))}" placeholder="${ph}" aria-label="${l}, ${lab}"${dis}>`;
      return `<div class="txset${s.done ? ' done' : ''}${s.fail ? ' fail' : ''}${s.h || s.a ? ' big' : ''}"><div class="txr"><span class="n">${lab}</span>${inp('kg', own ? s.kg : '', k ? numFr(k) : 'kg', 'Charge', 'decimal')}${s.a || s.x ? `<span class="v">1</span>` : inp('reps', s.reps, s.h ? T.n : s.reps, 'Répétitions', 'numeric')}${s.h ? inp('rir', s.rir ?? '', '1', 'Répétitions en réserve', 'numeric') : s.a && !end ? `<button type="button" class="chip txko" data-txfail="${i}.${j}" aria-pressed="${!!s.fail}">Raté</button>` : '<span></span>'}${s.fail ? '<span></span>' : tick(j, s, s.a ? 'Essai réussi' : 'Série faite')}</div><p class="txc">${esc(s.c)}</p></div>${end ? '' : txRest(it, j, s)}`; }).join('');
  else { const C = TXJ[it.ex], p = C.ty === 'fv' ? lastTest('fv') : null;
    if (C.ty === 'fv') top += `<div class="txm"><label>Longueur de jambe, cm<input class="mini-in" inputmode="decimal" data-txm="${i}.L" value="${esc(numFr(T.L ?? p?.L ?? ''))}"${dis}></label><label>Hauteur à 90°, cm<input class="mini-in" inputmode="decimal" data-txm="${i}.H" value="${esc(numFr(T.H ?? p?.H ?? ''))}"${dis}></label></div><p class="hint">Jambe : du grand trochanter au bout des orteils. Hauteur : du sol au grand trochanter, genoux à 90°.</p>`;
    else if (C.ty !== 'sym') top += `<div class="txhow"><span>Mesuré avec</span>${xfHow(JT[C.ty].m).map(([v, n], k) => `<button type="button" class="chip" data-txhow="${i}.${v}" aria-pressed="${T.how ? T.how === v : !k}"${dis}>${esc(n)}</button>`).join('')}${VT[e.test] && !end ? `<button type="button" class="chip" data-txfilm="${i}">Filmer</button>` : ''}</div>`;
    rows = it.tr.map((s, j) => `<div class="txset${s.done ? ' done' : ''}${s.w ? '' : ' big'}"><div class="txr tj"><span class="n">${esc(s.l)}</span>${s.w ? '<span></span>' : `<span class="sfw"><input class="mini-in" inputmode="decimal" data-txv="${i}.${j}.v" value="${esc(numFr(s.v))}" placeholder="–" aria-label="Résultat, ${esc(s.l)}"${dis}${s.film ? ' readonly' : ''}><i>${s.u || C.u}</i></span>`}${tick(j, s, 'Fait')}</div><p class="txc">${esc(s.c)}</p></div>${end ? '' : txRest(it, j, s)}`).join(''); }
  let foot;
  if (end) { const r = T.res || {}, t = F && tests().find(x => x.id === T.id);
    foot = `<div class="txend">${r.v ? `<p class="txbig">${r.real ? 'Vrai max' : 'Max estimé'} : <b>${kgT(r.v)}</b></p><p class="hint">${r.real ? 'Réussi une fois.' : `${kgT(r.kg)} × ${r.reps}, ${r.rir} en réserve. Enregistré comme estimé.`}</p>` : `<p class="txbig">${r.ok || ''}${r.no ? esc(r.no) : ''}</p>${r.was ? `<p class="hint">${r.was}</p>` : ''}`}</div>${t ? txCard(t) : ''}
      <div class="tools"><button type="button" data-txredo="${i}">Corriger le test</button></div><button type="button" class="exfin go" data-tlfin="${i}">Terminer l'exercice</button>`; }
  else { const ready = F ? it.sets.some(s => s.done && (s.h || s.a)) : it.tr.some(s => s.done && !s.w);
    foot = `${T.easy ? `<p class="txwarn">Trop facile pour un calcul juste : il t'en restait 3 ou plus.</p><button type="button" class="btn" data-txmore="${i}">Refaire une série plus lourde</button>` : ''}${T.ask ? `<div class="txstop"><b>Pourquoi tu arrêtes ?</b><div class="chipsx">${[['tech', 'Technique qui casse'], ['slow', F ? 'Barre trop lente' : 'Je ralentis'], ['pain', 'Douleur']].map(([v, n]) => `<button type="button" class="chip" data-txstop="${i}.${v}">${n}</button>`).join('')}<button type="button" class="chip" data-txask="${i}">Je continue</button></div></div>` : ''}
      <p class="hint txrule">Arrête si la technique casse, si ${F ? 'la barre ralentit nettement' : 'tu ralentis'} ou si tu as mal.</p>
      <div class="tools">${beg ? (T.ask ? '' : `<button type="button" data-txask="${i}">Arrêter le test</button>`) : `${F ? `<button type="button" data-txex="${i}">Changer d'exercice</button>` : ''}<button type="button" class="rm" data-txlater="${i}">Une autre fois</button>`}</div>
      ${ready && !T.easy ? `<button type="button" class="exfin go" data-txend="${i}">${F ? 'Calculer mon max' : 'Enregistrer mes essais'}</button>` : ''}`; }
  return `<div class="exbox txb">${head}${top}${warn}<div class="exmeta">${F ? `<button type="button" class="lcons" data-tex="${it.ex}">Consigne ›</button>` : ''}</div><div class="sets">${rows}</div>${foot}</div>`;
}

/* ---------- après le test : ancien max, nouveau max, charges des prochaines séances ---------- */
// Les séances à venir qui suivent ce max. fix : des kilos écrits dans le programme (ils montent ou descendent dans la même proportion).
function txLoads(t) {
  const g = machineEx(t.ex) ? t.gym || null : null, k = xrKey(t.ex, g, ''), o = t.old?.kg || 0, was = S.tset, out = [];
  const load = (it, q) => atGym(q.gym, () => suggest(it, FK_ONE))?.kg || null;
  for (let i = 1; i <= 60; i++) { const d = addDays(TODAY, i), p = planForK(d, 'gym'), q = p && sesOf(p); if (!q || g && q.gym && q.gym !== g) continue;
    for (const it of q.items) { if (it.ex !== t.ex) continue;
      if (+it.kg > 0) { const own = !!S.plans?.[p.id] && !it.from, b = o && own ? wKg(t.ex, it.kg * t.max / o) : +it.kg; out.push({d, id: p.id, n: p.name, a: +it.kg, b, fix: 1, own}); continue; }
      const a = load(it, q); let b; try { S.tset = {...was, rm: {...(was.rm || {}), [k]: {kg: t.max, date: t.date}}}; b = load(it, q); } finally { S.tset = was; } out.push({d, id: p.id, n: p.name, a, b, reps: it.reps, sets: it.sets}); } }
  return out;
}
function txCard(t) {
  const nm = exOf(t.ex).n, kind = t.real ? 'réel' : 'estimé', gy = machineEx(t.ex) && t.gym ? `<p class="hint">Ce max ne vaut que pour la machine de ${esc(xrGymS(t.gym))}.</p>` : '';
  const line = `<p class="xmv">${t.old ? `<s>${xKg(t.old.kg)}</s> → ` : ''}<b>${xKg(t.max)} kg</b> ${txTag(kind, 'sm')}</p>`;
  if (!t.wait) return `<div class="txcard ok"><b>${t.no ? `Ancien max gardé : ${t.old ? kgT(t.old.kg) : 'aucun'}` : `Nouveau max utilisé : ${kgT(t.max)}`}</b><p class="hint">${t.no ? 'Tes prochaines séances ne changent pas.' : 'Tes prochaines séances sont à jour.'}</p></div>`;
  const L = txLoads(t), D = L.filter(x => x.a !== x.b), row = x => `<div class="txl"><span><b>${esc(cap(fmtDay(x.d).split(' ').slice(0, 3).join(' ')))}</b><small>${esc(x.n)}</small></span><span class="num">${x.a ? `<s>${xKg(x.a)}</s> → ` : ''}<b>${x.b ? xKg(x.b) + ' kg' : '–'}</b></span></div>`, ro = L.filter(x => x.fix && !x.own).length;
  return `<div class="txcard" data-txc="${esc(t.id)}"><span class="eyebrow">Nouvelles charges proposées</span><h3>${esc(nm)}</h3>${line}${gy}
    ${D.length ? `${D.slice(0, 5).map(row).join('')}${D.length > 5 ? `<details class="txmore"><summary>Voir les ${D.length - 5} autres</summary>${D.slice(5).map(row).join('')}</details>` : ''}` : `<p class="hint">${L.length ? 'Les charges de tes prochaines séances restent les mêmes.' : 'Aucune séance à venir avec cet exercice. Le max servira pour les suivantes.'}</p>`}${ro ? `<p class="hint">${ro} séance${ro > 1 ? 's' : ''} avec des kilos écrits que l'appli ne peut pas changer.</p>` : ''}
    <p class="txq">Je change ces charges ?</p><div class="btnrow two"><button type="button" class="btn ghost" data-txno="${esc(t.id)}">${t.old ? 'Garder ' + xKg(t.old.kg) : 'Ne rien changer'}</button><button type="button" class="btn" data-txyes="${esc(t.id)}">${t.old ? 'Passer à ' + xKg(t.max) : 'Utiliser ' + xKg(t.max)}</button></div></div>`;
}
const txWait = () => tests().filter(t => t.type === '5rm' && t.wait && t.id);
// Un test sans réponse reste proposé, dans Training et à la fin de la séance.
const txCards = () => { try { return txWait().slice(-3).map(t => `<article class="card xmax">${txCard(t)}</article>`).join(''); } catch (e) { console.error(e); return ''; } };
let TXB = false;
async function txAnswer(id, ok) {
  const t = tests().find(x => x.id === id); if (!t?.wait || TXB) return; if (!S.tsetReady) { toast('Tes données ne sont pas encore chargées : réessaie'); return; } TXB = true;
  try {
    const nm = exOf(t.ex).n, g = machineEx(t.ex) ? t.gym || null : null, k = xrKey(t.ex, g, ''), T = tests().map(x => x.id === id ? (({wait, ...r}) => ok ? r : {...r, no: 1})(x) : x);
    if (!ok) { await saveTset({tests: T}); toast(t.old ? `${nm} : on garde ${xKg(t.old.kg)} kg` : 'Rien ne change', 3600); return; }
    const to = new Map(txLoads(t).filter(x => x.fix && x.own && x.a !== x.b).map(x => [x.id + '|' + x.a, x.b])), ids = new Set([...to.keys()].map(x => x.slice(0, x.lastIndexOf('|')))), now = new Date().toISOString();
    for (const pid of ids) { const p = S.plans[pid], up = L => (L || []).map(it => it.ex === t.ex && to.has(pid + '|' + +it.kg) ? {...it, kg: to.get(pid + '|' + +it.kg)} : it), q = {...p, items: up(p.items), ...(p.vers ? {vers: Object.fromEntries(Object.entries(p.vers).map(([v, x]) => [v, x?.items ? {...x, items: up(x.items)} : x]))} : {}), updatedAt: now};
      if (await dbSet('plans/' + pid, q) === false) { toast('Pas enregistré : réessaie'); return; } S.plans = {...S.plans, [pid]: q}; }
    const c = S.tset.rm?.[k], had = !c?.date || c.est || T.some(x => x.type === '5rm' && x.ex === t.ex && x.date === c.date);
    await saveTset({rm: {...(S.tset.rm || {}), [k]: {kg: t.max, date: t.date, ...(t.real ? {} : {est: true}), from: 'test'}}, tests: had ? T : [...T, {type: '5rm', ex: t.ex, kg: +c.kg, reps: 1, date: c.date, ...(g ? {gym: g} : {})}]});
    toast(`${nm} : ${xKg(t.max)} kg, tes charges suivent`, 3600);
  } finally { TXB = false; if (P.stack.length) paneRender(); renderMod(true); }
}

/* ---------- les touches ---------- */
function txGo(it, j) { const s = txAll(it)[j]; if (s.r && j < txAll(it).length - 1) S.live.rt = {id: it.tx.id, j, e: Date.now() + s.r * 1000}; else delete S.live.rt; }
document.addEventListener('click', e => {
  const at = q => e.target.closest?.(q), L = S.live; let b;
  if ((b = at('[data-txyes],[data-txno]'))) { const ok = 'txyes' in b.dataset; txAnswer(ok ? b.dataset.txyes : b.dataset.txno, ok); return; }
  if (at('[data-txmed]')) { saveTset({testMed: TODAY}); toast('Accord noté'); return; }
  if ((b = at('[data-txinfo]'))) { txInfo(b.dataset.txinfo); return; }
  if (typeof ED !== 'undefined' && ED?.items) {
    if ((b = at('[data-txedm]'))) { const [i, m] = b.dataset.txedm.split('.'); ED.items[+i].mode = m; paneRender(); return; }
    if ((b = at('[data-txedr]'))) { const [i, n] = b.dataset.txedr.split('.'); ED.items[+i].reps = +n; paneRender(); return; }
    if ((b = at('[data-txedx]'))) { const i = +b.dataset.txedx; pickExercise('gym', id => { if (txCan(id)) ED.items[i].on = id; paneRender(); }); return; }
  }
  if (!L) return; const J = (d, n) => { const [i, j] = d.split('.'); return [L.items[+i], n ? +j : j, +i]; }, draw = sel => liveStep(sel, false);
  if ((b = at('[data-txadd]'))) { const i = txAdd(b.dataset.txadd); saveLive(); paneRender(); if (i >= 0) liveSee(`[data-txlater="${i}"]`); return; }
  if ((b = at('[data-txok]'))) {
    const [it, j, i] = J(b.dataset.txok, 1), s = txAll(it)[j]; if (!s || it.tx.end) return;
    if (!s.done) {
      if (it.tx.k === 'f') { const k = txKg(it, j); if (!(k > 0)) { toast('Écris la charge'); return; } s.kg = k; if (!(txNum(s.reps) >= 1)) s.reps = it.tx.n; if (s.h && txNum(s.rir) == null) s.rir = 1; }
      else if (!s.w && !(txNum(s.v) > 0)) { toast('Écris ton résultat'); document.querySelector(`[data-txv="${i}.${j}.v"]`)?.focus(); return; }
      s.done = true; s.at = Date.now(); L.t0 ||= Date.now(); L.t1 = Date.now(); if (PREFS.haptic) navigator.vibrate?.(10); delete it.tx.ask; txGo(it, j); if (s.h) delete it.tx.easy;
      if (s.h && j === it.sets.length - 1 || txAll(it).every(x => x.done)) txEnd(i);   // la série lourde faite, le test est fini
    } else { s.done = false; delete s.at; delete it.tx.easy; if (L.rt?.id === it.tx.id && L.rt.j === j) delete L.rt; }
    liveStep(`[data-txok="${i}.${j}"]`, s.done); return; }
  if ((b = at('[data-txfail]'))) { const [it, j, i] = J(b.dataset.txfail, 1), s = it.sets[j], k = txKg(it, j); if (!it.sets[j - 1]?.done) { toast('Valide d\'abord la série d\'avant'); return; } s.kg = k; s.fail = true; s.done = true; s.at = Date.now(); txEnd(i); draw(`[data-txredo="${i}"]`); return; }
  if (at('[data-txskip]')) { delete L.rt; draw('.txb'); return; }
  if ((b = at('[data-txmode]'))) { const [it, m, i] = J(b.dataset.txmode); if (m === 'max' && txNo(it.ex).length) return; it.tx.mode = m; txFill(it); draw(`[data-txmode="${i}.${m}"]`); return; }
  if ((b = at('[data-txhow]'))) { const [it, v, i] = J(b.dataset.txhow); it.tx.how = v; draw(`[data-txhow="${i}.${v}"]`); return; }
  if ((b = at('[data-txfilm]'))) { const it = L.items[+b.dataset.txfilm]; it.tx.film ||= jumps().map(x => x.id); saveLive(); launchTest(exOf(it.ex).test); return; }
  if ((b = at('[data-txex]'))) { const it = L.items[+b.dataset.txex]; pickExercise('gym', id => { if (txCan(id)) { it.ex = id; it.tg = {...it.tg, ex: id}; delete it.tx.rep; if (txNo(id).length) it.tx.mode = 'est'; txFill(it); saveLive(); } paneRender(); }); return; }
  if ((b = at('[data-txask]'))) { const it = L.items[+b.dataset.txask]; it.tx.ask = !it.tx.ask; draw('.txrule'); return; }
  if ((b = at('[data-txstop]'))) { const [it, v, i] = J(b.dataset.txstop); it.tx.stop = v; delete it.tx.ask; txEnd(i); draw(`[data-txredo="${i}"]`); return; }
  if ((b = at('[data-txmore]'))) { const i = +b.dataset.txmore, it = L.items[i], h = it.sets.at(-1), k = txNum(h.kg); h.r = 240; it.sets.push({h: 1, kg: wKg(it.ex, Math.max(k * 1.05, k + 2.5)), reps: it.tx.n, rir: '', r: 0, c: `${it.tx.n} répétitions, et tu aurais pu en faire 1 de plus.`, done: false}); it.rests = it.sets.map(s => s.r); delete it.tx.easy; txGo(it, it.sets.length - 2); draw(`[data-txok="${i}.${it.sets.length - 2}"]`); return; }
  if ((b = at('[data-txend]'))) { const i = +b.dataset.txend; txEnd(i); draw('.txb'); return; }
  if ((b = at('[data-txredo]'))) { const i = +b.dataset.txredo, it = L.items[i], t = tests().find(x => x.id === it.tx.id); if (t && t.type === '5rm' && !t.wait) { toast('Ce max est déjà validé'); return; }
    delete it.tx.end; delete it.tx.res; delete it.tx.stop; delete it.done; for (const s of it.sets || []) if (s.fail) { delete s.fail; s.done = false; } if (t) saveTset({tests: tests().filter(x => x !== t)}); draw('.txb'); return; }
  if ((b = at('[data-txlater]'))) { const i = +b.dataset.txlater, it = L.items[i], id = XTST[it.tx.k === 'f' ? 'tst_5rm' : it.ex]; txDrop(i); if (L.xt?.id === id) { delete L.xt.in; L.xt.later = true; } saveLive(); paneRender(); if (id) xLater(id, true).then(async ([to, save]) => { if (L.xt?.id === id) { L.xt.to = to; saveLive(); } toast(to ? 'Test reporté à ' + xDay(to) : 'Test reporté'); await save(); }); return; }
});
const txCan = id => { if (exOf(id).u !== 'kg' || isUni({ex: id}) || isKB(id)) { toast('Choisis un exercice à deux jambes ou deux bras, avec une charge en kilos'); return false; } return true; };
document.addEventListener('input', e => {
  const d = e.target.dataset || {}, L = S.live; if (!L || !d.txv && !d.txm) return; const [i, j, f] = (d.txv || d.txm).split('.'), it = L.items[+i]; if (!it?.tx) return; const v = e.target.value.replace(',', '.').trim();
  if (d.txm) it.tx[j] = v; else txAll(it)[+j][f] = v; saveLive();
});
// Une charge changée : les charges qui en dépendent (essais suivants) se recalculent en quittant la case.
document.addEventListener('change', e => { const d = e.target.dataset?.txv; if (d?.endsWith('.kg') && S.live?.items[+d.split('.')[0]]?.tx && !e.target.closest('.txset')?.matches(':last-child')) setTimeout(() => { if (!document.activeElement?.dataset?.txv) liveKeep(`[data-txv="${d}"]`, paneRender); }, 0); });
// Le minuteur des tests : l'heure de fin est gardée, il reste juste même écran éteint.
setInterval(() => {
  const r = S.live?.rt; if (!r) return; const n = Math.ceil((r.e - Date.now()) / 1000);
  if (n > 0) { const t = txClock(n); document.querySelectorAll('[data-txrest]').forEach(x => { if (x.textContent !== t) x.textContent = t; }); return; }
  delete S.live.rt; saveLive(); if (n > -20) { try { navigator.vibrate?.([200, 100, 200]); } catch (e) {} toast('Repos fini : à toi'); }
  if (document.querySelector('[data-txrest]') && !document.activeElement?.dataset?.txv) liveKeep('.txrest.on', paneRender);
}, 500);

/* ---------- l'éditeur de séance, et le détail d'un test hors séance ---------- */
function txEdit(it, i) {
  const on = exOf(txOn(it, ED?.gym)).n, seg = (k, L, cur) => `<div class="seg txseg">${L.map(([v, n]) => `<button type="button" data-${k}="${i}.${v}" aria-pressed="${String(cur) === String(v)}">${n}</button>`).join('')}</div>`;
  return `<button type="button" class="rowbtn" data-txedx="${i}"><span><b>${esc(on)}</b><span class="meta">l'exercice testé</span></span><span class="kc">Changer</span></button>${seg('txedm', [['est', 'Max estimé'], ['max', 'Vrai max']], it.mode === 'max' ? 'max' : 'est')}${it.mode === 'max' ? '' : seg('txedr', [[3, 'Série de 3'], [2, 'Série de 2']], +it.reps === 2 ? 2 : 3)}<p class="hint" style="margin:4px 2px 0">${esc(cap(txText(it)))}. Tu valides chaque série, puis l'appli calcule ton max et te propose les charges.</p>`;
}
function txInfo(id) {
  const it = {ex: TXX[id], reps: 3}, t = xPlan()[id === 'acc' ? 'trk' : 'gym'], p = t?.id === id ? planForK(t.k, t.env === 'trk' ? 'track' : 'gym') : null, g = p ? sesOf(p).gym : null, on = id === 'force' ? txOn(it, g) : null;
  openPane({title: txName(it), render: () => `<div class="card"><p style="margin:0">${p ? `Il est déjà ${esc(xWhere(t))}, ${esc(xDay(t.k))}. Tu le fais dans la séance, série par série.` : 'Il entre dans ta séance le jour venu, série par série.'}</p></div>
    <div class="list">${txPlanRows({...it, ...(on ? {on} : {})}, g).map(r => `<div class="row"><span class="l"><b>${esc(String(r[0]))}</b><span class="hint dt">${r[3] ? 'repos ' + esc(r[3]) : 'dernière série'}</span></span><b class="num">${esc(String(r[1]))}${r[2] !== '' ? ' × ' + esc(String(r[2])) : ''}</b></div>`).join('')}</div>${on ? `<button type="button" class="btn ghost" style="margin-top:14px" data-xrm="${on}${machineEx(on) && g ? '@' + g : ''}">Voir mon max</button>` : ''}`});
}
