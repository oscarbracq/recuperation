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
// v274 : « t'as pas mis le petit bonhomme qui a la même morphologie que moi, par-dessus ». Il y était, mais éteint derrière un bouton : il est là d'office, le bouton le cache.
var chrId = () => S.app?.chrI !== false;
// v274 : en images, la plus nette du dernier jour filmé là : au départ, celle qui a « prêt » ; puis celle où personne ne court à côté de lui.
function chrPure(A, i) { if (A.length < 2) return A; const m = v => { const n = v.seg ? (v.seg[1] - v.seg[0]) * (+v.fps || 30) : 0; return n > 5 && v.mix ? Math.min(1, v.mix / n) : 0; }, c = x => (i === 0 && x.v.an?.go?.s == null ? .5 : 0) + m(x.v); return A.filter(x => x.v.d === A[0].v.d).map((x, k) => [c(x), k, x]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]); }
function chrBoxes() {
  const im = chrIm(), V = TV.list().filter(chrOk).map(v => ({v, z: chrZone(v)})).filter(x => x.z).sort((a, b) => String(b.v.d).localeCompare(String(a.v.d)) || (b.v.taken || 0) - (a.v.taken || 0));
  return CRO_PH.map((ph, i) => { const c = 10 * i + 5, on = V.filter(x => x.z.z[0] < c + 1 && x.z.z[1] > c - 1), sr = on.filter(x => x.z.sure), has = A => { const Q = A.filter(x => !CRO.no.has(x.v.id)); return Q.length ? Q : A; }, e = im ? chrPure(has(sr.length && has(sr).some(x => !CRO.no.has(x.v.id)) ? sr : on), i).slice(0, 1) : has(on).slice(0, CRO_LAST), n = e.length || im || ph === 'fin' ? [] : has(V.filter(x => flmPh(x.v) === ph)).slice(0, CRO_LAST), X = e.length ? e : n, sc = X.map(x => chrScore(x.v)).filter(x => x != null);
    return {i, ph, L: X.map(x => x.v), v: X[0]?.v || null, z: X.map(x => x.z), q: e.length ? 2 : n.length ? 1 : 0, sure: e.length > 0 && e.every(x => x.z.sure), s: sc.length ? sc.reduce((a, b) => a + b, 0) / sc.length : null}; });
}
function chrCol(s) { const h = (a, b, t) => { const p = c => [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16)), A = p(a), B = p(b); return `rgb(${A.map((x, k) => Math.round(x + (B[k] - x) * t)).join(',')})`; }; return s >= .85 ? CRO_GO : s >= .6 ? h(CRO_MID, CRO_GO, (s - .6) / .25) : s >= .35 ? h(CRO_NO, CRO_MID, (s - .35) / .25) : CRO_NO; }
function chrWord(s) { return s >= .85 ? 'bien' : s >= .65 ? 'assez bien' : s >= .35 ? 'à travailler' : 'à corriger'; }

/* ---------- la page ---------- */
function chrHtml() {
  if (!TV.list().some(chrOk)) return ''; const B = chrBoxes(), on = B.filter(b => b.v); if (!on.length) return ''; clearTimeout(CRO.tm); CRO.tm = setTimeout(chrFill, 40);
  if (CRO.i == null || !B[CRO.i]) CRO.i = on[0].i; const im = chrIm();
  return `<div class="card chr"><div class="cht"><h3>Chronophotographie<small>0 à 100 m</small></h3><div class="seg chs" role="group" aria-label="Bonhomme ou images"><button type="button" data-chm="bon" aria-pressed="${!im}">Bonhomme</button><button type="button" data-chm="im" aria-pressed="${im}">Images</button></div></div>
    <button type="button" class="chp" data-chp aria-pressed="${chrId()}"><i></i>Ma posture idéale</button>
    <div class="chw" data-noswipe><div class="chin"><canvas data-chr></canvas><div class="chl">${B.map((x, i) => `<button type="button" data-chi="${i}" aria-pressed="${i === CRO.i}" aria-label="${10 * i} à ${10 * i + 10} m, ${x.s == null ? 'pas filmé' : chrWord(x.s)}"></button>`).join('')}</div></div></div>
    ${chrBox(B[CRO.i])}</div>`;
}
// Ce qu'on lit sous la course : la case où il est.
function chrBox(b) {
  const im = chrIm(), P = b.L.length ? vsPoint(null, b.L) : null, n = b.L.length, it = (x, ok) => { const M = b.L.filter(v => v.an.ph === x.ph).map(v => TV.rows(v).find(r => r.k === x.k && (r.lvl === 'good') === ok && r.lvl !== 'none')).filter(r => r && Number.isFinite(+r.v)), r = M.length > 1 && x.k !== 'sym' ? {...x.r, v: M.reduce((a, q) => a + +q.v, 0) / M.length} : x.r, s = TV.say(b.L.find(v => v.id === x.id), r);
    return `<button type="button" class="chd ${ok ? 'ok' : 'no'}" data-vdf="${esc(x.id)}|${x.k}"><span><b>${esc(s.t)}</b><small>${esc(s.me)}${x.of > 1 ? ` · vu ${x.c} fois sur ${x.of}` : ''}</small></span>${ICON.chev}</button>`; };
  const how = !n ? (b.ph === 'fin' ? 'Filme la fin d\'un 80, 100 ou 120 m.' : 'Pas encore filmé.') : im ? `Vidéo du ${fmtShort(b.v.d).replace(/\.$/, '')}.` : b.q === 1 ? 'Pas filmé ici : repris de tes vidéos les plus proches.' : n > 1 ? `Moyenne de tes ${n} dernières vidéos.` : 'Une seule vidéo pour l\'instant.';
  return `<div class="chb"><p><b>${10 * b.i} à ${10 * b.i + 10} m</b><span>${CRO_N[b.ph]}</span>${b.s != null ? `<em style="color:${chrCol(b.s)}">${cap(chrWord(b.s))}</em>` : ''}</p>${chrId() ? `<small class="chpn">En vert : des angles mesurés sur des sprinteurs de ta taille, dont Coleman et Su, posés sur tes longueurs de jambes et de buste.</small>` : ''}<small>${how}${b.q === 2 && !b.sure ? ' Placé d\'après ta posture, pas au mètre près.' : ''}</small>${P ? P.bad.slice(0, 3).map(x => it(x, false)).join('') + P.good.slice(0, P.bad.length ? 1 : 3).map(x => it(x, true)).join('') : ''}</div>`;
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
// v273, ses mots : « des fois il est en boule », « exactement les mêmes angles que les miens ». Une position impossible (modèle trompé : pied d'appui en l'air,
// tête sous les épaules, os trop court) ne compte pas ; puis on part de sa position la plus typique, et on ne moyenne qu'avec celles qui lui ressemblent.
var CRO_SEG = [[23, 25, 1], [25, 27, 1], [24, 26, 1], [26, 28, 1], [11, 13, .4], [13, 15, .4], [12, 14, .4], [14, 16, .4]];
var chrLen = (p, a, b) => Math.hypot(p[a][0] - p[b][0], p[a][1] - p[b][1]);
function chrSane(p, k, s) {
  const m = (a, b, i) => (p[a][i] + p[b][i]) / 2, hy = m(23, 24, 1), sy = m(11, 12, 1), lo = o => Math.max(p[27 + o][1], p[29 + o][1], p[31 + o][1]); if (p.some(z => !Number.isFinite(z[0] + z[1]))) return false;
  const th = [chrLen(p, 23, 25), chrLen(p, 24, 26)], sh = [chrLen(p, 25, 27), chrLen(p, 26, 28)]; if (Math.min(...th, ...sh) < .24 || Math.max(...th, ...sh) > .75) return false; if (k === 'set') return -hy > .35;
  const lean = Math.atan2(m(11, 12, 0) - m(23, 24, 0), hy - sy) * 180 / Math.PI, a = s === 'D' ? 1 : 0; if (k === 'exit') return lean > 15 && lean < 92 && -hy > .4 && -hy < 1.3; if (lean < -20 || lean > 72 || m(7, 8, 1) > sy - .05 || -hy < .55 || -hy > 1.3) return false;
  return k === 'exit' || !s || lo(a) > -.16 && lo(a) > lo(1 - a) - .1;
}
function chrGap(p, q) { const an = (z, a, b) => Math.atan2(z[b][0] - z[a][0], z[b][1] - z[a][1]), df = (a, b) => { const d = Math.abs(a - b) % (2 * Math.PI); return Math.min(d, 2 * Math.PI - d); }, M = z => [(z[11][0] + z[12][0] - z[23][0] - z[24][0]), (z[23][1] + z[24][1] - z[11][1] - z[12][1])]; let d = 1.5 * df(Math.atan2(...M(p)), Math.atan2(...M(q))), w = 1.5; for (const [a, b, g] of CRO_SEG) { d += g * df(an(p, a, b), an(q, a, b)); w += g; } return d / w * 180 / Math.PI; }
function chrTyp(A, k, s) {
  const G = A.filter(x => chrSane(x[0], k, s)), L = G.length ? G : []; if (L.length < 2) return L; let b = null; for (const x of L) { const d = L.reduce((a, y) => a + y[1] * Math.min(40, chrGap(x[0], y[0])), 0); if (!b || d < b.d) b = {d, x}; }
  return L.filter(y => chrGap(b.x[0], y[0]) < 20);
}
/* v273 : la posture à viser, « par rapport à la taille de mes membres […] si moi je faisais le sprint le plus parfait », inspirée « des meilleurs sprinteurs mondiaux
   qui ont la même taille ». Les ANGLES viennent de mesures publiées sur des sprinteurs de son gabarit ; les LONGUEURS (cuisse, tibia, pied, buste) sont les siennes,
   lues sur ses vidéos ; ses bras gardent sa façon de faire (pas de bon angle prouvé). Degrés depuis la verticale, plus = vers l'avant ; tibia : plus = genou devant.
   · Prêt, sortie : Coleman (1,75 m) et Su Bingtian (1,72 m), finale mondiale du 60 m 2018 : buste 13 à 18° sous l'horizontale, genou avant 84 à 100°, arrière 108°
     et plus, buste à 40° du sol à la sortie.
   · Appuis 1 à 4 : King 2023 (1,73 m, moyenne des 4 appuis) et Bissas 2021 (finale mondiale, appui 1) : pose tibia +35, cuisse +28, genou 117 ; décollage cuisse
     -35, genou 158 ; écart des cuisses au 1er décollage 102.
   · Vitesse max : Miyashiro 2019 (79 sprinteurs, 1,75 m) : pose cuisse 33, genou 152 ; décollage cuisse -29, genou 155 ; cuisse haute 70 ; on vise le côté des plus
     rapides, dans les repères que l'appli juge bons (pose à 0,30 jambe ou moins, cuisses à 20° ou moins). Entre les deux, on passe de l'un à l'autre, appui par appui.
   u : le numéro d'appui (0 = le premier). [u, buste, cuisse d'appui, tibia d'appui, cuisse libre, genou libre, pied pointe en bas] */
var CRO_ID = {td: [[0, 48, 30, 48, -30, 92, 20], [2, 43, 28, 35, -14, 84, 16], [4, 36, 28, 27, -4, 74, 14], [8, 26, 28, 15, 4, 60, 11], [13, 15, 27, 6, 9, 50, 8], [20, 5, 27, 0, 12, 42, 6]],
  off: [[-1, 50, -41, 60, 62, 88, 62], [0, 46, -38, 60, 64, 86, 66], [2, 41, -35, 57, 65, 84, 68], [8, 24, -30, 53, 65, 80, 68], [13, 13, -27, 51, 65, 78, 68], [20, 5, -22, 49, 66, 76, 66]]}, CRO_U = [0, 9, 14, 18, 20, 20, 20, 20, 20, 20];
function chrKit(D) { const P = D.flatMap(b => (b.A || b.P).map(p => p.p)).filter(p => chrSane(p, 'x', '')), q = (f, x) => { const L = P.flatMap(f).sort((a, b) => a - b); return L[Math.floor((L.length - 1) * x)]; }, two = (a, b) => p => [chrLen(p, a, b), chrLen(p, a + 1, b + 1)], M = (p, a, b) => [(p[a][0] + p[b][0]) / 2, (p[a][1] + p[b][1]) / 2], ds = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); if (!P.length) return null;
  // Vu de côté, un membre qui part vers la caméra a l'air plus court : on prend le haut du paquet, pas le milieu.
  return {th: q(two(23, 25), .7), sh: q(two(25, 27), .7), ft: q(two(27, 31), .7), hl: q(two(27, 29), .5), tr: q(p => [ds(M(p, 11, 12), M(p, 23, 24))], .6), ua: q(two(11, 13), .75), fa: q(two(13, 15), .75), hd: q(p => [ds(M(p, 7, 8), M(p, 11, 12))], .5)}; }
function chrIdeal(p, i, K) {
  if (!K) return null; const R = Math.PI / 180, o = Array.from({length: 33}, () => [0, 0]), v = (l, t) => [Math.sin(t * R) * l, Math.cos(t * R) * l], add = (a, b) => [a[0] + b[0], a[1] + b[1]], r = p.p, mid = (a, b) => [(r[a][0] + r[b][0]) / 2, (r[a][1] + r[b][1]) / 2], h = Math.min(.085, K.ft * .6), tx = Math.sqrt(Math.max(1e-4, K.ft ** 2 - h * h)), hx = Math.sqrt(Math.max(4e-4, K.hl ** 2 - h * h));
  // Le pied : à plat, puis tourné pointe en bas.
  const foot = (a, g) => { const t = (x, y) => { const c = Math.cos(g * R), s = Math.sin(g * R); return [o[27 + a][0] + x * c - y * s, o[27 + a][1] + x * s + y * c]; }; o[31 + a] = t(tx, h); o[29 + a] = t(-hx, h); }, body = lean => { const s = v(-K.tr, -lean), H = add(s, v(-K.hd, -lean * .9)); o[11] = o[12] = s; o[7] = o[8] = o[0] = H; return s; };
  if (p.k === 'set') { // Les mains sous les épaules, le buste un peu plus bas que les hanches ; les pieds dans les blocs.
    const ar = Math.max(1, .66 / (K.ua + K.fa)), arm = (K.ua + K.fa) * ar, dn = Math.sin(15 * R) * K.tr, S0 = [Math.cos(15 * R) * K.tr, dn], top = -(arm + dn); o[11] = o[12] = S0; o[7] = o[8] = o[0] = add(S0, v(K.hd, 72)); o[13] = o[14] = add(S0, [0, K.ua * ar]); o[15] = o[16] = add(S0, [0, arm]);
    const d = r[31][0] + r[27][0] > r[32][0] + r[28][0] ? 0 : 1, leg = (a, kn, ay, sg, g) => { let D2 = Math.sqrt(K.th ** 2 + K.sh ** 2 - 2 * K.th * K.sh * Math.cos(kn * R)); const y = -top - ay; D2 = Math.min(.995 * (K.th + K.sh), Math.max(D2, y * 1.02)); const x = sg * Math.sqrt(Math.max(0, D2 * D2 - y * y)), A = Math.acos(clamp((K.th ** 2 + D2 ** 2 - K.sh ** 2) / (2 * K.th * D2), -1, 1)) / R, t = Math.atan2(x, y) / R + A; o[25 + a] = v(K.th, t); o[27 + a] = [x, y]; foot(a, g); }; const up = g => tx * Math.sin(g * R) + h * Math.cos(g * R); leg(d, 92, up(42), -1, 42); leg(1 - d, 115, up(55) + .05, -1, 55);
    return o.map(z => [z[0], z[1] + top]); }
  const u = p.k === 'exit' ? -1 : i === 0 ? Math.min(7, p.n ?? (typeof p.lab === 'number' ? p.lab : 2)) : CRO_U[i], T = CRO_ID[p.k === 'td' ? 'td' : 'off'], j = Math.max(1, T.findIndex(x => x[0] >= u)), A = T[j - 1], B = T[j], w = clamp((u - A[0]) / (B[0] - A[0]), 0, 1), [, lean, th, sh, t2, k2, ft] = A.map((x, k) => x + (B[k] - x) * w);
  const a = p.k === 'exit' ? (r[31][1] > r[32][1] ? 0 : 1) : p.s === 'D' ? 1 : 0, f = 1 - a; o[25 + a] = v(K.th, th); o[27 + a] = add(o[25 + a], v(K.sh, -sh)); foot(a, ft); o[25 + f] = v(K.th, t2); { const b = t2 - (180 - k2); o[27 + f] = add(o[25 + f], v(K.sh, b)); foot(f, -b - 4); }
  const S0 = body(lean), sR = mid(11, 12), hR = mid(23, 24), turn = lean - Math.atan2(sR[0] - hR[0], hR[1] - sR[1]) / R; for (const x of [0, 1]) { const g = (c, d, l) => v(l, Math.atan2(r[d][0] - r[c][0], r[d][1] - r[c][1]) / R - turn); o[13 + x] = add(S0, g(11 + x, 13 + x, K.ua)); o[15 + x] = add(o[13 + x], g(13 + x, 15 + x, K.fa)); }
  const low = Math.max(o[31 + a][1], o[29 + a][1]); return o.map(z => [z[0], z[1] - low]);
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
// v274 : en courant, les jambes alternent toujours. Le côté de chaque appui suit donc son rang (un appui pas vu compte aussi), choisi par la majorité : une seule erreur
// de gauche et droite faisait disparaître une bonne image.
function chrLeg(c) {
  const T = c.L.filter(x => x.n >= 0).sort((a, b) => a.n - b.n || a.t - b.t), m = new Map(); for (const x of T) if (!m.has(x.n)) m.set(x.n, x); const A = [...m.values()], dt = A.slice(1).map((x, i) => (x.t - A[i].t) / Math.max(1, x.n - A[i].n)).sort((a, b) => a - b), md = dt[dt.length >> 1] || 1; let r = 0, v = 0; const R = new Map();
  A.forEach((x, i) => { if (i) r += Math.max(1, Math.round((x.t - A[i - 1].t) / md)); R.set(x.n, r); v += (r % 2 ? -1 : 1) * (x.s === 'G' ? 1 : -1); }); const s0 = v >= 0 ? 'G' : 'D', o = s0 === 'G' ? 'D' : 'G'; return n => R.has(n) ? R.get(n) % 2 ? o : s0 : '';
}
async function chrData(B) {
  const C = {}; for (const id of new Set(B.flatMap(b => b.L.map(v => v.id)))) C[id] = await TV.cuts(TV.list().find(v => v.id === id)); const im = chrIm(); let last = 'D';
  return B.map(b => {
    const X = b.L.map((v, k) => ({v, C: C[v.id], z: b.z[k]})).filter(x => x.C?.L?.length); b = {...b, no: b.L.filter(v => !C[v.id]?.L?.length).map(v => v.id)}; if (!X.length) return {...b, P: []}; const P = [];
    if (im) { const {v, C: c, z} = X[0], lg = chrLeg(c), put = (y, lab) => { const x = y.n >= 0 ? {...y, s: lg(y.n) || y.s} : y; P.push({...x, v, see: (c.dir < 0) === (x.s === 'G') ? 'D' : 'G', id: `${v.id}|${v.an?.at || ''}|${x.i}|${x.k}`, lab}); }; if (b.i === 0) for (const x of c.L) if (x.k === 'set' || x.k === 'exit') put(x, x.k === 'set' ? 'Prêt' : 'Sortie'); for (const o of chrSteps(c, z, b.i)) for (const k of ['td', 'off']) if (o[k] && chrSane(o[k].p, k, '')) put(o[k], o.n); return {...b, P}; }
    const T = X.map(x => chrSteps(x.C, x.z, b.i)), mean = (sel, k, s) => { const A = []; T.forEach(L => { const M = L.filter(sel).map(o => o[k] && [o[k].p, o.s]).filter(Boolean); for (const [p, q] of M) A.push([q === s ? p : CRO_SW(p), 1 / M.length]); }); const G = chrTyp(A, k, s); return G.length ? {k, s, p: chrMean(G, s), m: G.length} : null; };
    if (b.i === 0) { const ot = s => s === 'G' ? 'D' : 'G', V = T.flatMap(L => L.map(o => o.n % 2 ? ot(o.s) : o.s)), s0 = V.filter(x => x === 'G').length * 2 >= V.length ? 'G' : 'D';
      // Prêt et sortie : la même jambe devant pour toutes les vidéos de la moyenne.
      for (const k of ['set', 'exit']) { const A = X.map((x, j) => { const q = x.C.L.find(z => z.k === k), o = T[j][0], f = o && (o.n % 2 ? ot(o.s) : o.s); return q && [f && f !== s0 ? CRO_SW(q.p) : q.p, 1]; }).filter(Boolean), G = chrTyp(A, k, ''); if (G.length) P.push({k, s: '', p: chrMean(G, ''), lab: k === 'set' ? 'Prêt' : 'Sortie'}); }
      const N = Math.min(8, Math.max(...T.map(L => L.length ? L.at(-1).n + 1 : 0))); for (let n = 0; n < N; n++) { if (!T.some(L => L.some(o => o.n === n))) continue; const s = n % 2 ? ot(s0) : s0; for (const k of ['td', 'off']) { const x = mean(o => o.n === n, k, s); if (x) P.push({...x, lab: n}); } last = s; } }
    else for (let j = 0; j < 5; j++) { const s = last === 'G' ? 'D' : 'G', own = T.some(L => L.some(o => o.s === s)); for (const k of ['td', 'off']) { const x = mean(own ? o => o.s === s : () => true, k, s); if (x) P.push({...x, lab: s}); } last = s; }
    return {...b, P}; });
}
// Le pied d'appui pile sur la piste (le sol lu dans la vidéo peut être faux de quelques centimètres).
var chrSol = p => { if (p.k !== 'td' && p.k !== 'off' || !p.s) return 0; const o = p.s === 'D' ? 1 : 0, y = Math.max(p.p[29 + o][1], p.p[31 + o][1]); return Math.abs(y) < .16 ? -y : 0; };
var CRO_LEG = 52, CRO_GY = 142, CRO_H = 206;
// v274, ses mots : « chronophotographie, voilà le nom […] peut-être une image tous les mètres […] il faut que ça soit régulier ». Le même écart entre toutes les images : la pose puis
// le décollage de chaque appui, soit à peu près une image par mètre en pleine course. Jamais une image entre deux : la moyenne mêlerait un pied au sol et un pied en l'air.
var chrX = p => p._x ||= [-Math.min(...[15, 16, 25, 26, 27, 28, 29, 30, 31, 32].map(j => p.p[j][0]), -.25), Math.max(...[7, 15, 16, 25, 26, 27, 28, 31, 32].map(j => p.p[j][0]), .25)];
var CRO_PAS = 1.9;
function chrLab(l) { return l === 'G' ? 'Appui gauche' : l === 'D' ? 'Appui droit' : typeof l === 'number' ? (l ? `${l + 1}e appui` : '1er appui') : l; }
function chrDraw() {
  const cv = document.querySelector('canvas[data-chr]'), D = CRO.D; if (!cv || !D) return; const im = chrIm(), L = CRO_LEG, X = []; let x = 0;
  for (const b of D) { const w = b.P.length ? Math.max(120, b.P.length * CRO_PAS * L + 16) : 120; X.push([x, w]); x += w; } CRO.X = X; const dpr = Math.min(2, devicePixelRatio || 1, 15000 / x);
  cv.width = Math.round(x * dpr); cv.height = CRO_H * dpr; cv.style.width = x + 'px'; cv.style.height = CRO_H + 'px'; const bt = document.querySelectorAll('.chl [data-chi]'); X.forEach(([, w], i) => { if (bt[i]) bt[i].style.width = w + 'px'; });
  const g = cv.getContext('2d'); g.scale(dpr, dpr); const cs = getComputedStyle(cv), fg = cs.color, f2 = cs.getPropertyValue('--fg2') || '#999', F = (w, z) => { g.font = `${w} ${z}px system-ui,-apple-system,Roboto,sans-serif`; }, y0 = CRO_GY + 1, col = b => b?.s != null ? chrCol(b.s) : null;
  // v274, ses mots : « j'aime bien le fond gris en arrière-plan. Mets-le sur l'application ». Le même dégradé partout, bonhomme ou images, thème clair ou sombre.
  { const G = g.createLinearGradient(0, 0, 0, CRO_GY); G.addColorStop(0, '#14161C'); G.addColorStop(.45, '#2E333B'); G.addColorStop(1, '#4B525E'); g.fillStyle = G; g.fillRect(0, 0, x, CRO_GY + 1); }
  // La piste : la couleur glisse d'une case à l'autre ; pointillés quand rien n'est filmé.
  D.forEach((b, i) => { const [a, w] = X[i], c = col(b); g.textAlign = 'center';
    if (c) { const G = g.createLinearGradient(a, 0, a + w, 0), mx = o => { const q = col(o); if (!q) return c; const n = s => s[0] === '#' ? [1, 3, 5].map(k => parseInt(s.slice(k, k + 2), 16)) : s.match(/\d+/g).map(Number), A = n(c), B = n(q); return `rgb(${A.map((z, k) => Math.round((z + B[k]) / 2)).join(',')})`; }; G.addColorStop(0, mx(D[i - 1])); G.addColorStop(.2, c); G.addColorStop(.8, c); G.addColorStop(1, mx(D[i + 1])); g.fillStyle = G; g.globalAlpha = b.q === 2 ? 1 : .4; g.fillRect(a, y0, w + .5, 12); g.globalAlpha = 1; }
    else { g.strokeStyle = f2; g.globalAlpha = .6; g.lineWidth = 3; g.setLineDash([4, 7]); g.beginPath(); g.moveTo(a + 4, y0 + 6); g.lineTo(a + w - 4, y0 + 6); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
    if (!b.P.length) { g.fillStyle = '#C7CBD3'; F(600, 13); g.fillText(chrT(b.v ? 'Vidéo absente' : 'Pas filmé'), a + w / 2, CRO_GY - 48); } });
  // Les mètres, posés sur la piste.
  for (let i = 0; i <= 10; i++) { const a = i < 10 ? X[i][0] : x; g.fillStyle = fg; g.fillRect(clamp(a - 1, 0, x - 2), y0 - 3, 2, 20); g.textAlign = i === 0 ? 'left' : i === 10 ? 'right' : 'center'; F(700, 14); g.fillText(10 * i + ' m', clamp(a, 2, x - 2), y0 + 56); }
  if (im) D.forEach((b, i) => { if (!b.P.length) return; const [a, w] = X[i];
    if (!b.P.some(p => CRO.img.has(p.id))) { g.fillStyle = '#C7CBD3'; F(600, 13); g.textAlign = 'center'; g.fillText(chrT(VS.on ? 'Après l\'analyse' : 'Tes images arrivent'), a + w / 2, CRO_GY - 62); } });
  const idl = chrId(), ID = [], KT = idl ? chrKit(D) : null;
  D.forEach((b, i) => { const [a, w] = X[i], sum = b.P.length * CRO_PAS * L; let q = a + (w - sum) / 2; const N = []; for (const p of b.P) { const pw = CRO_PAS * L, [xl, xr] = chrX(p), hx = q + pw / 2 + (xl - xr) / 2 * L, n = N.at(-1); if (n && n.l === p.lab) n.b = q + pw; else N.push({l: p.lab, a: q, b: q + pw}); q += pw; const gy = CRO_GY + chrSol(p) * L; g.globalAlpha = b.q === 2 ? 1 : .5; const I = im && CRO.img.get(p.id);
      if (I) { g.save(); g.translate(hx, gy); g.imageSmoothingQuality = 'high'; g.drawImage(I.b, I.x0 * L, I.y0 * L, I.w * L, I.w * L); g.restore(); } else if (!im) { if (idl) g.globalAlpha *= .55; chrMan(g, p, hx, gy, L, '#fff'); } if (idl && (I || !im)) ID.push([p, hx, i]); } g.globalAlpha = 1;
    F(600, 12); g.fillStyle = f2; g.textAlign = 'center'; for (const n of N) g.fillText(chrT(chrLab(n.l)), (n.a + n.b) / 2, y0 + 32); });
  for (const [p, hx, i] of ID) { const q = chrIdeal(p, i, KT); if (q) chrMan(g, {p: q}, hx, CRO_GY, L, fg, CRO_GO, im ? .72 : 1); }
}
// Le bonhomme : gauche et droite gardent leurs couleurs, comme sur la vidéo.
function chrMan(g, p, hx, gy, L, fg, one, z = 1) {
  const q = j => [hx + p.p[j][0] * L, gy + p.p[j][1] * L], m = (a, b) => { const A = q(a), B = q(b); return [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; }, ln = (P, c, w) => { g.beginPath(); P.forEach((z, i) => i ? g.lineTo(...z) : g.moveTo(...z)); g.strokeStyle = c; g.lineWidth = w; g.stroke(); }; g.lineCap = g.lineJoin = 'round'; const h = m(23, 24), s = m(11, 12), hd = m(7, 8), A = g.globalAlpha;
  if (one) { // La posture à viser : d'une seule couleur, un bord sombre pour se lire sur la photo.
    for (const [c, e] of [['rgba(0,0,0,.6)', 2.4], [one, 0]]) { for (const o of [0, 1]) { ln([h, q(25 + o), q(27 + o), q(31 + o)], c, 3 * z + e); ln([s, q(13 + o), q(15 + o)], c, 2 * z + e); } ln([h, s], c, 3.2 * z + e); g.beginPath(); g.arc(hd[0], hd[1], .15 * L, 0, 7); g.strokeStyle = c; g.lineWidth = 2.4 * z + e; g.stroke(); } return; }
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
  SDV.k = kind === 'lift' ? 'lift' : 'run'; SDV.all = false; CRO.i = null; if (!VS.on) { VS.err = ''; vsSweep(); setTimeout(() => TV.tidy(), 400); }
  openPane({title: 'Mes vidéos', key: 'side', render: () => { const k = SDV.k, run = k === 'run', L = sideN(k).filter(v => !vsHid(v)), seen = SDV.all ? L : L.slice(0, 6), pr = TV.progress(k);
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
  if ((b = at('[data-chp]'))) { oneHap(8); S.app = {...(S.app || {}), chrI: !chrId()}; b.setAttribute('aria-pressed', chrId()); chrTop(); chrDraw(); dbSet('settings/app', {...S.app, updatedAt: new Date().toISOString()}); return; }
  if ((b = at('[data-vdf]'))) { const [id, k] = b.dataset.vdf.split('|'); TV.open(id, k); }
});
