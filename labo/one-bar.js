/* ================= La barre suivie sur la vidéo : trajet, vitesse, force (v207) =================
   Même méthode que l'outil gratuit « Trajectoire de barre » d'Haltérophilie France (code écrit pour l'appli) :
   on ne devine pas la barre à partir des mains, on SUIT LE DISQUE image par image.
   1) Repère : Oscar pose le doigt au centre du disque et glisse jusqu'au bord. Le vrai centre est le point autour
      duquel s'alignent le plus de cercles (bord, moyeu, manchon), avec l'ovale si la caméra est un peu de biais ;
      puis le bord extérieur est mesuré sous le pixel et une ellipse y est ajustée (moindres carrés robustes).
   2) Suivi : le disque TOURNE pendant le levé. On ne compare donc que ce qui ne change pas avec la rotation :
      la couleur de chaque anneau et le contraste sur le bord circulaire. Taille et ovale suivis, sommet de parabole
      pour le dixième de pixel. Disque perdu : recherche dans toute l'image.
   3) Correction : à chaque image, le bord mesuré sous le pixel recale le centre (pas de dérive).
   4) Téléphone qui bouge : le décor fixe (coins nets loin de la barre) donne le mouvement de la caméra, retiré.
   5) Échelle : le diamètre du disque (45 cm), image par image si le disque change de taille.
   6) Vitesse : ajustement local d'une parabole pondérée (±0,035 s, testé sur levés simulés), les images douteuses comptent peu.
   7) Essais séparés seuls (arraché, épaulé, jeté) ; montées détaillées (répétitions de squat : vitesse et perte).
   Le trajet image par image reste sur le téléphone (IndexedDB 'b:'+id), le résumé dans la fiche de la vidéo. */
const BAR = {mark: null, busy: false}; ANA.showPath = true;
const barOf = v => v?.bar || null;
const BAR_OLY = ['clean', 'snatch', 'jerk', 'pull'];
const barNum = (x, d) => Number.isFinite(x) ? fx(x, d) : '–';

/* ---------- 1. le disque : signature qui ne change pas quand il tourne ---------- */
// R = rayon du disque sur l'image de travail. k = taille par rapport au départ, q = largeur / hauteur (prise de biais).
function barEngine(R) {
  const RG = [.14, .28, .42, .56, .7, .82, .9], NA = 36, NE = 64;
  const ring = RG.map((f, i) => Array.from({length: NA}, (_, j) => { const a = (j + i / RG.length) / NA * 2 * Math.PI; return [Math.cos(a) * f * R, Math.sin(a) * f * R]; }));
  const edge = Array.from({length: NE}, (_, j) => [Math.cos(j / NE * 2 * Math.PI), Math.sin(j / NE * 2 * Math.PI)]);
  let D = null, W = 0, H = 0;
  const at = (x, y) => { x = Math.round(x); y = Math.round(y); return x < 0 || y < 0 || x >= W || y >= H ? -1 : (y * W + x) * 4; };
  const med = a => { a.sort((p, q) => p - q); return a.length ? a[a.length >> 1] : 0; };
  function cerr(col, x, y, k, q) { let s = 0, n = 0;
    for (let i = 0; i < ring.length; i++) { const c = col[i]; if (!c) continue;
      for (let j = 0; j < NA; j++) { const p = at(x + ring[i][j][0] * k * q, y + ring[i][j][1] * k); if (p < 0) continue;
        s += Math.min(150, Math.abs(D[p] - c[0]) + Math.abs(D[p + 1] - c[1]) + Math.abs(D[p + 2] - c[2])); n++; } }
    return n > ring.length * NA * .3 ? s / n : 150; }
  function edg(x, y, k, q) { let s = 0, n = 0; const ry = R * k, rx = ry * q;
    for (const [c, sn] of edge) { const a = at(x + c * (rx - 1.6), y + sn * (ry - 1.6)), b = at(x + c * (rx + 1.6), y + sn * (ry + 1.6)); if (a < 0 || b < 0) continue;
      n++; s += Math.min(1, (Math.abs(D[a] - D[b]) + Math.abs(D[a + 1] - D[b + 1]) + Math.abs(D[a + 2] - D[b + 2])) / 60); }
    return n > NE * .3 ? s / n : 0; }
  function tpl(x, y, k, q) {
    const col = ring.map(r => { const ch = [[], [], []]; for (const o of r) { const p = at(x + o[0] * k * q, y + o[1] * k); if (p >= 0) { ch[0].push(D[p]); ch[1].push(D[p + 1]); ch[2].push(D[p + 2]); } }
      return ch[0].length > NA * .25 ? ch.map(med) : null; });
    return {col, err: cerr(col, x, y, k, q), e: Math.max(.15, edg(x, y, k, q))}; }
  const parts = (T, x, y, k, q) => ({c: Math.exp(-Math.max(0, cerr(T.col, x, y, k, q) - T.err) / 30), e: edg(x, y, k, q) / T.e});
  const score = (T, x, y, k, q) => { const p = parts(T, x, y, k, q); return .55 * p.c + .45 * Math.min(1, p.e); };
  // Autour de la position prévue : grille de 2 px, puis le pixel. Un léger coût pour les sauts loin de la prévision.
  function search(Ts, px, py, range, k, q) { let best = null;
    const test = (x, y) => { let s = -2; for (const o of Ts) s = Math.max(s, score(o.t, x, y, k, q) - o.pen); const z = Math.hypot(x - px, y - py) / range, v = s - .06 * z * z; if (!best || v > best.v) best = {v, s, x, y}; };
    const cx = Math.round(px), cy = Math.round(py);
    for (let y = cy - range; y <= cy + range; y += 2) for (let x = cx - range; x <= cx + range; x += 2) test(x, y);
    const bx = best.x, by = best.y; for (let y = by - 1; y <= by + 1; y++) for (let x = bx - 1; x <= bx + 1; x++) test(x, y);
    return best; }
  const para = (a, b, c) => { const z = a - 2 * b + c; return z < 0 ? Math.max(-.5, Math.min(.5, .5 * (a - c) / z)) : 0; };
  // Taille et ovale ajustés autour de la position trouvée, puis le dixième de pixel.
  function refine(T, x, y, k, q, hold) { let best = null; const sp = hold ? 0 : 1;
    for (let dk = -sp; dk <= sp; dk++) for (let dq = -sp; dq <= sp; dq++) { const k2 = Math.max(.7, Math.min(1.35, k + dk * .025)), q2 = Math.max(.7, Math.min(1.15, q + dq * .025));
      for (let oy = -2; oy <= 2; oy++) for (let ox = -2; ox <= 2; ox++) { const p = parts(T, x + ox, y + oy, k2, q2), v = p.c + Math.min(1.5, p.e) - .004 * (Math.abs(dk) + Math.abs(dq)) - .002 * (ox * ox + oy * oy);
        if (!best || v > best.v) best = {v, x: x + ox, y: y + oy, k: k2, q: q2}; } }
    const nk = k + (best.k - k) * .5, nq = q + (best.q - q) * .5, f = (a, b) => score(T, a, b, nk, nq), s0 = f(best.x, best.y);
    return {k: nk, q: nq, x: best.x + para(f(best.x - 1, best.y), s0, f(best.x + 1, best.y)), y: best.y + para(f(best.x, best.y - 1), s0, f(best.x, best.y + 1))}; }
  function everywhere(T, k, q) { let b = {s: -1};
    for (let y = 0; y < H; y += 4) for (let x = 0; x < W; x += 4) { const v = score(T, x, y, k, q); if (v > b.s) b = {s: v, x, y}; }
    return b.s < .6 ? b : search([{t: T, pen: 0}], b.x, b.y, 4, k, q); }
  return {R, set: (d, w, h) => { D = d; W = w; H = h; }, tpl, search, refine, everywhere, size: () => [W, H]};
}

/* ---------- 2. petite fenêtre en gris, à la résolution voulue, prise dans la source (vidéo ou image) ---------- */
function barWin(src, vw, vh, N, hs) {
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', {willReadFrequently: true}), gray = new Float32Array(N * N), o = {x: 0, y: 0, hs, N};
  o.grab = (px, py) => { const side = N / hs, f = (src.videoWidth || src.width) / vw; o.x = px - side / 2; o.y = py - side / 2; g.fillStyle = '#000'; g.fillRect(0, 0, N, N);
    g.drawImage(src, o.x * f, o.y * f, side * f, side * f, 0, 0, N, N); const d = g.getImageData(0, 0, N, N).data; for (let i = 0; i < N * N; i++) gray[i] = .299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2]; };
  o.px = (x, y) => { if (x < 0 || y < 0 || x >= N - 1 || y >= N - 1) return 0; const x0 = x | 0, y0 = y | 0, fx_ = x - x0, fy = y - y0, i = y0 * N + x0;
    return gray[i] * (1 - fx_) * (1 - fy) + gray[i + 1] * fx_ * (1 - fy) + gray[i + N] * (1 - fx_) * fy + gray[i + N + 1] * fx_ * fy; };
  return o;
}
const barPeak = (a, b, c) => { const d = a - 2 * b + c; return d < 0 ? Math.max(-.5, Math.min(.5, .5 * (a - c) / d)) : 0; };
// Le vrai centre : là où le plus de cercles concentriques s'alignent (bord de la face, moyeu, manchon).
function barCenter(src, vw, vh, sel) {
  const hs = Math.min(1.5, 90 / sel.r), R = sel.r * hs, reach = Math.max(4, Math.round(R * .15)), N = Math.ceil((R * 1.32 + reach + 4) * 2), win = barWin(src, vw, vh, N, hs), NA = 72;
  const dir = Array.from({length: NA}, (_, a) => [Math.cos(a / NA * 2 * Math.PI), Math.sin(a / NA * 2 * Math.PI)]);
  win.grab(sel.x, sel.y); const cx = (sel.x - win.x) * hs, cy = (sel.y - win.y) * hs; let best = {v: -1};
  const sc = (x, y, q) => { let tot = 0; for (let rho = R * .1; rho <= R * 1.15; rho += 1.5) { let m = 0; for (const [ux0, uy] of dir) { const ux = ux0 * q; m += win.px(x + ux * (rho + 1), y + uy * (rho + 1)) - win.px(x + ux * (rho - 1), y + uy * (rho - 1)); } m /= NA; tot += m * m; } return tot; };
  const test = (dx, dy, q) => { const raw = sc(cx + dx, cy + dy, q), v = raw * (1 - .35 * (dx * dx + dy * dy) / (reach * reach)); if (v > best.v) best = {v, s: raw, x: dx, y: dy, q}; };
  for (let q = .8; q <= 1.081; q += .04) for (let dy = -reach; dy <= reach; dy += 2) for (let dx = -reach; dx <= reach; dx += 2) test(dx, dy, q);
  const b = best; for (let q = b.q - .02; q <= b.q + .021; q += .01) for (let dy = b.y - 2; dy <= b.y + 2; dy++) for (let dx = b.x - 2; dx <= b.x + 2; dx++) test(dx, dy, q);
  let X = cx + best.x, Y = cy + best.y; const s0 = best.s;
  X += barPeak(sc(X - 1, Y, best.q), s0, sc(X + 1, Y, best.q)); Y += barPeak(sc(cx + best.x, Y - 1, best.q), s0, sc(cx + best.x, Y + 1, best.q));
  return {x: win.x + X / hs, y: win.y + Y / hs, q: best.q};
}
// Le bord extérieur mesuré sous le pixel le long de 120 rayons, puis l'ellipse qui l'épouse en écartant les points aberrants.
function barRim(src, vw, vh, r) {
  const hs = Math.min(1.5, 150 / r), N = Math.ceil(r * 1.45 * 2 * hs) + 8, win = barWin(src, vw, vh, N, hs), NR = 120;
  return {fit(c) {
    win.grab(c.cx, c.cy); const cx0 = (c.cx - win.x) * hs, cy0 = (c.cy - win.y) * hs, rx0 = c.rx * hs, ry0 = c.ry * hs, e = {cx: cx0, cy: cy0, rx: rx0, ry: ry0}; let span = Math.max(5, ry0 * .07), used = 0;
    for (let it = 0; it < 3; it++) { const pts = [];
      for (let a = 0; a < NR; a++) { const co = Math.cos(a / NR * 2 * Math.PI), si = Math.sin(a / NR * 2 * Math.PI), bx = e.cx + e.rx * co, by = e.cy + e.ry * si; let nx = co / e.rx, ny = si / e.ry; const nl = Math.hypot(nx, ny); nx /= nl; ny /= nl;
        const gr = []; let mx = 0; for (let t = -span; t <= span; t++) { const v = Math.abs(win.px(bx + nx * (t + 1), by + ny * (t + 1)) - win.px(bx + nx * (t - 1), by + ny * (t - 1))); gr.push(v); if (v > mx) mx = v; }
        if (mx < 18) continue;
        // Le contraste net le plus à l'extérieur : le bord du disque, pas celui de la face peinte.
        for (let t = gr.length - 2; t > 0; t--) if (gr[t] >= mx * .6 && gr[t] >= gr[t - 1] && gr[t] >= gr[t + 1]) { const off = -span + t + barPeak(gr[t - 1], gr[t], gr[t + 1]); pts.push([bx + nx * off, by + ny * off]); break; } }
      if (pts.length < NR * .35) return null;
      for (let s = 0; s < 4; s++) { const A = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], B = [0, 0, 0, 0]; used = 0; const cut = Math.max(1.5, 4 - s);
        for (const p of pts) { const dx = p[0] - e.cx, dy = p[1] - e.cy, len = Math.hypot(dx, dy) || 1, d = Math.hypot(dx / e.rx, dy / e.ry) || 1, res = len - len / d; if (Math.abs(res) > cut) continue;
          const w = (1 - (res / cut) ** 2) ** 2, ca = dx / len, sa = dy / len, J = [ca, sa, ca * ca, sa * sa]; used++;
          for (let m = 0; m < 4; m++) { B[m] += w * J[m] * res; for (let n = 0; n < 4; n++) A[m][n] += w * J[m] * J[n]; } }
        if (used < NR * .25) return null;
        const X = barSolve4(A, B); e.cx += X[0]; e.cy += X[1]; e.rx += X[2]; e.ry += X[3]; }
      span = Math.max(3, span * .6); }
    if (Math.abs(e.ry / ry0 - 1) > .08 || Math.abs(e.rx / rx0 - 1) > .1 || Math.hypot(e.cx - cx0, e.cy - cy0) > ry0 * .1) return null;
    return {cx: win.x + e.cx / hs, cy: win.y + e.cy / hs, rx: e.rx / hs, ry: e.ry / hs, support: used / NR}; }};
}
function barSolve4(A, B) { A = A.map(r => r.slice()); B = B.slice(); for (let m = 0; m < 4; m++) A[m][m] += 1e-3;
  for (let k = 0; k < 4; k++) for (let m = k + 1; m < 4; m++) { const f = A[m][k] / A[k][k]; for (let n = k; n < 4; n++) A[m][n] -= f * A[k][n]; B[m] -= f * B[k]; }
  const X = [0, 0, 0, 0]; for (let k = 3; k >= 0; k--) { let s = B[k]; for (let n = k + 1; n < 4; n++) s -= A[k][n] * X[n]; X[k] = s / A[k][k]; } return X; }

/* ---------- 3. le téléphone qui bouge : le décor fixe, loin de la barre ---------- */
function barCam(src, vw, vh, r) {
  const sc = Math.min(1, 360 / vw), W = Math.round(vw * sc), H = Math.round(vh * sc), c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', {willReadFrequently: true}), T = 10; let pat = null, last = {x: 0, y: 0}, base = {x: 0, y: 0}, vel = {x: 0, y: 0}, bx = 0;
  const grab = () => { g.drawImage(src, 0, 0, W, H); const d = g.getImageData(0, 0, W, H).data, a = new Float32Array(W * H); for (let i = 0; i < W * H; i++) a[i] = .299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2]; return a; };
  const cut = (a, x, y) => { const v = new Float32Array((2 * T + 1) ** 2); let k = 0, m = 0; for (let j = -T; j <= T; j++) for (let i = -T; i <= T; i++) { v[k] = a[(y + j) * W + x + i]; m += v[k++]; } m /= k; let s = 0; for (let i = 0; i < k; i++) { v[i] -= m; s += v[i] * v[i]; } const n = Math.sqrt(s) || 1; for (let i = 0; i < k; i++) v[i] /= n; return v; };
  function choose(a) { const cand = [];
    for (let y = T + 14; y < H - T - 14; y += 14) for (let x = T + 14; x < W - T - 14; x += 14) { if (Math.abs(x - bx * sc) < r * sc * 1.6) continue;
      // Un coin : du contraste dans les deux directions (sinon le repère glisse le long d'un bord).
      let gx = 0, gy = 0, gxy = 0; for (let j = -T; j < T; j += 2) for (let i = -T; i < T; i += 2) { const o = (y + j) * W + x + i, dx = a[o + 1] - a[o], dy = a[o + W] - a[o]; gx += dx * dx; gy += dy * dy; gxy += dx * dy; }
      const cn = (gx + gy - Math.sqrt((gx - gy) ** 2 + 4 * gxy * gxy)) / 2; if (cn > 3000) cand.push({x, y, c: cn}); }
    cand.sort((u, v) => v.c - u.c); const out = [], cell = {};
    for (const p of cand) { const key = Math.floor(p.x / W * 5) + '_' + Math.floor(p.y / H * 8); if ((cell[key] || 0) < 2 && out.length < 40 && out.every(o => Math.hypot(o.x - p.x, o.y - p.y) > 22)) { cell[key] = (cell[key] || 0) + 1; p.t = cut(a, p.x, p.y); out.push(p); } }
    return out; }
  function locate(a, p) { const cx = Math.round(p.x + last.x + vel.x), cy = Math.round(p.y + last.y + vel.y); let b = {s: -2};
    // Corrélation normalisée sans copie : le motif est déjà centré, donc Σ(v − m)·t = Σ v·t.
    const nc = (x, y) => { if (x < T || y < T || x >= W - T || y >= H - T) return -2; let s = 0, m = 0, q = 0, k = 0;
      for (let j = -T; j <= T; j++) { const o = (y + j) * W + x; for (let i = -T; i <= T; i++) { const v = a[o + i]; s += v * p.t[k++]; m += v; q += v * v; } }
      m /= k; return s / Math.sqrt(Math.max(1e-6, q - k * m * m)); };
    for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) { const s = nc(cx + dx, cy + dy); if (s > b.s) b = {s, x: cx + dx, y: cy + dy}; }
    if (b.s < .85) return null; return {x: b.x + barPeak(nc(b.x - 1, b.y), b.s, nc(b.x + 1, b.y)) - p.x, y: b.y + barPeak(nc(b.x, b.y - 1), b.s, nc(b.x, b.y + 1)) - p.y}; }
  const total = () => ({x: (base.x + last.x) / sc, y: (base.y + last.y) / sc});
  return {step(nx) { if (nx !== undefined) bx = nx; const a = grab(); if (!pat) { pat = choose(a); return total(); }
    const d = pat.map(p => locate(a, p)).filter(Boolean), ex = last.x + vel.x, ey = last.y + vel.y; let near = [], most = 0;
    // Le déplacement retenu : celui sur lequel le plus de repères s'accordent (l'athlète qui bouge est mis de côté).
    for (const c of d) { const grp = d.filter(m => Math.hypot(m.x - c.x, m.y - c.y) < 1.2), v = grp.length + (Math.hypot(c.x - ex, c.y - ey) < 2 ? 1.5 : 0); if (v > most) { most = v; near = grp; } }
    if (near.length >= 3) { const now = {x: anMean(near.map(m => m.x)), y: anMean(near.map(m => m.y))}; vel = {x: now.x - last.x, y: now.y - last.y}; last = now; } else vel = {x: 0, y: 0};
    if (near.length < Math.max(5, pat.length * .35) || Math.hypot(last.x, last.y) > 45) { const fr = choose(a); if (fr.length >= 3) { base = {x: base.x + last.x, y: base.y + last.y}; last = {x: 0, y: 0}; pat = fr; } }
    return total(); }};
}

/* ---------- 4. le suivi sur toute la vidéo ---------- */
// getFrame(i) : la source montre l'image i. Une ligne par image : [t, x, y, score, sûr (1/0), taille, cam x, cam y, ovale].
async function barTrack(o) {
  const {src, vw, vh, n, i0, fps, init, getFrame, onp, keep} = o, r = init.r, sc = Math.min(1, 40 / r), W = Math.round(vw * sc), H = Math.round(vh * sc);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', {willReadFrequently: true}), E = barEngine(r * sc), R = E.R;
  const rim = barRim(src, vw, vh, r), tOf = i => (i + .5) / fps, out = keep || [];
  const pic = () => { g.drawImage(src, 0, 0, W, H); E.set(g.getImageData(0, 0, W, H).data, W, H); };
  await getFrame(i0); pic();
  const k0 = init.k || 1, q0 = init.q || 1, anchor = E.tpl(init.x * sc, init.y * sc, k0, q0);
  const pass = async (dir, start, cam0) => {
    let x = init.x * sc, y = init.y * sc, k = k0, q = q0, vx = 0, vy = 0, lost = 0, adapt = anchor, bias = {x: 0, y: 0}, size = k0;
    await getFrame(i0); pic(); const cam = barCam(src, vw, vh, r), c0 = cam.step(init.x);
    if (dir > 0) out.push([+tOf(i0).toFixed(4), +init.x.toFixed(2), +init.y.toFixed(2), 1, 1, +k0.toFixed(4), +(c0.x + cam0.x).toFixed(2), +(c0.y + cam0.y).toFixed(2), +q0.toFixed(3)]);
    for (let i = start; i >= 0 && i < n; i += dir) { if (BAR.cancel) break;
      await getFrame(i); pic();
      const range = Math.round(R * (.75 + Math.min(lost, 4) * .25)) + Math.round(R * 3 / fps), Ts = [{t: anchor, pen: 0}, {t: adapt, pen: .04}];
      let m = E.search(Ts, x + vx, y + vy, range, k, q), ok = m.s >= .55, cutoff = false;
      if (!ok && lost >= 3) { const w = E.everywhere(anchor, k0, q0); if (w.s >= .8) { m = w; ok = true; k = k0; q = q0; vx = vy = 0; } }
      if (ok) { const ry = r * k, rx = ry * q, mx = m.x / sc, my = m.y / sc, ou = r * .03;
        // Disque coupé par le bord de l'image : sa taille et sa forme ne se mesurent plus, on les garde.
        cutoff = mx - rx < -ou || mx + rx > vw + ou || my - ry < -ou || my + ry > vh + ou;
        const z = E.refine(anchor, m.x, m.y, k, q, cutoff); k = z.k; q = z.q; vx = z.x - x; vy = z.y - y; x = z.x; y = z.y; lost = 0;
        if (m.s > .68 && !cutoff) adapt = E.tpl(x, y, k, q); }
      else { lost++; x = Math.max(0, Math.min(W - 1, x + vx)); y = Math.max(0, Math.min(H - 1, y + vy)); vx *= .6; vy *= .6; if (lost > 20) break; }
      size = k;
      // Le bord mesuré sous le pixel recale le centre : « bias » = ce que le bord dit de plus que le suivi.
      if (ok && !cutoff) { const e = rim.fit({cx: x / sc + bias.x, cy: y / sc + bias.y, rx: r * k * q, ry: r * k});
        if (e) { size = e.ry / r; const gx = e.cx - x / sc - bias.x, gy = e.cy - y / sc - bias.y, gn = Math.hypot(gx, gy) < r * .04 ? .5 : .08; bias.x += gx * gn; bias.y += gy * gn;
          const far = Math.hypot(bias.x, bias.y), lim = r * .1; if (far > lim) { bias.x *= lim / far; bias.y *= lim / far; } } }
      const px = x / sc + bias.x, py = y / sc + bias.y, cm = cam.step(px);
      out.push([+tOf(i).toFixed(4), +px.toFixed(2), +py.toFixed(2), +m.s.toFixed(3), ok ? 1 : 0, +size.toFixed(4), +(cm.x + cam0.x).toFixed(2), +(cm.y + cam0.y).toFixed(2), +q.toFixed(3)]);
      onp?.(i, px, py, r * size, q, ok); } };
  const cam0 = o.cam0 || {x: 0, y: 0};
  await pass(1, i0 + 1, cam0); if (!keep) await pass(-1, i0 - 1, cam0);
  return out.sort((a, b) => a[0] - b[0]);
}

/* ---------- 5. vitesse et accélération : parabole locale pondérée ---------- */
// Valeur, pente et courbure au point i, sur ±half images (poids en cube : le centre compte le plus, les images douteuses peu).
function barFit(a, w, i, half, dt) { const n = a.length; let lo = Math.max(0, i - half), hi = Math.min(n - 1, i + half);
  while (hi - lo < 2 * half && hi - lo < n - 1) { if (lo > 0) lo--; else hi++; }
  const sp = Math.max(i - lo, hi - i) + 1; let s0 = 0, s1 = 0, s2 = 0, s3 = 0, s4 = 0, t0 = 0, t1 = 0, t2 = 0;
  for (let j = lo; j <= hi; j++) { const t = j - i, c = w[j] * (1 - (Math.abs(t) / sp) ** 3) ** 3, tt = t * t; s0 += c; s1 += c * t; s2 += c * tt; s3 += c * tt * t; s4 += c * tt * tt; t0 += c * a[j]; t1 += c * a[j] * t; t2 += c * a[j] * tt; }
  const det = s0 * (s2 * s4 - s3 * s3) - s1 * (s1 * s4 - s3 * s2) + s2 * (s1 * s3 - s2 * s2); if (Math.abs(det) < 1e-12) return {v: a[i], d: 0, c: 0};
  const c0 = (t0 * (s2 * s4 - s3 * s3) - s1 * (t1 * s4 - s3 * t2) + s2 * (t1 * s3 - s2 * t2)) / det, c1 = (s0 * (t1 * s4 - t2 * s3) - t0 * (s1 * s4 - s3 * s2) + s2 * (s1 * t2 - t1 * s2)) / det,
    c2 = (s0 * (s2 * t2 - s3 * t1) - s1 * (s1 * t2 - s3 * t0) + t0 * (s1 * s3 - s2 * s2)) / det;
  return {v: c0, d: c1 / dt, c: 2 * c2 / (dt * dt)}; }
// La cinématique : positions en mètres (y vers le haut), vitesses, accélérations, à partir du suivi.
function barKin(B, pts) {
  const L = pts.filter(p => p && Number.isFinite(p[1])); if (L.length < 8) return null;
  const n = L.length, slow = B.slow || 1, t = L.map(p => p[0] / slow), dt = (t.at(-1) - t[0]) / (n - 1), fs = 1 / dt;
  const ok = L.map(p => p[4] == null ? (p[3] >= .55 ? 1 : 0) : p[4]), w = ok.map(k => k ? 1 : .15);
  const big = L.some(p => Math.hypot(p[6] || 0, p[7] || 0) > 2), gx = L.map(p => p[1] - (big ? p[6] || 0 : 0)), gy = L.map(p => p[2] - (big ? p[7] || 0 : 0));
  // De profil, le disque garde la même taille : une seule échelle évite d'ajouter du bruit. Sinon, image par image.
  const sp = Math.max(3, Math.round(fs / 5)), raw = L.map(p => p[5] || 1), sz = raw.map((_, i) => anMed(raw.slice(Math.max(0, i - sp), i + sp + 1))), srt = sz.slice().sort((a, b) => a - b);
  const one = srt[Math.floor(n * .95)] / srt[Math.floor(n * .05)] < 1.06, m1 = anMed(sz), mpp = (one ? sz.map(() => m1) : sz).map(k => B.dcm / 100 / (2 * B.r * k));
  const rx = [0], ry = [0]; for (let i = 1; i < n; i++) { const c = (mpp[i] + mpp[i - 1]) / 2; rx.push(rx[i - 1] + (gx[i] - gx[i - 1]) * c); ry.push(ry[i - 1] - (gy[i] - gy[i - 1]) * c); }
  const hp = Math.max(2, Math.round(.05 / dt)), hv = Math.max(2, Math.round(.035 / dt)), ha = Math.max(3, Math.round(.07 / dt)), F = (a, h) => a.map((_, i) => barFit(a, w, i, h, dt));
  const fx_ = F(rx, hp), fy = F(ry, hp), vX = F(rx, hv), vY = F(ry, hv), aX = F(rx, ha), aY = F(ry, ha), qx = F(L.map(p => p[1]), hp), qy = F(L.map(p => p[2]), hp);
  return {L, t, dt, fs, ok, X: fx_.map(o => o.v), Y: fy.map(o => o.v), vx: vX.map(o => o.d), vy: vY.map(o => o.d), ax: aX.map(o => o.c), ay: aY.map(o => o.c), px: qx.map(o => o.v), py: qy.map(o => o.v),
    sz: L.map(p => p[5] || 1), oq: L.map(p => p[8] || B.q || 1), mpp: anMed(mpp), cam: big};
}

/* ---------- 6. essais, montées et chiffres ---------- */
// Une montée : la barre monte d'au moins 15 cm, et redescend d'au moins 5 cm ensuite (ou la vidéo s'arrête).
function barRises(K, s, e) { const y = i => K.Y[i] * 100, out = []; let lo = s, hi = s, up = false;
  for (let i = s + 1; i <= e; i++) { if (!up) { if (y(i) < y(lo)) lo = i; if (y(i) - y(lo) >= 15) { up = true; hi = i; } } else { if (y(i) > y(hi)) hi = i; if (y(hi) - y(i) >= 5) { out.push([lo, hi]); up = false; lo = i; } } }
  if (up) out.push([lo, hi]);
  // La montée « utile » (comme les capteurs de barre) : de part et d'autre de la vitesse max, tant que la barre monte à plus de 10 % de celle-ci.
  return out.map(([a0, b0]) => { let ip = a0; for (let i = a0; i <= b0; i++) if (K.vy[i] > K.vy[ip]) ip = i; const vp = Math.max(0, K.vy[ip]);
    let a = ip, b = ip; while (a > a0 && K.vy[a - 1] > vp * .1) a--; while (b < b0 && K.vy[b + 1] > vp * .1) b++;
    return {a, b, h: (y(b0) - y(a0)) / 100, vp, vm: b > a ? (K.Y[b] - K.Y[a]) / (K.t[b] - K.t[a]) : 0}; }); }
// Un essai (arraché, épaulé, jeté) : la barre quitte le voisinage du sol et monte d'au moins 50 cm ; il finit quand elle redescend.
function barSegs(K, ex) { const n = K.t.length, all = [{s: 0, e: n - 1}]; if (!BAR_OLY.includes(ex) || ex === 'jerk') return all;
  const h = [], dt = K.dt; let lastH = 0; K.Y.forEach((v, i) => { if (K.ok[i]) lastH = (v - K.Y[0]) * 100; h.push(lastH); });
  const srt = h.slice().sort((a, b) => a - b), floor = srt[Math.floor(n * .05)], low = floor + 25, jump = 600 * dt, out = []; let prev = -1;
  for (let c = 1; c < n; c++) { if (c <= prev || !(h[c - 1] < low && h[c] >= low)) continue;
    let a = c - 1; const back = Math.max(prev + 1, c - Math.round(3 / dt)); while (a > back && (h[a] > floor + 3 || h[a - 1] < h[a] - .2)) a--;
    let e = c, mx = h[c], lost = 0, bad = 0, broken = false;
    while (e < n - 1) { const v = h[e + 1]; lost = K.ok[e + 1] ? 0 : lost + 1; if (v < low || mx - v > 60 || lost > 2) break; if (Math.abs(v - h[e]) > jump) { if (mx - h[a] < 50) broken = true; break; } e++; mx = Math.max(mx, v); if (lost) bad++; }
    // Un saut impossible pendant la montée : le suivi a rattrapé une barre lâchée, pas un essai.
    for (let j = a + 1; j <= e && h[j - 1] < h[a] + 50; j++) if (Math.abs(h[j] - h[j - 1]) > jump) broken = true;
    // La barre doit être posée avant le départ : sinon c'est le rebond d'une barre lâchée.
    const w0 = Math.max(0, c - Math.round(.8 / dt)), w1 = c - Math.round(.4 / dt); if (w1 > w0) { const p = h.slice(w0, w1 + 1); if (Math.max(...p) > floor + 15 || Math.max(...p) - Math.min(...p) > 12) broken = true; }
    if (broken || h[a] < floor - 25 || mx - h[a] < 50 || bad > (e - a) * .2 || (e - c) * dt < .3) continue;
    while (e > c && !K.ok[e]) e--; out.push({s: Math.max(prev + 1, a - Math.round(.5 / dt)), e}); prev = e; }
  return out.length ? out : all; }
function barStats(K, ex, facing, sel) {
  const segs = barSegs(K, ex), si = Math.max(0, Math.min(segs.length - 1, sel || 0)), {s, e} = segs[si], R = barRises(K, s, e), oly = BAR_OLY.includes(ex) && R.length;
  const dir = facing || 1, st = {segs: segs.map(g => [g.s, g.e, +K.t[g.s].toFixed(2)]), sel: si, s, e, facing: !!facing, oly: !!oly, unsure: K.ok.slice(s, e + 1).filter(k => !k).length, fs: K.fs};
  st.reps = R.map(r => ({h: +r.h.toFixed(3), vm: +r.vm.toFixed(3), vp: +r.vp.toFixed(3), a: r.a, b: r.b}));
  if (oly) { const p = R[0]; let fast = p.a; for (let i = p.a; i <= p.b; i++) if (K.vy[i] > K.vy[fast]) fast = i;
    // Vrai décollage : le dernier instant où la barre est encore presque immobile avant sa vitesse maximale.
    let off = fast; while (off > p.a && (K.vy[off] > .1 || K.Y[off] - K.Y[p.a] > .08)) off--;
    let top = fast; while (top < p.b && K.vy[top] > .08) top++; const ah = Math.min(p.b, top + Math.round(.15 / K.dt)); for (let i = top + 1; i <= ah; i++) if (K.Y[i] > K.Y[top]) top = i;
    let ct = top; for (let i = top + 1; i <= e; i++) { if (K.Y[i] < K.Y[ct]) ct = i; else if (K.Y[i] - K.Y[ct] > .02) break; }
    const H = K.Y[top] - K.Y[off], rel = i => (K.X[i] - K.X[off]) * dir;
    let loop = 0; for (let j = off; j <= top; j++) if (K.Y[j] - K.Y[off] >= H * .5) loop = Math.max(loop, Math.abs(K.X[j] - K.X[ct]));
    Object.assign(st, {off, top, ct, h: H, vmax: p.vp, tv: K.t[fast] - K.t[off], vmean: top > off ? H / (K.t[top] - K.t[off]) : 0,
      drop: K.Y[top] - K.Y[ct] >= .02 ? K.Y[top] - K.Y[ct] : 0, loop, shift: rel(ct), range: Math.max(...K.X.slice(off, ct + 1)) - Math.min(...K.X.slice(off, ct + 1)),
      fwd: Math.max(0, ...K.X.slice(off, ct + 1).map((_, j) => rel(off + j))), back: -Math.min(0, ...K.X.slice(off, top + 1).map((_, j) => rel(off + j)))}); }
  else { const Ys = K.Y.slice(s, e + 1), Xs = K.X.slice(s, e + 1), best = R.length ? Math.max(...R.map(r => r.vm)) : 0;
    Object.assign(st, {h: Math.max(...Ys) - Math.min(...Ys), range: Math.max(...Xs) - Math.min(...Xs), vmax: R.length ? Math.max(...R.map(r => r.vp)) : Math.max(...K.vy.slice(s, e + 1)), vbest: best,
      loss: R.length >= 3 && best > 0 ? (best - R.at(-1).vm) / best : null}); }
  return st;
}

/* ---------- 7. repérer le disque sur la vidéo ---------- */
function barVidRect(el) { const a = el.videoWidth / el.videoHeight, ew = el.clientWidth, eh = el.clientHeight, w = ew / eh > a ? eh * a : ew, h = ew / eh > a ? eh : ew / a; return {ox: el.offsetLeft + (ew - w) / 2, oy: el.offsetTop + (eh - h) / 2, w, h}; }
function barMarkMode(on, fix) { const box = document.querySelector('.vbox'), el = box?.querySelector('[data-vvid]'); if (!box || !el) return; el.pause?.();
  let ov = box.querySelector('.vbarov'); if (!on) { ov?.remove(); return; }
  if (!ov) { ov = document.createElement('div'); ov.className = 'vboxov vbarov'; ov.innerHTML = '<b></b><span></span>'; box.appendChild(ov); }
  ov.querySelector('span').textContent = fix ? 'Replace le cercle : doigt au centre du disque, glisse jusqu\'à son bord' : 'Doigt au centre du disque, glisse jusqu\'à son bord';
  const ring = ov.querySelector('b'); let c = null; const pos = e => { const b = box.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  ov.onpointerdown = e => { e.preventDefault(); ov.setPointerCapture(e.pointerId); c = pos(e); ring.style.cssText = `left:${c[0]}px;top:${c[1]}px;width:0;height:0;display:block`; };
  ov.onpointermove = e => { if (!c) return; const p = pos(e), r = Math.hypot(p[0] - c[0], p[1] - c[1]); ring.style.left = c[0] - r + 'px'; ring.style.top = c[1] - r + 'px'; ring.style.width = ring.style.height = 2 * r + 'px'; };
  ov.onpointerup = e => { if (!c) return; const p = pos(e), g = barVidRect(el), k = el.videoWidth / g.w, r = Math.hypot(p[0] - c[0], p[1] - c[1]) * k, cx = (c[0] - g.ox) * k, cy = (c[1] - g.oy) * k; c = null;
    if (r < 8) { toast('Glisse du centre jusqu\'au bord du disque'); ring.style.display = 'none'; return; }
    barMarkMode(false); barRun(VP.id, {t: el.currentTime, x: cx, y: cy, r}, fix); };
}
// Le rayon : le contour net le plus extérieur entre 70 et 135 % du cercle tracé (le doigt n'est jamais pile sur le bord).
function barRadius(src, vw, vh, c, r0) {
  const hs = Math.min(1.5, 120 / r0), N = Math.ceil(r0 * 1.45 * 2 * hs) + 8, win = barWin(src, vw, vh, N, hs), NA = 96, R0 = r0 * hs, L = [];
  win.grab(c.x, c.y); const cx = (c.x - win.x) * hs, cy = (c.y - win.y) * hs;
  for (let rho = R0 * .7; rho <= R0 * 1.35; rho += .5) { let m = 0, k = 0; for (let a = 0; a < NA; a++) { const ux = Math.cos(a / NA * 2 * Math.PI) * c.q, uy = Math.sin(a / NA * 2 * Math.PI), v = Math.abs(win.px(cx + ux * (rho + 1), cy + uy * (rho + 1)) - win.px(cx + ux * (rho - 1), cy + uy * (rho - 1))); if (v) { m += v; k++; } } L.push([rho, k ? m / k : 0]); }
  const mx = Math.max(...L.map(x => x[1])); for (let i = L.length - 2; i > 0; i--) if (L[i][1] >= mx * .6 && L[i][1] >= L[i - 1][1] && L[i][1] >= L[i + 1][1]) return (L[i][0] + barPeak(L[i - 1][1], L[i][1], L[i + 1][1]) * .5) / hs;
  return r0; }
// Le cercle posé au doigt devient le vrai disque : centre des cercles concentriques, rayon, puis bord mesuré sous le pixel.
function barSettle(src, vw, vh, init) {
  const c = barCenter(src, vw, vh, init); let x = c.x, y = c.y, r = barRadius(src, vw, vh, c, init.r), q = c.q;
  const e = barRim(src, vw, vh, r).fit({cx: x, cy: y, rx: r * q, ry: r}); if (e) { x = e.cx; y = e.cy; r = e.ry; q = e.rx / e.ry; }
  return {...init, x, y, r, q, k: 1, rim: !!e};
}
async function barRun(id, init, fix) {
  if (BAR.busy) return; BAR.busy = true; BAR.cancel = false; const v = vids().find(x => x.id === id), blob = await vdbGet(id); if (!v || !blob) { BAR.busy = false; toast('La vidéo n\'est pas sur ce téléphone'); return; }
  const pr = t => { const e = document.querySelector('[data-barprog]'); if (e) e.textContent = t; };
  const el = anVidEl(blob); await new Promise(ok => { el.onloadeddata = ok; setTimeout(ok, 6000); });
  const D = el.duration || 0, fps = (+v.fps || 30), n = Math.min(1800, Math.floor(D * fps)), vw = el.videoWidth, vh = el.videoHeight, i0 = Math.max(0, Math.min(n - 1, Math.floor(init.t * fps)));
  const getFrame = i => anSeek(el, Math.min(D - .001, (i + .5) / fps));
  try { await getFrame(i0);
    const B0 = barOf(v), P0 = fix ? await vdbGet('b:' + id) : null; let it = barSettle(el, vw, vh, init), keep = null, cam0 = null;
    if (fix && B0 && P0?.length) { const t0 = (i0 + .5) / fps; keep = P0.filter(p => p[0] < t0 - 1e-4); const pv = keep.at(-1); cam0 = pv ? {x: pv[6] || 0, y: pv[7] || 0} : null;
      // On garde la taille de départ du disque : la nouvelle partie reste à la même échelle.
      it = {...it, k: it.r / B0.r, r: B0.r, q: it.q}; }
    let done = 0; const tot = fix ? n - i0 : n;
    const pts = await barTrack({src: el, vw, vh, n, i0, fps, init: it, getFrame, keep, cam0: cam0 || undefined, onp: () => { done++; if (done % 5 === 0) pr(`Suivi du disque… ${Math.round(done / tot * 100)} %`); }});
    await vdbPut('b:' + id, pts);
    const B = {r: +(fix && B0 ? B0.r : it.r).toFixed(2), q: +(fix && B0 ? B0.q || 1 : it.q).toFixed(3), dcm: B0?.dcm || BAR.dcm || 45, slow: +v.slow || 1, t0: fix && B0 ? B0.t0 : init.t, n: pts.length, at: Date.now(), sel: 0, ver: 2};
    const K = barKin(B, pts), Pz = ANA.cache[id] || await vdbGet('p:' + id); if (K) B.st = barStats(K, v.ex, barFacing(Pz), 0);
    vidUp(id, x => ({...x, bar: B, an: x.an ? {...x.an, rows: barRows(x, B)} : x.an}), true); BAR.k = null;
    const sure = pts.filter(p => p[4]).length; toast(sure > pts.length * .8 ? 'Barre suivie' : 'Barre suivie en partie : le rouge montre les passages douteux'); }
  catch (e) { toast('Le suivi a échoué : ' + (e.message || e)); }
  finally { URL.revokeObjectURL(el.src); el.remove(); BAR.busy = false; const y = $('#pane-scroll')?.scrollTop; if (VP.id === id) { paneRender(); if (y != null) $('#pane-scroll').scrollTop = y; } }
}
// Le sens où regarde l'athlète (le nez devant l'oreille) : pour dire si la barre recule vers lui ou part devant.
function barFacing(P) { if (!P?.F) return 0; const d = P.F.filter(f => f.p && f.p[0][2] > .5).map(f => f.p[0][0] - ((f.p[7][2] > f.p[8][2] ? f.p[7] : f.p[8])[0])); if (!d.length) return 0; const m = anMed(d); return Math.abs(m) > 2 ? Math.sign(m) : 0; }
function barRows(v, B) {
  const R = (v.an?.rows || []).filter(r => !['bardev', 'vbar', 'hbar', 'barfwd', 'bdrop', 'bloop', 'vloss'].includes(r.k)), s = B.st; if (!s) return R;
  const cm = x => Math.round(x * 100);
  if (s.oly) { const sn = v.ex === 'snatch', jk = v.ex === 'jerk';
    R.push(anRow('vbar', 'Vitesse max de la barre', s.vmax, `${fx(s.vmax, 2)} m/s`, sn ? anLv(s.vmax, 1.8, 1.55, true) : jk ? anLv(s.vmax, 1.5, 1.3, true) : anLv(s.vmax, 1.45, 1.25, true), sn ? '1,8 à 2,1 m/s à l\'arraché (meilleurs)' : jk ? '1,5 à 1,9 m/s à l\'impulsion du jeté' : '1,45 à 1,8 m/s à l\'épaulé'));
    R.push(anRow('hbar', 'Hauteur de la barre au plus haut', s.h, `${cm(s.h)} cm de montée`, 'good', 'selon ta taille et le mouvement'));
    if (s.drop && !jk) R.push(anRow('bdrop', 'Descente sous la barre', s.drop, `${cm(s.drop)} cm`, anLv(cm(s.drop), sn ? 15 : 18, sn ? 22 : 25), 'peu : tu passes vite dessous (Gourgoulis 2002, Stone 1998)'));
    if (s.facing) { R.push(anRow('bardev', 'Barre qui part devant', s.fwd, `${cm(s.fwd)} cm devant sa ligne de départ`, anLv(cm(s.fwd), 3, 8), 'jamais devant la ligne de départ (Garhammer : la barre recule vers l\'athlète)'));
      R.push(anRow('barfwd', 'Recul vers toi au 2e tirage', s.back, `${cm(s.back)} cm`, cm(s.back) <= 15 ? 'good' : cm(s.back) <= 22 ? 'warn' : 'bad', '5 à 15 cm vers l\'athlète, sans boucle trop large')); }
    else R.push(anRow('bloop', 'Courbe de la barre en haut du tirage', s.loop, `${cm(s.loop)} cm d'avant en arrière`, anLv(cm(s.loop), 12, 18), 'une courbe en S serrée : 12 cm au plus')); }
  else { R.push(anRow('bardev', 'Écart avant-arrière de la barre', s.range, `${cm(s.range)} cm d'un bout à l'autre`, anLv(cm(s.range), 8, 15), 'barre au-dessus du milieu du pied : 8 cm au plus'));
    if (s.loss != null) R.push(anRow('vloss', 'Perte de vitesse dans la série', s.loss, `${Math.round(s.loss * 100)} % entre ta meilleure et ta dernière`, anLv(s.loss * 100, 20, 30), '20 % au plus pour la vitesse et les sauts (Pareja-Blanco 2017)')); }
  return R.filter(Boolean);
}
Object.assign(AN_IMP, {vbar: 8, bardev: 8, barfwd: 7, bdrop: 6, bloop: 6, vloss: 6, hbar: 3});

/* ---------- 8. l'affichage : le disque suivi, le trajet, la flèche de force, la courbe de vitesse ---------- */
async function barData(id) { const v = vids().find(x => x.id === id), B = barOf(v); if (!B) return null;
  if (BAR.k?.id === id && BAR.k.at === B.at) return BAR.k; const pts = await vdbGet('b:' + id); if (!pts?.length) return null; const K = barKin(B, pts); return (BAR.k = K ? {id, at: B.at, B, K, kg: v.kg} : null); }
function barDraw(el, cv) {
  const id = VP.id, v = vids().find(x => x.id === id), d = devicePixelRatio || 1, box = el.closest('.vbox'), r = box.getBoundingClientRect(); cv.width = r.width * d; cv.height = r.height * d;
  const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, r.width, r.height);
  const D = BAR.k; if (!v || !D || D.id !== id || !el.videoWidth || !(ANA.showPath || ANA.showForce)) return;
  const q = barVidRect(el), X = x => q.ox + x / el.videoWidth * q.w, Y = y => q.oy + y / el.videoHeight * q.h, {K, B} = D, t = (BAR.mt ?? el.currentTime) / (B.slow || 1), st = B.st || {};
  let i = 0; while (i + 1 < K.t.length && K.t[i + 1] <= t) i++; const near = Math.abs(K.t[i] - t) < 3 / K.fs;
  const fr = i + 1 < K.t.length ? Math.max(0, Math.min(1, (t - K.t[i]) / (K.t[i + 1] - K.t[i]))) : 0, j1 = Math.min(K.t.length - 1, i + 1), lerp = A => A[i] + (A[j1] - A[i]) * fr;
  const px = j => X(K.px[j]), py = j => Y(K.py[j]), cxp = X(lerp(K.px)), cyp = Y(lerp(K.py)), rr = B.r * lerp(K.sz) / el.videoWidth * q.w, oq = lerp(K.oq);
  const s0 = st.s ?? 0, e0 = st.e ?? K.t.length - 1;
  if (ANA.showPath) { g.lineJoin = g.lineCap = 'round';
    g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 2; g.beginPath(); for (let j = s0; j <= e0; j++) j > s0 ? g.lineTo(px(j), py(j)) : g.moveTo(px(j), py(j)); g.stroke();
    // La partie faite : verte quand la barre monte, orange quand elle descend, rouge si le disque était caché ou flou.
    for (let j = s0 + 1; j <= Math.min(i, e0); j++) { g.strokeStyle = !K.ok[j] ? '#ff2d55' : K.vy[j] >= 0 ? '#30d158' : '#ff9f0a'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(px(j - 1), py(j - 1)); g.lineTo(px(j), py(j)); g.stroke(); }
    if (near) { g.strokeStyle = K.ok[i] ? 'rgba(255,255,255,.9)' : '#ff2d55'; g.lineWidth = 2; g.beginPath(); g.ellipse(cxp, cyp, rr * oq, rr, 0, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(cxp, cyp, 3.5, 0, 7); g.fill(); } }
  if (ANA.showForce && near) {
    const fxv = lerp(K.ax), fyv = lerp(K.ay) + 9.81, ratio = Math.hypot(fxv, fyv) / 9.81; if (ratio < .12) return;
    const len = Math.min(rr * 3.2, rr * 1.25 * ratio), ang = Math.atan2(-fyv, fxv), k = Math.max(0, Math.min(1, (ratio - 1) / 1.5)), col = `hsl(${Math.round(130 - 130 * k)},85%,52%)`;
    const x1 = cxp, y1 = cyp, x2 = x1 + Math.cos(ang) * len, y2 = y1 + Math.sin(ang) * len, hw = Math.max(6, rr * .28);
    g.lineCap = 'round'; g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 8; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.strokeStyle = col; g.lineWidth = 5; g.stroke();
    g.fillStyle = col; g.beginPath(); g.moveTo(x2 + Math.cos(ang) * hw, y2 + Math.sin(ang) * hw); g.lineTo(x2 + Math.cos(ang + 2.5) * hw, y2 + Math.sin(ang + 2.5) * hw); g.lineTo(x2 + Math.cos(ang - 2.5) * hw, y2 + Math.sin(ang - 2.5) * hw); g.closePath(); g.fill();
    const lb = D.kg ? `${Math.round(D.kg * ratio * 9.81)} N` : `${fx(ratio, 1)} × le poids de la barre`, lab = window.tnrEn?.(lb) || lb; g.font = '700 13px system-ui'; const tw = g.measureText(lab).width, lx = Math.min(r.width - tw - 8, Math.max(6, x2 + 10)), ly = Math.max(16, Math.min(r.height - 8, y2));
    g.fillStyle = 'rgba(0,0,0,.65)'; g.fillRect(lx - 5, ly - 13, tw + 10, 19); g.fillStyle = '#fff'; g.fillText(lab, lx, ly); }
  const mk = document.querySelector('[data-barmk]'); if (mk && e0 > s0) { const xx = 30 + Math.max(0, Math.min(1, (t - K.t[s0]) / (K.t[e0] - K.t[s0]))) * 280; mk.setAttribute('x1', xx.toFixed(1)); mk.setAttribute('x2', xx.toFixed(1)); }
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
// La courbe de vitesse verticale de la barre pendant l'essai choisi, avec le trait du moment affiché.
function barCurve(D) { const {K, B} = D, s = B.st?.s ?? 0, e = B.st?.e ?? K.t.length - 1, V = K.vy.slice(s, e + 1), t0 = K.t[s], T = K.t[e] - t0 || 1;
  const vmax = Math.max(.5, ...V), vmin = Math.min(-.5, ...V), Hh = 120, x = i => 30 + (K.t[s + i] - t0) / T * 280, y = v => 10 + (vmax - v) / (vmax - vmin) * (Hh - 30), iv = V.indexOf(Math.max(...V));
  return `<svg viewBox="0 0 320 ${Hh}" class="barsvg" role="img" aria-label="Vitesse verticale de la barre"><line x1="30" x2="310" y1="${y(0).toFixed(1)}" y2="${y(0).toFixed(1)}" class="barz"/>
    <polyline points="${V.map((v, i) => x(i).toFixed(1) + ',' + y(v).toFixed(1)).join(' ')}" class="barl"/><circle cx="${x(iv).toFixed(1)}" cy="${y(V[iv]).toFixed(1)}" r="3.5" class="bard"/>
    <text x="${Math.min(260, x(iv) + 6).toFixed(1)}" y="${(y(V[iv]) + 4).toFixed(1)}" class="bart">${fx(V[iv], 2)} m/s</text>
    <text x="26" y="${(y(vmax) + 4).toFixed(1)}" text-anchor="end" class="bart">${fx(vmax, 1)}</text><text x="26" y="${(y(0) + 4).toFixed(1)}" text-anchor="end" class="bart">0</text>
    <text x="30" y="${Hh - 4}" class="bart">0 s</text><text x="310" y="${Hh - 4}" text-anchor="end" class="bart">${fx(T, 2)} s</text>
    <line data-barmk x1="30" x2="30" y1="6" y2="${Hh - 20}" class="barm"/></svg>`; }
// Les chiffres de l'essai, chacun avec une phrase qui dit ce qu'il veut dire.
function barMetrics(v, s) { const cm = x => Math.round(x * 100) + ' cm', L = [];
  if (s.oly) { L.push(['Hauteur de la barre', cm(s.h), 'De combien elle monte, du départ à son point le plus haut.'], ['Vitesse maximale', fx(s.vmax, 2) + ' m/s', `Le moment où elle monte le plus vite, soit ${fx(s.vmax * 3.6, 1)} km/h.`]);
    if (s.drop && v.ex !== 'jerk') L.push(['Descente sous la barre', cm(s.drop), 'De combien elle redescend pendant que tu passes dessous.'], ['Courbe de la barre', cm(s.loop), 'De combien elle s\'écarte, d\'avant en arrière, en haut du tirage.'],
      ['Décalage à l\'arrivée', cm(Math.abs(s.shift)) + (s.facing && Math.abs(s.shift) >= .01 ? (s.shift < 0 ? ' vers toi' : ' devant') : ''), 'Distance avant-arrière entre le départ et l\'endroit où tu réceptionnes la barre.']);
    L.push(['Vitesse moyenne du tirage', fx(s.vmean, 2) + ' m/s', 'Du décollage jusqu\'au point le plus haut.']); }
  else { L.push(['Amplitude', cm(s.h), 'Du point le plus bas au point le plus haut de la barre.'], ['Écart avant-arrière', cm(s.range), 'Plus il est petit, plus la barre suit une ligne droite.']);
    if (s.reps.length) L.push(['Meilleure vitesse de montée', fx(s.vbest, 2) + ' m/s', 'Vitesse moyenne de la montée la plus rapide (la vitesse des capteurs de barre).'], ['Vitesse maximale', fx(s.vmax, 2) + ' m/s', 'Le moment où la barre monte le plus vite.']);
    L.push(['Montées', String(s.reps.length), 'Nombre de fois où la barre est remontée.']);
    if (s.loss != null) L.push(['Perte de vitesse', Math.round(s.loss * 100) + ' %', 'Entre ta montée la plus rapide et la dernière : au-delà de 20 %, la fatigue prend le dessus.']); }
  return L; }
function barSummary(v, s) { const cm = x => `<b>${Math.round(x * 100)} cm</b>`;
  if (s.oly) return `Ta barre monte de ${cm(s.h)} et atteint <b>${fx(s.vmax, 2)} m/s</b> au plus vite${s.drop && v.ex !== 'jerk' ? `, puis redescend de ${cm(s.drop)} pendant que tu passes dessous.` : '.'}`;
  return `Ta barre parcourt ${cm(s.h)} de haut en bas${s.reps.length ? ` et monte à <b>${fx(s.vmax, 2)} m/s</b> au plus vite` : ''}${s.loss != null ? `. Perte de vitesse dans la série : <b>${Math.round(s.loss * 100)} %</b>.` : '.'}`; }
function barRepsHtml(v, s) { if (!s.reps.length) return '';
  const nm = v.ex === 'jerk' && s.reps.length === 2 ? ['Impulsion', 'Relevé'] : ['snatch', 'clean'].includes(v.ex) && s.reps.length === 2 ? ['Tirage', 'Relevé'] : s.oly ? null : s.reps.map((_, i) => 'Rép. ' + (i + 1));
  return `<details class="anadet"><summary>Voir le détail de chaque montée</summary><table class="bartab"><tr><th>Montée</th><th>Hauteur</th><th>Vitesse moyenne</th><th>Vitesse max</th></tr>${s.reps.map((z, i) => `<tr><td>${nm ? nm[i] || i + 1 : i + 1}</td><td>${Math.round(z.h * 100)} cm</td><td>${fx(z.vm, 2)} m/s</td><td>${fx(z.vp, 2)} m/s</td></tr>`).join('')}</table></details>`; }

/* ---------- 9. la section « La barre » sous la vidéo ---------- */
const anaSection198 = anaSection;
anaSection = function (v) {
  const h = anaSection198(v); if (vKind(v) !== 'lift') return h; const B = barOf(v), s = B?.ver ? B.st : null, cam = vCam(v);
  const dc = B?.dcm || BAR.dcm || 45, old = B && !B.ver;
  const warn = s ? [s.unsure ? 'Quelques passages sont douteux (en rouge) : le disque y était caché, flou ou hors de l\'image.' : '', (s.fs || 30) < 50 ? 'Ta vidéo a peu d\'images par seconde : la vitesse réelle est sans doute un peu plus haute. Filme à 60 images/s si tu peux.' : ''].filter(Boolean) : [];
  const sec = `<div class="sec-label">La barre</div>
    ${cam !== 'side' ? '<p class="small" style="color:var(--warn);margin:0 4px 8px">Le trajet et la force ne se mesurent que de profil : choisis « Profil » si c\'est le cas.</p>' : ''}
    <div class="seg segsm" role="group" aria-label="Diamètre du disque">${[[45, 'Disque 45 cm'], [35, '35 cm'], [25, '25 cm']].map(([k, l]) => `<button type="button" data-bardc="${k}" aria-pressed="${dc === k}">${l}</button>`).join('')}</div>
    <button type="button" class="btn${B && !old ? ' ghost' : ''}" data-barmark style="width:100%;margin-top:10px">${old ? 'Refaire le suivi avec la nouvelle méthode' : B ? 'Refaire le repérage de la barre' : 'Repérer la barre sur la vidéo'}</button>
    <p class="small muted" data-tip="1" data-barprog style="margin:6px 4px 0">${BAR.busy ? 'Suivi du disque…' : B ? `Disque suivi sur ${B.n} images. Le cercle blanc doit rester sur le disque.` : 'Filme de profil, téléphone posé, disque entier visible du début à la fin. Mets la vidéo sur une image où le disque se voit bien, touche le bouton, pose le doigt au centre du disque et glisse jusqu\'à son bord : l\'appli trouve le vrai centre et le suit.'}</p>
    ${B ? `${s?.segs?.length > 1 ? `<div class="seg segsm" role="group" aria-label="Essai" style="margin-top:10px">${s.segs.map((g, i) => `<button type="button" data-barseg="${i}" aria-pressed="${s.sel === i}">Essai ${i + 1} · ${fx(g[2] * (B.slow || 1), 1)} s</button>`).join('')}</div>` : ''}
      ${s ? `<p class="barsum">${barSummary(v, s)}</p><div class="vres barm">${barMetrics(v, s).map(([l, x, hp]) => `<div><span>${l}</span><b>${x}</b><small>${hp}</small></div>`).join('')}</div>${barRepsHtml(v, s)}` : ''}
      ${warn.length ? `<p class="small" style="color:var(--warn);margin:8px 4px 0">${warn.join(' ')}</p>` : ''}
      <div class="btnrow two" style="margin-top:10px"><button type="button" class="btn ghost" data-vbar="path" aria-pressed="${!!ANA.showPath}">${ANA.showPath ? '✓ ' : ''}Trajet de la barre</button><button type="button" class="btn ghost" data-vbar="force" aria-pressed="${!!ANA.showForce}">${ANA.showForce ? '✓ ' : ''}Force</button></div>
      <label class="cap-f" style="margin-top:8px">Charge sur la barre (kg)<input class="mini-in" inputmode="decimal" data-vkg value="${esc(v.kg ?? '')}" placeholder="Ex. 80 : la force s'affiche en newtons"></label>
      <div class="card barcard"><span class="eyebrow">Vitesse verticale de la barre</span><div data-barcurve>${BAR.k?.id === v.id ? barCurve(BAR.k) : ''}</div></div>
      <details class="anadet"><summary>Le tracé ne suit pas bien le disque ?</summary><p class="small muted" style="margin:6px 4px">Mets la vidéo en pause là où ça décroche, touche le bouton, puis replace le cercle sur le disque : la suite est recalculée.</p><button type="button" class="btn ghost" data-barfix style="width:100%">Corriger le suivi à partir d'ici</button></details>
      <p class="small muted" data-tip="1" style="margin:6px 4px 0">Vert : la barre monte. Orange : elle descend. Rouge : passage douteux. Échelle : le disque de ${dc} cm. Le disque est suivi par ses anneaux de couleur et son bord (il peut tourner), recalé au dixième de pixel ; les mouvements du téléphone sont retirés. Méthode de l'outil gratuit d'Haltérophilie France. Ce sont des estimations : surtout utiles pour comparer tes essais entre eux.</p>` : ''}`;
  return h.replace('<div data-anares>', sec + '<div data-anares>');
};
// Recalcule les chiffres (essai choisi, diamètre du disque) sans refaire le suivi.
async function barRestat(id, patch) { const v = vids().find(x => x.id === id); if (!v?.bar) return;
  vidUp(id, x => ({...x, bar: {...x.bar, ...patch}}), true); BAR.k = null; const D = await barData(id);
  if (D) { const nv = vids().find(x => x.id === id), st = barStats(D.K, nv.ex, barFacing(ANA.cache[id]), nv.bar.sel || 0); vidUp(id, x => { const B = {...x.bar, st}; return {...x, bar: B, an: x.an ? {...x.an, rows: barRows(x, B)} : x.an}; }, true); BAR.k.B = vids().find(x => x.id === id).bar; }
  const y = $('#pane-scroll')?.scrollTop; paneRender(); if (y != null) $('#pane-scroll').scrollTop = y; }
document.addEventListener('click', e => { if (!VP.id) return; let b;
  if ((b = e.target.closest?.('[data-barmark]'))) { if (BAR.busy) return; barMarkMode(true); document.querySelector('.vbox')?.scrollIntoView({behavior: 'smooth', block: 'center'}); return; }
  if ((b = e.target.closest?.('[data-barfix]'))) { if (BAR.busy) return; barMarkMode(true, true); document.querySelector('.vbox')?.scrollIntoView({behavior: 'smooth', block: 'center'}); return; }
  if ((b = e.target.closest?.('[data-barseg]'))) { barRestat(VP.id, {sel: +b.dataset.barseg}); return; }
  if ((b = e.target.closest?.('[data-bardc]'))) { BAR.dcm = +b.dataset.bardc; const v = vids().find(x => x.id === VP.id);
    if (v?.bar) barRestat(VP.id, {dcm: BAR.dcm}); else document.querySelectorAll('[data-bardc]').forEach(x => x.setAttribute('aria-pressed', x === b)); return; }
});
document.addEventListener('input', e => { if (VP.id && e.target.matches?.('[data-vkg]') && BAR.k) { const k = parseFloat(String(e.target.value).replace(',', '.')); BAR.k.kg = k > 0 ? k : null; ANA.redraw?.(); } });
