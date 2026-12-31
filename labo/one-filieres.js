/* ================= Le moteur : ce que chaque séance prend aux filières et à l'influx nerveux (v241, refait en v244) =================
   L'effort sur 21 suit surtout le cœur, et le cœur ne voit presque pas un sprint. Ici, on calcule ce que la séance a vraiment demandé.
   Les batteries, les pages et les cartes sont dans one-batteries.js.
   Le moteur : un corps à 3 réserves, calculé dixième de seconde par dixième de seconde, sur les vraies lignes de sa séance.
   · Alactique : la phosphocréatine, une petite réserve qui se vide en quelques secondes et se refait au repos.
   · Lactique : le sucre du muscle, brûlé sans oxygène. L'acidité le freine et ralentit la recharge.
   · Aérobie : l'oxygène, qui met environ 20 s à monter et reste haut pendant les repos.
   Le coût d'une course : di Prampero 2005 (accélérer, c'est courir en côte). 100, 200, 400 m : 766, 1 168, 1 928 J/kg ;
   mesuré : 766, 1 171, 1 925 (Briand 2025). Les réglages : 41 mesures de 12 études, 35 retrouvées à la précision des mesures
   (Briand 2025, Gastin 2026, Gaitanos 1993, Bogdanis 1996, Balsom 1992 deux fois, Saraslanidis 2009, Ulupinar 2021, 6 × 20 m + 3 × 30 m
   libres et freinés 2024, 20 × 50 m 2025, lactate après 60 et 100 m). Énergies en J par kilo de corps. */
var EN3 = {A: 428.6, Gm: 53.64, kc: 0.3077, nc: 4.31, ki: 60, ni: 5.87, tq: 20.13, tr: 8, tm: 76.4, kr: 3.317, toff: 300, g: 9.52, tla: 1030, ks: 0.01, kn: Math.pow(0.3077, 4.31)};
function en3New(vo2) { return {Q: vo2 / 60 * 20.9, c: 1, q: 0, m: 0, la: 0, sh: 1, oc: 1, al: 0, lc: 0, ae: 0, re: 0, cg: 0, mx: 0, act: 0, x: 0, lx: 0, g1: 0, gq: 0, lp: 0, go: 0, gf: 0}; }
// Part de glucides brûlés avec l'oxygène selon l'allure (van Loon 2001) : 44 % au calme, 51 % à 57 % de VO2max, 76 % à 72 %.
function en3Cho(x) { return x <= .44 ? .42 : x <= .57 ? .42 + (x - .44) * .7 : x <= .72 ? .51 + (x - .57) * 1.667 : Math.min(.97, .76 + (x - .72) * 1.05); }
// Le sucre (g par kilo de corps) : gq = la dose brûlée sans oxygène ; lp = le lactate produit, brûlé avant le glycogène (Nordheim et Vøllestad 1990) ;
// go, gf = le sucre brûlé avec l'oxygène et pris dans les réserves, fibres lentes et foie d'un côté, fibres rapides de l'autre : elles s'y mettent
// au-dessus de 45 % de VO2max (Vøllestad et Blom 1985). Un quart vient du foie (Gonzalez 2016).
// B.c : la part de l'alactique qui se refait vite. Elle règle le partage entre les filières (35 mesures sur 41 retrouvées), pas la vraie recharge, plus lente :
// après 6 s à fond, 69 % en 30 s et 90 % en 3 min (Dawson 1997). C'est elle qui est écrite sur la page Alactique.
// EN3TR : la séance relancée minute par minute, pour la montrer au fil du temps.
var EN3TR = null;
function en3Step(B, P, dt, w) {
  const K = EN3, A = K.A * B.sh, tr = K.tr * (1 + B.m / K.kr), rf = (1 - B.c) * A / tr, tg = Math.min(B.Q, P + K.g * rf);
  B.q += (tg - B.q) * dt / (tg > B.q ? K.tq : K.toff);
  const ae = Math.min(B.q * B.oc, P), left = P - ae; let al = 0, lc = 0, re = 0;
  if (left > 0) {
    const a = Math.pow(1 - B.c, K.nc), lim = A * B.c / 2.2, pot = K.Gm * B.sh * a / (a + K.kn) / (1 + Math.pow(B.m / K.ki, K.ni));
    lc = Math.min(pot, left * pot / (pot + K.ks * lim + 1e-9)); al = left - lc; if (al > lim) { lc += al - lim; al = lim; }
    B.c = Math.max(0, B.c - al * dt / A);
  } else { re = Math.min(B.q - P, rf); B.c = Math.min(1, B.c + re * dt / A); }
  B.m += lc * dt / 63 / B.sh; const o = B.m * dt / K.tm; B.m -= o; B.la += o * B.sh - B.la * dt / K.tla;
  const hs = 1 / Math.sqrt(B.sh); B.al += al * dt; B.x += al * dt * (w || 0) * hs; B.lc += lc * dt; B.lx += lc * dt * Math.min(2.5, (B.m + B.la) / 8); B.ae += ae * dt; B.re += re * dt; if (P >= 4) B.act += dt; if (B.g1) B.gq += lc * dt * GLY.a;
  const e = (ae + re) * dt, v = (ae + re) / B.Q, cg = e * en3Cho(v), g = cg / 17000; B.cg += cg; B.lp += lc * dt * GLY.la;
  const u = Math.min(B.lp, g), z = g - u, y = z * .75 * Math.max(0, Math.min(.5, (v - .45) / .9)); B.lp -= u; B.gf += y; B.go += z - y;
  if (EN3TR) { const b = EN3TR.b[Math.floor(EN3TR.t / 60)] ||= [0, 0, 0, 0, 0]; b[0] += al * dt; b[1] += lc * dt; b[2] += ae * dt; b[3] += cg; b[4] += e; EN3TR.t += dt; }
}
// Une durée à puissance fixe ; w = ce que l'intensité ajoute à la charge explosive (un sprint à fond : 1, un footing : 0).
function en3Go(B, P, s, dt, w) { const n = Math.max(1, Math.round(s / dt)), d = s / n; for (let i = 0; i < n; i++) en3Step(B, P, d, w); B.mx = Math.max(B.mx, B.m * B.sh + B.la); }
// On change d'exercice : d'autres muscles, donc une réserve pleine ; l'acidité des premiers passe dans le sang.
function en3Mus(B, sh) { B.la += B.m * B.sh; B.m = 0; B.c = 1; B.sh = Math.max(.04, Math.min(1, sh)); }
function en3Cost(i) { const f = x => 155.4 * x ** 5 - 30.4 * x ** 4 - 43.3 * x ** 3 + 46.3 * x * x + 19.5 * x + 3.6; i = Math.max(-.3, i); return i <= .5 ? f(i) : f(.5) + (i - .5) * 66.6875; }
// Une course de d mètres : vitesse v(t) = vf (1 − e^(−t/τ)) ; pente, traction (N par kilo, rendement 25 %).
function en3Run(B, d, vf, tau, slope, pull, w) {
  let x = 0, t = 0; while (x < d && t < 400) { const e = Math.exp(-t / tau), v = vf * (1 - e), a = vf * e / tau, P = (en3Cost(a / 9.81 + slope) * Math.sqrt(1 + (a / 9.81) ** 2) + .01 * v * v + pull * 4) * v; en3Step(B, P, .1, w); x += v * .1; t += .1; }
  B.mx = Math.max(B.mx, B.m * B.sh + B.la); return t;
}
// La masse de chaque muscle (kg, les deux côtés) : un curl vide une petite réserve, un squat une grande, un sprint toutes.
var EN3M = {quads: 4, glutes: 2, hams: 1.8, adduct: 2.4, calves: .8, soleus: .9, foot: .2, pero: .3, tib: .35, psoas: 1, gmed: .8, piri: .1, erect: 1.5, ql: .2, abs: .5, obl: .9, transv: .4, lats: 1, rhomb: .3, traps: .8, shoul: 1.1, rotat: .6, serr: .4, pecs: 1.1, tri: 1.1, bi: .9, forearm: 1};
function en3Share(ex) { const c = musCoef(ex) || {}; let m = 0; for (const k in c) m += (EN3M[k] || 0) * Math.min(1, c[k]); return m ? Math.min(1, m / 11.7) : .3; }
var EN3SLED = r => Math.max(.45, Math.min(1, (88 - r * 100) / 86.7));   // vitesse gardée avec un traîneau (Alcaraz 2009)
// Le ressenti d'une course courte ne dit pas sa vitesse : à 6/10, ses 30 m sont à 97 % de son meilleur. On court toujours plus vite que l'effort
// qu'on croit donner (van den Tillaar 2025, 19 sprinteurs). Jusqu'à 60 m, cette table ; à partir de 100 m, celle de l'appli ; entre les deux, un mélange.
// Une course technique (plots, relâchement) ne cherche pas la vitesse : à mi-chemin entre les deux, quelle que soit la distance.
var EN3RPE = [.8, .8, .8, .8, .88, .94, .97, .98, .99, 1, 1];
function en3Rpe(r, d, tech) { const i = clamp(Math.round(r), 0, 10), a = EN3RPE[i], b = SPR.rpe[Math.max(3, i)]; return a + (b - a) * clamp((d - 60) / 40, tech ? .5 : 0, 1); }
// Les mètres d'une poussée ou d'un tirage de traîneau : jusqu'à 4 « répétitions », ce sont des passages de 10 m.
var EN3PUSH = /^(sledpush|sledpull|sleddrag|heavysledpush|g_sl_tr|g_st_tr(?!_co))/;
function en3Push(s) { const n = +s.reps || 1; return n <= 4 ? n * 10 : n; }
/* ---------- Une séance ---------- */
// it : une ligne du carnet, ou une ligne de séance prévue (reps = nombre, dist, sets = nombre) ramenée à la même forme.
function en3Line(it) {
  if (it.min && !Array.isArray(it.sets) && !(+it.dist > 0)) return {ex: it.ex, min: +it.min};
  const o = {...it, pct: +(it.pct ?? it.p?.pct) || 0, start: it.start || it.p?.start || '', res: it.res || it.p?.res || '', kg: it.kg ?? it.p?.kg, rpct: +(it.rpct ?? it.p?.rpct) || 0, run: +(it.run ?? it.p?.run) || 0, runp: +(it.runp ?? it.p?.runp) || 70};
  if (exOf(it.ex).t === 'track' || it.dist || it.seq) { if (!Array.isArray(it.reps)) { const L = Array.isArray(it.seq) && it.seq.length ? it.seq : [+it.dist || 0], n = it.seq?.length ? Math.max(1, +it.blocks || +it.sets || 1) : (+it.reps || 1) * Math.max(1, +it.sets || 1); o.reps = Array.from({length: Math.min(60, n)}, () => L.map((d, i) => ({dist: +d || 0, rb: it.seq?.length > 1 && i === L.length - 1 ? +it.brest || 0 : 0}))).flat(); } o.sets = null; }
  else if (!Array.isArray(it.sets)) {
    o.sets = Array.from({length: Math.min(20, +it.sets || 1)}, (x, i) => ({reps: parseFloat(Array.isArray(it.reps) ? it.reps[i] ?? it.reps[0] : it.reps) || 1, pct: +it.pct || 0, rir: it.rir, rpe: Array.isArray(it.rpe) ? it.rpe[i] : it.rpe, kg: it.kg}));
    const rm = rmOf(it.ex)?.kg, kg = +it.kg || (rm && +it.pct ? rm * it.pct / 100 : 0); if (it.ramp === undefined && kg && it.u !== 's' && !EN3PUSH.test(it.ex)) o.ramp = rampSets(it.ex, kg, o.sets[0].reps).map(([a, b]) => ({kg: a, reps: b}));
  }
  // La montée en charge compte aussi : ces séries sont légères, mais elles prennent du sucre, et les plus lourdes fatiguent.
  if (o.ramp?.length && Array.isArray(o.sets) && o.sets.length) { o.up = o.ramp.length; const w0 = o.sets[0]; o.sets = [...o.ramp.map(r => ({kg: +r.kg || 0, reps: +r.reps || 1, up: +w0.kg > 0 ? +r.kg / +w0.kg : +it.kg > 0 ? +r.kg / +it.kg : 0})), ...o.sets]; if (Array.isArray(o.rests)) o.rests = [...Array(o.up).fill(75), ...o.rests]; }
  return o;
}
function en3Vo2(k) { return clamp(+VAL.gvo2(k) || +VAL.vo2(k) || 52, 44, 60); }
var EN3C = {};
function en3Ses(l, kind, k) {
  if (!l || !l.items || !EN3) return null; kind = kind || (l.kind === 'track' ? 'track' : 'gym');
  const w = bodyWk(k || TODAY).w || 75, ck = (l.id || '') + '|' + (l.updatedAt || l.updated || '') + '|' + (l.min || '') + '|' + l.items.length + '|' + w.toFixed(1) + '|' + (S.tset?.rm ? 1 : 0) + '|' + (l.w ? (l.w.min || 0) + '-' + (l.w.rest || 0) : '');
  if (l.id && EN3C[ck] && !EN3TR) return EN3C[ck];
  const L = l.items.map(en3Line), B = en3New(en3Vo2(k || TODAY)), T = (l.w?.min >= Math.max(20, (+l.min || 0) * .7) && l.w.min <= 240 ? l.w.min : +l.min || (kind === 'track' ? 90 : 80)) * 60, R = {m: 0, n: 0, hv: 0, ju: 0, set: 0, nl: 0, ns: 0}, track = kind === 'track';
  if (l.w?.rest) for (const i of L) if (Array.isArray(i.reps) && !i.min) i.rest = l.w.rest;   // v251 : ses vrais repos, vus par la montre
  const W = L.filter(i => i.min).reduce((s, i) => s + i.min * 60, 0), M0 = track ? sprModel() : null, calm = track ? 1.5 : 2.3; let used = 0; B.g1 = track ? 1 : 0;   // entre les séries, debout à charger la barre : 2,3 W/kg (mesures de 2003 à 2026)
  const warm = W || Math.min(track ? 1500 : 600, T * .28), minute = (ex, s) => {
    if (ex === 'warmup' || ex === 'tempo') en3Go(B, 7.3, s, 1);
    else if (ex === 'tw_plio') for (let t = 0; t < s; t += 150) { en3Go(B, 17, 8, .1, 1); R.ju += 10; R.ns += .06; en3Go(B, 2.5, 142, 1); }
    else if (ex === 'tw_renfo') for (let t = 0; t < s; t += 150) { en3Go(B, 9, 25, .25, .3); en3Go(B, 2.5, 125, 1); }
    else if (/^tw_course|^warm$/.test(ex) && track) for (let t = 0; t < s; t += 187) { en3Run(B, 50, .75 * M0.vmax, 1.4, 0, 0, .4); en3Go(B, 4.2, 180, 1); }   // 25 min de course technique ≈ 400 m à 75 %
    else en3Go(B, 3.6, s, 1);
  };
  if (!W) { minute('warm', warm); used += warm; }
  // Les repos : notés, sinon ceux de l'exercice, ajustés pour tomber sur la durée de la séance.
  const def = it => it.reps ? r => r.rb || +it.rest || clamp((+r.dist || 30) * ((it.pct || 95) >= 88 ? 5 : 2.5), 60, 480) : () => +it.rest || (it.hv ? 165 : 80);
  let work = 0, rest = 0, fix = 0;
  for (const it of L) {
    if (it.min) continue; it.sh = Array.isArray(it.reps) ? 1 : en3Share(it.ex);
    if (it.sets && !it.reps?.length) { const rm = rmOf(it.ex)?.kg, X = EXP[it.ex] || {}, e = exOf(it.ex); it.X = X; it.sec = it.ct === 'iso' || it.u === 's' || (!it.u && e.u === 's');
      const inten = (s, j) => { const n = it.sec ? 3 : +s.reps || 1, r = s.rpe !== undefined && s.rpe !== '' && s.rpe != null ? +s.rpe : s.rir !== undefined && s.rir !== '' && s.rir != null ? 10 - +s.rir : null; return s.pct ? Math.min(1.05, s.pct / 100) : +s.kg > 0 && rm && e.u === 'kg' ? Math.min(1.05, +s.kg / rm) : r != null && !it.sec ? pctFor(n, r) : X.I0 ?? (e.u === 'kg' && !it.sec && !X.plio ? pctFor(n, effGoal(it.tg || it, j - (it.up || 0)) ?? 7.5) : .5); };
      it.I = it.sets.map((s, j) => s.up === undefined ? inten(s, j) : +s.kg > 0 && rm && e.u === 'kg' ? Math.min(1.05, +s.kg / rm) : inten(it.sets[it.up], it.up) * (s.up || .5));
      it.hv = !X.plio && !it.sec && it.sh > .3 && Math.max(...it.I) >= .78 || X.plio; it.reps = null; const D = def(it)(); for (const s of it.sets) { work += it.sec ? +s.reps || 0 : (+s.reps || 1) * 2.4; if (s.up !== undefined) fix += 75; else rest += s.side ? D / 2 : D; } }
    else if (it.reps) for (const r of it.reps) { work += (+r.dist || 0) / 6.5; const q = def(it)(r); if (+it.rest) fix += q; else rest += q; }
  }
  const room = T - Math.max(W, warm) - work - fix, z = rest ? clamp(room / rest, .45, 1.6) : 1;
  let last = '';
  for (const it of L) {
    if (it.min) { minute(it.ex, it.min * 60); used += it.min * 60; continue; }
    const e = exOf(it.ex);
    if (it.reps) {
      if (B.sh !== 1) en3Mus(B, 1); B.g1 = 1;
      const drill = SPR.drills[it.ex], hill = /^(hill|longhill)$/.test(it.ex), sled = it.res === 'sled' || it.ex === 'sled' || it.ex === 'heavysled', band = it.res === 'band' || it.ex === 'bandres' || it.ex === 'resband', fly = it.start === 'fly' || it.ex === 'fly', load = sled ? (+it.kg || 10) / w : 0;
      for (const r of it.reps) {
        const d = +r.dist || 0; if (!d) continue; let t;
        if (drill) { en3Go(B, 11, d / 2, .5, .15); t = d / 2; }
        else {
          const p = clamp((it.pct || 0) / 100 || (r.rpe ? en3Rpe(+r.rpe, d, e.cat === 'Technique') : 0) || (RUN_FS[e.cat] || [1, .85])[1], .4, 1.05), t0 = (fly ? d / M0Of().vmax : M0Of().t(d)) / Math.min(1, p), tt = +r.t > 0 && +r.t > t0 * p * .85 && +r.t < t0 * 3 ? +r.t : t0, hold = clamp(1 - (it.rpct || 45) / 200, .55, .95), k0 = sled ? EN3SLED(load) : band ? hold : hill ? clamp(.95 - d * .002, .75, .9) : 1;
          const tau = fly ? 1.5 : 1.2, vf = fly ? (d / tt) / .96 : d / Math.max(.6, tt - tau * (1 - Math.exp(-tt / tau))) * (+r.t > 0 ? 1 : k0), wi = clamp((p - .5) / .4, .1, 1);
          t = en3Run(B, d + (fly ? it.run || 20 : 0), vf, tau, hill ? .07 : 0, sled ? load * 9.81 * .38 : band ? Math.max(.1, .88 - .867 * hold) * 9.81 * .38 : 0, wi);
          // Le chrono dit la vraie vitesse ; sans chrono ni %, un départ ou un lancé se court à fond.
          // En côte, on court moins vite et les ischios travaillent moins (Slawinski 2008) : c'est l'écart avec sa meilleure montée du jour qui compte.
          const up = hill && +r.t > 0 ? Math.min(...it.reps.filter(q => +q.dist === d && +q.t > 0).map(q => +q.t)) / +r.t : 1, pr = sled || band ? (it.pct ? (it.pct >= 88 ? 1 : p) : r.rpe ? p : 1) : hill ? p * up : tt !== t0 ? (fly ? d / M0Of().vmax : M0Of().t(d)) / tt : it.pct || r.rpe || !/^(Accélération|Vitesse max)$/.test(e.cat) ? p : 1;
          R.m += d; R.n++; R.nl += nrvRun(d, pr, fly) * (hill ? .7 : 1);
        }
        const rs = def(it)(r) * (+it.rest ? 1 : z); en3Go(B, 1.5, rs, .5); used += t + rs;
      }
      B.g1 = track ? 1 : 0;
    } else if (it.sets) {
      if (last !== it.ex) en3Mus(B, it.sh); last = it.ex; const D = def(it)() * (+it.rest ? 1 : z), un = UNI.includes(it.ex) && !it.sets.some(s => s.side), X = it.X, leg = glyLeg(it.ex), sug = Math.max(leg, it.sh), N = nrvOf(it.ex);
      if (e.u === 'm' || EN3PUSH.test(it.ex)) { for (const s of it.sets) { const kg = +s.kg || 0, m = en3Push(s); if (B.sh !== 1) en3Mus(B, 1); B.g1 = 1; const t = en3Run(B, m, clamp(5 - 3 * kg / w, 1.5, 5), .8, 0, kg / w * 9.81 * .35, 1); B.g1 = track ? 1 : 0; R.n++; R.nl += m / 450; en3Go(B, calm, D, .5); used += t + D; } continue; }
      it.sets.forEach((s, i) => {
        const n = +s.reps || 1, h = s.side ? .5 : 1, I = it.I[i], swg = N[2] && +s.kg > 0 ? Math.min(.5, .6 * s.kg / w) : 0; if (s.side) { B.sh = Math.max(.04, it.sh * .5); }
        let t;
        if (X.plio) { const c = it.sec ? n * (X.aps || 2.5) : n * (X.apr || 1), small = !!X.aps; en3Go(B, small ? 14 : 20, c * (small ? .45 : 1), .1, 1); t = c * (small ? .45 : 1); if (!small) { en3Go(B, calm, c * 2.5, .5); t += c * 2.5; } const mt = s.up === undefined ? 1 : .5 * (s.up || .5); R.ju += c * h * mt; R.ns += c * h * mt * N[1] / 50; B.gq += c * h * (small ? .0002 : .0008); }
        else if (it.sec) { B.oc = B.sh * .6; en3Go(B, 20 * I * it.sh * h, n, .25, clamp((I - .5) / .4, .1, 1)); B.gq += GLY.r * I * n / 3 * h * sug; if (N[0] === 'L' && I >= .75) R.nl += n / 3 * h * .5 * nrvF(I) * N[1] / 50; t = n; }
        else { t = n * 2.4 * (un ? 2 : 1); B.oc = B.sh; en3Go(B, 94 * I * it.sh * h * n / t, t, .2, clamp((I - .45) / .4, .1, 1)); R.set += h; B.gq += GLY.r * I * n * h * sug; if (I >= .78 && it.sh > .25) R.hv += n * h;
          const e0 = s.rpe !== undefined && s.rpe !== '' && s.rpe != null ? +s.rpe >= 10 : s.rir !== undefined && s.rir !== '' && s.rir != null && +s.rir <= 0;   // jusqu'à l'échec : 24 à 48 h de plus (Morán-Navarro 2017)
          if (N[0] === 'L') R.nl += n * h * Math.max(nrvF(I), e0 ? .35 : 0) * (e0 ? 1.3 : 1) * N[1] / 50; else if (N[0]) R.ns += n * h * (swg || N[1]) * (N[0] === 'O' ? clamp(1 + (I - .8) * 1.5, .7, 1.2) : 1) * (s.up !== undefined && I < .5 ? I : 1) / 50; }
        const q = it.rests?.[i], rs = s.up !== undefined ? 75 : s.side ? D / 2 : q >= 0 && q !== null && q !== '' ? Math.min(600, +q) : D; B.oc = 1; en3Go(B, calm, rs, .5); used += t + rs;
      });
    }
  }
  if (T - used > 30) en3Go(B, track ? 1 : 1.5, Math.min(T - used, 5400), 2);
  return EN3C[ck] = en3Out(B, R, w, kind);
}
/* ---------- L'influx nerveux : combien de « séances maximales » ? ----------
   1 = 15 × 30 m à fond, 10 × 5 squats à 80 %, ou 10 × 5 squats sautés : trois séances mesurées sur 10 athlètes, avec stimulation du nerf et du
   cerveau (Thomas 2018). Sprint et force reviennent en 72 h (nl), les sauts en 48 h (ns).
   · Courir : les 30 premiers mètres, puis la vitesse maximale (× 1,5), puis l'endurance ; un lancé compte double. En dessous de 95 %, ça baisse vite :
     70 % = 0. Vérifié sur les volumes des meilleurs entraîneurs (Haugen 2019) : 100 à 300 m d'accélérations, 50 à 150 m de lancés et 600 à 2 000 m
     à 90-95 % demandent le même repos, 48 à 72 h.
   · Soulever : la charge compte plus que le nombre (Brandon 2015, Raastad 2000), et la part des muscles qui travaillent. */
function nrvRun(d, p, fly) { return (fly ? 2 * d : Math.min(d, 30) + 1.5 * clamp(d - 30, 0, 30) + .25 * Math.max(0, d - 60)) * Math.pow(clamp((p - .7) / .3, 0, 1), 3.5) / 450; }
function nrvF(I) { return Math.pow(clamp((I - .6) / .2, 0, 1), 1.6) + 3 * Math.max(0, I - .8); }
// Chaque exercice à sa place : L = lourd (selon la charge), O = haltérophilie, B = balistique, J = saut ; puis le poids d'une répétition (ou d'un appui).
// Un 3e chiffre : le swing, qui se pèse avec sa charge (0,6 × kg ÷ poids du corps). À 32 kg, sa puissance approche celle d'un squat sauté (Lake et Lauder 2012).
// Le haut du corps lancé ou sauté fatigue peu les jambes : un ballon 0,15, une pompe sautée 0,35. C'est notre choix, aucune étude ne le mesure.
var NRVC = {};
function nrvOf(ex) {
  if (NRVC[ex]) return NRVC[ex]; const e = exOf(ex), X = EXP[ex] || {}, n = fnorm(e.n), raw = String(e.n || '').toLowerCase(), c = e.cat, sh = en3Share(ex), leg = glyLeg(ex) > .06; let r;
  const saut = /\bsaut|\bbond|saute\b|jump|\bhop|foulees bondissantes|drop\b/.test(n), ball = /medecine ball|medicine ball|medecine-ball|wall ?ball|\bmb\b|slam|lancer/.test(n) || /^mb/.test(ex), pump = /pompe|push.?up/.test(n) || /^(plyopush|db_drop_push)$/.test(ex);
  const lift = /épaulé|arraché|\bclean\b|\bsnatch\b|\bjerk\b|\bjeté|high pull|\bhaussé\b/.test(raw) || c === 'Haltérophilie', bas = /souleve de terre|souleve roumain|\bstiff\b|jambes raides|raide jambes|\bdip\b|\bsquat\b(?!.*(jete|jerk))/.test(n) || /prise arrache/.test(n) && !/tirage d.epaule/.test(n);
  // Un mouvement entier d'haltérophilie compte plein ; un haussé ou un tirage, selon ses muscles ; une kettlebell ou des haltères, moins qu'une barre.
  const all = /épaulé|arraché|jeté|développé poussé|push press/.test(raw) && !/hauss|delivery|musclé/.test(raw), kb = /kettlebell/i.test(e.eq || '') || /kettlebell/.test(n), db = /halt[eè]re/i.test(e.eq || '') || /haltere/.test(n);
  if (e.t === 'test') r = /5rm/.test(ex) ? ['L', 1] : /sprint|hfv/.test(ex) ? ['J', 3.3] : /pogo/.test(ex) ? ['J', .18] : /cmj|abk|rsi|rj|dj|sj|fv|jump|broad/.test(ex) ? ['J', .8] : ['', 0];   // un test de sprint : 30 m à fond
  else if (c === 'Mobilité' || c === 'Cardio' || c === 'Tronc' || e.u === 's' && c === 'Pliométrie' && !leg || ex === 'db_kneeling_arm_drill') r = ['', 0];
  else if (/swing/.test(n) && !/sledgehammer/.test(n)) r = ['B', .3, 1];
  else if (pump && c !== 'Prévention') r = c === 'Pliométrie' || /explosi|saute/.test(n) ? ['J', .35] : ['L', Math.min(1, sh / .7) * .5];
  else if (ball) r = ['B', leg && (sh >= .5 || /arriere/.test(n)) && !/wall/.test(n) ? .3 : .15];
  else if ((c === 'Pliométrie' || saut) && !X.plio && !leg) r = ['B', .15];
  else if (X.plio || c === 'Pliométrie' || saut) r = ['J', X.aps || /pogo|cheville|petits? (saut|rebond)|corde|ligne/.test(n) ? .18 : X.Ic >= .6 ? 1 : X.Ic >= .45 ? .8 : X.Ic ? .7 : /contrebas|depth|drop|bond|haie|triple|charge/.test(n) || /squat saute/.test(n) && /barre|haltere|kettlebell|leste/.test(n) ? 1 : .75];
  else if (/explosive a la landmine/.test(n)) r = ['B', .3];
  else if (lift && !bas) r = ['O', (/pousse|push|jete|jerk/.test(n) && !/épaulé/.test(raw) ? .45 : .65) * (all ? 1 : clamp(sh / .55, .3, 1)) * (kb ? .35 : db ? .6 : 1)];
  else if (c === 'Prévention' && !/nordic|copenha|squat sur box/.test(n)) r = ['', 0];
  // Haut du corps : la fatigue reste surtout dans les bras, les jambes n'en voient presque rien.
  else r = ['L', Math.min(1, sh / .7) * (glyLeg(ex) > .05 ? 1 : .5)];
  return NRVC[ex] = r;
}
var EN3M0 = null;
function M0Of() { const s = S.profile?.sprinter, q = (s?.pb60 || '') + '|' + (s?.pb100 || '') + '|' + (typeof sprTau === 'function' ? sprTau() : ''); if (!EN3M0 || EN3M0.q !== q) EN3M0 = Object.assign(sprModel(), {q}); return EN3M0; }
// Ce que le corps a donné → les charges, les carburants (cl = les glucides passés par la lactique, qa = la part de l'oxygène qui a rechargé l'alactique). Le sucre brûlé sans oxygène : 0,74 g par kJ (3 ATP par unité de glycogène),
// dont 22 % est refait ; le reste finit brûlé avec l'oxygène. S'y ajoute le sucre brûlé avec l'oxygène (l'échauffement, les repos) : v244. Après la séance, le corps dépense encore 8 % de plus.
function en3Out(B, R, w, kind) {
  const E = B.al + B.lc + B.ae, la = .00074 * .78 * B.lc * w, su = la + (B.go + B.gf) * w, kcal = E * 1.08 * w / 4184, c = Math.min(kcal * .89 / 4, su), p = kcal * .05 / 4, f = Math.max(kcal * .06, kcal - c * 4 - p * 4) / 9;
  return {kind, al: B.al, lc: B.lc, ae: B.ae + B.re, x: B.x / EN3.A, lx: B.lx, mv: (B.ae + B.re) / B.Q / 60, lac: 1.2 + B.mx, la1: B.la + B.m * B.sh, act: B.act / 60, kcal, c, f, p, cl: su ? c * la / su : 0, qa: B.re / (B.ae + B.re || 1), gq: B.gq, gf: B.gf, go: B.go, ...R};
}
// Une activité d'endurance (montre, vélo, cours) : tout ou presque avec l'oxygène ; un peu de lactique au-dessus de 88 % du cœur.
// Sport collectif ou de raquette : accélérations, freinages et sauts coûtent aussi à l'influx nerveux (un match : 48 à 72 h, Silva 2018).
var EN3TEAM = /soccer|football|basketball|tennis|padel|rugby|hockey|volleyball|handball|badminton|squash/;
// x = le cœur, en part de son maximum : un chiffre (la moyenne), ou les morceaux de l'activité (actHr) : [cœur, minutes].
function en3Act(kcal, min, x, k, team) {
  const w = bodyWk(k).w || 75, o = {kind: 'act', al: 0, lc: 0, ae: 0, x: 0, lx: 0, mv: 0, lac: 1.2, la1: 0, act: min, kcal, c: 0, f: 0, p: 0, cl: 0, qa: 0, gq: 0, gf: 0, go: 0, m: 0, n: 0, hv: 0, ju: 0, set: 0, nl: team ? min / 120 : 0, ns: 0}, P = hrParts(x, min), T = P.reduce((s, q) => s + q[2], 0) || 1;
  for (const [h, e, mn] of P) {
    const kc = kcal * e, J = kc * 4184 / w, m = repMixHr(h, min), hot = clamp((h - .86) / .1, 0, 1) * .06, c = kc * m.c / 4, la = Math.min(c / w, J * hot * GLY.la), z = c / w - la, y = z * .75 * clamp(((h - .37) / .64 - .45) / .9, 0, .5);
    o.lc += J * hot; o.ae += J; o.lx += J * hot * .8; o.lac = Math.max(o.lac, 1.2 + hot * 60 * Math.min(1, mn)); o.la1 += hot * 60 * mn / T; o.c += c; o.f += kc * m.f / 9; o.p += kc * m.p / 4; o.cl += la * w; o.gq += J * hot * GLY.a; o.gf += y; o.go += z - y;
  }
  o.mv = o.ae / (en3Vo2(k) / 60 * 20.9) / 60; return o;
}
// Le cœur d'une activité, morceau par morceau : les minutes passées dans chacune des 5 zones de la montre. La moyenne seule cache les moments durs :
// 20 minutes à 90 % et 40 minutes à 65 % font 73 %, comme une sortie tranquille. Chaque morceau est placé dans sa zone, pour retrouver la moyenne mesurée ;
// ce qui n'est dans aucune zone est au repos, sous la zone 1. Un pic plus haut que son maximum : le capteur s'est trompé quelques minutes, son temps
// en zone 5 compte en zone 4, le reste de l'activité est juste. Sans les zones : la moyenne seule.
function actHr(a, d) {
  const H = S.hrMax, one = a.avgHr ? Math.min(a.avgHr / H, .97) : d, z = a.z?.length === 5 && a.maxHr > H + 5 ? [a.z[0], a.z[1], a.z[2], a.z[3] + a.z[4], 0] : a.z, s = z ? z.reduce((t, x) => t + x, 0) : 0;
  if (!a.avgHr || !a.min || s < 120) return one;
  const f = a.zf?.length === 5 ? a.zf : [.5, .6, .7, .8, .9].map(q => q * H), top = Math.max(f[4] + 4, Math.min(a.maxHr || H, H)), out = Math.max(0, a.min * 60 - s), B = z.map((x, i) => [f[i], i < 4 ? f[i + 1] : top, x]).concat([[Math.min(restHr() + 10, f[0] - 10), f[0], out]]).filter(q => q[2] > 0), T = s + out;
  const at = q => B.map(([lo, hi]) => clamp((lo + hi) / 2 + q, lo, hi)); let l = -60, h = 60; for (let i = 0; i < 16; i++) { const q = (l + h) / 2, m = at(q).reduce((t, v, j) => t + v * B[j][2], 0) / T; if (m < a.avgHr) l = q; else h = q; }
  return at((l + h) / 2).map((v, j) => [v / H, B[j][2] / T * a.min]).sort((p, q) => p[0] - q[0]);
}
// La part des kcal de chaque morceau : ses minutes × la part de VO2max que dit le cœur (Swain 1994). Rend [cœur, part des kcal, minutes].
function hrParts(x, min) {
  if (!Array.isArray(x)) return [[x, 1, min || 0]]; const u = x.map(([h, m]) => m * clamp((h - .37) / .64, .08, 1.1)), t = u.reduce((a, b) => a + b, 0) || 1; return x.map(([h, m], i) => [h, u[i] / t, m]);
}
/* ---------- Une journée ---------- */
function en3Log(k, kind) { return logsOn(k).filter(l => l.items?.length && (kind === 'gym' ? l.kind === 'gym' : l.kind === 'track')); }
// Une séance faite sans carnet : celle qui était prévue ce jour-là, sinon la moyenne de ses séances du même type, à la durée notée.
function en3Guess(k, kind) {
  const wa = (kind === 'gym' ? gymAct : trackAct)(k), min = M(k, kind === 'gym' ? 'gymMin' : 'trackMin') || ((wa?.mov || wa?.z) && wa.min >= 30 ? wa.min : kind === 'gym' ? 85 : 90), pl = planForK(k, kind); if (pl?.items?.length) return en3Ses({...pl, id: 'p' + pl.id, min}, kind, k);
  const L = []; for (const l of logs()) if (l.kind === kind && l.items?.length && l.date < k && l.date >= addDays(k, -90)) L.push(l); if (!L.length) return null;
  const V = L.sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 6).map(l => [en3Ses(l, kind, l.date), l.min || min]).filter(x => x[0]), o = {kind}; if (!V.length) return null;
  for (const q in V[0][0]) if (typeof V[0][0][q] === 'number') o[q] = mean(V.map(([r, m]) => q === 'lac' ? r[q] : r[q] * min / m)); return o;
}
// À quelle heure une séance a-t-elle fini ? Notée après coup, elle porte dans le carnet l'heure où il l'a écrite : la montre dit la vraie.
// Sans montre, une séance écrite en moins de la moitié de sa durée l'a été après : au plus tard à l'heure de l'écriture, ou à la fin de son créneau.
function en3At(k, h, d) { const [a, b] = h.split(':').map(Number), x = new Date(k + 'T00:00:00'); x.setHours(a, b + (d || 0), 0, 0); return +x; }
function en3End(k, kind, l) {
  const B = dayPlan(k).find(b => b.c === (kind === 'gym' ? 'muscu' : 'athle')), a = (kind === 'gym' ? gymAct : trackAct)(k), a0 = /^\d\d:\d\d/.test(a?.start || '') ? en3At(k, a.start.slice(0, 5)) : 0, nt = l?.min || M(k, kind + 'Min'), m = (nt || 80) * 6e4;
  // La montre dit aussi sa durée réelle (quand mov ou z est là) ; avant, elle ne donnait que les minutes en mouvement.
  if (!l?.start) return a0 ? a0 + ((a.mov || a.z) && !nt ? (a.el || a.min) * 6e4 : Math.max(m, a.min * 6e4)) : en3At(k, B?.b || (kind === 'gym' ? '12:00' : '20:30'));
  const s = +new Date(l.start), u = l.updatedAt ? +new Date(l.updatedAt) - s : m;
  if (a0 && s - a0 > 18e5) return a0 + m;
  return !a0 && u < m / 2 ? (B ? Math.min(s, en3At(k, B.b)) : s) : s + m;
}
// Les activités de la montre déjà comptées avec une séance : la sienne, et celles lancées pendant elle (montre arrêtée puis relancée).
function actsOwn(k) {
  const own = [], A = G(k, 'acts') || []; if (!A.length) return own;
  for (const kind of ['gym', 'track']) {
    if (!repDid(k, kind)) continue; const a = (kind === 'gym' ? gymAct : trackAct)(k); if (a) own.push(a);
    for (const l of en3Log(k, kind)) { const e = en3End(k, kind, l), s = e - (l.min || 80) * 6e4; for (const x of A) if (!own.includes(x) && (kind === 'gym' ? GYM_RE : /running|track/).test(x.type) && /^\d\d:\d\d/.test(x.start || '')) { const t = en3At(k, x.start.slice(0, 5)); if (t >= s - 6e5 && t < e) own.push(x); } }
  }
  return own;
}
// Une séance que seule la montre a vue : un jour d'entraînement, autour de l'heure prévue. Un footing un autre jour reste un footing.
function en3Seen(k, kind) {
  const a = (kind === 'gym' ? gymAct : trackAct)(k); if (!(a?.min >= 10)) return false; if (kind === 'gym' || /track/.test(a.type)) return true;
  const b = dayPlan(k).find(x => x.c === 'athle'); return !!(b || planForK(k, kind)) && Math.abs(tmin(a.start || '0:00') - (b ? tmin(b.a) : 1095)) <= 120;
}
function en3Day(k) {
  const P = [], E = bodyWk(k), at = (h, d) => en3At(k, h, d), own = actsOwn(k);
  for (const kind of ['gym', 'track']) {
    const L = en3Log(k, kind);
    if (L.length) for (const l of L) { const r = en3Ses(l, kind, k); if (r) P.push({r, t: en3End(k, kind, l), n: l.name, l}); }
    else if (M(k, kind + 'Rpe') || kindDone(k, kind) || en3Seen(k, kind)) { const r = en3Guess(k, kind); if (r) P.push({r, t: en3End(k, kind), n: kind === 'gym' ? 'Musculation' : 'Sprint', pl: planForK(k, kind)}); }
  }
  for (const l of logsOn(k)) if (l.kind === 'extra' && l.items?.length && !l.planned) { const r = en3Ses(l, 'gym', k); if (r) P.push({r, t: l.start ? +new Date(l.start) + (l.min || 30) * 6e4 : at('18:00'), n: l.name, l}); }
  for (const a of G(k, 'acts') || []) { if (own.includes(a) && P.some(x => x.r.kind === (GYM_RE.test(a.type) ? 'gym' : 'track')) || !a.min) continue; const v = actNet(a, E.w, E.age, E.bmr / 1440); if (v > 0) P.push({a, r: en3Act(v, a.min, actHr(a, .62), k, EN3TEAM.test(a.type)), t: /^\d\d:\d\d/.test(a.start || '') ? at(a.start.slice(0, 5), a.el || a.min) : at('18:00'), n: ACT[a.type]?.[0] || a.name}); }
  // Les trajets à vélo, un par un, à leur heure et avec leur cœur ; sans le détail, le total du jour.
  const vel = a => /cycl|bik/.test(a.type || ''), T = (G(k, 'trips') || []).filter(a => vel(a) && a.min), bk = (G(k, 'acts') || []).filter(vel).reduce((s, a) => s + (a.min || 0), 0), tr = (G(k, 'bikeMin') || 0) - bk - T.reduce((s, a) => s + a.min, 0);
  for (const a of T) P.push({a, trip: true, r: en3Act(5 * E.w * a.min / 60, a.min, actHr(a, .62), k), t: /^\d\d:\d\d/.test(a.start || '') ? at(a.start.slice(0, 5), a.min) : at('13:00'), n: 'Trajets à vélo'});
  if (tr >= 5) P.push({trip: true, r: en3Act(5 * E.w * tr / 60, tr, .62, k), t: at('13:00'), n: 'Trajets à vélo'});
  const crs = dayPlan(k).find(b => b.c === 'cours');
  for (const a of manActs(k)) if (!['gym', 'track'].includes(a.t) && a.min) P.push({r: en3Act(manKcal(a) * E.w, a.min, manHr(a), k, a.t === 'team'), t: at(a.t === 'class' && crs ? crs.b : '18:00'), n: RACT_N[a.t] || a.t});
  if (!P.length) return null;
  const s = q => P.reduce((t, x) => t + (x.r[q] || 0), 0), f = (x, x0) => 21 * (1 - Math.exp(-x / x0));
  return {P, raw: [s('x'), s('lx'), s('mv')], v: [f(s('x'), 6), f(s('lx'), 1700), f(s('mv'), 38)], m: s('m'), n: s('n'), hv: s('hv'), ju: s('ju'), set: s('set'), lac: Math.max(...P.map(x => x.r.lac)), act: s('act'), kcal: s('kcal'), c: s('c'), f: s('f'), p: s('p')};
}
// Le sucre des muscles, réglé sur des biopsies (un petit morceau de muscle pris avant et après), à une dizaine de points près :
// · Courir, pédaler : a = ce que l'effort sans oxygène prend aux jambes, par J et par kilo. Vérifié sur 1, 2 et 4 × 30 s à fond (Cheetham 1986,
//   McCartney 1986), 10 × 1 min à 140 % (MacDougall 1977), 10 × 45 s et 5 sprints (Vigh-Larsen 2022), 4 min de ski (2025), un match.
// · Muscu : chaque répétition compte (r) selon sa charge et la part des muscles (Robergs 1991, Hokken 2021, Hamidvand 2025 : 20 études).
// · Remplir : les glucides mangés. Rien = 33 h (w0), ses repas ≈ 12 h, 1 g/kg par heure ≈ 3 h (w1), jamais plus de 9 points par heure (mx)
//   (MacDougall 1977, Costill 1981, Pascoe 1993, Roy 1998, Burke 2017). h = un repas passe dans le sang en 4 h.
// la : grammes de sucre rendus en lactate, par J : 0,74 g par kJ, dont 22 % redevient du glycogène.
var GLY = {a: 2.3e-4, la: 5.772e-4, r: .0065, w0: .03, w1: .32, mx: .09, h: 4}, GLYL = ['quads', 'glutes', 'hams', 'adduct', 'calves', 'soleus'], GLYT = {breakfast: '07:30', lunch: '12:30', snack: '16:30', dinner: '20:30'};
function glyLeg(ex) { const c = musCoef(ex) || {}; let a = 0, b = 0; for (const k of GLYL) { a += EN3M[k] * Math.min(1, c[k] || 0); b += EN3M[k]; } return a / b; }
// La séance à venir, dans la version choisie aujourd'hui (complète, allégée, flash). Rien si elle est faite, passée, ou si la journée est close.
function en3Due(k, kd) {
  if (repDid(k, kd) || kindSkip(k, kd) || k === TODAY && M(k, 'closed')) return null; const p = planForK(k, kd); if (!p || k !== TODAY) return p;
  try { const v = verOf(kd); return {...sessVer(p, v), id: p.id + '~' + v}; } catch (e) { return p; }
}
// Une séance prévue : ses lignes, à la durée habituelle de ses séances (l'échauffement et les repos y sont, le plan ne les écrit pas).
function en3Plan(p, kind, k) {
  if (!p?.items?.length) return null; const L = logs().filter(l => l.kind === kind && l.min && l.items?.length && l.date < k).slice(0, 8).map(l => +l.min).sort((a, b) => a - b), m = L.length >= 3 ? L[L.length >> 1] : kind === 'track' ? 85 : 80;
  return en3Ses({...p, id: 'p' + p.id, min: Math.max(estMin(p), kind === 'track' ? m : 0)}, kind, k);
}
function en3Mix(r) {
  const t = r.c * 4 + r.f * 9 + r.p * 4 || 1, m = {c: r.c * 4 / t, f: r.f * 9 / t, p: r.p * 4 / t}, l = Math.min(m.c, (r.cl || 0) * 4 / t), q = r.qa || 0, c = m.c - l;
  return {...m, by: {a: {c: c * q, f: m.f * q, p: m.p * q}, l: {c: l, f: 0, p: 0}, o: {c: c * (1 - q), f: m.f * (1 - q), p: m.p * (1 - q)}}};
}
// Pour Nutrition : ce que brûle SA séance de muscu ou de sprint (faite : son carnet ; à venir : la séance prévue).
function en3KindMix(k, kind) {
  const L = en3Log(k, kind), pl = L.length ? null : en3Due(k, kind), R = L.length ? L.map(l => en3Ses(l, kind, k)) : pl?.items?.length ? [en3Plan(pl, kind, k)] : repDid(k, kind) ? [en3Guess(k, kind)] : [], V = R.filter(Boolean); if (!V.length) return null;
  const s = q => V.reduce((t, r) => t + (r[q] || 0), 0), m = en3Mix({c: s('c'), f: s('f'), p: s('p'), cl: s('cl'), qa: V.reduce((t, r) => t + (r.qa || 0) * r.kcal, 0) / (s('kcal') || 1)}), hot = s('lx') / 1700 > s('x') / 6; return {...m, n: kind === 'gym' ? (hot ? 'Force, lactique' : 'Force, alactique') : hot ? 'Sprint, lactique' : 'Sprint, alactique'};
}
