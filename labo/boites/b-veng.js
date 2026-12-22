'use strict';
/* TNR Boîtes · les moteurs vidéo de TNR Athletics v222 (branche essai-v222), repris tels quels et enfermés ici :
   le bonhomme (MediaPipe, sur le téléphone), les appuis par la silhouette, le chrono du sprint, le disque suivi image par
   image pour la vitesse de barre. Fichier construit par mk-veng.py : ne pas le modifier à la main.
   Chargé seulement quand une vidéo est analysée (économie de batterie). */
const VE = (() => {
  const IO = {cur: null};
  const S = {get profile() { return D.profile; }, get tset() { return D.tset; }};
  // La liste des vidéos est celle de TNR Athletics (settings/app.videos) ; celle en cours d'analyse passe devant.
  const vids = () => [...(IO.cur ? [IO.cur] : []), ...(D.app?.videos || []).filter(v => v.id !== IO.cur?.id)];
  const anH = () => (D.profile?.height || 177) / 100;
  const rcPoseStat = () => {};
/* ---- one-video.js ---- */
const VDB = {db: null};
/* Mode essai : ce qui est ajouté, refait ou effacé va dans une base à part ; les vraies vidéos restent lues mais jamais touchées. */
const VESSAI = typeof ESSAI !== 'undefined' && ESSAI;
const vdbOpen = n => new Promise((ok, ko) => { const r = indexedDB.open(n, 1); r.onupgradeneeded = () => r.result.createObjectStore('v'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
function vdb() { return VDB.db ||= vdbOpen(VESSAI ? 'tnr2-essai-videos' : 'tnr-videos'); }
function vdbReal() { return VDB.real ||= vdbOpen('tnr-videos'); }
async function vdbPut(id, val) { const d = await vdb(); return new Promise((ok, ko) => { const t = d.transaction('v', 'readwrite'); t.objectStore('v').put(val, id); t.oncomplete = ok; t.onerror = () => ko(t.error); }); }
const vdbRead = (d, id) => new Promise(ok => { const r = d.transaction('v').objectStore('v').get(id); r.onsuccess = () => ok(r.result || null); r.onerror = () => ok(null); });
async function vdbGet(id) { const m = await vdbRead(await vdb(), id); if (m || !VESSAI) return m; try { return await vdbRead(await vdbReal(), id); } catch (e) { return null; } }
async function vdbDel(id) { const d = await vdb(); return new Promise(ok => { const t = d.transaction('v', 'readwrite'); t.objectStore('v').delete(id); t.oncomplete = ok; t.onerror = ok; }); }
async function vidMeta(f) {
  const out = {}, N = f.size, s4 = (d, p) => String.fromCharCode(d.getUint8(p), d.getUint8(p + 1), d.getUint8(p + 2), d.getUint8(p + 3));
  const kids = (d, a, b, cb) => { let p = a; while (p + 8 <= b) { let sz = d.getUint32(p), hs = 8; const ty = s4(d, p + 4); if (sz === 1) { sz = Number(d.getBigUint64(p + 8)); hs = 16; } else if (sz === 0) sz = b - p; if (sz < 8 || p + sz > b) break; cb(ty, p + hs, p + sz, p); p += sz; } };
  try {
    let o = 0, moov = null;
    while (o + 8 <= N) { const d = new DataView(await f.slice(o, o + 16).arrayBuffer()); let sz = d.getUint32(0), hs = 8; const ty = s4(d, 4);
      if (sz === 1) { sz = Number(d.getBigUint64(8)); hs = 16; } else if (sz === 0) sz = N - o;
      if (ty === 'moov') { if (sz < 64e6) moov = new DataView(await f.slice(o + hs, o + sz).arrayBuffer()); break; }
      if (sz < 8) break; o += sz; }
    if (!moov) return out;
    const keys = [];
    const meta = (a, b) => { const st = ['hdlr', 'keys', 'ilst'].includes(s4(moov, a + 4)) ? a : a + 4;
      kids(moov, st, b, (t2, c, e) => {
        if (t2 === 'keys') { const k = moov.getUint32(c + 4); let q = c + 8; for (let i = 0; i < k && q + 8 <= e; i++) { const sz = moov.getUint32(q); let nm = ''; for (let j = q + 8; j < q + sz; j++) nm += String.fromCharCode(moov.getUint8(j)); keys.push(nm); q += sz; } }
        else if (t2 === 'ilst') kids(moov, c, e, (t3, c3, e3, p3) => { const name = keys[moov.getUint32(p3 + 4) - 1];
          if (name === 'com.android.capture.fps') kids(moov, c3, e3, (t4, c4) => { if (t4 === 'data') { const typ = moov.getUint32(c4) & 0xffffff, val = typ === 23 ? moov.getFloat32(c4 + 8) : typ === 24 ? moov.getFloat64(c4 + 8) : NaN; if (val > 0) out.capFps = Math.round(val); } }); }); }); };
    kids(moov, 0, moov.byteLength, (ty, a, b) => {
      if (ty === 'mvhd') { const v = moov.getUint8(a), ct = v ? Number(moov.getBigUint64(a + 4)) : moov.getUint32(a + 4), ms = (ct - 2082844800) * 1000; if (ct && ms > Date.UTC(2005, 0, 1) && ms < Date.now() + 864e5) out.taken = ms; }
      if (ty === 'trak') { let vide = false, ts = 0, du = 0, n = 0, sd = 0;
        const walk = (a2, b2) => kids(moov, a2, b2, (t2, c, e) => {
          if (['mdia', 'minf', 'stbl'].includes(t2)) walk(c, e);
          else if (t2 === 'hdlr') vide = s4(moov, c + 8) === 'vide';
          else if (t2 === 'mdhd') { const v = moov.getUint8(c); ts = moov.getUint32(c + (v ? 20 : 12)); du = v ? Number(moov.getBigUint64(c + 24)) : moov.getUint32(c + 16); }
          else if (t2 === 'stts') { const k = moov.getUint32(c + 4); for (let i = 0; i < k; i++) { const q = moov.getUint32(c + 8 + i * 8); n += q; sd += q * moov.getUint32(c + 12 + i * 8); } } });
        // v222 : la durée des images elles-mêmes (stts), pas celle de la piste (mdhd, qui compte aussi un décalage de début) : 30 et non 29.
        walk(a, b); if (vide && ts && (sd || du) && n) out.fps = Math.round(n / ((sd || du) / ts)); }
      if (ty === 'meta') meta(a, b);
      if (ty === 'udta') kids(moov, a, b, (t2, c, e) => { if (t2 === 'meta') meta(c, e); });
    });
  } catch (e) {}
  out.slow = out.capFps && out.fps && out.capFps > out.fps * 1.5 ? Math.round(out.capFps / out.fps) : 1;
  return out;
}
const vidDayOf = ms => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const vidHour = ms => { const d = new Date(ms); return `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`; };
/* ---- one-analyse.js ---- */
const ANA = {busy: null, cache: {}, ts: 0, raf: 0};
const LIFT_EX = [['squat', 'Squat complet'], ['halfsquat', 'Demi-squat'], ['frontsquat', 'Squat avant'], ['deadlift', 'Soulevé de terre'], ['rdl', 'Soulevé jambes tendues'], ['clean', 'Épaulé / arraché'], ['lunge', 'Fente / squat bulgare'], ['hipthrust', 'Hip thrust'], ['jump', 'Saut (CMJ, sur box)']];
const RUN_PH = [['auto', 'Je ne sais pas'], ['depart', 'Départ, blocs'], ['acc', 'Accélération'], ['vmax', 'Vitesse max'], ['fin', 'Fin de course']];
const vKind = v => v?.kind || 'run';
const K_AXE = {ank: 'contact', hipx: 'releve', rk: 'freq', arm: 'relache', elb: 'relache', ct: 'contact', td: 'contact', shin: 'contact', knee: 'contact', fq: 'freq', sep: 'freq', thigh: 'freq', rise: 'releve', trunk1: 'releve', head: 'tete', heel: 'talons', set: 'ligne', trunk: 'relache'};
const AXE_CUE = {contact: 'Pied sous la hanche', freq: 'Genou devant, vite', releve: 'Pousse le sol derrière toi', tete: 'Regarde le sol à 3 m', talons: 'Genou devant, pied bas', relache: 'Visage mou, épaules basses', ligne: 'Épaules sur les mains', fv: 'Vite, pas fort'};
const anDg = r => r * 180 / Math.PI;
const anVA = (dx, up) => anDg(Math.atan2(dx, up));
const anA3 = (a, b, c) => { const ux = a[0] - b[0], uy = a[1] - b[1], wx = c[0] - b[0], wy = c[1] - b[1], n = Math.hypot(ux, uy) * Math.hypot(wx, wy); return n ? anDg(Math.acos(Math.max(-1, Math.min(1, (ux * wx + uy * wy) / n)))) : NaN; };
const anA3w = (a, b, c) => { if (!a || !b || !c) return NaN; const u = [0, 1, 2].map(i => a[i] - b[i]), w = [0, 1, 2].map(i => c[i] - b[i]), n = Math.hypot(...u) * Math.hypot(...w); return n ? anDg(Math.acos(Math.max(-1, Math.min(1, (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / n)))) : NaN; };
const anDist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const anMid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const anMed = L => { const s = L.filter(x => Number.isFinite(x)).sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : NaN; };
const anMean = L => { const s = L.filter(x => Number.isFinite(x)); return s.length ? s.reduce((a, b) => a + b, 0) / s.length : NaN; };
const AN_SIDE = {G: {hip: 23, knee: 25, ank: 27, heel: 29, toe: 31, sh: 11, el: 13, wr: 15, ear: 7}, D: {hip: 24, knee: 26, ank: 28, heel: 30, toe: 32, sh: 12, el: 14, wr: 16, ear: 8}};
function anVidEl(blob) { const el = document.createElement('video'); el.muted = true; el.playsInline = true; el.preload = 'auto';
  el.style.cssText = 'position:fixed;left:-10px;top:0;width:2px;height:2px;opacity:0;pointer-events:none'; el.src = URL.createObjectURL(blob); document.body.appendChild(el); return el; }
function anSeek(el, t) { return new Promise(ok => { let done = false; const fin = () => { if (!done) { done = true; ok(); } };
  // « seeked » : la nouvelle image est décodée et prête à être lue (la vidéo cachée ne reçoit pas les rappels d'affichage).
  el.addEventListener('seeked', () => setTimeout(fin, 0), {once: true});
  el.currentTime = t; setTimeout(fin, 2000); }); }
const anBox = p => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, n = 0; for (const q of p) if (q[2] > .3) { n++; x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
  return n < 6 ? null : {cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, h: y1 - y0, w: x1 - x0, foot: y1, n}; };
function anaPick(C, W, H, seedBox) {
  const B = C.map(L => L.map(p => ({p, b: anBox(p)})).filter(x => x.b)), n = B.length, out = Array(n).fill(null);
  // Le premier plan : grand et bas dans l'image ; on prend l'image où ce score est le plus haut comme point de départ.
  const fg = x => x.b.h / H + .5 * x.b.foot / H + .02 * x.b.n / 33;
  let i0 = -1, best = -1, seed = null;
  // Oscar a entouré la personne à analyser : on part d'elle (la plus grande part de son corps dans le cadre), image la plus proche.
  if (seedBox) { const ov = x => { const b = x.b, ix = Math.max(0, Math.min(b.cx + b.w / 2, seedBox.x1) - Math.max(b.cx - b.w / 2, seedBox.x0)), iy = Math.max(0, Math.min(b.cy + b.h / 2, seedBox.y1) - Math.max(b.cy - b.h / 2, seedBox.y0)); return ix * iy / Math.max(1, b.w * b.h); };
    for (let d = 0; d <= 20 && !seed; d++) for (const i of [seedBox.i - d, seedBox.i + d]) { if (i < 0 || i >= n || seed) continue; const c = B[i].map(x => [x, ov(x)]).filter(z => z[1] > .3).sort((a, b) => b[1] - a[1])[0]; if (c) { seed = c[0]; i0 = i; } } }
  if (!seed) { B.forEach((L, i) => L.forEach(x => { const s = fg(x); if (s > best) { best = s; i0 = i; } })); if (i0 < 0) return out; seed = B[i0].reduce((a, x) => fg(x) > fg(a) ? x : a); }
  out[i0] = seed.p;
  const run = dir => { let last = seed.b, vx = 0, vy = 0, gap = 0;
    for (let i = i0 + dir; i >= 0 && i < n; i += dir) {
      const px = last.cx + vx * (gap + 1), py = last.cy + vy * (gap + 1), lim = Math.max(.35 * last.h, 40) * (1 + gap * .5);
      let pick = null, pd = 1e9;
      for (const x of B[i]) { const d = Math.hypot(x.b.cx - px, x.b.cy - py), sz = x.b.h / Math.max(1, last.h); if (d < lim && sz > .6 && sz < 1.6 && d < pd) { pd = d; pick = x; } }
      // Personne perdue longtemps (sortie puis retour dans le champ) : on la reprend si c'est de nouveau la plus au premier plan.
      if (!pick && gap > 8 && B[i].length) { const c = B[i].reduce((a, x) => fg(x) > fg(a) ? x : a); if (c.b.h > .7 * seed.b.h) pick = c; }
      if (pick) { if (!gap) { vx = .6 * vx + .4 * (pick.b.cx - last.cx); vy = .6 * vy + .4 * (pick.b.cy - last.cy); } else { vx = (pick.b.cx - last.cx) / (gap + 1); vy = 0; }
        last = pick.b; gap = 0; out[i] = pick.p; } else gap++; } };
  run(1); run(-1);
  return out;
}
async function anaPose(id, onp) {
  const v = vids().find(x => x.id === id), blob = await vdbGet(id); if (!v || !blob) throw new Error('La vidéo n\'est pas sur cet appareil.');
  const lm = await (typeof rcPoseMany === 'function' ? rcPoseMany() : rcPoseHeavy()); if (!lm) throw new Error('Le bonhomme ne se charge pas (connexion ?).');
  const el = anVidEl(blob), url = el.src;
  let W = 1, H = 1, T = [], C = [], step = 0, step2 = 0, a = 0, b = 0, fps = 30;
  try {
  await new Promise((ok, ko) => { el.onloadeddata = ok; el.onerror = () => ko(new Error('Vidéo illisible')); setTimeout(ok, 6000); });
  const m = v.m || {}, D = el.duration || 0, mk = m.t0 != null && m.t1 > m.t0; a = mk ? Math.max(0, m.t0 - .3) : 0; b = mk ? Math.min(D, m.t1 + .3) : D;
  fps = +v.fps || 30; step = Math.max(1 / fps, (b - a) / 1800); step2 = Math.max(2 * step, D / 700); W = el.videoWidth || 1; H = el.videoHeight || 1;
  for (let t = 0; t < a - 1e-6; t += step2) T.push(t);
  for (let t = a; t <= b + 1e-6; t += step) T.push(t);
  for (let t = b + step2; t < D - 1e-3; t += step2) T.push(t);
  for (let k = 0; k < T.length; k++) { const t = T[k];
    await anSeek(el, Math.min(t, D - .001));
    ANA.ts = Math.max(performance.now(), ANA.ts + 1);
    let r = null; try { r = lm.detectForVideo(el, ANA.ts); } catch (e) {}
    C.push((r?.landmarks || []).map((p, j) => ({p: p.map(q => [+(q.x * W).toFixed(1), +(q.y * H).toFixed(1), +(q.visibility ?? 1).toFixed(2)]),
      w: r.worldLandmarks?.[j]?.map(q => [+q.x.toFixed(4), +q.y.toFixed(4), +q.z.toFixed(4)]) || null})));
    onp?.(k / Math.max(1, T.length - 1)); }
  } finally { URL.revokeObjectURL(url); el.remove(); }
  const bx = v.box, sb = bx ? {i: T.reduce((bi, t, k) => Math.abs(t - bx.t) < Math.abs(T[bi] - bx.t) ? k : bi, 0), x0: bx.x0 * W, y0: bx.y0 * H, x1: bx.x1 * W, y1: bx.y1 * H} : null;
  const C2 = C.map(L => L.map(x => x.p)), S1 = anaPick(C2, W, H, sb), F = T.map((t, k) => { const j = S1[k] ? C2[k].indexOf(S1[k]) : -1; return {t, p: S1[k], w: j >= 0 ? C[k][j].w : null}; });
  const P = {W, H, step, step2, wa: a, wb: b, fps, F, v: 3}; await vdbPut('p:' + id, P); ANA.cache[id] = P; return P;
}
function anaSmooth(F) {
  const n = F.length, out = F.map(f => f.p ? f.p.map(q => q.slice()) : null);
  for (let i = 0; i < n; i++) { if (!out[i]) { const a = F[i - 1]?.p, b = F[i + 1]?.p; if (a && b) out[i] = a.map((q, j) => [(q[0] + b[j][0]) / 2, (q[1] + b[j][1]) / 2, Math.min(q[2], b[j][2])]); continue; }
    const a = F[i - 1]?.p, b = F[i + 1]?.p; if (a && b) for (let j = 0; j < 33; j++) { out[i][j][0] = (a[j][0] + 2 * F[i].p[j][0] + b[j][0]) / 4; out[i][j][1] = (a[j][1] + 2 * F[i].p[j][1] + b[j][1]) / 4; } }
  return out;
}
const anLv = (x, good, warn, hi = false) => !Number.isFinite(x) ? null : hi ? (x >= good ? 'good' : x >= warn ? 'warn' : 'bad') : (x <= good ? 'good' : x <= warn ? 'warn' : 'bad');
const anRow = (k, n, val, txt, lvl, ref) => lvl ? {k, n, v: val, txt, lvl, ref, axe: K_AXE[k] || null} : null;
function anaRun(v, P) {
  const L = anaSmooth(P.F), n = L.length, slow = +v.slow || 1, dtr = P.step / slow, ok = L.map(Boolean);
  const pt = (i, j) => L[i][j], hipC = i => anMid(pt(i, 23), pt(i, 24)), shC = i => anMid(pt(i, 11), pt(i, 12));
  const idx = [...Array(n).keys()].filter(i => ok[i]); if (idx.length < 8) return {err: 'Le corps n\'est pas assez visible sur la vidéo.'};
  const leg = anMed(idx.flatMap(i => [anDist(pt(i, 23), pt(i, 27)), anDist(pt(i, 24), pt(i, 28))]));
  // v222 : la longueur de jambe des repères (pied devant la hanche « en % de la jambe ») est celle de la jambe TENDUE ;
  // la médiane (genou plié la plupart du temps) la sous-estimait d'environ 30 % et gonflait le pourcentage.
  const legT = (() => { const a = idx.flatMap(i => [anDist(pt(i, 23), pt(i, 27)), anDist(pt(i, 24), pt(i, 28))]).sort((x, y) => x - y); return a[Math.floor(a.length * .9)] || leg; })();
  const hxs = idx.map(i => hipC(i)[0]).sort((a, b) => a - b), moving = hxs[Math.floor(hxs.length * .85)] - hxs[Math.floor(hxs.length * .15)] > leg;
  const vmed = anMed(idx.slice(1).map((i, k) => (hipC(i)[0] - hipC(idx[k])[0]) / (i - idx[k])));
  const toeh = anMean(idx.flatMap(i => [pt(i, 31)[0] - pt(i, 29)[0], pt(i, 32)[0] - pt(i, 30)[0]]));
  const nose = anMean(idx.map(i => pt(i, 0)[0] - (pt(i, 7)[0] + pt(i, 8)[0]) / 2)), dir = moving && vmed ? Math.sign(vmed) : Math.abs(toeh) > .04 * leg ? Math.sign(toeh) : (nose >= 0 ? 1 : -1);
  const foot = (i, s) => anMid(pt(i, AN_SIDE[s].heel), pt(i, AN_SIDE[s].toe));
  const trunk = i => { const h = hipC(i), s = shC(i); return anVA((s[0] - h[0]) * dir, h[1] - s[1]); };
  const thigh = (i, s) => { const h = pt(i, AN_SIDE[s].hip), k = pt(i, AN_SIDE[s].knee); return anVA((k[0] - h[0]) * dir, k[1] - h[1]); };
  const shin = (i, s) => { const a = pt(i, AN_SIDE[s].ank), k = pt(i, AN_SIDE[s].knee); return anVA((k[0] - a[0]) * dir, a[1] - k[1]); };
  const Wp = i => P.F[i]?.w, J3 = (i, s, k) => Wp(i)?.[AN_SIDE[s][k]];
  // Le genou : en 3D quand MediaPipe le donne (vidéos analysées depuis la v194), sinon dans l'image.
  const knee = (i, s) => { const a = anA3w(J3(i, s, 'hip'), J3(i, s, 'knee'), J3(i, s, 'ank')); return Number.isFinite(a) ? a : anA3(pt(i, AN_SIDE[s].hip), pt(i, AN_SIDE[s].knee), pt(i, AN_SIDE[s].ank)); };
  const ankA = (i, s) => anA3(pt(i, AN_SIDE[s].knee), pt(i, AN_SIDE[s].ank), pt(i, AN_SIDE[s].toe));
  const elbA = (i, s) => { const a = anA3w(J3(i, s, 'sh'), J3(i, s, 'el'), J3(i, s, 'wr')); return Number.isFinite(a) ? a : anA3(pt(i, AN_SIDE[s].sh), pt(i, AN_SIDE[s].el), pt(i, AN_SIDE[s].wr)); };
  const armA = (i, s) => { const h = pt(i, AN_SIDE[s].sh), e = pt(i, AN_SIDE[s].el); return anVA((e[0] - h[0]) * dir, e[1] - h[1]); };
  const head = i => { const s = shC(i), h = hipC(i), e = anMid(pt(i, 7), pt(i, 8)); return anVA((e[0] - s[0]) * dir, s[1] - e[1]) - anVA((s[0] - h[0]) * dir, h[1] - s[1]); };
  // Les appuis : le pied au plus bas de sa trajectoire, presque immobile (caméra fixe : aussi immobile de côté).
  const win = Math.max(2, Math.ceil(.35 / dtr)), tol = .05 * leg, C = [];
  for (const s of ['G', 'D']) {
    const y = L.map((p, i) => p ? foot(i, s)[1] : NaN), x = L.map((p, i) => p ? foot(i, s)[0] : NaN), hxs = L.map((p, i) => p ? hipC(i)[0] : NaN), st = [];
    for (let i = 1; i < n - 1; i++) { if (!ok[i] || !ok[i - 1] || !ok[i + 1]) { st.push(false); continue; }
      let g = -1e9; for (let j = Math.max(0, i - win); j <= Math.min(n - 1, i + win); j++) if (Number.isFinite(y[j])) g = Math.max(g, y[j]);
      const vy = Math.abs(y[i + 1] - y[i - 1]) / 2 / leg / dtr, vx = Math.abs(x[i + 1] - x[i - 1]) / 2, vh = Math.abs(hxs[i + 1] - hxs[i - 1]) / 2;
      st.push(y[i] >= g - tol && vy < 2.2 && (!moving || vx < .45 * vh + .01 * leg)); }
    st.unshift(false); st.push(false);
    for (let i = 1; i < n - 1; i++) if (!st[i] && st[i - 1] && st[i + 1]) st[i] = true;
    for (let i = 0; i < n; i++) if (st[i]) { let j = i; while (j + 1 < n && st[j + 1]) j++; if (i > 1 && j < n - 2) C.push({s, a: i, b: j}); i = j; }
  }
  // Les appuis marqués à la main (Pose du pied / Le pied décolle) remplacent ceux trouvés seuls.
  const M = v.m || {}, near = t => { let bi = 0, bd = 1e9; L.forEach((p, i) => { const d = Math.abs(P.F[i].t - t); if (d < bd) { bd = d; bi = i; } }); return bi; };
  let manual = false;
  if ((M.poses || []).length >= 2) { const O = (M.offs || []).slice().sort((a, b) => a - b), Cm = [];
    // v222 : avec la position du pied au sol (M.sx, trouvée sur la silhouette), la jambe d'appui est celle dont le pied
    // est le plus près de ce point (MediaPipe inverse parfois gauche et droite de côté) ; sinon, le pied le plus bas.
    // Appuis de la silhouette : chaque pose a son propre décollage (au traîneau, les deux pieds sont parfois au sol ensemble).
    for (const [t, sx, of] of M.poses.map((t, k) => [t, M.sx?.[k], M.sx ? M.offs?.[k] : null]).sort((a, b) => a[0] - b[0])) { const o = of > t && (of - t) / slow < .7 ? of : O.find(x => x > t && (x - t) / slow < .5); if (o == null) continue; const a = near(t), b = Math.max(a, near(o) - 1); if (!ok[a]) continue;
      const hasX = Number.isFinite(sx); Cm.push({s: hasX ? (Math.abs(foot(a, 'G')[0] - sx) <= Math.abs(foot(a, 'D')[0] - sx) ? 'G' : 'D') : foot(a, 'G')[1] > foot(a, 'D')[1] ? 'G' : 'D', a, b, tm: (o - t) / slow, sx: hasX ? sx : null}); }
    if (Cm.length >= 2) { C.length = 0; C.push(...Cm); manual = true; } }
  C.sort((p, q) => p.a - q.a);
  { const keep = C.filter(c => (c.tm ?? (c.b - c.a + 1) * dtr) <= (c.sx != null ? .65 : .45)); C.length = 0; C.push(...keep); }
  const real = i => P.F[i].t / slow, prec = Math.round(dtr * 1000);
  const S = C.map((c, k) => { const o = c.s === 'G' ? 'D' : 'G', nx = C[k + 1], i = c.a, end = nx ? nx.a : Math.min(n - 1, c.b + win);
    let tl = -90, hk = 180, rk = 180, amx = -180, amn = 180, el = []; for (let j = c.a; j <= end; j++) if (ok[j]) { tl = Math.max(tl, thigh(j, o)); if (j <= c.b && thigh(j, o) < 10) hk = Math.min(hk, knee(j, o)); rk = Math.min(rk, knee(j, o));
      for (const sd of ['G', 'D']) { const a = armA(j, sd); amx = Math.max(amx, a); amn = Math.min(amn, a); el.push(elbA(j, sd)); } }
    return {n: k + 1, s: c.s, t: real(i), ct: c.tm ?? (c.b - c.a + 1) * dtr, td: ((c.sx ?? foot(i, c.s)[0]) - hipC(i)[0]) * dir / legT, shin: shin(i, c.s), knee: knee(i, c.s),
      sep: Math.abs(thigh(i, c.s) - thigh(i, o)), trunk: trunk(i), head: head(i), tl, hk, rk, ank: ankA(i, c.s), hipx: ok[c.b] ? -thigh(c.b, c.s) : NaN, arm: amx - amn, elb: anMed(el)}; });
  // La position « prêt » : mains au sol, corps immobile, au début de la vidéo.
  let set = null; for (const i of idx.slice(0, Math.ceil(idx.length / 3))) { const w = anMid(pt(i, 15), pt(i, 16)), kn = anMid(pt(i, 25), pt(i, 26));
    if (w[1] > kn[1] - .05 * leg) { const s = shC(i), arm = anDist(pt(i, 11), pt(i, 15)) || leg / 2; set = {i, off: (s[0] - w[0]) * dir / arm}; } else if (set) break; }
  // Échelle image par image : la jambe tendue la plus longue autour de l'image (≈ 0,49 × taille). Si Oscar s'approche ou
  // s'éloigne de la caméra (parallaxe, couloir pas parallèle à l'image), l'échelle suit, et les distances restent justes.
  const w2 = Math.max(2, Math.ceil(.5 / dtr)), legPx = L.map((p, i) => p ? Math.max(anDist(pt(i, 23), pt(i, 27)), anDist(pt(i, 24), pt(i, 28))) : NaN);
  const ppm = i => { let m = 0; for (let j = Math.max(0, i - w2); j <= Math.min(n - 1, i + w2); j++) if (Number.isFinite(legPx[j])) m = Math.max(m, legPx[j]); return m / (.49 * anH()); };
  const lens = []; for (let k = 0; k + 1 < S.length; k++) { const a = C[k], b = C[k + 1], dt = S[k + 1].t - S[k].t; if (!moving || dt < .15 || dt > .7) continue;
    const s = (ppm(a.a) + ppm(b.a)) / 2; if (s > 0) lens.push(((b.sx ?? foot(b.a, b.s)[0]) - (a.sx ?? foot(a.a, a.s)[0])) * dir / s); }
  const dts = S.slice(1).map((x, k) => x.t - S[k].t).filter(d => d >= .15 && d <= .7), len = anMed(lens.filter(x => x > .3 && x < 3.2));
  const drift = S.length >= 2 && ppm(C[0].a) ? Math.abs(ppm(C.at(-1).a) / ppm(C[0].a) - 1) : 0;
  const shR = anMed(idx.map(i => Math.abs(pt(i, 11)[0] - pt(i, 12)[0]) / (anDist(shC(i), hipC(i)) || 1)));
  // Les appuis tout au bord de l'image sont vus de biais par l'objectif : on les écarte des moyennes s'il en reste assez.
  const Sc = S.filter((x, k) => { const fx0 = C[k].sx ?? foot(C[k].a, C[k].s)[0]; return fx0 > .08 * P.W && fx0 < .92 * P.W; }), SS = Sc.length >= 3 ? Sc : S;
  const view = {q: shR > .45 || drift > .15 ? 'biais' : shR > .3 || drift > .08 ? 'moyenne' : 'bonne', sh: +shR.toFixed(2), drift: +drift.toFixed(2), edge: S.length - SS.length};
  const tr = anMed(SS.map(x => x.trunk)), ph = v.phase && v.phase !== 'auto' ? v.phase : set ? 'depart' : tr > 22 ? 'acc' : 'vmax', acc = ph === 'depart' || ph === 'acc';
  const R = [], T = L => L.filter(Boolean), cts = S.map(x => x.ct), fq = dts.length >= 2 ? 1 / anMed(dts) : NaN;
  const pr = dtr > .02 ? ` · précision ± ${prec} ms (filme au ralenti pour mieux)` : '';
  if (set) R.push(anRow('set', 'Épaules au-dessus des mains', set.off, `${set.off > 0 ? 'devant' : 'derrière'} de ${Math.round(Math.abs(set.off) * 100)} % du bras`, anLv(set.off, .15, .3), 'juste au-dessus, au plus 15 % du bras devant'));
  if (S.length) {
    const ctm = anMean(cts);
    R.push(acc ? anRow('ct', 'Temps de contact (premiers appuis)', ctm, Math.round(ctm * 1000) + ' ms' + pr, anLv(ctm, .2, .25), '0,17 à 0,23 s au départ') : anRow('ct', 'Temps de contact', ctm, Math.round(ctm * 1000) + ' ms' + pr, anLv(ctm, .11, .13), 'moins de 0,11 s à vitesse max (meilleurs : 0,08 à 0,10)'));
    if (Number.isFinite(fq)) R.push(anRow('fq', 'Fréquence de foulée', fq, fx(fq, 2) + ' pas/s', acc ? anLv(fq, 4.0, 3.6, true) : anLv(fq, 4.4, 4.1, true), acc ? '3,8 à 4,4 pas/s en accélération' : '4,3 à 4,7 pas/s (bon national)'));
    const td = anMed(SS.map(x => x.td)); R.push(acc ? anRow('td', 'Pied posé par rapport à la hanche', td, `${td > 0 ? 'devant' : 'derrière'}, ${Math.round(Math.abs(td) * 100)} % de la jambe`, anLv(td, .05, .15), 'sous ou derrière la hanche au départ')
      : anRow('td', 'Pied posé devant la hanche', td, `${Math.round(td * 100)} % de la longueur de jambe`, anLv(td, .3, .4), 'au plus 30 % de la jambe (≈ 25 à 35 cm)'));
    const sh = anMed(SS.map(x => x.shin)); R.push(acc ? anRow('shin', 'Tibia à la pose', sh, `${Math.round(sh)}° vers l'avant`, anLv(sh, 35, 20, true), '40 à 50° vers l\'avant au 1er appui') : anRow('shin', 'Tibia à la pose', sh, `${sh >= 0 ? Math.round(sh) + '° vers l\'avant' : Math.round(-sh) + '° vers l\'arrière (cheville devant le genou)'}`, anLv(sh, -5, -12, true), 'proche de la verticale'));
    if (!acc) { const kn = anMed(SS.map(x => x.knee)); R.push(anRow('knee', 'Genou à la pose', kn, Math.round(kn) + '°', kn >= 145 && kn <= 168 ? 'good' : kn >= 138 && kn <= 175 ? 'warn' : 'bad', '150 à 160°'));
      const sp = anMed(SS.map(x => x.sep)); R.push(anRow('sep', 'Écart des cuisses à la pose', sp, Math.round(sp) + '°', anLv(sp, 20, 35), 'genou libre à côté du genou d\'appui (≤ 20°)'));
      const tl = anMed(SS.map(x => x.tl)); R.push(anRow('thigh', 'Cuisse libre au plus haut', tl, `${Math.round(90 - tl)}° sous l'horizontale`, anLv(90 - tl, 20, 35), 'presque horizontale (≤ 20° dessous)'));
      R.push(anRow('trunk', 'Tronc à vitesse max', tr, Math.round(tr) + '° vers l\'avant', tr >= -3 && tr <= 12 ? 'good' : tr <= 20 ? 'warn' : 'bad', '0 à 10°, stable')); }
    if (acc) { const t1 = S[0].trunk; if (ph === 'depart') R.push(anRow('trunk1', 'Tronc au 1er appui', t1, Math.round(t1) + '° (par rapport à la verticale)', anLv(t1, 40, 30, true), '40 à 50°'));
      const k4 = S.slice(0, Math.min(5, S.length)); if (k4.length >= 3) { const drop = (k4[0].trunk - k4.at(-1).trunk) / (k4.length - 1); R.push(anRow('rise', 'Redressement du tronc', drop, `${fx(drop, 1)}° par appui (${Math.round(k4[0].trunk)}° → ${Math.round(k4.at(-1).trunk)}°)`, anLv(drop, 5, 8), '2 à 5° par appui, régulier')); }
      const hk = S.slice(0, 4).filter(x => x.hk < 180).map(x => x.hk); if (hk.length >= 2) { const m = anMed(hk); R.push(anRow('heel', 'Talon de la jambe libre', m, `genou fermé à ${Math.round(m)}°${m < 45 ? ' : talon vers la fesse' : ''}`, anLv(m, 0, 0) && (m >= 55 ? 'good' : m >= 45 ? 'warn' : 'bad'), 'talon bas, genou qui avance (≥ 55°)')); } }
    // Les autres articulations : cheville, hanche à la poussée, retour de la jambe, bras et coudes.
    const ak = anMed(SS.map(x => x.ank)); if (Number.isFinite(ak)) R.push(anRow('ank', 'Cheville à la pose', ak, `${Math.round(ak)}° entre tibia et pied`, anLv(ak, 110, 120), 'pied « armé », pointe relevée : 95 à 110°'));
    const hx = anMed(SS.map(x => x.hipx)); if (Number.isFinite(hx)) R.push(acc ? anRow('hipx', 'Hanche à la fin de la poussée', hx, `cuisse ${Math.round(hx)}° derrière la verticale`, anLv(hx, 25, 15, true), 'poussée complète : 25° ou plus derrière')
      : anRow('hipx', 'Hanche à la fin de la poussée', hx, `cuisse ${Math.round(hx)}° derrière la verticale`, anLv(hx, 22, 30), 'à vitesse max : pied qui quitte vite le sol, 22° au plus'));
    if (!acc) { const rk = anMed(SS.map(x => x.rk).filter(x => x < 180)); if (Number.isFinite(rk)) R.push(anRow('rk', 'Retour de la jambe libre', rk, `genou fermé à ${Math.round(rk)}°`, anLv(rk, 45, 60), 'talon près de la fesse : 45° ou moins (jambe courte = retour rapide)')); }
    const am = anMed(S.map(x => x.arm)); if (Number.isFinite(am)) R.push(anRow('arm', 'Amplitude des bras', am, `${Math.round(am)}° d'avant en arrière`, anLv(am, 90, 70, true), '90° ou plus, mains du menton à la hanche'));
    const eb = anMed(S.map(x => x.elb)); if (Number.isFinite(eb)) R.push(anRow('elb', 'Coudes', eb, `${Math.round(eb)}° en moyenne`, eb >= 70 && eb <= 115 ? 'good' : eb >= 55 && eb <= 135 ? 'warn' : 'bad', 'fléchis autour de 90° (70 à 115°)'));
    const hd = anMed(S.slice(0, acc ? 4 : 99).map(x => x.head)); R.push(anRow('head', 'Tête', hd, hd < -10 ? `relevée de ${Math.round(-hd)}° par rapport au dos` : 'dans l\'alignement du dos', hd >= -20 ? 'good' : hd >= -32 ? 'warn' : 'bad', 'alignée avec le tronc'));
    const g = S.filter(x => x.s === 'G').map(x => x.ct), d = S.filter(x => x.s === 'D').map(x => x.ct);
    if (g.length >= 2 && d.length >= 2 && dtr <= .02) { const a = anMean(g), b = anMean(d), gap = Math.abs(a - b) / Math.max(a, b) * 100; R.push(anRow('sym', 'Contact gauche / droite', gap, `G ${Math.round(a * 1000)} · D ${Math.round(b * 1000)} ms (${Math.round(gap)} %)`, anLv(gap, 8, 15), 'moins de 8 % d\'écart')); }
  }
  return {at: Date.now(), kind: 'run', ph, manual, prec, view, key: {ct: S.length ? +anMean(cts).toFixed(3) : null, fq: Number.isFinite(fq) ? +fq.toFixed(2) : null, len: Number.isFinite(len) ? +len.toFixed(2) : null, spd: Number.isFinite(len) && Number.isFinite(fq) ? +(len * fq).toFixed(2) : null}, steps: S.map(x => ({n: x.n, s: x.s, t: +x.t.toFixed(3), ct: +x.ct.toFixed(3), td: +x.td.toFixed(2), shin: Math.round(x.shin), knee: Math.round(x.knee), sep: Math.round(x.sep), trunk: Math.round(x.trunk), ank: Math.round(x.ank), hipx: Math.round(x.hipx), elb: Math.round(x.elb)})), rows: T(R), err: S.length ? '' : 'Aucun appui trouvé : filme de côté, caméra fixe, ou marque les appuis à la main.'};
}
function anaLift(v, P) {
  const L = anaSmooth(P.F), n = L.length, slow = +v.slow || 1, dtr = P.step / slow, ok = L.map(Boolean), ex = v.ex || 'squat', front = v.view === 'front';
  const idx = [...Array(n).keys()].filter(i => ok[i]); if (idx.length < 8) return {err: 'Le corps n\'est pas assez visible sur la vidéo.'};
  const vis = s => anMean(idx.map(i => L[i][AN_SIDE[s].knee][2] + L[i][AN_SIDE[s].hip][2] + L[i][AN_SIDE[s].ank][2])), s = vis('G') >= vis('D') ? 'G' : 'D', J = AN_SIDE[s];
  const pt = (i, j) => L[i][j], leg = anMed(idx.map(i => anDist(pt(i, J.hip), pt(i, J.ank)))), thighL = anMed(idx.map(i => anDist(pt(i, J.hip), pt(i, J.knee))));
  const toeAhead = anMean(idx.map(i => pt(i, J.toe)[0] - pt(i, J.heel)[0])), dir = toeAhead >= 0 ? 1 : -1;
  const trunk = i => anVA((pt(i, J.sh)[0] - pt(i, J.hip)[0]) * dir, pt(i, J.hip)[1] - pt(i, J.sh)[1]);
  const shin = i => anVA((pt(i, J.knee)[0] - pt(i, J.ank)[0]) * dir, pt(i, J.ank)[1] - pt(i, J.knee)[1]);
  const knee = i => anA3(pt(i, J.hip), pt(i, J.knee), pt(i, J.ank)), hipA = i => anA3(pt(i, J.sh), pt(i, J.hip), pt(i, J.knee));
  const hy = L.map((p, i) => p ? (pt(i, 23)[1] + pt(i, 24)[1]) / 2 : NaN), sy = L.map((p, i) => p ? (pt(i, 11)[1] + pt(i, 12)[1]) / 2 : NaN);
  const w = Math.max(2, Math.ceil(.35 / dtr)), prom = (ex === 'jump' ? .15 : .2) * leg, up = ex === 'hipthrust';
  const sig = hy.map(y => up ? -y : y), ext = [];
  for (const i of idx) { let isMax = true, lo = Infinity; for (let j = Math.max(0, i - w); j <= Math.min(n - 1, i + w); j++) if (Number.isFinite(sig[j]) && sig[j] > sig[i]) isMax = false;
    for (let j = Math.max(0, i - 4 * w); j <= Math.min(n - 1, i + 4 * w); j++) if (Number.isFinite(sig[j])) lo = Math.min(lo, sig[j]);
    if (isMax && sig[i] - lo > prom && !ext.some(e => Math.abs(e - i) < w)) ext.push(i); }
  const R = [], reps = [];
  const topAfter = (i, lim) => { let b = i; for (let j = i; j <= Math.min(n - 1, lim); j++) if (Number.isFinite(sig[j]) && sig[j] < sig[b]) b = j; return b; };
  const topBefore = (i, lim) => { let b = i; for (let j = i; j >= Math.max(0, lim); j--) if (Number.isFinite(sig[j]) && sig[j] < sig[b]) b = j; return b; };
  // La barre suivie donne les vraies répétitions (le bas, le début de la descente, la fin de la montée) : le bonhomme s'y cale.
  // Sans barre, on les cherche sur la hanche.
  const tOf = i => P.F[i].t / slow, near = t => { let b = -1; for (const i of idx) if (b < 0 || Math.abs(tOf(i) - t) < Math.abs(tOf(b) - t)) b = i; return b; };
  if (Array.isArray(v.bot) && v.bot.length) for (const q of v.bot) { const i = near(q.tl), t0 = near(q.t0), t1 = near(q.tb); if (i < 0) continue;
    reps.push({i, t0, t1, asc: q.tb - q.ta, desc: q.tl - q.t0, vel: q.tb > q.ta ? Math.abs(hy[i] - hy[t1]) / leg / (q.tb - q.ta) : NaN, gap: Math.abs(tOf(i) - q.tl)}); }
  else ext.forEach((i, k) => { const t0 = topBefore(i, k ? ext[k - 1] : 0), t1 = topAfter(i, k + 1 < ext.length ? ext[k + 1] : n - 1);
    const rise = Math.abs(hy[i] - hy[t1]) / leg, asc = (t1 - i) * dtr, desc = (i - t0) * dtr; reps.push({i, t0, t1, asc, desc, vel: asc > 0 ? rise / asc : NaN}); });
  if (front) {
    const valg = i => { const mx = (pt(i, 23)[0] + pt(i, 24)[0]) / 2, hw = Math.abs(pt(i, 23)[0] - pt(i, 24)[0]) || leg / 3, out = {};
      for (const q of ['G', 'D']) { const Q = AN_SIDE[q], h = pt(i, Q.hip), a = pt(i, Q.ank), k = pt(i, Q.knee), f = (k[1] - h[1]) / ((a[1] - h[1]) || 1), lx = h[0] + (a[0] - h[0]) * f;
        out[q] = (Math.abs(lx - mx) - Math.abs(k[0] - mx)) / hw; } return out; };
    // Par répétition : la valeur médiane du bas jusqu'à mi-montée (un point mal repéré ne fait pas l'alerte), puis la pire répétition.
    const worst = {G: -9, D: -9}, visOk = j => [23, 24, 25, 26, 27, 28].every(q => L[j][q][2] > .5);
    for (const r of reps) { const fr = []; for (let j = r.i; j <= r.i + Math.ceil((r.t1 - r.i) / 2); j++) if (ok[j] && visOk(j)) fr.push(valg(j)); if (fr.length < 2) continue;
      for (const q of ['G', 'D']) worst[q] = Math.max(worst[q], anMed(fr.map(o => o[q]))); }
    if (reps.length) for (const q of ['G', 'D']) R.push(anRow('valgus', `Genou ${q === 'G' ? 'gauche' : 'droit'} qui rentre`, worst[q], worst[q] > .04 ? `rentre de ${Math.round(worst[q] * 100)} % de la largeur du bassin` : 'reste dans l\'axe', anLv(worst[q], .08, .15), 'au-dessus du pied (≤ 8 %)'));
  } else if (ex === 'clean') {
    let pk = idx[0]; for (const i of idx) if (hy[i] < hy[pk]) pk = i;
    let kx = 0, hx = 0; for (let j = Math.max(0, pk - 3); j <= Math.min(n - 1, pk + 1); j++) if (ok[j]) { kx = Math.max(kx, knee(j)); hx = Math.max(hx, hipA(j)); }
    R.push(anRow('ext', 'Extension du genou au 2e tirage', kx, Math.round(kx) + '°', anLv(kx, 165, 155, true), '165° ou plus'), anRow('exth', 'Extension de la hanche', hx, Math.round(hx) + '°', anLv(hx, 172, 162, true), '175° ou plus'));
    let ct = pk; for (let j = pk; j < Math.min(n, pk + Math.ceil(1 / dtr)); j++) if (ok[j] && hy[j] > hy[ct]) ct = j;
    const kc = knee(ct); R.push(anRow('catch', 'Réception', kc, `genou à ${Math.round(kc)}°, ${fx((ct - pk) * dtr, 2)} s après l'extension`, kc <= 130 ? 'good' : kc <= 150 ? 'warn' : 'bad', 'demi-squat stable (genou ≤ 130°)'));
  } else if (ex === 'hipthrust') {
    if (reps.length) { const hA = anMed(reps.map(r => hipA(r.i))), sh = anMed(reps.map(r => shin(r.i)));
      R.push(anRow('ext', 'Hanche en haut', hA, Math.round(hA) + '°', hA >= 168 && hA <= 192 ? 'good' : hA >= 160 ? 'warn' : 'bad', '180° : tronc et cuisse alignés, sans cambrer'), anRow('shin', 'Tibia en haut', sh, Math.round(Math.abs(sh)) + '° de la verticale', anLv(Math.abs(sh), 10, 18), 'vertical')); }
  } else if (ex === 'jump') {
    if (reps.length) { const r = reps[0], kc = knee(r.i); R.push(anRow('depth', 'Contre-mouvement', kc, `genou à ${Math.round(kc)}°`, kc >= 80 && kc <= 120 ? 'good' : kc >= 65 ? 'warn' : 'bad', '90 à 110°, rapide'), anRow('desc', 'Durée de la descente', r.desc, fx(r.desc, 2) + ' s', anLv(r.desc, .5, .7), 'moins de 0,5 s'));
      const fy = L.map((p, i) => p ? Math.max(pt(i, 31)[1], pt(i, 32)[1]) : NaN), g = Math.max(...fy.filter(Number.isFinite)); let a = -1, b = -1;
      for (let j = r.i; j < n; j++) { if (fy[j] < g - .06 * leg) { if (a < 0) a = j; b = j; } else if (a >= 0) break; }
      if (a > 0) { const tf = (b - a + 1) * dtr, h = 9.81 * tf * tf / 8 * 100; R.push(anRow('fly', 'Hauteur (temps de vol)', h, `${fx(h, 1)} cm (vol ${Math.round(tf * 1000)} ms)`, 'good', 'précision ± ' + Math.round(dtr * 1000) + ' ms')); } }
  } else if (reps.length) {
    const B = reps.map(r => r.i), kn = anMed(B.map(knee)), tr = anMed(B.map(trunk)), sh = anMed(B.map(shin));
    if (/squat/.test(ex) || ex === 'lunge') {
      const dp = anMed(B.map(i => (pt(i, J.hip)[1] - pt(i, J.knee)[1]) / thighL));
      if (ex === 'halfsquat') R.push(anRow('depth', 'Profondeur (genou au bas)', kn, Math.round(kn) + '°', kn >= 85 && kn <= 115 ? 'good' : kn >= 75 && kn <= 125 ? 'warn' : 'bad', '90 à 110° pour le sprint'));
      else if (ex !== 'lunge') R.push(anRow('depth', 'Profondeur', dp, dp >= -.02 ? 'hanche sous le genou' : `hanche ${Math.round(-dp * 100)} % de cuisse au-dessus du genou`, anLv(-dp, .02, .15), 'pli de hanche sous le haut du genou'));
      R.push(anRow('par', 'Tronc et tibia', Math.abs(tr - sh), `tronc ${Math.round(tr)}° · tibia ${Math.round(sh)}° (écart ${Math.round(Math.abs(tr - sh))}°)`, anLv(Math.abs(tr - sh), 15, 25), 'parallèles (écart ≤ 15°)'));
      R.push(anRow('shin', 'Avancée du genou (tibia)', sh, Math.round(sh) + '° vers l\'avant', ex === 'lunge' ? (sh <= 32 ? 'good' : 'warn') : anLv(sh, 20, 12, true), ex === 'lunge' ? '10 à 30°' : '25 à 40° : sinon cheville raide ?'));
      const hl = anMed(reps.map(r => (pt(r.t0, J.heel)[1] - pt(r.i, J.heel)[1]) / leg)); R.push(anRow('heel', 'Talons', hl, hl > .03 ? 'le talon décolle' : 'au sol', anLv(hl, .03, .06), 'au sol'));
    } else {
      if (ex === 'deadlift') { const hf = anMean(reps.map(r => { const tot = hy[r.i] - hy[r.t1]; if (tot <= 0) return NaN; let j = r.i; while (j < r.t1 && hy[r.i] - hy[j] < .3 * tot) j++; const s0 = sy[r.i] - sy[j]; return s0 / ((hy[r.i] - hy[j]) || 1); }));
        R.push(anRow('hipfirst', 'Hanches et épaules au décollage', hf, hf >= .75 ? 'montent ensemble' : `les épaules montent ${Math.round(hf * 100)} % de la hanche : les hanches partent d'abord`, anLv(hf, .75, .5, true), 'montent au même rythme')); }
      if (ex === 'rdl') R.push(anRow('knee', 'Genou pendant la bascule', kn, Math.round(kn) + '°', kn >= 145 ? 'good' : kn >= 130 ? 'warn' : 'bad', '150 à 170°, fixe'));
      R.push(anRow('trunk', 'Tronc au bas', tr, Math.round(tr) + '° vers l\'avant', 'good', 'selon la souplesse des ischios'));
    }
  }
  if (reps.length >= 2 && !['clean', 'jump'].includes(ex)) { const V = reps.map(r => r.vel).filter(Number.isFinite), loss = V.length >= 2 ? (1 - V.at(-1) / Math.max(...V)) * 100 : NaN;
    if (Number.isFinite(loss)) R.push(anRow('vloss', 'Perte de vitesse (dernière répétition)', loss, `${Math.round(loss)} % plus lente que la plus rapide`, anLv(loss, 15, 25), 'moins de 20 % en force et puissance'));
    R.push(anRow('tempo', 'Tempo moyen', anMean(reps.map(r => r.asc)), `descente ${fx(anMean(reps.map(r => r.desc)), 1)} s · montée ${fx(anMean(reps.map(r => r.asc)), 2)} s`, 'good', 'montée la plus rapide possible')); }
  // « À confirmer » : une mesure qui dépend d'un point du corps mal vu au bas de la répétition (genou caché, filmé de dos…),
  // ou un bas de répétition sans image du bonhomme à moins de 0,1 s.
  const NEED = {depth: ['hip', 'knee'], par: ['sh', 'hip', 'knee', 'ank'], shin: ['knee', 'ank'], heel: ['heel'], knee: ['hip', 'knee', 'ank'], trunk: ['sh', 'hip'], hipfirst: ['sh', 'hip'], ext: ['hip', 'knee', 'ank'], exth: ['sh', 'hip', 'knee'], catch: ['hip', 'knee', 'ank']};
  const seen = js => reps.length ? anMed(reps.map(r => r.gap > .1 ? 0 : Math.min(...js.map(j => L[r.i][J[j]][2])))) >= .5 : true;
  for (const r of R) if (r && NEED[r.k] && !seen(NEED[r.k])) r.u = 1;
  return {at: Date.now(), kind: 'lift', ex, side: s, bar: Array.isArray(v.bot) && v.bot.length ? 1 : 0, reps: reps.map((r, k) => ({n: k + 1, t: +(P.F[r.i].t / slow).toFixed(2), desc: +r.desc.toFixed(2), asc: +r.asc.toFixed(2), knee: Math.round(knee(r.i)), trunk: Math.round(trunk(r.i))})), rows: R.filter(Boolean),
    err: reps.length || ex === 'clean' ? '' : 'Aucune répétition trouvée : filme tout le corps, de côté, caméra fixe.'};
}
const anaCompute = (v, P) => { let Q = P.wa != null ? {...P, F: P.F.filter(f => f.t >= P.wa - 1e-6 && f.t <= P.wb + 1e-6)} : P;
  const U = typeof anaUsable === 'function' ? anaUsable(v, Q) : null; if (U) Q = U.Q;
  const A = vKind(v) === 'lift' ? anaLift(v, Q) : anaRun(v, Q); return typeof anaRely === 'function' ? anaRely(v, Q, A, U) : A; };
const LV_SC = {good: 2, warn: 1, bad: 0}, LV_N = {good: 'Point fort', warn: 'À affiner', bad: 'Point faible'};
const LIFT_CUE = {bardev: 'Barre au-dessus du milieu du pied', barfwd: 'Ramène la barre vers toi', bloop: 'Barre collée au corps', bdrop: 'Passe vite sous la barre', vbar: 'Finis le tirage, vite et haut', depth: 'Hanches sous les genoux', par: 'Poitrine et tibias parallèles', shin: 'Genoux vers l\'avant', heel: 'Talons vissés au sol', valgus: 'Genoux au-dessus des pieds', hipfirst: 'Poitrine et hanches ensemble', knee: 'Genoux souples et fixes', ext: 'Grandis-toi jusqu\'au bout', exth: 'Hanches à fond devant', catch: 'Reçois bas et solide', vloss: 'Chaque répétition à fond', desc: 'Descends vite, repars vite', trunk: 'Dos plat, poitrine fière', fly: 'Pousse le sol, vite'};
const anCue = (kind, k, axe) => kind === 'run' ? (k === 'sym' ? 'Mêmes appuis à gauche et à droite' : AXE_CUE[axe || K_AXE[k]] || 'Vite et relâché') : LIFT_CUE[k] || 'Vite et propre';
function anaIntent(kind, rows, coach) {
  if (coach?.cue) return coach.cue;
  const c = kind === 'run' && typeof capGet === 'function' ? capGet() : null, ax = c ? capAxes(c) : [], pr = r => { const a = ax.find(x => x.id === (r.axe || K_AXE[r.k])); return a ? capPrio(a) : 0; };
  const bad = rows.filter(r => r.lvl === 'bad' || r.lvl === 'warn').sort((a, b) => (b.lvl === 'bad') - (a.lvl === 'bad') || pr(b) - pr(a) || anImp(b) - anImp(a)), r = bad[0];
  return r ? anCue(kind, r.k, r.axe) : kind === 'run' ? 'Garde ça : vite et relâché' : 'Garde ça : vite et propre';
}
const AN_IMP = {ank: 6, hipx: 6, rk: 5, arm: 5, elb: 3, fq: 10, ct: 10, td: 9, sym: 7, trunk1: 7, rise: 7, shin: 6, thigh: 6, knee: 5, sep: 5, trunk: 4, heel: 4, set: 3, head: 3,
  vloss: 8, depth: 6, ext: 7, exth: 7, catch: 5, fly: 9, par: 6, valgus: 8, hipfirst: 6, desc: 4, tempo: 3};
const anImp = x => x.prio ? Math.max(1, 12 - x.prio) : AN_IMP[x.k] ?? 4;
function anaFrameAt(P, t) { if (!P?.F?.length) return null; const F = P.F; let lo = 0, hi = F.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (F[m].t <= t) lo = m; else hi = m; }
  let a = null, b = null; for (let i = lo; i >= Math.max(0, lo - 4); i--) if (F[i].p && F[i].t <= t + 1e-6) { a = F[i]; break; } for (let i = hi; i <= Math.min(F.length - 1, hi + 4); i++) if (F[i].p && F[i].t >= t - 1e-6) { b = F[i]; break; }
  const tol = (P.step2 || P.step) * 4; if (a && b && b.t - a.t <= tol && b !== a) { const k = (t - a.t) / (b.t - a.t); return a.p.map((q, j) => [q[0] + (b.p[j][0] - q[0]) * k, q[1] + (b.p[j][1] - q[1]) * k, Math.min(q[2], b.p[j][2])]); }
  const c = a && (!b || t - a.t <= b.t - t) ? a : b; return c && Math.abs(c.t - t) <= tol ? c.p : null; }
/* ---- one-vid2.js ---- */
const OLY = ['clean', 'snatch', 'jerk', 'pull'];
LIFT_EX.splice(LIFT_EX.findIndex(x => x[0] === 'clean'), 1, ['clean', 'Épaulé'], ['snatch', 'Arraché'], ['jerk', 'Jeté'], ['pull', 'Tirage (haltérophilie)']);
const CAM = [['side', 'Profil'], ['front', 'Face'], ['free', 'Téléphone libre']];
const vCam = v => v.cam || (v.view === 'front' ? 'front' : 'side');
const AN_KEYJ = [11, 12, 23, 24, 25, 26, 27, 28];
function anaUsable(v, Q) {
  const n = Q.F.length; if (!n) return null;
  const good = Q.F.map(f => { const p = f.p; if (!p) return false; const vis = AN_KEYJ.reduce((a, j) => a + (p[j]?.[2] || 0), 0) / AN_KEYJ.length;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const j of AN_KEYJ) { x0 = Math.min(x0, p[j][0]); x1 = Math.max(x1, p[j][0]); y0 = Math.min(y0, p[j][1]); y1 = Math.max(y1, p[j][1]); }
    const inside = x0 > .01 * Q.W && x1 < .99 * Q.W && y1 < .995 * Q.H; return vis >= .5 && inside; });
  // Les morceaux exploitables (on bouche les trous d'une ou deux images) ; on garde ceux d'au moins 0,4 s.
  for (let i = 1; i < n - 1; i++) if (!good[i] && good[i - 1] && (good[i + 1] || good[i + 2])) good[i] = true;
  const segs = []; for (let i = 0; i < n; i++) if (good[i]) { let j = i; while (j + 1 < n && good[j + 1]) j++; segs.push([i, j]); i = j; }
  const dt = Q.step, keep = segs.filter(([a, b]) => (b - a + 1) * dt >= .4), useT = keep.reduce((s, [a, b]) => s + (b - a + 1) * dt, 0), allT = n * dt;
  const F = Q.F.map((f, i) => keep.some(([a, b]) => i >= a && i <= b) ? f : {...f, p: null, w: null});
  return {Q: {...Q, F}, useT, allT, segs: keep.length, vis: Q.F.filter(f => f.p).length / n};
}
function anaRely(v, Q, A, U) {
  const why = [], tips = [], cam = vCam(v), kind = vKind(v), slow = +v.slow || 1, fps = (+v.fps || 30) * 1;
  if (U) { if (U.useT / slow < (kind === 'run' ? .6 : 1)) { why.push(`le corps n'est entier et bien visible que ${fx(U.useT / slow, 1)} s sur ${fx(U.allT / slow, 1)} s`); tips.push('tout le corps dans l\'image du début à la fin, de la tête aux pieds'); }
    if (U.vis < .5) { why.push('la personne n\'est trouvée que sur ' + Math.round(U.vis * 100) + ' % des images'); tips.push('une seule personne bien visible, ou entoure-toi avant l\'analyse'); } }
  if (kind === 'run' && cam === 'front') { why.push('de face, les angles de course (tronc, tibia, pied sous la hanche) ne se mesurent pas'); tips.push('filme de profil, à 5 à 10 m'); }
  if (kind === 'run' && A.kind === 'run' && (A.steps?.length || 0) < 3) { why.push(`${A.steps?.length || 0} appui${(A.steps?.length || 0) > 1 ? 's' : ''} exploitable${(A.steps?.length || 0) > 1 ? 's' : ''} seulement (il en faut 3)`); tips.push('filme plus de foulées, ou plus loin pour en voir davantage'); }
  if (kind === 'run' && fps / slow < 50 && fps < 100) tips.push('filme au ralenti (120 ou 240 images/s) pour des temps de contact justes');
  if (A.view?.q === 'biais') { why.push('filmé de biais (épaules vues de trois quarts) : les angles sont faussés'); tips.push('caméra perpendiculaire à la course, à hauteur de hanche'); }
  if (cam === 'free') tips.push('téléphone libre : les distances (longueur de pas, vitesse) ne sont pas mesurées, seuls les angles et les temps le sont');
  if (A.err && !A.rows?.length) why.push(A.err.replace(/\.$/, ''));
  const ok = !why.length || (why.length === 1 && A.view?.q === 'biais' && (A.rows || []).length >= 4 && cam !== 'front');
  const out = {...A, rel: {ok, why, tips: [...new Set(tips)], useT: U ? +(U.useT / slow).toFixed(2) : null, allT: U ? +(U.allT / slow).toFixed(2) : null}};
  if (cam === 'free' && out.key) { out.key = {...out.key, len: null, spd: null}; }
  if (cam === 'free') out.view = {...(out.view || {}), q: 'biais'}; // téléphone libre : chaque angle passe en « à vérifier »
  return out;
}
function anaBar(P, slow = 1) {
  if (!P?.F?.length) return null; const F = P.F.filter(f => f.p), pts = F.map(f => { const a = f.p[15], b = f.p[16], va = a[2] > .3, vb = b[2] > .3;
    return {t: f.t, x: va && vb ? (a[0] + b[0]) / 2 : va ? a[0] : b[0], y: va && vb ? (a[1] + b[1]) / 2 : va ? a[1] : b[1], leg: Math.max(anDist(f.p[23], f.p[27]), anDist(f.p[24], f.p[28]))}; });
  if (pts.length < 6) return null;
  const sm = pts.map((p, i) => { const L = pts.slice(Math.max(0, i - 2), i + 3); return {...p, x: L.reduce((a, q) => a + q.x, 0) / L.length, y: L.reduce((a, q) => a + q.y, 0) / L.length}; });
  const ppm = anMed(pts.map(p => p.leg)) / (.49 * anH());
  for (let i = 1; i < sm.length - 1; i++) { const a = sm[i - 1], b = sm[i + 1], dt = (b.t - a.t) / slow || 1e-3; sm[i].vx = (b.x - a.x) / dt / ppm; sm[i].vy = -(b.y - a.y) / dt / ppm; }
  for (let i = 2; i < sm.length - 2; i++) { const a = sm[i - 1], b = sm[i + 1], dt = (b.t - a.t) / slow || 1e-3; if (a.vx == null || b.vx == null) continue; sm[i].ax = (b.vx - a.vx) / dt; sm[i].ay = (b.vy - a.vy) / dt; }
  return {pts: sm, ppm};
}
const anaLift0 = anaLift;
anaLift = function (v, P) {
  const oly = OLY.includes(v.ex), A = anaLift0(oly && v.ex !== 'clean' ? {...v, ex: 'clean'} : v, P); if (!oly) return A;
  return {...A, ex: v.ex};
};
Object.assign(AN_IMP, {bardev: 7, vbar: 8, hbar: 3});
/* ---- one-pose.js ---- */
const RCP = {lm: null, loading: null, hv: null, hvLoading: null, err: '', ts: 0, hts: 0, live: false, lastLive: 0, off: null, oe: null, n: 0, t0: 0};
const MP_V = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14', MP_M = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/';
let MP_MOD = null, MP_FS = null;
async function rcMk(model, many) {
  if (!MP_MOD) { MP_MOD = await import(MP_V + '/vision_bundle.mjs'); MP_FS = await MP_MOD.FilesetResolver.forVisionTasks(MP_V + '/wasm'); }
  const opt = d => ({baseOptions: {modelAssetPath: `${MP_M}pose_landmarker_${model}/float16/1/pose_landmarker_${model}.task`, delegate: d},
    runningMode: 'VIDEO', numPoses: many ? 4 : 1, minPoseDetectionConfidence: many ? .45 : .6, minPosePresenceConfidence: many ? .45 : .6, minTrackingConfidence: many ? .45 : .6});
  try { return await MP_MOD.PoseLandmarker.createFromOptions(MP_FS, opt('GPU')); } catch (e) { return await MP_MOD.PoseLandmarker.createFromOptions(MP_FS, opt('CPU')); }
}
function rcPoseLoad() {
  if (RCP.lm) return Promise.resolve(RCP.lm); if (RCP.loading) return RCP.loading;
  RCP.loading = rcMk('full').then(l => { RCP.lm = l; RCP.err = ''; return l; }).catch(() => { RCP.err = 'Bonhomme indisponible (pas de connexion ?)'; return null; }).finally(() => { RCP.loading = null; rcPoseStat(); });
  rcPoseStat(); return RCP.loading;
}
function rcPoseHeavy() {
  if (RCP.hv) return Promise.resolve(RCP.hv); if (RCP.hvLoading) return RCP.hvLoading;
  RCP.hvLoading = rcMk('heavy').catch(() => rcMk('full')).then(l => { RCP.hv = l; return l; }).catch(() => null).finally(() => { RCP.hvLoading = null; });
  return RCP.hvLoading;
}
function rcPoseMany() {
  if (RCP.mn) return Promise.resolve(RCP.mn); if (RCP.mnLoading) return RCP.mnLoading;
  RCP.mnLoading = rcMk('heavy', true).catch(() => rcMk('full', true)).then(l => { RCP.mn = l; return l; }).catch(() => null).finally(() => { RCP.mnLoading = null; });
  return RCP.mnLoading;
}
const RC_SEG = [[11, 12, 't'], [11, 23, 't'], [12, 24, 't'], [23, 24, 't'], [11, 13, 'l'], [13, 15, 'l'], [12, 14, 'r'], [14, 16, 'r'],
  [23, 25, 'l'], [25, 27, 'l'], [27, 29, 'l'], [29, 31, 'l'], [27, 31, 'l'], [24, 26, 'r'], [26, 28, 'r'], [28, 30, 'r'], [30, 32, 'r'], [28, 32, 'r']];
const RC_COL = {l: '#64D2FF', r: '#FF9F0A', t: '#FFFFFF'};
function rcDrawPose(g, lm, X, Y, s = 1) {
  if (!lm) return;
  const vis = i => (lm[i]?.visibility ?? 1) > .5, P = i => [X(lm[i].x), Y(lm[i].y)];
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  const line = (a, b, c) => { g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 6 * s; g.stroke(); g.strokeStyle = c; g.lineWidth = 3.2 * s; g.stroke(); };
  for (const [a, b, k] of RC_SEG) if (vis(a) && vis(b)) line(P(a), P(b), RC_COL[k]);
  if (vis(11) && vis(12) && vis(0)) {
    const sh = [(X(lm[11].x) + X(lm[12].x)) / 2, (Y(lm[11].y) + Y(lm[12].y)) / 2], nz = P(0), e7 = vis(7), e8 = vis(8);
    // Le centre de la tête : entre les oreilles (de profil, l'oreille est au milieu du crâne) ; le rayon : de l'oreille au nez.
    const ear = e7 && e8 ? [(X(lm[7].x) + X(lm[8].x)) / 2, (Y(lm[7].y) + Y(lm[8].y)) / 2] : e7 ? P(7) : e8 ? P(8) : null, h = ear ? [ear[0] + (nz[0] - ear[0]) * .25, ear[1] + (nz[1] - ear[1]) * .25] : nz;
    const r = Math.max(7 * s, ear ? Math.hypot(nz[0] - ear[0], nz[1] - ear[1]) * 1.05 : Math.hypot(h[0] - sh[0], h[1] - sh[1]) * .32);
    line(sh, h, RC_COL.t);
    g.beginPath(); g.arc(h[0], h[1], r, 0, 7); g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 6 * s; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 3 * s; g.stroke();
  }
  for (const i of [13, 14, 15, 16, 25, 26, 27, 28, 23, 24, 11, 12]) if (vis(i)) { const [x, y] = P(i); g.beginPath(); g.arc(x, y, 3.4 * s, 0, 7); g.fillStyle = i % 2 ? RC_COL.l : RC_COL.r; g.fill(); }
  g.restore();
}
/* ---- one-speed.js ---- */
const SPD = {cal: null, tab: 'sum', raf: 0, drag: null};
const spdPct = (L, q) => { const s = L.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(q * (s.length - 1)))] : NaN; };
const spdSd = L => { const s = L.filter(Number.isFinite); if (s.length < 2) return NaN; const m = s.reduce((a, b) => a + b, 0) / s.length; return Math.sqrt(s.reduce((a, b) => a + (b - m) ** 2, 0) / (s.length - 1)); };
const spdKm = v => fx(v * 3.6, 1);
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
const RUN_SLED = 'sled';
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
const spdIntent0 = anaIntent;
anaIntent = function (kind, rows, coach) { const c = spdIntent0.apply(this, arguments); return kind === 'run' && !coach?.cue && (rows || []).some(r => r.k === 'align' || r.k === 'vloss') && !(rows || []).some(r => r.lvl === 'bad') ? 'Pousse derrière' : c; };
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
const spdRely0 = anaRely;
anaRely = function (v, Q, A, U) {
  const out = spdRely0.apply(this, arguments), R = out?.rel;
  if (!R || vKind(v) !== 'run' || vCam(v) !== 'side' || !U || U.useT / (+v.slow || 1) < .6) return out;
  const why = R.why.filter(x => !/n'est trouvée que sur/.test(x)); if (why.length === R.why.length) return out;
  const ok = !why.length || (why.length === 1 && out.view?.q === 'biais' && (out.rows || []).length >= 4);
  return {...out, rel: {...R, ok, why, tips: R.tips.filter(x => !/une seule personne/.test(x))}};
};
const spdMs = x => Number.isFinite(x) ? Math.round(x * 1000) + ' ms' : '–';
/* ---- one-bar.js ---- */
const BAR = {mark: null, busy: false}; ANA.showPath = true;
const barOf = v => v?.bar || null;
const BAR_OLY = ['clean', 'snatch', 'jerk', 'pull'];
const barNum = (x, d) => Number.isFinite(x) ? fx(x, d) : '–';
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
function barWin(src, vw, vh, N, hs) {
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', {willReadFrequently: true}), gray = new Float32Array(N * N), o = {x: 0, y: 0, hs, N};
  o.grab = (px, py) => { const side = N / hs, f = (src.videoWidth || src.width) / vw; o.x = px - side / 2; o.y = py - side / 2; g.fillStyle = '#000'; g.fillRect(0, 0, N, N);
    g.drawImage(src, o.x * f, o.y * f, side * f, side * f, 0, 0, N, N); const d = g.getImageData(0, 0, N, N).data; for (let i = 0; i < N * N; i++) gray[i] = .299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2]; };
  o.px = (x, y) => { if (x < 0 || y < 0 || x >= N - 1 || y >= N - 1) return 0; const x0 = x | 0, y0 = y | 0, fx_ = x - x0, fy = y - y0, i = y0 * N + x0;
    return gray[i] * (1 - fx_) * (1 - fy) + gray[i + 1] * fx_ * (1 - fy) + gray[i + N] * (1 - fx_) * fy + gray[i + N + 1] * fx_ * fy; };
  return o;
}
const barPeak = (a, b, c) => { const d = a - 2 * b + c; return d < 0 ? Math.max(-.5, Math.min(.5, .5 * (a - c) / d)) : 0; };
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
function barFit(a, w, i, half, dt) { const n = a.length; let lo = Math.max(0, i - half), hi = Math.min(n - 1, i + half);
  while (hi - lo < 2 * half && hi - lo < n - 1) { if (lo > 0) lo--; else hi++; }
  const sp = Math.max(i - lo, hi - i) + 1; let s0 = 0, s1 = 0, s2 = 0, s3 = 0, s4 = 0, t0 = 0, t1 = 0, t2 = 0;
  for (let j = lo; j <= hi; j++) { const t = j - i, c = w[j] * (1 - (Math.abs(t) / sp) ** 3) ** 3, tt = t * t; s0 += c; s1 += c * t; s2 += c * tt; s3 += c * tt * t; s4 += c * tt * tt; t0 += c * a[j]; t1 += c * a[j] * t; t2 += c * a[j] * tt; }
  const det = s0 * (s2 * s4 - s3 * s3) - s1 * (s1 * s4 - s3 * s2) + s2 * (s1 * s3 - s2 * s2); if (Math.abs(det) < 1e-12) return {v: a[i], d: 0, c: 0};
  const c0 = (t0 * (s2 * s4 - s3 * s3) - s1 * (t1 * s4 - s3 * t2) + s2 * (t1 * s3 - s2 * t2)) / det, c1 = (s0 * (t1 * s4 - t2 * s3) - t0 * (s1 * s4 - s3 * s2) + s2 * (s1 * t2 - t1 * s2)) / det,
    c2 = (s0 * (s2 * t2 - s3 * t1) - s1 * (s1 * t2 - s3 * t0) + t0 * (s1 * s3 - s2 * s2)) / det;
  return {v: c0, d: c1 / dt, c: 2 * c2 / (dt * dt)}; }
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
  // La vitesse lissée sur ± 0,1 s, après avoir enlevé les sauts d'une seule image (médiane sur 5 images) : c'est elle qui donne
  // la vitesse max de la muscu, le point dur et la courbe (image par image, le bruit du suivi la gonfle).
  const ryM = ry.map((_, i) => anMed(ry.slice(Math.max(0, i - 2), i + 3))), vS = F(ryM, Math.max(3, Math.round(.1 / dt)));
  return {L, t, dt, fs, ok, X: fx_.map(o => o.v), Y: fy.map(o => o.v), vx: vX.map(o => o.d), vy: vY.map(o => o.d), vs: vS.map(o => o.d), ax: aX.map(o => o.c), ay: aY.map(o => o.c), px: qx.map(o => o.v), py: qy.map(o => o.v),
    sz: L.map(p => p[5] || 1), oq: L.map(p => p[8] || B.q || 1), mpp: anMed(mpp), cam: big};
}
// Les montées de 15 cm ou plus : [bas, haut], la barre redescendant ensuite de 5 cm.
function barUps(K, s, e) { const y = i => K.Y[i] * 100, out = []; let lo = s, hi = s, up = false;
  for (let i = s + 1; i <= e; i++) { if (!up) { if (y(i) < y(lo)) lo = i; if (y(i) - y(lo) >= 15) { up = true; hi = i; } } else { if (y(i) > y(hi)) hi = i; if (y(hi) - y(i) >= 5) { out.push([lo, hi]); up = false; lo = i; } } }
  if (up) out.push([lo, hi]);
  return out; }
// Muscu (squat, soulevé, développé…) : la répétition entière. Vitesse moyenne = hauteur ÷ durée, comme un capteur de barre.
// Début de la montée : le bas, à 1 cm près. Fin : le retour à la hauteur de départ, à 1 cm près (squat, développé : le rebond
// des disques en haut, quand la barre fléchit, n'est pas compté) ; sans descente avant (soulevé du sol) : l'arrêt de la barre en haut.
// Début de la descente : le dernier instant à 2 cm du haut, dans les 3 s avant le bas (la sortie du rack n'est pas comptée).
function barReps(K, s, e) { const V = K.vs || K.vy, Y = K.Y, t = K.t; let prev = s;
  return barUps(K, s, e).map(([lo, hi]) => {
    const H = Y[hi] - Y[lo]; let a = lo; for (let i = lo; i < hi; i++) if (Y[i] <= Y[lo] + .01) a = i;
    const dm = Math.max(prev, lo - Math.round(3 / K.dt)); let yt = -Infinity; for (let i = dm; i <= lo; i++) yt = Math.max(yt, Y[i]);
    let d = lo; while (d > dm && Y[d - 1] < yt - .02) d--;
    const ecc = Y[d] - Y[lo] >= .8 * H; let b = a;
    if (ecc) while (b < hi && Y[b] < Y[d] - .01) b++;
    else { while (b < hi && Y[b] < Y[lo] + .8 * H) b++; while (b < hi && V[b + 1] > .05) b++; }
    let vp = 0; for (let i = a; i <= b; i++) vp = Math.max(vp, V[i]);
    let x0 = Infinity, x1 = -Infinity; for (let i = ecc ? d : a; i <= b; i++) { x0 = Math.min(x0, K.X[i]); x1 = Math.max(x1, K.X[i]); }
    prev = b;
    return {a, b, lo, d: ecc ? d : a, h: Y[b] - Y[lo], vp, vm: b > a ? (Y[b] - Y[a]) / (t[b] - t[a]) : 0, dx: x1 - x0, de: ecc ? t[lo] - t[d] : 0, as: t[b] - t[a]}; }); }
// Haltérophilie : la montée « utile » (comme les capteurs de barre) : de part et d'autre de la vitesse max, tant que la barre monte à plus de 10 % de celle-ci.
function barRises(K, s, e) { const y = i => K.Y[i] * 100;
  return barUps(K, s, e).map(([a0, b0]) => { let ip = a0; for (let i = a0; i <= b0; i++) if (K.vy[i] > K.vy[ip]) ip = i; const vp = Math.max(0, K.vy[ip]);
    let a = ip, b = ip; while (a > a0 && K.vy[a - 1] > vp * .1) a--; while (b < b0 && K.vy[b + 1] > vp * .1) b++;
    return {a, b, h: (y(b0) - y(a0)) / 100, vp, vm: b > a ? (K.Y[b] - K.Y[a]) / (K.t[b] - K.t[a]) : 0}; }); }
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
  const segs = barSegs(K, ex), si = Math.max(0, Math.min(segs.length - 1, sel || 0)), {s, e} = segs[si], isO = BAR_OLY.includes(ex), R = isO ? barRises(K, s, e) : barReps(K, s, e), oly = isO && R.length;
  const dir = facing || 1, st = {segs: segs.map(g => [g.s, g.e, +K.t[g.s].toFixed(2)]), sel: si, s, e, facing: !!facing, oly: !!oly, unsure: K.ok.slice(s, e + 1).filter(k => !k).length, fs: K.fs};
  const r2 = x => +(+x).toFixed(2);
  st.reps = R.map(r => ({h: +r.h.toFixed(3), vm: +r.vm.toFixed(3), vp: +r.vp.toFixed(3), a: r.a, b: r.b, ...(isO ? {} : {lo: r.lo, d: r.d, dx: +r.dx.toFixed(3), de: r2(r.de), as: r2(r.as), t0: r2(K.t[r.d]), tl: r2(K.t[r.lo]), ta: r2(K.t[r.a]), tb: r2(K.t[r.b])})}));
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
    Object.assign(st, {h: R.length ? Math.max(...R.map(r => r.h)) : Math.max(...Ys) - Math.min(...Ys), range: R.length ? Math.max(...R.map(r => r.dx)) : Math.max(...Xs) - Math.min(...Xs), vmax: R.length ? Math.max(...R.map(r => r.vp)) : Math.max(...(K.vs || K.vy).slice(s, e + 1)), vbest: best,
      loss: R.length >= 3 && best > 0 ? (best - R.at(-1).vm) / best : null}); }
  return st;
}
function barRadius(src, vw, vh, c, r0) {
  const hs = Math.min(1.5, 120 / r0), N = Math.ceil(r0 * 1.45 * 2 * hs) + 8, win = barWin(src, vw, vh, N, hs), NA = 96, R0 = r0 * hs, L = [];
  win.grab(c.x, c.y); const cx = (c.x - win.x) * hs, cy = (c.y - win.y) * hs;
  for (let rho = R0 * .7; rho <= R0 * 1.35; rho += .5) { let m = 0, k = 0; for (let a = 0; a < NA; a++) { const ux = Math.cos(a / NA * 2 * Math.PI) * c.q, uy = Math.sin(a / NA * 2 * Math.PI), v = Math.abs(win.px(cx + ux * (rho + 1), cy + uy * (rho + 1)) - win.px(cx + ux * (rho - 1), cy + uy * (rho - 1))); if (v) { m += v; k++; } } L.push([rho, k ? m / k : 0]); }
  const mx = Math.max(...L.map(x => x[1])); for (let i = L.length - 2; i > 0; i--) if (L[i][1] >= mx * .6 && L[i][1] >= L[i - 1][1] && L[i][1] >= L[i + 1][1]) return (L[i][0] + barPeak(L[i - 1][1], L[i][1], L[i + 1][1]) * .5) / hs;
  return r0; }
function barSettle(src, vw, vh, init) {
  const c = barCenter(src, vw, vh, init); let x = c.x, y = c.y, r = barRadius(src, vw, vh, c, init.r), q = c.q;
  const e = barRim(src, vw, vh, r).fit({cx: x, cy: y, rx: r * q, ry: r}); if (e) { x = e.cx; y = e.cy; r = e.ry; q = e.rx / e.ry; }
  return {...init, x, y, r, q, k: 1, rim: !!e};
}
function barFacing(P) { if (!P?.F) return 0; const d = P.F.filter(f => f.p && f.p[0][2] > .5).map(f => f.p[0][0] - ((f.p[7][2] > f.p[8][2] ? f.p[7] : f.p[8])[0])); if (!d.length) return 0; const m = anMed(d); return Math.abs(m) > 2 ? Math.sign(m) : 0; }
function barRows(v, B) {
  const s = B.st, R = (v.an?.rows || []).filter(r => !['bardev', 'vbar', 'hbar', 'barfwd', 'bdrop', 'bloop', 'vloss'].includes(r.k) && !(r.k === 'tempo' && s && !s.oly && s.reps?.length)); if (!s) return R;
  const cm = x => Math.round(x * 100);
  if (s.oly) { const sn = v.ex === 'snatch', jk = v.ex === 'jerk';
    R.push(anRow('vbar', 'Vitesse max de la barre', s.vmax, `${fx(s.vmax, 2)} m/s`, sn ? anLv(s.vmax, 1.8, 1.55, true) : jk ? anLv(s.vmax, 1.5, 1.3, true) : anLv(s.vmax, 1.45, 1.25, true), sn ? '1,8 à 2,1 m/s à l\'arraché (meilleurs)' : jk ? '1,5 à 1,9 m/s à l\'impulsion du jeté' : '1,45 à 1,8 m/s à l\'épaulé'));
    R.push(anRow('hbar', 'Hauteur de la barre au plus haut', s.h, `${cm(s.h)} cm de montée`, 'good', 'selon ta taille et le mouvement'));
    if (s.drop && !jk) R.push(anRow('bdrop', 'Descente sous la barre', s.drop, `${cm(s.drop)} cm`, anLv(cm(s.drop), sn ? 15 : 18, sn ? 22 : 25), 'peu : tu passes vite dessous (Gourgoulis 2002, Stone 1998)'));
    if (s.facing) { R.push(anRow('bardev', 'Barre qui part devant', s.fwd, `${cm(s.fwd)} cm devant sa ligne de départ`, anLv(cm(s.fwd), 3, 8), 'jamais devant la ligne de départ (Garhammer : la barre recule vers l\'athlète)'));
      R.push(anRow('barfwd', 'Recul vers toi au 2e tirage', s.back, `${cm(s.back)} cm`, cm(s.back) <= 15 ? 'good' : cm(s.back) <= 22 ? 'warn' : 'bad', '5 à 15 cm vers l\'athlète, sans boucle trop large')); }
    else R.push(anRow('bloop', 'Courbe de la barre en haut du tirage', s.loop, `${cm(s.loop)} cm d'avant en arrière`, anLv(cm(s.loop), 12, 18), 'une courbe en S serrée : 12 cm au plus')); }
  else { R.push(anRow('bardev', 'Écart avant-arrière de la barre', s.range, `${cm(s.range)} cm d'un bout à l'autre${s.reps?.length > 1 ? ' (la pire répétition)' : ''}`, anLv(cm(s.range), 8, 15), 'barre au-dessus du milieu du pied : 8 cm au plus'));
    if (s.reps?.length && s.reps[0].as != null) { const m = k => s.reps.reduce((x, r) => x + (r[k] || 0), 0) / s.reps.length;
      R.push(anRow('tempo', 'Tempo moyen (barre)', m('as'), `descente ${fx(m('de'), 1)} s · montée ${fx(m('as'), 2)} s`, 'good', 'montée la plus rapide possible')); }
    if (s.loss != null) R.push(anRow('vloss', 'Perte de vitesse dans la série', s.loss, `${Math.round(s.loss * 100)} % entre ta meilleure et ta dernière`, anLv(s.loss * 100, 20, 30), '20 % au plus pour la vitesse et les sauts (Pareja-Blanco 2017)')); }
  return R.filter(Boolean);
}
Object.assign(AN_IMP, {vbar: 8, bardev: 8, barfwd: 7, bdrop: 6, bloop: 6, vloss: 6, hbar: 3});
  return {IO, vdbGet, vdbPut, vdbDel, vidMeta, vidDayOf, vidHour, anaPose, anaCompute, anaIntent, anaSmooth, anaFrameAt, AXE_CUE, K_AXE, AN_SIDE, AN_IMP, anImp, anCue, LIFT_EX, OLY, BAR_OLY, anSeek, anVidEl, anMed, anMean, anDist, anA3, vCam, vKind, barSettle, barTrack, barKin, barStats, barRows, barFacing, barSegs, rcDrawPose, RC_SEG, RC_COL, rcPoseLoad, spdCalc, spdGround, spdMain, spdSled, anaUsable, anaRely};
})();
