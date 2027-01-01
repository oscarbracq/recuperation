/* ================= Ta course de 0 à 100 m, et les deux côtés de la vidéo (v265) =================
   Oscar : « ma manière de sprinter au global […] du bloc jusqu'à 10 mètres, de 10 à 20 […] jusqu'à 100 mètres », « les images dans l'espace qui sont
   superposées », « en dessous tu vois une ligne qui est verte ou rouge », « juste au-dessus » des points forts et des points faibles.
   · Une case = 10 m. Chaque case prend sa meilleure vidéo : celle filmée à cet endroit, sinon celle de la même partie de course, dessinée pâle et dite
     comme telle. Rien ne se devine : sans vidéo de cette partie, la case reste vide.
   · Le corps a la même taille partout (la jambe sert de mesure), le même sol, et les jambes alternent d'une vidéo à l'autre : pas de saut entre deux cases.
   · La ligne : les repères de cette partie de course, pesés par ce qu'ils font gagner (VS_GAIN). Vert, orange, rouge ; gris sans vidéo.
   v266, ses mots : « par défaut sur le bonhomme bâton, la moyenne des dernières courses », « l'image peut pas être changée », « premier appui, deuxième
   appui », « le 0, 20, 40, 60 en dessous attaché […] quand je défile, je suis dans le vert ou dans le rouge ».
   · Bonhomme : la moyenne de ses 5 dernières vidéos de chaque case. On moyenne les angles et les longueurs, pas les points (sinon les jambes raccourcissent).
     Une vidéo compte une fois, qu'elle ait 3 ou 7 appuis. Au départ, l'appui 1 avec les appuis 1 ; après, le gauche avec les gauches.
   · Images : sa vraie dernière vidéo de chaque case, tous ses appuis, numérotés dans l'ordre du passage. Pas filmé là : la case reste vide.
   · La ligne de couleur et les mètres défilent avec le corps ; la case sous les yeux est celle dont on lit les points.
   · settings/app.chr2 = 'im' ou rien (bonhomme). Les découpes sont gardées dans la réserve du téléphone, une fois pour toutes. */
var CRO = {i: null, job: 0, sig: '', D: null, X: null, busy: false, sc: 0, no: new Set(), img: new Map()}, CRO_LAST = 5, SDV = {k: 'run', all: false};
var CRO_PH = ['depart', 'acc', 'acc', 'vmax', 'vmax', 'vmax', 'fin', 'fin', 'fin', 'fin'], CRO_N = {depart: 'Départ', acc: 'Accélération', vmax: 'Vitesse max', fin: 'Fin de course'}, CRO_AT = {depart: [0, 10], acc: [10, 20], vmax: [40, 50]};
var CRO_GO = '#30D158', CRO_MID = '#FF9F0A', CRO_NO = '#FF453A';
function chrMeter(s) { const m = /^([\d.,]+) m$/.exec(s || ''); return m ? +m[1].replace(',', '.') : null; }
// Les mètres filmés : dits par le bloc de la séance (ou choisis au moment de filmer) ; sinon seulement la partie de course.
function chrZone(v) {
  const ph = flmPh(v); if (ph === 'depart') return {z: [0, 10], sure: true}; if (ph === 'sled' || !CRO_AT[ph]) return null;
  const Z = s => { if (!s) return null; if (s.fin) return s.dist >= 80 ? [s.dist - 15, s.dist - 5] : null; const a = chrMeter(s.a), b = chrMeter(s.b); return a != null && b != null && b > a && !/^Lancé/.test(s.lb) && s.ph === ph ? [a, b] : null; };
  if (Array.isArray(v.zn) && v.zn[1] > v.zn[0]) return {z: v.zn, sure: true};
  if (v.ses?.id) { const l = vsSes(v.ses.id), it = l?.items?.[v.ses.i], s = it ? flmSpec(it) : l ? flmBlocks(l.items, l.id).find(x => x.lb === v.ses.n) : null, D = +(it?.tg?.dist || it?.reps?.[0]?.dist || (/(\d+) m/.exec(s?.lb || '') || [])[1]) || 0, z = Z(s && {...s, dist: D}); if (z) return {z, sure: true}; }
  return {z: CRO_AT[ph], sure: false};
}
// Un écart plus petit que la précision de la mesure n'est ni un défaut ni une qualité (4,39 pas/s pour 4,40).
function chrNear(v, r) { return r.k === 'fq' && r.lvl !== 'good' && +r.v > .98 * (v.an.ph === 'vmax' ? 4.4 : 4); }
function chrRows(v) { return TV.rows(v).filter(r => !chrNear(v, r) && r.lvl !== 'none' && !['tempo', 'fly', 'set'].includes(r.k) && TV.sure(v, r)); }
function chrScore(v) { let a = 0, b = 0; for (const r of chrRows(v)) { const g = VS_GAIN[r.k] || 1; b += g; a += g * (r.lvl === 'good' ? 1 : r.lvl === 'warn' ? .5 : 0); } return b ? a / b : null; }
function chrOk(v) { return v.kind !== 'lift' && v.an?.rows?.length && !TV.old(v) && !(v.an.rel && !v.an.rel.ok) && !v.an.sled; }
// Les 10 cases. L : les vidéos de la case, la plus récente d'abord. q : 2 filmé là, 1 même partie de course (bonhomme seulement) ; 0 : rien.
var chrT = t => window.tnrEn?.(t) || t;
var chrIm = () => S.app?.chr2 === 'im';
function chrBoxes() {
  const im = chrIm(), V = TV.list().filter(chrOk).map(v => ({v, z: chrZone(v)})).filter(x => x.z).sort((a, b) => String(b.v.d).localeCompare(String(a.v.d)) || (b.v.taken || 0) - (a.v.taken || 0));
  return CRO_PH.map((ph, i) => { const c = 10 * i + 5, on = V.filter(x => x.z.z[0] < c + 1 && x.z.z[1] > c - 1), sr = on.filter(x => x.z.sure), has = A => { const Q = A.filter(x => !CRO.no.has(x.v.id)); return Q.length ? Q : A; }, e = im ? has(sr.length && has(sr).some(x => !CRO.no.has(x.v.id)) ? sr : on).slice(0, 1) : has(on).slice(0, CRO_LAST), n = e.length || im || ph === 'fin' ? [] : has(V.filter(x => flmPh(x.v) === ph)).slice(0, CRO_LAST), X = e.length ? e : n, sc = X.map(x => chrScore(x.v)).filter(x => x != null);
    return {i, ph, L: X.map(x => x.v), v: X[0]?.v || null, z: X.map(x => x.z), q: e.length ? 2 : n.length ? 1 : 0, sure: e.length > 0 && e.every(x => x.z.sure), s: sc.length ? sc.reduce((a, b) => a + b, 0) / sc.length : null}; });
}
function chrCol(s) { const h = (a, b, t) => { const p = c => [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16)), A = p(a), B = p(b); return `rgb(${A.map((x, k) => Math.round(x + (B[k] - x) * t)).join(',')})`; }; return s >= .85 ? CRO_GO : s >= .6 ? h(CRO_MID, CRO_GO, (s - .6) / .25) : s >= .35 ? h(CRO_NO, CRO_MID, (s - .35) / .25) : CRO_NO; }
function chrWord(s) { return s >= .85 ? 'bien' : s >= .65 ? 'assez bien' : s >= .35 ? 'à travailler' : 'à corriger'; }

/* ---------- la page ---------- */
function chrHtml() {
  if (!TV.list().some(chrOk)) return ''; const B = chrBoxes(), on = B.filter(b => b.v); if (!on.length) return ''; clearTimeout(CRO.tm); CRO.tm = setTimeout(chrFill, 40);
  if (CRO.i == null || !B[CRO.i]) CRO.i = on[0].i; const im = chrIm();
  return `<div class="card chr"><div class="cht"><h3>Ta course, 0 à 100 m</h3><div class="seg chs" role="group" aria-label="Bonhomme ou images"><button type="button" data-chm="bon" aria-pressed="${!im}">Bonhomme</button><button type="button" data-chm="im" aria-pressed="${im}">Images</button></div></div>
    <div class="chw" data-noswipe><div class="chin"><canvas data-chr></canvas><div class="chl">${B.map((x, i) => `<button type="button" data-chi="${i}" aria-pressed="${i === CRO.i}" aria-label="${10 * i} à ${10 * i + 10} m, ${x.s == null ? 'pas filmé' : chrWord(x.s)}"></button>`).join('')}</div></div></div>
    ${chrBox(B[CRO.i])}</div>`;
}
// Ce qu'on lit sous la course : la case où il est.
function chrBox(b) {
  const im = chrIm(), P = b.L.length ? vsPoint(null, b.L) : null, n = b.L.length, it = (x, ok) => { const M = b.L.filter(v => v.an.ph === x.ph).map(v => TV.rows(v).find(r => r.k === x.k && (r.lvl === 'good') === ok && r.lvl !== 'none')).filter(r => r && Number.isFinite(+r.v)), r = M.length > 1 && x.k !== 'sym' ? {...x.r, v: M.reduce((a, q) => a + +q.v, 0) / M.length} : x.r, s = TV.say(b.L.find(v => v.id === x.id), r);
    return `<button type="button" class="chd ${ok ? 'ok' : 'no'}" data-vdf="${esc(x.id)}|${x.k}"><span><b>${esc(s.t)}</b><small>${esc(s.me)}${x.of > 1 ? ` · vu ${x.c} fois sur ${x.of}` : ''}</small></span>${ICON.chev}</button>`; };
  const how = !n ? (b.ph === 'fin' ? 'Filme la fin d\'un 80, 100 ou 120 m.' : 'Pas encore filmé.') : im ? `Vidéo du ${fmtShort(b.v.d).replace(/\.$/, '')}.` : b.q === 1 ? 'Pas filmé ici : repris de tes vidéos les plus proches.' : n > 1 ? `Moyenne de tes ${n} dernières vidéos.` : 'Une seule vidéo pour l\'instant.';
  return `<div class="chb"><p><b>${10 * b.i} à ${10 * b.i + 10} m</b><span>${CRO_N[b.ph]}</span>${b.s != null ? `<em style="color:${chrCol(b.s)}">${cap(chrWord(b.s))}</em>` : ''}</p><small>${how}${b.q === 2 && !b.sure ? ' Placé d\'après ta posture, pas au mètre près.' : ''}</small>${P ? P.bad.slice(0, 3).map(x => it(x, false)).join('') + P.good.slice(0, P.bad.length ? 1 : 3).map(x => it(x, true)).join('') : ''}</div>`;
}
var CRO_KID = [[7, 0], [8, 0], [0, 0], [13, 11], [14, 12], [15, 13], [16, 14], [25, 23], [26, 24], [27, 25], [28, 26], [29, 27], [30, 28], [31, 27], [32, 28]];
var CRO_SW = p => { const q = p.slice(); for (const a of [7, 11, 13, 15, 23, 25, 27, 29, 31]) { q[a] = p[a + 1]; q[a + 1] = p[a]; } return q; };
// La moyenne de plusieurs positions [points, poids] : chaque os garde sa longueur moyenne et prend sa direction moyenne. Le pied d'appui revient au sol.
function chrMean(A, s) {
  if (A.length === 1) return A[0][0]; const W = A.reduce((a, x) => a + x[1], 0), av = f => A.reduce((a, [p, w]) => a + w * f(p), 0) / W, mid = (p, a, b) => [(p[a][0] + p[b][0]) / 2, (p[a][1] + p[b][1]) / 2], o = A[0][0].map(z => z.slice());
  const bone = (F, G) => { let x = 0, y = 0, l = 0; for (const [p, w] of A) { const a = F(p), b = G(p), dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1e-6; x += w * dx / n; y += w * dy / n; l += w * n; } const n = Math.hypot(x, y) || 1; return [x / n * l / W, y / n * l / W]; };
  const H = p => mid(p, 23, 24), S = p => mid(p, 11, 12), h = [av(p => H(p)[0]), av(p => H(p)[1])], t = bone(H, S), sh = [h[0] + t[0], h[1] + t[1]];
  for (const j of [23, 24]) o[j] = [h[0] + av(p => p[j][0] - H(p)[0]), h[1] + av(p => p[j][1] - H(p)[1])]; for (const j of [11, 12]) o[j] = [sh[0] + av(p => p[j][0] - S(p)[0]), sh[1] + av(p => p[j][1] - S(p)[1])];
  for (const [j, k] of CRO_KID) { const d = k ? bone(p => p[k], p => p[j]) : bone(S, p => p[j]), a = k ? o[k] : sh; o[j] = [a[0] + d[0], a[1] + d[1]]; }
  const F = s === 'D' ? [30, 32] : [29, 31], low = p => Math.max(p[F[0]][1], p[F[1]][1]), dy = av(low) - low(o); return o.map(z => [z[0], z[1] + dy]);
}
// Les appuis d'une vidéo, dans l'ordre : {n, s, td, off}. a, b : la part du passage qui tombe dans la case.
function chrSteps(C, z, i) {
  const m = new Map(); for (const x of C.L) if (x.n >= 0) { const o = m.get(x.n) || {n: x.n, s: x.s}; o[x.k] = x; m.set(x.n, o); } const L = [...m.values()].sort((a, b) => a.n - b.n), N = C.N || L.length, w = z.z[1] - z.z[0]; if (!z.sure || w <= 10) return L;
  const R = L.filter(o => Math.min(9, Math.floor((z.z[0] + (o.n + .5) / N * w) / 10)) === i); return R.length ? R : L;
}
// v266, ses mots : « mon corps se balance d'un sens et après de l'autre […] s'il y a une transition entre deux vidéos différentes ». Toujours un appui d'un côté puis
// l'autre, bras compris. On compare ce qui se VOIT : filmé de l'autre côté puis retourné, un appui gauche ressemble à un appui droit. Un appui qui casserait
// l'alternance est sauté, jamais retourné : l'image reste la vraie. Au départ, le numéro est le vrai ; après, il compte les appuis montrés de cette vidéo.
function chrAlt(D) {
  if (!chrIm()) return D; let last = '', vid = '', n = 0;
  for (const b of D) { const A = b.A || (b.A = b.P), out = [], G = []; for (const p of A) { if (p.bad) continue; if (p.k === 'set' || p.k === 'exit') { out.push(p); continue; } const o = G.at(-1); if (o?.n === p.n) o.L.push(p); else G.push({n: p.n, see: p.see, v: p.v.id, L: [p]}); }
    for (const o of G) { if (o.see === last) continue; last = o.see; if (o.v !== vid) { vid = o.v; n = 0; } n++; for (const p of o.L) { p.lab = b.i === 0 ? p.n : n - 1; out.push(p); } } b.P = out; }
  return D;
}
async function chrData(B) {
  const C = {}; for (const id of new Set(B.flatMap(b => b.L.map(v => v.id)))) C[id] = await TV.cuts(TV.list().find(v => v.id === id)); const im = chrIm(); let last = 'D';
  return B.map(b => {
    const X = b.L.map((v, k) => ({v, C: C[v.id], z: b.z[k]})).filter(x => x.C?.L?.length); b = {...b, no: b.L.filter(v => !C[v.id]?.L?.length).map(v => v.id)}; if (!X.length) return {...b, P: []}; const P = [];
    if (im) { const {v, C: c, z} = X[0], put = (x, lab) => P.push({...x, v, see: (c.dir < 0) === (x.s === 'G') ? 'D' : 'G', id: `${v.id}|${v.an?.at || ''}|${x.i}|${x.k}`, lab}); if (b.i === 0) for (const x of c.L) if (x.k === 'set' || x.k === 'exit') put(x, x.k === 'set' ? 'Prêt' : 'Sortie'); for (const o of chrSteps(c, z, b.i)) for (const k of ['td', 'off']) if (o[k]) put(o[k], o.n); return {...b, P}; }
    const T = X.map(x => chrSteps(x.C, x.z, b.i)), mean = (sel, k, s) => { const A = []; T.forEach(L => { const M = L.filter(sel).map(o => o[k] && [o[k].p, o.s]).filter(Boolean); for (const [p, q] of M) A.push([q === s ? p : CRO_SW(p), 1 / M.length]); }); return A.length ? {k, s, p: chrMean(A, s), m: A.length} : null; };
    if (b.i === 0) { const ot = s => s === 'G' ? 'D' : 'G', V = T.flatMap(L => L.map(o => o.n % 2 ? ot(o.s) : o.s)), s0 = V.filter(x => x === 'G').length * 2 >= V.length ? 'G' : 'D';
      // Prêt et sortie : la même jambe devant pour toutes les vidéos de la moyenne.
      for (const k of ['set', 'exit']) { const A = X.map((x, j) => { const q = x.C.L.find(z => z.k === k), o = T[j][0], f = o && (o.n % 2 ? ot(o.s) : o.s); return q && [f && f !== s0 ? CRO_SW(q.p) : q.p, 1]; }).filter(Boolean); if (A.length) P.push({k, s: '', p: chrMean(A, ''), lab: k === 'set' ? 'Prêt' : 'Sortie'}); }
      const N = Math.min(8, Math.max(...T.map(L => L.length ? L.at(-1).n + 1 : 0))); for (let n = 0; n < N; n++) { if (!T.some(L => L.some(o => o.n === n))) continue; const s = n % 2 ? ot(s0) : s0; for (const k of ['td', 'off']) { const x = mean(o => o.n === n, k, s); if (x) P.push({...x, lab: n}); } last = s; } }
    else for (let j = 0; j < 2; j++) { const s = last === 'G' ? 'D' : 'G', own = T.some(L => L.some(o => o.s === s)); for (const k of ['td', 'off']) { const x = mean(own ? o => o.s === s : () => true, k, s); if (x) P.push({...x, lab: s}); } last = s; }
    return {...b, P}; });
}
var CRO_LEG = 52, CRO_GY = 142, CRO_H = 206;
var chrW = p => p.k === 'set' ? 2.1 : p.k === 'exit' ? 1.95 : p.k === 'td' ? 1.3 : 1.42;
function chrLab(l) { return l === 'G' ? 'Appui gauche' : l === 'D' ? 'Appui droit' : typeof l === 'number' ? (l ? `${l + 1}e appui` : '1er appui') : l; }
function chrDraw() {
  const cv = document.querySelector('canvas[data-chr]'), D = CRO.D; if (!cv || !D) return; const im = chrIm(), L = CRO_LEG, X = []; let x = 0;
  for (const b of D) { const w = b.P.length ? Math.max(120, b.P.reduce((a, p) => a + chrW(p), 0) * L + 16) : 120; X.push([x, w]); x += w; } CRO.X = X; const dpr = Math.min(2, devicePixelRatio || 1, 15000 / x);
  cv.width = Math.round(x * dpr); cv.height = CRO_H * dpr; cv.style.width = x + 'px'; cv.style.height = CRO_H + 'px'; const bt = document.querySelectorAll('.chl [data-chi]'); X.forEach(([, w], i) => { if (bt[i]) bt[i].style.width = w + 'px'; });
  const g = cv.getContext('2d'); g.scale(dpr, dpr); const cs = getComputedStyle(cv), fg = cs.color, f2 = cs.getPropertyValue('--fg2') || '#999', F = (w, z) => { g.font = `${w} ${z}px system-ui,-apple-system,Roboto,sans-serif`; }, y0 = CRO_GY + 1, col = b => b?.s != null ? chrCol(b.s) : null;
  // La piste : la couleur glisse d'une case à l'autre ; pointillés quand rien n'est filmé.
  D.forEach((b, i) => { const [a, w] = X[i], c = col(b); g.textAlign = 'center';
    if (c) { const G = g.createLinearGradient(a, 0, a + w, 0), mx = o => { const q = col(o); if (!q) return c; const n = s => s[0] === '#' ? [1, 3, 5].map(k => parseInt(s.slice(k, k + 2), 16)) : s.match(/\d+/g).map(Number), A = n(c), B = n(q); return `rgb(${A.map((z, k) => Math.round((z + B[k]) / 2)).join(',')})`; }; G.addColorStop(0, mx(D[i - 1])); G.addColorStop(.2, c); G.addColorStop(.8, c); G.addColorStop(1, mx(D[i + 1])); g.fillStyle = G; g.globalAlpha = b.q === 2 ? 1 : .4; g.fillRect(a, y0, w + .5, 12); g.globalAlpha = 1; }
    else { g.strokeStyle = f2; g.globalAlpha = .6; g.lineWidth = 3; g.setLineDash([4, 7]); g.beginPath(); g.moveTo(a + 4, y0 + 6); g.lineTo(a + w - 4, y0 + 6); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
    if (!b.P.length) { g.fillStyle = f2; F(600, 13); g.fillText(chrT(b.v ? 'Vidéo absente' : 'Pas filmé'), a + w / 2, CRO_GY - 48); } });
  // Les mètres, posés sur la piste.
  for (let i = 0; i <= 10; i++) { const a = i < 10 ? X[i][0] : x; g.fillStyle = fg; g.fillRect(clamp(a - 1, 0, x - 2), y0 - 3, 2, 20); g.textAlign = i === 0 ? 'left' : i === 10 ? 'right' : 'center'; F(700, 14); g.fillText(10 * i + ' m', clamp(a, 2, x - 2), y0 + 56); }
  D.forEach((b, i) => { const [a, w] = X[i], sum = b.P.reduce((z, p) => z + chrW(p), 0) * L; let q = a + (w - sum) / 2; const N = []; for (const p of b.P) { const pw = chrW(p) * L, hx = q + pw * (p.k === 'set' ? .42 : p.k === 'exit' ? .45 : p.k === 'td' ? .5 : .54), n = N.at(-1); if (n && n.l === p.lab) n.b = q + pw; else N.push({l: p.lab, a: q, b: q + pw}); q += pw; g.globalAlpha = b.q === 2 ? 1 : .5; const I = im && CRO.img.get(p.id);
      if (I) { g.save(); g.translate(hx, CRO_GY); g.imageSmoothingQuality = 'high'; g.shadowColor = 'rgba(255,255,255,.4)'; g.shadowBlur = dpr; g.drawImage(I.b, I.x0 * L, I.y0 * L, I.w * L, I.w * L); g.restore(); } else if (!im || !CRO.full) { if (im) g.globalAlpha = .3; chrMan(g, p, hx, CRO_GY, L, fg); } } g.globalAlpha = 1;
    F(600, 12); g.fillStyle = f2; g.textAlign = 'center'; for (const n of N) g.fillText(chrT(chrLab(n.l)), (n.a + n.b) / 2, y0 + 32); });
}
// Le bonhomme : gauche et droite gardent leurs couleurs, comme sur la vidéo.
function chrMan(g, p, hx, gy, L, fg) {
  const q = j => [hx + p.p[j][0] * L, gy + p.p[j][1] * L], m = (a, b) => { const A = q(a), B = q(b); return [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; }, ln = (P, c, w) => { g.beginPath(); P.forEach((z, i) => i ? g.lineTo(...z) : g.moveTo(...z)); g.strokeStyle = c; g.lineWidth = w; g.stroke(); }; g.lineCap = g.lineJoin = 'round'; const h = m(23, 24), s = m(11, 12), hd = m(7, 8), A = g.globalAlpha;
  const side = o => { const c = o ? '#FF9F0A' : '#5AC8FA'; ln([h, q(25 + o), q(27 + o), q(31 + o)], c, 3.6); g.globalAlpha = A * .75; ln([s, q(13 + o), q(15 + o)], c, 2.4); g.globalAlpha = A; }; side(1); side(0); ln([h, s], fg, 4); g.beginPath(); g.arc(hd[0], hd[1], .165 * L, 0, 7); g.strokeStyle = fg; g.lineWidth = 2.6; g.stroke();
}
// En défilant : la case sous les yeux. Tout à gauche c'est 0 m, tout à droite 100 m.
function chrAt() { const w = document.querySelector('.chw'), X = CRO.X; if (!w || !X) return null; const t = X[9][0] + X[9][1], m = t - w.clientWidth; if (m <= 0) return null; const x = Math.max(0, Math.min(1, w.scrollLeft / m)) * t; const i = X.findIndex(([a, l]) => x < a + l); return i < 0 ? 9 : i; }
async function chrFill() {
  const cv = document.querySelector('canvas[data-chr]'); if (!cv) return; const wr = cv.closest('.chw'); if (!wr._on) { wr._on = 1; wr.addEventListener('scroll', () => { CRO.sc = wr.scrollLeft; if (Date.now() < (CRO.lk || 0) || CRO.rf) return; CRO.rf = requestAnimationFrame(() => { CRO.rf = 0; const i = chrAt(); if (i != null) chrGo(i, true); }); }, {passive: true}); }
  const key = B => (chrIm() ? 'im' : 'bon') + B.map(b => b.L.map(v => v.id + (v.an?.at || '')).join('+') || '-').join(); let B = chrBoxes(), sig = key(B);
  if (CRO.D && CRO.sig === sig) { CRO.D.forEach((b, i) => { b.s = B[i].s; }); chrDraw(); CRO.lk = Date.now() + 120; wr.scrollLeft = CRO.sc; if (CRO.busy || CRO.full) return; } else CRO.D && CRO.mode === chrIm() && chrDraw();
  const job = ++CRO.job; CRO.sig = sig; CRO.busy = true; CRO.full = false; const first = !CRO.D || CRO.mode !== chrIm(); CRO.mode = chrIm();
  try { let D = await chrData(B); if (job !== CRO.job) return;
    // Une vidéo sans ses images sur ce téléphone laisse la place aux autres.
    for (let k = 0; k < 6; k++) { const no = [...new Set(D.flatMap(b => b.no))].filter(id => !CRO.no.has(id)); if (!no.length) break; no.forEach(id => CRO.no.add(id)); B = chrBoxes(); CRO.sig = key(B); D = await chrData(B); if (job !== CRO.job) return; if (!B[CRO.i]?.v) CRO.i = B.find(b => b.v).i; }
    CRO.D = chrAlt(D); chrDraw(); chrTop(); if (first) chrSee(); else { CRO.lk = Date.now() + 120; wr.scrollLeft = CRO.sc; }
    // Les découpes, une par une : le bonhomme tient la place pendant ce temps. Rien n'est lancé pendant une analyse.
    if (chrIm()) { const need = {}; for (const b of D) for (const p of b.P) if (!CRO.img.has(p.id)) (need[p.v.id] ||= {v: p.v, L: []}).L.push(p);
      for (const {v, L} of Object.values(need)) { if (VS.on) break; const U = [...new Map(L.map(p => [p.id, p])).values()]; await TV.cut(v, U, async (p, bl) => { try { CRO.img.set(p.id, {b: await createImageBitmap(bl), x0: p.x0, y0: p.y0, w: p.w}); } catch (e) {} if (job === CRO.job) chrDraw(); return job === CRO.job && !VS.on; }); if (job !== CRO.job) return; } } CRO.full = !VS.on; if (chrIm() && CRO.full) { D.forEach(b => (b.A || []).forEach(p => { p.bad = !CRO.img.has(p.id); })); chrAlt(D); chrDraw(); }
  } catch (e) { console.error(e); } finally { if (job === CRO.job) CRO.busy = false; }
}
function chrSee(soft) { const w = document.querySelector('.chw'), X = CRO.X; if (!w || !X?.[CRO.i]) return; const t = X[9][0] + X[9][1], [a, l] = X[CRO.i], x = CRO.i === 0 ? 0 : a + l / 2, s = x / t * Math.max(0, t - w.clientWidth); CRO.lk = Date.now() + (soft ? 700 : 120); if (soft && !matchMedia('(prefers-reduced-motion:reduce)').matches) w.scrollTo({left: s, behavior: 'smooth'}); else w.scrollLeft = s; CRO.sc = s; }
function chrGo(i, stay) { if (CRO.i === i) return; oneHap(8); CRO.i = i; chrTop(); if (!stay) chrSee(true); }
function chrTop() { const c = document.querySelector('.card.chr'), b = c && chrBoxes()[CRO.i]; if (!b) return; c.querySelectorAll('[data-chi]').forEach((x, i) => x.setAttribute('aria-pressed', i === CRO.i)); const t = document.createElement('template'); t.innerHTML = chrBox(b); c.querySelector('.chb').replaceWith(t.content.firstElementChild); }

/* ---------- Sprint d'un côté, musculation de l'autre ---------- */
function sideN(k) { return TV.list().filter(v => (v.kind === 'lift') === (k === 'lift')); }
function sidePane(kind) {
  SDV.k = kind === 'lift' ? 'lift' : 'run'; SDV.all = false; CRO.i = null; if (!VS.on) VS.err = '';
  openPane({title: 'Mes vidéos', key: 'side', render: () => { const k = SDV.k, run = k === 'run', L = sideN(k), seen = SDV.all ? L : L.slice(0, 6), pr = TV.progress(k);
    const p = run ? null : TV.points('lift'), pl = (A, c) => A.slice(0, 4).map(o => `<button type="button" class="xpt ${c}" data-vidplay="${esc(o.id)}"><b>${esc(o.n)}</b><small>${esc(o.txt)} · vu ${o.cnt} fois</small></button>`).join('');
    return `<div class="seg flmsg" role="group" aria-label="Sprint ou musculation">${[['run', 'Sprint'], ['lift', 'Musculation']].map(([a, n]) => `<button type="button" data-sdk="${a}" aria-pressed="${k === a}">${n}</button>`).join('')}</div>
      <div class="btnrow two sdb"><button type="button" class="btn" data-sdgo="1">Filmer</button><button type="button" class="btn ghost" data-sdgo="0">Importer</button></div><button type="button" class="linkbtn flmhow" data-sdhow>Où poser le téléphone</button>
      ${run ? vsBusyHtml() + chrHtml() + vsPts(vsPoint(null, chrRecent()), true) : p.good.length || p.bad.length ? `<div class="card xpts">${p.good.length ? `<p class="xh">Points forts</p>${pl(p.good, 'ok')}` : ''}${p.bad.length ? `<p class="xh">Points faibles</p>${pl(p.bad, 'no')}` : ''}</div>` : ''}
      ${L.length ? `<div class="sec-label">${run ? 'Mes vidéos de sprint' : 'Mes vidéos de musculation'}</div><div class="vgrid xvids">${seen.map(v => vidCard(v, cap(fmtShort(v.d)) + ' · ' + TV.line(v))).join('')}</div>${L.length > 6 ? `<button type="button" class="btn ghost" data-sdall style="margin-top:10px;width:100%">${SDV.all ? 'Voir moins' : 'Voir les ' + L.length + ' vidéos'}</button>` : ''}` : `<div class="card empty" style="margin-top:14px"><b>Aucune vidéo ${run ? 'de sprint' : 'de musculation'}</b></div>`}
      ${pr ? `<div class="sec-label">Mes progrès</div><div class="card xprog">${pr}</div>` : ''}`; }});
}
// Les points forts et faibles d'aujourd'hui : ses vidéos des 60 derniers jours, sinon ses 8 dernières.
function chrRecent() { const V = TV.list().filter(chrOk), R = V.filter(v => v.d >= addDays(TODAY, -60)); return R.length >= 3 ? R : V.slice(0, 8); }
document.addEventListener('click', e => {
  const at = q => e.target.closest?.(q); let b;
  if ((b = at('[data-side]'))) { sidePane(b.dataset.side); return; }
  if ((b = at('[data-sdk]'))) { if (SDV.k !== b.dataset.sdk) { oneHap(8); SDV.k = b.dataset.sdk; SDV.all = false; paneRender(); } return; }
  if (at('[data-sdall]')) { SDV.all = !SDV.all; paneRender(); return; }
  if (at('[data-sdhow]')) { flmPane(SDV.k, null, null, true); return; }
  if ((b = at('[data-sdgo]'))) { if (b.dataset.sdgo === '0' && SDV.k === 'run') { impOpen(); return; } FLM.k = SDV.k; FLM.L = []; FLM.i = 0; flmPick(b.dataset.sdgo === '1'); return; }
  if ((b = at('[data-chi]'))) { chrGo(+b.dataset.chi); return; }
  if ((b = at('[data-chm]'))) { oneHap(8); if (chrIm() === (b.dataset.chm === 'im')) return; S.app = {...(S.app || {}), chr2: b.dataset.chm}; document.querySelectorAll('[data-chm]').forEach(x => x.setAttribute('aria-pressed', x === b)); { const B = chrBoxes(); if (!B[CRO.i]?.v) CRO.i = (B.find(x => x.v) || B[0]).i; } chrTop(); chrFill(); dbSet('settings/app', {...S.app, updatedAt: new Date().toISOString()}); return; }
  if ((b = at('[data-vdf]'))) { const [id, k] = b.dataset.vdf.split('|'); TV.open(id, k); }
});
