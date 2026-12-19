/* ================= v222 · Chrono vidéo du sprint (dans l'esprit de trackspeed) =================
   Demande d'Oscar (19/12/2026) : décortiquer l'appli trackspeed et l'adapter. Ce qu'elle montre : la vitesse max et où,
   la vitesse moyenne, le temps sur 10 m et les temps de passage (plots à 0 et 10 m, une ligne à 5 m), la fréquence, le
   temps de contact (± l'écart), la foulée (de… à…), le temps de vol ; une frise avec chaque appui (pied gauche, pied droit)
   et un curseur ; le bonhomme avec ses angles et la longueur du pas. Trois onglets : Résumé, Appuis, Corps.
   Ici, tout se calcule sur le téléphone, à partir du bonhomme de MediaPipe déjà trouvé par l'analyse de course
   (one-analyse.js, anaRun) : aucune donnée envoyée, aucune API payante.
   · Échelle : 2 plots touchés sur la vidéo + la distance entre eux (le plus juste), sinon la longueur de ta jambe
     (0,49 × ta taille, ± 5 %).
   · Vitesse : le déplacement de tes hanches, moyenné sur un pas (on enlève le « va-et-vient » de chaque appui).
   · Honnête sur la précision : à 30 images/s, un contact se mesure à ± 33 ms ; l'appli le dit et conseille 120 ou 240.
   · La consigne reste UNE seule (coach-sprint), choisie par anaIntent comme avant. */
const SPD = {cal: null, tab: 'sum', raf: 0, drag: null};
const spdPct = (L, q) => { const s = L.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(q * (s.length - 1)))] : NaN; };
const spdSd = L => { const s = L.filter(Number.isFinite); if (s.length < 2) return NaN; const m = s.reduce((a, b) => a + b, 0) / s.length; return Math.sqrt(s.reduce((a, b) => a + (b - m) ** 2, 0) / (s.length - 1)); };
const spdKm = v => fx(v * 3.6, 1);
// Ajustement robuste d'une droite (deg 1) ou d'une parabole (deg 2) : les points aberrants pèsent de moins en moins.
function spdFit(ts, ss, deg = 2) {
  const n = ts.length, tm = ts.reduce((x, y) => x + y, 0) / Math.max(1, n); let w = ts.map(() => 1), co = [ss[0] || 0, 0, 0];
  if (n < 3) return {s: () => co[0], v: () => 0};
  if (deg === 1) { for (let it = 0; it < 6; it++) { let S0 = 0, S1 = 0, S2 = 0, Y0 = 0, Y1 = 0;
      for (let k = 0; k < n; k++) { const t = ts[k] - tm, q = w[k]; S0 += q; S1 += q * t; S2 += q * t * t; Y0 += q * ss[k]; Y1 += q * ss[k] * t; }
      const de = S0 * S2 - S1 * S1; if (Math.abs(de) < 1e-12) break; co = [(Y0 * S2 - Y1 * S1) / de, (S0 * Y1 - S1 * Y0) / de, 0];
      const res = ts.map((t, k) => ss[k] - co[0] - co[1] * (t - tm)), sc = 1.4826 * (anMed(res.map(Math.abs)) || 1e-3);
      w = res.map(r => Math.abs(r) <= 1.5 * sc ? 1 : 1.5 * sc / Math.abs(r)); }
    return {s: t => co[0] + co[1] * (t - tm), v: () => co[1]}; }
  for (let it = 0; it < 6; it++) {
    let S0 = 0, S1 = 0, S2 = 0, S3 = 0, S4 = 0, Y0 = 0, Y1 = 0, Y2 = 0;
    for (let k = 0; k < n; k++) { const t = ts[k] - tm, y = ss[k], q = w[k]; S0 += q; S1 += q * t; S2 += q * t * t; S3 += q * t ** 3; S4 += q * t ** 4; Y0 += q * y; Y1 += q * y * t; Y2 += q * y * t * t; }
    const M = [[S0, S1, S2, Y0], [S1, S2, S3, Y1], [S2, S3, S4, Y2]];
    for (let i = 0; i < 3; i++) { let p = i; for (let r = i + 1; r < 3; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r; [M[i], M[p]] = [M[p], M[i]]; if (Math.abs(M[i][i]) < 1e-12) return {s: t => co[0] + co[1] * (t - tm), v: () => co[1]};
      for (let r = 0; r < 3; r++) if (r !== i) { const f = M[r][i] / M[i][i]; for (let c = i; c < 4; c++) M[r][c] -= f * M[i][c]; } }
    co = [M[0][3] / M[0][0], M[1][3] / M[1][1], M[2][3] / M[2][2]];
    const res = ts.map((t, k) => ss[k] - (co[0] + co[1] * (t - tm) + co[2] * (t - tm) ** 2)), sc = 1.4826 * (anMed(res.map(Math.abs)) || 1e-3);
    w = res.map(r => Math.abs(r) <= 1.5 * sc ? 1 : 1.5 * sc / Math.abs(r)); }
  return {s: t => co[0] + co[1] * (t - tm) + co[2] * (t - tm) ** 2, v: t => co[1] + 2 * co[2] * (t - tm)};
}

/* ---------- 1) Les mesures ---------- */
function spdCalc(v, P, A) {
  const L = anaSmooth(P.F), n = L.length, slow = +v.slow || 1, dtr = P.step / slow, W = P.W, H = P.H;
  const T = P.F.map(f => f.t / slow), hipX = i => (L[i][23][0] + L[i][24][0]) / 2;
  // Une image compte si tout le corps est dans le cadre (le bonhomme coupé au bord fausse la position des hanches).
  const inside = i => { if (!L[i]) return false; let x0 = 1e9, x1 = -1e9; for (const q of L[i]) if (q[2] > .3) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); } return x0 > .01 * W && x1 < .99 * W; };
  const I = [...Array(n).keys()].filter(inside); if (I.length < 6) return {err: 'Pas assez d\'images avec tout le corps dans le cadre.'};
  const dir = Math.sign(hipX(I.at(-1)) - hipX(I[0])) || 1;
  const legPx = I.map(i => Math.max(anDist(L[i][23], L[i][27]), anDist(L[i][24], L[i][28])));
  const cal = v.cal && v.cal.d > 0 && Math.abs(v.cal.b[0] - v.cal.a[0]) * W > 20 ? v.cal : null;
  const ppm = cal ? Math.abs(v.cal.b[0] - v.cal.a[0]) * W / cal.d : spdPct(legPx, .9) / (.49 * anH());
  if (!(ppm > 0)) return {err: 'Échelle introuvable.'};
  // Le zéro : le premier plot rencontré (avec les plots), sinon la première image où tout le corps est visible.
  const x0 = cal ? (dir > 0 ? Math.min(cal.a[0], cal.b[0]) : Math.max(cal.a[0], cal.b[0])) * W : hipX(I[0]);
  const s = i => (hipX(i) - x0) * dir / ppm;
  // La vitesse : une droite ajustée sur la position des hanches (robuste aux images où MediaPipe les place mal).
  // Passage court (moins de 1,3 s, 3 à 5 appuis) : une seule vitesse, la moyenne ; une « vitesse max » sur si peu
  // serait inventée. Passage long : une droite sur chaque fenêtre de 2 pas (le va-et-vient d'un appui s'annule) ;
  // la plus rapide = la vitesse max.
  const a = I[0], b = I.at(-1), span = T[b] - T[a], sel = (lo, hi) => I.filter(j => T[j] >= lo - 1e-6 && T[j] <= hi + 1e-6), fit = (lo, hi) => { const J = sel(lo, hi); return spdFit(J.map(j => T[j]), J.map(s), 1); };
  const fqA = A?.key?.fq, half = Math.max(.25, fqA ? 1 / fqA : .25), G = fit(T[a], T[b]), V = [], long = span >= 1.3;
  if (!long) { for (let t = T[a]; t <= T[b] + 1e-6; t += dtr) V.push({t, s: G.s(t), v: G.v(t)}); }
  else for (let c = T[a] + half; c <= T[b] - half + 1e-6; c += .05) { const F = fit(c - half, c + half); V.push({t: c, s: F.s(c), v: F.v(c)}); }
  const top = long ? V.reduce((m, x) => x.v > m.v ? x : m, {v: -1}) : null, avg = G.v(0), pos = t => long && V.length ? (() => { let k = 0; while (k + 1 < V.length && V[k + 1].t <= t) k++; return V[k].s + (t - V[k].t) * V[k].v; })() : G.s(t);
  // Les temps de passage (avec les plots) : l'instant où les hanches passent chaque ligne, tous les 5 m.
  const cross = d => { for (let k = 1; k < V.length; k++) { const p = V[k - 1], q = V[k]; if ((p.s - d) * (q.s - d) <= 0 && q.s !== p.s) return p.t + (d - p.s) / (q.s - p.s) * (q.t - p.t); } return null; };
  const splits = []; if (cal) { const marks = [...new Set([0, ...[...Array(Math.floor(cal.d / 5) + 1).keys()].map(k => k * 5), cal.d])].filter(d => d <= cal.d + 1e-9).sort((x, y) => x - y);
    const t0 = cross(0); if (t0 != null) for (const d of marks) { const t = cross(d); if (t != null) splits.push({d, t: t - t0}); } }
  // Les appuis : contact (anaRun), vol, longueur du pas (pied à pied), vitesse du pas.
  const near = t => { let bi = 0, bd = 1e9; for (let i = 0; i < n; i++) { const d = Math.abs(T[i] - t); if (L[i] && d < bd) { bd = d; bi = i; } } return bi; };
  const foot = (i, sd) => anMid(L[i][AN_SIDE[sd].heel], L[i][AN_SIDE[sd].toe]);
  const gcR = (P.gc || []).map(c => ({...c, tr: c.t0 / slow}));
  const St = (A?.steps || []).map(x => { const i = near(x.t), f = foot(i, x.s), c = gcR.find(z => Math.abs(z.tr - x.t) < .06);
    return {n: x.n, s: x.s, t: x.t, ct: x.ct, fx: (c ? c.x : f[0]) / W, fy: (c ? c.y : f[1]) / H, at: c ? (c.x - x0) * dir / ppm : s(i), sil: !!c}; });
  // Pied gauche, pied droit : en sprint ils alternent toujours (MediaPipe les inverse parfois de côté).
  for (let k = 1; k < St.length; k++) if (St[k].s === St[k - 1].s && St[k].t - St[k - 1].t < .7) St[k].s = St[k].s === 'G' ? 'D' : 'G';
  St.forEach((x, k) => { const y = St[k + 1]; if (!y) return; const dt = y.t - x.t; if (dt < .15 || dt > .7) return;
    x.len = Math.abs(y.fx - x.fx) * W / ppm; x.air = Math.max(0, dt - x.ct); x.v = x.len / dt; if (!(x.len > .3 && x.len < 3.2)) { x.len = x.v = undefined; } });
  const lens = St.map(x => x.len).filter(Number.isFinite), airs = St.map(x => x.air).filter(Number.isFinite), cts = St.map(x => x.ct).filter(Number.isFinite);
  // La fréquence : 1 / temps d'un pas (d'une pose à la suivante), sinon celle de l'analyse de course.
  const dts = St.slice(1).map((y, k) => y.t - St[k].t).filter(d => d >= .15 && d <= .7), fq = dts.length ? 1 / anMean(dts) : A?.key?.fq;
  return {v: 1, ar: +(W / H).toFixed(3), cal: cal ? {d: cal.d} : null, ppm: +ppm.toFixed(2), dir, prec: Math.round(dtr * 1000), fps: Math.round(1 / dtr),
    top: top && top.v > 0 ? {v: +Math.max(top.v, avg).toFixed(2), at: +top.s.toFixed(1), t: +top.t.toFixed(3)} : null, avg: Number.isFinite(avg) && avg > 0 ? {v: +avg.toFixed(2), over: +(avg * span).toFixed(1), t: +span.toFixed(2)} : null,
    span: [+T[a].toFixed(3), +T[b].toFixed(3)], tz: +((cal ? cross(0) : null) ?? T[a]).toFixed(3), curve: V.map(x => [+x.t.toFixed(3), +x.s.toFixed(2), +x.v.toFixed(2)]), splits,
    rate: fq ? +fq.toFixed(2) : null, ct: cts.length ? {m: +anMean(cts).toFixed(3), sd: +(spdSd(cts) || 0).toFixed(3)} : null,
    len: lens.length ? {m: +anMean(lens).toFixed(2), lo: +Math.min(...lens).toFixed(2), hi: +Math.max(...lens).toFixed(2)} : null,
    air: airs.length ? +anMean(airs).toFixed(3) : null,
    steps: St.map(x => ({n: x.n, s: x.s, t: +x.t.toFixed(3), ct: +x.ct.toFixed(3), air: x.air != null ? +x.air.toFixed(3) : null, len: x.len != null ? +x.len.toFixed(2) : null, v: x.v != null ? +x.v.toFixed(2) : null, fx: +x.fx.toFixed(4), fy: +x.fy.toFixed(4), at: +x.at.toFixed(2)}))};
}
/* ---------- 1 ter) Le bon athlète, et le traîneau ----------
   · L'athlète filmé est le plus grand à l'écran (le plus près de la caméra). Un autre, au fond, est plus petit :
     ses images sont écartées (diagonale du bonhomme sous la moitié de celle de l'athlète). Si Oscar s'est entouré
     (« Entourer la personne »), sa taille sur cette image sert de référence.
   · Traîneau (ou toute poussée) : les mains restent sur les poignées (basses, ou loin devant les épaules) et les bras
     ne balancent pas. Les repères changent (coach-sprint : la charge se règle par la perte de vitesse ; consigne
     « Pousse derrière » ; corps aligné cheville-hanche-épaule à la poussée). */
const RUN_SLED = 'sled';
if (typeof RUN_PH !== 'undefined' && !RUN_PH.some(x => x[0] === RUN_SLED)) RUN_PH.push([RUN_SLED, 'Traîneau, poussée']);
function spdDiag(p) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const q of p) if (q[2] > .3) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); } return x1 > x0 ? Math.hypot(x1 - x0, y1 - y0) : NaN; }
function spdMain(P, v) {
  const D = P.F.map(f => f.p ? spdDiag(f.p) : NaN), b = v?.box; let ref = NaN;
  if (b) { let bi = -1, bd = 1e9; P.F.forEach((f, i) => { const d = Math.abs(f.t - b.t); if (Number.isFinite(D[i]) && d < bd) { bd = d; bi = i; } }); if (bi >= 0 && bd < .5) ref = D[bi]; }
  if (!(ref > 0)) ref = spdPct(D, .9); if (!(ref > 0)) return P;
  let drop = 0; const F = P.F.map((f, i) => { if (!f.p || (D[i] >= .5 * ref && D[i] <= 2 * ref)) return f; drop++; return {...f, p: null, w: null}; });
  return drop ? {...P, F, main: {ref: Math.round(ref), drop}} : P;
}
function spdSled(P) {
  const I = P.F.map((f, i) => f.p ? i : -1).filter(i => i >= 0); if (I.length < 8) return false;
  const pp = i => P.F[i].p, leg = spdPct(I.map(i => Math.max(anDist(pp(i)[23], pp(i)[27]), anDist(pp(i)[24], pp(i)[28]))), .9); if (!(leg > 0)) return false;
  const hx = I.map(i => (pp(i)[23][0] + pp(i)[24][0]) / 2); if (Math.max(...hx) - Math.min(...hx) < leg) return false;
  const dir = Math.sign(hx.at(-1) - hx[0]) || 1; let n = 0; const rel = [];
  for (const i of I) { const p = pp(i), h = anMid(p[15], p[16]), sh = anMid(p[11], p[12]), ky = (p[25][1] + p[26][1]) / 2, fw = (h[0] - sh[0]) * dir / leg;
    rel.push(fw); if (h[1] > ky - .1 * leg || fw > .25) n++; }
  return n / I.length >= .6 && spdSd(rel) < .25;
}
// Les points du traîneau : on garde ce qui a un sens quand on pousse, on ajoute la perte de vitesse et l'alignement.
function spdSledRows(A, v, P) {
  const keep = ['td', 'shin', 'ank', 'hipx', 'head'], R = (A.rows || []).filter(r => keep.includes(r.k)), C = A.chrono;
  const vref = Math.max(0, ...vids().filter(x => vKind(x) === 'run' && x.id !== v.id && x.an?.chrono && !x.an.sled).map(x => x.an.chrono.top?.v || x.an.chrono.avg?.v || 0));
  if (C?.avg?.v && vref > C.avg.v) { const loss = 1 - C.avg.v / vref, pc = Math.round(loss * 100);
    R.unshift({k: 'vloss', n: 'Perte de vitesse (traîneau)', v: pc, txt: `${pc} % plus lent que ton sprint (${fx(vref, 1)} m/s)${loss > .6 ? ' : très lourd, surtout de la force' : loss < .1 ? ' : très léger' : ''}`,
      lvl: loss > .6 || loss < .1 ? 'warn' : 'good', ref: 'léger ≤ 20 % : vitesse · lourd 40 à 60 % : accélération', axe: null}); }
  // À la fin de chaque appui : l'angle cheville-hanche-épaule de la jambe qui pousse (180° = une seule ligne).
  const near = t => { let bi = -1, bd = 1e9; P.F.forEach((f, i) => { const d = Math.abs(f.t / (+v.slow || 1) - t); if (f.p && d < bd) { bd = d; bi = i; } }); return bi; };
  const al = (A.steps || []).map(x => { const i = near(x.t + x.ct - P.step / (+v.slow || 1) / 2); if (i < 0) return NaN; const p = P.F[i].p, S2 = AN_SIDE[x.s]; return anA3(p[S2.sh], p[S2.hip], p[S2.ank]); }).filter(Number.isFinite);
  if (al.length >= 2) { const m = anMed(al); R.push({k: 'align', n: 'Corps aligné à la poussée', v: m, txt: `${Math.round(m)}° cheville-hanche-épaule`, lvl: m >= 160 ? 'good' : m >= 145 ? 'warn' : 'bad', ref: 'presque droit : 160° ou plus (hanche ni cassée ni creusée)', axe: 'releve'}); }
  return {...A, ph: RUN_SLED, sled: true, rows: R};
}
if (typeof AN_IMP !== 'undefined') AN_IMP.align = AN_IMP.align || 8;
// Au traîneau, sans point faible : la consigne de coach-sprint pour cet exercice, « Pousse derrière ».
const spdIntent0 = anaIntent;
anaIntent = function (kind, rows, coach) { const c = spdIntent0.apply(this, arguments); return kind === 'run' && !coach?.cue && (rows || []).some(r => r.k === 'align' || r.k === 'vloss') && !(rows || []).some(r => r.lvl === 'bad') ? 'Pousse derrière' : c; };

/* ---------- 1 bis) Les appuis par la silhouette (caméra fixe) ----------
   À 30 images/s et de loin, les pieds de MediaPipe sont flous (pied gauche et droit inversés, pied posé au mauvais
   endroit). Avec une caméra fixe, on fait comme un chronométreur : on retire le fond (la médiane des images), et on
   regarde la bande du sol. Un pied posé y laisse une tache qui ne bouge pas pendant 2 à 5 images ; le pied qui passe
   en l'air ou l'ombre du corps, eux, avancent. Chaque tache immobile = un appui : sa position (au pixel près) et sa
   durée (à une image près). Rien n'est envoyé, tout se fait dans le téléphone. */
async function spdGround(id, P0, v) {
  if (vCam(v || {}) !== 'side') return null;
  const P = spdMain(P0, v), I = P.F.map((f, i) => f.p ? i : -1).filter(i => i >= 0); if (I.length < 6) return null;
  const a = Math.max(0, I[0] - 3), b = Math.min(P.F.length - 1, I.at(-1) + 3); if (b - a > 420) return null;
  const legs = I.map(i => Math.max(anDist(P.F[i].p[23], P.F[i].p[27]), anDist(P.F[i].p[24], P.F[i].p[28]))), leg = spdPct(legs, .9);
  const fy = I.flatMap(i => [29, 30, 31, 32].map(j => P.F[i].p[j][1])), yg = spdPct(fy, .95); if (!(leg > 20) || !Number.isFinite(yg)) return null;
  const blob = await vdbGet(id); if (!blob) return null;
  const el = anVidEl(blob), url = el.src;
  try {
    await new Promise((ok, ko) => { el.onloadeddata = ok; el.onerror = () => ko(new Error('Vidéo illisible')); setTimeout(ok, 6000); });
    const W = P.W, k = Math.min(1, 1280 / W), w2 = Math.round(W * k), y0 = Math.max(0, Math.round(yg - .3 * leg)), y1 = Math.min(P.H, Math.round(yg + .12 * leg)), bh = Math.max(4, Math.round((y1 - y0) * k));
    const cv = document.createElement('canvas'); cv.width = w2; cv.height = bh; const g = cv.getContext('2d', {willReadFrequently: true});
    const grab = async t => { await anSeek(el, Math.min(t, (el.duration || t) - .001)); g.drawImage(el, 0, y0, W, y1 - y0, 0, 0, w2, bh); return g.getImageData(0, 0, w2, bh).data; };
    // Le fond : la médiane de 25 images prises sur toute la vidéo (le coureur ne reste jamais au même endroit).
    const NB = Math.min(25, P.F.length), BG = []; for (let q = 0; q < NB; q++) BG.push(await grab(P.F[Math.round(q * (P.F.length - 1) / Math.max(1, NB - 1))].t));
    const N = w2 * bh * 4, bg = new Uint8ClampedArray(N), tmp = new Array(NB);
    for (let p = 0; p < N; p++) { if ((p & 3) === 3) { bg[p] = 255; continue; } for (let q = 0; q < NB; q++) tmp[q] = BG[q][p]; tmp.sort((x, y) => x - y); bg[p] = tmp[NB >> 1]; }
    // Chaque image de la course : les colonnes « au sol » (premier plan dans la bande du bas).
    const lowest = [], FR = [], pf = new Map(I.map(i => [i, P.F[i].p]));
    for (let i = a; i <= b; i++) { const d = await grab(P.F[i].t), m = new Uint8Array(w2 * bh);
      for (let y = 0; y < bh; y++) for (let x = 0; x < w2; x++) { const o = (y * w2 + x) * 4; if (Math.max(Math.abs(d[o] - bg[o]), Math.abs(d[o + 1] - bg[o + 1]), Math.abs(d[o + 2] - bg[o + 2])) > 42) m[y * w2 + x] = 1; }
      FR.push({i, t: P.F[i].t, m});
      // Sous chaque pied du bonhomme : la semelle la plus basse (colonne avec au moins 2 points du premier plan).
      const p = pf.get(i); if (p) for (const j of [31, 32]) { const cx = p[j][0] * k; for (let x = Math.max(0, Math.round(cx - .4 * leg * k)); x <= Math.min(w2 - 1, Math.round(cx + .4 * leg * k)); x++) { let c = 0; for (let y = bh - 1; y >= 0; y--) if (m[y * w2 + x] && ++c >= 2) { lowest.push(y + 1); break; } } } }
    // La ligne du sol : là où descendent les semelles (presque le plus bas du premier plan).
    const yS = Math.min(bh - 1, Math.round(spdPct(lowest, .9))), band = Math.max(3, Math.round(.07 * leg * k)), legk = leg * k;
    const C = FR.map(f => { const cols = []; for (let x = 0; x < w2; x++) { let c = 0; for (let y = Math.max(0, yS - band); y <= Math.min(bh - 1, yS + 1); y++) c += f.m[y * w2 + x]; cols.push(c >= 2); }
      const cl = []; for (let x = 0; x < w2; x++) if (cols[x]) { let e = x, gap = 0; while (e + 1 < w2 && (cols[e + 1] || gap < 3)) { e++; gap = cols[e] ? 0 : gap + 1; } e -= gap; const wd = e - x + 1;
        if (wd >= .05 * legk && wd <= .75 * legk && x > .02 * w2 && e < .98 * w2) cl.push((x + e) / 2); x = e + 1; }
      return {t: f.t, i: f.i, cl}; });
    // Les taches immobiles d'une image à l'autre (un trou d'une image accepté) = les appuis.
    const tr = [], open = [];
    C.forEach((f, n) => { for (const x of f.cl) { let best = null, bd = .12 * legk; for (const o of open) { const d = Math.abs(o.x.at(-1) - x); if (n - o.n1 <= 2 && d <= bd && o.n1 !== n) { bd = d; best = o; } }
        if (best) { best.x.push(x); best.f.push(n); best.n1 = n; } else open.push({n0: n, n1: n, x: [x], f: [n]}); }
      for (let q = open.length - 1; q >= 0; q--) if (n - open[q].n1 > 2) tr.push(...open.splice(q, 1)); });
    tr.push(...open);
    // Chaque tache : on garde le plus long moment où elle reste à sa place (le pied qui se pose ou qui décolle glisse un peu).
    const runs = tr.map(o => { const m = anMed(o.x); let b0 = -1, b1 = -2, c0 = 0; for (let q = 0; q <= o.x.length; q++) { if (q < o.x.length && Math.abs(o.x[q] - m) <= .12 * legk) continue; if (q - 1 - c0 > b1 - b0) { b0 = c0; b1 = q - 1; } c0 = q + 1; }
      return b1 > b0 ? {n0: o.f[b0], n1: o.f[b1], x: o.x.slice(b0, b1 + 1)} : null; }).filter(Boolean);
    // Un pied posé est près des hanches (à une jambe au plus) : une tache plus loin, c'est le traîneau, une main ou un objet.
    const hipAt = n => { const p = pf.get(C[n].i); return p ? (p[23][0] + p[24][0]) / 2 * k : NaN; };
    const dt = P.step, G = runs.filter(o => (o.n1 - o.n0 + 1) * dt <= .6 * (+v.slow || 1) && o.x.length >= 2)
      .filter(o => { const h = anMed([o.n0, o.n1, (o.n0 + o.n1) >> 1].map(hipAt).filter(Number.isFinite)); return !Number.isFinite(h) || Math.abs(anMed(o.x) - h) <= 1.1 * legk; })
      // … et plus près d'un pied que d'une main (mains posées sur les poignées d'un traîneau bas).
      .filter(o => { const p = pf.get(C[(o.n0 + o.n1) >> 1].i); if (!p) return true; const b = [anMed(o.x) / k, y0 + yS / k], d = j => Math.hypot(p[j][0] - b[0], p[j][1] - b[1]);
        return Math.min(d(29), d(30), d(31), d(32)) <= Math.min(d(15), d(16)); })
      .map(o => ({t0: (C[o.n0].t - dt / 2), t1: (C[o.n1].t + dt / 2), x: +(anMed(o.x) / k).toFixed(1), y: +(y0 + yS / k).toFixed(1), n: o.n1 - o.n0 + 1}))
      .sort((p, q) => p.t0 - q.t0);
    // Deux taches au même moment et presque au même endroit (pointe et talon) : un seul appui.
    const out = []; for (const c of G) { const l = out.at(-1); if (l && c.t0 < l.t1 && Math.abs(c.x - l.x) < .35 * leg) { l.t0 = Math.min(l.t0, c.t0); l.t1 = Math.max(l.t1, c.t1); l.x = (l.x + c.x) / 2; continue; } out.push(c); }
    return out.map(c => ({t0: +c.t0.toFixed(4), t1: +c.t1.toFixed(4), x: c.x, y: c.y}));
  } finally { URL.revokeObjectURL(url); el.remove(); }
}
const spdPose0 = anaPose;
anaPose = async function (id, onp) {
  const P = await spdPose0.apply(this, arguments); const v = vids().find(x => x.id === id);
  if (v && vKind(v) === 'run') { try { const e = document.querySelector('[data-anaprog]'); if (e) e.textContent = 'Recherche des appuis au sol…'; P.gc = await spdGround(id, P, v); await vdbPut('p:' + id, P); } catch (e) { P.gc = null; } }
  return P;
};
// L'analyse de course : si MediaPipe trouve moins de 3 appuis, on lui donne ceux de la silhouette (comme des appuis
// marqués à la main) ; tous les angles sont alors mesurés à ces instants-là. Puis le chrono, sur les mêmes images.
const spdRun0 = anaRun;
anaRun = function (v0, P0) {
  const P = spdMain(P0, v0), sled = !v0.phase || v0.phase === 'auto' ? spdSled(P) : v0.phase === RUN_SLED, v = sled ? {...v0, phase: 'acc'} : v0;
  let A = spdRun0.call(this, v, P);
  const gc = P.gc || [];
  // Les appuis de la silhouette sont préférés s'ils avancent bien dans le sens de la course (un pied plus loin à chaque appui).
  const L0 = P.F.filter(f => f.p), dirS = L0.length >= 2 ? Math.sign((L0.at(-1).p[23][0] + L0.at(-1).p[24][0]) - (L0[0].p[23][0] + L0[0].p[24][0])) || 1 : 1;
  const mono = gc.length >= 3 && gc.every((c, k2) => !k2 || (c.x - gc[k2 - 1].x) * dirS > 0);
  if (A?.kind === 'run' && ((A.steps?.length || 0) < 3 || (mono && gc.length >= (A.steps?.length || 0))) && gc.length >= 3 && !((v.m?.poses || []).length >= 2)) {
    const B = spdRun0.call(this, {...v, m: {...(v.m || {}), poses: gc.map(c => c.t0 + P.step * .1), offs: gc.map(c => c.t1 + P.step * .1), sx: gc.map(c => c.x)}}, P);
    if ((B.steps?.length || 0) >= Math.min(3, A.steps?.length || 0) && (B.steps?.length || 0) >= 3 || (B.steps?.length || 0) > (A.steps?.length || 0)) A = {...B, manual: false, sil: true};
  }
  if (A?.kind === 'run') { try { A.chrono = spdCalc(v, P, A); } catch (e) { A.chrono = {err: String(e?.message || e)}; } }
  // La phase d'après la vitesse : au-delà de 8,8 m/s (plus de 90 % de sa vitesse max, 9,6 à 10,3 m/s à son niveau d'après
  // coach-sprint), Oscar n'est plus dans ses premiers appuis. Les repères du départ (tronc à 45°, pied derrière la hanche)
  // seraient faux ; ceux de la vitesse max s'appliquent.
  const C = A?.chrono, vm = C?.avg?.v || 0;
  if (A?.kind === 'run' && !sled && (!v.phase || v.phase === 'auto') && A.ph !== 'vmax' && vm >= 8.8) {
    const g2 = (A.sil && gc.length >= 3) ? {...(v.m || {}), poses: gc.map(c => c.t0 + P.step * .1), offs: gc.map(c => c.t1 + P.step * .1), sx: gc.map(c => c.x)} : v.m;
    const B = spdRun0.call(this, {...v, phase: 'vmax', m: g2}, P); if (B?.kind === 'run' && (B.steps?.length || 0) >= (A.steps?.length || 0)) A = {...B, sil: A.sil, manual: A.manual, chrono: C, phWhy: 'vitesse'};
  }
  if (A?.kind === 'run' && C && !C.err && C.rate) {
    // Une seule fréquence à l'écran : (appuis − 1) / (dernière pose − première), comme le protocole coach-sprint.
    const acc = A.ph === 'depart' || A.ph === 'acc', fq = C.rate, lv = acc ? anLv(fq, 4.0, 3.6, true) : anLv(fq, 4.4, 4.1, true);
    A.rows = (A.rows || []).map(r => r.k === 'fq' ? {...r, v: fq, txt: fx(fq, 2) + ' pas/s', lvl: lv} : r); A.key = {...(A.key || {}), fq};
  }
  if (A?.kind === 'run' && (A.steps?.length || 0) >= 3) {
    // Un angle qui change beaucoup d'un appui à l'autre (bonhomme mal placé sur une image floue) ne peut pas être un
    // « point faible » : il passe en « à vérifier », avec la raison.
    const SD = {trunk: 12, knee: 15, shin: 12, ank: 15, hipx: 12, td: .15}, va = {};
    for (const k in SD) { const L2 = A.steps.map(x => x[k]).filter(Number.isFinite); if (L2.length >= 3 && spdSd(L2) > SD[k]) va[k] = 1; }
    if (Object.keys(va).length) A.rows = (A.rows || []).map(r => va[r.k] && r.lvl === 'bad' ? {...r, lvl: 'warn', txt: r.txt + ' · très variable d\'un appui à l\'autre'} : r);
    A.vary = Object.keys(va);
  }
  if (A?.kind === 'run' && (A.prec || 0) > 20) {
    // À 30 images/s, une image = 33 ms : le contact se mesure à ± 33 ms, et la première image au sol arrive jusqu'à
    // 33 ms après la vraie pose (genou, tibia, cheville et cuisses bougent de 10 à 20° pendant ce temps ; les hanches
    // avancent de 30 cm à 9 m/s). Ces mesures ne peuvent pas être un « point faible » : elles passent « à vérifier »,
    // sauf le pied devant la hanche s'il dépasse le repère même avec cette marge.
    const legM = .49 * anH(), mg = C?.avg?.v ? C.avg.v * A.prec / 2000 / legM : .15, acc = A.ph === 'depart' || A.ph === 'acc', tdBad = acc ? .15 : .4;
    const chk = ' · à vérifier au ralenti';
    A.rows = (A.rows || []).map(r => r.lvl !== 'bad' ? r : r.k === 'ct' ? {...r, lvl: 'warn', txt: r.txt.replace(/ · précision.*$/, '') + chk}
      : r.k === 'td' ? (r.v - mg > tdBad ? r : {...r, lvl: 'warn', txt: r.txt + chk}) : ['knee', 'shin', 'ank', 'sep', 'hipx'].includes(r.k) ? {...r, lvl: 'warn', txt: r.txt + chk} : r);
  }
  if (A?.kind === 'run') {
    if (C && !C.err) A.key = {...(A.key || {}), len: C.len?.m ?? A.key?.len ?? null, spd: C.avg?.v ?? A.key?.spd ?? null};
  }
  if (A?.kind === 'run' && sled) A = spdSledRows(A, v0, P);
  return A;
};
// Un sprint filmé caméra fixe : le coureur traverse l'image. Avant son entrée et après sa sortie, il n'y a personne :
// c'est normal, ce n'est pas une raison de dire « vidéo pas assez fiable » s'il est entier pendant au moins 0,6 s.
const spdRely0 = anaRely;
anaRely = function (v, Q, A, U) {
  const out = spdRely0.apply(this, arguments), R = out?.rel;
  if (!R || vKind(v) !== 'run' || vCam(v) !== 'side' || !U || U.useT / (+v.slow || 1) < .6) return out;
  const why = R.why.filter(x => !/n'est trouvée que sur/.test(x)); if (why.length === R.why.length) return out;
  const ok = !why.length || (why.length === 1 && out.view?.q === 'biais' && (out.rows || []).length >= 4);
  return {...out, rel: {...R, ok, why, tips: R.tips.filter(x => !/une seule personne/.test(x))}};
};

/* ---------- 2) L'écran : frise des appuis, Résumé · Appuis · Corps ---------- */
const spdMs = x => Number.isFinite(x) ? Math.round(x * 1000) + ' ms' : '–';
function spdTile(l, b, u, sub) { return `<div class="spd-k"><span>${l}</span><b>${b}<small>${u}</small></b>${sub ? `<em>${sub}</em>` : ''}</div>`; }
// La frise des appuis : sous la vidéo (dans le bloc qui reste en haut), comme sur trackspeed.
function spdTl(v) {
  const C = v.an?.chrono; if (!C || C.err) return '';
  const t0 = Math.max(0, C.span[0] - .25), t1 = Math.max(C.span[1], ...(C.steps || []).map(x => x.t + x.ct)) + .25, pc = t => Math.max(0, Math.min(100, (t - t0) / (t1 - t0) * 100)).toFixed(2);
  return `<div class="spd-tl" data-spdtl="${esc(v.id)}" data-t0="${t0.toFixed(3)}" data-t1="${t1.toFixed(3)}"><div class="spd-tr" data-spdtr>${(C.steps || []).map(x => `<i class="spd-c ${x.s === 'G' ? 'l' : 'r'}" style="left:${pc(x.t)}%;width:${Math.max(.8, x.ct / (t1 - t0) * 100).toFixed(2)}%"></i>`).join('')}<span class="spd-cur" data-spdcur></span></div>
    <div class="spd-tt"><b data-spdt>0,00 s</b><span data-spdm></span><span class="spd-lg"><i class="l"></i>gauche <i class="r"></i>droit</span></div></div>`;
}
function spdHtml(v) {
  const C = v.an?.chrono; if (!C || C.err) return C?.err ? `<p class="spd-note">${esc(C.err)}</p>` : '';
  const seg = `<div class="spd-seg" role="tablist">${[['sum', 'Résumé'], ['steps', 'Appuis'], ['body', 'Corps']].map(([k, l]) => `<button type="button" role="tab" data-spdtab="${k}" aria-selected="${SPD.tab === k}">${l}</button>`).join('')}</div>`;
  const top = C.top, avg = C.avg, cal = C.cal;
  const phw = v.an?.phWhy === 'vitesse' ? '<em>Phase : vitesse max (d\'après ta vitesse)</em>' : '';
  const hero = top ? `<div class="spd-hero"><span>Vitesse max</span><b>${fx(top.v, 2)}<small> m/s</small></b><em>${spdKm(top.v)} km/h · à ${fx(top.at, 1)} m${cal ? ' du 1er plot' : ' de l\'entrée dans l\'image'}</em>${phw}</div>`
    : avg ? `<div class="spd-hero"><span>${v.an?.sled ? 'Vitesse de poussée' : 'Vitesse sur le passage filmé'}</span><b>${fx(avg.v, 2)}<small> m/s</small></b><em>${spdKm(avg.v)} km/h · ${fx(avg.over, 1)} m en ${fx(avg.t, 2)} s</em>${phw}</div>` : '';
  const sp = cal && C.splits?.length >= 2 ? (() => { const last = C.splits.at(-1); return `<div class="spd-split"><div class="spd-sh"><span>Temps sur ${fx(last.d, 0)} m</span><b>${fx(last.t, 2)} s</b></div>
    <div class="spd-st">${C.splits.slice(1).map((x, k) => `<div><span>${fx(C.splits[k].d, 0)} → ${fx(x.d, 0)} m</span><b>${fx(x.t - C.splits[k].t, 2)} s</b><small>${fx((x.d - C.splits[k].d) / Math.max(.01, x.t - C.splits[k].t), 2)} m/s</small></div>`).join('')}</div></div>`; })() : '';
  const grid = `<div class="spd-g">${avg && top ? spdTile('Vitesse moyenne', fx(avg.v, 2), ' m/s', `sur ${fx(avg.over, 1)} m`) : ''}${C.rate ? spdTile('Fréquence', fx(C.rate, 2), ' pas/s', `sur ${(C.steps || []).length} appuis`) : ''}
    ${C.ct ? spdTile('Contact au sol', Math.round(C.ct.m * 1000), ' ms', `± ${Math.max(Math.round(C.ct.sd * 1000), C.prec)} ms`) : ''}${C.len ? spdTile('Longueur de pas', fx(C.len.m, 2), ' m', fx(C.len.lo, 2) === fx(C.len.hi, 2) ? 'régulière' : `de ${fx(C.len.lo, 2)} à ${fx(C.len.hi, 2)} m`) : ''}
    ${(() => { const S2 = C.steps || [], ov = S2.slice(1).map((x, k) => S2[k].t + (S2[k].ct || 0) - x.t).filter(d => d > .02);
      // Deux pieds au sol en même temps (traîneau, départ lourd) : pas de vol, un double appui.
      return ov.length && !(C.air > .02) ? spdTile('Double appui', Math.round(anMean(ov) * 1000), ' ms', 'les deux pieds au sol') : C.air != null ? spdTile('Temps de vol', Math.round(C.air * 1000), ' ms', 'entre deux appuis') : ''; })()}${cal ? '' : spdTile('Échelle', 'Ta taille', '', '± 5 %')}</div>`;
  const calb = `<div class="spd-cal">${cal ? `<span>Plots à ${fx(cal.d, 1)} m l'un de l'autre</span><button type="button" data-spdcal>Changer</button><button type="button" data-spdcalx>Enlever</button>`
    : `<span>Pose 2 plots (0 et 10 m) : temps de passage et vitesse plus justes</span><button type="button" data-spdcal>Poser</button>`}</div>
    <div class="spd-calrow" data-spdcalrow hidden><span data-spdcalmsg>Touche le 1er plot sur la vidéo</span><label hidden data-spddl>Distance <input type="number" inputmode="decimal" min="1" max="100" step="0.5" value="${cal ? cal.d : 10}" data-spdd> m</label><button type="button" hidden data-spdok>Valider</button><button type="button" data-spdcalq>Annuler</button></div>`;
  const note = C.prec > 20 ? `<p class="spd-note">Filmé à ${C.fps} images/s : contact et vol à ± ${C.prec} ms. Filme à 120 ou 240.</p>` : '';
  const steps = (C.steps || []).length ? `<table class="spd-t"><tr><th>#</th><th>Pied</th><th>Contact</th><th>Vol</th><th>Foulée</th><th>Vitesse</th></tr>${C.steps.map(x => `<tr data-spdgo="${x.t}"><td>${x.n}</td><td><i class="spd-d ${x.s === 'G' ? 'l' : 'r'}"></i>${x.s === 'G' ? 'gauche' : 'droit'}</td><td>${spdMs(x.ct)}</td><td>${spdMs(x.air)}</td><td>${x.len != null ? fx(x.len, 2) + ' m' : '–'}</td><td>${x.v != null ? fx(x.v, 2) : '–'}</td></tr>`).join('')}</table>`
    : '<p class="spd-note">Aucun appui trouvé : filme plus près, ou au ralenti.</p>';
  const AN = {ct: 0, fq: 0, sym: 0}, rows = (v.an?.rows || []).filter(r => !(r.k in AN));
  // Chaque ligne : le nom et la valeur sur la 1re ligne, puis le repère et, s'il y en a une, la raison du « à vérifier ».
  const LV = {good: 'Point fort', warn: 'À vérifier', bad: 'Point faible'};
  const body = rows.length ? `<div class="spd-b">${rows.map(r => { const [val, ...why] = r.txt.replace(/ · précision.*$/, '').replace(' de la longueur de jambe', ' de la jambe').split(' · ');
    return `<div class="spd-br"><i class="anad ${r.lvl}" title="${LV[r.lvl] || ''}"></i><b>${esc(r.n)}</b><em>${esc(val)}</em><small>Repère : ${esc(r.ref)}${why.length ? `<br><span class="w">${esc(why.join(' · '))}</span>` : ''}</small></div>`; }).join('')}</div>` : '<p class="spd-note">Pas d\'angle mesuré.</p>';
  const P = k => SPD.tab === k ? '' : ' hidden';
  return `<div class="spd">${seg}<div class="spd-p" data-spdp="sum"${P('sum')}>${hero}${sp}${grid}${calb}${note}</div><div class="spd-p" data-spdp="steps"${P('steps')}>${steps}${note}</div><div class="spd-p" data-spdp="body"${P('body')}>${body}</div></div>`;
}
// Dans la fiche de la vidéo : le chrono passe en haut, les anciennes cases (contact, fréquence, pas) disparaissent (même chose, en mieux).
const spdRes0 = anaResHtml;
anaResHtml = function (v) { const h = spdRes0.apply(this, arguments); if (vKind(v) !== 'run' || !v.an?.chrono) return h; return spdHtml(v) + h.replace(/^<div class="vres">[\s\S]*?<\/div><\/div>/, ''); };

/* ---------- 2 bis) Le bloc du haut : la vidéo et sa frise restent visibles quand on fait défiler les chiffres ----------
   (vidéo en largeur seulement : une vidéo en hauteur prendrait tout l'écran). Les lignes « Appuis » font sauter la vidéo
   à l'appui touché, sous les yeux. */
function spdDock() {
  const box = document.querySelector('.vbox'); if (!box || !VP.id) return;
  const v = vids().find(x => x.id === VP.id), C = v?.an?.chrono, key = C && !C.err ? `${v.an.at || ''}:${C.cal?.d || ''}:${C.steps?.length || 0}` : '';
  let dock = box.closest('.spd-dock');
  if (!key) { dock?.querySelector('[data-spdtl]')?.remove(); dock?.classList.remove('land'); return; }
  if (!dock) { dock = document.createElement('div'); dock.className = 'spd-dock'; box.parentNode.insertBefore(dock, box); dock.appendChild(box); }
  dock.classList.toggle('land', (C.ar || 1.7) > 1.1);
  const old = dock.querySelector('[data-spdtl]'); if (old && old.dataset.key === key) return;
  const h = document.createElement('div'); h.innerHTML = spdTl(v); const tl = h.firstElementChild; if (!tl) return; tl.dataset.key = key;
  old ? old.replaceWith(tl) : box.after(tl); spdSync();
}
// v222 · Sur ordinateur : la vidéo et ses commandes à gauche (elles restent en place), les chiffres à droite.
function spdPcCols() {
  if (!document.documentElement.classList.contains('pc') || innerWidth < 1000) return;
  const body = document.querySelector('#pane-body'), box = body?.querySelector('.vbox'); if (!box || body.querySelector(':scope > .vp-col')) return;
  const top = box.closest('.spd-dock') || box; if (top.parentElement !== body) return;
  const take = []; for (let n = top.nextElementSibling; n && n.matches('.vtime, .vctl, .seg.vsp, .seg.vsp + p.small'); n = n.nextElementSibling) take.push(n);
  const col = document.createElement('div'); col.className = 'vp-col'; body.insertBefore(col, top); col.append(top, ...take);
}
{ let q = 0; new MutationObserver(() => { if (!VP.id || q) return; q = requestAnimationFrame(() => { q = 0; try { spdDock(); spdPcCols(); } catch (e) {} }); }).observe(document.body, {childList: true, subtree: true}); }

/* ---------- 3) La frise suit la vidéo ; on la fait glisser au doigt pour avancer image par image ---------- */
function spdVid() { return document.querySelector('[data-vvid]'); }
function spdSync() {
  const tl = document.querySelector('[data-spdtl]'), el = spdVid(); if (!tl || !el || tl.dataset.spdtl !== VP.id) return;
  const v = vids().find(x => x.id === VP.id), C = v?.an?.chrono; if (!C?.curve) return;
  const slow = +v.slow || 1, t = el.currentTime / slow, t0 = +tl.dataset.t0, t1 = +tl.dataset.t1, cur = tl.querySelector('[data-spdcur]');
  if (cur) cur.style.left = Math.max(0, Math.min(100, (t - t0) / (t1 - t0) * 100)).toFixed(2) + '%';
  const q = C.curve; let m = null; if (q.length) { if (t <= q[0][0]) m = q[0][1]; else if (t >= q.at(-1)[0]) m = q.at(-1)[1]; else for (let k = 1; k < q.length; k++) if (q[k][0] >= t) { const a = q[k - 1], b = q[k]; m = a[1] + (b[1] - a[1]) * (t - a[0]) / Math.max(1e-6, b[0] - a[0]); break; } }
  const tt = tl.querySelector('[data-spdt]'), mm = tl.querySelector('[data-spdm]');
  if (tt) tt.textContent = fx(Math.max(0, t - (C.tz ?? C.span[0])), 2) + ' s'; if (mm) mm.textContent = m != null && t >= C.span[0] - .05 && t <= C.span[1] + .05 ? fx(Math.max(0, m), 1) + ' m' : '';
}
for (const ev of ['timeupdate', 'seeked', 'loadeddata']) document.addEventListener(ev, e => { if (e.target?.matches?.('[data-vvid]')) spdSync(); }, true);
document.addEventListener('play', e => { if (!e.target?.matches?.('[data-vvid]')) return; const el = e.target; cancelAnimationFrame(SPD.raf); const loop = () => { spdSync(); if (!el.paused) SPD.raf = requestAnimationFrame(loop); }; loop(); }, true);
function spdSeek(e, tr) { const el = spdVid(), tl = tr.closest('[data-spdtl]'); if (!el || !tl) return; const r = tr.getBoundingClientRect(), k = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
  const v = vids().find(x => x.id === VP.id), slow = +v?.slow || 1, t = (+tl.dataset.t0 + k * (+tl.dataset.t1 - +tl.dataset.t0)) * slow; if (!el.paused) el.pause(); el.currentTime = Math.min(t, (el.duration || t) - .001); spdSync(); }
document.addEventListener('pointerdown', e => { const tr = e.target.closest?.('[data-spdtr]'); if (!tr) return; e.preventDefault(); SPD.drag = tr; try { tr.setPointerCapture(e.pointerId); } catch (er) {} spdSeek(e, tr); try { oneHap(4); } catch (er) {} });
document.addEventListener('pointermove', e => { if (SPD.drag) spdSeek(e, SPD.drag); }, {passive: true});
addEventListener('pointerup', () => { SPD.drag = null; }); addEventListener('pointercancel', () => { SPD.drag = null; });

/* ---------- 4) Les plots : 2 touchers sur la vidéo + la distance ---------- */
function spdBoxPt(e) { const el = spdVid(); if (!el?.videoWidth) return null; const a = el.videoWidth / el.videoHeight, r = el.getBoundingClientRect(), w = r.width / r.height > a ? r.height * a : r.width, h = r.width / r.height > a ? r.height : r.width / a;
  const x = (e.clientX - r.left - (r.width - w) / 2) / w, y = (e.clientY - r.top - (r.height - h) / 2) / h; return x >= 0 && x <= 1 && y >= 0 && y <= 1 ? [+x.toFixed(4), +y.toFixed(4)] : null; }
function spdCalUi() { const row = document.querySelector('[data-spdcalrow]'); if (!row) return; const n = SPD.cal?.pts.length || 0; row.hidden = !SPD.cal;
  const msg = row.querySelector('[data-spdcalmsg]'); if (msg) msg.textContent = n === 0 ? 'Touche le 1er plot sur la vidéo' : n === 1 ? 'Touche le 2e plot' : 'Distance entre les 2 plots';
  row.querySelector('[data-spddl]').hidden = n < 2; row.querySelector('[data-spdok]').hidden = n < 2;
  document.querySelector('.vbox')?.classList.toggle('spd-calon', !!SPD.cal && n < 2); }
async function spdRecalc(id, patch) {
  const P = ANA.cache[id] || (ANA.cache[id] = await vdbGet('p:' + id)); if (!P) { toast('Lance d\'abord l\'analyse'); return; }
  vidUp(id, x => { const y = {...x, ...patch}; if (!patch.cal) delete y.cal; return y; });
  const v = vids().find(x => x.id === id), A = anaCompute(v, P); vidUp(id, x => ({...x, an: A}), true);
  const r = document.querySelector('[data-anares]'); if (r) r.innerHTML = anaResHtml(vids().find(x => x.id === id)); ANA.redraw?.(); spdSync(); try { oneHap(10); } catch (e) {}
}
document.addEventListener('pointerdown', e => { if (!SPD.cal || SPD.cal.pts.length >= 2 || !e.target.closest?.('.vbox')) return; const p = spdBoxPt(e); if (!p) return;
  e.preventDefault(); e.stopPropagation(); SPD.cal.pts.push(p); try { oneHap(8); } catch (er) {} spdCalUi(); ANA.redraw?.(); }, true);
document.addEventListener('click', e => { let b;
  if ((b = e.target.closest?.('[data-spdtab]'))) { SPD.tab = b.dataset.spdtab; document.querySelectorAll('[data-spdtab]').forEach(x => x.setAttribute('aria-selected', x === b)); document.querySelectorAll('[data-spdp]').forEach(p => { p.hidden = p.dataset.spdp !== SPD.tab; }); try { oneHap(5); } catch (er) {} return; }
  if ((b = e.target.closest?.('[data-spdgo]'))) { const el = spdVid(), v = vids().find(x => x.id === VP.id); if (el) { el.pause(); el.currentTime = +b.dataset.spdgo * (+v?.slow || 1) + .001; if (!el.closest('.spd-dock.land')) el.closest('.vbox')?.scrollIntoView({behavior: 'smooth', block: 'center'}); oneHap?.(8); } return; }
  if (e.target.closest?.('[data-spdcal]')) { SPD.cal = {id: VP.id, pts: []}; spdVid()?.pause(); spdCalUi(); if (!spdVid()?.closest('.spd-dock.land')) spdVid()?.closest('.vbox')?.scrollIntoView({behavior: 'smooth', block: 'center'}); return; }
  if (e.target.closest?.('[data-spdcalq]')) { SPD.cal = null; spdCalUi(); ANA.redraw?.(); return; }
  if (e.target.closest?.('[data-spdcalx]')) { SPD.cal = null; spdRecalc(VP.id, {}); return; }
  if (e.target.closest?.('[data-spdok]')) { const d = parseFloat(String(document.querySelector('[data-spdd]')?.value || '').replace(',', '.')), c = SPD.cal;
    if (!c || c.pts.length < 2 || !(d > 0)) { toast('Indique la distance en mètres'); return; }
    SPD.cal = null; spdCalUi(); spdRecalc(c.id, {cal: {a: c.pts[0], b: c.pts[1], d}}); toast('Plots enregistrés'); }
});

/* ---------- 5) Sur le bonhomme : les angles, la longueur du pas, les plots ---------- */
const spdAngOf = (a, b, c) => { const ux = a[0] - b[0], uy = a[1] - b[1], wx = c[0] - b[0], wy = c[1] - b[1], n = Math.hypot(ux, uy) * Math.hypot(wx, wy); return n ? Math.acos(Math.max(-1, Math.min(1, (ux * wx + uy * wy) / n))) * 180 / Math.PI : NaN; };
function spdPill(g, x, y, t, col) { g.save(); g.font = '600 11px system-ui, sans-serif'; const w = g.measureText(t).width + 10; g.fillStyle = 'rgba(0,0,0,.62)'; g.beginPath(); g.roundRect?.(x - w / 2, y - 9, w, 18, 9); if (!g.roundRect) g.rect(x - w / 2, y - 9, w, 18); g.fill();
  g.fillStyle = col || '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y + .5); g.restore(); }
const spdDraw0 = anaDraw;
anaDraw = function (g, p, P, X, Y, s = 1) {
  spdDraw0.apply(this, arguments);
  try {
    const live = g.canvas?.classList?.contains('vpose'), v = live ? vids().find(x => x.id === VP.id) : null;
    if (p && (!live || (g.canvas.clientHeight || 0) > 150)) {
      const P2 = i => [X(p[i][0]), Y(p[i][1])], vis = i => p[i][2] > .35;
      for (const [a, b, c, col] of [[23, 25, 27, '#64D2FF'], [24, 26, 28, '#FF9F0A'], [11, 13, 15, '#64D2FF'], [12, 14, 16, '#FF9F0A']]) if (vis(a) && vis(b) && vis(c)) {
        const ang = spdAngOf(P2(a), P2(b), P2(c)); if (Number.isFinite(ang)) { const k = P2(b), side = (p[b][0] > (p[a][0] + p[c][0]) / 2) ? 1 : -1; spdPill(g, k[0] + side * 22, k[1], Math.round(ang) + '°', col); } } }
    if (!v) return;
    const el = spdVid(), C = v.an?.chrono, slow = +v.slow || 1, t = el ? el.currentTime / slow : -1, gx = x => X(x * P.W), gy = y => Y(y * P.H);
    // Le pas en cours : du pied d'avant au pied d'appui, avec sa longueur.
    const St = C?.steps || [], k = St.findIndex(x => t >= x.t - .005 && t <= x.t + x.ct + .03);
    if (k > 0 && St[k - 1].len != null) { const a = St[k - 1], b = St[k], y = Math.max(gy(a.fy), gy(b.fy)) + 10;
      g.save(); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(gx(a.fx), y); g.lineTo(gx(b.fx), y); g.stroke(); g.setLineDash([]);
      for (const z of [a, b]) { g.beginPath(); g.moveTo(gx(z.fx), y - 6); g.lineTo(gx(z.fx), y + 6); g.stroke(); } g.restore();
      spdPill(g, (gx(a.fx) + gx(b.fx)) / 2, y + 16, fx(a.len, 2) + ' m'); }
    // Les plots (enregistrés, ou en train d'être posés).
    const pts = SPD.cal?.id === v.id ? SPD.cal.pts : v.cal ? [v.cal.a, v.cal.b] : [];
    pts.forEach((q, j) => { const x = gx(q[0]), y = gy(q[1]); g.save(); g.fillStyle = '#FFD60A'; g.beginPath(); g.moveTo(x, y - 16); g.lineTo(x + 7, y); g.lineTo(x - 7, y); g.closePath(); g.fill(); g.restore(); spdPill(g, x, y + 14, j ? (SPD.cal ? '2' : fx(v.cal.d, 0) + ' m') : (SPD.cal ? '1' : '0 m'), '#FFD60A'); });
    if (pts.length === 2 && !SPD.cal) { const y = Math.max(gy(pts[0][1]), gy(pts[1][1])) + 30; g.save(); g.strokeStyle = 'rgba(255,214,10,.7)'; g.setLineDash([3, 5]); g.beginPath(); g.moveTo(gx(pts[0][0]), y); g.lineTo(gx(pts[1][0]), y); g.stroke(); g.restore(); }
  } catch (e) {}
};

/* ---------- 6) Garder le résultat (le connecteur Claude le lit : question « Ma dernière vidéo ») ---------- */
function spdLog(id) {
  const v = vids().find(x => x.id === id), A = v?.an; if (!A || A.err) return;
  const C = A.chrono, k = {};
  if (A.kind === 'run') { if (C?.top) k['vitesse max'] = fx(C.top.v, 2) + ' m/s'; if (C?.avg) k['vitesse moyenne'] = fx(C.avg.v, 2) + ' m/s'; if (C?.splits?.length >= 2) k['temps sur ' + fx(C.splits.at(-1).d, 0) + ' m'] = fx(C.splits.at(-1).t, 2) + ' s';
    if (A.key?.ct) k.contact = Math.round(A.key.ct * 1000) + ' ms'; if (A.key?.fq) k['fréquence'] = fx(A.key.fq, 2) + ' pas/s'; if (C?.len) k['pas'] = fx(C.len.m, 2) + ' m'; if (C?.prec > 20) k['précision'] = '± ' + C.prec + ' ms'; }
  else if (A.L2) Object.assign(k, A.L2.k || {});
  const rows = A.rows || [], cue = typeof anaIntent === 'function' ? anaIntent(vKind(v), rows, v.coach) : '';
  const bad = rows.filter(r => r.lvl === 'bad').slice(0, 3).map(r => r.n), e = {id, date: v.d || TODAY, kind: A.kind === 'run' ? (A.sled ? 'traîneau' : 'sprint') : 'muscu', name: v.title || '', k, cue, faibles: bad};
  S.app = {...(S.app || {}), vres: [...(S.app?.vres || []).filter(x => x.id !== id), e].slice(-12)};
  try { dbSet('settings/app', {...S.app, updatedAt: new Date().toISOString()}); } catch (er) {}
}
const spdGo0 = anaGo;
anaGo = async function (id) { await spdGo0.apply(this, arguments); try { spdLog(id); } catch (e) {} spdSync(); };

/* ---------- 7) Dans T · Profil : le chrono en premier ---------- */
const spdPro0 = proAnaCards;
proAnaCards = function () {
  const h = spdPro0.apply(this, arguments), rec = (a, b) => (b.taken || b.at || 0) - (a.taken || a.at || 0);
  // Dernier sprint mesuré (vitesse max, ou vitesse sur le passage filmé quand il est court ; pas le traîneau).
  const L = vids().filter(v => vKind(v) === 'run' && !v.an?.sled && (v.an?.chrono?.top || v.an?.chrono?.avg?.v)).sort(rec), c = L[0]?.an?.chrono;
  const card = `<button type="button" class="card spd-pro" data-proana="run"><span class="eyebrow">Chrono sprint</span>${c ? `<b class="spd-pv">${fx(c.top ? c.top.v : c.avg.v, 2)}<small> m/s</small></b><small>${c.top ? 'vitesse max' : 'vitesse filmée'} · ${esc(L[0].title || '')}</small>` : '<b class="spd-pv">Filme ton sprint</b><small>De côté, caméra fixe : vitesse, appuis, angles</small>'}</button>`;
  // v222 : la dernière série de musculation mesurée (vitesse de la barre, perte de vitesse).
  const LL = vids().filter(v => vKind(v) === 'lift' && v.an?.L2).sort(rec), m = LL[0]?.an?.L2;
  const card2 = `<button type="button" class="card spd-pro" data-proana="lift"><span class="eyebrow">Vitesse de barre</span>${m ? `<b class="spd-pv">${fx(m.best, 2)}<small> m/s</small></b><small>${m.loss != null ? `perte ${Math.round(m.loss)} %` : 'meilleure répétition'} · ${esc(LL[0].title || '')}</small>` : '<b class="spd-pv">Filme ta série</b><small>De côté : vitesse de chaque répétition, point dur</small>'}</button>`;
  return h.replace('<div class="sec-label">Mes analyses vidéo</div>', `<div class="sec-label">Mes analyses vidéo</div><div class="spd-pros">${card}${card2}</div>`);
};
