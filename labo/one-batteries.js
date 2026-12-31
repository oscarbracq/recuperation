/* ================= v244 · Les 4 batteries : fraîcheur, alactique, lactique, aérobie (demande d'Oscar, 28 décembre 2026) =================
   « La batterie de chaque filière, à quel point elle est rechargée […]. Le besoin et la réalité, qu'on comprenne que c'est la même chose. »
   UNE échelle, de 0 à 100 : ce qu'une séance demande à une filière = ce qu'elle enlève à sa batterie. Le moteur est dans one-filieres.js.
   · Fraîcheur (« influx nerveux » avant la v259 : après un sprint, la fatigue mesurée est surtout dans le muscle) : 100 = deux séances maximales de sprint, de squats lourds ou de sauts (Thomas 2018). Se recharge avec le temps, deux fois plus
     vite en dormant ; moins bien après une nuit courte (Craven 2022, 69 études) ou sans protéines (Davies 2018) ; un peu plus vite avec une sieste
     (Mesas 2023), un bain froid (Moore 2023)… Il en reste un cinquième à 48 h, un dixième à 72 h, comme dans les mesures.
     Une petite séance, elle, s'efface en quelques heures : le soir, on est aussi rapide, souvent plus (v246 ; Cook 2014, Russell 2016, Nutt 2022,
     Knight 2026 : 74 joueurs, 5 à 6 h après). Et une 2e séance le même jour n'ajoute presque rien le lendemain (Johnston 2016).
   · Alactique : 1 point = un dixième de la réserve de phosphocréatine. Elle se refait en quelques minutes (Bogdanis 1995) : la séance la vide
     plusieurs fois, la batterie, elle, est presque toujours pleine. Seule une petite part traîne un jour ou deux (Stathis 1999, Zhao 2000).
   · Lactique : le sucre des fibres rapides (Greenhaff 1994, Koopman 2006), et l'acidité, partie en une heure. Se recharge avec les glucides.
   · Aérobie : le sucre des fibres lentes et du foie (Vøllestad 1985, Gonzalez 2016). Le foie se vide la nuit et se remplit à chaque repas
     (Taylor 1996, Rothman 1991). Le gras, lui, est presque sans limite.
   v259 : ses 3 sauts du matin recalent la fraîcheur ; lactique et aérobie se lisent en 3 niveaux, seule une prise de sang ou de muscle les mesure.
   Passer d'une étude à des points est un choix de notre part : c'est écrit sur la page de chaque batterie. */
var BTN = [['n', 'Fraîcheur', 'var(--fg)'], ['a', 'Alactique', 'var(--f1)'], ['l', 'Lactique', 'var(--f2)'], ['o', 'Aérobie', 'var(--f3)']];
var BTI = {n: 0, a: 1, l: 2, o: 3};
// Le sucre d'une batterie pleine, en g par kilo de corps : fibres rapides, fibres lentes, foie.
var BTG = {r: 1.9, s: 1.2, f: 1.3};
/* ---------- Ce qu'une séance enlève à chaque batterie ---------- */
// Une part de la baisse des jambes va aux fibres rapides (× 1,2), l'autre aux lentes (× 0,7) : en moyenne, ce que montrent les biopsies.
function btCost(r) { const q = 1 - Math.exp(-(r.gq || 0)); return {n: 50 * ((r.nl || 0) + (r.ns || 0)), a: 10 * r.al / EN3.A, l: 120 * q + 100 * (r.gf || 0) / BTG.r, o: 100 * (.7 * BTG.s * q + (r.go || 0)) / (BTG.s + BTG.f)}; }
// Un jour de course : l'échauffement, 3 accélérations, 2 départs, puis chaque tour à fond.
function btRace(k, race) {
  const p = crsPlan(k), L = (S.app?.cap?.chronos || []).filter(x => x.d === k && x.crs), H = p ? p.H : 900, end = (p ? p.end : H) + 10, n = Math.max(1, L.length || (p && p.end > p.H ? 2 : 1)), d0 = +new Date(k + 'T00:00:00'), t = d0 + end * 6e4;
  const did = k < TODAY ? L.length > 0 || !!trackAct(k) || !!M(k, 'trackRpe') : k === TODAY && t <= Date.now(); if (k < TODAY && !did) return null;
  const r = en3Ses({id: 'crs' + k + race.ev + n, min: 70 + end - H, items: [{ex: 'warmup', min: 25}, {ex: 'accel', seq: [40], sets: 3, pct: 90, rest: 180}, {ex: 'blocks', seq: [20], sets: 2, pct: 100, rest: 240}, {ex: 'blocks', seq: [+(String(race.ev).match(/\d+/) || [60])[0]], sets: n, pct: 100, rest: 1800}]}, 'track', k);
  return r && {k, n: 'Course · ' + race.ev, r, kd: 'track', a: d0 + (H - 60) * 6e4, t: Math.min(t, did ? Date.now() : t), did};
}
// Le reste d'une journée à venir (cours à donner, vélo) : ce que ces jours de la semaine demandent d'habitude, moins ce qui est déjà fait.
function btUsual(k, done) {
  let d = k; while (d >= TODAY) d = addDays(d, -7);
  const V = [0, 7, 14, 21].map(i => { const o = {al: 0, gq: 0, gf: 0, go: 0, nl: 0, ns: 0, la1: 0, kcal: 0, act: 0}; for (const x of en3Day(addDays(d, -i))?.P || []) if (x.r.kind === 'act') for (const q in o) o[q] += x.r[q] || 0; return o; }).sort((p, q) => p.go - q.go), v = {}; for (const q in V[0]) v[q] = (V[1][q] + V[2][q]) / 2;   // la valeur du milieu, comme pour l'effort attendu
  const f = v.go > 0 ? Math.max(0, 1 - done / v.go) : 0; if (v.go * f < .08) return null;
  const r = {kind: 'act', m: 0, hv: 0, ju: 0, lac: 0}; for (const q in v) r[q] = v[q] * f; return r;
}
// Tous les efforts d'un jour, faits puis prévus. a = le début, t = la fin, c = le coût pour chaque batterie.
function btSes(k) {
  const now = Date.now(), d0 = +new Date(k + 'T00:00:00'), at = a => d0 + tmin(a) * 6e4, race = typeof crsOn === 'function' && crsOn(k), L = [];
  if (k <= TODAY) for (const x of en3Day(k)?.P || []) if (!(race && x.r.kind === 'track' && !x.l)) L.push({...x, k, t: Math.min(x.t || at('13:00'), now), did: true});
  if (race) { const x = !L.some(y => y.r.kind === 'track') && btRace(k, race); if (x) L.push(x); }
  else if (k >= TODAY && !(M(k, 'closed') && k === TODAY)) for (const kd of ['gym', 'track']) {
    const p = en3Due(k, kd), p0 = p && planForK(k, kd); if (!p || logs().some(l => l.plan === p0.id && l.date < k && l.date >= addDays(k, -6))) continue;
    const r = en3Plan(p, kd, k), b = dayPlan(k).find(x => x.c === (kd === 'gym' ? 'muscu' : 'athle')), t = at(b?.b || (kd === 'gym' ? '12:00' : '20:30'));
    if (r) L.push({k, n: p.name, r, kd, a: at(b?.a || (kd === 'gym' ? '10:00' : '18:00')), t: t > now ? t : now + 36e5, pl: p, did: false});
  }
  if (k >= TODAY && !race && !(M(k, 'closed') && k === TODAY)) {
    const c = clsDue(k), cr = c && en3Act(manKcal(c) * bodyWk(k).w, c.min, manHr(c), k), done = L.reduce((s, x) => s + (x.did && x.r.kind === 'act' ? x.r.go : 0), 0), r = btUsual(k, done + (cr ? cr.go : 0));
    if (cr) L.push({k, n: 'Cours collectif', r: cr, kd: 'act', a: at(c.a), t: at(c.b), did: at(c.b) <= now});   // l'heure passée, il est donné
    if (r) L.push({k, n: !cr && efWho(k) || 'Le reste de ta journée', r, kd: 'act', a: at('17:00'), t: Math.max(at('19:00'), now + 6e5), did: false});
  }
  for (const x of L) x.c = btCost(x.r); return L.sort((x, y) => x.t - y.t);
}
/* ---------- Ce qui recharge : les nuits, les siestes, les repas ---------- */
function btUse() { const L = []; for (let i = 0; i < 28; i++) { const h = VAL.sleepH(addDays(TODAY, -i)); if (h != null) L.push(h); } return L.length >= 5 ? mean(L) : 7.7; }
// La nuit qui finit le matin de k : mesurée par la montre ; sinon (ou à venir), son coucher prévu et sa durée habituelle.
function btNight(k) {
  const d = addDays(k, -1), t0 = +new Date(d + 'T00:00:00'), h = k <= TODAY ? VAL.sleepH(k) : null, b = h != null ? hm2min(G(k, 'bed')) : null, w = h != null && G(k, 'wake') ? tmin(G(k, 'wake')) + 1440 : null;
  if (b != null && w > b) return {k, a: t0 + b * 6e4, b: t0 + w * 6e4, h, ok: true};
  const u = h ?? btUse(), b0 = hm2min(bedGoal(d)) ?? 1395; return {k, a: t0 + b0 * 6e4, b: t0 + (b0 + u * 64) * 6e4, h: u, ok: h != null};
}
// Une sieste : celle que la montre a mesurée et celle qu'il a notée (la même ne compte qu'une fois), sinon celle du planning, sauf s'il l'a décochée dans son questionnaire.
function btNaps(k) {
  const at = a => +new Date(k + 'T00:00:00') + tmin(a) * 6e4, no = new Set(M(k, 'planSkip') || []), N = (M(k, 'recov') || []).filter(x => /sieste/i.test(x.t || '') && /^\d\d:\d\d/.test(x.at || '')).map(x => { const m = clamp(+x.min || 20, 10, 120); return {a: at(x.at) - m * 6e4, b: at(x.at), m}; });
  const V = (G(k, 'naps') || []).filter(x => x.m >= 5 && /^\d\d:\d\d/.test(x.a || '')).map(x => ({a: at(x.a), b: at(x.a) + x.m * 6e4, m: clamp(x.m, 5, 180)})), L = [...V, ...N.filter(n => !V.some(v => n.a < v.b + 27e5 && v.a < n.b + 27e5))];
  return L.length ? L : dayPlan(k).filter(x => x.c === 'sommeil' && tmin(x.a) >= 600 && tmin(x.a) < 1200 && !no.has(planDoneId(x))).map(x => ({a: at(x.a), b: at(x.b), m: clamp(tmin(x.b) - tmin(x.a), 10, 120)}));
}
// Ce qu'il mange d'habitude, repas par repas, en g de glucides : la moyenne de ses jours bien notés (1 200 kcal ou plus) des 4 dernières semaines.
function btHabit() {
  const s = {}; let n = 0; for (let i = 1; i <= 28; i++) { const k = addDays(TODAY, -i); if (dayTotals(k).kcal < 1200) continue; n++; for (const x of fday(k).items || []) s[x.meal] = (s[x.meal] || 0) + (+x.c || 0); }
  if (n < 3) return null; for (const m in s) s[m] /= n; return s;
}
// Ses repas : g = les glucides, en g par kilo, à l'heure du planning. Un repas pas noté : un jour bien noté, il ne l'a pas pris ;
// sinon, ce que prévoit son menu, puis ce qu'il mange d'habitude, puis 1 g par kilo.
function btEats(k) {
  const w = bodyWk(k > TODAY ? TODAY : k).w || 75, sum = L => { const o = {}; for (const i of L || []) o[i.meal] = (o[i.meal] || 0) + (+i.c || 0); return o; }, c = k > TODAY ? {} : sum(fday(k).items);
  if (k >= TODAY || dayTotals(k).kcal < 1200) { const p = k >= TODAY ? sum(menuFor(k)) : {}, ok = Object.values(p).reduce((a, b) => a + b, 0) >= 80, H = ok ? p : btHabit(); for (const m in GLYT) if (!c[m]) c[m] = H ? H[m] || 0 : w; }
  return Object.keys(c).map(m => ({id: 'm|' + m + '|' + k, a: +new Date(k + 'T00:00:00') + tmin(mealBlk(m, k)?.a || GLYT[m] || '12:30') * 6e4, g: c[m] / w}));
}
// Ce qu'il note dans sa récup et qui fait revenir plus vite la force ou la vitesse, pendant 24 h. Une seule compte, la meilleure : personne n'a mesuré leur somme.
// Froid : Moore 2023. Chaud et froid : Bieuzen 2013 (18 essais). Compression : Li 2025 (27 études). Rouleau : Wiewelhove 2019 (21 études).
// Chaleur : 2 petites études (Ahokas 2023, Bandiera 2026). Sans effet mesuré sur la force et la vitesse : massage (Davis 2020), étirements (Zhang 2025).
var BTREC = [['Bain froid', /bain (froid|glac)|eau froide|cryo/i, 1.15, 2], ['Chaud et froid', /contraste/i, 1.15, 0], ['Compression', /compression/i, 1.1, 0], ['Rouleau', /rouleau/i, 1.1, 0], ['Sauna ou bain chaud', /sauna|hammam|bain chaud/i, 1.1, 0]];
/* ---------- La simulation, demi-heure par demi-heure ----------
   De « back » jours avant tn à « more » heures après, avec les séances prévues. V = [heure, 4 niveaux] ; J = les 24 h avant tn :
   chaque baisse et chaque hausse, avec sa cause. Le niveau d'il y a 24 h + J = le niveau de tn, exactement. */
function btRun(tn, back, more) {
  const H = 36e5, t0 = tn - back * 24 * H, n0 = back * 48, end = n0 + Math.max(0, Math.round(more * 2)), ses = [], eat = [], nap = [], ngt = [], rec = [], pf = {}, use = btUse(), ref = clamp(use, 7, 9);
  for (let k = key(new Date(t0 - 24 * H)), z = key(new Date(tn + (more + 14) * H)); k <= z; k = addDays(k, 1)) {
    for (const x of btSes(k)) if (x.t > t0) ses.push(x);
    ngt.push(btNight(k)); nap.push(...btNaps(k)); eat.push(...btEats(k));
    for (const x of k <= TODAY && M(k, 'recov') || []) { const i = BTREC.findIndex(q => q[1].test(x.t || '')), at = +new Date(k + 'T00:00:00') + tmin(/^\d\d:\d\d/.test(x.at || '') ? x.at : '20:00') * 6e4; if (i >= 0) rec.push({i, a: at + BTREC[i][3] * H, b: at + 24 * H, f: BTREC[i][2]}); }
    // Les protéines : de 0,8 à 1,6 g par kilo, la force revient mieux (Davies 2018, Pearson 2023). Seulement si la journée est vraiment notée.
    const T = k <= TODAY ? dayTotals(k) : null; pf[k] = T && T.kcal >= 1200 ? clamp(.85 + .15 * (T.p / (bodyWk(k).w || 75) - .8) / .8, .85, 1) : 1;
  }
  ses.sort((x, y) => x.t - y.t);
  // Ses 3 sauts du matin (ou un CMJ filmé ce jour-là) : la hauteur suit la fatigue des jambes (Claudino 2017, 151 études). À sa normale, 85 ; 5 % plus bas, 60.
  // Le test se trompe de 2 à 3 %, le calcul d'une quinzaine de points : on garde le milieu des deux, et la fatigue repart de là.
  const jf = [], kn = key(new Date(tn)); if (typeof jumpForm === 'function') for (let k = key(new Date(t0)); k <= kn; k = addDays(k, 1)) { const j = jumpForm(k), t = j ? btNight(k).b + H : 0; if (j && (t <= tn || k === TODAY)) jf.push({t: Math.min(t, tn), f: clamp(15 - 5 * j.d, 0, 100)}); }
  // a, b : fatigue nerveuse longue (sprint et force, sauts) ; c : celle qui part en quelques heures ; d : manque de sommeil ; e : part lente de l'alactique ;
  // u, v : fibres rapides et lentes vidées ; f : foie ; ac : acidité.
  const s = {a: 0, b: 0, c: 0, d: 0, e: 0, u: .05, v: .05, f: 1.1, ac: 0}, J = [], V = [];
  const lv = () => [100 - Math.min(100, s.a + s.b + s.c + s.d), 100 - Math.min(100, s.e), 100 * (1 - Math.min(1, s.u)) * (1 - s.ac), 100 * (BTG.s * (1 - Math.min(1, s.v)) + s.f) / (BTG.s + BTG.f)];
  let cur = lv(), i = 0;
  const op = (t, W, f) => { f(); const n = lv(), d = n.map((x, q) => x - cur[q]); cur = n; if (t <= tn && t > tn - 24 * H + 1 && d.some(x => Math.abs(x) > 1e-9)) { const T = W.reduce((q, x) => q + x[1], 0) || 1; for (const [c, w] of W) if (w > 0) J.push([t, c, d.map(x => x * w / T)]); } };
  for (let j = 0; j <= end; j++) {
    const t = t0 + j * H / 2;
    if (j) {
      const p = t - H / 2, k = key(new Date(p + 1)), over = x => Math.max(0, Math.min(t, x.b) - Math.max(p, x.a)) / H, nt = ngt.find(x => x.a < t && x.b > p), on = nt ? over(nt) : 0, sn = nap.filter(x => x.a < t && x.b > p), os = Math.min(.5 - on, sn.reduce((q, x) => q + over(x), 0)), aw = .5 - on - os, last = ngt.filter(x => x.b <= t).at(-1);
      // Une nuit plus courte que la sienne, ce qu'une sieste rattrape en partie : 0 = rien ne manque, 1 = 4 heures ou plus.
      const lk = last?.ok ? clamp((ref - last.h - nap.reduce((q, x) => q + (x.b <= t && x.a > last.b ? x.m / 60 : 0), 0) - .5) / 3.5, 0, 1) : 0;
      const de = nt ? Math.min(1, nt.h * H / (nt.b - nt.a)) : 0, rn = on * (de / 20 + (1 - de) / 40), rs = os / 20, rt = aw / 40, tq = rec.reduce((m, x) => t > x.a && t <= x.b && x.f > (m?.f || 1) ? x : m, null), cz = tq?.f || 1, R = (rn + rs + rt) * (pf[k] ?? 1);
      op(t, [['nuit', rn], ['sieste', rs], ['temps', rt], ['r|' + tq?.i, (rn + rs + rt) * (cz - 1)]], () => { s.a *= Math.exp(-R * cz); s.b *= Math.exp(-1.5 * R * cz); });
      // Tout ce que la fraîcheur regagne pendant qu'il dort s'affiche avec sa nuit ou sa sieste.
      op(t, [['nuit', on], ['sieste', os], ['temps', aw]], () => { s.c *= Math.exp(-1 / 6); });
      op(t, [['temps', 1]], () => { s.e *= Math.exp(-1 / 72); }); if (s.ac > 0) op(t, [['acide', 1]], () => { s.ac = s.ac < .002 ? 0 : s.ac * .17; });
      if (on > 0 && s.d > 0) op(t, [['nuit', 1]], () => { s.d *= Math.max(0, 1 - on / Math.max(on, (nt.b - Math.max(p, nt.a)) / H)); });
      if (aw > 0 && lk > 0) op(t, [['court', 1]], () => { s.d += 2 * lk * aw; });
      for (const x of sn) if (x.b <= t) op(t, [['sieste', 1]], () => { const g = 5 * Math.min(1, x.m / 45), d = Math.min(s.d, g), f = s.a + s.b + s.c; s.d -= d; if (f > 0) { const m = Math.max(0, 1 - (g - d) / f); s.a *= m; s.b *= m; s.c *= m; } });
      // Dans les 2 heures après une séance, le muscle prend le sucre plus vite : attendre 2 h pour manger, c'est 45 % de moins (Ivy 1988).
      const w1 = GLY.w1 * (ses.some(x => x.t <= p + 1 && x.t > p - 2 * H && x.c.l + x.c.o >= 12) ? 1.5 : 1);
      const E = eat.filter(x => x.g > .02 && p >= x.a - 1 && p < x.a + GLY.h * H - 1), r = E.reduce((q, x) => q + x.g / GLY.h, 0), fill = q => Math.max(q * Math.exp(-.5 * (GLY.w0 + w1 * r)), q - GLY.mx / 2), sl = 1 - .35 * lk;
      op(t, [['temps', GLY.w0], ...E.map(x => [x.id, w1 * x.g / GLY.h])], () => { s.u -= (s.u - fill(s.u)) * sl; s.v -= (s.v - fill(s.v)) * sl; });
      // Le foie : 19 % des glucides d'un repas y vont (Taylor 1996) ; à jeun, il donne environ 4 g de sucre par heure.
      if (r >= .05) op(t, E.map(x => [x.id, x.g]), () => { s.f = Math.min(BTG.f, s.f + .19 * r * .5); }); else op(t, [['jeun', 1]], () => { s.f = Math.max(0, s.f - .053 * .5); });
    }
    for (const x of jf) if (!x.ok && x.t <= t) { x.ok = true; const F = s.a + s.b + s.c + s.d, G = (F + x.f) / 2; op(t, [['saut', 1]], () => { if (F > 3) for (const q of 'abcd') s[q] *= G / F; else s.b += G - F; }); }
    // La fatigue d'une petite séance part presque toute en quelques heures. Plus les séances des 24 dernières heures s'ajoutent, moins c'est vrai : à 50, plus rien.
    for (; i < ses.length && ses[i].t <= t; i++) { const x = ses[i], r = x.r, sum = ses.reduce((q, y, j) => q + (j <= i && y.t > x.t - 24 * H ? y.c.n : 0), 0), ph = clamp((50 - sum) / 25, 0, .85); op(t, [[x.trip ? 'velo' : 's|' + i, 1]], () => {
      s.a += 50 * (r.nl || 0) * (1 - ph); s.b += 50 * (r.ns || 0) * (1 - ph); s.c += x.c.n * ph; const f = s.a + s.b + s.c; if (f > 130) for (const q of 'abc') s[q] *= 130 / f;   // plus vide que vide : jusqu'à un tiers de batterie
      s.e += .06 * x.c.a; s.u += x.c.l / 100; const q = 1 - Math.exp(-(r.gq || 0)), z = (r.go || 0) + (r.gf || 0), fo = Math.min(s.f, .25 * z); s.f -= fo; s.v += (.7 * BTG.s * q + (r.go || 0) - fo) / BTG.s;
      if (s.v > 1) { s.u += (s.v - 1) * BTG.s / BTG.r; s.v = 1; } s.u = Math.min(1, s.u); }); if (r.la1 > 0) op(t, [['acide', 1]], () => { s.ac = Math.min(.5, Math.max(s.ac, r.la1 / 20)); }); }
    V.push([t, ...cur]);
  }
  return {V, J, ses, n0, ngt, nap, eat, ref, tn, now: V[n0].slice(1), old: V[Math.max(0, n0 - 48)].slice(1), at: t => V[clamp(Math.floor((t - t0) / H * 2 + 1e-6), 0, V.length - 1)].slice(1)};
}
// La même simulation sert à toute la page : elle n'est faite qu'une fois par affichage.
function btSim(tn, back, more) {
  tn = Math.floor(tn / 6e4) * 6e4; const c = 'btSim|' + tn + '|' + back + '|' + more; if (!PASS.d) return btRun(tn, back, more);
  if (!PASS.m.has(c)) PASS.m.set(c, btRun(tn, back, more)); return PASS.m.get(c);
}
// Un jour : ce qu'il demande (d fait, p prévu) et ce qu'il a : maintenant ; au réveil pour un autre jour. Au-delà d'une semaine, on ne prévoit plus.
function btDay(k) {
  const L = btSes(k), need = {}, now = k === TODAY, far = daysBetween(TODAY, k); for (const [q] of BTN) need[q] = {d: L.reduce((s, x) => s + (x.did ? x.c[q] : 0), 0), p: L.reduce((s, x) => s + (x.did ? 0 : x.c[q]), 0)};
  const w = btNight(k).b, X = far > 7 ? null : now ? btSim(Date.now(), 8, 0) : far > 0 ? btSim(Date.now(), 8, Math.ceil((w - Date.now()) / 36e5) + 1) : btSim(w, 8, 0);
  return {k, L, need, X, have: X && (now || far < 0 ? X.now : X.at(w)), seen: far >= 0 || !!X?.ses.length};
}
// La batterie nerveuse, pour l'accueil et le bilan.
function en3Nerve(at) { const X = btSim(Date.now(), 8, Math.max(0, Math.ceil((+at - Date.now()) / 36e5))); return {pc: Math.round(X.at(+at)[0])}; }
// Le jour de sa prochaine séance de sprint ou de musculation (celle d'aujourd'hui compte si elle n'est pas faite).
function en3Next() { for (let i = 0; i < 8; i++) { const d = addDays(TODAY, i); for (const c of ['track', 'gym']) if (planForK(d, c) && !repDid(d, c) && !(i === 0 && new Date().getHours() >= 21)) return d; } return null; }
function en3When(d) {
  const k = key(d), h = d.getHours() + (d.getMinutes() >= 30 ? 1 : 0), n = daysBetween(TODAY, k), wd = d.toLocaleDateString('fr-FR', {weekday: 'long'}), j = n === 0 ? 'aujourd\'hui' : n === 1 ? 'demain' : n > 1 && n < 7 ? wd : 'le ' + fmtShort(k).replace(/^\S+ /, '');
  return h < 7 ? j + ' au réveil' : h >= 23 ? j + ' soir' : `${j} vers ${h} h`;
}
/* ================= Ce qu'il voit =================
   Dans Training, sous l'effort sur 21 : une ligne fine pour la fraîcheur et chaque filière (30 décembre : « des grosses batteries, ça prend
   la place, c'est pas beau »). La même jauge que dans Nutrition : la barre = ce qu'il a, le trait blanc = ce que la journée demande encore,
   en rouge ce qui manque. Les deux chiffres sont sur la page qui s'ouvre. */
function btCol(q, v) { const [a, b] = q === 'n' ? [85, 60] : q === 'l' ? [70, 45] : [65, 35]; return v >= a ? 'var(--good)' : v >= b ? 'var(--warn)' : 'var(--bad)'; }
// v259 : la fraîcheur se lit en %, ses sauts la vérifient. L'alactique, la lactique et l'aérobie, en 3 niveaux : personne ne les mesure sans une goutte
// de sang ou un bout de muscle, un chiffre au point près serait faux. Le besoin, lui, est arrondi à 5.
function btLv(q, v) { if (q === 'a' && v >= 90) return 'Pleine'; const c = btCol(q, v); return /good/.test(c) ? 'Haute' : /warn/.test(c) ? 'Moyenne' : 'Basse'; }
function btAbout(q, v) { return (q === 'l' || q === 'o') && v >= 7.5 && v <= 100 ? '≈ ' + fx(Math.round(v / 5) * 5) : btN(v); }
function btN(v) { return v > 100.5 ? '100+' : fx(Math.round(v)); }
function btNeed(x, col) { const t = Math.min(100, x.d + x.p); return `<i class="bqn" style="--mc:${col}" aria-hidden="true">${x.p > .5 ? `<u class="p" style="width:${t.toFixed(1)}%"></u>` : ''}<u style="width:${Math.min(100, x.d).toFixed(1)}%"></u></i>`; }
// L'alactique se remplit en 3 à 6 minutes entre deux sprints : elle ne manque jamais, donc pas de rouge.
function btBat(q, v, need) {
  const x = v == null ? 0 : clamp(Math.round(v), 0, 100), n = need >= .5 ? Math.min(100, need) : 0, m = q === 'a' && v != null ? Math.min(n, x) : n;
  return `<i class="bqb" style="--bc:${btCol(q, v ?? 0)}" aria-hidden="true"><u style="width:${x}%"></u>${v != null && m > x + 2 ? `<s style="left:${x}%;width:${(m - x).toFixed(1)}%"></s>` : ''}${m ? `<em style="left:${clamp(m, 1, 99).toFixed(1)}%"></em>` : ''}</i>`;
}
// Les mots : [ce qu'il a, le besoin en court, en long, sa valeur, le trait]. Une fois la séance faite, le besoin devient ce qu'il a donné.
function btWord(k, x) {
  if (k < TODAY) return ['Au réveil', 'Donné', 'Donné ce jour-là', x.d, x.d]; if (k > TODAY) return ['Au réveil', 'Besoin', 'Besoin du jour', x.p, x.p];
  return x.d < .5 ? ['Dispo', 'Besoin', 'Besoin du jour', x.p, x.p] : x.p < .5 ? ['Dispo', 'Donné', 'Donné aujourd\'hui', x.d, 0] : ['Dispo', 'Encore', 'Encore besoin', x.p, x.p];
}
// Les deux chiffres, en grand : sur la page.
function btTwo(q, k, x, v) {
  const [a, , c, n, t] = btWord(k, x), low = q !== 'a' && v != null && t > v + 2;
  return `${v == null ? '' : `<span class="r"><small>${a}</small>${q === 'n' ? `<b class="num">${Math.round(v)}<small>%</small></b>` : `<b>${btLv(q, v)}</b>`}</span>`}<span class="r${low ? ' low' : ''}"><small>${t >= .5 ? '<em></em>' : ''}${c}</small><b class="num">${btAbout(q, n)}<small>%</small></b></span>`;
}
function btFour(k) {
  const D = btDay(k); if (!D.seen) return ''; const W = BTN.map(([q]) => btWord(k, D.need[q])), m = W.find(w => w[4] >= .5), h = D.have;
  const one = ([q, n], i) => { const v = h?.[i], w = W[i]; return `<button type="button" class="bq1" data-bq="${q}|${k}" aria-label="${n}.${v == null ? '' : ` ${w[0]} : ${q === 'n' ? Math.round(v) + ' %' : btLv(q, v).toLowerCase()}.`} ${w[2]} : ${btAbout(q, w[3])} %."><span>${n}</span>${btBat(q, v, w[4])}${v == null || q === 'n' ? `<b class="num">${v == null ? btN(w[3]) : Math.round(v)}<small>%</small></b>` : `<b class="lv">${btLv(q, v)}</b>`}</button>`; };
  return `<div class="bq4"><div class="bqhd"><span>${h ? W[0][0] : W[0][2]}</span>${m ? `<span><em></em>${m[2]}</span>` : ''}</div>${BTN.map(one).join('')}</div>`;
}
function en3Strip(k) { try { return btFour(k); } catch (e) { console.error(e); return ''; } }
/* ---------- La page d'une batterie ---------- */
// Des séances types, passées dans le même moteur que les siennes.
function btRef() {
  const T = (n, min, ...items) => [n, btCost(en3Ses({id: 'ref' + n, min, items}, 'track', TODAY))], Y = (n, min, ex, sets, reps, pct, rest) => [n, btCost(en3Ses({id: 'ref' + n, min, items: [{ex, sets, reps, pct, rest, ramp: []}]}, 'gym', TODAY))], w = bodyWk(TODAY).w || 75;
  return [T('15 × 30 m à fond', 110, {ex: 'accel', seq: [30], sets: 15, pct: 100, rest: 300}), T('5 × 60 m à fond', 90, {ex: 'accel', seq: [60], sets: 5, pct: 100, rest: 480}), T('6 × 120 m à 90 %', 90, {ex: 'speedend', seq: [120], sets: 6, pct: 90, rest: 480}),
    Y('10 × 5 squats à 80 %', 60, 'squat', 10, 5, 80, 180), Y('10 × 5 squats sautés', 45, 'jsquat', 10, 5, 0, 180), Y('5 × 3 épaulés à 80 %', 35, 'pclean', 5, 3, 80, 180), ['Vélo tranquille, 1 h', btCost(en3Act(6 * w, 60, .68, TODAY))], ['Footing, 30 min', btCost(en3Act(4.8 * w, 30, .76, TODAY))]];
}
var BTX = {
  n: {d: 'Tes muscles et tes nerfs, prêts à tout donner d\'un coup. Basse, tu es moins rapide et moins explosif.',
    z: [['85 % et plus', 'sprint à fond, records'], ['60 à 85 %', 'force, technique, sprint court'], ['Sous 60 %', 'rien à fond']],
    r: [['Une nuit de 8 h', 'un tiers de la fatigue part'], ['16 h éveillé', 'un tiers aussi'], ['Sieste de 45 min', '+ 5 points'], ['1,6 g de protéines par kilo', '15 % plus vite qu\'à 0,8 g'], ['Bain froid, ou chaud et froid', '15 % plus vite pendant 24 h'], ['Compression, rouleau, sauna', '10 % plus vite pendant 24 h'], ['Massage, étirements', 'rien sur la vitesse'], ['Café', 'il réveille, il ne recharge pas']],
    v: [['Une nuit de 4 h', '− 25 à 30'], ['Petite séance le matin', 'presque effacée le soir']],
    s: [['Tes 3 sauts du matin', 'ils la recalent : la hauteur suit la fatigue des jambes (Claudino 2017, 151 études)'], ['Ce qui la vide', '15 × 30 m, 10 × 5 squats ou 10 × 5 sauts : 48 à 72 h pour revenir (Thomas 2018)'], ['Lourd ou léger', 'le lourd fatigue plus (Brandon 2015, Raastad 2000) ; l\'échec ajoute 24 à 48 h (Morán-Navarro 2017)'], ['Volumes de sprint', 'les repères des meilleurs entraîneurs (Haugen 2019)'], ['Muscu le matin, sprint le soir', '4 études, 74 joueurs : aussi rapides ou plus rapides 5 à 6 h après (Cook 2014, Russell 2016, Nutt 2022, Knight 2026)'], ['Sommeil', '69 études : force, vitesse et explosivité baissent après 6 h ou moins (Craven 2022)'], ['Sieste', 'méta-analyse de 2023 (Mesas)'], ['Protéines', 'méta-analyse (Davies 2018)'], ['Froid, chaud et froid', 'méta-analyses (Moore 2023, Bieuzen 2013)'], ['Compression, rouleau, sauna', '27 études (Li 2025), 21 études (Wiewelhove 2019), 2 petites études (Ahokas 2023, Bandiera 2026)'], ['Massage, étirements', '29 et 15 études : aucun effet sur la vitesse (Davis 2020, Zhang 2025)'], ['Café', '45 études : il cache la fatigue d\'une nuit courte (Irwin 2020)'], ['Cerveau ou muscle ?', 'le cerveau revient en 24 à 48 h, le muscle en 48 à 72 h : cette batterie compte les deux'], ['Notre choix', 'une séance maximale = 50 points']]},
  a: {d: 'La phosphocréatine : l\'énergie des premières secondes à fond. Ta séance la vide plusieurs fois, tes repos la remplissent.',
    z: [['50 sur 100', 'la réserve vidée 5 fois dans la journée']],
    r: [['30 s de repos', '69 %, après 6 s à fond'], ['3 min', '90 %'], ['1 min 30', '65 %, après 30 s à fond'], ['6 min', '85 %'], ['Le lendemain', 'il manque 5 % au plus'], ['Créatine, 3 à 5 g par jour', 'la réserve est plus grande']],
    s: [['Recharge', 'après 6 s à fond : 69 % en 30 s, 90 % en 3 min (Dawson 1997). Après 30 s à fond : 65 % en 1 min 30, 85 % en 6 min (Bogdanis 1995)'], ['10 sprints de 6 s', 'le premier en prend plus de la moitié (Gaitanos 1993)'], ['Ce qui traîne', 'un peu d\'énergie perdue un à trois jours après des sprints répétés (Stathis 1999, Zhao 2000)'], ['Créatine', 'plus de réserve et plus de puissance (Kreider 2017 ; Gu 2026, 39 essais)'], ['Notre choix', '1 point = un dixième de la réserve']]},
  l: {d: 'Le sucre de tes fibres rapides, brûlé sans oxygène. C\'est lui qui porte tes 100, 120 et 150 m.',
    z: [['70 % et plus', 'séance lactique'], ['45 à 70 %', 'séance courte'], ['Sous 45 %', 'les sprints répétés baissent']],
    r: [['100 g de glucides', '+ 10 à 20 points en 4 h'], ['Manger dans les 2 h après la séance', 'le sucre rentre plus vite'], ['Tes repas habituels', 'pleine en 24 h'], ['Sans manger', '3 à 4 jours'], ['Nuit trop courte', 'jusqu\'à un tiers plus lent'], ['L\'acidité', 'partie en 1 h']],
    s: [['Fibres rapides', 'elles prennent le plus de sucre en sprint et en muscu (Greenhaff 1994, Koopman 2006)'], ['Musculation', '20 études réunies (Hamidvand 2025)'], ['Recharge', 'glucides : 1 g par kilo et par heure au plus (Burke 2017, Craven 2021)'], ['Manger vite', 'attendre 2 h : 45 % de sucre en moins dans le muscle (Ivy 1988, 12 cyclistes)'], ['Quand elle est basse', 'les sprints répétés ralentissent (Vigh-Larsen 2021)'], ['Précision', 'à une dizaine de points près']]},
  o: {d: 'Le sucre de tes fibres lentes et de ton foie, brûlé avec l\'oxygène. Le gras aide aussi, presque sans limite.',
    z: [['65 % et plus', 'tout est possible'], ['35 à 65 %', 'mange avant une longue sortie'], ['Sous 35 %', 'le mur approche']],
    r: [['Un repas de 100 g de glucides', '+ 10 points en 4 h'], ['Manger dans les 2 h après la séance', 'le sucre rentre plus vite'], ['Fruits ou miel avec tes féculents', 'le foie se remplit 2 fois plus vite'], ['Le gras', 'il ne manque jamais']],
    v: [['La nuit, à jeun', '− 10 à 15']],
    s: [['Fibres lentes', 'elles se vident les premières à allure facile (Vøllestad et Blom 1985)'], ['Le foie', '100 g de sucre ; un repas en remet 28 g (Gonzalez 2016, Taylor 1996)'], ['La nuit', 'il se vide régulièrement et nourrit ton cerveau (Rothman 1991)'], ['Manger vite', 'attendre 2 h : 45 % de sucre en moins dans le muscle (Ivy 1988, 12 cyclistes)'], ['Sucre ou gras', 'selon l\'allure et la durée (van Loon 2001, Rothschild 2022 : 434 études)'], ['Précision', 'à une dizaine de points près']]}
};
// La courbe : 48 h avant, 48 h après. Bandes = ses nuits ; chiffres = ce que chaque séance a pris. Toucher la courbe lit une heure.
var BTC = null;
function btCurve(q, X, a, b, tn) {
  const i = BTI[q], W = 340, T = 22, B = 118, x = t => (t - a) / (b - a) * W, y = v => B - v / 100 * (B - T), V = X.V.filter(v => v[0] >= a - 1 && v[0] <= b + 1), path = L => L.map((v, j) => (j ? 'L' : 'M') + x(v[0]).toFixed(1) + ' ' + y(v[i + 1]).toFixed(1)).join(''), P1 = V.filter(v => v[0] <= tn + 1), P2 = V.filter(v => v[0] >= tn - 1), days = [];
  for (let k = key(new Date(a)); k <= key(new Date(b)); k = addDays(k, 1)) days.push([k, +new Date(k + 'T00:00:00')]);
  const nx = P1.at(-1), S = X.ses.filter(s => s.c[q] >= .8 && s.t > a && s.t < b); let px = -99;
  BTC = {V: V.map(v => [v[0], v[i + 1]]), a, b};
  return `<div class="bqc" data-bqc><p><b class="num"></b><span></span></p><svg viewBox="0 0 ${W} 138" role="img" aria-label="Ta batterie, 48 heures avant et après">
    ${X.ngt.filter(n => n.b > a && n.a < b).map(n => `<rect x="${Math.max(0, x(n.a)).toFixed(1)}" y="${T - 6}" width="${(Math.min(W, x(n.b)) - Math.max(0, x(n.a))).toFixed(1)}" height="${B - T + 6}" fill="var(--violet)" opacity=".16"/>`).join('')}
    ${[0, 50, 100].map(v => `<path d="M0 ${y(v)}H${W}" stroke="var(--line)" stroke-width="1"/>`).join('')}
    ${days.map(([k, t]) => { const c = x(t + 432e5); return c > 14 && c < W - 14 ? `<text x="${c.toFixed(1)}" y="133" text-anchor="middle">${k === TODAY ? 'auj.' : new Date(k + 'T12:00').toLocaleDateString('fr-FR', {weekday: 'short'})}</text>` : ''; }).join('')}
    ${P2.length > 1 ? `<path d="${path(P2)}" fill="none" stroke="var(--fg)" stroke-width="2" stroke-dasharray="3 4" opacity=".55" stroke-linejoin="round"/>` : ''}${P1.length > 1 ? `<path d="${path(P1)}" fill="none" stroke="var(--fg)" stroke-width="2.5" stroke-linejoin="round"/>` : ''}
    ${S.map(s => { const c = clamp(x(s.t), 12, W - 12); if (c - px < 24) return ''; px = c; return `<text class="s" x="${c.toFixed(1)}" y="11" text-anchor="middle">−${btN(s.c[q])}</text>`; }).join('')}
    ${nx ? `<circle cx="${x(nx[0]).toFixed(1)}" cy="${y(nx[i + 1]).toFixed(1)}" r="5" fill="${btCol(q, nx[i + 1])}" stroke="var(--card)" stroke-width="2"/>` : ''}<path class="cur" d="M0 ${T - 6}V${B}" stroke="var(--fg)" stroke-width="1" opacity="0"/></svg></div>`;
}
document.addEventListener('pointerdown', e => {
  const c = e.target.closest?.('[data-bqc]'); if (!c || !BTC) return; const g = c.querySelector('svg'), l = c.querySelector('.cur'), p = c.querySelector('p');
  const go = ev => { const r = g.getBoundingClientRect(), f = clamp((ev.clientX - r.left) / r.width, 0, 1), t = BTC.a + f * (BTC.b - BTC.a), v = BTC.V.reduce((m, q) => Math.abs(q[0] - t) < Math.abs(m[0] - t) ? q : m, BTC.V[0]); if (!v) return; l.setAttribute('transform', `translate(${(f * 340).toFixed(1)} 0)`); l.setAttribute('opacity', '.5'); p.children[0].textContent = Math.round(v[1]) + ' %'; p.children[1].textContent = new Date(v[0]).toLocaleDateString('fr-FR', {weekday: 'long'}) + ', ' + tfr(new Date(v[0]).toTimeString().slice(0, 5)); };
  const end = () => { l.setAttribute('opacity', '0'); p.children[0].textContent = p.children[1].textContent = ''; removeEventListener('pointermove', go); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); };
  go(e); addEventListener('pointermove', go); addEventListener('pointerup', end); addEventListener('pointercancel', end);
});
function btWhy(c, X) {
  if (c === 'nuit') { const n = X.ngt.filter(x => x.b <= X.tn + 1 && x.b > X.tn - 864e5).at(-1); return 'Ta nuit' + (n?.ok ? ', ' + hmH(n.h) : ''); }
  if (c === 'saut') return 'Tes sauts du matin'; if (c === 'temps') return 'Le temps'; if (c === 'sieste') return 'Ta sieste'; if (c === 'velo') return 'Trajets à vélo'; if (c.startsWith('r|')) return BTREC[+c.slice(2)]?.[0] || 'Récup'; if (c === 'court') return 'Nuit trop courte'; if (c === 'jeun') return 'À jeun'; if (c === 'acide') return 'L\'acidité';
  const [t, m, k] = c.split('|'); return t === 'm' ? mealLab(m, k) + (k === key(new Date(X.tn)) ? '' : ' de la veille') : X.ses[+m]?.n || 'Séance';
}
// Le relevé des dernières 24 h : ce qui a rempli, ce qui a vidé. Les arrondis tombent juste : la somme fait la différence affichée.
// Une séance garde le même chiffre que sur sa page ; ce qu'il manque à la somme va au temps, à la nuit, aux repas.
function btLedger(q, X) {
  const i = BTI[q], M = new Map(); for (const [t, c, d] of X.J) if (Math.abs(d[i]) > 1e-9) { const x = M.get(c) || {c, t, v: 0}; x.v += d[i]; M.set(c, x); }
  const L = [...M.values()], a = Math.round(X.old[i]), b = Math.round(X.now[i]); L.forEach(x => { x.r = Math.round(x.v); });
  const P = L.filter(x => !/^(s\||velo)/.test(x.c)), Q = P.length ? P : L; let e = b - a - L.reduce((s, x) => s + x.r, 0); while (e && Q.length) { const x = Q.reduce((m, y) => (y.v - y.r) * Math.sign(e) > (m.v - m.r) * Math.sign(e) ? y : m); x.r += Math.sign(e); e -= Math.sign(e); }
  return {a, b, L: L.filter(x => x.r).sort((x, y) => x.t - y.t)};
}
function btRaw(q, L) {   // les chiffres bruts derrière le besoin du jour
  const s = f => L.reduce((t, x) => t + (x.r[f] || 0), 0), r = (n, v) => [n, v];
  if (q === 'n') return [s('m') >= 10 && r('Sprint', fx(s('m')) + ' m'), s('hv') >= 1 && r('Répétitions lourdes', fx(Math.round(s('hv')))), s('ju') >= 1 && r('Sauts', fx(Math.round(s('ju'))))].filter(Boolean);
  if (q === 'a') return s('al') > 200 ? [r('Réserve vidée', '≈ ' + fx(s('al') / EN3.A, 1).replace(',0', '') + ' fois')] : [];
  if (q === 'l') { const m = Math.max(0, ...L.map(x => x.r.lac || 0)); return m >= 2.5 ? [r('Lactate le plus haut', '≈ ' + fx(m) + ' mmol/l')] : []; }
  return s('act') >= 5 ? [r('Temps en mouvement', durTxt(Math.round(s('act'))))] : [];
}
function btBody(q, k) {
  const [, n, col] = BTN[BTI[q]], i = BTI[q], D = btDay(k), now = Date.now(), past = k < TODAY, x = D.need[q], t = x.d + x.p, I = BTX[q], v = D.have?.[i], row = (a, b, c) => `<div class="row${c ? ' ' + c : ''}"><span class="l">${a}</span><b class="num">${b}</b></div>`;
  const e0 = Math.min(now, +new Date(k + 'T23:59:00')), Y = past ? btSim(e0, 8, Math.min(24, (now - e0) / 36e5)) : btSim(now, 8, Math.max(48, D.X ? Math.ceil((btNight(k).b - now) / 36e5) + 24 : 48)), tn = past ? e0 : now, G24 = k <= TODAY ? btLedger(q, Y) : null;
  // Prêt : quand la fraîcheur repasse au-dessus de 85 %, séances prévues comprises ; les autres, quand la batterie est pleine.
  const goal = q === 'n' ? 85 : 95, F = k === TODAY && q !== 'a' && v < goal ? btSim(now, 8, 96).V.slice(8 * 48).find(z => z[i + 1] >= goal) : null, nx = k === TODAY && D.L.find(z => !z.did && z.kd !== 'act'), left = v != null && k === TODAY && x.p >= 1 ? Y.at(Math.max(...D.L.filter(z => !z.did).map(z => z.t)) + 18e5)[i] : null;   // comme sur la courbe : d'ici là, elle se recharge encore
  // Les trajets du jour : une seule ligne.
  const Z = []; for (const z of D.L) { const g = z.trip && Z.find(y => y.trip && y.did === z.did); if (g) g.v += z.c[q]; else Z.push({n: z.n, trip: z.trip, did: z.did, v: z.c[q]}); }
  // Son test de 3 sauts : la hauteur moyenne dit le mieux si les jambes sont fatiguées (Claudino 2017, 151 articles). Depuis la v259, il recale la batterie (btRun).
  const fr = q === 'n' && k === TODAY && typeof fraWord === 'function' ? tests().find(t => t.type === 'frais' && t.date === TODAY) : null, chk = q !== 'n' || k !== TODAY || typeof fraWord !== 'function' ? '' : fr ? row('Tes 3 sauts du jour', esc(fraWord(fr))) : `<button type="button" class="row bqj" data-xo="frais"><span class="l">La recaler avec 3 sauts</span>${jrChev(1)}</button>`;
  return `<div class="card bqh"><div class="bqw"><div>${btTwo(q, k, x, v)}</div>${btBat(q, v, btWord(k, x)[4])}</div>${k === TODAY ? '' : `<small class="bqd">${esc(jrTitle(k))}</small>`}<p>${I.d}</p>
      ${k === TODAY && v != null ? row(q === 'n' ? 'Prêt pour un sprint à fond' : q === 'a' ? 'Entre deux sprints' : 'Pleine', q === 'a' ? '3 à 6 min' : v >= goal ? 'maintenant' : F ? esc(en3When(new Date(F[0]))) : 'dans plus de 4 jours') : ''}${chk}</div>
    ${t < .5 ? '' : `<div class="card"><div class="chead"><span class="eyebrow">${past ? 'Donné ce jour-là' : 'Besoin du jour'}</span><b class="num bqv">${btN(t)}<small> %</small></b></div>${btNeed(x, col)}
      <div class="bqrows">${Z.filter(z => z.v >= .5).map(z => row(esc(z.n) + (z.did ? '' : '<small>prévu</small>'), btN(z.v))).join('')}${btRaw(q, D.L).map(([a, b]) => row(a, b, 'g')).join('')}${left != null ? row('Ce qu\'il te restera', Math.round(left) + ' %', 'g') : ''}</div></div>`}
    ${v == null ? '' : `<div class="card"><span class="eyebrow">${past ? 'Autour de ce jour' : '48 h avant, 48 h après'}</span>${btCurve(q, Y, tn - 48 * 36e5, past ? Math.min(now, tn + 864e5) : Y.V.at(-1)[0], tn)}</div>`}
    ${G24 && G24.L.length ? `<div class="card"><span class="eyebrow">${past ? 'Ce jour-là' : 'Depuis 24 heures'}</span><div class="bqrows">${row(past ? 'À minuit, la veille' : 'Hier, même heure', G24.a + ' %')}${G24.L.map(z => row(esc(btWhy(z.c, Y)), (z.r > 0 ? '+ ' : '− ') + Math.abs(z.r), z.r > 0 ? 'up' : 'dn')).join('')}${row(past ? 'À minuit' : 'Maintenant', G24.b + ' %', 'tot')}</div></div>` : ''}
    <div class="card"><span class="eyebrow">Ce qui la recharge</span><div class="bqrows">${I.r.map(([a, b]) => row(a, b)).join('')}</div></div>
    <div class="card"><span class="eyebrow">Ce qui la vide</span><div class="bqrows">${btRef().map(([a, c]) => [a, c[q]]).sort((a, b) => b[1] - a[1]).map(([a, c]) => row(a, c < .5 ? '0' : '− ' + btN(c))).join('')}${(I.v || []).map(([a, b]) => row(a, b)).join('')}</div></div>
    ${q === 'a' ? '' : `<div class="card"><span class="eyebrow">Comment la lire</span><div class="bqrows">${I.z.map(([a, b], j) => row(`<i class="dot" style="background:var(--${['good', 'warn', 'bad'][j]})"></i>${a}`, b)).join('')}</div></div>`}
    <details class="card xfilm"><summary>D'où viennent ces chiffres</summary><table>${I.s.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table></details>`;
}
function btPane(q, k) { openPane({title: BTN[BTI[q]][1], inf: {n: 'btn', a: 'bta', l: 'btl', o: 'bto'}[q], key: 'bt' + q + k, bty: true, render: () => `<div class="stack bqp">${btBody(q, k)}</div>`}); }
document.addEventListener('click', e => { const b = e.target.closest?.('[data-bq]'); if (!b) return; const [q, k] = b.dataset.bq.split('|'); btPane(q, k === 'auj' ? TODAY : k); });
/* ---------- Une séance : ce qu'elle a coûté, et ce qui a travaillé au fil des minutes ---------- */
// La même séance, relancée minute par minute : [alactique, lactique, aérobie, g de glucides, g de lipides], par kilo.
// Une montre mal mise : un cœur au-dessus de son maximum, ou qui saute d'un point à l'autre, ne compte pas. Trop de points faux : on garde la moyenne.
function btHr(H) {
  if (!H?.some(Boolean)) return null; const mx = S.hrMax + 5, V = H.map((h, i) => { const a = H[i - 1], b = H[i + 1]; return h >= 40 && h <= mx && !(a && b && Math.abs(h - a) > 35 && Math.abs(h - b) > 35 && (h > a) === (h > b)) ? h : null; });
  return V.filter(Boolean).length >= H.length * .6 ? V : null;
}
function btTrace(x) {
  const r = x.r, src = x.l || x.pl; if (!r) return null;
  if (r.kind !== 'act' && src?.items?.length) { EN3TR = {t: 0, b: []}; let L; try { x.l ? en3Ses(x.l, r.kind, x.k) : en3Plan(x.pl, r.kind, x.k); L = EN3TR.b; } finally { EN3TR = null; }
    // Le lactate d'un sprint est brûlé dans le quart d'heure qui suit : c'est là que vont les glucides en plus de la séance.
    const w = bodyWk(x.k).w || 75; let p = 0; const X = Math.max(0, r.c / w - L.reduce((s, b) => s + b[3], 0) / 17000), W = L.map(b => { p = p * .94 + b[1]; return p * Math.max(0, b[4] - b[3]); }), sw = W.reduce((a, b) => a + b, 0) || 1;
    return L.map((b, i) => { const c = Math.min(.95 * b[4], b[3] + 17000 * X * W[i] / sw); return [b[0], b[1], b[2], c / 17000, (b[4] - c) / 37000]; }); }
  if (r.kind !== 'act' || !(r.act >= 5)) return null;
  // La montre : son cœur, minute par minute, quand la courbe est arrivée ; sinon son cœur moyen. Le gras prend 8 points de plus par heure (Rothschild 2022).
  const N = Math.min(600, Math.round(r.act)), C = x.a?.id ? GACT[x.a.id] : null, z = C?.t?.at(-1) || 0, hr = btHr(C?.hr), H = hr && z ? [...Array(N)].map((_, m) => { const a = m / N * z, b = (m + 1) / N * z, L = hr.filter((h, i) => h && C.t[i] >= a && C.t[i] < b); return L.length ? Math.min(1, mean(L) / S.hrMax) : null; }) : null, av = Math.min(.97, (x.a?.avgHr || S.hrMax * .68) / S.hrMax);
  if (H) H.forEach((h, m) => { if (h == null) H[m] = H[m - 1] ?? av; });
  const h = m => H ? H[m] : av, U = [...Array(N)].map((_, m) => clamp((h(m) - .37) / .64, .08, 1.1)), hot = c => U.map((u, m) => u * clamp((h(m) - c) / .1, 0, 1)), O = [H && hot(.86), H && hot(.76), U].find(o => o && o.some(Boolean)), su = U.reduce((a, b) => a + b, 0), so = O.reduce((a, b) => a + b, 0) || 1, w = bodyWk(x.k).w || 75;
  let Q = U.map((u, m) => u * clamp((H ? repMixHr(h(m), 60).c : r.c * 4 / (r.kcal || 1)) + .08 * (N / 2 - m) / 60, .12, .97)); const sq = Q.reduce((a, b) => a + b, 0) || 1, F = U.map((u, m) => Math.max(0, u - Q[m])), sf = F.reduce((a, b) => a + b, 0) || 1;
  return U.map((u, m) => [0, r.lc * O[m] / so, r.ae * u / su, r.c / w * Q[m] / sq, r.f / w * F[m] / sf]);
}
function btFlow(x) {
  const L = btTrace(x); if (!L || L.length < 8) return ''; const n = Math.ceil(L.length / 30), B = []; for (let i = 0; i < L.length; i += n) { const q = L.slice(i, i + n); B.push([0, 1, 2, 3, 4].map(j => q.reduce((s, y) => s + y[j], 0) / q.length)); }
  const mx = Math.max(...B.map(b => b[0] + b[1] + b[2])) || 1, W = 340, g = W / B.length, pc = b => b[3] * 17 / (b[3] * 17 + b[4] * 37 || 1), avg = q => Math.round(100 * pc([0, 0, 0, q.reduce((s, b) => s + b[3], 0), q.reduce((s, b) => s + b[4], 0)])), m = Math.max(1, Math.round(B.length / 5)), c0 = avg(B.slice(0, m)), c1 = avg(B.slice(-m)), cm = avg(B.slice(Math.floor(B.length * .35), Math.ceil(B.length * .75)));
  const bar = (b, i) => { let y = 92; return [2, 1, 0].map(j => { const h = b[j] / mx * 90; y -= h; return h > .3 ? `<rect x="${(i * g + .7).toFixed(1)}" y="${y.toFixed(1)}" width="${(g - 1.4).toFixed(1)}" height="${h.toFixed(1)}" fill="var(--f${j + 1})"/>` : ''; }).join(''); };
  const D = x.l?.min && L.length < x.l.min * 1.3 ? Math.round(x.l.min) : L.length, lab = `<div class="bqx"><span>0</span><span>${durTxt(Math.round(D / 2))}</span><span>${durTxt(D)}</span></div>`;
  return `<div class="bqf"><span class="eyebrow">Tes filières, au fil de la séance</span><svg viewBox="0 0 ${W} 92" preserveAspectRatio="none" aria-hidden="true">${B.map(bar).join('')}</svg>${lab}<div class="bql">${BTN.slice(1).map(([, t, c]) => `<span><i style="background:${c}"></i>${t}</span>`).join('')}</div>
    <span class="eyebrow">Ton carburant</span><svg class="c" viewBox="0 0 ${W} 40" preserveAspectRatio="none" shape-rendering="crispEdges" aria-hidden="true">${B.map((b, i) => { const h = pc(b) * 40; return `<rect x="${(i * g).toFixed(1)}" y="0" width="${(g + .4).toFixed(1)}" height="40" fill="${RPC.f[1]}"/><rect x="${(i * g).toFixed(1)}" y="${(40 - h).toFixed(1)}" width="${(g + .4).toFixed(1)}" height="${h.toFixed(1)}" fill="${RPC.c[1]}"/>`; }).join('')}</svg>
    <table class="bqt"><tr><th></th><th>Début</th><th>Milieu</th><th>Fin</th></tr>${[['Glucides', RPC.c[1], v => v], ['Lipides', RPC.f[1], v => 100 - v]].map(([t, c, f]) => `<tr><td><i style="background:${c}"></i>${t}</td>${[c0, cm, c1].map(v => `<td class="num">${f(v)} %</td>`).join('')}</tr>`).join('')}</table></div>`;
}
// plan = pas encore faite (barre claire) ; fix = rien à toucher (page de fin de séance, où il est en train d'écrire).
function btCostRows(r, k, t, plan, fix) {
  const c = btCost(r); return `<div class="card bqs" style="margin-top:12px"><span class="eyebrow">${t} · sur 100${iB('fil')}</span>${BTN.map(([q, n, col]) => `<${fix ? 'div' : `button type="button" data-bq="${q}|${k}"`} class="bqr" aria-label="${n} : ${btN(c[q])} sur 100"><span>${n}</span>${btNeed(plan ? {d: 0, p: c[q]} : {d: c[q], p: 0}, col)}<b class="num">${btN(c[q])}</b></${fix ? 'div' : 'button'}>`).join('')}</div>`;
}
// Une séance prévue : ce qu'elle va demander, dans la version choisie. Même échelle que ses batteries.
function btPlanCard(p, k) { try { const kind = p.kind === 'track' ? 'track' : 'gym', r = en3Plan(p, kind, k); return r ? btCostRows(r, k, 'Ce qu\'elle va te coûter', true) : ''; } catch (e) { console.error(e); return ''; } }
// À la fin de la séance en cours : ce qu'il vient de cocher, avant même d'enregistrer.
function btLiveCard(L, min) {
  try {
    const items = L.items.filter(it => !it.test).map(it => ({...it, pct: it.p?.pct ?? it.tg?.pct, rest: it.rest ?? it.tg?.rest, ...(it.sets ? {sets: it.sets.filter(s => s.done)} : {}), ...(it.reps ? {reps: it.reps.filter(r => r.done), ...(it.tg?.min ? {min: it.reps.filter(r => r.done).reduce((a, r) => a + (+r.min || +it.tg.min), 0)} : {})} : {}), ...(it.sets ? {ramp: rampOf(it).filter(x => x.done).map(x => ({kg: +x.kg || 0, reps: +x.reps || 0}))} : {})})).filter(it => (it.sets || it.reps || []).length);
    if (!items.length || !['gym', 'track'].includes(L.kind)) return ''; const r = en3Ses({kind: L.kind, min, items}, L.kind, L.date || TODAY); return r ? btCostRows(r, L.date || TODAY, 'Ce qu\'elle t\'a coûté', false, true) : '';
  } catch (e) { console.error(e); return ''; }
}
function btCostCard(x, fuel, add = true) {
  return `${btCostRows(x.r, x.k, 'Ce qu\'elle t\'a coûté')}<div class="card bqs" style="margin-top:12px">${btFlow(x)}${fuel ? `<div class="f3s"><span class="eyebrow">${add ? 'Brûlé, ajouté à Nutrition' : 'Brûlé'}</span>${en3Fuel(fuel)}</div>` : ''}</div>`;
}
// Les mêmes grammes que dans Nutrition, qui arrondit chaque séance à 10 kcal.
function btFuel(kcal, mix) { return repCost([{kcal: kcal >= 60 ? Math.round(kcal / 10) * 10 : kcal, mix}]); }
// Dans la page d'une activité : la séance du carnet si elle existe, sinon la montre. Ses calories sont celles de Nutrition, pas celles de la montre
// (repos compris, et souvent trop). add = faux quand elle fait partie de son activité habituelle, déjà comptée dans son jour normal : brûlée, pas ajoutée.
function btActOf(r) {
  try {
    const k = r.k, L = en3Day(k)?.P || [], x = L.find(q => r.log && q.l?.id === r.log.id) || L.find(q => r.a && q.a === r.a) || L.find(q => r.a?.id && q.a?.id === r.a.id) || (r.kind === 'gym' || r.kind === 'track' ? L.find(q => q.r.kind === r.kind) : null) || L.find(q => !q.a && !q.l && q.n === r.name);
    if (!x) return null;
    // Sa muscu ou sa piste sans carnet, que seule la montre a vue : pour Nutrition, c'est quand même sa séance.
    const ses = q => q.r.kind !== 'act' ? q.r.kind : q.a && [['gym', gymAct], ['track', trackAct]].find(([n, f]) => repDid(k, n) && f(k) === q.a)?.[0], kd = ses(x);
    if (kd && x.l && logsOn(k).filter(l => l.kind === kd).length > 1) return {x: {...x, k}, fuel: btFuel(x.r.kcal, en3Mix(x.r)), add: true};
    if (kd) return {x: {...x, k}, fuel: btFuel(repKcalSes(k, kd), kd === x.r.kind ? en3Mix(x.r) : repMix(k, kd, x.a)), add: true};
    const sum = L.reduce((s, q) => s + (ses(q) ? 0 : q.r.kcal), 0), N = repDay(k).T.reduce((s, q) => s + (['activité', 'cours'].includes(q.n) ? q.kcal : 0), 0);
    return {x: {...x, k}, fuel: btFuel(x.r.kcal, en3Mix(x.r)), add: N >= sum * .85};
  } catch (e) { console.error(e); return null; }
}
function btActCard(r, o = btActOf(r)) { try { return o ? btCostCard(o.x, o.fuel, o.add) : ''; } catch (e) { console.error(e); return ''; } }
/* ---------- La page de l'effort : un jour, une semaine, un mois, une année ---------- */
// Une barre de carburant : glucides, lipides, protéines, en grammes et aux couleurs de Nutrition.
function en3Fuel(o) {
  const L = [['Glucides', o.c, 4, RPC.c[1]], ['Lipides', o.f, 9, RPC.f[1]], ['Protéines', o.p, 4, RPC.p[1]]], t = L.reduce((a, x) => a + x[1] * x[2], 0) || 1;
  return `<div class="f3b" aria-hidden="true">${L.map(([, g, q, col]) => `<i style="flex:${(g * q / t).toFixed(3)};background:${col}"></i>`).join('')}</div><div class="f3l">${L.map(([n, g, , col]) => `<span><i style="background:${col}"></i>${n}<b class="num">${fx(g)} g</b></span>`).join('')}</div>`;
}
function en3FuelCard(P, gran) {
  if (!['day', 'week', 'month'].includes(gran)) return ''; const o = {kcal: 0, p: 0, c: 0, f: 0}; for (let k = P.from; k <= P.to && k <= TODAY; k = addDays(k, 1)) { const q = repDay(k).out; for (const x in o) o[x] += q[x]; }
  if (o.kcal < 20) return ''; const day = gran === 'day';
  return `<${day ? `button type="button" data-rpout="${P.from}"` : 'div'} class="card f3c"><div class="chead"><span class="eyebrow">Carburant brûlé${day ? '' : iB('depense')}</span><b class="num">${fx(o.kcal)} kcal</b></div>${en3Fuel(o)}${day ? '<p class="f3t"><span>Ajouté à ton objectif de Nutrition</span></p>' : ''}</${day ? 'button' : 'div'}>`;
}
// Une période : pour chaque batterie, ce qu'il a donné par jour. En semaine, derrière : ce qu'il avait au réveil.
function btCols(P, gran) {
  const C = [], cost = L => { const V = L.map(k => en3Day(k)).filter(Boolean); return BTN.map(([q]) => V.reduce((s, d) => s + d.P.reduce((t, x) => t + btCost(x.r)[q], 0), 0) / (L.length || 1)); }; let any = false;
  if (gran === 'week') { const X = btSim(Date.now(), 8 + Math.max(0, daysBetween(P.from, TODAY)), 0); for (let k = P.from; k <= P.to; k = addDays(k, 1)) { const D = k <= TODAY; C.push([DOW[(new Date(k + 'T12:00').getDay() + 6) % 7], D ? BTN.map(([q]) => btSes(k).reduce((s, x) => s + (x.did ? x.c[q] : 0), 0)) : null, D && btNight(k).b <= Date.now() ? X.at(btNight(k).b) : null, k]); } }
  else if (gran === 'month') for (let i = 3; i >= 0; i--) { const e = addDays(P.to, -7 * i), L = [...Array(7)].map((_, j) => addDays(e, j - 6)).filter(k => k <= TODAY); C.push([short(addDays(e, -6)) + '<br>au ' + short(e), cost(L)]); }
  else { const M = new Map(); let on = false; for (let k = P.from; k <= P.to && k <= TODAY; k = addDays(k, 1)) { if (!on && !en3Day(k)) continue; on = true; const m = k.slice(0, 7); if (!M.has(m)) M.set(m, []); M.get(m).push(k); } for (const [m, L] of [...M].slice(-12)) C.push([cap(new Date(m + '-15T12:00').toLocaleDateString('fr-FR', {month: 'short'}).replace('.', '')), cost(L)]); }
  for (const c of C) if (c[1]?.some(v => v >= .5)) any = true; if (!any || !C.length) return '';
  return `<div class="card"><span class="eyebrow">Ce que tu as donné, par jour · sur 100${iB('fil')}</span>${gran === 'week' ? '<p class="bqk"><i></i>ta batterie au réveil</p>' : ''}${BTN.map(([q, n, col], i) => { const mx = gran === 'week' ? 100 : Math.max(20, ...C.map(c => c[1][i])) * 1.1; return `<div class="bqg"><b>${n}</b><div>${C.map(([l, v, h, k]) => `<${k && v ? `button type="button" data-bq="${q}|${k}"` : 'span'} class="c"><em class="num">${v ? btN(v[i]) : ''}</em><span>${h ? `<u style="height:${h[i].toFixed(0)}%"></u>` : ''}<i style="height:${v ? Math.min(100, v[i] / mx * 100).toFixed(1) : 0}%;background:${col}"></i></span><small>${l}</small></${k && v ? 'button' : 'span'}>`).join('')}</div></div>`; }).join('')}</div>`;
}
function en3Cards(P, gran) {
  try { if (gran === 'day') { const h = btFour(P.from); return (h ? `<div class="card">${h}</div>` : '') + en3FuelCard(P, gran); } return btCols(P, gran) + en3FuelCard(P, gran); } catch (e) { console.error(e); return ''; }
}
// Toucher le grand rond d'un jour ouvre ce jour-là ; en refermant, la période choisie ailleurs revient.
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-f3day]'); if (!b) return; const g = S.gran, o = S.off; S.gran = 'day'; S.off = Math.max(0, daysBetween(b.dataset.f3day, TODAY)); groupPane('eff');
  const w = P.stack.at(-1); if (w) w.onClose = () => { if (S.gran === 'day') { S.gran = g; S.off = o; } };
});
