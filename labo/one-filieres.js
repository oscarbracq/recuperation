/* ================= v241 · Les 3 filières, les 2 batteries, les carburants (décembre 2026) =================
   Demande d'Oscar, 25 décembre 2026 : l'effort sur 21 suit surtout le cœur, et le cœur ne voit presque pas un sprint. Il le garde,
   et il veut en plus les 3 filières, des batteries « qu'on remplit et qu'on vide », et ce que la séance a brûlé (pour sa nutrition).
   Le moteur : un corps à 3 réserves, calculé dixième de seconde par dixième de seconde, sur les vraies lignes de sa séance.
   · Alactique : la phosphocréatine, une petite réserve qui se vide en quelques secondes et se refait au repos.
   · Lactique : le sucre du muscle, brûlé sans oxygène. L'acidité le freine et ralentit la recharge.
   · Aérobie : l'oxygène, qui met environ 20 s à monter et reste haut pendant les repos.
   Le coût d'une course : di Prampero 2005 (accélérer, c'est courir en côte). 100, 200, 400 m : 766, 1 168, 1 928 J/kg ;
   mesuré : 766, 1 171, 1 925 (Briand 2025). Les réglages : 41 mesures de 12 études, 35 retrouvées à la précision des mesures
   (Briand 2025, Gastin 2026, Gaitanos 1993, Bogdanis 1996, Balsom 1992 deux fois, Saraslanidis 2009, Ulupinar 2021, 6 × 20 m + 3 × 30 m
   libres et freinés 2024, 20 × 50 m 2025, lactate après 60 et 100 m). Énergies en J par kilo de corps. */
var EN3 = {A: 428.6, Gm: 53.64, kc: 0.3077, nc: 4.31, ki: 60, ni: 5.87, tq: 20.13, tr: 8, tm: 76.4, kr: 3.317, toff: 300, g: 9.52, tla: 1030, ks: 0.01, kn: Math.pow(0.3077, 4.31)};
function en3New(vo2) { return {Q: vo2 / 60 * 20.9, c: 1, q: 0, m: 0, la: 0, sh: 1, oc: 1, al: 0, lc: 0, ae: 0, re: 0, cg: 0, mx: 0, act: 0, x: 0, lx: 0, gl: 0, g1: 0}; }
// Part de glucides brûlés avec l'oxygène selon l'allure (van Loon 2001) : 44 % au calme, 51 % à 57 % de VO2max, 76 % à 72 %.
function en3Cho(x) { return x <= .44 ? .42 : x <= .57 ? .42 + (x - .44) * .7 : x <= .72 ? .51 + (x - .57) * 1.667 : Math.min(.97, .76 + (x - .72) * 1.05); }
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
  const hs = 1 / Math.sqrt(B.sh); B.al += al * dt; B.x += al * dt * (w || 0) * hs; B.lc += lc * dt; B.lx += lc * dt * Math.min(2.5, (B.m + B.la) / 8); B.ae += ae * dt; B.re += re * dt; B.cg += (ae + re) * dt * en3Cho((ae + re) / B.Q); if (P >= 4) B.act += dt; if (B.g1) B.gl += dt * (lc * GLY.a + (P >= 4 ? ae * en3Cho(ae / B.Q) * GLY.b : 0));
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
/* ---------- Une séance ---------- */
// it : une ligne du carnet, ou une ligne de séance prévue (reps = nombre, dist, sets = nombre) ramenée à la même forme.
function en3Line(it) {
  if (it.min && !Array.isArray(it.sets) && !(+it.dist > 0)) return {ex: it.ex, min: +it.min};
  const o = {...it, pct: +(it.pct ?? it.p?.pct) || 0, start: it.start || it.p?.start || '', res: it.res || it.p?.res || '', kg: it.kg ?? it.p?.kg, run: +(it.run ?? it.p?.run) || 0, runp: +(it.runp ?? it.p?.runp) || 70};
  if (exOf(it.ex).t === 'track' || it.dist || it.seq) { if (!Array.isArray(it.reps)) { const L = Array.isArray(it.seq) && it.seq.length ? it.seq : [+it.dist || 0], n = it.seq?.length ? Math.max(1, +it.sets || 1) : (+it.reps || 1) * Math.max(1, +it.sets || 1); o.reps = Array.from({length: Math.min(60, n)}, () => L).flat().map(d => ({dist: +d || 0})); } o.sets = null; }
  else if (!Array.isArray(it.sets)) o.sets = Array.from({length: Math.min(20, +it.sets || 1)}, () => ({reps: +(Array.isArray(it.reps) ? it.reps[0] : it.reps) || 1, pct: +it.pct || 0, rir: it.rir, rpe: it.rpe, kg: it.kg}));
  return o;
}
function en3Vo2(k) { return clamp(+VAL.gvo2(k) || +VAL.vo2(k) || 52, 44, 60); }
var EN3C = {};
function en3Ses(l, kind, k) {
  if (!l || !l.items || !EN3) return null; kind = kind || (l.kind === 'track' ? 'track' : 'gym');
  const w = bodyWk(k || TODAY).w || 75, ck = (l.id || '') + '|' + (l.updatedAt || l.updated || '') + '|' + (l.min || '') + '|' + l.items.length + '|' + w.toFixed(1) + '|' + (S.tset?.rm ? 1 : 0);
  if (l.id && EN3C[ck]) return EN3C[ck];
  const L = l.items.map(en3Line), B = en3New(en3Vo2(k || TODAY)), T = (+l.min || (kind === 'track' ? 90 : 80)) * 60, R = {m: 0, n: 0, hv: 0, ju: 0, set: 0, nv: 0}, track = kind === 'track';
  const W = L.filter(i => i.min).reduce((s, i) => s + i.min * 60, 0), M0 = track ? sprModel() : null, calm = track ? 1.5 : 2.3; let used = 0; B.g1 = track ? 1 : 0;   // entre les séries, debout à charger la barre : 2,3 W/kg (mesures de 2003 à 2026)
  const warm = W || Math.min(track ? 1500 : 600, T * .28), minute = (ex, s) => {
    if (ex === 'warmup' || ex === 'tempo') en3Go(B, 7.3, s, 1);
    else if (ex === 'tw_plio') for (let t = 0; t < s; t += 150) { en3Go(B, 17, 8, .1, 1); R.ju += 10; en3Go(B, 2.5, 142, 1); }
    else if (ex === 'tw_renfo') for (let t = 0; t < s; t += 150) { en3Go(B, 9, 25, .25, .3); en3Go(B, 2.5, 125, 1); }
    else if (/^tw_course|^warm$/.test(ex) && track) for (let t = 0; t < s; t += 187) { en3Run(B, 50, .75 * M0.vmax, 1.4, 0, 0, .4); en3Go(B, 4.2, 180, 1); }   // 25 min de course technique ≈ 400 m à 75 %
    else en3Go(B, 3.6, s, 1);
  };
  if (!W) { minute('warm', warm); used += warm; }
  // Les repos : notés, sinon ceux de l'exercice, ajustés pour tomber sur la durée de la séance.
  const def = it => it.reps ? r => +it.rest || clamp((+r.dist || 30) * ((it.pct || 95) >= 88 ? 5 : 2.5), 60, 480) : () => +it.rest || (it.hv ? 165 : 80);
  let work = 0, rest = 0, fix = 0;
  for (const it of L) {
    if (it.min) continue; it.sh = track || it.reps ? 1 : en3Share(it.ex);
    if (it.sets && !it.reps?.length) { const rm = rmOf(it.ex)?.kg, X = EXP[it.ex] || {}, e = exOf(it.ex); it.X = X; it.sec = it.ct === 'iso' || it.u === 's' || (!it.u && e.u === 's');
      it.I = it.sets.map(s => { const n = it.sec ? 3 : +s.reps || 1, r = s.rpe !== undefined && s.rpe !== '' && s.rpe != null ? +s.rpe : s.rir !== undefined && s.rir !== '' && s.rir != null ? 10 - +s.rir : null; return s.pct ? Math.min(1.05, s.pct / 100) : +s.kg > 0 && rm && e.u === 'kg' ? Math.min(1.05, +s.kg / rm) : r != null && !it.sec ? pctFor(n, r) : X.I0 ?? .5; });
      it.hv = !X.plio && !it.sec && it.sh > .3 && Math.max(...it.I) >= .78 || X.plio; it.reps = null; const D = def(it)(); for (const s of it.sets) { work += it.sec ? +s.reps || 0 : (+s.reps || 1) * 2.4; rest += s.side ? D / 2 : D; } }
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
          const p = clamp((it.pct || 0) / 100 || (r.rpe ? SPR.rpe[Math.round(+r.rpe)] : 0) || (RUN_FS[e.cat] || [1, .85])[1], .4, 1.05), t0 = (fly ? d / M0Of().vmax : M0Of().t(d)) / Math.min(1, p), tt = +r.t > 0 && +r.t > t0 * p * .85 && +r.t < t0 * 3 ? +r.t : t0, k0 = sled ? EN3SLED(load) : band ? .78 : hill ? clamp(.95 - d * .002, .75, .9) : 1;
          const tau = fly ? 1.5 : 1.2, vf = fly ? (d / tt) / .96 : d / Math.max(.6, tt - tau * (1 - Math.exp(-tt / tau))) * (+r.t > 0 ? 1 : k0), wi = clamp((p - .5) / .4, .1, 1);
          t = en3Run(B, d + (fly ? it.run || 20 : 0), vf, tau, hill ? .07 : 0, sled ? load * 9.81 * .38 : band ? 1.2 : 0, wi);
          R.m += d; R.n++; R.nv += (fly ? 2 * d : Math.min(d, 60) + Math.max(0, d - 60) * .5) * (sled || band ? .9 : hill ? .6 : clamp((p - .7) / .2, 0, 1)) / 450;
        }
        const rs = def(it)(r) * (+it.rest ? 1 : z); en3Go(B, 1.5, rs, .5); used += t + rs;
      }
      B.g1 = track ? 1 : 0;
    } else if (it.sets) {
      if (last !== it.ex) en3Mus(B, it.sh); last = it.ex; const D = def(it)() * (+it.rest ? 1 : z), un = UNI.includes(it.ex) && !it.sets.some(s => s.side), X = it.X, leg = glyLeg(it.ex);
      if (e.u === 'm' || /^sled(push|pull)/.test(it.ex)) { for (const s of it.sets) { const kg = +s.kg || 0; if (B.sh !== 1) en3Mus(B, 1); B.g1 = 1; const t = en3Run(B, +s.reps || 10, clamp(5 - 3 * kg / w, 1.5, 5), .8, 0, kg / w * 9.81 * .35, 1); B.g1 = track ? 1 : 0; R.n++; R.nv += (+s.reps || 10) * .6 / 450; en3Go(B, calm, D, .5); used += t + D; } continue; }
      it.sets.forEach((s, i) => {
        const n = +s.reps || 1, h = s.side ? .5 : 1, I = it.I[i]; if (s.side) { B.sh = Math.max(.04, it.sh * .5); }
        let t;
        if (X.plio) { const c = it.sec ? n * (X.aps || 2.5) : n * (X.apr || 1), small = !!X.aps; en3Go(B, small ? 14 : 20, c * (small ? .45 : 1), .1, 1); t = c * (small ? .45 : 1); if (!small) { en3Go(B, calm, c * 2.5, .5); t += c * 2.5; } R.ju += c * h; R.nv += c * h * (small ? .4 : 1) / 90; B.gl += c * h * (small ? .0002 : .0008); }
        else if (it.sec) { B.oc = B.sh * .6; en3Go(B, 20 * I * it.sh * h, n, .25, clamp((I - .5) / .4, .1, 1)); B.gl += GLY.r * I * n / 3 * h * leg; t = n; }
        else { t = n * 2.4 * (un ? 2 : 1); B.oc = B.sh; en3Go(B, 94 * I * it.sh * h * n / t, t, .2, clamp((I - .45) / .4, .1, 1)); R.set += h; B.gl += GLY.r * I * n * h * leg; if (I >= .78 && it.sh > .25) R.hv += n * h; R.nv += n * h * clamp((I - .6) / .2, 0, 1.3) * Math.min(1, it.sh / .7) / 50; }
        const q = it.rests?.[i], rs = s.side ? D / 2 : q >= 0 && q !== null && q !== '' ? Math.min(600, +q) : D; B.oc = 1; en3Go(B, calm, rs, .5); used += t + rs;
      });
    }
  }
  if (T - used > 30) en3Go(B, track ? 1 : 1.5, Math.min(T - used, 5400), 2);
  return EN3C[ck] = en3Out(B, R, w, kind);
}
var EN3M0 = null;
function M0Of() { const s = S.profile?.sprinter, q = (s?.pb60 || '') + '|' + (s?.pb100 || ''); if (!EN3M0 || EN3M0.q !== q) EN3M0 = Object.assign(sprModel(), {q}); return EN3M0; }
// Ce que le corps a donné → les charges, les carburants. Le sucre brûlé sans oxygène : 0,74 g par kJ (3 ATP par unité de glycogène),
// dont 22 % est refait ; le reste finit brûlé avec l'oxygène. Après la séance, le corps dépense encore 8 % de plus.
function en3Out(B, R, w, kind) {
  const E = B.al + B.lc + B.ae, gly = .00074 * B.lc, c = Math.max(B.cg / 17000, gly * .78) * w, kcal = E * 1.08 * w / 4184, p = kcal * .05 / 4, f = Math.max(kcal * .06, kcal - c * 4 - p * 4) / 9;
  return {kind, al: B.al, lc: B.lc, ae: B.ae + B.re, x: B.x / EN3.A, lx: B.lx, mv: (B.ae + B.re) / B.Q / 60, lac: 1.2 + B.mx, act: B.act / 60, kcal, c, f, p, gl: B.gl, ...R};
}
// Une activité d'endurance (montre, vélo, cours) : tout ou presque avec l'oxygène ; un peu de lactique au-dessus de 88 % du cœur.
function en3Act(kcal, min, x, k) {
  const w = bodyWk(k).w || 75, J = kcal * 4184 / w, m = repMixHr(x, min), hot = clamp((x - .86) / .1, 0, 1) * .06;
  return {kind: 'act', al: 0, lc: J * hot, ae: J, x: 0, lx: J * hot * .8, mv: J / (en3Vo2(k) / 60 * 20.9) / 60, lac: 1.2 + hot * 60, act: min, kcal, c: kcal * m.c / 4, f: kcal * m.f / 9, p: kcal * m.p / 4, gl: J * (hot * GLY.a + m.c * GLY.b), m: 0, n: 0, hv: 0, ju: 0, set: 0, nv: 0};
}
/* ---------- Une journée ---------- */
function en3Log(k, kind) { return logsOn(k).filter(l => l.items?.length && (kind === 'gym' ? l.kind === 'gym' : l.kind === 'track')); }
// Une séance faite sans carnet : celle qui était prévue ce jour-là, sinon la moyenne de ses séances du même type, à la durée notée.
function en3Guess(k, kind) {
  const min = M(k, kind === 'gym' ? 'gymMin' : 'trackMin') || (kind === 'gym' ? 85 : 90), pl = planForK(k, kind); if (pl?.items?.length) return en3Ses({...pl, id: 'p' + pl.id, min}, kind, k);
  const L = []; for (const l of logs()) if (l.kind === kind && l.items?.length && l.date < k && l.date >= addDays(k, -90)) L.push(l); if (!L.length) return null;
  const V = L.sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 6).map(l => [en3Ses(l, kind, l.date), l.min || min]).filter(x => x[0]), o = {kind}; if (!V.length) return null;
  for (const q in V[0][0]) if (typeof V[0][0][q] === 'number') o[q] = mean(V.map(([r, m]) => q === 'lac' ? r[q] : r[q] * min / m)); return o;
}
function en3Day(k) {
  const P = [], E = bodyWk(k), gA = gymAct(k), tA = trackAct(k), at = (h, d) => { const [a, b] = h.split(':').map(Number), x = new Date(k + 'T00:00:00'); x.setHours(a, b + (d || 0), 0, 0); return +x; };
  for (const kind of ['gym', 'track']) {
    const L = en3Log(k, kind), end = l => l?.start ? +new Date(l.start) + (l.min || 80) * 6e4 : at(dayPlan(k).find(b => b.c === (kind === 'gym' ? 'muscu' : 'athle'))?.b || (kind === 'gym' ? '12:00' : '20:30'));
    if (L.length) for (const l of L) { const r = en3Ses(l, kind, k); if (r) P.push({r, t: end(l), n: l.name}); }
    else if (M(k, kind + 'Rpe') || kindDone(k, kind)) { const r = en3Guess(k, kind); if (r) P.push({r, t: end(null), n: kind === 'gym' ? 'Musculation' : 'Sprint'}); }
  }
  for (const l of logsOn(k)) if (l.kind === 'extra' && l.items?.length && !l.planned) { const r = en3Ses(l, 'gym', k); if (r) P.push({r, t: l.start ? +new Date(l.start) : at('18:00'), n: l.name}); }
  for (const a of G(k, 'acts') || []) { if (a === gA && P.some(x => x.r.kind === 'gym') || a === tA && P.some(x => x.r.kind === 'track') || !a.min) continue; const v = actNet(a, E.w, E.age, E.bmr / 1440); if (v > 0) P.push({r: en3Act(v, a.min, (a.avgHr || S.hrMax * .62) / S.hrMax, k), t: /^\d\d:\d\d/.test(a.start || '') ? at(a.start.slice(0, 5), a.min) : at('18:00'), n: ACT[a.type]?.[0] || a.name}); }
  const bk = (G(k, 'acts') || []).filter(a => /cycling|biking/.test(a.type)).reduce((s, a) => s + (a.min || 0), 0), tr = (G(k, 'bikeMin') || 0) - bk; if (tr >= 5) P.push({r: en3Act(5 * E.w * tr / 60, tr, .62, k), t: 0, n: 'Trajets à vélo'});
  for (const a of M(k, 'acts') || []) if (!['gym', 'track'].includes(a.t) && a.min) P.push({r: en3Act((1 + .6 * (a.rpe || 5)) * E.w / 60 * a.min, a.min, .5 + .045 * (a.rpe || 5), k), t: at('18:00'), n: RACT_N[a.t] || a.t});
  if (!P.length) return null;
  const s = q => P.reduce((t, x) => t + (x.r[q] || 0), 0), f = (x, x0) => 21 * (1 - Math.exp(-x / x0));
  return {P, raw: [s('x'), s('lx'), s('mv')], v: [f(s('x'), 6), f(s('lx'), 1700), f(s('mv'), 38)], m: s('m'), n: s('n'), hv: s('hv'), ju: s('ju'), set: s('set'), lac: Math.max(...P.map(x => x.r.lac)), act: s('act'), kcal: s('kcal'), c: s('c'), f: s('f'), p: s('p'), nv: s('nv')};
}
/* ---------- Batterie 1 : nerfs et muscles ---------- */
// Thomas 2018 : 10 athlètes, 15 × 30 m, 10 × 5 squats à 80 % ou 10 × 5 sauts. Force et sprint reviennent en 48 h (sauts) à 72 h (squats, sprints) ;
// la commande du cerveau baisse 24 à 48 h, le reste de la fatigue est dans le muscle : d'où le nom. Une de ces séances = 1 : elle prend la moitié
// de la batterie, et il en reste un cinquième à 48 h (constante 30 h). Prêt = 85 %. L : ce qui la vide encore.
function en3Nerve(at) {
  const t = +at, k = key(new Date(t)), L = []; let F = 0;
  for (let i = 0; i < 6; i++) { const d = addDays(k, -i); for (const x of en3Day(d)?.P || []) if (x.r.nv > 0 && x.t && x.t <= t) { const f = x.r.nv * Math.exp(-(t - x.t) / 108e6); F += f; L.push({n: x.n, k: d, f}); } }
  return {F, L, pc: Math.round(100 * Math.exp(-.7 * F)), ready: F > .232 ? new Date(t + 108e6 * Math.log(F / .232)) : null};
}
/* ---------- Batterie 2 : le glycogène, le sucre rangé dans les muscles des jambes ----------
   Réglée sur des biopsies (un petit morceau de muscle pris avant et après), à une dizaine de points près :
   · Courir, pédaler : ce que le moteur a brûlé de sucre, sans oxygène (a) et avec (b). La part alactique n'en prend pas. Vérifié sur 1, 2 et 4 × 30 s
     à fond (Cheetham 1986, McCartney 1986), 10 × 1 min à 140 % (MacDougall 1977), 10 × 45 s et 5 sprints (Vigh-Larsen 2022), 4 min de ski (2025), un match.
   · Muscu : chaque répétition compte selon sa charge et la part des jambes (Robergs 1991, Hokken 2021, Hamidvand 2025 : 20 études).
   · Remplir : les glucides mangés. Rien = 33 h, ses repas ≈ 12 h, 1 g/kg par heure ≈ 3 h, jamais plus de 9 points par heure
     (MacDougall 1977, Costill 1981, Pascoe 1993, Roy 1998, Burke 2017).
   100 % = ses jambes au repos, avec ses repas habituels (≈ 460 mmol/kg, Areta 2018). Sous 55 % (≈ 250), l'effort intense répété baisse
   (Mohr 2022) ; à 38 %, les sprints répétés perdent 8 % (Vigh-Larsen 2022). */
var GLY = {a: 2.3e-4, b: 1.6e-5, r: .0065, w0: .03, w1: .32, mx: .09, h: 4}, GLYL = ['quads', 'glutes', 'hams', 'adduct', 'calves', 'soleus'], GLYT = {breakfast: '07:30', lunch: '12:30', snack: '16:30', dinner: '20:30'};
function glyLeg(ex) { const c = musCoef(ex) || {}; let a = 0, b = 0; for (const k of GLYL) { a += EN3M[k] * Math.min(1, c[k] || 0); b += EN3M[k]; } return a / b; }
function glyPc(u) { return Math.round((1 - u) * 20) * 5; }
// Demi-heure par demi-heure : de « back » jours avant tn à « more » heures après. U = la part vidée ; ev = ce qui vide ; plan = avec les séances prévues.
function glySim(tn, back, more, plan) {
  const H = 36e5, t0 = tn - back * 24 * H, t1 = tn + more * H, now = Date.now(), ev = [], ca = [], at = (k, a) => +new Date(k + 'T00:00:00') + tmin(a) * 6e4;
  for (let k = key(new Date(t0 - 12 * H)), z = key(new Date(t1)); k <= z; k = addDays(k, 1)) {
    const w = bodyWk(k > TODAY ? TODAY : k).w || 75, c = {}; let s = 0; for (const i of (k > TODAY ? menuFor(k) : fday(k).items) || []) { c[i.meal] = (c[i.meal] || 0) + (+i.c || 0); s += +i.c || 0; }
    if (s < 80) for (const m in GLYT) c[m] = w;   // rien de noté : 4 g par kilo dans la journée
    for (const m in c) { const g = c[m] / w, a = at(k, mealBlk(m, k)?.a || GLYT[m] || '12:30'); ca.push({a, z: a + GLY.h * H, r: g / GLY.h, g: c[m]}); }
    if (k <= TODAY) for (const x of en3Day(k)?.P || []) if (x.r.gl > .004 && x.t && x.t <= now) ev.push({t: x.t, d: x.r.gl, n: x.n, k});
    if (plan && k >= TODAY && !crsOn(k)) for (const kd of ['gym', 'track']) {
      const p = !repDid(k, kd) && !kindSkip(k, kd) && !(M(k, 'closed') && k === TODAY) ? planForK(k, kd) : null; if (!p || logs().some(l => l.plan === p.id && l.date < k && l.date >= addDays(k, -6))) continue;
      const b = dayPlan(k).find(x => x.c === (kd === 'gym' ? 'muscu' : 'athle')), r = en3Plan(p, kd, k), t = at(k, b?.b || (kd === 'gym' ? '12:00' : '20:30')); if (r && t > now) ev.push({t, d: r.gl, n: p.name, k, kd, a: at(k, b?.a || (kd === 'gym' ? '10:00' : '18:00'))});
    }
  }
  ev.sort((a, b) => a.t - b.t); let U = .05, i = 0; const V = [], n0 = Math.round(back * 48);
  for (let j = 0, t = t0; t <= t1 + 1; j++, t = t0 + j * H / 2) {
    if (j) { let r = 0; for (const x of ca) if (t > x.a && t <= x.z) r += x.r; const u = Math.max(U * Math.exp(-.5 * (GLY.w0 + GLY.w1 * r)), U - GLY.mx / 2); for (let q = 0; q < i; q++) if (j <= n0) ev[q].u *= u / U; U = u; }
    for (; i < ev.length && ev[i].t <= t; i++) { if (ev[i].t <= t0) { ev[i].u = 0; continue; } ev[i].u = (1 - U) * (1 - Math.exp(-ev[i].d)); U += ev[i].u; }
    V.push([t, U]);
  }
  return {V, ev, n0, u: V[n0][1], eat: ca.reduce((s, x) => s + (x.a <= tn && x.a > tn - 24 * H ? x.g : 0), 0), at: t => V[Math.max(0, Math.min(V.length - 1, Math.floor((t - t0) / H * 2)))][1]};
}
// Maintenant (avec la suite prévue), ou le soir d'un jour passé.
function glyDay(k) {
  const now = k === TODAY, X = glySim(now ? Date.now() : +new Date(k + 'T23:59:00'), 8, now ? 72 : 0, now), o = {...X, pc: glyPc(X.u), full: null, next: null};
  if (now) { const f = X.V.slice(X.n0).find(v => v[1] <= .075), nx = X.ev.find(e => e.kd && e.a > Date.now()); if (f) o.full = new Date(f[0]); if (nx) o.next = {k: nx.k, kd: nx.kd, a: nx.a, pc: glyPc(X.at(nx.a))}; }
  return o;
}
/* ================= Ce qu'il voit : 3 anneaux, 2 batteries, une barre de carburant ================= */
var EN3N = [['Alactique', 'La phosphocréatine : moins de 10 secondes à fond.'], ['Lactique', 'Le sucre du muscle, brûlé sans oxygène.'], ['Aérobie', 'Le sucre et le gras, brûlés avec l\'oxygène : l\'échauffement, le vélo, et la recharge entre tes sprints.']];
// Un jour ou une période : la moyenne par jour pour les anneaux, le total pour les chiffres bruts.
function en3Per(P) {
  let L = []; for (let k = P.from; k <= P.to && k <= TODAY; k = addDays(k, 1)) L.push([k, en3Day(k)]);
  if (L.length > 31) { const i = L.findIndex(x => x[1]?.P.some(q => q.r.kind !== 'act')); L = i < 0 ? [] : L.slice(i); }   // une année : à partir de sa première séance notée
  const D = L.map(x => x[1]).filter(Boolean), s = q => D.reduce((t, d) => t + d[q], 0), n = L.length || 1;
  return {L, D, v: [0, 1, 2].map(i => D.reduce((t, d) => t + d.v[i], 0) / n), m: s('m'), hv: s('hv'), ju: s('ju'), act: s('act'), al: D.reduce((t, d) => t + d.P.reduce((a, x) => a + x.r.al, 0), 0), lac: Math.max(0, ...D.map(d => d.lac)), P: D.flatMap(d => d.P)};
}
function en3Rows(i, X, day) {
  const r = (n, v) => `<div class="row"><span class="l">${n}</span><b class="num">${v}</b></div>`, top = (q, n) => { const o = {}; for (const x of X.P) if (x.r[q] > .5) o[x.n] = (o[x.n] || 0) + x.r[q]; return Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n); };
  if (i === 0) return [X.m ? r('Sprint', fx(X.m) + ' m') : '', X.hv >= 1 ? r('Répétitions lourdes', fx(X.hv)) : '', X.ju >= 1 ? r('Sauts', fx(X.ju)) : '', X.al > 200 ? r('Réserve vidée', '≈ ' + fx(Math.max(1, X.al / EN3.A)) + ' fois') : ''].join('');
  if (i === 1) return (X.lac >= 2.5 ? r('Lactate le plus haut', '≈ ' + fx(X.lac) + ' mmol/l') : '') + (day ? '' : r('Jours lactiques', fx(X.D.filter(d => d.v[1] >= 10).length)));
  return top('act', 4).filter(([, m]) => m >= 5).map(([n, m]) => r(esc(n), durTxt(Math.round(m)))).join('');
}
function en3Rings(X, day, tap) {
  const sub = [X.m ? fx(X.m) + ' m' : X.hv >= 1 ? fx(X.hv) + ' rép. lourdes' : X.ju >= 1 ? fx(X.ju) + ' sauts' : '', X.lac >= 2.5 ? 'lactate ≈ ' + fx(X.lac) : '', X.act >= 5 ? durTxt(Math.round(X.act)) : ''];
  return `<div class="rings">${EN3N.map(([n], i) => `<${tap ? `button type="button" data-f3="${i}" aria-expanded="false"` : 'div'} class="ringbtn" aria-label="${n} : ${fx(X.v[i], 1)} sur 21">${ring(X.v[i], 21, `var(--f${i + 1})`, 'sm')}<b class="num">${fx(X.v[i], X.v[i] < 1 ? 0 : 1)}</b><span>${n}<small>${sub[i]}</small></span></${tap ? 'button' : 'div'}>`).join('')}</div>`;
}
// Une barre de carburant : glucides, lipides, protéines, en grammes et aux couleurs de Nutrition.
function en3Fuel(o) {
  const L = [['Glucides', o.c, 4, RPC.c[1]], ['Lipides', o.f, 9, RPC.f[1]], ['Protéines', o.p, 4, RPC.p[1]]], t = L.reduce((a, x) => a + x[1] * x[2], 0) || 1;
  return `<div class="f3b" aria-hidden="true">${L.map(([, g, q, col]) => `<i style="flex:${(g * q / t).toFixed(3)};background:${col}"></i>`).join('')}</div><div class="f3l">${L.map(([n, g, , col]) => `<span><i style="background:${col}"></i>${n}<b class="num">${fx(g)} g</b></span>`).join('')}</div>`;
}
function en3When(d) {
  const k = key(d), h = d.getHours() + (d.getMinutes() >= 30 ? 1 : 0), n = daysBetween(TODAY, k), wd = d.toLocaleDateString('fr-FR', {weekday: 'long'}), j = n === 0 ? 'aujourd\'hui' : n === 1 ? 'demain' : n > 1 && n < 7 ? wd : 'le ' + fmtShort(k).replace(/^\S+ /, '');
  return h < 7 ? j + ' au réveil' : h >= 23 ? j + ' soir' : `${j} vers ${h} h`;
}
var en3Zone = v => v >= 85 ? 'var(--good)' : v >= 60 ? 'var(--warn)' : 'var(--bad)';
// Le jour de sa prochaine séance de sprint ou de musculation (celle d'aujourd'hui compte si elle n'est pas faite).
function en3Next() { for (let i = 0; i < 8; i++) { const d = addDays(TODAY, i); for (const c of ['track', 'gym']) if (planForK(d, c) && !repDid(d, c) && !(i === 0 && new Date().getHours() >= 21)) return d; } return null; }
// Une batterie de téléphone : verte, orange ou rouge selon ce qu'elle permet.
function batI(pc, col, s) { return `<i class="bat${s ? ' s' : ''}" style="--v:${pc}%;--bc:${col}" aria-hidden="true"><u></u></i>`; }
var glyZone = v => v >= 70 ? 'var(--good)' : v >= 55 ? 'var(--warn)' : 'var(--bad)';
function batAt(k) { return k === TODAY ? 'aujourd\'hui' : k === addDays(TODAY, -1) ? 'hier' : new Date(k + 'T12:00').toLocaleDateString('fr-FR', {weekday: 'long'}); }
function en3BatCard(P, gran) {
  if (gran === 'week') {
    const D = []; for (let k = P.from; k <= P.to; k = addDays(k, 1)) D.push(k); const z = D.filter(k => k <= TODAY).pop(); if (!z) return '';
    const now = Date.now(), tz = Math.min(now, +new Date(z + 'T23:59:00')), X = glySim(tz, 15, 0, false), col = (v, c) => D.map((k, i) => `<div><b class="num">${v[i] ?? ''}</b><span><i style="height:${v[i] ?? 0}%;background:${v[i] == null ? 'none' : c(v[i])}"></i></span><small>${DOW[(new Date(k + 'T12:00').getDay() + 6) % 7]}</small></div>`).join('');
    return `<div class="card f3c"><span class="eyebrow">Nerfs et muscles, au réveil</span><div class="f3g n">${col(D.map(k => k > TODAY ? null : en3Nerve(new Date(k + 'T07:00:00')).pc), en3Zone)}</div></div>
      <div class="card f3c"><span class="eyebrow">Glycogène, le soir</span><div class="f3g n">${col(D.map(k => k > TODAY ? null : glyPc(X.at(Math.min(tz, +new Date(k + 'T23:00:00'))))), glyZone)}</div></div>`;
  }
  if (gran !== 'day') return '';
  const k = P.from, now = k === TODAY, N = en3Nerve(now ? new Date() : new Date(k + 'T23:59:00')), Y = glyDay(k), nx = now && N.pc < 97 ? en3Next() : null, v2 = nx && nx > TODAY ? en3Nerve(new Date(nx + 'T07:00:00')).pc : null, wd = d => cap(new Date(d + 'T12:00').toLocaleDateString('fr-FR', {weekday: 'long'}));
  const g2 = Y.next && (Y.next.k === TODAY ? `${Y.next.kd === 'gym' ? 'Muscu' : 'Piste'} de ${tfr(tstr((Y.next.a - +new Date(TODAY + 'T00:00:00')) / 6e4))}` : wd(Y.next.k)), row = (n, v) => `<div class="row"><span class="l">${n}</span><b class="num">${v}</b></div>`;
  const one = (id, n, pc, ap, z, a, b) => `<button type="button" class="batb" data-bat="${id}" aria-expanded="false" aria-label="${n} : ${pc} %"><span>${n}</span><b class="num">${ap ? '≈ ' : ''}${pc}<small> %</small></b>${batI(pc, z)}<em>${a}</em>${b ? `<small>${b}</small>` : ''}</button>`;
  const nL = N.L.map(x => [x, (100 - N.pc) * x.f / (N.F || 1)]).filter(x => x[1] >= 1).slice(0, 4), gL = Y.ev.filter(x => !x.kd && x.u * 100 >= 1.5).reverse().slice(0, 4), gone = (n, d, v) => row(`${esc(n)} · ${batAt(d)}`, '− ' + Math.round(v) + ' %');
  return `<div class="card f3c"><span class="eyebrow">Tes batteries${now ? '' : ', le soir'}</span><div class="bats">${one('n', 'Nerfs et muscles', N.pc, false, en3Zone(N.pc), !N.ready ? 'Prêt à fond' : 'Prêt ' + esc(en3When(N.ready)), v2 ? `${esc(wd(nx))} : ${v2} %` : '')}${one('g', 'Glycogène', Y.pc, true, glyZone(Y.pc), Y.pc >= 95 ? 'Plein' : Y.full ? 'Plein ' + esc(en3When(Y.full)) : now ? 'Se remplit en mangeant' : '', g2 && Y.pc < 95 ? `${esc(g2)} : ${Y.next.pc >= 95 ? 'plein' : '≈ ' + Y.next.pc + ' %'}` : '')}</div>
    <div class="nrd f3d" data-batd="n" aria-hidden="true"><div><p>Vidée par les sprints à fond, les barres lourdes et les sauts. Remplie par le temps : 48 à 72 h.</p>${nL.map(([x, v]) => gone(x.n, x.k, v)).join('')}${row('Prêt pour un sprint à fond', '85 %')}${row('Juste après 15 × 30 m à fond', '50 %')}</div></div>
    <div class="nrd f3d" data-batd="g" aria-hidden="true"><div><p>Le sucre rangé dans tes jambes. Vidé par tes séances, rempli par tes glucides : ≈ 24 h avec tes repas.</p>${gL.map(x => gone(x.n, x.k, x.u * 100)).join('')}${row('Glucides mangés en 24 h', fx(Y.eat) + ' g')}${row('Les sprints répétés baissent', 'sous 55 %')}</div></div></div>`;
}
// La réponse à « c'est quoi la différence ? » : ce que chaque réserve donne, et le temps qu'elle met à revenir.
function en3Why() {
  const r = (n, s, a, b) => `<tr><td>${n}<small>${s}</small></td><td>${a}</td><td>${b}</td></tr>`;
  return `<details class="card xfilm f3w"><summary>Pourquoi 2 batteries et pas 3</summary><table><tr><th></th><th>À fond</th><th>Revient en</th></tr>${r('Alactique', 'phosphocréatine', '10 s', '6 min')}${r('Lactique', 'sucre, sans oxygène', '1 à 2 min', '1 h pour l\'acidité, 24 h pour le sucre')}${r('Aérobie', 'sucre et gras, avec oxygène', 'des heures', 'tout de suite')}${r('Nerfs et muscles', 'commande et fibres', 'une séance', '2 à 3 jours')}</table>
    <p>L'alactique est pleine avant chaque séance, l'aérobie ne se vide jamais en sprint. Ce qui te freine d'un jour à l'autre, ce sont les deux autres.</p><p>Les 3 filières travaillent ensemble dès la première seconde. Sur 60 m : environ la moitié alactique, le reste presque tout lactique.</p></details>`;
}
function en3FuelCard(P, gran) {
  if (!['day', 'week', 'month'].includes(gran)) return ''; const o = {kcal: 0, p: 0, c: 0, f: 0}; for (let k = P.from; k <= P.to && k <= TODAY; k = addDays(k, 1)) { const q = repDay(k).out; for (const x in o) o[x] += q[x]; }
  if (o.kcal < 20) return ''; const day = gran === 'day';
  return `<${day ? `button type="button" data-rpout="${P.from}"` : 'div'} class="card f3c"><div class="chead"><span class="eyebrow">Carburant brûlé</span><b class="num">${fx(o.kcal)} kcal</b></div>${en3Fuel(o)}${day ? '<p class="f3t"><span>Ajouté à ton objectif de Nutrition</span></p>' : ''}</${day ? 'button' : 'div'}>`;
}
// Les colonnes d'une période : par jour (semaine), par semaine (mois), par mois (année).
function en3Cols(P, gran, X) {
  const by = new Map(X.L), avg = L => [0, 1, 2].map(i => L.reduce((t, k) => t + (by.get(k)?.v[i] || 0), 0) / (L.length || 1)), days = X.L.map(x => x[0]), C = [];
  if (gran === 'week') for (let k = P.from; k <= P.to; k = addDays(k, 1)) C.push([DOW[(new Date(k + 'T12:00').getDay() + 6) % 7], avg([k])]);
  else if (gran === 'month') for (let i = 3; i >= 0; i--) { const e = addDays(P.to, -7 * i); C.push([short(addDays(e, -6)) + '<br>au ' + short(e), avg(days.filter(k => k > addDays(e, -7) && k <= e))]); }
  else { const M = new Map(); for (const k of days) { const m = k.slice(0, 7); if (!M.has(m)) M.set(m, []); M.get(m).push(k); } for (const [m, L] of [...M].slice(-12)) C.push([cap(new Date(m + '-15T12:00').toLocaleDateString('fr-FR', {month: 'short'}).replace('.', '')), avg(L)]); }
  const mx = gran === 'week' ? 21 : Math.max(6, ...C.flatMap(c => c[1])) * 1.08;
  return C.length > 1 ? `<div class="f3g">${C.map(([l, v]) => `<div><span>${v.map((x, i) => `<i style="height:${(x / mx * 100).toFixed(1)}%;background:var(--f${i + 1})"></i>`).join('')}</span><small>${l}</small></div>`).join('')}</div>` : '';
}
function en3Cards(P, gran) {
  try {
    const day = gran === 'day', X = en3Per(P); if (!day && !X.D.length) return '';
    return `<div class="card f3c"><span class="eyebrow">Tes 3 filières · ${day ? '' : 'par jour, '}sur 21</span>${en3Rings(X, day, true)}${EN3N.map(([, t], i) => `<div class="nrd f3d" data-f3d="${i}" aria-hidden="true"><div><p>${t}</p>${en3Rows(i, X, day)}</div></div>`).join('')}${day ? '' : en3Cols(P, gran, X)}</div>${en3BatCard(P, gran)}${day ? en3Why() : ''}${en3FuelCard(P, gran)}`;
  } catch (e) { console.error(e); return ''; }
}
// Dans Training, sous l'effort du jour : les 3 filières, déjà faites (plein) et encore prévues (clair) ; aujourd'hui, les 2 batteries en petit.
function en3Strip(k) {
  try {
    const D = en3Day(k), a = D?.raw || [0, 0, 0], b = [0, 0, 0], X = [6, 1700, 38], f = (v, i) => 21 * (1 - Math.exp(-v / X[i]));
    if (k >= TODAY && !crsOn(k)) for (const kd of ['gym', 'track']) { const p = !repDid(k, kd) && !kindSkip(k, kd) && !(M(k, 'closed') && k === TODAY) ? planForK(k, kd) : null, r = en3Plan(p, kd, k); if (r) { b[0] += r.x; b[1] += r.lx; b[2] += r.mv; } }
    const Y = k === TODAY ? glyDay(k).pc : 0, N = k === TODAY ? en3Nerve(Date.now()).pc : 0, bat = k === TODAY ? `<button type="button" class="f3z" data-f3day="${k}" aria-label="Tes batteries">${[['Nerfs et muscles', N, en3Zone(N), ''], ['Glycogène', Y, glyZone(Y), '≈ ']].map(([n, v, z, a]) => `<span>${batI(v, z, true)}<b class="num">${a}${v} %</b><small>${n}</small></span>`).join('')}</button>` : '';
    if (!D && b.every(x => x < .01)) return bat;
    const el = k > TODAY ? 'div' : 'button'; return `<${el} class="f3m"${k > TODAY ? '' : ` type="button" data-f3day="${k}"`} aria-label="Les 3 filières du jour">${EN3N.map(([n], i) => { const v = f(a[i], i), t = f(a[i] + b[i], i); return `<span style="--mc:var(--f${i + 1})"><small>${n}</small><b class="num">${fx(t)}</b><i><u class="p" style="width:${(t / 21 * 100).toFixed(1)}%"></u><u style="width:${(v / 21 * 100).toFixed(1)}%"></u></i></span>`; }).join('')}</${el}>${bat}`;
  } catch (e) { console.error(e); return ''; }
}
// Dans une séance faite : ce qu'elle a travaillé et ce qu'elle a brûlé.
function en3LogCard(l) {
  try {
    const r = en3Ses(l, l.kind === 'track' ? 'track' : 'gym', l.date); if (!r) return ''; const f = (x, x0) => 21 * (1 - Math.exp(-x / x0)), X = {...r, v: [f(r.x, 6), f(r.lx, 1700), f(r.mv, 38)]};
    const one = logsOn(l.date).filter(x => x.kind === l.kind).length < 2 && ['gym', 'track'].includes(l.kind), o = repCost([{kcal: one ? repKcalSes(l.date, l.kind) : r.kcal, mix: en3Mix(r)}]);
    return `<div class="card f3c" style="margin-top:12px"><span class="eyebrow">Ce qu'elle a travaillé · sur 21</span>${en3Rings(X, true, false)}<div class="f3s">${en3Fuel(o)}</div></div>`;
  } catch (e) { console.error(e); return ''; }
}
// Une séance prévue : ses lignes, à la durée habituelle de ses séances (l'échauffement et les repos y sont, le plan ne les écrit pas).
function en3Plan(p, kind, k) {
  if (!p?.items?.length) return null; const L = logs().filter(l => l.kind === kind && l.min && l.items?.length && l.date < k).slice(0, 8).map(l => +l.min).sort((a, b) => a - b), m = L.length >= 3 ? L[L.length >> 1] : kind === 'track' ? 85 : 80;
  return en3Ses({...p, id: 'p' + p.id, min: Math.max(estMin(p), kind === 'track' ? m : 0)}, kind, k);
}
function en3Mix(r) { const t = r.c * 4 + r.f * 9 + r.p * 4 || 1; return {c: r.c * 4 / t, f: r.f * 9 / t, p: r.p * 4 / t}; }
// Pour Nutrition : ce que brûle SA séance de muscu ou de sprint (faite : son carnet ; à venir : la séance prévue).
function en3KindMix(k, kind) {
  const L = en3Log(k, kind), pl = L.length ? null : planForK(k, kind), R = L.length ? L.map(l => en3Ses(l, kind, k)) : pl?.items?.length ? [en3Plan(pl, kind, k)] : repDid(k, kind) ? [en3Guess(k, kind)] : [], V = R.filter(Boolean); if (!V.length) return null;
  const s = q => V.reduce((t, r) => t + r[q], 0), m = en3Mix({c: s('c'), f: s('f'), p: s('p')}), hot = s('lx') / 1700 > s('x') / 6; return {...m, n: kind === 'gym' ? (hot ? 'Force, lactique' : 'Force, alactique') : hot ? 'Sprint, lactique' : 'Sprint, alactique'};
}
// Toucher les filières (ou le grand rond) d'un jour ouvre ce jour-là ; en refermant, la période choisie ailleurs revient.
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-f3day]'); if (!b) return; const g = S.gran, o = S.off; S.gran = 'day'; S.off = Math.max(0, daysBetween(b.dataset.f3day, TODAY)); groupPane('eff');
  const w = P.stack.at(-1); if (w) w.onClose = () => { if (S.gran === 'day') { S.gran = g; S.off = o; } };
});
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-bat]'); if (!b) return; const c = b.closest('.f3c'), on = b.getAttribute('aria-expanded') !== 'true';
  c.querySelectorAll('[data-bat]').forEach(x => x.setAttribute('aria-expanded', on && x === b)); c.classList.toggle('sel', on);
  c.querySelectorAll('[data-batd]').forEach(x => { const s = on && x.dataset.batd === b.dataset.bat; x.classList.toggle('on', s); x.setAttribute('aria-hidden', !s); });
});
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-f3]'); if (!b) return; const c = b.closest('.f3c'), on = b.getAttribute('aria-expanded') !== 'true';
  c.querySelectorAll('[data-f3]').forEach(x => x.setAttribute('aria-expanded', on && x === b)); c.classList.toggle('sel', on);
  c.querySelectorAll('[data-f3d]').forEach(x => { const s = on && x.dataset.f3d === b.dataset.f3; x.classList.toggle('on', s); x.setAttribute('aria-hidden', !s); });
});
