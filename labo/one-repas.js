/* ================= Un repas = une page : ses jauges, ses aliments, ses assiettes (bêta v225, décembre 2026) =================
   · Ce qu'il a mangé ne bouge pas : ses séances font AVANCER l'objectif (demande d'Oscar, 26 décembre 2026). En rouge = ce qu'elles ajoutent.
   · Jauges : Min, Opti et Max du jour, séances comprises ; Opti seul pour un repas.
     Elles viennent de la science, de son poids et de sa journée, pas de ce qu'il mange d'habitude :
     protéines 1,6 / 2 / 2,4 g/kg (Morton 2018, Jäger 2017) ; lipides 20 / 28 / 35 % des kcal (Thomas 2016) ;
     glucides : le reste des kcal, dès 3 g/kg (Burke 2019). La répartition entre les repas est notre choix, pas une norme.
   · Une assiette en photo : labo/one-plate.js. */
const RPS = {m: null, L: []};
const RPC = {p: ['Protéines', '#E0352B'], c: ['Glucides', '#2F7BF5'], f: ['Lipides', '#E8900A']};
// Ce qu'une séance FAITE a coûté, en plus du calme. 0 = rien de noté.
// · Muscu : ses vraies séries, passées dans le moteur des 3 filières. Vérifié sur 6 séances mesurées à l'air expiré (4 études, 2003 à 2026) :
//   7 % d'écart en moyenne. La montre ne compte pas : une Garmin affichait 305 kcal pour 141 mesurées (2026).
// · Piste : moitié moteur, moitié montre (elle voit l'échauffement et la marche), moins les 25 % que les Garmin récentes comptent en trop.
// · Ni carnet ni séance connue : la durée et le ressenti, à la dépense moyenne de ces séances.
function repReal(k, kind) {
  const B = bodyWk(k), gym = kind === 'gym', q = gym ? 'gym' : 'track', a = (gym ? gymAct : trackAct)(k), note = M(k, q + 'Rpe') || 0; let e = 0, min = 0;
  try { for (const l of en3Log(k, kind)) { const r = en3Ses(l, kind, k); if (r) { e += r.kcal; min += +l.min || (gym ? 80 : 90); } } if (!e && (note || en3Seen(k, kind) || kindDone(k, kind))) { const r = en3Guess(k, kind); if (r) { e = r.kcal; min = M(k, q + 'Min') || (gym ? 85 : 90); } } } catch (x) { console.error(x); }
  const w = !gym && a?.kcal > 0 ? a.kcal / 1.25 - B.bmr / 1440 * Math.max(min || a.min || 0, a.min || 0) : 0;
  if (e) return w > e * .6 && w < e * 1.7 ? (e + w) / 2 : e; if (w > 0) return w;
  const L = logsOn(k).filter(x => x.kind === kind && x.min), kc = (m, r) => (gym ? .039 : .052) * B.w * m * (.58 + .06 * (r || 7));
  return L.length ? L.reduce((t, x) => t + kc(x.min, x.rpe), 0) : note ? kc(M(k, q + 'Min') || (gym ? 90 : 75), note) : 0;
}
// Une séance qu'il a supprimée lui-même n'est plus faite, même si la montre a gardé une activité ce jour-là (v275).
function repDid(k, kind) { return kindDone(k, kind) || !Object.values(S.logs).some(l => l.undone && l.deleted && l.date === k && l.kind === kind) && ((kind === 'gym' ? gymAct : trackAct)(k)?.min || 0) >= 10; }
// Une séance à venir : ce que coûteront SES lignes (un 5 × 200 m coûte plus que des départs). Sans lignes : la moyenne de ses séances du même type.
function repKcalSes(k, kind) {
  const real = repDid(k, kind) ? repReal(k, kind) : 0, w = bodyWk(k).w, cl = v => Math.max(100, Math.min(1100, v)); if (real > 0) return Math.min(1500, real);
  try { const p = en3Due(k, kind), r = en3Plan(p, kind, k); if (r) return cl(r.kcal); } catch (e) { console.error(e); }
  const L = []; for (let i = 1; i <= 90 && L.length < 8; i++) { const d = addDays(k, -i), v = repDid(d, kind) ? repReal(d, kind) : 0; if (v > 0) L.push(v); }
  return cl(L.length >= 2 ? mean(L) : (kind === 'gym' ? 3.4 : 4.7) * w);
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
  // Plusieurs morceaux (les zones du cœur) : chacun son mélange, pesé par ce qu'il a brûlé.
  if (Array.isArray(x)) { const o = {c: 0, f: 0, p: 0, by: {a: {c: 0, f: 0, p: 0}, l: {c: 0, f: 0, p: 0}, o: {c: 0, f: 0, p: 0}}}; let h = 0; for (const [q, e] of hrParts(x, min)) { const m = repMixHr(q, min); h += q * e; for (const j of 'cfp') { o[j] += e * m[j]; o.by.o[j] += e * m.by.o[j]; } o.by.l.c += e * m.by.l.c; } o.n = o.by.l.c >= .017 ? 'Aérobie et lactique' : h < .74 ? 'Aérobie facile' : 'Aérobie'; return o; }
  const T = [[.5, .44], [.656, .46], [.74, .51], [.838, .76], [.92, .9], [1, .98]], i = T.findIndex(q => x <= q[0]), a = i <= 0 ? null : T[i - 1], b = T[i < 0 ? T.length - 1 : i];
  let g = a ? a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]) : b[1]; g = Math.max(.3, g - .08 * Math.max(0, (min || 0) / 60 - 1));
  const p = min > 90 ? .1 : .05, c = g * (1 - p), l = Math.min(c, clamp((x - .86) / .1, 0, 1) * .06 * 9.8); return {c, f: (1 - g) * (1 - p), p, by: {a: {c: 0, f: 0, p: 0}, l: {c: l, f: 0, p: 0}, o: {c: c - l, f: (1 - g) * (1 - p), p}}, n: x < .74 ? 'Aérobie facile' : x < .89 ? 'Aérobie' : 'Aérobie et lactique'};
}
function repMix(k, kind, a) {
  try { const v = typeof en3KindMix === 'function' && en3KindMix(k, kind); if (v) return v; } catch (e) { console.error(e); }
  if (kind === 'gym') return {c: .75, f: .2, p: .05, n: 'Force, alactique'};
  const l = logsOn(k).find(x => x.kind === 'track'), pl = (l?.plan && planById(l.plan)) || planForK(k, 'track'), x = (l?.name || '') + ' ' + (pl ? pl.name + ' ' + (pl.title || '') : ''), I = l?.items || pl?.items || [];
  const D = I.filter(it => SPRINT_CATS.includes(exOf(it.ex).cat)).flatMap(it => Array.isArray(it.reps) ? it.reps.map(r => +r.dist || 0) : it.seq || [+it.dist || 0]), far = Math.max(0, ...D);
  if (/lactique|endurance.{0,12}vitesse|endurance vitesse/i.test(x) && !/alactique/i.test(x) || far >= 100 && !/tempo/i.test(x)) return {c: .85, f: .1, p: .05, n: 'Sprint, lactique'};
  if (!l && !pl || /tempo|footing/i.test(x)) return a?.avgHr ? repMixHr(actHr(a), a.min) : repMixHr(.75, 45);
  return {c: .65, f: .3, p: .05, n: 'Sprint, alactique'};
}
// Les autres activités de la journée : leur mélange, pondéré par ce que chacune a coûté (montre, trajets à vélo, activités notées).
function repMixMore(k, E, skip, nc) {
  const L = (G(k, 'acts') || []).filter(a => !skip.includes(a) && a.avgHr && a.min).map(a => [actNet(a, E.w, E.age, E.bmr / 1440), repMixHr(actHr(a), a.min)]).concat(manActs(k).filter(a => !nc || a.t !== 'class').map(a => [manKcal(a) * E.w, repMixHr(manHr(a), a.min)])).filter(x => x[0] > 0), t = L.reduce((a, x) => a + x[0], 0);
  if (!t) return repMixHr(.7, 30); const m = q => L.reduce((a, x) => a + x[0] * x[1][q], 0) / t; const z = L.reduce((a, x) => a + x[0] * x[1].by.l.c, 0) / t; return {c: m('c'), f: m('f'), p: m('p'), by: {a: {c: 0, f: 0, p: 0}, l: {c: z, f: 0, p: 0}, o: {c: m('c') - z, f: m('f'), p: m('p')}}, n: L.sort((a, b) => b[0] - a[0])[0][1].n};
}
// En grammes : ce que des séances ont pris.
function repCost(T) { return T.reduce((o, x) => ({kcal: o.kcal + x.kcal, p: o.p + x.kcal * x.mix.p / 4, c: o.c + x.kcal * x.mix.c / 4, f: o.f + x.kcal * x.mix.f / 9}), {kcal: 0, p: 0, c: 0, f: 0}); }
// Tout ce qui fait bouger la journée : les séances faites, celles encore prévues (sauf si elle a déjà été faite un jour d'avant),
// et les autres activités (montre, vélo, activité notée) au-dessus de son activité habituelle, déjà comptée dans le jour normal.
function repTrain(k) {
  const E = energyWeek(k), T = [], race = typeof crsOn === 'function' && crsOn(k); let seen = 0;
  for (const [kind, c, n] of [['gym', 'muscu', 'muscu'], ['track', 'athle', 'piste']]) {
    const did = repDid(k, kind), rx = kind === 'track' && race && !en3Log(k, 'track').length ? btRace(k, race) : null;
    // Un jour de course : l'échauffement et ses tours, comme pour ses batteries.
    if (rx) { const m = t => { const d = new Date(t); return d.getHours() * 60 + d.getMinutes(); }; if (did) seen += repReal(k, kind); T.push({n: 'course', d: 'ta', at: tstr(m(rx.a)), a: m(rx.a), b: m(rx.t), kcal: rx.r.kcal, did: rx.did, mix: en3Mix(rx.r)}); continue; }
    const b = dayPlan(k).find(x => x.c === c), pl = planForK(k, kind), before = pl && !did && logs().some(l => l.plan && l.plan === pl.id && l.date < k && l.date >= addDays(k, -6));
    if (did ? false : k < TODAY || !b && !pl || before || kindSkip(k, kind) || k === TODAY && M(k, 'closed')) continue;
    const a = did && (kind === 'gym' ? gymAct : trackAct)(k), at = a?.start && /^\d\d:\d\d/.test(a.start) ? a.start.slice(0, 5) : b?.a, t0 = at ? tmin(at) : null;
    if (did) seen += repReal(k, kind);
    T.push({n, d: 'ta', at, a: t0, b: t0 == null ? null : a?.min && at === a.start?.slice(0, 5) ? t0 + Math.max(a.el || a.min, +en3Log(k, kind)[0]?.min || 0) : b ? tmin(b.b) : t0 + 90, kcal: repKcalSes(k, kind), did, mix: repMix(k, kind, a || null)});
  }
  // Le cours qu'il donne : compté dès le matin, comme une séance prévue (clsDue), puis tel que son journal l'a écrit.
  const cb = dayPlan(k).find(x => x.c === 'cours'), man = manActs(k), cn = man.find(a => a.t === 'class'), cp = cn ? null : clsDue(k), ca = cn || cp, ck = ca ? manKcal(ca) * E.w : 0;
  const more = Math.min(2500, (k <= TODAY ? activeKcal(k, E.w, E.age, E.bmr) : 0) + (cp ? ck : 0) - seen - E.aR), cv = more >= 60 ? Math.min(ck, more) : 0, rest = more - cv;
  if (cv) T.push({n: 'cours', d: 'ton', at: cb?.a, a: cb ? tmin(cb.a) : null, b: cb ? tmin(cb.b) : null, kcal: rest >= 60 ? cv : more, did: !cp || k === TODAY && new Date().getHours() * 60 + new Date().getMinutes() >= tmin(cb.b), lab: 'cours collectif', mix: repMixHr(manHr(ca), ca.min)});
  if (rest >= 60) {
    const own = actsOwn(k), A = (G(k, 'acts') || []).filter(a => !own.includes(a) && a.min && /^\d\d:\d\d/.test(a.start || '')).sort((x, y) => y.min - x.min)[0], t0 = A ? tmin(A.start.slice(0, 5)) : null, bk = !A && G(k, 'bikeMin') >= 5 && !man.some(a => a.t !== 'class');
    T.push({n: 'activité', d: 'ton', at: A?.start.slice(0, 5), a: t0, b: A ? t0 + (A.el || A.min) : null, kcal: rest, did: true, lab: bk ? 'trajets à vélo' : A && ACT[A.type]?.[0] ? ACT[A.type][0].toLowerCase() : null, mix: repMixMore(k, E, own, !!cv)});
  }
  return T;
}
// Le jour. nrm = Min, Opti, Max d'un jour normal ; add = ce que les séances ajoutent (faites et prévues), en kcal et en grammes ;
// p, c, f = Min, Opti, Max du jour, avancés d'autant. out = ce qui est déjà brûlé (page de l'effort).
// need = ce dont le corps a besoin un jour sans séance ; base = SON objectif : le besoin, plus ou moins l'écart choisi (goalOf).
function repDay(k) {
  const E = energyWeek(k), adj = goalOf(k).adj, w = E.w, need = Math.round((E.rest + E.aR) / 10) * 10, base = need + adj, T = repTrain(k); T.forEach(x => { x.kcal = Math.round(x.kcal / 10) * 10; });
  const add = repCost(T), P = protKg(k) * w, F = need * .28 / 9, C = Math.max(3 * w, (need - P * 4 - F * 9) / 4);
  const nrm = {p: [1.6 * w, P, 2.4 * w], c: [Math.min(3 * w, C * .85), C, Math.max(C * 1.15, 5 * w)], f: [need * .2 / 9, F, need * .35 / 9]}, mv = q => nrm[q].map(v => v + add[q]);
  return {kcal: base + add.kcal, base, need, adj, extra: add.kcal, w, tr: T.length > 0, T, out: repCost(T.filter(x => x.did)), add, nrm, p: mv('p'), c: mv('c'), f: mv('f')};
}
// Un repas : sa part de la journée (Opti), séances comprises ; nrm = sa part un jour sans séance. La journée se partage entre les repas du jour.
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
  const n = D.nrm, r = {p: [0, D.p[1] / N.length, 0], c: [0, n.c[1] * sh + D.add.c * add[m], 0], f: [0, D.f[1] * wf(m) / sf, 0], nrm: {p: [0, n.p[1] / N.length, 0], c: [0, n.c[1] * sh, 0], f: [0, n.f[1] * sh, 0]}};
  r.why = o.pre && o.post ? 'Entre deux séances : des glucides, peu de gras.' : o.pre ? `Avant ${o.pre.d} ${o.pre.n} de ${tfr(o.pre.at)} : des glucides, peu de gras.` : o.post ? `Après ${o.post.d} ${o.post.n} : glucides et protéines pour récupérer.` : D.tr ? 'Loin de tes séances : un repas équilibré.' : 'Jour sans séance : un peu moins de glucides.'; return r;
}
// Une jauge, comme Oscar l'a demandée : au-dessus, un petit trait et les grammes où il en est ; dans la barre, des traits discrets ;
// dessous, en petit et en gris, Min / Opti / Max pour la journée, ou Opti seul pour un repas (one). Rien d'autre, pas même « g ».
// Les trois barres ont la MÊME échelle (mx, en grammes) : 80 g de lipides et 80 g de glucides tombent au même endroit.
// La zone rouge (g0 = l'optimal d'un jour normal) = ce que les séances ont ajouté à l'optimal. La partie claire = une assiette pas encore ajoutée, ou un repas prévu.
function repBar(k, v, G, mx, g0, add = 0, plan = false, one = false) {
  const t = v + add, z = g0 != null && G[1] - g0 >= 1 ? G[1] - g0 : 0, L = one ? [['Opti', G[1]]] : [['Min', G[0]], ['Opti', G[1]], ['Max', G[2]]], pc = x => Math.min(100, x / mx * 100), X = x => Math.max(0, pc(x)).toFixed(1);
  // Les noms s'écartent s'ils se touchent (petites valeurs) ; un fil relie chaque nom à son trait, qui reste à sa vraie place.
  const at = L.map(([, x]) => pc(x)), GAP = 9; if (!one) { at[0] = Math.min(at[0], at[1] - GAP); at[2] = Math.max(at[2], at[1] + GAP); if (at[0] < 3.5) { at[0] = 3.5; at[1] = Math.max(at[1], 3.5 + GAP); at[2] = Math.max(at[2], at[1] + GAP); } if (at[2] > 96) { at[2] = 96; at[1] = Math.min(at[1], 96 - GAP); at[0] = Math.min(at[0], 96 - 2 * GAP); } }
  const zc = (pc(g0 || 0) + pc(G[1])) / 2, zx = Math.abs(zc - pc(t)) >= 17 ? zc : zc < pc(t) ? pc(t) - 17 < 5 ? pc(t) + 17 : pc(t) - 17 : pc(t) + 17 > 94 ? pc(t) - 17 : pc(t) + 17;
  return `<div class="rpb" style="--mc:${RPC[k][1]}" role="img" aria-label="${RPC[k][0]} : ${fx(t)} g. ${L.map(([n, x]) => ({Min: 'Minimum', Opti: 'Optimal', Max: 'Maximum'})[n] + ' ' + fx(x)).join(', ')}.${z ? ` Dont ${fx(z)} pour l'entraînement.` : ''}"><b>${RPC[k][0]}</b>
    <div class="n"><i style="left:${X(t)}%"></i><span style="left:clamp(8px,${X(t)}%,calc(100% - 12px))">${fx(t)}</span>${z ? `<span class="zp" style="left:clamp(16px,${Math.min(100, Math.max(0, zx)).toFixed(1)}%,calc(100% - 18px))">+ ${fx(z)}</span>` : ''}</div>
    <div class="tw"><div class="t">${z ? `<u class="z" style="left:${X(g0)}%;width:${(X(G[1]) - X(g0)).toFixed(1)}%"></u>` : ''}${add || plan ? `<u class="a" style="width:${X(t)}%"></u>` : ''}${plan ? '' : `<u class="v" style="width:${X(v)}%"></u>`}${L.map(([, x]) => `<em style="left:${X(x)}%"></em>`).join('')}</div></div>
    <svg class="f" viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true">${L.map(([, x], i) => `<path d="M${X(x)} 0 ${at[i].toFixed(1)} 6"/>`).join('')}</svg>
    <div class="l">${L.map(([n, x], i) => `<span style="left:${at[i].toFixed(1)}%">${n}<br>${fx(x)}</span>`).join('')}</div></div>`;
}
// Le haut de la page Nutrition : l'objectif du jour en grand (séances comprises), ce qu'il reste à manger, puis la barre.
// Vert = ce qu'il a mangé. Zone rouge = ce que son activité ajoute à l'objectif, et juste « + le nombre » dessous (v244 : ni tiret, ni liste).
// Atteint = à 5 % près. La note du jour, elle, compte chaque écart (v275, jrN).
function repTop(k, t) {
  const D = repDay(k), e = D.extra, goal = D.kcal, left = goal - t.kcal, need = D.need + e, mx = Math.max(goal, t.kcal, D.adj ? need : 0) * 1.04, X = x => Math.max(0, Math.min(100, x / mx * 100)).toFixed(1), hw = Math.round(6 + `+ ${fx(e)}`.length * 4.5);
  const say = t.kcal >= goal * .95 && t.kcal <= goal * 1.05 ? 'Objectif atteint' : left > 0 ? `Il te ${k < TODAY ? 'manquait' : 'reste'} ${fx(left)} kcal` : `${fx(-left)} kcal au-dessus`;
  return `<div class="rptop"><span>Objectif du jour${iB('besoin')}</span><b>${fx(goal)}<small> kcal</small></b>${D.adj ? `<span class="nd">Besoin de ton corps ${fx(need)} · objectif ${goalTxt(D.adj)}</span>` : ''}<span class="rst">${say}</span></div>
    <div class="rpb rpk${e ? ' br' : ''}" role="group" aria-label="${fx(t.kcal)} calories mangées, objectif ${fx(goal)}${e ? `, dont ${fx(e)} pour l'entraînement` : ''}"><div class="n"><i style="left:${X(t.kcal)}%"></i><span style="left:clamp(54px,${X(t.kcal)}%,calc(100% - 58px))">${fx(t.kcal)} <small>${t.kcal >= 2 ? 'mangées' : 'mangée'}</small></span></div><div class="tw"><div class="t">${e ? `<u class="z" style="left:${X(D.base)}%;width:${(X(goal) - X(D.base)).toFixed(1)}%"></u>` : ''}<u class="v" style="width:${X(t.kcal)}%"></u>${D.adj ? `<em style="left:${X(need)}%"></em>` : ''}<em class="g" style="left:${X(goal)}%"></em></div></div>
    ${e ? `<button type="button" class="rpout" data-rpout="${k}" aria-label="${fx(e)} calories en plus : le détail"><span style="left:clamp(${hw}px,${((+X(D.base) + +X(goal)) / 2).toFixed(1)}%,calc(100% - ${hw}px))"><b>+ ${fx(e)}</b></span></button>` : ''}</div>`;
}
// Ce que chaque filière a brûlé, en grammes : la somme des lignes = ce qui est ajouté à l'objectif (demande d'Oscar, 28 décembre 2026).
function repBy(T) {
  const t = repCost(T), R = [['a', 'Alactique'], ['l', 'Lactique'], ['o', 'Aérobie']].map(([q, n]) => [q, n, ...['c', 'f', 'p'].map(m => T.reduce((s, x) => s + x.kcal * (x.mix.by ? x.mix.by[q][m] : q === 'o' ? x.mix[m] : 0) / (m === 'f' ? 9 : 4), 0))]), tot = [t.c, t.f, t.p];
  // Les arrondis tombent juste : la ligne aérobie prend la différence.
  const V = R.map(r => r.slice(2).map(Math.round)), S3 = tot.map(Math.round); S3.forEach((s, i) => { V[2][i] = Math.max(0, s - V[0][i] - V[1][i]); });
  return `<div class="card rpby"><div class="chead"><b class="num">${fx(t.kcal)} kcal</b></div>${en3Fuel(t)}<table><tr><th></th><th>Glucides</th><th>Lipides</th><th>Protéines</th></tr>${R.map((r, j) => `<tr><td><i style="background:var(--f${{a: 1, l: 2, o: 3}[r[0]]})"></i>${r[1]}</td>${V[j].map(v => `<td class="num">${v ? fx(v) + ' g' : '–'}</td>`).join('')}</tr>`).join('')}</table></div>`;
}
// Le détail : ce que chaque séance a brûlé (ou brûlera), donc ce qu'elle ajoute à l'objectif.
function repOutPane(k) {
  openPane({title: 'Carburant de tes séances', inf: 'depense', render: () => {
    const T = repDay(k).T, own = actsOwn(k);
    // La montre affiche plus : elle ajoute la dépense au repos, et les Garmin récentes comptent 17 à 30 % de trop.
    const wt = L => { const x = L.length === 1 && L[0].did ? L[0] : null, v = !x ? 0 : x.n === 'activité' ? (G(k, 'acts') || []).reduce((s, a) => s + (own.includes(a) ? 0 : +a.kcal || 0), 0) : +{muscu: gymAct, piste: trackAct}[x.n]?.(k)?.kcal || 0; return x && v >= x.kcal + 60 ? `<p class="rpw">Ta montre dit ${fx(v)} kcal : repos compris, et souvent trop.</p>` : ''; };
    const card = (h, L) => `<div class="sec-label">${esc(h)}</div>${repBy(L)}${wt(L)}`;
    return (T.length > 1 ? card('Ajouté à ton objectif', T) : '') + T.map(x => card(cap(x.lab || x.n) + (x.did ? '' : x.d === 'ton' ? ' prévu' : ' prévue') + (x.at ? ' · ' + tfr(x.at) : ''), [x])).join(''); }});
}
document.addEventListener('click', e => { const b = e.target.closest?.('[data-rpout]'); if (b) repOutPane(b.dataset.rpout); });
const repSum = L => L.reduce((t, x) => ({kcal: t.kcal + +x.kcal, p: t.p + +x.p, c: t.c + +x.c, f: t.f + +x.f}), {kcal: 0, p: 0, c: 0, f: 0});
function repBars(t, G, add, plan, one) {
  const K = ['p', 'c', 'f'], mx = Math.max(...K.map(x => Math.max(one ? G[x][1] * 1.2 : G[x][2] * 1.05, (t[x] + (add?.[x] || 0)) * 1.06)));
  return `<div class="rpbs">${K.map(x => repBar(x, t[x], G[x], mx, G.nrm[x][1], add ? add[x] : 0, plan, one)).join('')}</div>`;
}
/* Les 3 ronds du jour (demande d'Oscar, 23 décembre 2026) : le bout du rond = le maximum. Depuis la v244, le rond est la jauge droite,
   courbée : la grande marque blanche = l'optimal, la petite = le minimum, et la partie rouge pousse l'optimal, comme sur les calories.
   Toucher un rond montre sa barre droite (Min, Opti, Max) juste dessous ; le retoucher la referme. Au-delà du maximum, un 2e tour plus clair.
   s = les grammes que l'activité ajoute à l'optimal : la partie rouge, juste avant la grande marque, et le chiffre dessous. */
function repRing(x, v, G, s, big, on) {
  const C = 2 * Math.PI * 42, w = big ? 9 : 8, f = G[2] > 0 ? v / G[2] : 0, an = v => v / G[2] * 2 * Math.PI - Math.PI / 2, p = (a, r) => `${(50 + r * Math.cos(a)).toFixed(2)} ${(50 + r * Math.sin(a)).toFixed(2)}`, mk = (v, d) => `M${p(an(v), 42 - w / 2 - d)}L${p(an(v), 42 + w / 2 + d)}`;
  // Le bout rond dépasse d'une demi-épaisseur : on la retire, pour que la fin de l'arc tombe pile sur les grammes.
  const arc = (q, col) => `<circle cx="50" cy="50" r="42" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="${(C - (q >= 1 ? C : Math.max(.01, q * C - w / 2))).toFixed(2)}" transform="rotate(-90 50 50)"${q * C > .8 ? '' : ' style="opacity:0"'}/>`, q = s >= 1 ? s / G[2] * C : 0;
  return `<button type="button" class="ringbtn${big ? ' main' : ''}" style="--mc:${RPC[x][1]}" data-nring="${x}" aria-expanded="${on}" aria-label="${RPC[x][0]} : ${fx(v)} g. Minimum ${fx(G[0])}, optimal ${fx(G[1])}, maximum ${fx(G[2])}${q ? `, dont ${fx(s)} pour l'entraînement` : ''}"><svg class="ring ${big ? 'lg' : 'sm'}" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" fill="none" stroke="var(--card2)" stroke-width="${w}"/>${q ? `<circle class="z" cx="50" cy="50" r="42" fill="none" stroke-width="${w}" stroke-dasharray="${q.toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-(G[1] - s) / G[2] * C).toFixed(2)}" transform="rotate(-90 50 50)"/>` : ''}${arc(clamp(f, 0, 1), 'var(--mc)')}${arc(clamp(f - 1, 0, 1), 'color-mix(in srgb,var(--mc) 55%,var(--fg))')}<path class="mko" d="${mk(G[1], 2.4)}"/><path class="mkn" d="${mk(G[0], -.6)}"/><path class="mkm" d="${mk(G[1], 2.4)}"/></svg><b class="num">${fx(v)}<small> g</small></b><span>${RPC[x][0]}${q ? `<i>+ ${fx(s)} g</i>` : ''}</span></button>`;
}
function repDayBars(k, t) { try {
  const D = repDay(k), on = S.nring || '', x = on || S.nringL || 'c', mx = Math.max(D[x][2] * 1.05, t[x] * 1.06);
  return `<div class="nrings${on ? ' sel' : ''}"><div class="rings">${['p', 'c', 'f'].map(q => repRing(q, t[q], D[q], D.add[q], q === 'c', q === on)).join('')}</div>
    <div class="nrd${on ? ' on' : ''}"${on ? '' : ' aria-hidden="true"'}><div>${repBar(x, t[x], D[x], mx, D.nrm[x][1])}${on ? iB(x) : ''}</div></div></div>`;
} catch (e) { console.error(e); return ''; } }
document.addEventListener('click', e => { const b = e.target.closest?.('[data-nring]'); if (!b) return; const x = b.dataset.nring; S.nringL = x; S.nring = S.nring === x ? null : x; renderMod(); });
const repItems = (k, m) => (fday(k).items || []).map((it, i) => ({...it, i})).filter(it => it.meal === m);
const repLater = (k, m) => { const a = mealBlk(m, k)?.a; return k === TODAY && a && tmin(a) > new Date().getHours() * 60 + new Date().getMinutes(); };
const RPCROSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg>';
const repList = L => `<div class="list rpl">${L.map(it => `<div class="rprow"><button type="button" class="rowbtn" data-fitem="${it.i}"><span><b>${esc(it.n)}</b><span class="meta">${fx(it.g)} g · P ${fx(it.p)} · G ${fx(it.c)} · L ${fx(it.f)}</span></span><span class="kc">${fx(it.kcal)}</span></button><button type="button" class="rpx" data-rpdel="${it.i}" aria-label="Retirer ${esc(it.n)}">${RPCROSS}</button></div>`).join('')}</div>`;
const repOff = (L, m) => L.length > 1 ? `<button type="button" class="rpall" data-rpall="${m}">Tout retirer</button>` : '';

function repPane(m) {
  openPane({title: mealLab(m, S.fday), inf: 'kcal', rep: m, render: () => {
    const k = S.fday, L = repItems(k, m), t = repSum(L), G = repGoal(k, m), D = repDay(k), a = mealBlk(m, k)?.a, later = repLater(k, m) && L.length > 0, lab = mealThe(mealLab(m, k)), y = (fday(addDays(k, -1)).items || []).some(it => it.meal === m), pl = k >= FUEL_PLAN_FROM && menuFor(k).some(it => it.meal === m);
    return `<div class="card rpcard"><div class="rph"><b>${fx(t.kcal)}<small> / ${fx(fuelGoal(k).kcal)} kcal</small></b><span>${a ? tfr(a) : ''}${later ? ' · prévu' : ''}${k === TODAY ? '' : ' · ' + esc(fmtShort(k))}</span></div>${repBars(t, G, null, later, true)}</div>
      <div class="rph2"><span class="sec-label">Dans ce repas</span>${repOff(L, m)}</div>
      ${L.length ? repList(L) : `<div class="list"><p class="rpnone">Rien pour l'instant.</p>${pl ? `<button type="button" class="addbtn" data-fplanmeal="${m}">Remettre ${esc(lab)} du plan</button>` : ''}${y ? `<button type="button" class="addbtn" data-fcopy="${m}">Reprendre celui de la veille</button>` : ''}</div>`}
      <div class="btnrow two rpbtn"><button type="button" class="btn ghost" data-fadd="${m}">Ajouter un aliment</button><button type="button" class="btn" data-rpplate="${m}">${asiBasket(k, m).length ? 'Finir l\'assiette' : 'Ajouter une assiette'}</button></div>
      <details class="card xfilm" style="margin-top:14px"><summary>D'où viennent ces repères</summary><table><tr><td>Ce repas</td><td>${esc(G.why)}</td></tr>${D.extra ? `<tr><td>Zone rouge</td><td>ce que ton entraînement ajoute : ${fx(D.extra)} kcal sur la journée</td></tr>` : ''}<tr><td>Protéines</td><td>1,6 à 2,4 g par kilo et par jour, partagées entre les repas</td></tr><tr><td>Glucides</td><td>dès 3 g par kilo, plus autour des séances</td></tr><tr><td>Lipides</td><td>20 à 35 % des calories, moins juste avant une séance</td></tr><tr><td>Ta journée</td><td>${fx(D.kcal)} kcal, pour ${fx(D.w, 1)} kg</td></tr></table></details>`; }});
}

/* ---------- ajouter une assiette : labo/one-plate.js ---------- */
// Après une quantité modifiée ou un aliment ajouté : on revient à la page du repas, pas à l'écran d'avant.
function repBack() { if (!P.stack.some(v => v.rep)) return false; while (P.stack.length && !P.stack.at(-1).rep) closePane(); return true; }
document.addEventListener('click', async e => {
  const at = q => e.target.closest?.(q); let b;
  if ((b = at('[data-repm]'))) { repPane(b.dataset.repm); return; }
  if ((b = at('[data-rpdel]'))) { const d = structuredClone(fday(S.fday)), x = d.items[+b.dataset.rpdel]; d.items.splice(+b.dataset.rpdel, 1); saveDay(S.fday, d); toast(`${x?.n || 'Aliment'} retiré`); return; }
  if ((b = at('[data-rpall]'))) { const d = structuredClone(fday(S.fday)); d.items = (d.items || []).filter(it => it.meal !== b.dataset.rpall); saveDay(S.fday, d); toast('Repas vidé'); return; }
});
