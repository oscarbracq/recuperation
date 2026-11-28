/* ================= Haltérophilie : la barre suivie sur la vidéo, sa vitesse et la force (outil de mesure, v198) =================
   Comme les outils des préparateurs (Kinovea, WL Analysis, Iron Path) : on ne devine pas la barre à partir des mains,
   on SUIT LE DISQUE image par image.
   1) Oscar pose le doigt au centre du disque et glisse jusqu'à son bord : on connaît le disque (position, rayon).
   2) Le suivi : sur chaque image de la vidéo, on cherche le disque autour de sa position prévue par corrélation croisée
      normalisée (le motif du disque comparé pixel par pixel, insensible à la lumière), précision sous le pixel.
   3) L'échelle : le diamètre du disque (45 cm pour un disque olympique) donne les mètres par pixel, sans approximation.
   4) La vitesse et l'accélération : la trajectoire est filtrée par un Butterworth passe-bas 6 Hz, à double passage
      (sans décalage), la référence en biomécanique (Winter 2009), puis dérivée. Sans ce filtre, dériver deux fois un
      tremblement d'un pixel donne des accélérations fausses (la flèche « partait dans tous les sens »).
   5) La force sur la barre : F = m (a + g), un vecteur (direction et intensité), de vert (= le poids de la barre) à rouge
      (2,5 fois le poids et plus). Avec la charge en kg : en newtons.
   Le trajet image par image est gardé sur le téléphone (IndexedDB 'b:'+id), le résumé dans la fiche de la vidéo. */
const BAR = {mark: null, busy: false}; ANA.showPath = true;
const barOf = v => v?.bar || null;

/* ---------- le suivi ---------- */
function barGray(ctx, w, h) { const d = ctx.getImageData(0, 0, w, h).data, g = new Float32Array(w * h); for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = .299 * d[j] + .587 * d[j + 1] + .114 * d[j + 2]; return g; }
// Le motif : le disque entier (pixels dans le cercle seulement, sans le fond), centré.
function barMask(R) { const o = []; for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) if (x * x + y * y <= R * R) o.push([x, y]); return o; }
function barPatch(g, w, h, cx, cy, M) { const v = new Float32Array(M.length); let s = 0; for (let k = 0; k < M.length; k++) { const x = Math.round(cx) + M[k][0], y = Math.round(cy) + M[k][1]; const p = x >= 0 && y >= 0 && x < w && y < h ? g[y * w + x] : 0; v[k] = p; s += p; }
  const m = s / M.length; let q = 0; for (let k = 0; k < v.length; k++) { v[k] -= m; q += v[k] * v[k]; } const n = Math.sqrt(q) || 1; for (let k = 0; k < v.length; k++) v[k] /= n; return v; }
function barNcc(g, w, h, cx, cy, M, T) { let s = 0, s2 = 0, st = 0; const n = M.length;
  for (let k = 0; k < n; k++) { const x = cx + M[k][0], y = cy + M[k][1]; if (x < 0 || y < 0 || x >= w || y >= h) return -1; const p = g[y * w + x]; s += p; s2 += p * p; st += p * T[k]; }
  const m = s / n, d = Math.sqrt(Math.max(1e-6, s2 - n * m * m)); return st / d; } // T est centré et normé : Σ(p−m)·T = Σp·T
// Cherche le disque autour de (px, py) dans un rayon sr ; renvoie la position au sous-pixel et le score (−1 à 1).
function barFind(g, w, h, px, py, sr, M, T) {
  let best = -2, bx = Math.round(px), by = Math.round(py); const x0 = Math.round(px), y0 = Math.round(py);
  for (let dy = -sr; dy <= sr; dy += 2) for (let dx = -sr; dx <= sr; dx += 2) { const c = barNcc(g, w, h, x0 + dx, y0 + dy, M, T); if (c > best) { best = c; bx = x0 + dx; by = y0 + dy; } }
  const cx = bx, cy = by; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const c = barNcc(g, w, h, cx + dx, cy + dy, M, T); if (c > best) { best = c; bx = cx + dx; by = cy + dy; } }
  // Sous le pixel : le sommet de la parabole passant par les 3 scores autour du meilleur, en x et en y.
  const f = (dx, dy) => barNcc(g, w, h, bx + dx, by + dy, M, T), sub = (a, b, c) => { const d = a - 2 * b + c; return Math.abs(d) > 1e-9 ? Math.max(-.5, Math.min(.5, (a - c) / (2 * d))) : 0; };
  return {x: bx + sub(f(-1, 0), best, f(1, 0)), y: by + sub(f(0, -1), best, f(0, 1)), s: best};
}
// Le doigt n'est jamais pile au centre : on recale le cercle sur le bord du disque (là où l'image change le plus fort),
// en cherchant le centre et le rayon qui suivent le mieux ce bord (±30 % du rayon, ±15 % de taille).
function barSnap(g, w, h, cx, cy, R) {
  const gr = (x, y) => { x = Math.round(x); y = Math.round(y); if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1) return 0; const gx = g[y * w + x + 1] - g[y * w + x - 1], gy = g[(y + 1) * w + x] - g[(y - 1) * w + x]; return [gx, gy]; };
  const N = 72, byR = [];
  for (let rr = Math.round(R * .8); rr <= Math.round(R * 1.3); rr++) { let bs = -1, bxy = [cx, cy];
    for (let dy = -Math.round(R * .3); dy <= Math.round(R * .3); dy++) for (let dx = -Math.round(R * .3); dx <= Math.round(R * .3); dx++) {
      let s = 0; for (let k = 0; k < N; k++) { const a = k / N * 2 * Math.PI, c = Math.cos(a), sn = Math.sin(a), G = gr(cx + dx + c * rr, cy + dy + sn * rr); if (G) s += Math.abs(G[0] * c + G[1] * sn); }
      if (s > bs) { bs = s; bxy = [cx + dx, cy + dy]; } }
    byR.push([rr, bs, bxy]); }
  // Le bord du disque est le cercle le plus GRAND bien marqué (les anneaux peints dedans sont plus petits).
  const top = Math.max(...byR.map(x => x[1])), pick = byR.filter(x => x[1] >= .75 * top).at(-1) || byR[0];
  // Un rayon sur les deux voisins du maximum local le plus grand, pour ne pas rester un pixel avant le bord.
  let j = byR.indexOf(pick); while (j + 1 < byR.length && byR[j + 1][1] >= byR[j][1]) j++;
  const bc = [byR[j][2][0], byR[j][2][1], byR[j][0]];
  return bc;
}
// Suivi sur une suite d'images fournies par getFrame(i) → canvas 2D déjà dessiné à l'échelle sc. Du repère vers l'avant puis vers l'arrière.
async function barTrack(n, i0, init, sc, getFrame, onp) {
  const R = Math.max(8, Math.round(init.r * sc)), M = barMask(R), out = Array(n).fill(null);
  const run = async (dir) => { let T = null, px = init.x * sc, py = init.y * sc, vx = 0, vy = 0, lost = 0;
    for (let i = i0; i >= 0 && i < n; i += dir) { const {ctx, w, h} = await getFrame(i), g = barGray(ctx, w, h);
      if (!T) { if (!init.snapped) { const [sx, sy, sr0] = barSnap(g, w, h, px, py, R); px = sx; py = sy; init.x = sx / sc; init.y = sy / sc; init.r = sr0 / sc; init.snapped = 1; } T = barPatch(g, w, h, px, py, M); out[i] = [init.x, init.y, 1]; continue; }
      const sr = Math.min(Math.round(R * 1.6), Math.max(6, Math.round(R * .45 + Math.hypot(vx, vy) * 1.3)) * (lost ? 2 : 1));
      const r = barFind(g, w, h, px + vx, py + vy, sr, M, T);
      if (r.s >= .55) { vx = .5 * vx + .5 * (r.x - px); vy = .5 * vy + .5 * (r.y - py); px = r.x; py = r.y; lost = 0; out[i] = [px / sc, py / sc, +r.s.toFixed(3)];
        if (r.s > .85) { const P = barPatch(g, w, h, px, py, M); for (let k = 0; k < T.length; k++) T[k] = .9 * T[k] + .1 * P[k]; let q = 0; for (let k = 0; k < T.length; k++) q += T[k] * T[k]; q = Math.sqrt(q) || 1; for (let k = 0; k < T.length; k++) T[k] /= q; } }
      else { lost++; px += vx; py += vy; if (lost > 12) break; }
      onp?.(); } };
  await run(1); await run(-1); return out;
}

/* ---------- filtrage et dérivées (Butterworth 2e ordre, double passage, 6 Hz) ---------- */
function bw2(x, fs, fc) { const K = Math.tan(Math.PI * Math.min(fc, fs * .45) / fs), n = 1 / (1 + Math.SQRT2 * K + K * K), b0 = K * K * n, b1 = 2 * b0, a1 = 2 * (K * K - 1) * n, a2 = (1 - Math.SQRT2 * K + K * K) * n;
  const pass = s => { const y = new Array(s.length); let x1 = s[0], x2 = s[0], y1 = s[0], y2 = s[0]; for (let i = 0; i < s.length; i++) { const v = b0 * s[i] + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = s[i]; y2 = y1; y1 = v; y[i] = v; } return y; };
  const p = Math.min(x.length - 1, 20), ext = [...x.slice(1, p + 1).reverse().map(v => 2 * x[0] - v), ...x, ...x.slice(-p - 1, -1).reverse().map(v => 2 * x.at(-1) - v)];
  const y = pass(pass(ext).reverse()).reverse(); return y.slice(p, p + x.length); }
// La cinématique : positions en mètres (y vers le haut), vitesses, accélérations, à partir du suivi.
function barKin(B, pts) {
  const L = pts.map((p, i) => p ? {t: p[0], x: p[1], y: p[2]} : null).filter(Boolean); if (L.length < 8) return null;
  const mpp = B.dcm / 100 / (2 * B.r), slow = B.slow || 1, t = L.map(p => p.t / slow), dt = (t.at(-1) - t[0]) / (t.length - 1), fs = 1 / dt;
  const X = bw2(L.map(p => p.x * mpp), fs, 6), Y = bw2(L.map(p => -p.y * mpp), fs, 6), d = (A, i) => (A[Math.min(A.length - 1, i + 1)] - A[Math.max(0, i - 1)]) / (t[Math.min(A.length - 1, i + 1)] - t[Math.max(0, i - 1)]);
  const vx = X.map((_, i) => d(X, i)), vy = Y.map((_, i) => d(Y, i)), ax = bw2(vx.map((_, i) => d(vx, i)), fs, 6), ay = bw2(vy.map((_, i) => d(vy, i)), fs, 6);
  return {L, t, X, Y, vx, vy, ax, ay, mpp, fs};
}
function barStats(K, facing) {
  const y0 = K.Y[0], x0 = K.X[0], iTop = K.Y.indexOf(Math.max(...K.Y)), vmax = Math.max(...K.vy), iv = K.vy.indexOf(vmax);
  const rel = K.X.map(x => (x - x0) * (facing || 1)); // > 0 : vers l'avant de l'athlète ; < 0 : vers lui
  return {vmax, tv: K.t[iv] - K.t[0], h: Math.max(...K.Y) - y0, back: -Math.min(0, ...rel.slice(0, iTop + 1)), fwd: Math.max(0, ...rel), range: Math.max(...K.X) - Math.min(...K.X), top: iTop, facing: !!facing};
}

/* ---------- repérer le disque sur la vidéo ---------- */
function barVidRect(el) { const a = el.videoWidth / el.videoHeight, ew = el.clientWidth, eh = el.clientHeight, w = ew / eh > a ? eh * a : ew, h = ew / eh > a ? eh : ew / a; return {ox: el.offsetLeft + (ew - w) / 2, oy: el.offsetTop + (eh - h) / 2, w, h}; }
function barMarkMode(on) { const box = document.querySelector('.vbox'), el = box?.querySelector('[data-vvid]'); if (!box || !el) return; el.pause?.();
  let ov = box.querySelector('.vbarov'); if (!on) { ov?.remove(); return; }
  if (!ov) { ov = document.createElement('div'); ov.className = 'vboxov vbarov'; ov.innerHTML = '<b></b><span>Doigt au centre du disque, glisse jusqu\'à son bord</span>'; box.appendChild(ov); }
  const ring = ov.querySelector('b'); let c = null; const pos = e => { const b = box.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  ov.onpointerdown = e => { e.preventDefault(); ov.setPointerCapture(e.pointerId); c = pos(e); ring.style.cssText = `left:${c[0]}px;top:${c[1]}px;width:0;height:0;display:block`; };
  ov.onpointermove = e => { if (!c) return; const p = pos(e), r = Math.hypot(p[0] - c[0], p[1] - c[1]); ring.style.left = c[0] - r + 'px'; ring.style.top = c[1] - r + 'px'; ring.style.width = ring.style.height = 2 * r + 'px'; };
  ov.onpointerup = e => { if (!c) return; const p = pos(e), g = barVidRect(el), k = el.videoWidth / g.w, r = Math.hypot(p[0] - c[0], p[1] - c[1]) * k, cx = (c[0] - g.ox) * k, cy = (c[1] - g.oy) * k; c = null;
    if (r < 8) { toast('Glisse du centre jusqu\'au bord du disque'); ring.style.display = 'none'; return; }
    barMarkMode(false); barRun(VP.id, {t: el.currentTime, x: cx, y: cy, r}); };
}
async function barRun(id, init) {
  if (BAR.busy) return; BAR.busy = true; const v = vids().find(x => x.id === id), blob = await vdbGet(id); if (!v || !blob) { BAR.busy = false; toast('La vidéo n\'est pas sur ce téléphone'); return; }
  const pr = t => { const e = document.querySelector('[data-barprog]'); if (e) e.textContent = t; };
  const el = anVidEl(blob); await new Promise(ok => { el.onloadeddata = ok; setTimeout(ok, 6000); });
  const D = el.duration || 0, fps = +v.fps || 30, n = Math.min(1500, Math.floor(D * fps)), dt = D / Math.max(1, n), i0 = Math.max(0, Math.min(n - 1, Math.round(init.t / dt)));
  const sc = Math.max(.12, Math.min(1, 26 / init.r)), w = Math.round(el.videoWidth * sc), h = Math.round(el.videoHeight * sc), cv = document.createElement('canvas'); cv.width = w; cv.height = h; const ctx = cv.getContext('2d', {willReadFrequently: true});
  let done = 0; const getFrame = async i => { await anSeek(el, Math.min(D - .001, i * dt)); ctx.drawImage(el, 0, 0, w, h); return {ctx, w, h}; };
  try { const P = await barTrack(n, i0, init, sc, getFrame, () => { done++; if (done % 5 === 0) pr(`Suivi de la barre… ${Math.round(done / n * 100)} %`); });
    const pts = P.map((p, i) => p ? [+(i * dt).toFixed(4), +p[0].toFixed(2), +p[1].toFixed(2), p[2]] : null).filter(Boolean);
    await vdbPut('b:' + id, pts);
    const B = {r: +init.r.toFixed(2), dcm: v.bar?.dcm || BAR.dcm || 45, slow: +v.slow || 1, t0: init.t, n: pts.length, at: Date.now()};
    const K = barKin(B, pts), Pz = ANA.cache[id] || await vdbGet('p:' + id), facing = barFacing(Pz);
    if (K) B.st = barStats(K, facing);
    vidUp(id, x => ({...x, bar: B, an: x.an ? {...x.an, rows: barRows(x, B)} : x.an}), true); BAR.k = null;
    toast(pts.length > n * .5 ? 'Barre suivie' : 'Barre suivie en partie : recadre ou refilme plus net'); }
  catch (e) { toast('Le suivi a échoué : ' + (e.message || e)); }
  finally { URL.revokeObjectURL(el.src); el.remove(); BAR.busy = false; const y = $('#pane-scroll')?.scrollTop; if (VP.id === id) { paneRender(); if (y != null) $('#pane-scroll').scrollTop = y; } }
}
// Le sens où regarde l'athlète (le nez devant l'oreille) : pour dire si la barre recule vers lui ou part devant.
function barFacing(P) { if (!P?.F) return 0; const d = P.F.filter(f => f.p && f.p[0][2] > .5).map(f => f.p[0][0] - ((f.p[7][2] > f.p[8][2] ? f.p[7] : f.p[8])[0])); if (!d.length) return 0; const m = anMed(d); return Math.abs(m) > 2 ? Math.sign(m) : 0; }
function barRows(v, B) {
  const R = (v.an?.rows || []).filter(r => !['bardev', 'vbar', 'hbar', 'barfwd'].includes(r.k)), s = B.st; if (!s) return R;
  const sn = v.ex === 'snatch';
  R.push(anRow('vbar', 'Vitesse max de la barre', s.vmax, `${fx(s.vmax, 2)} m/s`, sn ? anLv(s.vmax, 1.8, 1.55, true) : anLv(s.vmax, 1.45, 1.25, true), sn ? '1,8 à 2,1 m/s à l\'arraché (meilleurs)' : '1,45 à 1,8 m/s à l\'épaulé'));
  R.push(anRow('hbar', 'Hauteur de la barre au plus haut', s.h, `${Math.round(s.h * 100)} cm de montée`, 'good', 'selon ta taille et le mouvement'));
  if (s.facing) { R.push(anRow('bardev', 'Barre qui part devant', s.fwd, `${Math.round(s.fwd * 100)} cm devant sa ligne de départ`, anLv(s.fwd * 100, 3, 8), 'jamais devant la ligne de départ (Garhammer : la barre recule vers l\'athlète)'));
    R.push(anRow('barfwd', 'Recul vers toi au 2e tirage', s.back, `${Math.round(s.back * 100)} cm`, s.back * 100 <= 15 ? 'good' : s.back * 100 <= 22 ? 'warn' : 'bad', '5 à 15 cm vers l\'athlète, sans boucle trop large')); }
  else R.push(anRow('bardev', 'Écart horizontal de la barre', s.range, `${Math.round(s.range * 100)} cm d'un bout à l'autre`, anLv(s.range * 100, 15, 22), 'trajet serré : 15 cm au plus'));
  return R;
}
Object.assign(AN_IMP, {vbar: 8, bardev: 8, barfwd: 7, hbar: 3});

/* ---------- l'affichage : le disque suivi, le trajet, la flèche de force, la courbe de vitesse ---------- */
async function barData(id) { const v = vids().find(x => x.id === id), B = barOf(v); if (!B) return null;
  if (BAR.k?.id === id && BAR.k.at === B.at) return BAR.k; const pts = await vdbGet('b:' + id); if (!pts?.length) return null; const K = barKin(B, pts); return (BAR.k = K ? {id, at: B.at, B, K, kg: v.kg} : null); }
function barDraw(el, cv) {
  const id = VP.id, v = vids().find(x => x.id === id), d = devicePixelRatio || 1, box = el.closest('.vbox'), r = box.getBoundingClientRect(); cv.width = r.width * d; cv.height = r.height * d;
  const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, r.width, r.height);
  const D = BAR.k; if (!v || !D || D.id !== id || !el.videoWidth || !(ANA.showPath || ANA.showForce)) return;
  const q = barVidRect(el), X = x => q.ox + x / el.videoWidth * q.w, Y = y => q.oy + y / el.videoHeight * q.h, {K, B} = D, t = (BAR.mt ?? el.currentTime) / (B.slow || 1);
  let i = 0; while (i + 1 < K.t.length && K.t[i + 1] <= t) i++; const near = Math.abs(K.t[i] - t) < 3 / K.fs;
  const px = j => X(K.X[j] / K.mpp), py = j => Y(-K.Y[j] / K.mpp), rr = B.r / el.videoWidth * q.w;
  // La position au temps exact affiché : entre les deux images suivies qui l'entourent.
  const fr = i + 1 < K.t.length ? Math.max(0, Math.min(1, (t - K.t[i]) / (K.t[i + 1] - K.t[i]))) : 0, j1 = Math.min(K.t.length - 1, i + 1), lerp = A => A[i] + (A[j1] - A[i]) * fr;
  const cxp = X(lerp(K.X) / K.mpp), cyp = Y(-lerp(K.Y) / K.mpp);
  if (ANA.showPath) { g.lineJoin = g.lineCap = 'round';
    g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 2; g.beginPath(); K.t.forEach((_, j) => j ? g.lineTo(px(j), py(j)) : g.moveTo(px(j), py(j))); g.stroke();
    // La partie faite : colorée par la vitesse verticale (bleu lent → jaune rapide).
    const vm = Math.max(.5, ...K.vy); for (let j = 1; j <= i; j++) { const k = Math.max(0, Math.min(1, K.vy[j] / vm)); g.strokeStyle = `hsl(${200 - 150 * k},95%,60%)`; g.lineWidth = 3.5; g.beginPath(); g.moveTo(px(j - 1), py(j - 1)); g.lineTo(px(j), py(j)); g.stroke(); }
    if (near) { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2; g.beginPath(); g.arc(cxp, cyp, rr, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(cxp, cyp, 3.5, 0, 7); g.fill(); } }
  if (ANA.showForce && near) {
    const fxv = lerp(K.ax), fyv = lerp(K.ay) + 9.81, ratio = Math.hypot(fxv, fyv) / 9.81; if (ratio < .12) return;
    const len = Math.min(rr * 3.2, rr * 1.25 * ratio), ang = Math.atan2(-fyv, fxv), k = Math.max(0, Math.min(1, (ratio - 1) / 1.5)), col = `hsl(${Math.round(130 - 130 * k)},85%,52%)`;
    const x1 = cxp, y1 = cyp, x2 = x1 + Math.cos(ang) * len, y2 = y1 + Math.sin(ang) * len, hw = Math.max(6, rr * .28);
    g.lineCap = 'round'; g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 8; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.strokeStyle = col; g.lineWidth = 5; g.stroke();
    g.fillStyle = col; g.beginPath(); g.moveTo(x2 + Math.cos(ang) * hw, y2 + Math.sin(ang) * hw); g.lineTo(x2 + Math.cos(ang + 2.5) * hw, y2 + Math.sin(ang + 2.5) * hw); g.lineTo(x2 + Math.cos(ang - 2.5) * hw, y2 + Math.sin(ang - 2.5) * hw); g.closePath(); g.fill();
    const lab = D.kg ? `${Math.round(D.kg * ratio * 9.81)} N` : `${fx(ratio, 1)} × le poids de la barre`; g.font = '700 13px system-ui'; const tw = g.measureText(lab).width, lx = Math.min(r.width - tw - 8, Math.max(6, x2 + 10)), ly = Math.max(16, Math.min(r.height - 8, y2));
    g.fillStyle = 'rgba(0,0,0,.65)'; g.fillRect(lx - 5, ly - 13, tw + 10, 19); g.fillStyle = '#fff'; g.fillText(lab, lx, ly); }
  const mk = document.querySelector('[data-barmk]'); if (mk && K.t.length > 1) { const xx = 30 + (t - K.t[0]) / (K.t.at(-1) - K.t[0]) * 280; mk.setAttribute('x1', xx.toFixed(1)); mk.setAttribute('x2', xx.toFixed(1)); }
}
const anaBind198 = anaBind;
anaBind = function (el) { anaBind198(el); const box = el.closest('.vbox'); if (!box) return; let cv = box.querySelector('canvas.vbar'); if (!cv) { cv = document.createElement('canvas'); cv.className = 'vbar'; box.appendChild(cv); }
  const id = VP.id, draw = () => { if (VP.id === id) barDraw(el, cv); };
  barData(id).then(() => { draw(); const c = document.querySelector('[data-barcurve]'); if (c && BAR.k) c.innerHTML = barCurve(BAR.k); });
  el.addEventListener('seeked', () => { BAR.mt = null; draw(); }); el.addEventListener('loadeddata', draw);
  // À la lecture : dessiné à chaque image réellement affichée (son temps exact), pas à peu près.
  const loop = (now, meta) => { if (VP.id !== id) return; BAR.mt = meta?.mediaTime ?? null; draw(); if (!el.paused) el.requestVideoFrameCallback?.(loop); };
  el.addEventListener('play', () => { if (el.requestVideoFrameCallback) el.requestVideoFrameCallback(loop); else { const l = () => { if (el.paused || VP.id !== id) return; draw(); requestAnimationFrame(l); }; l(); } });
  const r0 = ANA.redraw; ANA.redraw = () => { r0?.(); draw(); };
};
// La courbe de vitesse verticale de la barre, avec le trait du moment affiché.
function barCurve(D) { const {K} = D, n = K.t.length, t0 = K.t[0], T = K.t.at(-1) - t0 || 1, vmax = Math.max(.5, ...K.vy), vmin = Math.min(-.5, ...K.vy), Hh = 120, x = i => 30 + (K.t[i] - t0) / T * 280, y = v => 10 + (vmax - v) / (vmax - vmin) * (Hh - 30);
  const iv = K.vy.indexOf(Math.max(...K.vy));
  return `<svg viewBox="0 0 320 ${Hh}" class="barsvg" role="img" aria-label="Vitesse verticale de la barre"><line x1="30" x2="310" y1="${y(0).toFixed(1)}" y2="${y(0).toFixed(1)}" class="barz"/>
    <polyline points="${K.vy.map((v, i) => x(i).toFixed(1) + ',' + y(v).toFixed(1)).join(' ')}" class="barl"/><circle cx="${x(iv).toFixed(1)}" cy="${y(K.vy[iv]).toFixed(1)}" r="3.5" class="bard"/>
    <text x="${Math.min(260, x(iv) + 6).toFixed(1)}" y="${(y(K.vy[iv]) + 4).toFixed(1)}" class="bart">${fx(K.vy[iv], 2)} m/s</text>
    <text x="26" y="${(y(vmax) + 4).toFixed(1)}" text-anchor="end" class="bart">${fx(vmax, 1)}</text><text x="26" y="${(y(0) + 4).toFixed(1)}" text-anchor="end" class="bart">0</text>
    <text x="30" y="${Hh - 4}" class="bart">0 s</text><text x="310" y="${Hh - 4}" text-anchor="end" class="bart">${fx(T, 2)} s</text>
    <line data-barmk x1="30" x2="30" y1="6" y2="${Hh - 20}" class="barm"/></svg>`; }

/* ---------- la section « La barre » sous la vidéo ---------- */
const anaSection198 = anaSection;
anaSection = function (v) {
  const h = anaSection198(v); if (vKind(v) !== 'lift') return h; const B = barOf(v), s = B?.st, cam = vCam(v);
  const dc = B?.dcm || BAR.dcm || 45;
  const sec = `<div class="sec-label">La barre</div>
    ${cam !== 'side' ? '<p class="small" style="color:var(--warn);margin:0 4px 8px">Le trajet et la force ne se mesurent que de profil : choisis « Profil » si c\'est le cas.</p>' : ''}
    <div class="seg segsm" role="group" aria-label="Diamètre du disque">${[[45, 'Disque 45 cm'], [35, '35 cm'], [25, '25 cm']].map(([k, l]) => `<button type="button" data-bardc="${k}" aria-pressed="${dc === k}">${l}</button>`).join('')}</div>
    <button type="button" class="btn${B ? ' ghost' : ''}" data-barmark style="width:100%;margin-top:10px">${B ? 'Refaire le repérage de la barre' : 'Repérer la barre sur la vidéo'}</button>
    <p class="small muted" data-tip="1" data-barprog style="margin:6px 4px 0">${BAR.busy ? 'Suivi de la barre…' : B ? `Disque suivi sur ${B.n} images. Le cercle blanc doit rester sur le disque : sinon, refais le repérage.` : 'Mets la vidéo sur une image où le disque se voit bien (avant le départ), touche le bouton, puis pose le doigt au centre du disque et glisse jusqu\'à son bord.'}</p>
    ${B ? `<div class="btnrow two" style="margin-top:10px"><button type="button" class="btn ghost" data-vbar="path" aria-pressed="${!!ANA.showPath}">${ANA.showPath ? '✓ ' : ''}Trajet de la barre</button><button type="button" class="btn ghost" data-vbar="force" aria-pressed="${!!ANA.showForce}">${ANA.showForce ? '✓ ' : ''}Force</button></div>
      <label class="cap-f" style="margin-top:8px">Charge sur la barre (kg)<input class="mini-in" inputmode="decimal" data-vkg value="${esc(v.kg ?? '')}" placeholder="Ex. 80 : la force s'affiche en newtons"></label>
      ${s ? `<div class="vres" style="margin-top:10px"><div><span>Vitesse max</span><b>${fx(s.vmax, 2)} m/s</b></div><div><span>Montée</span><b>${Math.round(s.h * 100)} cm</b></div><div><span>${s.facing ? 'Recul vers toi' : 'Écart horizontal'}</span><b>${Math.round((s.facing ? s.back : s.range) * 100)} cm</b></div>${s.facing ? `<div><span>Devant la ligne</span><b>${Math.round(s.fwd * 100)} cm</b></div>` : ''}</div>` : ''}
      <div class="card barcard"><span class="eyebrow">Vitesse verticale de la barre</span><div data-barcurve>${BAR.k?.id === v.id ? barCurve(BAR.k) : ''}</div></div>
      <p class="small muted" data-tip="1" style="margin:6px 4px 0">Échelle : le disque de ${dc} cm. Vitesse filtrée (Butterworth 6 Hz, comme en laboratoire). La flèche : la force que tu mets sur la barre, F = m (a + g) ; verte = le poids de la barre, rouge = 2,5 fois et plus.</p>` : ''}`;
  return h.replace('<div data-anares>', sec + '<div data-anares>');
};
document.addEventListener('click', e => { if (!VP.id) return; let b;
  if ((b = e.target.closest?.('[data-barmark]'))) { if (BAR.busy) return; barMarkMode(true); document.querySelector('.vbox')?.scrollIntoView({behavior: 'smooth', block: 'center'}); return; }
  if ((b = e.target.closest?.('[data-bardc]'))) { BAR.dcm = +b.dataset.bardc; const v = vids().find(x => x.id === VP.id);
    if (v?.bar) { vidUp(VP.id, x => { const B = {...x.bar, dcm: BAR.dcm}; return {...x, bar: B}; }, true); BAR.k = null; barData(VP.id).then(D => { if (D) { const st = barStats(D.K, barFacing(ANA.cache[VP.id])); vidUp(VP.id, x => { const B = {...x.bar, st}; return {...x, bar: B, an: x.an ? {...x.an, rows: barRows(x, B)} : x.an}; }, true); } const y = $('#pane-scroll')?.scrollTop; paneRender(); if (y != null) $('#pane-scroll').scrollTop = y; }); }
    else document.querySelectorAll('[data-bardc]').forEach(x => x.setAttribute('aria-pressed', x === b)); return; }
});
document.addEventListener('input', e => { if (VP.id && e.target.matches?.('[data-vkg]') && BAR.k) { const k = parseFloat(String(e.target.value).replace(',', '.')); BAR.k.kg = k > 0 ? k : null; ANA.redraw?.(); } });
