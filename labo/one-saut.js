/* ================= Viser juste (v261) =================
   Oscar, le 30 décembre : « on reste appuyé, là il y a une loupe qui apparaît au-dessus […] 3 lignes comme une cible […] où le milieu, il n'y a rien ».
   La même loupe sert aux plots de la course et aux repères des sauts : l'image grossie 3 fois au-dessus du doigt, 3 traits, le centre vide. */
const LOU = {el: null, R: 66};
function louTarget(g, x, y, k = 1, c = '#22e6ff') {
  const L = [[-1, 0], [1, 0], [0, 1]];
  for (const [w, s] of [[5, 'rgba(0,0,0,.6)'], [2.2, c]]) { g.strokeStyle = s; g.lineWidth = w * Math.sqrt(k); g.lineCap = 'butt'; g.beginPath(); for (const [a, b] of L) { g.moveTo(x + a * 6 * k, y + b * 6 * k); g.lineTo(x + a * 17 * k, y + b * 17 * k); } g.stroke(); }
}
// src : la vidéo (ou l'image) ; sx, sy : le point visé, en pixels de la vidéo ; k : pixels de la vidéo par pixel d'écran ; cx, cy : le doigt.
function louShow(src, sx, sy, k, cx, cy) {
  const R = LOU.R, D = 2 * R, dpr = Math.min(3, devicePixelRatio || 1); let c = LOU.el;
  if (!c) { c = LOU.el = document.createElement('canvas'); c.className = 'lou'; c.setAttribute('aria-hidden', 'true'); c.width = c.height = D * dpr; c.style.cssText = `width:${D}px;height:${D}px`; document.body.appendChild(c); }
  const g = c.getContext('2d'), w = D * k / 3; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, D, D); g.imageSmoothingQuality = 'high';
  try { g.drawImage(src, sx - w / 2, sy - w / 2, w, w, 0, 0, D, D); } catch (e) {}
  louTarget(g, R, R, 1.6);
  // Au-dessus du doigt ; trop haut dans l'écran, la loupe passe sur le côté.
  let x = cx, y = cy - R - 46; if (y < R + 8) { y = Math.max(R + 8, cy); x = cx + (cx > innerWidth / 2 ? -1 : 1) * (R + 54); }
  c.style.transform = `translate(${(clamp(x, R + 6, innerWidth - R - 6) - R).toFixed(1)}px,${(y - R).toFixed(1)}px)`;
}
function louHide() { LOU.el?.remove(); LOU.el = null; }
/* L'écart entre 2 points posés au sol, en mètres. ppm : pixels par mètre là où il court ; fy : la ligne du sol sous ses pieds (pixels).
   Le téléphone est à la hanche (environ 1 m) : un point du sol plus bas dans l'image est plus près, donc plus grand ; sa distance au téléphone s'en déduit.
   Avant la v261 : l'écart à l'horizontale seulement, et la même échelle partout. Des plots filmés en biais donnaient bien trop court. */
function solGap(a, b, W, H, ppm, fy, hc = 1) {
  if (!(ppm > 0)) return null; const f = .78 * Math.max(W, H), at = q => { const s = Math.max(.35 * ppm, Math.min(3 * ppm, fy > 0 ? ppm + (q[1] * H - fy) / hc : ppm)); return [(q[0] - .5) * W / s, f / s]; };
  const p = at(a), q = at(b), d = Math.hypot(p[0] - q[0], p[1] - q[1]); return d >= .5 && d <= 100 ? +d.toFixed(1) : null;
}

/* ================= Les tests de saut filmés (v261) =================
   Oscar, le 30 décembre : « vraiment aussi précis que My Jump […] que l'application puisse détecter le moment où le test commence et où il finit […]
   un œil humain qui passe derrière pour bien valider : à ce moment-là les pieds décollent, à ce moment-là les pieds atterrissent […] mémorisée sur la date du jour de la vidéo ».
   · La méthode est celle de My Jump : le temps entre la 1re image où les pieds ne touchent plus et la 1re image où ils retouchent, puis h = g·t²/8.
     Face à une plateforme de force : 1,1 cm d'écart (Balsalobre-Fernández 2015). Des capteurs portés sur le corps : 5 à 8 cm (Myotest, Casartelli 2010).
   · Trois regards sur la vidéo : un rapide partout (5 images par seconde) pour trouver les sauts ; un serré autour de chacun (60 par seconde) ; puis toutes
     les images autour de chaque décollage et de chaque atterrissage, où la semelle est suivie au pixel. Oscar valide ensuite chaque image.
   · La chute du corps vérifie la vitesse de la vidéo : en l'air, elle doit valoir 9,81 m/s². Un ralenti sans étiquette est reconnu comme ça.
   La vidéo ne quitte jamais le téléphone. */
const SJT = {
  cmj: {k: 'v', L: ['Mains sur les hanches, du début à la fin.', 'Descends vite, saute le plus haut possible.', 'Atterris jambes tendues, sur la pointe.']},
  abk: {k: 'v', L: ['Bras libres : sers-toi de ton élan.', 'Descends vite, saute le plus haut possible.', 'Atterris jambes tendues, sur la pointe.']},
  sj: {k: 'v', L: ['Mains sur les hanches, cuisses à 90°.', 'Tiens 2 secondes, puis saute sans redescendre.', 'Atterris jambes tendues, sur la pointe.']},
  cmju: {k: 'v', L: ['Sur une jambe, mains sur les hanches.', 'Saute le plus haut possible.', 'Atterris sur le même pied, jambe tendue.']},
  rsimod: {k: 'v', st: 1, L: ['Debout, immobile 2 secondes.', 'Descends et saute, le plus vite et le plus haut possible.', 'Atterris jambes tendues, sur la pointe.']},
  dj: {k: 'dj', L: ['Debout sur la box, mains sur les hanches.', 'Laisse-toi tomber, sans sauter de la box.', 'Au sol : rebondis tout de suite, le plus haut possible.']},
  rj105: {k: 'seq', L: ['Un saut, puis 10 rebonds sans t\'arrêter.', 'Le plus haut possible, le moins longtemps au sol.', 'Jambes presque tendues.']},
  pogo: {k: 'seq', L: ['10 rebonds, chevilles raides.', 'Genoux presque tendus.', 'Le moins longtemps possible au sol.']},
  broad: {k: 'h', L: ['Pointes de pieds derrière la ligne.', 'Saute le plus loin possible, reste sur tes pieds.', '2 repères au sol, sur ta ligne de saut, à une distance connue.']},
  triple: {k: 'h', L: ['Pointes de pieds derrière la ligne.', '3 bonds enchaînés, tiens la dernière réception.', '2 repères au sol, sur ta ligne de saut, à une distance connue.']}
};
VT.broad ||= {n: 'Saut en longueur sans élan', what: 'Pieds joints, le plus loin possible. Ta puissance vers l\'avant.', film: 'jump', marks: 'cmj'}; VT.triple ||= {n: 'Triple bond', what: '3 bonds enchaînés, sans élan. Ta puissance vers l\'avant.', film: 'jump', marks: 'cmj'};
const SJN = {st: ['Début de la descente', '1re image où tes hanches descendent'], c: ['Contact', '1re image où un pied touche le sol'], to: ['Décollage', '1re image où tes pieds ne touchent plus le sol'], ld: ['Atterrissage', '1re image où un pied retouche le sol']};
let SJP = null, SJLM = null;
const sjMed = L => { const s = L.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? s[s.length >> 1] : NaN; }, sjPct = (L, p) => { const s = L.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.max(0, Math.round(p * (s.length - 1))))] : NaN; };

/* ---------- lire la vidéo : l'heure exacte de chaque image ---------- */
// Une vidéo filmée dans l'appli peut sortir en WebM : l'heure de chaque image est écrite devant elle.
async function sjWebm(f) {
  try {
    const d = new DataView(await f.arrayBuffer()), N = d.byteLength; if (d.getUint32(0) !== 0x1A45DFA3) return null; const T = []; let tc = 0, sc = 1e6;
    const id = p => { const b = d.getUint8(p), n = b >= 128 ? 1 : b >= 64 ? 2 : b >= 32 ? 3 : 4; let v = 0; for (let i = 0; i < n; i++) v = v * 256 + d.getUint8(p + i); return [v, n]; }, sz = p => { const b = d.getUint8(p); let n = 1, m = 128; while (n < 8 && !(b & m)) { n++; m >>= 1; } let v = b & (m - 1), un = v === m - 1; for (let i = 1; i < n; i++) { const x = d.getUint8(p + i); v = v * 256 + x; if (x !== 255) un = false; } return [un ? Infinity : v, n]; };
    const walk = (a, b) => { let p = a; while (p + 2 < b) { const [i, n] = id(p), [s, m] = sz(p + n), q = p + n + m, e = Math.min(b, q + s);
      if (i === 0x18538067 || i === 0x1F43B675 || i === 0xA0 || i === 0x1549A966) walk(q, e); else if (i === 0xE7 || i === 0x2AD7B1) { let v = 0; for (let k = q; k < e; k++) v = v * 256 + d.getUint8(k); if (i === 0xE7) tc = v; else sc = v; } else if (i === 0xA3 || i === 0xA1) T.push((tc + d.getInt16(q + 1)) * sc / 1e9);
      if (s === Infinity && (i === 0x1F43B675 || i === 0x18538067)) return; p = q + s; } }; walk(0, N);
    const L = T.sort((a, b) => a - b); return L.length > 5 ? L.map(t => t - L[0]) : null;
  } catch (e) { return null; }
}
async function sjOpen(f, live) {
  const E = await TV.engine, M = await E.vidMeta(f), el = E.anVidEl(f), url = el.src; el.style.cssText = 'position:fixed;left:-10px;top:0;width:2px;height:2px;opacity:0;pointer-events:none';
  await new Promise((ok, ko) => { el.onloadeddata = ok; el.onerror = () => ko(new Error('Vidéo illisible sur ce téléphone')); setTimeout(ok, 8000); });
  if (!Number.isFinite(el.duration)) { el.currentTime = 1e9; await new Promise(r => { el.addEventListener('durationchange', r, {once: true}); setTimeout(r, 3000); }); await E.anSeek(el, 0); }
  const D = el.duration, W = el.videoWidth, H = el.videoHeight; if (!W || !(D > 0)) throw new Error('Vidéo illisible sur ce téléphone');
  let P = M.pts; if (!P) P = await sjWebm(f); let L = E.vidTimes(P, D, 0, D, 1e9)?.L;
  if (!L) { const fps = M.fps || 30; L = Array.from({length: Math.floor(D * fps)}, (_, i) => [i / fps, Math.min(D - .001, (i + .4) / fps)]); }
  const dt = sjMed(L.slice(1).map((x, i) => x[0] - L[i][0])), ms = live ? Date.now() : M.taken || f.lastModified || Date.now();
  return {E, M, el, url, f, W, H, D, L, T: L.map(x => x[0]), n: L.length, dt, slow: M.slow || 1, day: live ? TODAY : E.vidDayOf(ms), sure: !!(live || M.taken), live: !!live};
}
const sjCap = V => { const c = V.slow / V.dt; return [24, 25, 30, 48, 50, 60, 90, 100, 120, 200, 240, 480, 960].find(k => Math.abs(c / k - 1) < .06) || Math.round(c); };
const sjIdx = (V, t) => { let a = 0, b = V.n - 1; while (a < b) { const m = (a + b) >> 1; if (V.T[m] < t - 1e-6) a = m + 1; else b = m; } return a; };   // la 1re image à partir de l'instant t
const sjNear = (V, t) => { const i = sjIdx(V, t); return i > 0 && t - V.T[i - 1] < V.T[i] - t ? i - 1 : i; };

/* ---------- trouver les corps ---------- */
async function sjEye(V, i, box, N = 448) {   // box : [x, y, côté] ; rend les corps vus, en pixels de la vidéo
  const c = V.cv ||= document.createElement('canvas'), g = V.cg ||= c.getContext('2d'), s = box ? box[2] : Math.max(V.W, V.H), x0 = box ? box[0] : 0, y0 = box ? box[1] : 0, w = box ? N : Math.round(N * V.W / s), h = box ? N : Math.round(N * V.H / s), k = s / N;
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } await V.E.anSeek(V.el, V.L[i][1]); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.drawImage(V.el, x0, y0, w * k, h * k, 0, 0, w, h);
  V.ts = Math.max(performance.now(), (V.ts || 0) + 700); let r = null; try { r = SJLM.detectForVideo(c, SJLM.ts = Math.max(V.ts, (SJLM.ts || 0) + 700)); } catch (e) {}
  return (r?.landmarks || []).map(p => { const q = p.map(z => [x0 + z.x * w * k, y0 + z.y * h * k, z.visibility ?? 1]), fy = Math.max(q[29][1], q[30][1], q[31][1], q[32][1]); return {p: q, foot: fy, hip: (q[23][1] + q[24][1]) / 2, hx: (q[23][0] + q[24][0]) / 2, h: fy - q[0][1], leg: Math.max(Math.hypot(q[23][0] - q[27][0], q[23][1] - q[27][1]), Math.hypot(q[24][0] - q[28][0], q[24][1] - q[28][1])), ok: [11, 12, 23, 24].reduce((a, j) => a + q[j][2], 0) / 4 > .5 && Math.max(q[27][2], q[28][2]) > .4}; }).filter(b => b.ok && b.h > .12 * V.H);
}
// 1er regard : 5 images par seconde (vraies). Le plus grand corps de l'image est celui qui saute.
async function sjScan(V, on, say) {
  const st = Math.max(.2 * V.slow, V.D / 700), O = []; for (let t = V.T[0]; t <= V.T.at(-1); t += st) { if (!on()) return null; const i = sjNear(V, t), B = await sjEye(V, i), b = B.sort((p, q) => q.h - p.h)[0]; if (b) O.push({t: V.T[i], ...b}); say(t / V.D); }
  return O;
}
// Les moments où les deux pieds sont au-dessus du sol d'avant ET d'après. Marcher, se placer ou poser le téléphone ne donne jamais ça.
function sjFind(O, slow, kind) {
  const R = [], tr = (a, b) => O.filter(o => o.t >= a * slow && o.t <= b * slow);
  for (const o of O) { const t = o.t / slow, B = tr(t - 1.6, t - .19), A = tr(t + .19, t + 1.6), hb = sjPct([...A, ...B, o].map(x => x.h), .85), fa = sjPct(A.map(x => x.foot), kind === 'seq' ? .92 : .75), fb = sjPct(B.map(x => x.foot), kind === 'seq' ? .92 : .75); if (!A.length || (kind !== 'dj' && !B.length)) continue;
    const up = Math.min(fa, kind === 'dj' ? 1e9 : fb) - o.foot; if (up > .055 * hb && Math.abs(o.h / hb - 1) < .45) R.push({t, up: up / hb, hb}); }
  const C = []; for (const r of R) { const l = C.at(-1); if (l && r.t - l.b <= (kind === 'seq' ? .95 : .47)) { l.b = r.t; l.up = Math.max(l.up, r.up); l.n++; } else C.push({a: r.t, b: r.t, up: r.up, hb: r.hb, n: 1}); }
  // Quelqu'un qui court à travers l'image : ses foulées ne sont pas des sauts sur place.
  const goes = c => { const L = tr(c.a - .35, c.b + .35).map(o => o.hx); return L.length > 1 && (Math.max(...L) - Math.min(...L)) / c.hb > .8 * Math.max(1, c.b - c.a); };
  return C.filter(c => (kind === 'h' || !goes(c)) && (kind === 'seq' ? c.b - c.a > .7 : kind === 'dj' ? true : c.b - c.a < (kind === 'h' ? 3 : 1.05)));
}

/* ---------- 2e regard : 60 images par seconde autour du saut ---------- */
async function sjDense(V, O, c, kind, on, say) {
  const s = V.slow, [a, b] = kind === 'dj' ? [Math.max(c.a - .3, c.b - 2), c.b + .75] : kind === 'seq' ? [c.a - .7, c.b + .6] : [c.a - (kind === 'h' ? .8 : 1.7), c.b + .75], st = Math.max(V.dt, s / 60), Q = O.filter(o => o.t >= (a - .5) * s && o.t <= (b + .5) * s), F = []; if (!Q.length) return null;
  const at = t => { let i = Q.findIndex(o => o.t >= t); if (i < 0) i = Q.length - 1; const q = Q[i], p = Q[Math.max(0, i - 1)], u = q === p ? 0 : clamp((t - p.t) / (q.t - p.t), 0, 1), m = o => [o.hx, (o.foot + o.p[0][1]) / 2]; return [0, 1].map(j => m(p)[j] + (m(q)[j] - m(p)[j]) * u); }, S = 1.7 * c.hb; let last = -1;
  for (let t = a * s; t <= b * s; t += st) { if (!on()) return null; const i = sjNear(V, t); if (i === last || i < 0 || i >= V.n) continue; last = i; const [x, y] = at(t), B = await sjEye(V, i, [x - S / 2, y - S / 2, S]), z = B.sort((p, q) => Math.hypot(p.hx - x, p.hip - y) - Math.hypot(q.hx - x, q.hip - y))[0]; if (z) F.push({i, t: V.T[i] / s, ...z}); say((t / s - a) / (b - a)); }
  return F.length > 20 ? F : null;
}
// Au sol ou en l'air. Le bonhomme voit la pointe monter dès que les talons se lèvent (4 % de la taille, jusqu'à 14 centièmes trop tôt) : ses pieds ne servent donc qu'à voir
// le vol, pas ses bords. Le vol est une chute libre : les instants où le pied passe au quart de sa hauteur donnent la durée entière, donc les deux bords, à 1 ou 2 centièmes près.
function sjAir(F, hb, seq, far) {   // des rebonds : en l'air les trois quarts du temps, le sol se lit plus bas
  const n = F.length, md = F.map((f, i) => sjMed([F[i - 1]?.foot ?? f.foot, f.foot, F[i + 1]?.foot ?? f.foot])), fl = F.map(f => sjPct(F.filter(g => Math.abs(g.t - f.t) < .42).map(g => g.foot), seq ? .92 : .8)), up = md.map((y, i) => (fl[i] - y) / hb), J = [], G = []; let a = null;
  up.forEach((u, i) => { if (u > .055) a ??= i; if (a != null && (u <= .055 || i === n - 1)) { J.push([a, i - 1]); a = null; } });
  for (const j of J) { const l = G.at(-1); if (l && F[j[0]].t - F[l[1]].t < .045) l[1] = j[1]; else G.push(j); }
  return G.map(([p, q]) => { let m = p; for (let i = p; i <= q; i++) if (up[i] > up[m]) m = i; const P = sjMed(up.slice(Math.max(p, m - 2), Math.min(q, m + 2) + 1)), h0 = far ? .04 : 0, z = h0 + .35 * (P - h0), X = (i, k) => { while (i > 0 && i < n - 1 && up[i] > z) i += k; if (i === m) return F[m].t; const u = up[i], v = up[i - k], w = v === u ? 0 : (z - u) / (v - u); return F[i].t + (F[i - k].t - F[i].t) * w; }, t0 = X(m, -1), t1 = X(m, 1), T = (t1 - t0) / Math.sqrt(1 - .35), c = (t0 + t1) / 2; return {to: c - T / 2, ld: c + T / 2, up: P, p, q}; }).filter(j => j.ld - j.to > .17 && j.ld - j.to < 1.05 && j.up > .07);
}
// En l'air, les hanches tombent à 9,81 m/s² : l'échelle vient de la taille. Le rapport dit si la vitesse de la vidéo est la bonne.
function sjFall(F, j, hcm) {
  const L = F.filter(f => f.t > j.to + .03 && f.t < j.ld - .03); if (L.length < 5) return null; const m = sjMed(L.map(f => f.t)); let s = [0, 0, 0, 0, 0], y = [0, 0, 0]; for (const f of L) { const u = f.t - m, v = f.hip; let p = 1; for (let k = 0; k < 5; k++) { s[k] += p; if (k < 3) y[k] += p * v; p *= u; } }
  const M = [[s[0], s[1], s[2], y[0]], [s[1], s[2], s[3], y[1]], [s[2], s[3], s[4], y[2]]]; for (let k = 0; k < 3; k++) for (let r = 0; r < 3; r++) if (r !== k) { const q = M[r][k] / M[k][k]; for (let z = k; z < 4; z++) M[r][z] -= q * M[k][z]; }
  const acc = 2 * M[2][3] / M[2][2], ppm = sjPct(F.map(f => f.leg), .9) / (.49 * hcm / 100); return {r: acc / ppm / GRAV, ppm};
}

/* ---------- 3e regard : la semelle, suivie au pixel sur toutes les images ---------- */
// tm : le milieu d'un vol voisin. À cet instant le sol est vide : on l'enlève de chaque image, et il ne reste que la chaussure qui bouge.
async function sjEdge(V, F, t, hb, land, on, tm, ve, ppm, gs = 9, far = false) {
  const s = V.slow, R = far ? .11 : Math.max(Math.min(.075, ve ? .13 * ve / GRAV / .47 : .06), 4 * V.dt / s), f0 = F.reduce((m, f) => Math.abs(f.t - (land ? t - .03 : t + .03)) < Math.abs(m.t - (land ? t - .03 : t + .03)) ? f : m, F[0]), lo = [29, 30, 31, 32].map(k => f0.p[k]).sort((p, q) => q[1] - p[1])[0];
  // On part de l'image où le pied est en l'air et on va vers le sol : là, la semelle s'arrête.
  const Rg = Math.min(R, Math.max(gs, 4 * V.dt / s));   // côté sol : un contact court ne doit pas laisser entrer le rebond d'après
  let I = []; for (let i = sjNear(V, (t - (land ? R : Rg)) * s); i <= Math.min(V.n - 1, sjNear(V, (t + (land ? Rg : R)) * s)); i++) if (i >= 0) I.push(i); if (!land) I.reverse(); if (I.length < 6) return null;
  const S = Math.round(.42 * hb), k = Math.min(1, 260 / S), N = Math.round(S * k), x0 = lo[0] - S * .55, y0 = lo[1] - S * .55, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', {willReadFrequently: true}), G = [], fm = F.reduce((m, f) => Math.abs(f.t - tm) < Math.abs(m.t - tm) ? f : m, F[0]), gy = Math.round((fm.foot + .035 * hb - y0) * k); let BG = null;   // au-dessus de gy, le pied en plein vol laisse un fantôme dans l'image du sol : on n'y regarde pas
  for (const i of [sjNear(V, tm * s), ...I]) { if (!on()) return null; await V.E.anSeek(V.el, V.L[i][1]); g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.drawImage(V.el, x0, y0, S, S, 0, 0, N, N); const d = g.getImageData(0, 0, N, N).data, L = new Float32Array(N * N); for (let q = 0; q < L.length; q++) L[q] = .3 * d[q * 4] + .59 * d[q * 4 + 1] + .11 * d[q * 4 + 2]; if (!BG) { BG = L; continue; } for (let q = 0; q < L.length; q++) L[q] = q < gy * N ? 0 : L[q] - BG[q]; G.push(L); }
  // La pointe du pied à la 1re image (en l'air) : les pixels les plus bas qui ne sont pas du sol. Une ombre est pâle : le seuil la laisse de côté.
  const fA = F.reduce((m, f) => Math.abs(f.i - I[0]) < Math.abs(m.i - I[0]) ? f : m, F[0]), P0 = [31, 32, 29, 30].map(q => fA.p[q]).sort((p, q) => q[1] - p[1])[0], w = Math.max(5, Math.round(.034 * hb * k)), hh = Math.max(5, Math.round(.03 * hb * k)), g0 = G[0], C0 = []; let px = (P0[0] - x0) * k, py = (P0[1] - y0) * k;
  for (const z of [0, .03, .06]) C0.push([px, py - z * hb * k - hh * .7]);
  for (const q of [.45, .7]) { const X0 = Math.max(0, Math.round(px - .16 * hb * k)), X1 = Math.min(N - 1, Math.round(px + .16 * hb * k)), y1 = Math.max(0, Math.round(py - .1 * hb * k)), y2 = Math.min(N - 1, Math.round(py + .07 * hb * k)), A = []; for (let y = y1; y <= y2; y++) for (let x = X0; x <= X1; x++) A.push(Math.abs(g0[y * N + x])); const th = Math.max(16, q * sjPct(A, .93)), nd = Math.max(3, Math.round(.008 * hb * k)); let yb = -1, xs = [];
    for (let y = y2; y >= y1 && yb < 0; y--) { const L = []; for (let x = X0; x <= X1; x++) if (Math.abs(g0[y * N + x]) > th) L.push(x); if (L.length >= nd) { yb = y; for (let v = Math.max(y1, y - Math.round(.012 * hb * k)); v <= y; v++) for (let x = X0; x <= X1; x++) if (Math.abs(g0[v * N + x]) > th) xs.push(x); } }
    if (yb >= 0) C0.push([sjMed(xs), yb - hh * .75]); }
  const mx = Math.max(3, Math.ceil(.034 * hb * k * Math.max(1, V.dt / s * 200))), ssd = (A, B, ax, ay, bx, by) => { let e = 0, n = 0; for (let v = -hh; v <= hh; v += 1) for (let u = -w; u <= w; u += 1) { const x1 = ax + u, y1 = ay + v, x2 = bx + u, y2 = by + v; if (x1 < 0 || y1 < 0 || x2 < 0 || y2 < 0 || x1 >= N || x2 >= N || y1 >= N || y2 >= N) continue; const z = A[y1 * N + x1] - B[y2 * N + x2]; e += Math.min(z * z, 2500); n++; } return n > w * hh ? e / n : 1e9; };
  // Plusieurs points de départ sur la chaussure : une ombre nette au sol, ou l'autre pied, peut en tromper un. On garde celui qui va à la vitesse d'une vraie chute, puis s'arrête net.
  const all = []; for (const [X0, Y0] of C0) { px = X0; py = Y0; const Y = [py];
  let vx = 0, vy = 0; const hz = far ? 1.4 : .6; for (let q = 1; q < G.length; q++) { const ax = Math.round(px), ay = Math.round(py); let b = [1e18, 0, 0]; for (let dy = -Math.ceil(mx * .35); dy <= mx; dy++) for (let dx = -Math.ceil(mx * hz); dx <= Math.ceil(mx * hz); dx++) { const e = ssd(G[q - 1], G[q], ax, ay, ax + dx, ay + dy) * (1 + .0015 * ((dx - vx) ** 2 + (dy - vy) ** 2)); if (e < b[0]) b = [e, dx, dy]; }
    const e0 = ssd(G[q - 1], G[q], ax, ay, ax + b[1], ay + b[2] - 1), e1 = ssd(G[q - 1], G[q], ax, ay, ax + b[1], ay + b[2]), e2 = ssd(G[q - 1], G[q], ax, ay, ax + b[1], ay + b[2] + 1), den = e0 - 2 * e1 + e2, sub = den > 0 && e0 < 1e8 && e2 < 1e8 ? clamp((e0 - e2) / (2 * den), -.5, .5) : 0; px += b[1]; py += b[2] + sub; vx = b[1]; vy = b[2]; Y.push(py); }
  // Deux droites : la semelle bouge, puis ne bouge plus. Leur croisement est l'instant cherché, entre deux images.
  const T = I.map(i => V.T[i] / s), n = T.length, lin = (a, b) => { let m = 0, sx = 0, sy = 0, xx = 0, xy = 0; for (let q = a; q < b; q++) { const x = T[q] - T[0]; m++; sx += x; sy += Y[q]; xx += x * x; xy += x * Y[q]; } const z = m * xx - sx * sx, A = z ? (m * xy - sx * sy) / z : 0, B = (sy - A * sx) / m; let e = 0; for (let q = a; q < b; q++) e += (Y[q] - A * (T[q] - T[0]) - B) ** 2; return {A, B, e}; };
  let best = null; for (let q = 3; q <= n - 3; q++) { const u = lin(0, q), v = lin(q, n), e = u.e + v.e; if (!best || e < best.e) best = {e, u, v, q}; } if (!best) continue;
  const {u, v} = best, up = (land ? 1 : -1) * u.A / k / (ppm || hb / 1.65), st = Math.abs(v.A) / Math.max(1e-6, Math.abs(u.A)), no = Math.sqrt(best.e / n) / k / hb, sc = up > .3 ? Math.abs(Math.log(up / (ve || 2.6))) * (ve ? 1 : .4) + 1.5 * st + 40 * no : 9;
  let tb = T[0] + (v.B - u.B) / (u.A - v.A); const la = Math.min(T[best.q - 1], T[best.q]), lb = Math.max(T[best.q - 1], T[best.q]), z = 2 * V.dt / s; tb = clamp(tb, la - z, lb + z); all.push({t: tb, sp: up, st, no, sc, y: Y.at(-1) / k + y0, ...(globalThis.__dbg ? {Y, T} : {})}); }
  // Au sol, la pointe est le point le plus bas : un point posé plus haut (le talon) bouge avant le vrai décollage.
  const low = Math.max(...all.filter(z => z.sc < 1.2).map(z => z.y)), win = all.map(z => ({...z, sc: z.sc + 6 * Math.max(0, low - z.y) / hb})).sort((p, q) => p.sc - q.sc)[0];
  return win && (win.sc < .75 ? win : {...win, bad: 1});
}

/* ---------- toute la lecture ---------- */
async function sjRead(V, id, on, say) {
  const kind = SJT[id].k; say(0, 'Je prépare la lecture…'); if (!SJLM) SJLM = await rcMk('full', true).catch(() => null); if (!SJLM) throw new Error('Le suivi du corps ne se charge pas. Vérifie ta connexion.');
  const O = await sjScan(V, on, q => say(.55 * q, 'Je cherche ton saut…')); if (!O) return null; const hcm = S.profile?.height || 177, s0 = V.slow, TR = [];
  // Une vidéo sans étiquette de ralenti peut en être un quand même : on essaie, et la chute du corps tranche.
  const tryS = [s0, ...(V.M.capFps && V.M.capFps >= 100 || V.live || sjCap(V) >= 100 ? [] : [8, 4].filter(x => x !== s0))];
  for (const s of tryS) { V.slow = s; const C = sjFind(O, s, kind).sort((x, y) => y.up - x.up).slice(0, s === s0 ? 8 : 3).sort((x, y) => x.a - y.a); if (!C.length) continue; TR.length = 0; let bad = 0;
    for (let q = 0; q < C.length; q++) { const c = C[q], w = (z, m) => say(.55 + .45 * (q + z) / C.length, m), F = await sjDense(V, O, c, kind, on, z => w(.75 * z, C.length > 1 ? `Saut ${q + 1} sur ${C.length}…` : 'Je regarde ton saut de près…')); if (!on()) return null; if (!F) continue;
      (globalThis.__dbg &&= [...globalThis.__dbg, {hb: c.hb, F: F.map(f => [f.t, f.foot, f.hip, ...[27, 28, 29, 30, 31, 32].map(k => +f.p[k][1].toFixed(1))])}]);
      let J = sjAir(F, c.hb, kind === 'seq', kind === 'h').filter(j => F[0].t < j.to - .1 && F.at(-1).t > j.ld);
      // Quelqu'un qui avance ne saute pas sur place : une foulée de course n'est pas un saut vertical.
      if (kind !== 'h') J = J.filter(j => Math.abs(F[j.q].hx - F[j.p].hx) < .3 * c.hb); if (!J.length) continue; if (kind === 'v') J = [J.sort((x, y) => y.up - x.up)[0]]; if (kind === 'dj') J = J.slice(-1); if (kind === 'h') J = id === 'triple' ? J.slice(-3) : [J.sort((x, y) => (y.ld - y.to) - (x.ld - x.to))[0]];
      const mid = J.reduce((m, x) => x.ld - x.to > m.ld - m.to ? x : m, J[0]), fall = sjFall(F, mid, hcm); if (fall && (fall.r < .5 || fall.r > 1.9)) { bad++; continue; }
      const E = []; const ed = async (k, t, land) => { const j0 = [...J].sort((x, y) => Math.abs((x.to + x.ld) / 2 - t) - Math.abs((y.to + y.ld) / 2 - t))[0], tm = (j0.to + j0.ld) / 2, r = await sjEdge(V, F, t, c.hb, land, on, tm, k === 'c' ? 0 : GRAV * (j0.ld - j0.to) * .47, fall?.ppm, kind === 'seq' || kind === 'dj' && k !== 'ld' ? .055 : 9, kind === 'h'); globalThis.__dbg && __dbg.push([k, t, r]); const x = r && !r.bad ? r.t : t; E.push({k, i: sjIdx(V, x * V.slow), t: x, sure: !!(r && !r.bad && r.sc < .55) && sjCap(V) >= 100}); };
      if (kind === 'dj') { const j = J[0], f = F.filter(x => x.t < j.to); let q2 = -1; const fl = sjPct(F.filter(x => x.t > j.ld).map(x => x.foot), .5); f.forEach((x, i) => { if ((fl - x.foot) / c.hb > .055) q2 = i; }); if (q2 < 0) continue; await ed('c', f[q2].t + .03, true); }
      for (let z = 0; z < J.length; z++) { if (!on()) return null; if (kind !== 'h' || !z) await ed('to', J[z].to, false); if (kind !== 'h' || z === J.length - 1) await ed('ld', J[z].ld, true); w(.75 + .25 * (z + 1) / J.length, 'Je vérifie image par image…'); }
      if (SJT[id].st) { const x = sjStart(F, J[0], c.hb); E.unshift({k: 'st', i: sjNear(V, x * V.slow), t: x, sure: false}); }
      TR.push({E, on: true, hb: c.hb, fall: fall?.r ?? null, ppm: fall?.ppm ?? null, ...sjForm(F, J, id, c.hb), F: F.map(f => ({i: f.i, p: f.p})), J}); }
    if (TR.length) break; if (!bad) continue; }
  if (!TR.length) V.slow = s0; say(1, ''); return TR;
}
// Le début de la descente : les hanches quittent leur hauteur. Lu à 2 et 8 cm plus bas, puis remonté au départ.
function sjStart(F, j, hb) { const B = F.filter(f => f.t < j.to); if (B.length < 5) return j.to - .5; const y0 = sjPct(B.slice(0, Math.max(5, Math.round(B.length * .3))).map(f => f.hip), .5), l = B.reduce((m, f) => f.hip > m.hip ? f : m, B[0]), back = d => { let t = l.t; for (const f of [...B].reverse()) if (f.t <= l.t) { if (f.hip - y0 < d) break; t = f.t; } return t; }, a = back(.012 * hb), b = back(.048 * hb); return Math.max(B[0].t, 2 * a - b); }
// Les fautes qui faussent la mesure : genoux pliés à la réception (le vol dure plus longtemps), petit élan avant un squat jump.
function sjForm(F, J, id, hb) {
  const kn = f => { const a = (h, k, n) => { const u = [f.p[h][0] - f.p[k][0], f.p[h][1] - f.p[k][1]], v = [f.p[n][0] - f.p[k][0], f.p[n][1] - f.p[k][1]]; return Math.acos(clamp((u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v) || 1), -1, 1)) * 180 / Math.PI; }; return Math.max(a(23, 25, 27), a(24, 26, 28)); }, at = t => sjMed(F.filter(f => Math.abs(f.t - t) < .022).map(kn)), o = {}, j = J[0];
  if (SJT[id].k === 'v') { const d = at(j.to) - at(j.ld); if (d > 22) o.knee = Math.round(d); }
  if (id === 'sj') { const B = F.filter(f => f.t < j.to && f.t > j.to - 1.3), h = sjMed(B.filter(f => f.t < j.to - .5).map(f => f.hip)), m = Math.max(...B.map(f => f.hip)); if ((m - h) / hb > .022) o.dip = Math.round((m - h) / hb * 175); }
  return o;
}

/* ---------- les écrans : consignes, filmer ou importer, lecture, validation, résultat ---------- */
const vaPane0 = vaPane; vaPane = (id, opt = {}) => SJT[id] ? sjPane(id, opt) : vaPane0(id, opt);
function sjPane(id, opt = {}) {
  sjFree(); SJP = {id, opt, step: 'go', side: opt.side || 'G', add: opt.add || 0, drop: +PREFS.sjDrop || 30, run: 0, k: 0, cv: null}; const me = SJP;
  openPane({title: JT[id].n + (opt.add ? ` · +${opt.add} kg` : ''), inf: id === 'cmju' ? 'gd' : {h: 'saut', rsi: 'rebond', d: 'long'}[JT[id].m], onClose: () => { if (SJP === me) sjFree(); opt.free?.(); }, render: () => SJP === me ? sjHtml() : '', after: () => SJP === me && sjAfter()});
  if (opt.file) sjTake(opt.file);
}
function sjFree() { if (!SJP) return; SJP.run++; sjCamOff(); const V = SJP.V; if (V) { V.el.removeAttribute('src'); V.el.load?.(); V.el.remove(); URL.revokeObjectURL(V.url); } louHide(); if (typeof oWake === 'function') oWake(false); SJP = null; }
function sjGo(step) { SJP.step = step; paneRender(); $('#pane-scroll')?.scrollTo(0, 0); }
const sjSec = i => SJP.V.T[clamp(i, 0, SJP.V.n - 1)] / SJP.V.slow;
function sjFig(k) {   // le téléphone à gauche, le saut à droite
  const man = (x, y) => `<circle cx="${x}" cy="${y}" r="7"/><path d="M${x} ${y + 8}v25M${x} ${y + 33}l-5 17v17M${x} ${y + 33}l5 17v17M${x} ${y + 13}l-10 8 8 8M${x} ${y + 13}l10 8-8 8"/>`;
  return `<svg viewBox="0 0 300 120" class="otfig wide" role="img" aria-label="Téléphone posé à 3 mètres, corps entier dans l'image"><path d="M10 108h280" class="g"/><rect x="22" y="78" width="10" height="24" rx="2.500" class="ph"/><path d="M36 86 196 6M36 94l160 14" class="d"/><path d="M44 114h158" class="a"/><text x="112" y="82">3 m</text>${k === 'h' ? man(176, 28) + '<path d="M192 60c22-30 48-30 70 0M262 60l-2-11M262 60l-10-5" class="a"/>' : k === 'dj' ? '<path d="M176 108V88h26v20" class="g"/>' + man(232, 26) + '<path d="M254 92V52M248 59l6-7 6 7" class="a"/>' : man(216, 26) + '<path d="M240 92V52M234 59l6-7 6 7" class="a"/>'}</svg>`;
}
function sjHtml() {
  const J = SJP, T = SJT[J.id], V = J.V;
  if (J.step === 'go') {
    const seg = (lab, L, a, v) => `<div class="row"><span class="l">${lab}</span><div class="seg" role="group">${L.map(([x, n]) => `<button type="button" ${a}="${x}" aria-pressed="${String(v) === String(x)}">${n}</button>`).join('')}</div></div>`;
    const o = (J.id === 'cmju' ? seg('Jambe', [['G', 'Gauche'], ['D', 'Droite']], 'data-sjside', J.side) : '') + (J.id === 'sj' && !J.opt.onSave ? seg('Charge', [[0, 'Sans'], [20, '20'], [40, '40'], [60, '60 kg']], 'data-sjadd', J.add) : '') + (J.id === 'dj' ? seg('Box', [[20, '20'], [30, '30'], [40, '40'], [50, '50 cm']], 'data-sjdrop', J.drop) : '');
    return `<div class="card otcard">${sjFig(T.k)}<b class="ott">Le geste</b><ol class="otl">${T.L.map(x => `<li>${esc(x)}</li>`).join('')}</ol></div>
      <div class="card otcard"><b class="ott">Le téléphone</b><ol class="otl"><li>Posé, à 3 m, ${T.k === 'h' ? 'de côté, face au milieu du saut' : 'de face ou de côté'}.</li><li>Ton corps entier dans l'image, pieds compris.</li><li>Appareil photo en Ralenti, 240 images par seconde.</li></ol><p class="sjp">Prends ton temps pour te placer : l'appli trouve tes sauts toute seule, même s'il y en a plusieurs.</p></div>
      ${o ? `<div class="list">${o}</div>` : ''}<button type="button" class="btn sjb" data-sjstep="src">Commencer</button>`;
  }
  if (J.step === 'src') return `<div class="list" style="margin-top:14px"><button type="button" class="rowbtn sjs" data-sjimp>${ICON.chev}<span><b>Importer</b><span class="meta">Filmé en Ralenti avec l'appareil photo : le plus précis, à 1 cm près.</span></span></button>
      <button type="button" class="rowbtn sjs" data-sjcam>${ICON.chev}<span><b>Filmer ici</b><span class="meta">Plus rapide, mais le navigateur donne souvent 30 à 60 images par seconde : 2 à 4 cm près.</span></span></button></div>${J.err ? `<p class="sjp bad">${esc(J.err)}</p>` : ''}`;
  if (J.step === 'live') return `<div class="vabox"><video id="sj-live" playsinline muted autoplay></video></div><p class="sjp" id="sj-fps">J'ouvre la caméra…</p><button type="button" class="btn sjb" id="sj-rec" data-sjrec disabled>Filmer</button>`;
  if (J.step === 'read') return `<div class="card otcard sjr"><b class="ott" id="sj-msg">Je prépare la lecture…</b><div class="sjbar"><i id="sj-bar"></i></div><p class="sjp">La vidéo reste sur ton téléphone.</p></div><button type="button" class="btn ghost" data-sjstep="src">Arrêter</button>`;
  if (J.step === 'check') {
    const [t, x, e] = sjAt0(), tr = J.TR[t], n = J.TR.length, N = SJN[e.k], many = T.k === 'seq', q = tr.E.filter((z, i) => i <= x && z.k === e.k).length, all = J.TR.flatMap(z => z.E), done = all.filter(z => z.ok).length;
    const L = tr.man ? [0, V.n - 1] : sjWin(tr, x);
    return `<div class="sjh"><span>${n > 1 ? `Saut ${t + 1} sur ${n}` : many ? 'Tes rebonds' : 'Ton saut'}</span><span>${done + 1} / ${all.length}</span></div><h3 class="sjt">${esc(N[0])}${many ? ' ' + q : ''}</h3><p class="sjd">${esc(N[1])}.</p>
      <div class="sjv"><canvas id="sj-cv" aria-label="Image de la vidéo"></canvas><button type="button" class="sjz" data-sjzoom>${J.wide ? 'Voir les pieds' : 'Voir en entier'}</button></div><p class="sji" id="sj-i"></p>
      <input type="range" class="var" id="sj-r" min="${L[0]}" max="${L[1]}" step="1" value="${e.i}" aria-label="Avancer dans la vidéo">
      <div class="vactl sjk">${[-10, -1, 1, 10].map(d => `<button type="button" data-sjf="${d}" aria-label="${Math.abs(d)} image${Math.abs(d) > 1 ? 's' : ''} ${d < 0 ? 'avant' : 'après'}">${d < 0 ? '−' : '+'}${Math.abs(d)}</button>`).join('')}</div>
      <button type="button" class="btn sjb" data-sjok>C'est la bonne image</button>
      <div class="sjl">${x || t ? '<button type="button" data-sjback>Revenir</button>' : ''}${many && x === tr.E.length - 1 ? '<button type="button" data-sjmore>Encore un rebond</button>' : ''}${many && done > 1 && !tr.man ? '<button type="button" data-sjall>Tout est bon</button>' : ''}${n > 1 ? '<button type="button" data-sjno>Pas un vrai saut</button>' : ''}</div>`;
  }
  if (J.step === 'pts') {
    const P = sjPts()[J.k], last = J.k === 3; return `<div class="sjh"><span>La distance</span><span>${J.k + 1} / 4</span></div><h3 class="sjt">${esc(P[0])}</h3><p class="sjd">Reste appuyé, vise avec la loupe.</p>
      <div class="sjv full"><canvas id="sj-cv" aria-label="Image de la vidéo"></canvas></div>
      ${J.k === 1 ? `<div class="list" style="margin-top:10px"><div class="row"><label for="sj-gap">Entre les 2 repères</label><span><input class="mini-in" id="sj-gap" inputmode="decimal" style="width:84px" value="${J.gap ? fx(J.gap, 2) : ''}"> m</span></div></div>` : ''}
      <button type="button" class="btn sjb" data-sjpok ${J.pt[J.k] ? '' : 'disabled'}>${last ? 'Voir ma distance' : 'C\'est le bon point'}</button><div class="sjl">${J.k ? '<button type="button" data-sjpback>Revenir</button>' : '<button type="button" data-sjest>Je n\'ai pas de repères</button>'}</div>`;
  }
  return sjRes();
}
const sjAt0 = () => { const J = SJP; let k = J.k; for (let t = 0; t < J.TR.length; t++) { const E = J.TR[t].E; if (k < E.length) return [t, k, E[k]]; k -= E.length; } const t = J.TR.length - 1, x = J.TR[t].E.length - 1; return [t, x, J.TR[t].E[x]]; };
const sjWin = (tr, x) => { const V = SJP.V, i = tr.E[x].i0 ??= tr.E[x].i, r = Math.max(12, Math.round(.3 * V.slow / V.dt)); return [Math.max(0, i - r), Math.min(V.n - 1, i + r)]; };

/* ---------- filmer dans l'appli : jusqu'à ce qu'il arrête, pas 4 secondes ---------- */
function sjCamOff() { const J = SJP; if (!J) return; clearInterval(J.tick); try { if (J.rec?.state === 'recording') { J.rec.onstop = null; J.rec.stop(); } } catch (e) {} J.cam?.getTracks().forEach(t => t.stop()); J.cam = J.rec = null; }
async function sjCam() {
  const J = SJP; J.err = ''; sjGo('live');
  try {
    const s = await navigator.mediaDevices.getUserMedia({audio: false, video: {facingMode: 'environment', frameRate: {ideal: 240}, height: {ideal: 720}}}); if (SJP !== J || J.step !== 'live') { s.getTracks().forEach(t => t.stop()); return; }
    J.cam = s; const f = Math.round(s.getVideoTracks()[0].getSettings().frameRate || 30), v = $('#sj-live'); if (v) { v.srcObject = s; v.play().catch(() => {}); }
    const p = $('#sj-fps'), b = $('#sj-rec'); if (p) p.textContent = f >= 100 ? `Caméra à ${f} images par seconde : mesure précise.` : `Caméra à ${f} images par seconde : ± ${f >= 50 ? 2 : 4} cm. Pour un vrai test, filme en Ralenti puis importe.`; if (b) b.disabled = false; oWake(true);
  } catch (e) { if (SJP === J) { J.err = 'Caméra refusée ou absente. Autorise-la, ou importe une vidéo.'; sjGo('src'); } }
}
function sjRec() {
  const J = SJP, b = $('#sj-rec'); if (!J.cam) return; if (J.rec?.state === 'recording') { b.disabled = true; J.rec.stop(); return; }
  const type = ['video/mp4;codecs=avc1.42E01F', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t => window.MediaRecorder?.isTypeSupported?.(t)) || '', C = []; J.rec = new MediaRecorder(J.cam, {...(type ? {mimeType: type} : {}), videoBitsPerSecond: 12e6}); J.rec.ondataavailable = e => e.data.size && C.push(e.data);
  J.rec.onstop = () => { const m = (J.rec?.mimeType || type || 'video/webm').split(';')[0]; sjCamOff(); if (SJP === J) sjTake(new File([new Blob(C, {type: m})], 'saut.' + (m.includes('mp4') ? 'mp4' : 'webm'), {type: m, lastModified: Date.now()}), true); };
  J.rec.start(500); const t0 = Date.now(); b.textContent = 'Arrêter · 0 s'; J.tick = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000); if (b.isConnected) b.textContent = `Arrêter · ${s} s`; if (s >= 180) J.rec?.stop(); }, 500);
}

/* ---------- lire, puis montrer chaque image à valider ---------- */
async function sjTake(f, live) {
  const J = SJP, run = ++J.run, on = () => SJP === J && J.run === run; J.err = ''; if (J.V) { J.V.el.remove(); URL.revokeObjectURL(J.V.url); J.V = null; } sjGo('read'); oWake(true);
  const say = (q, m) => { if (!on()) return; const b = $('#sj-bar'), t = $('#sj-msg'); if (b) b.style.transform = `scaleX(${clamp(q, .02, 1)})`; if (t && m) t.textContent = m; };
  try {
    const V = await sjOpen(f, live); if (!on()) { URL.revokeObjectURL(V.url); return; } J.V = V; document.body.appendChild(V.el); J.date = V.day > TODAY ? TODAY : V.day; const TR = await sjRead(V, J.id, on, say); if (!on()) return; oWake(false);
    J.TR = TR; if (!TR.length) { const m = V.n >> 1, r = Math.round(.25 * V.slow / V.dt), k = SJT[J.id].k; J.TR = [{man: true, on: true, F: [], E: [...(SJT[J.id].st ? ['st'] : k === 'dj' ? ['c'] : []), 'to', 'ld'].map((k, i) => ({k, i: clamp(m + (i - 1) * r, 0, V.n - 1), sure: false}))}]; J.wide = true; toast('Saut pas trouvé : choisis les images toi-même', 4500); } else J.wide = false;
    J.k = 0; J.pt = [null, null, null, null]; sjGo('check');
  } catch (e) { console.error(e); if (on()) { oWake(false); J.err = /^(Vidéo|Le suivi)/.test(e.message) ? e.message : 'Je n\'arrive pas à lire cette vidéo.'; sjGo('src'); } }
}
function sjCrop(tr, e) {   // un carré autour des pieds ; il ne bouge pas pendant qu'on avance, pour bien voir le pied bouger
  const V = SJP.V; if (SJP.wide || !tr.F?.length) return SJP.zp && !SJP.wide ? {x: SJP.zp[0] - V.H * .15, y: SJP.zp[1] - V.H * .15, w: V.H * .3, h: V.H * .3} : {x: 0, y: 0, w: V.W, h: V.H};
  const i = e.i0 ??= e.i, f = tr.F.reduce((m, z) => Math.abs(z.i - i) < Math.abs(m.i - i) ? z : m, tr.F[0]).p, st = e.k === 'st', P = st ? [f[0], f[27], f[28]] : [29, 30, 31, 32].map(k => f[k]), x = (Math.min(...P.map(p => p[0])) + Math.max(...P.map(p => p[0]))) / 2, y = (Math.min(...P.map(p => p[1])) + Math.max(...P.map(p => p[1]))) / 2, s = tr.hb * (st ? 1.25 : .42); return {x: x - s / 2, y: st ? y - s / 2 : Math.max(...P.map(p => p[1])) - s * .68, w: s, h: s};
}
async function sjDraw(i) {
  const J = SJP; J.want = i; if (J.busy) return; J.busy = true;
  try { while (SJP === J && J.want != null) { const w = J.want; J.want = null; const V = J.V; await V.E.anSeek(V.el, V.L[w][1]); if (SJP !== J) return; sjPaint(); } } finally { J.busy = false; }
}
function sjPaint() {
  const J = SJP, c = $('#sj-cv'); if (!c || !J.V) return; const V = J.V, pts = J.step === 'pts', [t, , e] = sjAt0(), q = pts ? {x: 0, y: 0, w: V.W, h: V.H} : sjCrop(J.TR[t], e), W = c.parentNode.clientWidth, H = Math.min(innerHeight * (pts ? .5 : .42), W * q.h / q.w), w = H * q.w / q.h, d = Math.min(3, devicePixelRatio || 1);
  c.width = Math.round(w * d); c.height = Math.round(H * d); c.style.width = w + 'px'; c.style.height = H + 'px'; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; const k = c.width / q.w; g.drawImage(V.el, -q.x * k, -q.y * k, V.W * k, V.H * k); J.q = {...q, k: q.w / w};
  if (pts) J.pt.forEach((p, i) => p && louTarget(g, p[0] * k, p[1] * k, d * (i === J.k ? 1 : .7), i === J.k ? '#22e6ff' : '#fff'));
}
function sjInfo() { const [, , e] = sjAt0(), el = $('#sj-i'); if (el) el.textContent = `Image ${e.i} · ${fx(sjSec(e.i), 3)} s${e.i === (e.i0 ?? e.i) ? e.sure ? ' · trouvée par l\'appli' : ' · à regarder de près' : ' · corrigée'}`; const r = $('#sj-r'); if (r) r.value = e.i; }
function sjAfter() {
  const J = SJP; if (J.step === 'check') { const [, , e] = sjAt0(); e.i0 ??= e.i; sjInfo(); sjDraw(e.i); } else if (J.step === 'pts') { sjDraw(sjPts()[J.k][1]); sjHold(); }
}
function sjMove(d, abs) { const [t, x, e] = sjAt0(), tr = SJP.TR[t], [a, b] = tr.man ? [0, SJP.V.n - 1] : sjWin(tr, x); e.i = clamp(abs ? d : e.i + d, a, b); sjInfo(); sjDraw(e.i); }
function sjOk() {
  const J = SJP, [t, x, e] = sjAt0(), E = J.TR[t].E; if (x && e.i <= E[x - 1].i) { toast(`Cette image doit venir après : ${SJN[E[x - 1].k][0].toLowerCase()}`, 3500); return; }
  e.ok = true; oneHap(8); const n = J.TR.reduce((a, z) => a + z.E.length, 0); if (J.k + 1 < n) { J.k++; sjGo('check'); return; } sjFin();
}
function sjFin() { const J = SJP; if (SJT[J.id].k !== 'h') { sjGo('res'); return; } J.tr = J.TR.reduce((m, z) => sjSec(z.E.at(-1).i) - sjSec(z.E[0].i) > sjSec(m.E.at(-1).i) - sjSec(m.E[0].i) ? z : m, J.TR[0]); J.k = 0; const f = (i, L, far) => { const F = J.tr.F; if (!F.length) return null; const z = F.reduce((m, y) => Math.abs(y.i - i) < Math.abs(m.i - i) ? y : m, F[0]), a = F[0].hx, dir = F.at(-1).hx >= a ? 1 : -1; return L.map(k => z.p[k]).sort((p, q) => (q[0] - p[0]) * dir * far)[0].slice(0, 2); }; J.pt[2] ||= f(J.tr.E[0].i, [31, 32], 1); J.pt[3] ||= f(J.tr.E.at(-1).i, [29, 30], -1); sjGo('pts'); }

/* ---------- la distance d'un saut vers l'avant : 2 repères au sol, la pointe au départ, le talon à l'arrivée ---------- */
const sjPts = () => { const E = SJP.tr.E, a = Math.max(0, E[0].i - 1), b = E.at(-1).i; return [['1er repère au sol', a], ['2e repère au sol', a], ['Pointe du pied, au départ', a], ['Talon le plus en arrière, à l\'arrivée', b]]; };
function sjHold() {
  const c = $('#sj-cv'); if (!c || c._h) return; c._h = 1; let id = null; const J = SJP, put = e => { const r = c.getBoundingClientRect(), x = clamp((e.clientX - r.left) * J.q.k, 0, J.V.W), y = clamp((e.clientY - r.top) * J.q.k, 0, J.V.H); J.pt[J.k] = [x, y]; louShow(J.V.el, x, y, J.q.k, e.clientX, e.clientY); sjPaint(); };
  c.addEventListener('pointerdown', e => { if (J.step !== 'pts') return; id = e.pointerId; c.setPointerCapture?.(id); put(e); }); c.addEventListener('pointermove', e => { if (e.pointerId === id) put(e); });
  const up = e => { if (e.pointerId !== id) return; id = null; louHide(); const b = document.querySelector('[data-sjpok]'); if (b) b.disabled = false; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
}
function sjDist() {
  const J = SJP, [a, b, t, h] = J.pt; if (!t || !h) return null; if (J.noref) { const p = J.tr.ppm; return p ? {d: Math.hypot(h[0] - t[0], h[1] - t[1]) / p * 100, est: true} : null; }
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!(L > 20) || !(J.gap > 0)) return null; const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; return {d: Math.abs((h[0] - t[0]) * u[0] + (h[1] - t[1]) * u[1]) / L * J.gap * 100};
}

/* ---------- le résultat ---------- */
function sjCalc(tr) {
  const J = SJP, id = J.id, m = bodyKg(), E = tr.E, g = k => E.find(e => e.k === k), s = e => sjSec(e.i), im = J.V.dt / J.V.slow;
  if (SJT[id].k === 'h') { const d = sjDist(); return d && {type: id, d: Math.round(d.d), ...(d.est ? {est: 1} : {})}; }
  if (SJT[id].k === 'seq') {
    const L = []; for (let i = 1; i + 2 < E.length; i += 2) { const tc = s(E[i + 1]) - s(E[i]), tf = s(E[i + 2]) - s(E[i + 1]), h = hOfTf(tf); if (tc > 0 && tf > 0) L.push({tc, tf, h, rsi: h / 100 / tc}); } if (!L.length) return null;
    const P = id === 'rj105' ? [...L].sort((a, b) => b.rsi - a.rsi).slice(0, 5) : L, a = k => P.reduce((z, j) => z + j[k], 0) / P.length, k = m ? dalleau(m, a('tc'), a('tf')) : null; return {type: id, rsi: +a('rsi').toFixed(2), tc: Math.round(a('tc') * 1000), h: +a('h').toFixed(1), n: L.length, ...(k > 0 ? {k: +k.toFixed(1)} : {})};
  }
  const tf = s(g('ld')) - s(g('to')); if (!(tf > 0)) return null; const h = hOfTf(tf), r = {type: id, h: +h.toFixed(1), tf: Math.round(tf * 1000)}; tr.pm = 2 * h / tf * im;
  if (id === 'rsimod') { const t = s(g('to')) - s(g('st')); r.rsi = +(h / 100 / t).toFixed(2); r.ttt = Math.round(t * 1000); }
  if (id === 'dj') { const tc = s(g('to')) - s(g('c')), k = m ? dalleau(m, tc, tf) : null; Object.assign(r, {tc: Math.round(tc * 1000), rsi: +(h / 100 / tc).toFixed(2), drop: J.drop, ...(k > 0 ? {k: +k.toFixed(1)} : {})}); }
  else if (id !== 'rsimod' && m && !J.add) { const P = 60.7 * h + 45.3 * m - 2055; if (P > 0) r.P = Math.round(P); }
  if (id === 'sj' && J.add) r.add = +J.add; if (id === 'cmju') r.side = J.side; return r;
}
const sjAll = () => (SJT[SJP.id].k === 'h' ? [SJP.tr] : SJP.TR).map(t => ({t, r: sjCalc(t)})).filter(x => x.r);
function sjRes() {
  const J = SJP, V = J.V, A = sjAll(), on = A.filter(x => x.t.on !== false), B = [...on].sort((a, b) => jVal(b.r) - jVal(a.r))[0], c = sjCap(V), m = JT[J.id].m, known = V.live || V.M.capFps > 0 || c >= 100, W = [];
  if (!A.length) return `<div class="card otcard"><b class="ott">Pas de résultat</b><p class="sjp">Il manque un repère, une distance, ou deux images sont dans le mauvais ordre.</p></div><button type="button" class="btn" data-sjredo>Revoir les images</button>`;
  const r = B?.r, big = !r ? '–' : m === 'rsi' ? fx(r.rsi, 2) : m === 'd' ? fx(r.d / 100, 2) : fx(r.h, 1), R = !r ? [] : [m === 'rsi' && ['Hauteur', fx(r.h, 1) + ' cm'], r.tc && ['Contact au sol', r.tc + ' ms'], r.ttt && ['Du départ au décollage', r.ttt + ' ms'], r.tf && ['Temps en l\'air', r.tf + ' ms'], r.n && ['Rebonds mesurés', r.n], r.k && ['Raideur', fx(r.k, 1) + ' kN/m'], r.P && ['Puissance estimée', fx(r.P) + ' W'], B.t.pm && ['Précision', `± ${fx(Math.max(.1, B.t.pm), 1)} cm par image`], ['Filmé à', c + ' images/s']].filter(Boolean);
  if (m !== 'd' && c < 100) W.push(`Filmé à ${c} images par seconde : pas assez pour un test sûr. Refais-le en Ralenti.`); else if (['dj', 'rj105', 'pogo'].includes(J.id) && c < 200) W.push('Pour les rebonds, il faut 240 images par seconde.');
  if (B?.t.knee) W.push(`Genoux pliés de ${B.t.knee}° en plus à l'arrivée : la hauteur est un peu gonflée.`); if (B?.t.dip) W.push(`Tu es redescendu de ${B.t.dip} cm avant de sauter : ce n'est pas un vrai squat jump.`);
  if (B?.t.fall && (B.t.fall < .7 || B.t.fall > 1.45)) W.push('La vitesse de la vidéo semble fausse : vérifie-la.'); if (m === 'd') W.push(r?.est ? 'Estimée avec ta taille, sans repères. Mesure au mètre pour un vrai test.' : 'Le mètre ruban reste le plus sûr : ce résultat est à confirmer.'); if (m === 'h' && on.length === 1) W.push('Un seul essai : fais-en un 2e proche, et il sera sûr.');
  return `<div class="card otcard"><b class="xbigv">${big}<small> ${m === 'rsi' ? (J.id === 'rsimod' ? 'RSI modifié' : 'RSI') : m === 'd' ? 'm' : 'cm'}</small></b><p class="otsay">${on.length > 1 ? 'Ton meilleur essai' : esc(JT[J.id].n)}</p><div class="vares">${R.map(([l, v]) => `<div><span>${esc(l)}</span><b>${esc(String(v))}</b></div>`).join('')}</div></div>
    ${W.map(w => `<p class="sjp bad">${esc(w)}</p>`).join('')}
    ${known ? '' : `<div class="sec-label">Vitesse de la caméra</div><div class="chipsx">${[30, 60, 120, 240, 480].map(q => `<button type="button" class="chip" data-sjcap="${q}" aria-pressed="${c === q}">${q}</button>`).join('')}</div>`}
    ${A.length > 1 ? `<div class="sec-label">Mes essais</div><div class="list">${A.map((x, i) => `<button type="button" class="rowbtn sje" data-sjon="${J.TR.indexOf(x.t)}" aria-pressed="${x.t.on !== false}"><span><b>Saut ${i + 1}</b><span class="meta">${x.t.on !== false ? 'Gardé' : 'Laissé de côté'}</span></span><b class="num">${esc(jFmt(x.r).split(' · ')[0])}</b></button>`).join('')}</div>` : ''}
    <div class="list" style="margin-top:12px"><div class="row"><label for="sj-date">${V.sure ? 'Date de la vidéo' : 'Date, à vérifier'}</label><input type="date" class="mini-in" id="sj-date" style="width:150px" max="${TODAY}" value="${J.date}"></div></div>
    <button type="button" class="btn sjb" data-sjsave ${on.length ? '' : 'disabled'}>Valider</button><div class="sjl"><button type="button" data-sjredo>Revoir les images</button></div>`;
}
async function sjSave() {
  const J = SJP, L = sjAll().filter(x => x.t.on !== false), cap = sjCap(J.V); if (!L.length || J.saving) return; J.saving = true; const R = L.map(({r}) => ({id: uid(), date: J.date || TODAY, src: 'video', fps: cap, ...r})), top = [...R].sort((a, b) => jVal(b) - jVal(a))[0], old = jBest(top.type, top.side);
  const ok = await saveJumps([...jumps(), ...R]); if (SJP === J) J.saving = false; if (!ok) return; toast(`${!old || jVal(top) > jVal(old) ? 'Nouveau record' : 'Enregistré'} : ${jFmt(top)}, ${fmtShort(top.date)}`, 4000); const cb = J.opt.onSave; if (SJP === J) closePane(); cb?.(top);
}
document.addEventListener('click', e => {
  const at = q => e.target.closest?.(q), J = SJP; let b;
  if ((b = at('[data-sjshare]'))) { const o = SJSH; SJSH = null; closePane(); sjPane(b.dataset.sjshare, o || {}); return; }
  if (!J) return;
  if ((b = at('[data-sjside]'))) { J.side = b.dataset.sjside; paneRender(); return; }
  if ((b = at('[data-sjadd]'))) { J.add = +b.dataset.sjadd; paneRender(); return; }
  if ((b = at('[data-sjdrop]'))) { J.drop = +b.dataset.sjdrop; paneRender(); return; }
  if ((b = at('[data-sjstep]'))) { J.run++; sjGo(b.dataset.sjstep); return; }
  if (at('[data-sjimp]')) { const i = document.createElement('input'); i.type = 'file'; i.accept = 'video/*'; i.onchange = () => { if (i.files?.[0] && SJP === J) sjTake(i.files[0]); }; i.click(); return; }
  if (at('[data-sjcam]')) { sjCam(); return; } if (at('[data-sjrec]')) { sjRec(); return; }
  if ((b = at('[data-sjf]'))) { sjMove(+b.dataset.sjf); return; } if (at('[data-sjok]')) { sjOk(); return; }
  if (at('[data-sjzoom]')) { J.wide = !J.wide; paneRender(); return; }
  if (J.step === 'check' && e.target.id === 'sj-cv' && J.wide) { const c = e.target.getBoundingClientRect(); J.zp = [(e.clientX - c.left) * J.q.k, (e.clientY - c.top) * J.q.k]; J.wide = false; paneRender(); return; }
  if (at('[data-sjback]')) { J.k = Math.max(0, J.k - 1); paneRender(); return; }
  if (at('[data-sjall]')) { J.TR.forEach(t => t.E.forEach(x => { x.ok = true; })); sjFin(); return; }
  if (at('[data-sjmore]')) { const [t, , x] = sjAt0(), r = Math.round(.2 * J.V.slow / J.V.dt); x.ok = true; J.TR[t].E.push({k: 'to', i: Math.min(J.V.n - 1, x.i + r), sure: false}, {k: 'ld', i: Math.min(J.V.n - 1, x.i + 3 * r), sure: false}); J.k++; sjGo('check'); return; }
  if (at('[data-sjno]')) { const [t, x] = sjAt0(); J.k -= x; J.TR.splice(t, 1); J.k = Math.max(0, Math.min(J.k, J.TR.reduce((a, z) => a + z.E.length, 0) - 1)); J.TR.every(z => z.E.every(y => y.ok)) ? sjFin() : sjGo('check'); return; }
  if (at('[data-sjpok]')) { if (J.k === 1) { const g = parseFloat(($('#sj-gap')?.value || '').replace(',', '.')); if (!(g > .2)) { toast('Écris la distance entre les 2 repères'); return; } J.gap = g; J.noref = false; } if (J.k < 3) { J.k++; sjGo('pts'); } else sjGo('res'); return; }
  if (at('[data-sjpback]')) { J.k--; if (J.noref && J.k < 2) { J.noref = false; J.k = 0; } sjGo('pts'); return; } if (at('[data-sjest]')) { J.noref = true; J.k = 2; sjGo('pts'); return; }
  if ((b = at('[data-sjon]'))) { const t = J.TR[+b.dataset.sjon]; t.on = t.on === false; paneRender(); return; }
  if ((b = at('[data-sjcap]'))) { J.V.slow = +b.dataset.sjcap * J.V.dt; paneRender(); return; }
  if (at('[data-sjredo]')) { J.k = 0; J.TR.forEach(t => t.E.forEach(x => { x.ok = false; })); sjGo('check'); return; } if (at('[data-sjsave]')) sjSave();
});
document.addEventListener('input', e => { if (!SJP) return; if (e.target.id === 'sj-r') sjMove(+e.target.value, true); else if (e.target.id === 'sj-date' && e.target.value) SJP.date = e.target.value; });
// Une vidéo partagée depuis la galerie : on dit d'abord quel saut c'est.
let SJSH = null; function sjShare(o) { SJSH = o; openPane({title: 'Quel saut ?', onClose: () => { if (SJSH) { SJSH = null; o.free?.(); } }, render: () => `<div class="list" style="margin-top:14px">${Object.keys(SJT).map(id => `<button type="button" class="rowbtn" data-sjshare="${id}"><span><b>${esc(JT[id].n)}</b></span>${ICON.chev}</button>`).join('')}</div>`}); }
