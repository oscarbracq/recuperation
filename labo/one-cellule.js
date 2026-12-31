/* ================= La caméra qui mesure (bêta, décembre 2026) =================
   1) CELLULE PHOTO. Le téléphone, posé de côté, voit passer le buste devant un ou deux traits et donne le temps.
      · À chaque image, en petit (440 points de large au plus) : ce qui diffère du décor appris = le coureur. On ne garde que
        le haut du corps (45 % de la taille), et les colonnes où il y a de la matière sur 21 % de la taille : le buste, pas
        le bras ni le genou (la règle officielle : c'est le torse qui passe la ligne). Réglé sur une vraie vidéo de sprint
        à 30 images/s : l'instant du passage tombe à 2 millièmes près de la course lissée, partout dans l'image.
      · Le bord avant du buste est suivi sur une dizaine d'images autour du trait ; une droite passe par ces points :
        l'instant du passage est donc plus fin que l'écart entre deux images. Les deux traits sont lus de la même
        façon : le petit retard éventuel s'annule.
      · Le décor se met à jour tout seul (nuages, exposition) ; quelqu'un qui reste sans bouger finit par en faire partie.
      · Chaque personne est suivie à part (S.T) : un entraîneur qui marche au fond ne fausse rien, il va trop lentement.
      Une appli du même principe a été comparée à de vraies cellules : 0,005 à 0,012 s d'écart en moyenne, avec 5 coureurs
      seulement (étude citée dans la note). Le plus gros risque est ailleurs : des plots mal placés faussent la distance.
   2) POSITION DANS LES BLOCS. MediaPipe Pose suit le corps ; l'appli lit 4 repères (genou avant, genou arrière,
      hanches, épaules par rapport aux mains) et dit UNE seule chose à corriger. Repères : revue de Bezodis (2019).
   Démonstrations : un coureur dessiné et un corps dessiné passent par le même calcul que la caméra. */

/* ---------- la caméra, sans rien d'autre ---------- */
async function oCamOpen(fast) {
  const G = v => navigator.mediaDevices.getUserMedia({audio: false, video: v}), env = {facingMode: {ideal: 'environment'}};
  try {
    if (!rcCfg().camAuto) { const s0 = await G(env); s0.getTracks().forEach(t => t.stop()); const id = await rcCamProbe(); rcSetCfg({camId: id, camBest: id, camAuto: 1, zoom: null}); }
    const id = rcCfg().camId, v = id ? {deviceId: {exact: id}} : env; let s; try { s = await G({...v, zoom: true}); } catch (e) { try { s = await G(v); } catch (e2) { s = await G(env); } }
    const track = s.getVideoTracks()[0], caps = await rcCamModes(track, fast), el = document.createElement('video'); el.playsInline = true; el.muted = true; el.autoplay = true; el.srcObject = s; await el.play().catch(() => {});
    if (caps.zoom) try { await track.applyConstraints({advanced: [{zoom: Math.max(caps.zoom.min, Math.min(1, caps.zoom.max))}]}); } catch (e) {}
    return {s, track, caps, el, zoom: Math.max(caps.zoom?.min || 1, 1)};
  } catch (e) { toast('Caméra refusée ou indisponible', 4000); return null; }
}
const oCamStop = c => { try { c?.s?.getTracks().forEach(t => t.stop()); } catch (e) {} };

/* ---------- la vue plein écran : l'image, et les commandes dessous (ou à droite, téléphone couché) ---------- */
const OL = {on: null};
function olOpen(el, cls, close) {
  olClose(); const d = document.createElement('div'); d.className = 'olay ' + cls; d.innerHTML = '<div class="olst"><div class="olbox"></div></div><div class="olhud"></div><button type="button" class="olx" data-olx aria-label="Fermer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>';
  for (const ev of ['touchstart', 'touchmove', 'touchend', 'wheel']) d.addEventListener(ev, e => e.stopPropagation(), {passive: true});
  document.body.appendChild(d); const box = d.querySelector('.olbox'); box.prepend(el); OL.on = {d, box, hud: d.querySelector('.olhud'), el, close, tok: Date.now()}; bkSoon();
  el.addEventListener('resize', olFit); el.addEventListener('loadedmetadata', olFit); addEventListener('resize', olFit); olFit();
  // Les commandes changent de hauteur (le chiffre arrive, les passages s'ajoutent) : l'image se recale toute seule.
  if (window.ResizeObserver) { OL.on.ro = new ResizeObserver(() => olFit()); OL.on.ro.observe(d.querySelector('.olst')); } return OL.on;
}
function olFit() { const o = OL.on; if (!o) return; const e = o.d.querySelector('.olst'), c = getComputedStyle(e), r = {width: e.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight), height: e.clientHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom)}, a = (o.el.videoWidth || o.el.width || 16) / (o.el.videoHeight || o.el.height || 9), w = Math.min(r.width, r.height * a); o.box.style.width = w + 'px'; o.box.style.height = w / a + 'px'; }
function olClose() { const o = OL.on; if (!o) return; OL.on = null; bkSoon(); removeEventListener('resize', olFit); o.ro?.disconnect(); o.d.remove(); try { screen.orientation?.unlock?.(); } catch (e) {} oWake(false); o.close?.(); }
const olHud = h => { if (OL.on) OL.on.hud.innerHTML = h; };
// Le bouton retour du téléphone ferme d'abord la caméra, pas l'outil : bkL, dans sprint-lab.html.

/* ================= 1) LA CELLULE PHOTO ================= */
const CEL = {mode: 'lance', d: 10, dd: 30, run: 30, L: [.2, .8], F: [.5], R: [], ph: 'idle', rot: 0, S: null, cam: null, gun: null};
const celLines = () => CEL.mode === 'lance' ? CEL.L : CEL.F;
const celNew = () => ({T: [], dt: 16.7, pt: 0, n: 0}), celC = p => (p.L + p.R) / 2;
// La vitesse d'une personne dans l'image (points par milliseconde), sur ses dernières images où elle était seule.
const celV = tr => { const P = tr.slice(-24).filter(p => !p.x).slice(-7); if (P.length < 3) return 0; const mt = oMean(P.map(p => p.t)), mc = oMean(P.map(celC)); let a = 0, b = 0; for (const p of P) { a += (p.t - mt) * (celC(p) - mc); b += (p.t - mt) ** 2; } return b ? a / b : 0; };
/* Une image : le décor, les personnes qui bougent, les deux bords de leur buste. Range chacune dans son suivi (S.T) et rend celles de cette image. */
function celSee(S, el, t, rot) {
  const vw = el.videoWidth || el.width, vh = el.videoHeight || el.height; if (!vw) return [];
  const W0 = rot ? vh : vw, H0 = rot ? vw : vh;
  if (!S.g || S.rot !== rot || S.vw !== vw || S.vh !== vh) {
    const w = Math.round(Math.min(440, Math.sqrt(120000 * W0 / H0))), h = Math.round(w * H0 / W0), c = document.createElement('canvas'), n = w * h; c.width = w; c.height = h;
    Object.assign(S, {g: c.getContext('2d', {willReadFrequently: true}), w, h, rot, vw, vh, B: null, n: 0, sig: 8, T: [], M: new Uint8Array(n), A: new Uint8Array(n), V: new Float32Array(n), Q: new Uint8Array(n * 3), C: new Float32Array(w), U: new Float32Array(w + 2), Y: new Float32Array(h)});
  }
  const {g, w, h, M, A, V, Q, C, U, Y} = S, n = w * h;
  // Téléphone couché alors que l'écran reste droit : on échange les deux sens, la course reste à l'horizontale.
  if (rot) g.setTransform(0, h / vw, w / vh, 0, 0, 0); else g.setTransform(w / vw, 0, 0, h / vh, 0, 0);
  g.drawImage(el, 0, 0, vw, vh); const D = g.getImageData(0, 0, w, h).data; S.n++;
  if (!S.B) { S.B = new Float32Array(n * 3); for (let i = 0, j = 0; i < n * 4; i += 4, j += 3) for (let k = 0; k < 3; k++) S.B[j + k] = Q[j + k] = D[i + k]; A.fill(0); V.fill(0); return []; }
  const B = S.B; let a = 0, b = 0, c = 0, k = 0, seen = 0;
  // La lumière change d'un coup pour toute l'image (exposition automatique) : on l'enlève.
  for (let i = 0; i < n; i += 5) { const j = i * 3, q = i * 4, x = D[q] - B[j], y = D[q + 1] - B[j + 1], z = D[q + 2] - B[j + 2]; seen++; if (Math.abs(x) + Math.abs(y) + Math.abs(z) < 75) { a += x; b += y; c += z; k++; } }
  if (k < seen * .35) { S.B = null; S.moved = t; return []; }   // tout a changé : le téléphone a bougé, on réapprend le décor
  a /= k; b /= k; c /= k; const warm = S.n < 14, up = warm ? .35 : .03, th = Math.max(38, S.sig * 4), hold = Math.min(250, Math.round(900 / S.dt)); let e = 0, ek = 0; C.fill(0);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const j = i * 3, q = i * 4, r = D[q], v = D[q + 1], u = D[q + 2], d = Math.abs(r - B[j] - a) + Math.abs(v - B[j + 1] - b) + Math.abs(u - B[j + 2] - c);
    // Un point qui remue tout seul (feuilles, vent sur le trépied) devient moins sensible : V garde son agitation habituelle.
    if (d > th && d > V[i] * 3 + 14 && !warm) { M[i] = 1; V[i] += .02 * (Math.min(d, 150) - V[i]); C[x]++; if (Math.abs(r - Q[j]) + Math.abs(v - Q[j + 1]) + Math.abs(u - Q[j + 2]) < 26) { if (++A[i] > hold) { B[j] = r; B[j + 1] = v; B[j + 2] = u; A[i] = 0; } } else A[i] = 0; }
    else { M[i] = 0; A[i] = 0; V[i] += (warm ? .3 : .08) * (d - V[i]); e += d; ek++; B[j] += up * (r - B[j]); B[j + 1] += up * (v - B[j + 1]); B[j + 2] += up * (u - B[j + 2]); }
    Q[j] = r; Q[j + 1] = v; Q[j + 2] = u;
  }
  if (ek) S.sig += (e / ek - S.sig) * .1; if (warm) return [];
  // Les paquets de colonnes où ça bouge : une personne chacun (ou deux qui se croisent).
  const c1 = Math.max(3, h * .04), G = []; let s = -1, last = 0, gap = 0, sum = 0;
  for (let x = 0; x <= w; x++) { if (x < w && C[x] >= c1) { if (s < 0) { s = x; sum = 0; } sum += C[x]; last = x; gap = 0; } else if (s >= 0 && (++gap > 3 || x >= w)) { G.push({x0: s, x1: last, sum, n: 0}); s = -1; gap = 0; } }
  // Une personne dans une fenêtre : sa taille, de la tête aux pieds, puis les deux bords de son buste.
  const who = (x0, x1, ya, yz, old) => {
    let a = 0; Y.fill(0); for (let y = ya; y <= yz; y++) for (let x = x0; x <= x1; x++) if (M[y * w + x]) { Y[y]++; a++; }
    let y0 = ya, y1 = yz; while (y0 < yz - 1 && !(Y[y0] >= 2 && Y[y0 + 1] >= 2 && Y[y0 + 2] >= 2)) y0++; while (y1 > ya + 1 && !(Y[y1] >= 2 && Y[y1 - 1] >= 2)) y1--;
    // La taille est lissée sur les dernières images : une jambe pliée ou une ombre ne la changent pas d'un coup.
    const H0 = y1 - y0 + 1; if (H0 < Math.max(16, h * .08) || a < .06 * H0 * H0) return null; const H = oMed(old.slice(-6).map(p => p.H0).concat(H0)), yb = Math.min(h - 1, Math.round(y0 + H * .45)), T = H * .21; U.fill(0);
    for (let y = y0; y <= yb; y++) for (let x = x0; x <= x1; x++) U[x] += M[y * w + x];
    const u = x => x < 0 || x >= w ? 0 : ((U[x - 1] || 0) + 2 * U[x] + (U[x + 1] || 0)) / 4; let L = -1, Z = -1;
    for (let x = Math.max(0, x0 - 1); x <= x1 + 1; x++) if (u(x) >= T) { L = x - (x > 0 ? (u(x) - T) / (u(x) - u(x - 1) || 1) : 0); break; }
    for (let x = Math.min(w - 1, x1 + 1); x >= x0 - 1; x--) if (u(x) >= T) { Z = x + (x < w - 1 ? (u(x) - T) / (u(x) - u(x + 1) || 1) : 0); break; }
    return L < 0 || Z - L < H * .04 ? null : {t, L, R: Z, H, H0, x0, x1, y0, y1, w, h};
  };
  // Chaque suivi cherche son paquet là où la personne devrait être. Deux suivis dans le même paquet : ils se croisent (x: 1).
  const J = S.T.map(K => { const l = K.tr.at(-1), H = oMed(K.tr.slice(-9).map(p => p.H0)), pc = celC(l) + K.v * (t - l.t), q = G.map(q => [Math.max(q.x0 - pc, pc - q.x1, 0), q]).sort((a, b) => a[0] - b[0])[0]; if (!q || q[0] > H * .45) return null; q[1].n++; return {K, H, pc, q: q[1]}; }).filter(Boolean), out = [];
  for (const {K, H, pc, q} of J) {
    const old = K.tr, near = old.slice(-9), seenL = old.length > 5, cut = seenL && q.x1 - q.x0 > H * 1.5, x0 = cut ? Math.max(q.x0, Math.round(pc - H * .75)) : q.x0, x1 = cut ? Math.min(q.x1, Math.round(pc + H * .75)) : q.x1; if (x1 <= x0) continue;
    let b = who(x0, x1, 0, h - 1, old), mix = q.n > 1 || cut;
    // Plus haut que lui d'un coup : quelqu'un d'autre est au-dessus ou devant. On ne regarde que ses lignes à lui.
    if (seenL && (!b || b.H0 > H * 1.3)) { mix = true; b = who(x0, x1, Math.max(0, Math.round(oMed(near.map(p => p.y0)) - H * .06)), Math.min(h - 1, Math.round(oMed(near.map(p => p.y1)) + H * .06)), old); }
    if (!b) continue; if (mix) b.x = 1; old.push(b); if (old.length > 400) old.splice(0, 100); if (!mix) K.v = celV(old); out.push(b);
  }
  for (const q of G) if (!q.n && S.T.length < 6) { const b = who(q.x0, q.x1, 0, h - 1, []); if (b) { S.T.push({tr: [b], v: 0, done: false}); out.push(b); } }
  return out;
}
// L'instant où le bord avant passe le trait X : une droite sur les images d'avant et d'après, sans les points aberrants.
function celCross(tr, X, dir) {
  const f = p => dir > 0 ? p.R : p.L, F = tr.filter(p => dir > 0 ? p.R < p.w - 2 : p.L > 1), i = F.findIndex((p, k) => k > 0 && (f(F[k - 1]) - X) * dir < 0 && (f(p) - X) * dir >= 0); if (i < 0) return null;
  const H = oMed(F.map(p => p.H)), t0 = F[i].t; let P = F.filter(p => Math.abs(f(p) - X) < H * .95 && Math.abs(p.t - t0) < 450), a, b, sd; const own = P.filter(p => !p.x); if (own.length > 3) P = own; if (P.length < 3) P = F.slice(Math.max(0, i - 2), i + 2); if (P.length < 3) return null;
  const fit = () => { const mx = oMean(P.map(p => p.t - t0)), my = oMean(P.map(f)); let xy = 0, xx = 0, r = 0; for (const p of P) { xy += (p.t - t0 - mx) * (f(p) - my); xx += (p.t - t0 - mx) ** 2; } b = xy / xx; a = my - b * mx; for (const p of P) r += (f(p) - a - b * (p.t - t0)) ** 2; sd = Math.sqrt(r / Math.max(1, P.length - 2)); };
  fit(); for (let k = 0; k < 2; k++) { const N = P.filter(p => Math.abs(f(p) - a - b * (p.t - t0)) <= Math.max(1, 2.2 * sd)); if (N.length === P.length || N.length < 4) break; P = N; fit(); }
  if (!(b * dir > 0)) return null; return {t: t0 + (X - a) / b, v: Math.abs(b), n: P.length, prec: Math.hypot(Math.max(sd, .4) / Math.abs(b) / Math.sqrt(P.length), 2)};
}
function celFeed(el, t) {
  const S = CEL.S; if (!S) return; if (S.pt && t > S.pt && t - S.pt < 200) S.dt += (t - S.pt - S.dt) * .08; S.pt = t; const B = celSee(S, el, t, CEL.rot);
  for (const K of S.T) { K.end = t - K.tr.at(-1).t > 400; if (CEL.ph === 'arm') celCheck(K); }
  S.T = S.T.filter(K => !K.end); celShow(B.sort((a, b) => b.H0 - a.H0)[0]);
}
// La vitesse d'une personne en m/s, d'après sa taille dans l'image (environ 1,75 m) : sert à écarter ceux qui marchent.
const celMs = K => { const T = K.tr, a = T[0], b = T.at(-1); return b.t > a.t ? Math.abs(celC(b) - celC(a)) / (b.t - a.t) * 1000 * 1.75 / oMed(T.map(p => p.H0)) : 0; };
function celCheck(K) {
  const S = CEL.S, T = K.tr, end = K.end; if (K.done || T.length < 5) return; const dir = Math.sign(celC(T.at(-1)) - celC(T[0])); if (!dir) return;
  const X = celLines().map(v => v * S.w), far = dir > 0 ? Math.max(...X) : Math.min(...X), f = dir > 0 ? T.at(-1).R : T.at(-1).L; if (!end && (f - far) * dir < T.at(-1).H * .6) return;
  const Z = X.map(x => celCross(T, x, dir)), fast = celMs(K) > 3, bad = () => { if (fast && Math.abs(celC(T.at(-1)) - celC(T[0])) > S.w * .3) celMiss(); }; if (!Z.every(Boolean)) { if (end) { K.done = true; if (CEL.mode === 'lance') bad(); } return; } K.done = true;
  const fps = Math.round(1000 / S.dt), H = oMed(T.map(p => p.H0));
  if (CEL.mode === 'lance') {
    const s = Math.abs(Z[1].t - Z[0].t) / 1000, v = CEL.d / s, prec = +(Math.hypot(Z[0].prec, Z[1].prec) / 1000).toFixed(4), px = Math.abs(X[1] - X[0]); if (v < 3 || !fast) return;
    if (S.hit && Math.abs(S.hit - Z[1].t) < 60) return; S.hit = Z[1].t;   // la même personne, suivie deux fois
    // Deux contrôles : la vitesse vue à chaque trait doit coller à la vitesse entre les deux (sinon deux personnes se sont
    // mélangées), et la distance entre les traits doit coller à la taille du coureur (sinon la distance choisie est fausse).
    // Plus de 12,5 m/s, personne ne l'a jamais couru (Bolt, 12,4 m/s sur 20 m à Berlin) : les plots sont à vérifier.
    const q = px / (s * 1000) / ((Z[0].v + Z[1].v) / 2); if (v > 14 || q < .8 || q > 1.25) { celMiss(); return; }
    const m = px / H * (S_height() * .96 / 100), far = m / CEL.d; celHit({t: s, v, prec, fps, seen: far < .62 || far > 1.75 ? Math.round(m) : v > 12.5 ? -1 : 0});
  // Trop tôt après le coup pour être toi : quelqu'un d'autre passe la ligne. Bolt à Berlin : 1,89 s aux 10 m, 2,88 aux 20, 3,78 aux 30.
  } else if (CEL.gun && fast && Z[0].t > CEL.gun + (CEL.dd >= 30 ? 3400 : CEL.dd >= 20 ? 2500 : 1600)) { const s = (Z[0].t - CEL.gun) / 1000 - Math.hypot(CEL.dd, 5) / 343; CEL.gun = null; celHit({t: s, prec: +(Z[0].prec / 1000).toFixed(4), fps}); }
}
const S_height = () => { const h = +S.profile?.height; return h > 120 && h < 220 ? h : 178; };
const celTxt = t => { const c = Math.round(t * 100); return `${Math.floor(c / 100)}"${String(c % 100).padStart(2, '0')}`; };
/* ---------- la cellule et la séance en cours (v241) ----------
   Chaque temps tombe tout seul sur la prochaine course pas encore faite, du même départ et de la même distance. Pour un lancé plus
   long que la zone mesurée (30 m, avec des plots à 10 m), c'est la vitesse qui est notée : le temps des 30 m n'a pas été mesuré. */
const celLive = () => S.live && S.live.kind === 'track' && !OT.demo ? S.live : null, celFly = it => (it.p?.start || it.tg?.start) === 'fly';
function celNext(any) {
  const L = celLive(); if (!L) return null; const l = CEL.mode === 'lance';
  for (const [i, it] of L.items.entries()) {
    if (!it.reps || it.fin || it.tg?.tw || it.p?.res || it.tg?.res || ['hill', 'sled', 'bandres'].includes(it.ex)) continue; const f = celFly(it);
    const j = it.reps.findIndex(r => !r.done && !r.t && !r.v && (any ? f ? +r.dist >= 5 : [10, 20, 30].includes(+r.dist) : f === l && (l ? +r.dist >= CEL.d : +r.dist === CEL.dd))); if (j >= 0) return {i, j, it, f};
  }
  return null;
}
function celPreset() { const n = celNext(true); if (!n) return; const d = +n.it.reps[n.j].dist; if (n.f) { CEL.mode = 'lance'; const r = +(n.it.p?.run ?? n.it.tg?.run) || 20; CEL.run = [10, 20, 30, 40].reduce((a, b) => Math.abs(b - r) < Math.abs(a - r) ? b : a); if (CEL.d > d) CEL.d = d >= 10 ? 10 : 5; } else { CEL.mode = 'dep'; CEL.dd = d; } }
function celPut(r) {
  const n = celNext(); if (!n) return; const x = n.it.reps[n.j]; r.in = {i: n.i, j: n.j};
  if (CEL.mode === 'lance') { x.v = +r.v.toFixed(2); if (+x.dist === CEL.d) x.t = x.cel = fx(r.t, 2); } else x.t = x.cel = fx(r.t, 2);
  x.done = true; x.at = Date.now(); S.live.t0 ||= Date.now(); S.live.t1 = Date.now(); saveLive();
}
function celOut() { const r = CEL.R.at(-1), x = r?.in && S.live?.items[r.in.i]?.reps?.[r.in.j]; if (!x) return; x.t = ''; x.done = false; delete x.cel; delete x.v; delete x.at; delete r.in; CEL.R.pop(); saveLive(); celHud(); }
const celIn = r => { const it = r?.in && S.live?.items[r.in.i]; return it ? `<p class="olin">Noté dans ta séance : ${esc(exOf(it.ex).n)}, course ${r.in.j + 1}<button type="button" data-celout>Retirer</button></p>` : ''; };
function celHit(r) {
  celPut(r); CEL.R.push(r); oBeep(1180, .16); oVib(40); const l = CEL.mode === 'lance'; if (CEL.run0) { CEL.run0.on = false; CEL.run0 = null; } celHud();
  oSay(l ? `${fx(r.v, 1)} mètres par seconde` : `${Math.floor(r.t)} secondes ${String(Math.round(r.t * 100) % 100).padStart(2, '0')}`);
}
function celMiss() { const w = OL.on?.hud.querySelector('.olwarn'); if (w) w.textContent = 'Passage mal vu : une seule personne à la fois.'; oSay('Mal vu. Repasse.'); }
const celBest = () => CEL.R.length ? CEL.R.reduce((a, r) => CEL.mode === 'lance' ? (r.v > a.v ? r : a) : (r.t < a.t ? r : a)) : null;
// Ce que l'appli voit : un cadre autour du coureur, posé sur l'image.
function celShow(b) {
  const o = OL.on, s = o?.box.querySelector('.olsee'); if (!s) return; s.classList.toggle('on', !!b); if (b) { const p = [b.x0 / b.w, (b.x1 + 1) / b.w, b.y0 / b.h, (b.y1 + 1) / b.h].map(v => (v * 100).toFixed(1)), [x, X, y, Y] = CEL.rot ? [p[2], p[3], p[0], p[1]] : p; s.style.cssText = `left:${x}%;top:${y}%;width:${X - x}%;height:${Y - y}%`; }
  const S = CEL.S, m = S.moved && S.pt - S.moved < 1500; if (m !== CEL.mv) { CEL.mv = m; const w = o.hud.querySelector('.olwarn'); if (w) w.textContent = m ? 'Le téléphone bouge : pose-le bien.' : ''; }
}
function celPaintLines() {
  const o = OL.on; if (!o) return; o.box.querySelectorAll('.celln').forEach(x => x.remove()); o.box.classList.toggle('rot', !!CEL.rot);
  celLines().forEach((v, i) => { const l = document.createElement('i'); l.className = 'celln'; l.dataset.i = i; l.style[CEL.rot ? 'top' : 'left'] = v * 100 + '%'; l.innerHTML = `<b>${CEL.mode === 'lance' ? i + 1 : 'Arrivée'}</b>`; o.box.appendChild(l); });
}
function celHud() {
  const l = CEL.mode === 'lance', b = celBest(), r = CEL.R.at(-1), fps = CEL.S ? Math.round(1000 / CEL.S.dt) : 0, z = CEL.cam?.caps?.zoom;
  if (CEL.ph === 'set') { olHud(`${oDemoTag()}<b class="olt">Cale ${l ? 'les traits' : 'le trait'}</b><p>${l ? `Un trait sur chaque plot, à ${CEL.d} m. Ensuite, enlève les plots.` : 'Glisse le trait sur la ligne d\'arrivée.'}</p>${z && z.max > z.min ? `<label class="olz">Zoom<input type="range" data-celz min="${z.min}" max="${Math.min(z.max, 4)}" step="${z.step || .1}" value="${CEL.cam.zoom}"></label>` : ''}<p class="olwarn"></p><button type="button" class="btn" data-celok>C'est calé</button>`); return; }
  const run = !l && !!CEL.run0, big = run ? `<b class="olt" id="celm">Va te placer</b><p>${CEL.dd} m départ arrêté</p>` : r ? (l ? `<b class="olbig">${fx(r.v, 2)}<small> m/s</small></b><p>${celTxt(r.t)} sur ${CEL.d} m · ${fx(r.v * 3.6, 1)} km/h</p>` : `<b class="olbig">${celTxt(r.t)}</b><p>${CEL.dd} m départ arrêté, réaction comprise</p>`) : `<b class="olt" id="celm">${l ? 'Passe quand tu veux' : 'Prêt pour le départ'}</b><p>${l ? 'Tu peux passer plusieurs fois.' : 'Tu auras le temps d\'aller te placer.'}</p>`;
  olHud(`${oDemoTag()}${big}${r && !run ? `<p class="olsub">± ${fx(Math.max(.01, r.prec * 2), 2)} s · ${r.fps} images/s</p>${celIn(r)}` : ''}${r?.seen ? `<p class="olwarn">${r.seen > 0 ? `Vérifie tes plots : ils semblent à ${r.seen} m, pas ${CEL.d}.` : 'Vitesse impossible : vérifie la distance entre tes plots.'}</p>` : ''}${CEL.R.length > 1 ? `<div class="olchips">${CEL.R.map(x => `<span class="${x === b ? 'on' : ''}">${l ? fx(x.v, 2) : celTxt(x.t)}</span>`).join('')}</div>` : ''}<p class="olwarn">${fps && fps < 45 && !OT.demo ? `Caméra à ${fps} images/s : cherche plus de lumière.` : ''}</p>
    ${l ? '' : `<button type="button" class="btn" data-celdep ${CEL.run0 ? 'disabled' : ''}>${CEL.run0 ? 'Départ lancé…' : 'Lancer le départ'}</button>`}${b && !run ? `<button type="button" class="btn ${l ? '' : 'ghost'}" data-celsave ${OT.demo ? 'disabled' : ''}>Enregistrer ${l ? fx(b.v, 2) + ' m/s' : celTxt(b.t)}</button>` : ''}<button type="button" class="btn ghost" data-celset>Recaler</button>`);
}
async function celGo(demo) {
  OT.demo = demo; rcAudio(); Object.assign(CEL, {ph: 'set', R: [], rot: 0, S: celNew(), gun: null, cant: false, mv: false}); let el;
  if (demo) { const m = CEL.mode === 'lance' ? CEL.d * 1.4 : 10; CEL.sim = celSim({m}); el = CEL.sim.el; CEL.L = [.5 - CEL.d / m / 2, .5 + CEL.d / m / 2]; CEL.F = [.5]; }
  else {
    try { await screen.orientation?.lock?.('landscape'); } catch (e) {}
    const c = CEL.cam = await oCamOpen(true); if (!c) { CEL.ph = 'idle'; CEL.cant = true; try { screen.orientation?.unlock?.(); } catch (e) {} paneRender(); return; } el = c.el; CEL.L = [.2, .8]; CEL.F = [.5];
  }
  olOpen(el, 'cel', celStop); const s = document.createElement('div'); s.className = 'olsee'; OL.on.box.appendChild(s); celPaintLines(); celHud(); oWake(true); const me = CEL.S;
  if (demo) { let t = 0, w0 = performance.now(); const F = 1000 / 60, runs = [{t0: 3.2, v: 9.62, dir: 1}, {t0: 7.6, v: 9.88, dir: 1}]; CEL.simT = w0; CEL.sim.draw(0, []);
    CEL.tm = setInterval(() => { if (CEL.S !== me) return; let k = 0; const now = performance.now() - w0; if (now - t > 300) w0 += now - t - 50; while (t <= performance.now() - w0 && k++ < 3) { const T = CEL.ph === 'arm' ? (CEL.mode === 'lance' ? runs : CEL.gun0 ? [{t0: (CEL.gun0 - w0) / 1000 + ({10: 2.04, 20: 3.21, 30: 4.27, 60: 7.52}[CEL.dd] || 4), v: 8.6, dir: 1}] : []).map(r => CEL.mode === 'lance' ? {...r, t0: r.t0 + CEL.arm0} : r) : []; CEL.sim.draw(t / 1000, T); celFeed(el, w0 + t); t += F; } }, 12);
    CEL.clock = () => (performance.now() - w0) / 1000;
    setTimeout(() => { if (CEL.S === me && CEL.ph === 'set') celArm(); }, 2600); return; }
  // Téléphone couché mais écran resté droit : la pesanteur le dit, et les traits tournent.
  const portrait = () => !/landscape/.test(screen.orientation?.type || '') && innerHeight >= innerWidth;
  moStart((t, x, y) => { if (CEL.ph !== 'set') return; const r = portrait() && Math.abs(x) > Math.abs(y) * 1.4 ? 1 : portrait() && Math.abs(y) > Math.abs(x) * 1.4 ? 0 : CEL.rot; if (r !== CEL.rot) { CEL.rot = r; celPaintLines(); } });
  const loop = (now, md) => { if (CEL.S !== me) return; el.requestVideoFrameCallback(loop); celFeed(el, md.captureTime || md.expectedDisplayTime || now); };
  if (el.requestVideoFrameCallback) el.requestVideoFrameCallback(loop); else { const f = n => { if (CEL.S !== me) return; celFeed(el, n); requestAnimationFrame(f); }; requestAnimationFrame(f); }
}
function celArm() { CEL.ph = 'arm'; CEL.arm0 = OT.demo ? CEL.clock() - 1.6 : 0; if (CEL.S) CEL.S.T = []; moStop(); OL.on?.box.classList.add('arm'); celHud(); if (OT.demo && CEL.mode !== 'lance') celDepart(); else oSay(CEL.mode === 'lance' ? 'Prêt. Passe quand tu veux.' : 'Prêt.'); }
async function celDepart() {
  if (CEL.run0) return; const k = CEL.run0 = {on: true}, demo = OT.demo, say = t => { const m = document.getElementById('celm') || OL.on?.hud.querySelector('.olbig,.olt'); if (m && k.on) m.textContent = t; }; CEL.gun = CEL.gun0 = null; celHud(); say('Va te placer');
  if (!demo) { oSay('Va te placer.'); const n = Math.max(15, Math.round(8 + CEL.dd * .9)); for (let s = n; s > 0 && k.on; s--) { say('Va te placer · ' + s); await rcWait(1); } }
  if (!k.on || !OL.on) return; await oStarter(k, say, demo); if (!k.on) return; const wait = () => new Promise(r => { const f = () => k.fired || !k.on ? r() : setTimeout(f, 20); f(); }); await wait(); if (!k.on) return; CEL.gun = CEL.gun0 = k.bp; say('Pan !');
  setTimeout(() => { if (CEL.run0 === k) { k.on = false; CEL.run0 = null; CEL.gun = null; celHud(); oSay('Pas vu. Recommence.'); } }, 16000);
}
function celStop() { oCamStop(CEL.cam); clearInterval(CEL.tm); moStop(); oHush(); if (CEL.run0) { CEL.run0.on = false; try { CEL.run0.src?.stop(); } catch (e) {} CEL.run0 = null; } const live = CEL.R.some(r => r.in); Object.assign(CEL, {cam: null, S: null, ph: 'idle', sim: null}); OT.demo = false; if (live && P.stack.at(-1)?.live) paneRender(); if (P.stack.at(-1)?.title === 'Cellule photo') paneRender(); }
// Le starter ; pour la démonstration, avec des attentes courtes (les réglages de départ ne changent pas).
function oStarter(k, say, demo) {
  if (!demo) return rcStarter(k, say); const c0 = localStorage.getItem('tnr-react'); rcSetCfg({mkMin: .6, mkMax: .9, stMin: 1.2, stMax: 1.6, start: 'starter', flash: false});
  const p = rcStarter(k, say); try { c0 == null ? localStorage.removeItem('tnr-react') : localStorage.setItem('tnr-react', c0); } catch (e) {} return p;
}
const celFig = () => { const l = CEL.mode === 'lance', d = l ? CEL.d : CEL.dd; return `<svg viewBox="0 0 300 150" class="otfig wide" role="img" aria-label="Vue du dessus : la piste, les plots, le téléphone de côté"><path d="M10 26h280M10 58h280" class="g"/>${l ? '<path d="M70 26v32M230 26v32" class="a"/><path d="m70 36 5 9H65ZM230 36l5 9h-10Z" class="ph"/><path d="M150 128 70 42M150 128l80-86" class="d"/>' : '<path d="M222 26v32" class="a"/><path d="M222 128V58" class="d"/><path d="M26 34v16M34 34v16"/>'}<path d="M${l ? 24 : 48} 42h26m-7-6 7 6-7 6"/><rect x="${l ? 137 : 209}" y="126" width="26" height="13" rx="3.500" class="ph"/><text x="${l ? 150 : 128}" y="17" text-anchor="middle">${d} m</text><text x="${l ? 172 : 232}" y="112">${l ? d + ' m' : '4 à 6 m'}</text></svg>`; };
function celHtml() {
  const l = CEL.mode === 'lance', H = tests().filter(t => t.type === 'fly').sort((a, b) => b.date.localeCompare(a.date)), d = l ? CEL.d : CEL.dd;
  const seg = (k, L, cur, u) => `<div class="seg">${L.map(v => `<button type="button" data-celopt="${k}|${v}" aria-pressed="${cur === v}">${v} ${u}</button>`).join('')}</div>`;
  return `<div class="seg" style="margin-top:14px">${[['lance', 'Lancé'], ['dep', 'Départ']].map(([v, n]) => `<button type="button" data-celopt="mode|${v}" aria-pressed="${CEL.mode === v}">${n}</button>`).join('')}</div>
    <div class="card otcard">${celFig()}<b class="ott">${l ? 'Ta vitesse entre 2 plots' : 'Du coup de pistolet à la ligne'}</b><ol class="otl">${(l ? [`2 plots au milieu de ton couloir, à ${d} m l'un de l'autre.`, `Téléphone couché sur un trépied, de côté, à ${d} m.`, 'Cale les 2 traits sur les plots, enlève les plots, cours.'] : ['Téléphone sur un trépied, en face de la ligne d\'arrivée.', 'Cale le trait sur la ligne, puis va te placer.', 'Il joue le starter et t\'annonce ton temps.']).map(x => `<li>${esc(x)}</li>`).join('')}</ol></div>
    <div class="sec-label">Distance</div>${l ? seg('d', [5, 10, 20], CEL.d, 'm') : seg('dd', [10, 20, 30], CEL.dd, 'm')}
    ${l ? `<div class="sec-label">Élan avant le 1er plot</div>${seg('run', [10, 20, 30, 40], CEL.run, 'm')}${CEL.run < 20 || CEL.d < 10 ? '<p class="xnote">Pour ta toile : 20 m d\'élan et 10 m au moins.</p>' : ''}` : ''}
    <div style="height:14px"></div>${oGo('celgo', 'Ouvrir la caméra', CEL.cant)}
    ${H.length ? `<div class="sec-label">Mes vitesses lancées</div><div class="card">${xCurve([...H].reverse().slice(-12).map(h => ({d: h.date, v: +h.v, ok: xfFly(h).ok})), v => fx(v, 2))}<div class="list">${H.slice(0, 8).map(h => `<div class="row xhist"><span class="l">${esc(cap(fmtShort(h.date)))}<span class="xsub">${fx(h.d)} m, ${fx(h.run)} m d'élan</span></span>${xfTag(xfFly(h))}<b class="num">${fx(h.v, 2)} m/s</b>${oX(h)}</div>`).join('')}</div></div>` : ''}`;
}
function celPane() { celPreset(); CEL.ph = 'idle'; CEL.cant = false; OT.demo = false; openPane({title: 'Cellule photo', inf: 'cell', onClose: olClose, render: celHtml}); }
async function celSave() {
  const b = celBest(); if (!b || OT.demo) return;
  if (CEL.mode === 'lance') { if (await oSaveT({type: 'fly', src: 'cell', d: CEL.d, run: CEL.run, t: +b.t.toFixed(3), v: +b.v.toFixed(2), prec: b.prec, fps: b.fps})) olClose(); }
  else if (await saveJumps([...jumps(), {id: uid(), type: 'spr' + CEL.dd, date: TODAY, t: +b.t.toFixed(2), src: 'cell', snd: true, fps: b.fps}])) { toast('Enregistré'); olClose(); }
}

/* ---------- le coureur dessiné : pour la démonstration et pour contrôler le calcul ---------- */
// o.m : mètres visibles dans l'image. draw(t, [{t0, v, dir}]) : à t0, l'avant du buste est au milieu de l'image.
function celSim(o) {
  const W = 800, H = 450, el = document.createElement('canvas'), bg = document.createElement('canvas'), nz = document.createElement('canvas'); el.width = bg.width = W; el.height = bg.height = H; nz.width = nz.height = 256;
  const g = el.getContext('2d'), k = W / o.m, gy = H * .84, h = 1.8 * k; let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  { const b = bg.getContext('2d'), G = b.createLinearGradient(0, 0, 0, H * .5); G.addColorStop(0, '#9FB8CC'); G.addColorStop(1, '#DCE4E6'); b.fillStyle = G; b.fillRect(0, 0, W, H); for (let i = 0; i < 90; i++) { b.fillStyle = ['#3C5A41', '#4A6B4B', '#2F4A38'][i % 3]; b.beginPath(); b.arc(rnd() * W, H * (.4 + rnd() * .08), 14 + rnd() * 30, 0, 7); b.fill(); }
    b.fillStyle = '#6E8F57'; b.fillRect(0, H * .5, W, H * .14); b.fillStyle = '#B4553F'; b.fillRect(0, H * .64, W, H * .36); b.fillStyle = 'rgba(255,255,255,.85)'; for (const y of [.665, .75, .93]) b.fillRect(0, H * y, W, 3);
    const n = nz.getContext('2d'), I = n.createImageData(256, 256); for (let i = 0; i < I.data.length; i += 4) { const v = rnd() * 255; I.data[i] = I.data[i + 1] = I.data[i + 2] = v; I.data[i + 3] = 255; } n.putImageData(I, 0, 0); }
  const man = (x, t, dir) => {   // un cycle de 2 appuis, 4,5 appuis par seconde
    const P = 2 * Math.PI, p = t * 2.25, hy = gy - h * (.52 + .012 * Math.cos(P * 2 * p)), seg = (x1, y1, a, l, w, c) => { const x2 = x1 + Math.sin(a) * l * h * dir, y2 = y1 + Math.cos(a) * l * h; g.strokeStyle = c; g.lineWidth = w * h; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); return [x2, y2]; };
    g.lineCap = 'round'; const hx = x - dir * h * .085, sx = hx + Math.sin(.12) * .3 * h * dir, sy = hy - Math.cos(.12) * .3 * h;
    const leg = (q, c) => { const a = .22 + .8 * Math.sin(P * q), f = .28 + 1.45 * Math.max(0, Math.cos(P * q + .45)), K = seg(hx, hy, a, .235, .088, c), N = seg(...K, a - f, .24, .058, c); seg(...N, a - f + 1.35, .1, .04, '#F2F2F2'); }, arm = (q, c) => { const a = -.05 - .85 * Math.sin(P * q), E = seg(sx, sy + h * .02, a, .16, .05, c); seg(...E, a + 1.5, .15, .042, c); };
    leg(p + .5, '#7A5442'); arm(p + .5, '#7A5442'); g.strokeStyle = '#1F4E9E'; g.lineWidth = .125 * h; g.beginPath(); g.moveTo(hx, hy - h * .02); g.lineTo(sx, sy + h * .04); g.stroke(); leg(p, '#8F6550'); arm(p, '#8F6550'); g.fillStyle = '#8F6550'; g.beginPath(); g.arc(sx + dir * h * .03, sy - h * .1, h * .062, 0, 7); g.fill();
  };
  return {el, k, draw(t, R) { g.globalAlpha = 1; g.drawImage(bg, 0, 0); for (const r of R) { const x = W / 2 + r.dir * r.v * (t - r.t0) * k; if (x > -h && x < W + h) man(x, t, r.dir); } g.globalAlpha = o.nz ?? .035; g.drawImage(nz, -((t * 9973) % 200), -((t * 7919) % 200), 1024, 768); g.globalAlpha = 1; }};
}

/* ================= 2) LA POSITION DANS LES BLOCS ================= */
const POS = {ph: 'idle', cam: null, S: null, V: null}, POS_R = {sh: [-3, 15], tr: [2, 25], kF: [85, 115], kR: [110, 140]};   // la fourchette écrite à l'écran est celle qui donne la couleur et la consigne
const POS_L = [['sh', 'Épaules devant les mains', '%', `jusqu'à ${POS_R.sh[1]} % du bras`], ['tr', 'Hanches plus hautes que les épaules', '°', POS_R.tr.join(' à ') + '°'], ['kF', 'Genou avant', '°', POS_R.kF.join(' à ') + '°'], ['kR', 'Genou arrière', '°', POS_R.kR.join(' à ') + '°']];
// Les 4 repères, à partir des points du corps (asp : largeur ÷ hauteur de l'image). Null si ce n'est pas la position.
function posCalc(lm, asp) {
  const p = i => ({x: lm[i].x * asp, y: lm[i].y}), mid = (a, b) => ({x: (a.x + b.x) / 2, y: (a.y + b.y) / 2}), D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), ang = (a, b, c) => oDeg(Math.acos(Math.max(-1, Math.min(1, ((a.x - b.x) * (c.x - b.x) + (a.y - b.y) * (c.y - b.y)) / (D(a, b) * D(c, b) || 1)))));
  if (!rcTorsoOk(lm)) return null; const S = mid(p(11), p(12)), H = mid(p(23), p(24)), W = mid(p(15), p(16)), dir = Math.sign(W.x - H.x) || 1, arm = D(S, W), T = D(S, H); if ((W.y - S.y) < arm * .7 || T < .05 || W.y - H.y < T * .3) return null;
  const L = [[23, 25, 27], [24, 26, 28]].map(([h, k, a]) => ({k: ang(p(h), p(k), p(a)), x: p(a).x * dir})).sort((a, b) => b.x - a.x);
  return {sh: (S.x - W.x) * dir / arm * 100, tr: oDeg(Math.atan2(S.y - H.y, (S.x - H.x) * dir)), kF: L[0].k, kR: L[1].k};
}
// Une seule consigne : ce qui est le plus loin du repère.
function posAdvice(o) {
  const C = [], add = (d, t) => d > 0 && C.push([d, t]), {sh, tr, kF, kR} = o;
  add((sh - POS_R.sh[1]) / 6, 'Recule les épaules, juste au-dessus de la ligne'); add((POS_R.sh[0] - sh) / 8, 'Avance les épaules au-dessus de la ligne');
  add((POS_R.tr[0] - tr) / 6, 'Monte les hanches, plus haut que les épaules'); add((tr - POS_R.tr[1]) / 10, 'Descends un peu les hanches');
  add((POS_R.kF[0] - kF) / 9, 'Monte les hanches, ouvre le genou avant'); add((kF - POS_R.kF[1]) / 9, 'Descends un peu, plie le genou avant');
  add((POS_R.kR[0] - kR) / 11, 'Pousse le talon arrière dans le bloc'); add((kR - POS_R.kR[1]) / 11, 'Plie un peu le genou arrière');
  return C.sort((a, b) => b[0] - a[0])[0]?.[1] || '';
}
function posFeed(lm, asp, t) {
  const S = POS.S; if (!S) return; const o = lm && posCalc(lm, asp), cv = S.cv;
  if (cv) { const r = OL.on.box.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width * d), h = Math.round(r.height * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const g = cv.getContext('2d'); g.clearRect(0, 0, w, h); if (lm && rcTorsoOk(lm)) rcDrawPose(g, lm, x => x * w, y => y * h, d); }
  if (!o) { if (S.V && t - S.at > 700) { S.V = null; S.adv = null; S.st = t; posPaint(); } return; }
  S.at = t; if (!S.V) { S.V = o; S.ref = {...o}; S.st = t; } else for (const k in o) S.V[k] += (o[k] - S.V[k]) * .2;
  // Tenu immobile une seconde : on parle. Pas avant, et jamais deux fois la même chose en moins de 5 secondes.
  if (Object.keys(o).some(k => Math.abs(S.V[k] - S.ref[k]) > (k === 'sh' ? 5 : 4))) { S.ref = {...S.V}; S.st = t; } const still = t - S.st > 1000;
  if (still) { const a = posAdvice(S.V); if (a !== S.adv || t - S.said > 5000) { if (a !== S.adv || a) oSay(a ? a + '.' : 'Parfait. Garde cette position.'); if (!a && S.adv !== '') { oBeep(1180, .16); oVib(40); } S.adv = a; S.said = t; if (!a) POS.V = {...S.V}; } }
  if (!S.pt || t - S.pt > 120) { S.pt = t; posPaint(); }
}
function posPaint() {
  const V = POS.S?.V, S = POS.S, ok = (k, v) => v >= POS_R[k][0] && v <= POS_R[k][1];
  olHud(`${oDemoTag()}<b class="olt">${esc(!V ? S?.msg || 'Mets-toi dans les blocs' : S.adv == null ? 'Tiens la position…' : S.adv || 'Parfait, garde ça')}</b><div class="poss">${POS_L.map(([k, n, u, r]) => `<div class="${!V ? '' : ok(k, V[k]) ? 'ok' : 'no'}"><span>${n}<small>${r}</small></span><b>${V ? fx(V[k]).replace('-', '−') + (u === '%' ? ' %' : u) : '–'}</b></div>`).join('')}</div>${POS.V ? `<button type="button" class="btn" data-possave ${OT.demo ? 'disabled' : ''}>Enregistrer ma position</button>` : ''}`);
}
async function posGo(demo) {
  OT.demo = demo; rcAudio(); Object.assign(POS, {ph: 'live', V: null, cant: false, S: {V: null, adv: null, said: 0, st: 0, at: 0, msg: demo ? '' : 'Chargement… (une seule fois)'}}); const me = POS.S; let el;
  if (demo) { el = document.createElement('canvas'); el.width = 640; el.height = 480; const g = el.getContext('2d'); g.fillStyle = '#1B1D22'; g.fillRect(0, 0, 640, 480); g.fillStyle = '#7C3B2C'; g.fillRect(0, 400, 640, 80); g.fillStyle = '#fff'; g.fillRect(515, 400, 5, 80); g.fillStyle = '#C9CCD3'; for (const x of [224, 98]) { g.beginPath(); g.moveTo(x - 34, 404); g.lineTo(x + 6, 404); g.lineTo(x - 22, 362); g.closePath(); g.fill(); } }
  else { const c = POS.cam = await oCamOpen(false); if (!c) { POS.ph = 'idle'; POS.cant = true; paneRender(); return; } el = c.el; }
  olOpen(el, 'pos', posStop); const cv = me.cv = document.createElement('canvas'); cv.className = 'olpose'; OL.on.box.appendChild(cv); posPaint(); oWake(true);
  if (demo) { const t0 = performance.now(); POS.tm = setInterval(() => { if (POS.S !== me) return; const t = performance.now(), s = (t - t0) / 1000, E = (a, b) => { const u = Math.max(0, Math.min(1, (s - a) / (b - a))); return u * u * (3 - 2 * u); }; posFeed(posSim(.29 - .21 * E(3.4, 4.6), -4 + 21 * E(7.4, 8.8), s), 4 / 3, t); }, 33); return; }
  const lm0 = await rcPoseLoad(); if (POS.S !== me) return; me.msg = lm0 ? '' : 'Bonhomme indisponible : il faut une connexion la première fois.'; posPaint(); if (!lm0) return;
  const loop = now => { if (POS.S !== me) return; el.requestVideoFrameCallback(loop); if (now - (me.last || 0) < 40 || !el.videoWidth) return; me.last = now; let lm = null; try { RCP.ts = Math.max(RCP.ts + 1, now); lm = lm0.detectForVideo(rcCrop(el, {x: 0, y: 0, w: 1, h: 1}, 512), RCP.ts)?.landmarks?.[0] || null; } catch (e) {} if (lm && rcTorsoOk(lm)) lm = rcOE(lm, now); else RCP.oe = null; posFeed(lm, el.videoWidth / el.videoHeight, now); };
  el.requestVideoFrameCallback(loop);
}
function posStop() { oCamStop(POS.cam); clearInterval(POS.tm); oHush(); RCP.oe = null; Object.assign(POS, {cam: null, S: null, ph: 'idle', V: null}); OT.demo = false; if (P.stack.at(-1)?.title === 'Position dans les blocs') paneRender(); }
// Un corps dessiné : sh = épaules devant les mains (part du bras), tr = pente du dos en degrés. En mètres, puis ramené à l'image.
function posSim(sh, tr, s = 0) {
  const w = {x: 0, y: .04}, A = .6, a = tr * Math.PI / 180, S = {x: sh * A, y: w.y + Math.sqrt(A * A - (sh * A) ** 2)}, H = {x: S.x - .5 * Math.cos(a), y: S.y + .5 * Math.sin(a) + .004 * Math.sin(s * 5)}, F = {x: -.6, y: .15}, B = {x: -.95, y: .17};
  const knee = (h, f) => { const d = Math.min(.869, Math.hypot(f.x - h.x, f.y - h.y)), c = (.44 ** 2 + d * d - .43 ** 2) / (2 * .44 * d), g = Math.atan2(f.y - h.y, f.x - h.x) + Math.acos(Math.max(-1, Math.min(1, c))); return {x: h.x + .44 * Math.cos(g), y: h.y + .44 * Math.sin(g)}; };
  const K1 = knee(H, F), K2 = knee(H, B), n = {x: S.x + .2, y: S.y - .02}, e = {x: S.x + .11, y: S.y + .05}, P = Array(33).fill(null), put = (I, q) => I.forEach(i => { P[i] = q; });
  put([0, 1, 2, 3, 4, 5, 6, 9, 10], n); put([7, 8], e); put([11, 12], S); put([13, 14], {x: (S.x + w.x) / 2 - .012, y: (S.y + w.y) / 2}); put([15, 16, 17, 18, 19, 20, 21, 22], w); put([23, 24], H); P[25] = K1; P[27] = F; P[29] = {x: F.x - .07, y: F.y - .01}; P[31] = {x: F.x + .06, y: F.y - .11}; P[26] = K2; P[28] = B; P[30] = {x: B.x - .07, y: B.y - .01}; P[32] = {x: B.x + .06, y: B.y - .12};
  return P.map(q => ({x: (q.x * 330 + 517) / 640, y: (404 - q.y * 330) / 480, visibility: .97}));
}
function posHtml() {
  const H = tests().filter(t => t.type === 'pos').sort((a, b) => b.date.localeCompare(a.date));
  return `<div class="card otcard"><svg viewBox="0 0 300 130" class="otfig wide" role="img" aria-label="Dans les blocs, téléphone de côté"><path d="M10 112h280M206 104v16" class="g"/><path d="M206 110 209 61M209 61 156 52M156 52l21 31-31 18M156 52l3 34-46 14M209 61l12-5"/><circle cx="229" cy="58" r="8.500"/><path d="M206 110V61" class="a"/><path d="m137 112 9-15 9 15ZM102 112l10-15 9 15Z" class="ph"/></svg><b class="ott">Ta position au « prêt »</b><ol class="otl"><li>Téléphone debout, de côté, à 3 m, à hauteur de hanche.</li><li>Mets-toi au « prêt » et tiens 1 seconde.</li><li>Une voix te dit une seule chose à corriger.</li></ol></div>
    ${oGo('posgo', 'Ouvrir la caméra', POS.cant)}
    ${H.length ? `<div class="sec-label">Mes positions</div><div class="list">${H.slice(0, 6).map(h => `<div class="row xhist"><span class="l">${esc(cap(fmtShort(h.date)))}<span class="xsub">genoux ${fx(h.kF)}° et ${fx(h.kR)}° · hanches ${fx(h.tr)}°</span></span><b class="num">épaules ${fx(h.sh).replace('-', '−')} %</b>${oX(h)}</div>`).join('')}</div>` : ''}`;
}
function posPane() { POS.cant = false; OT.demo = false; openPane({title: 'Position dans les blocs', inf: 'angles', onClose: olClose, render: posHtml}); }

/* ---------- tout s'arrête quand on quitte ----------
   closeAllPanes() vide la pile de fenêtres sans les prévenir (changement d'onglet, toucher à côté) : un capteur, un
   métronome ou la caméra resteraient allumés. On les coupe ici, seulement s'ils tournent. */
function oQuit() {
  if (OL.on) olClose(); if (MTR.run) mtrStop(); if (REA.run || REA.phase === 'run') reaStop();
  if (MO.on) { moStop(); oHush(); } if (OT.lock || OT.want) oWake(false); EQ.phase = FRA.phase = REA.phase = 'idle'; if (MOB.phase !== 'list') MOB.phase = 'ready';
}
const oCloseAll0 = closeAllPanes; closeAllPanes = function (...a) { oQuit(); return oCloseAll0.apply(this, a); };

/* ---------- les boutons ---------- */
document.addEventListener('click', async e => {
  const at = q => e.target.closest?.(q); let b;
  if (at('[data-olx]')) { olClose(); return; }
  if ((b = at('[data-celopt]'))) { const [k, v] = b.dataset.celopt.split('|'); CEL[k] = k === 'mode' ? v : +v; paneRender(); return; }
  if ((b = at('[data-celgo]'))) { celGo(b.dataset.celgo === 'demo'); return; }
  if (at('[data-celok]')) { celArm(); return; }
  if (at('[data-celset]')) { if (CEL.run0) { CEL.run0.on = false; try { CEL.run0.src?.stop(); } catch (e2) {} oHush(); CEL.run0 = null; CEL.gun = null; } CEL.ph = 'set'; OL.on?.box.classList.remove('arm'); celHud(); return; }
  if (at('[data-celdep]')) { celDepart(); return; }
  if (at('[data-celsave]')) { celSave(); return; }
  if (at('[data-celout]')) { celOut(); return; }
  if ((b = at('[data-posgo]'))) { posGo(b.dataset.posgo === 'demo'); return; }
  if (at('[data-possave]')) { const v = POS.V; if (v && await oSaveT({type: 'pos', sh: Math.round(v.sh), tr: Math.round(v.tr), kF: Math.round(v.kF), kR: Math.round(v.kR)})) olClose(); }
});
document.addEventListener('input', e => { const z = e.target.closest?.('[data-celz]'); if (!z || !CEL.cam) return; CEL.cam.zoom = +z.value; CEL.cam.track.applyConstraints({advanced: [{zoom: +z.value}]}).catch(() => {}); });
// Glisser un trait : le plus proche du doigt suit, tout de suite.
(() => {
  let D = null; const pos = e => { const r = OL.on.box.getBoundingClientRect(); return CEL.rot ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width; }, put = e => { const L = celLines(); L[D.i] = Math.max(.05, Math.min(.95, pos(e))); const l = OL.on.box.querySelector(`.celln[data-i="${D.i}"]`); if (l) l.style[CEL.rot ? 'top' : 'left'] = L[D.i] * 100 + '%'; };
  document.addEventListener('pointerdown', e => { if (!OL.on || CEL.ph !== 'set' || !e.target.closest?.('.olay.cel .olbox')) return; e.preventDefault(); const p = pos(e), L = celLines(); D = {id: e.pointerId, i: L.length > 1 && Math.abs(L[1] - p) < Math.abs(L[0] - p) ? 1 : 0}; try { OL.on.box.setPointerCapture(e.pointerId); } catch (err) {} put(e); }, true);
  document.addEventListener('pointermove', e => { if (D && OL.on && e.pointerId === D.id) put(e); }, true);
  for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, e => { if (D && e.pointerId === D.id) D = null; }, true);
})();
