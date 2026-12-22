/* ================= Un repas = une page : ses jauges, ses aliments, ses assiettes (bêta v225, décembre 2026) =================
   · Jauges : Min, Opti et Max d'un jour normal ; Opti seul pour un repas ; trait rouge = l'optimal avec les séances du jour.
     Elles viennent de la science, de son poids et de sa journée, pas de ce qu'il mange d'habitude :
     protéines 1,6 / 2 / 2,4 g/kg (Morton 2018, Jäger 2017) ; lipides 20 / 28 / 35 % des kcal (Thomas 2016) ;
     glucides : le reste des kcal, dès 3 g/kg (Burke 2019). La répartition entre les repas est notre choix, pas une norme.
   · Une assiette : la photo est lue par Claude dans une page privée (abonnement, aucune API payante), puis revient ici. */
const RP_URL = 'https://claude.ai/artifact/EtcK6Ap7C7QZsBrvcXDbZZ';
const RPS = {m: null, L: []};
const RPC = {p: ['Protéines', '#E0352B'], c: ['Glucides', '#2F7BF5'], f: ['Lipides', '#E8900A']};
// Ce qu'une séance FAITE a coûté : la montre, sinon son ressenti et sa durée (carnet ou note du jour). 0 = rien de mesuré.
function repReal(k, kind) {
  const E = energyWeek(k), a = (kind === 'gym' ? gymAct : trackAct)(k), v = a?.min ? actNet(a, E.w, E.age, E.bmr / 1440) : 0; if (v > 0) return v;
  const l = logsOn(k).filter(x => x.kind === kind && x.rpe && x.min), met = r => (1 + .6 * r) * E.w / 60, q = kind === 'gym' ? 'gym' : 'track';
  return l.length ? l.reduce((t, x) => t + met(x.rpe) * x.min, 0) : M(k, q + 'Rpe') ? met(M(k, q + 'Rpe')) * (M(k, q + 'Min') || (kind === 'gym' ? 90 : 75)) : 0;
}
function repDid(k, kind) { return kindDone(k, kind) || ((kind === 'gym' ? gymAct : trackAct)(k)?.min || 0) >= 10; }
// Une séance à venir, ou faite sans mesure : la moyenne de ses séances du même type (90 jours), sinon 4,5 kcal/kg/h.
function repKcalSes(k, kind) {
  const real = repDid(k, kind) ? repReal(k, kind) : 0, w = energyWeek(k).w, cl = v => Math.max(120, Math.min(1100, v)); if (real > 0) return Math.min(1500, real);
  const L = []; for (let i = 1; i <= 90 && L.length < 8; i++) { const d = addDays(k, -i), v = repDid(d, kind) ? repReal(d, kind) : 0; if (v > 0) L.push(v); }
  return cl(L.length >= 2 ? mean(L) : 4.5 * w * (kind === 'gym' ? 1.25 : 1.4));
}
// Ce qu'un effort brûle, en part des kcal : c = glucides, f = lipides, p = protéines, n = le type d'effort.
// · Effort continu, selon le cœur : van Loon 2001 (glucides 46 % des kcal à 44 % de VO2max, 51 % à 57 %, 76 % à 72 %), placé sur la
//   fréquence cardiaque avec Swain 1994 (63, 76, 89, 92 % de FC max = 40, 60, 80, 85 % de VO2max). Une heure de plus = 8 points de
//   lipides de plus (Rothschild 2022, 434 études). Au-dessus de 85 % de VO2max : presque tout en glucides.
// · Muscu : le glycogène baisse de 104 mmol/kg sec pour 9 séries (Hamidvand 2025, méta-analyse de 20 études). Le 75 / 20 / 5 est notre estimation.
// · Sprint court : 77 % phosphocréatine, 18 % lactique, 5 % aérobie pendant l'effort (Tortu 2024) ; la phosphocréatine se refait ensuite
//   en aérobie, d'où plus de lipides qu'en lactique. Le 65 / 30 / 5 et le 85 / 10 / 5 du lactique sont nos estimations.
// · Protéines : 5 % des kcal, 10 % au-delà de 90 min.
function repMixHr(x, min) {
  const T = [[.5, .44], [.656, .46], [.74, .51], [.838, .76], [.92, .9], [1, .98]], i = T.findIndex(q => x <= q[0]), a = i <= 0 ? null : T[i - 1], b = T[i < 0 ? T.length - 1 : i];
  let g = a ? a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]) : b[1]; g = Math.max(.3, g - .08 * Math.max(0, (min || 0) / 60 - 1));
  const p = min > 90 ? .1 : .05; return {c: g * (1 - p), f: (1 - g) * (1 - p), p, n: x < .74 ? 'Aérobie facile' : x < .89 ? 'Aérobie' : 'Aérobie et lactique'};
}
function repMix(k, kind, a) {
  if (kind === 'gym') return {c: .75, f: .2, p: .05, n: 'Force, anaérobie'};
  const l = logsOn(k).find(x => x.kind === 'track'), pl = (l?.plan && planById(l.plan)) || planForK(k, 'track'), x = (l?.name || '') + ' ' + (pl ? pl.name + ' ' + (pl.title || '') : ''), I = l?.items || pl?.items || [];
  const D = I.filter(it => SPRINT_CATS.includes(exOf(it.ex).cat)).flatMap(it => Array.isArray(it.reps) ? it.reps.map(r => +r.dist || 0) : it.seq || [+it.dist || 0]), far = Math.max(0, ...D);
  if (/lactique|endurance.{0,12}vitesse|endurance vitesse/i.test(x) && !/alactique/i.test(x) || far >= 100 && !/tempo/i.test(x)) return {c: .85, f: .1, p: .05, n: 'Anaérobie lactique'};
  if (!l && !pl || /tempo|footing/i.test(x)) return a?.avgHr ? repMixHr(a.avgHr / S.hrMax, a.min) : repMixHr(.75, 45);
  return {c: .65, f: .3, p: .05, n: 'Sprint court, alactique'};
}
// Les autres activités de la journée : leur mélange, pondéré par ce que chacune a coûté (montre, trajets à vélo, activités notées).
function repMixMore(k, E, skip) {
  const L = (G(k, 'acts') || []).filter(a => !skip.includes(a) && a.avgHr && a.min).map(a => [actNet(a, E.w, E.age, E.bmr / 1440), repMixHr(a.avgHr / S.hrMax, a.min)]).concat((M(k, 'acts') || []).map(a => [(1 + .6 * (a.rpe || 5)) * E.w / 60 * (a.min || 0), repMixHr(.5 + .045 * (a.rpe || 5), a.min)])).filter(x => x[0] > 0), t = L.reduce((a, x) => a + x[0], 0);
  if (!t) return repMixHr(.7, 30); const m = q => L.reduce((a, x) => a + x[0] * x[1][q], 0) / t; return {c: m('c'), f: m('f'), p: m('p'), n: L.sort((a, b) => b[0] - a[0])[0][1].n};
}
// En grammes : ce que des séances ont pris.
function repCost(T) { return T.reduce((o, x) => ({kcal: o.kcal + x.kcal, p: o.p + x.kcal * x.mix.p / 4, c: o.c + x.kcal * x.mix.c / 4, f: o.f + x.kcal * x.mix.f / 9}), {kcal: 0, p: 0, c: 0, f: 0}); }
// Tout ce qui fait bouger la journée : les séances faites, celles encore prévues (sauf si elle a déjà été faite un jour d'avant),
// et les autres activités (montre, vélo, activité notée) au-dessus de son activité habituelle, déjà comptée dans le jour normal.
function repTrain(k) {
  const E = energyWeek(k), T = []; let seen = 0;
  for (const [kind, c, n] of [['gym', 'muscu', 'muscu'], ['track', 'athle', 'piste']]) {
    const did = repDid(k, kind), b = dayPlan(k).find(x => x.c === c), pl = planForK(k, kind), before = pl && !did && logs().some(l => l.plan && l.plan === pl.id && l.date < k && l.date >= addDays(k, -6));
    if (did ? false : k < TODAY || !b && !pl || before) continue;
    const a = did && (kind === 'gym' ? gymAct : trackAct)(k), at = a?.start && /^\d\d:\d\d/.test(a.start) ? a.start.slice(0, 5) : b?.a, t0 = at ? tmin(at) : null;
    if (did) seen += a && actNet(a, E.w, E.age, E.bmr / 1440) || (M(k, kind + 'Rpe') ? repReal(k, kind) : 0);
    T.push({n, d: 'ta', at, a: t0, b: t0 == null ? null : a?.min && at === a.start?.slice(0, 5) ? t0 + a.min : b ? tmin(b.b) : t0 + 90, kcal: repKcalSes(k, kind), did, mix: repMix(k, kind, a || null)});
  }
  const more = Math.min(2500, activeKcal(k, E.w, E.age, E.bmr) - seen - E.aR);
  if (k <= TODAY && more >= 60) {
    const g = repDid(k, 'gym') && gymAct(k), r = repDid(k, 'track') && trackAct(k), A = (G(k, 'acts') || []).filter(a => a !== g && a !== r && a.min && /^\d\d:\d\d/.test(a.start || '')).sort((x, y) => y.min - x.min)[0], t0 = A ? tmin(A.start.slice(0, 5)) : null;
    T.push({n: 'activité', d: 'ton', at: A?.start.slice(0, 5), a: t0, b: A ? t0 + A.min : null, kcal: more, did: true, lab: A && ACT[A.type]?.[0] ? ACT[A.type][0].toLowerCase() : null, mix: repMixMore(k, E, [g, r])});
  }
  return T;
}
// Le jour : « normal » (sans entraînement) = Min, Opti, Max. Ce qui est déjà FAIT est retiré de ce qu'il a mangé (out) : le curseur descend.
// Ce qui reste PRÉVU aujourd'hui s'ajoute à l'optimal (trait rouge, day.hot). hot = l'optimal avec tout, pour les repas et le total.
// need = ce dont le corps a besoin (les barres et leur Opti) ; base = SON objectif : le besoin, plus ou moins l'écart choisi (goalOf).
function repDay(k) {
  const E = energyWeek(k), adj = goalOf(k).adj, w = E.w, need = Math.round((E.rest + E.aR) / 10) * 10, base = need + adj, T = repTrain(k); T.forEach(x => { x.kcal = Math.round(x.kcal / 10) * 10; });
  const all = repCost(T), out = repCost(T.filter(x => x.did)), nx = repCost(T.filter(x => !x.did)), extra = all.kcal, kcal = base + extra, tr = T.length > 0;
  const P = (adj <= -300 ? 2.2 : 2) * w, F = need * .28 / 9, C = Math.max(3 * w, (need - P * 4 - F * 9) / 4), plus = q => ({p: P + q.p, c: C + q.c, f: F + q.f}), hot = tr ? plus(all) : null;
  const G = (h, e, g6) => ({hot: h, p: [1.6 * w, P, Math.max(2.4 * w, (h ? h.p : P) * 1.05)], f: [need * .2 / 9, F, (need + e) * .35 / 9], c: [Math.min(3 * w, C * .85), C, Math.max((h ? h.c : C) * 1.15, (g6 ? 6 : 5) * w)]});
  return {kcal, base, need, adj, extra, w, tr, T, out, next: nx.kcal, day: G(nx.kcal ? plus(nx) : null, nx.kcal, nx.kcal > 0), ...G(hot, extra, tr)};
}
// Un repas : sa part du jour normal (Opti), et sa part avec les séances (trait rouge). La journée se partage entre les repas du jour.
// Le plus des séances va aux repas autour : 60 % au dernier repas avant, 40 % au premier repas après. Moins de gras juste avant.
function repGoal(k, m) {
  const D = repDay(k), at = x => { const a = mealBlk(x, k)?.a; return a ? tmin(a) : null; }, its = fday(k).items || [], B = {breakfast: 1, lunch: 1.1, snack: .8, dinner: 1.1};
  const N = MEALS.map(([x]) => x).filter(x => x === m || at(x) != null || its.some(i => i.meal === x)), sb = N.reduce((a, x) => a + B[x], 0), pre = {}, post = {}, gap = {}, add = {}; N.forEach(x => { add[x] = 0; });
  const all = D.T.reduce((a, x) => a + x.kcal, 0);
  for (const s of D.T) {
    const near = s.a == null ? [] : N.filter(x => at(x) != null), a = near.filter(x => s.a - at(x) >= 20 && s.a - at(x) <= 270).pop(), b = near.find(x => at(x) - s.b >= -5 && at(x) - s.b <= 180), q = s.kcal / all;
    if (a) { pre[a] = s; gap[a] = s.a - at(a); } if (b) post[b] = s;
    if (a && b) { add[a] += .6 * q; add[b] += .4 * q; } else if (a || b) add[a || b] += q; else N.forEach(x => { add[x] += q / N.length; });
  }
  const wf = x => B[x] * (pre[x] ? (gap[x] < 150 ? .55 : .8) : 1), sf = N.reduce((a, x) => a + wf(x), 0), o = {pre: pre[m], post: post[m]}, sh = B[m] / sb;
  const r = {p: [0, D.p[1] / N.length, 0], c: D.c.map(v => v * sh), f: D.f.map(v => v * sh), hot: D.hot ? {p: D.hot.p / N.length, c: D.c[1] * sh + (D.hot.c - D.c[1]) * add[m], f: D.hot.f * wf(m) / sf} : null};
  r.why = o.pre && o.post ? 'Entre deux séances : des glucides, peu de gras.' : o.pre ? `Avant ${o.pre.d} ${o.pre.n} de ${tfr(o.pre.at)} : des glucides, peu de gras.` : o.post ? `Après ${o.post.d} ${o.post.n} : glucides et protéines pour récupérer.` : D.tr ? 'Loin de tes séances : un repas équilibré.' : 'Jour sans séance : un peu moins de glucides.'; return r;
}
// Une jauge, comme Oscar l'a demandée : au-dessus, un petit trait et les grammes où il en est ; dans la barre, des traits discrets ;
// dessous, en petit et en gris, Min / Opti / Max pour la journée, ou Opti seul pour un repas (one). Rien d'autre, pas même « g ».
// Les trois barres ont la MÊME échelle (mx, en grammes) : 80 g de lipides et 80 g de glucides tombent au même endroit.
// Le trait rouge, sans nom ni chiffre = l'optimal avec les séances du jour. La partie claire = ce qui s'ajouterait (assiette) ou ce qui est prévu.
function repBar(k, v, G, mx, hot, add = 0, plan = false, one = false, out = 0) {
  const t = v + add - out, L = one ? [['Opti', G[1]]] : [['Min', G[0]], ['Opti', G[1]], ['Max', G[2]]], pc = x => Math.min(100, x / mx * 100), X = x => Math.max(0, pc(x)).toFixed(1);
  // Les noms s'écartent s'ils se touchent (petites valeurs) ; un fil relie chaque nom à son trait, qui reste à sa vraie place.
  const at = L.map(([, x]) => pc(x)), GAP = 9; if (!one) { at[0] = Math.min(at[0], at[1] - GAP); at[2] = Math.max(at[2], at[1] + GAP); if (at[0] < 3.5) { at[0] = 3.5; at[1] = Math.max(at[1], 3.5 + GAP); at[2] = Math.max(at[2], at[1] + GAP); } if (at[2] > 96) { at[2] = 96; at[1] = Math.min(at[1], 96 - GAP); at[0] = Math.min(at[0], 96 - 2 * GAP); } }
  return `<div class="rpb" style="--mc:${RPC[k][1]}" role="img" aria-label="${RPC[k][0]} : ${fx(t)} g. ${L.map(([n, x]) => ({Min: 'Minimum', Opti: 'Optimal', Max: 'Maximum'})[n] + ' ' + fx(x)).join(', ')}.${hot ? ` Avec l'entraînement : ${fx(hot)}.` : ''}"><b>${RPC[k][0]}</b>
    <div class="n"><i style="left:${X(t)}%"></i><span style="left:clamp(8px,${X(t)}%,calc(100% - 12px))">${fx(t)}</span></div>
    <div class="tw"><div class="t">${add || plan ? `<u class="a" style="width:${X(t)}%"></u>` : ''}${plan ? '' : `<u class="v" style="width:${X(v - out)}%"></u>`}${out && v > 0 ? `<u class="o" style="left:${X(v - out)}%;width:${(X(v) - X(v - out)).toFixed(1)}%"></u>` : ''}${L.map(([, x]) => `<em style="left:${X(x)}%"></em>`).join('')}</div>${hot ? `<em class="r" style="left:${X(hot)}%"></em>` : ''}</div>
    <svg class="f" viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true">${L.map(([, x], i) => `<path d="M${X(x)} 0 ${at[i].toFixed(1)} 6"/>`).join('')}</svg>
    <div class="l">${L.map(([n, x], i) => `<span style="left:${at[i].toFixed(1)}%">${n}<br>${fx(x)}</span>`).join('')}</div></div>`;
}
// Le haut de la page Nutrition : l'objectif du jour en grand, puis la barre des calories ; le petit trait = ce qui reste de ce qu'il a mangé.
// Une activité faite retire des calories : le curseur descend, et une parenthèse rouge montre ce qu'elle a pris (toucher = le détail).
function repTop(k, t) {
  const D = repDay(k), o = D.out.kcal, net = t.kcal - o, x0 = Math.max(0, net), goal = D.base + D.next, mx = Math.max((goal + Math.max(0, -D.adj)) * 1.06, t.kcal * 1.02, (x0 + o) * 1.02), X = x => Math.max(0, Math.min(100, x / mx * 100)).toFixed(1), mid = (+X(x0) + +X(x0 + o)) / 2;
  return `<div class="rptop"><span>Objectif du jour</span><b>${fx(D.base)}${D.next ? `<i> + ${fx(D.next)}</i>` : ''}<small> kcal</small></b>${D.adj ? `<span class="nd">Besoin de ton corps ${fx(D.need)} · objectif ${goalTxt(D.adj)}</span>` : ''}</div>
    <div class="rpb rpk${o ? ' br' : ''}" role="group" aria-label="${fx(t.kcal)} calories mangées${o ? `, ${fx(o)} dépensées, reste ${fx(net)}` : ''}, objectif ${fx(goal)}"><div class="n"><i style="left:${X(net)}%"></i><span style="left:clamp(48px,${X(net)}%,calc(100% - 52px))">${net < 0 ? '−' : ''}${fx(Math.abs(net))} <small>calories</small></span></div><div class="tw"><div class="t"><u class="v" style="width:${X(net)}%"></u>${o ? `<u class="o" style="left:${X(x0)}%;width:${(X(x0 + o) - X(x0)).toFixed(1)}%"></u>` : ''}${D.adj ? `<em style="left:${X(D.need)}%"></em>` : ''}<em class="g" style="left:${X(D.base)}%"></em></div>${D.next ? `<em class="r" style="left:${X(goal)}%"></em>` : ''}</div>
    ${o ? `<button type="button" class="rpout" data-rpout="${k}"><i style="left:${X(x0)}%;width:${(X(x0 + o) - X(x0)).toFixed(1)}%"></i><span style="left:clamp(70px,${mid.toFixed(1)}%,calc(100% - 70px))"><b>− ${fx(o)}</b> ${esc(D.T.filter(x => x.did).map(x => x.lab || x.n).join(' + '))}</span></button>` : ''}</div>`;
}
function repOutPane(k) {
  openPane({title: 'Ce que tu as dépensé', render: () => { const T = repDay(k).T.filter(x => x.did), g = v => fx(v) + ' g'; return T.map(x => { const q = repCost([x]); return `<div class="sec-label">${esc(cap(x.lab || x.n))}${x.at ? ' · ' + esc(tfr(x.at)) : ''}</div><div class="card xfilm"><table><tr><td>Effort</td><td>${esc(x.mix.n)}</td></tr><tr><td>Calories</td><td>${fx(x.kcal)}</td></tr><tr><td>Glucides</td><td>${g(q.c)}</td></tr><tr><td>Lipides</td><td>${g(q.f)}</td></tr><tr><td>Protéines</td><td>${g(q.p)}</td></tr></table></div>`; }).join(''); }});
}
document.addEventListener('click', e => { const b = e.target.closest?.('[data-rpout]'); if (b) repOutPane(b.dataset.rpout); });
const repSum = L => L.reduce((t, x) => ({kcal: t.kcal + +x.kcal, p: t.p + +x.p, c: t.c + +x.c, f: t.f + +x.f}), {kcal: 0, p: 0, c: 0, f: 0});
function repBars(t, G, add, plan, one, out) {
  const K = ['p', 'c', 'f'], mx = Math.max(...K.map(x => Math.max((one ? G[x][1] * 1.2 : G[x][2] * 1.05), (G.hot?.[x] || 0) * 1.08, (t[x] + (add?.[x] || 0)) * 1.06)));
  return `<div class="rpbs">${K.map(x => repBar(x, t[x], G[x], mx, G.hot?.[x], add ? add[x] : 0, plan, one, out ? out[x] : 0)).join('')}</div>`;
}
function repDayBars(k, t) { try { const D = repDay(k); return repBars(t, D.day, null, false, false, D.out.kcal ? D.out : null); } catch (e) { console.error(e); return ''; } }
const repItems = (k, m) => (fday(k).items || []).map((it, i) => ({...it, i})).filter(it => it.meal === m);
const repLater = (k, m) => { const a = mealBlk(m, k)?.a; return k === TODAY && a && tmin(a) > new Date().getHours() * 60 + new Date().getMinutes(); };
const RPCROSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg>';
const repList = L => `<div class="list rpl">${L.map(it => `<div class="rprow"><button type="button" class="rowbtn" data-fitem="${it.i}"><span><b>${esc(it.n)}</b><span class="meta">${fx(it.g)} g · P ${fx(it.p)} · G ${fx(it.c)} · L ${fx(it.f)}</span></span><span class="kc">${fx(it.kcal)}</span></button><button type="button" class="rpx" data-rpdel="${it.i}" aria-label="Retirer ${esc(it.n)}">${RPCROSS}</button></div>`).join('')}</div>`;
const repOff = (L, m) => L.length > 1 ? `<button type="button" class="rpall" data-rpall="${m}">Tout retirer</button>` : '';

function repPane(m) {
  openPane({title: mealLab(m, S.fday), rep: m, render: () => {
    const k = S.fday, L = repItems(k, m), t = repSum(L), G = repGoal(k, m), D = repDay(k), a = mealBlk(m, k)?.a, later = repLater(k, m) && L.length > 0, lab = mealLab(m, k).toLowerCase(), y = (fday(addDays(k, -1)).items || []).some(it => it.meal === m), pl = k >= FUEL_PLAN_FROM && menuFor(k).some(it => it.meal === m);
    return `<div class="card rpcard"><div class="rph"><b>${fx(t.kcal)}<small> / ${fx(fuelGoal(k).kcal)} kcal</small></b><span>${a ? tfr(a) : ''}${later ? ' · prévu' : ''}${k === TODAY ? '' : ' · ' + esc(fmtShort(k))}</span></div>${repBars(t, G, null, later, true)}</div>
      <div class="rph2"><span class="sec-label">Dans ce repas</span>${repOff(L, m)}</div>
      ${L.length ? repList(L) : `<div class="list"><p class="rpnone">Rien pour l'instant.</p>${pl ? `<button type="button" class="addbtn" data-fplanmeal="${m}">Remettre le ${esc(lab)} du plan</button>` : ''}${y ? `<button type="button" class="addbtn" data-fcopy="${m}">Reprendre celui de la veille</button>` : ''}</div>`}
      <div class="btnrow two rpbtn"><button type="button" class="btn ghost" data-fadd="${m}">Ajouter un aliment</button><button type="button" class="btn" data-rpplate="${m}">Ajouter une assiette</button></div>
      <details class="card xfilm" style="margin-top:14px"><summary>D'où viennent ces repères</summary><table><tr><td>Ce repas</td><td>${esc(G.why)}</td></tr>${D.tr ? `<tr><td>Trait rouge</td><td>l'optimal avec ton entraînement, ${fx(D.extra)} kcal de plus aujourd'hui</td></tr>` : ''}<tr><td>Protéines</td><td>1,6 à 2,4 g par kilo et par jour, partagées entre les repas</td></tr><tr><td>Glucides</td><td>dès 3 g par kilo, plus autour des séances</td></tr><tr><td>Lipides</td><td>20 à 35 % des calories, moins juste avant une séance</td></tr><tr><td>Ta journée</td><td>${fx(D.kcal)} kcal, pour ${fx(D.w, 1)} kg</td></tr></table></details>`; }});
}

/* ---------- ajouter une assiette ---------- */
const RP_KEY = 'tnr-assiette';
const rpSaved = () => { try { const o = JSON.parse(localStorage.getItem(RP_KEY) || 'null'); return o && Date.now() - o.t < 36e5 * 6 ? o : null; } catch (e) { return null; } };
const rpKeep = () => { try { localStorage.setItem(RP_KEY, JSON.stringify({m: RPS.m, k: S.fday, L: RPS.L, t: Date.now()})); } catch (e) {} };
const rpNum = (v, max) => Math.max(0, Math.min(max, +v || 0));
// Le texte rendu par Claude devient des assiettes propres : seulement des noms courts et des nombres entrent dans l'appli.
function rpParse(txt) {
  let s = String(txt || '').trim(); const h = s.match(/assiette=([\w-]+)/);
  if (h) try { s = new TextDecoder().decode(Uint8Array.from(atob(h[1].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))); } catch (e) { return null; }
  s = s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1); let j; try { j = JSON.parse(s); } catch (e) { return null; }
  if (j?.tnr !== 'assiette' || !Array.isArray(j.plates)) return null;
  const L = j.plates.slice(0, 8).map(p => ({n: String(p?.n || 'Assiette').slice(0, 60), pm: rpNum(p?.pm, 60), items: (Array.isArray(p?.items) ? p.items : []).slice(0, 30).map(i => ({n: String(i?.n || '').slice(0, 70), g: Math.round(rpNum(i?.g, 2000)), kcal: Math.round(rpNum(i?.kcal, 5000)), p: +rpNum(i?.p, 400).toFixed(1), c: +rpNum(i?.c, 600).toFixed(1), f: +rpNum(i?.f, 400).toFixed(1)})).filter(i => i.n && i.g > 0)})).filter(p => p.items.length);
  return L.length ? L : null;
}
function rpIn(txt) { const L = rpParse(txt); if (!L) { toast('Je ne trouve pas d\'assiette dans ce texte'); return false; } RPS.L.push(...L); rpKeep(); toast(L.length > 1 ? L.length + ' assiettes reçues' : 'Assiette reçue'); return true; }
function platePane(m) {
  const o = rpSaved(); RPS.m = m; RPS.L = o && o.m === m && o.k === S.fday ? o.L || [] : []; rpKeep();
  openPane({title: 'Ajouter une assiette', rep: m, plate: true, render: () => {
    const k = S.fday, L = repItems(k, m), t = repSum(L), add = repSum(RPS.L.flatMap(p => p.items)), G = repGoal(k, m), n = RPS.L.length, pm = n ? Math.max(...RPS.L.map(p => p.pm || 0)) : 0;
    return `<div class="card rpcard"><div class="rph"><b>${fx(t.kcal + add.kcal)}<small> / ${fx(fuelGoal(k).kcal)} kcal</small></b><span>${esc(mealLab(m, k))}${n ? `<br>dont ${fx(add.kcal)} en photo` : ''}</span></div>${repBars(t, G, n ? add : null, false, true)}${pm ? `<p class="rpwhy">Lu sur photo : vrai à ${fx(pm)} % près environ.</p>` : ''}</div>
      ${n ? `<button type="button" class="btn" style="margin-top:12px" data-rpadd>${n > 1 ? `Ajouter les ${n} assiettes` : 'Ajouter l\'assiette'}</button>` : ''}
      ${RPS.L.map((p, i) => `<div class="rph2"><span class="sec-label">${esc(p.n)}</span><button type="button" class="rpall" data-rppx="${i}">Retirer</button></div><div class="list rpl">${p.items.map((it, j) => `<div class="rprow"><div class="rowbtn"><span><b>${esc(it.n)}</b><span class="meta">P ${fx(it.p)} · G ${fx(it.c)} · L ${fx(it.f)} · ${fx(it.kcal)} kcal</span></span><label class="rpg"><input inputmode="numeric" value="${it.g}" data-rpg="${i}.${j}" aria-label="Grammes de ${esc(it.n)}">g</label></div><button type="button" class="rpx" data-rpix="${i}.${j}" aria-label="Retirer ${esc(it.n)}">${RPCROSS}</button></div>`).join('')}</div>`).join('')}
      <div class="sec-label">${n ? 'Une autre assiette' : 'Ton assiette en photo'}</div>
      <div class="xacts" style="grid-template-columns:1fr 1fr"><button type="button" data-rpgo>${xIc('vid')}<b>Photo</b><small>prendre ou importer</small></button><button type="button" data-rppaste>${xIc('imp')}<b>Coller</b><small>l'assiette copiée</small></button></div>
      ${n ? '' : '<ol class="otl rphow"><li>Pose ta main à plat à côté de l\'assiette : elle donne la taille.</li><li>Claude estime chaque ingrédient, sauces comprises.</li><li>« Envoyer dans l\'appli » te ramène ici, avec les jauges.</li></ol>'}
      ${L.length ? `<div class="rph2"><span class="sec-label">Déjà dans ce repas</span>${repOff(L, m)}</div>${repList(L)}` : ''}`; }});
}
async function rpAdd() {
  const k = S.fday, m = RPS.m, d = structuredClone(fday(k)), n = RPS.L.length; if (!n) return; d.items ||= [];
  for (const p of RPS.L) for (const it of p.items) d.items.push({n: it.n, g: it.g, kcal: it.kcal, p: it.p, c: it.c, f: it.f, meal: m, food: null, photo: true});
  RPS.L = []; try { localStorage.removeItem(RP_KEY); } catch (e) {}
  const w = saveDay(k, d); if (P.stack.at(-1)?.plate) { closePane(); if (!P.stack.length) repPane(m); } if (P.stack.at(-1)?.rep) paneRender(); await w; toast(n > 1 ? n + ' assiettes ajoutées' : 'Assiette ajoutée');
}
function rpOpen() {
  rpKeep(); if (/Android/i.test(navigator.userAgent)) location.href = 'intent://' + RP_URL.replace(/^https:\/\//, '') + '#Intent;scheme=https;package=com.anthropic.claude;S.browser_fallback_url=' + encodeURIComponent(RP_URL) + ';end'; else window.open(RP_URL, '_blank', 'noopener');
}
// Après une quantité modifiée ou un aliment ajouté : on revient à la page du repas, pas à l'écran d'avant.
function repBack() { if (!P.stack.some(v => v.rep)) return false; while (P.stack.length && !P.stack.at(-1).rep) closePane(); return true; }
// Une assiette qui arrive par le lien de la page Claude, ou par « Partager » : elle attend que les données soient là.
async function rpArrive(txt) {
  for (let i = 0; i < 240 && !(S.status === 'ready' && S.tsetReady); i++) await new Promise(r => setTimeout(r, 250));
  if (S.status !== 'ready') return;
  const o = rpSaved(), h = new Date().getHours(), m = o?.m || (h < 11 ? 'breakfast' : h < 15 ? 'lunch' : h < 19 ? 'snack' : 'dinner'), k = o && o.k <= TODAY ? o.k : TODAY;
  closeAllPanes(); go('N'); setTab('today'); S.fday = k; renderMod(true); repPane(m); platePane(m); if (rpIn(txt)) paneRender();
}
function rpHash() { if (!/^#assiette=/.test(location.hash)) return; const x = location.hash; history.replaceState(null, '', location.pathname + location.search); rpArrive(x); }
addEventListener('hashchange', rpHash); setTimeout(rpHash, 0);
document.addEventListener('click', async e => {
  const at = q => e.target.closest?.(q); let b;
  if ((b = at('[data-repm]'))) { repPane(b.dataset.repm); return; }
  if ((b = at('[data-rpplate]'))) { platePane(b.dataset.rpplate); return; }
  if ((b = at('[data-rpdel]'))) { const d = structuredClone(fday(S.fday)), x = d.items[+b.dataset.rpdel]; d.items.splice(+b.dataset.rpdel, 1); saveDay(S.fday, d); toast(`${x?.n || 'Aliment'} retiré`); return; }
  if ((b = at('[data-rpall]'))) { const d = structuredClone(fday(S.fday)); d.items = (d.items || []).filter(it => it.meal !== b.dataset.rpall); saveDay(S.fday, d); toast('Repas vidé'); return; }
  if ((b = at('[data-rppx]'))) { RPS.L.splice(+b.dataset.rppx, 1); rpKeep(); paneRender(); return; }
  if ((b = at('[data-rpix]'))) { const [i, j] = b.dataset.rpix.split('.').map(Number); RPS.L[i].items.splice(j, 1); if (!RPS.L[i].items.length) RPS.L.splice(i, 1); rpKeep(); paneRender(); return; }
  if (at('[data-rpadd]')) { rpAdd(); return; }
  if (at('[data-rpgo]')) { rpOpen(); return; }
  if (at('[data-rppaste]')) { let t = ''; try { t = await navigator.clipboard.readText(); } catch (err) { t = prompt('Colle ici l\'assiette copiée') || ''; } if (t && rpIn(t)) paneRender(); }
});
document.addEventListener('change', e => {
  const v = e.target.dataset?.rpg; if (!v) return; const [i, j] = v.split('.').map(Number), it = RPS.L[i]?.items[j], g = Math.round(+String(e.target.value).replace(',', '.')); if (!it || !(g > 0 && g <= 2000)) { paneRender(); return; }
  const r = g / it.g; for (const x of ['kcal', 'p', 'c', 'f']) it[x] = +(it[x] * r).toFixed(1); it.kcal = Math.round(it.kcal); it.g = g; rpKeep(); paneRender();
});
