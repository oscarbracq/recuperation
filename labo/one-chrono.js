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
// v274 : en images, la plus nette du dernier jour filmé là : celle où personne ne court à côté de lui.
function chrPure(A, i) { if (A.length < 2) return A; const m = v => { const n = v.seg ? (v.seg[1] - v.seg[0]) * (+v.fps || 30) : 0; return n > 5 && v.mix ? Math.min(1, v.mix / n) : 0; }, c = x => m(x.v) - .1 * (chrQ()[chrKeyOf(x.v)] || 0); return A.filter(x => x.v.d === A[0].v.d).map((x, k) => [c(x), k, x]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]); }
// v275, ses mots : « la chronophotographie du mois de janvier, mois par mois […] mettre mois, année, et les flèches pour voir le mois d'avant ou d'après ». Tout reste là d'office :
// avec peu de vidéos, c'est ce qui couvre le plus de la course. Les flèches vont au mois (ou à l'année) filmé d'avant ou d'après : jamais une page vide.
var chrPer = () => ({mois: 7, an: 4})[S.app?.chrP] || 0;
function chrAll() { return TV.list().filter(chrOk).map(v => ({v, z: chrZone(v)})).filter(x => x.z); }
function chrKeys() { const n = chrPer(); if (!n) return []; const K = [...new Set(chrAll().map(x => String(x.v.d).slice(0, n)))].sort(); if (!K.includes(CRO.pk)) CRO.pk = K.at(-1); return K; }
function chrBoxes() {
  const pn = chrPer(); if (pn) chrKeys(); const im = chrIm(), V = chrAll().filter(x => !pn || String(x.v.d).slice(0, pn) === CRO.pk).sort((a, b) => String(b.v.d).localeCompare(String(a.v.d)) || (b.v.taken || 0) - (a.v.taken || 0));
  return CRO_PH.map((ph, i) => { const c = 10 * i + 5, on = V.filter(x => x.z.z[0] < c + 1 && x.z.z[1] > c - 1), sr = on.filter(x => x.z.sure), has = A => { const Q = A.filter(x => !CRO.no.has(x.v.id)); return Q.length ? Q : A; }, e = im ? chrPure(has(sr.length && has(sr).some(x => !CRO.no.has(x.v.id)) ? sr : on), i).slice(0, 1) : has(on).slice(0, CRO_LAST), n = e.length || im || ph === 'fin' ? [] : has(V.filter(x => flmPh(x.v) === ph)).slice(0, CRO_LAST), X = e.length ? e : n, sc = X.map(x => chrScore(x.v)).filter(x => x != null);
    return {i, ph, L: X.map(x => x.v), v: X[0]?.v || null, z: X.map(x => x.z), alt: im && i === 0 ? chrPure(on.filter(x => x !== X[0] && x.v.an?.go?.s != null), 0).concat(on.filter(x => x !== X[0] && x.v.d !== on[0].v.d && x.v.an?.go?.s != null)).filter((x, k, A) => A.indexOf(x) === k).slice(0, 4).map(x => x.v) : [], q: e.length ? 2 : n.length ? 1 : 0, sure: e.length > 0 && e.every(x => x.z.sure), s: sc.length ? sc.reduce((a, b) => a + b, 0) / sc.length : null}; });
}
function chrCol(s) { const h = (a, b, t) => { const p = c => [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16)), A = p(a), B = p(b); return `rgb(${A.map((x, k) => Math.round(x + (B[k] - x) * t)).join(',')})`; }; return s >= .85 ? CRO_GO : s >= .6 ? h(CRO_MID, CRO_GO, (s - .6) / .25) : s >= .35 ? h(CRO_NO, CRO_MID, (s - .35) / .25) : CRO_NO; }
function chrWord(s) { return s >= .85 ? 'bien' : s >= .65 ? 'assez bien' : s >= .35 ? 'à travailler' : 'à corriger'; }

/* ---------- la page ---------- */
function chrHtml() {
  if (!TV.list().some(chrOk)) return ''; const B = chrBoxes(), on = B.filter(b => b.v); if (!on.length) return ''; clearTimeout(CRO.tm); CRO.tm = setTimeout(chrFill, 40);
  if (CRO.i == null || !B[CRO.i]) CRO.i = on[0].i;
  return `<div class="card chr"><div class="cht"><h3>Chronophotographie<small>0 à 100 m</small></h3>${chrCtl()}</div><div class="chq">${chrPq()}</div>
    ${chrStrip(B)}
    ${chrBox(B[CRO.i])}</div>`;
}
// v275, ses mots : « la posture idéale, dans le même bloc que bonhomme et image, mais en dessous […] la taille des deux ».
function chrCtl() { const im = chrIm(); return `<div class="chk"><div class="seg chs" role="group" aria-label="Bonhomme ou images"><button type="button" data-chm="bon" aria-pressed="${!im}">Bonhomme</button><button type="button" data-chm="im" aria-pressed="${im}">Images</button></div><button type="button" class="chp" data-chp aria-pressed="${chrId()}"><i></i>Posture idéale</button></div>`; }
function chrPq() {
  const n = chrPer(), K = chrKeys(), i = K.indexOf(CRO.pk), m = n === 7 ? cap(new Intl.DateTimeFormat('fr-FR', {month: 'long', year: 'numeric'}).format(new Date(CRO.pk + '-15T12:00:00'))) : CRO.pk;
  return `<div class="chq1"><div class="seg" role="group" aria-label="Période">${[['', 'Tout'], ['mois', 'Mois'], ['an', 'Année']].map(([k, l]) => `<button type="button" data-chq="${k}" aria-pressed="${(S.app?.chrP || '') === k}">${l}</button>`).join('')}</div><button type="button" class="chrot" data-chfs aria-label="Voir en grand, à l'horizontale">${CRO_ROT}</button></div>${n ? `<div class="pnav"><button type="button" data-chv="-1" aria-label="Période précédente" ${i > 0 ? '' : 'disabled'}>‹</button><b>${esc(m)}</b><button type="button" data-chv="1" aria-label="Période suivante" ${i < K.length - 1 ? '' : 'disabled'}>›</button></div>` : ''}`;
}
var CRO_ROT = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="10.5" width="18" height="10" rx="2.2"/><path d="M8 6.5A7 7 0 0 1 17 5"/><path d="M14.6 2.6 17.2 5l-2.4 2.5"/></svg>';
function chrStrip(B) { return `<div class="chw" data-noswipe><div class="chin"><div class="chcv">${B.map(() => '<canvas></canvas>').join('')}</div><div class="chl">${B.map((x, i) => `<button type="button" data-chi="${i}" aria-pressed="${i === CRO.i}" aria-label="${10 * i} à ${10 * i + 10} m, ${x.s == null ? 'pas filmé' : chrWord(x.s)}"></button>`).join('')}</div></div><div class="chload" hidden><span></span><i><b></b></i></div></div>`; }
// Ce qu'on lit sous la course : la case où il est.
function chrBox(b) {
  const im = chrIm(), P = b.L.length ? vsPoint(null, b.L) : null, n = b.L.length, it = (x, ok) => { const M = b.L.filter(v => v.an.ph === x.ph).map(v => TV.rows(v).find(r => r.k === x.k && (r.lvl === 'good') === ok && r.lvl !== 'none')).filter(r => r && Number.isFinite(+r.v)), r = M.length > 1 && x.k !== 'sym' ? {...x.r, v: M.reduce((a, q) => a + +q.v, 0) / M.length} : x.r, s = TV.say(b.L.find(v => v.id === x.id), r);
    return `<button type="button" class="chd ${ok ? 'ok' : 'no'}" data-vdf="${esc(x.id)}|${x.k}"><span><b>${esc(s.t)}</b><small>${esc(s.me)}${x.of > 1 ? ` · vu ${x.c} fois sur ${x.of}` : ''}</small></span>${ICON.chev}</button>`; };
  const how = !n ? (b.ph === 'fin' ? 'Filme la fin d\'un 80, 100 ou 120 m.' : 'Pas encore filmé.') : im ? `Vidéo du ${fmtShort(b.v.d).replace(/\.$/, '')}.` : b.q === 1 ? 'Pas filmé ici : repris de tes vidéos les plus proches.' : n > 1 ? `Moyenne de tes ${n} dernières vidéos.` : 'Une seule vidéo pour l\'instant.';
  return `<div class="chb"><p><b>${10 * b.i} à ${10 * b.i + 10} m</b><span>${CRO_N[b.ph]}</span>${b.s != null ? `<em style="color:${chrCol(b.s)}">${cap(chrWord(b.s))}</em>` : ''}</p>${chrId() ? `<small class="chpn">En vert : des angles mesurés sur des sprinteurs de ta taille, dont Coleman et Su, posés sur tes longueurs de jambes et de buste.</small>` : ''}<small>${how}${b.q === 2 && !b.sure ? ' Placé d\'après ta posture, pas au mètre près.' : ''}</small>${P ? P.bad.slice(0, 3).map(x => it(x, false)).join('') + P.good.slice(0, P.bad.length ? 1 : 3).map(x => it(x, true)).join('') : ''}</div>`;
}
var CRO_KID = [[7, 0], [8, 0], [0, 0], [13, 11], [14, 12], [15, 13], [16, 14], [25, 23], [26, 24], [27, 25], [28, 26], [29, 27], [30, 28], [31, 27], [32, 28]];
var CRO_SW = p => { const q = p.slice(); for (const a of [7, 11, 13, 15, 23, 25, 27, 29, 31]) { q[a] = p[a + 1]; q[a + 1] = p[a]; } return q; };
/* v275, ses mots : « la colonne vertébrale, c'est plusieurs os, flexibles entre eux […] des fois j'ai la tête baissée, et ça colle pas avec l'image ». Deux points de plus dans chaque corps :
   33, le creux des reins (un tiers du buste) ; 34, le haut du dos (deux tiers). Ils viennent de la ligne de son dos, lue sur sa silhouette (one-tvid.js, cutBack), jamais inventés :
   sans silhouette lisible, le dos reste droit. Le cou va des épaules à la tête, et la tête regarde où va son nez. */
function chrSp(p, b) { if (!b) return p; const m = (a, c) => [(p[a][0] + p[c][0]) / 2, (p[a][1] + p[c][1]) / 2], H = m(23, 24), S0 = m(11, 12), x = S0[0] - H[0], y = S0[1] - H[1], at = (t, k) => [H[0] + x * t + y * k, H[1] + y * t - x * k], q = p.slice(0, 33); q[33] = at(1 / 3, b[0]); q[34] = at(2 / 3, b[1]); return q; }
function chrBow(p) { if (!p[34]) return null; const m = (a, c) => [(p[a][0] + p[c][0]) / 2, (p[a][1] + p[c][1]) / 2], H = m(23, 24), S0 = m(11, 12), x = S0[0] - H[0], y = S0[1] - H[1], l = x * x + y * y || 1; return [33, 34].map(j => ((p[j][0] - H[0]) * y - (p[j][1] - H[1]) * x) / l); }
// La moyenne de plusieurs positions [points, poids] : chaque os garde sa longueur moyenne et prend sa direction moyenne. Le pied d'appui revient au sol.
function chrMean(A, s) {
  if (A.length === 1) return A[0][0]; const W = A.reduce((a, x) => a + x[1], 0), av = f => A.reduce((a, [p, w]) => a + w * f(p), 0) / W, mid = (p, a, b) => [(p[a][0] + p[b][0]) / 2, (p[a][1] + p[b][1]) / 2], o = A[0][0].map(z => z.slice());
  const bone = (F, G) => { let x = 0, y = 0, l = 0; for (const [p, w] of A) { const a = F(p), b = G(p), dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1e-6; x += w * dx / n; y += w * dy / n; l += w * n; } const n = Math.hypot(x, y) || 1; return [x / n * l / W, y / n * l / W]; };
  const H = p => mid(p, 23, 24), S = p => mid(p, 11, 12), h = [av(p => H(p)[0]), av(p => H(p)[1])], t = bone(H, S), sh = [h[0] + t[0], h[1] + t[1]];
  for (const j of [23, 24]) o[j] = [h[0] + av(p => p[j][0] - H(p)[0]), h[1] + av(p => p[j][1] - H(p)[1])]; for (const j of [11, 12]) o[j] = [sh[0] + av(p => p[j][0] - S(p)[0]), sh[1] + av(p => p[j][1] - S(p)[1])];
  for (const [j, k] of CRO_KID) { const d = k ? bone(p => p[k], p => p[j]) : bone(S, p => p[j]), a = k ? o[k] : sh; o[j] = [a[0] + d[0], a[1] + d[1]]; }
  const F = s === 'D' ? [30, 32] : [29, 31], low = p => Math.max(p[F[0]][1], p[F[1]][1]), dy = av(low) - low(o), B = A.map(x => [chrBow(x[0]), x[1]]).filter(x => x[0]), bw = B.reduce((a, x) => a + x[1], 0), q = o.slice(0, 33).map(z => [z[0], z[1] + dy]); return B.length ? chrSp(q, [0, 1].map(j => B.reduce((a, x) => a + x[0][j] * x[1], 0) / bw)) : q;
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
// Le dos à viser : gainé, avec ses courbes naturelles (petit creux des reins, haut du dos légèrement arrondi), la tête dans le prolongement. En position « prêt » et au départ, le creux
// s'efface : le dos est long et plat. C'est la consigne des entraîneurs ; aucune étude ne donne un angle de vertèbre à viser en sprint.
var CRO_BK = {set: [.012, .04], acc: [0, .035], run: [-.022, .035]};
function chrKit(D) { const P = D.flatMap(b => (b.A || b.P).map(p => p.p)).filter(p => chrSane(p, 'x', '')), q = (f, x) => { const L = P.flatMap(f).sort((a, b) => a - b); return L[Math.floor((L.length - 1) * x)]; }, two = (a, b) => p => [chrLen(p, a, b), chrLen(p, a + 1, b + 1)], M = (p, a, b) => [(p[a][0] + p[b][0]) / 2, (p[a][1] + p[b][1]) / 2], ds = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); if (!P.length) return null;
  // Vu de côté, un membre qui part vers la caméra a l'air plus court : on prend le haut du paquet, pas le milieu.
  return {th: q(two(23, 25), .7), sh: q(two(25, 27), .7), ft: q(two(27, 31), .7), hl: q(two(27, 29), .5), tr: q(p => [ds(M(p, 11, 12), M(p, 23, 24))], .6), ua: q(two(11, 13), .75), fa: q(two(13, 15), .75), hd: q(p => [ds(M(p, 7, 8), M(p, 11, 12))], .5)}; }
function chrIdeal(p, i, K) {
  if (!K) return null; const R = Math.PI / 180, o = Array.from({length: 33}, () => [0, 0]), v = (l, t) => [Math.sin(t * R) * l, Math.cos(t * R) * l], add = (a, b) => [a[0] + b[0], a[1] + b[1]], r = p.p, mid = (a, b) => [(r[a][0] + r[b][0]) / 2, (r[a][1] + r[b][1]) / 2], h = Math.min(.085, K.ft * .6), tx = Math.sqrt(Math.max(1e-4, K.ft ** 2 - h * h)), hx = Math.sqrt(Math.max(4e-4, K.hl ** 2 - h * h));
  // Le pied : à plat, puis tourné pointe en bas.
  const foot = (a, g) => { const t = (x, y) => { const c = Math.cos(g * R), s = Math.sin(g * R); return [o[27 + a][0] + x * c - y * s, o[27 + a][1] + x * s + y * c]; }; o[31 + a] = t(tx, h); o[29 + a] = t(-hx, h); }, body = lean => { const s = v(-K.tr, -lean), H = add(s, v(-K.hd, -lean * .9)); o[11] = o[12] = s; o[7] = o[8] = H; o[0] = add(H, v(.12, 90 - lean * .9)); return s; };
  if (p.k === 'set') { // Les mains sous les épaules, le buste un peu plus bas que les hanches ; les pieds dans les blocs.
    const ar = Math.max(1, .66 / (K.ua + K.fa)), arm = (K.ua + K.fa) * ar, dn = Math.sin(15 * R) * K.tr, S0 = [Math.cos(15 * R) * K.tr, dn], top = -(arm + dn); o[11] = o[12] = S0; o[7] = o[8] = add(S0, v(K.hd, 72)); o[0] = add(o[7], v(.12, -12)); o[13] = o[14] = add(S0, [0, K.ua * ar]); o[15] = o[16] = add(S0, [0, arm]);
    const d = r[31][0] + r[27][0] > r[32][0] + r[28][0] ? 0 : 1, leg = (a, kn, ay, sg, g) => { let D2 = Math.sqrt(K.th ** 2 + K.sh ** 2 - 2 * K.th * K.sh * Math.cos(kn * R)); const y = -top - ay; D2 = Math.min(.995 * (K.th + K.sh), Math.max(D2, y * 1.02)); const x = sg * Math.sqrt(Math.max(0, D2 * D2 - y * y)), A = Math.acos(clamp((K.th ** 2 + D2 ** 2 - K.sh ** 2) / (2 * K.th * D2), -1, 1)) / R, t = Math.atan2(x, y) / R + A; o[25 + a] = v(K.th, t); o[27 + a] = [x, y]; foot(a, g); }; const up = g => tx * Math.sin(g * R) + h * Math.cos(g * R); leg(d, 92, up(42), -1, 42); leg(1 - d, 115, up(55) + .05, -1, 55);
    return chrSp(o.map(z => [z[0], z[1] + top]), CRO_BK.set); }
  const u = p.k === 'exit' ? -1 : i === 0 ? Math.min(7, p.n ?? (typeof p.lab === 'number' ? p.lab : 2)) : CRO_U[i], T = CRO_ID[p.k === 'td' ? 'td' : 'off'], j = Math.max(1, T.findIndex(x => x[0] >= u)), A = T[j - 1], B = T[j], w = clamp((u - A[0]) / (B[0] - A[0]), 0, 1), [, lean, th, sh, t2, k2, ft] = A.map((x, k) => x + (B[k] - x) * w);
  const a = p.k === 'exit' ? (r[31][1] > r[32][1] ? 0 : 1) : p.s === 'D' ? 1 : 0, f = 1 - a; o[25 + a] = v(K.th, th); o[27 + a] = add(o[25 + a], v(K.sh, -sh)); foot(a, ft); o[25 + f] = v(K.th, t2); { const b = t2 - (180 - k2); o[27 + f] = add(o[25 + f], v(K.sh, b)); foot(f, -b - 4); }
  const S0 = body(lean), sR = mid(11, 12), hR = mid(23, 24), turn = lean - Math.atan2(sR[0] - hR[0], hR[1] - sR[1]) / R; for (const x of [0, 1]) { const g = (c, d, l) => v(l, Math.atan2(r[d][0] - r[c][0], r[d][1] - r[c][1]) / R - turn); o[13 + x] = add(S0, g(11 + x, 13 + x, K.ua)); o[15 + x] = add(o[13 + x], g(13 + x, 15 + x, K.fa)); }
  const low = Math.max(o[31 + a][1], o[29 + a][1]); return chrSp(o.map(z => [z[0], z[1] - low]), lean > 30 ? CRO_BK.acc : CRO_BK.run);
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
  if (!chrIm()) return D; let last = '';
  for (const b of D) { const G = [], out = []; for (const p of b.P) { if (p.k === 'set' || p.k === 'exit') { out.push(p); continue; } const o = G.at(-1); if (o?.n === p.n) o.L.push(p); else G.push({n: p.n, see: p.see, L: [p]}); }
    for (const o of G) { if (o.see === last) continue; last = o.see; out.push(...o.L); } b.P = out; }
  return D;
}
// v274 : en courant, les jambes alternent toujours. Le côté de chaque appui suit donc son rang (un appui pas vu compte aussi), choisi par la majorité : une seule erreur
// de gauche et droite faisait disparaître une bonne image.
function chrLeg(c) {
  const T = c.L.filter(x => x.n >= 0).sort((a, b) => a.n - b.n || a.t - b.t), m = new Map(); for (const x of T) if (!m.has(x.n)) m.set(x.n, x); const A = [...m.values()], dt = A.slice(1).map((x, i) => (x.t - A[i].t) / Math.max(1, x.n - A[i].n)).sort((a, b) => a - b), md = dt[dt.length >> 1] || 1; let r = 0, v = 0; const R = new Map();
  A.forEach((x, i) => { if (i) r += Math.max(1, Math.round((x.t - A[i - 1].t) / md)); R.set(x.n, r); v += (r % 2 ? -1 : 1) * (x.s === 'G' ? 1 : -1); }); const s0 = v >= 0 ? 'G' : 'D', o = s0 === 'G' ? 'D' : 'G'; const f = n => R.has(n) ? R.get(n) % 2 ? o : s0 : ''; f.r = n => R.get(n); return f;
}
/* v275, ses mots : « 10, 20 mètres, tu mets premier appui, deuxième appui. Il faut que tu mettes combien d'appuis on est ». Au départ, on les compte sur la vidéo. Plus loin, la vidéo ne
   montre que quelques mètres : le numéro est calculé avec la longueur de ses pas, qui grandit du bloc jusqu'à pleine vitesse (Nagahara 2014 : 60 m filmés en entier), calée sur sa longueur
   de pas à pleine vitesse quand elle est mesurée, sinon 1,2 fois sa taille. C'est une estimation : « ≈ » devant. Le côté du pied suit : les impairs sont le pied du 1er appui. */
function chrFoot() { const L = TV.list().filter(v => chrOk(v) && v.an.ph === 'vmax' && +v.an.key?.len > 1.6 && +v.an.key.len < 2.7).slice(0, 5).map(v => +v.an.key.len).sort((a, b) => a - b), m = L.length ? L[L.length >> 1] : 1.2 * (+S.profile?.height || 177) / 100, X = [.45]; for (let n = 1; X.at(-1) < 100 && n < 90; n++) X.push(X.at(-1) + m * (1 - .55 * Math.exp(-n / 6.5))); return X; }
// Une seule image donne une ligne un peu tremblée : on la mêle à sa ligne habituelle au même moment du pas, et les reins et le haut du dos ne partent jamais à l'opposé.
function chrData0(x) { const S2 = new Map(); for (const k of ['td', 'off', 'set', 'exit']) { const L = x.L.filter(q => q.k === k && q.sp).map(q => q.sp); if (L.length) S2.set(k, [0, 1].map(j => { const A = L.map(z => z[j]).sort((a, b) => a - b); return A[A.length >> 1]; })); } return {...x, L: x.L.map(q => { const m = S2.get(q.k); let b = m; if (q.sp) { b = q.sp.map((z, j) => .5 * z + .5 * m[j]); const c = (b[0] + b[1]) / 2, h = clamp((b[1] - b[0]) / 2, -.035, .035); b = [c - h, c + h]; } return {...q, p: chrSp(q.p, b)}; })}; }
async function chrData(B) {
  const C = {}; for (const id of new Set(B.flatMap(b => b.L.map(v => v.id)))) C[id] = await TV.cuts(TV.list().find(v => v.id === id)); for (const v of B[0].alt || []) C[v.id] ||= await TV.cuts(v); for (const k in C) if (C[k]?.L) C[k] = chrData0(C[k]); const im = chrIm(), FT = chrFoot(); let ft = '', num = 0;
  const first = (m, foot) => { let n = Math.max(num + 1, FT.findIndex(x => x >= m) + 1 || FT.length); if (foot && ft && (n % 2 === 1) !== (foot === ft)) n++; return n; };
  return B.map(b => {
    const X = b.L.map((v, k) => ({v, C: C[v.id], z: b.z[k]})).filter(x => x.C?.L?.length); b = {...b, no: b.L.filter(v => !C[v.id]?.L?.length).map(v => v.id)}; if (!X.length) return {...b, P: []}; const P = [];
    if (im) { const {v, C: c, z} = X[0], lg = chrLeg(c), put = (y, lab) => { const x = y.n >= 0 ? {...y, s: lg(y.n) || y.s} : y; P.push({...x, v, see: (c.dir < 0) === (x.s === 'G') ? 'D' : 'G', id: `${v.id}|${v.an?.at || ''}|${x.i}|${x.k}`, lab}); }; const see = x => x && x.im && !x.no;
      if (b.i === 0) { for (const k of ['set', 'exit']) { let x = c.L.find(q => q.k === k), w = v; if (k === 'set' && !see(x)) for (const a of b.alt || []) { const y = C[a.id]?.L.find(q => q.k === 'set'); if (see(y)) { x = y; w = a; break; } } if (see(x)) P.push({...x, v: w, see: '', id: `${w.id}|${w.an?.at || ''}|${x.i}|${x.k}`, lab: k === 'set' ? 'Prêt' : 'Sortie'}); } }
      const L = chrSteps(c, z, b.i), R = new Map(); let n0 = 0, r0 = 0; L.forEach((o, j) => { const s = lg(o.n) || o.s, r = lg.r(o.n) ?? o.n; if (b.i === 0) { if (!ft && j === 0) ft = o.n % 2 ? (s === 'G' ? 'D' : 'G') : s; R.set(o.n, o.n + 1); return; } if (!n0) { n0 = first(z.z[1] - z.z[0] > 10 && z.sure ? Math.max(10 * b.i, z.z[0]) : z.z[0], s); r0 = r; } R.set(o.n, n0 + r - r0); });
      for (const o of L) { const n = R.get(o.n); num = Math.max(num, n); for (const k of ['td', 'off']) if (see(o[k]) && chrSane(o[k].p, k, '')) put(o[k], b.i === 0 ? n - 1 : '≈ ' + chrLab(n - 1)); } return {...b, P}; }
    const T = X.map(x => chrSteps(x.C, x.z, b.i)), mean = (sel, k, s) => { const A = []; T.forEach(L => { const M = L.filter(sel).map(o => o[k] && !o[k].no && [o[k].p, o.s]).filter(Boolean); for (const [p, q] of M) A.push([q === s ? p : CRO_SW(p), 1 / M.length]); }); const G = chrTyp(A, k, s); return G.length ? {k, s, p: chrMean(G, s), m: G.length} : null; };
    if (b.i === 0) { const ot = s => s === 'G' ? 'D' : 'G', V = T.flatMap(L => L.map(o => o.n % 2 ? ot(o.s) : o.s)), s0 = V.filter(x => x === 'G').length * 2 >= V.length ? 'G' : 'D'; ft = s0;
      // Prêt et sortie : la même jambe devant pour toutes les vidéos de la moyenne.
      for (const k of ['set', 'exit']) { const A = X.map((x, j) => { const q = x.C.L.find(z => z.k === k && !z.no), o = T[j][0], f = o && (o.n % 2 ? ot(o.s) : o.s); return q && [f && f !== s0 ? CRO_SW(q.p) : q.p, 1]; }).filter(Boolean), G = chrTyp(A, k, ''); if (G.length) P.push({k, s: '', p: chrMean(G, ''), lab: k === 'set' ? 'Prêt' : 'Sortie'}); }
      const N = Math.min(8, Math.max(...T.map(L => L.length ? L.at(-1).n + 1 : 0))); for (let n = 0; n < N; n++) { if (!T.some(L => L.some(o => o.n === n))) continue; const s = n % 2 ? ot(s0) : s0; for (const k of ['td', 'off']) { const x = mean(o => o.n === n, k, s); if (x) { P.push({...x, lab: n}); num = n + 1; } } } }
    else { ft ||= 'G'; const end = FT.findIndex(x => x >= 10 * b.i + 10), n0 = first(10 * b.i), n1 = Math.max(n0 + 3, end < 0 ? FT.length : end); for (let n = n0; n <= n1; n++) { const s = n % 2 ? ft : ft === 'G' ? 'D' : 'G', own = T.some(L => L.some(o => o.s === s)); for (const k of ['td', 'off']) { const x = mean(own ? o => o.s === s : () => true, k, s); if (x) P.push({...x, lab: '≈ ' + chrLab(n - 1)}); } num = n; } }
    return {...b, P}; });
}
// Le pied d'appui pile sur la piste (le sol lu dans la vidéo peut être faux de quelques centimètres).
var chrSol = p => { if (p.k !== 'td' && p.k !== 'off' || !p.s) return 0; const o = p.s === 'D' ? 1 : 0, y = Math.max(p.p[29 + o][1], p.p[31 + o][1]); return Math.abs(y) < .16 ? -y : 0; };
var CRO_LEG = 52, CRO_GY = 142, CRO_H = 206;
// v274, ses mots : « chronophotographie, voilà le nom […] peut-être une image tous les mètres […] il faut que ça soit régulier ». Le même écart entre toutes les images : la pose puis
// le décollage de chaque appui, soit à peu près une image par mètre en pleine course. Jamais une image entre deux : la moyenne mêlerait un pied au sol et un pied en l'air.
var chrX = p => p._x ||= [-Math.min(...[15, 16, 25, 26, 27, 28, 29, 30, 31, 32].map(j => p.p[j][0]), -.25), Math.max(...[7, 15, 16, 25, 26, 27, 28, 31, 32].map(j => p.p[j][0]), .25)];
var CRO_PAS = 1.9;
function chrLab(l) { return typeof l === 'number' ? (l ? `${l + 1}e appui` : '1er appui') : l; }
// La bande : celle de la page, ou celle en grand quand elle est ouverte. k : le grossissement.
var chrW = () => document.querySelector('.chfs .chw') || document.querySelector('.card.chr .chw');
// v275, ses mots : « le gris au fondu, c'est pas très beau. Peut-être changer », « que ça fasse professionnel ». Un fond uni de studio, le même partout, et une ligne de piste fine.
var CRO_BG = '#565D68';
// Une toile par case (un téléphone refuse une toile de 15 000 points de large) : chacune dessine aussi ce qui dépasse de ses voisines.
function chrDraw() {
  const wr = chrW(), D = CRO.D; if (!wr || !D) return; const im = chrIm(), L = CRO_LEG, X = [], fs = !!wr.closest('.chfs'), k = fs ? clamp(wr.clientHeight / CRO_H, 1, 3) : 1; let x = 0;
  for (const b of D) { const w = b.P.length ? Math.max(120, b.P.length * CRO_PAS * L + 16) : 120; X.push([x, w]); x += w; } CRO.X = X.map(z => z.map(v => v * k)); const dpr = Math.min(fs ? 2 : 2.5, devicePixelRatio || 1), cvs = [...wr.querySelectorAll('.chcv canvas')]; wr.querySelectorAll('.chl [data-chi]').forEach((e, i) => { e.style.width = X[i][1] * k + 'px'; });
  const cs = getComputedStyle(wr), fg = cs.color, f2 = cs.getPropertyValue('--fg2') || '#999', y0 = CRO_GY, col = b => b?.s != null ? chrCol(b.s) : null, idl = chrId(), KT = idl ? chrKit(D) : null, M = [], N = [];
  D.forEach((b, i) => { const [a, w] = X[i]; let q = a + (w - b.P.length * CRO_PAS * L) / 2; for (const p of b.P) { const pw = CRO_PAS * L, [xl, xr] = chrX(p), n = N.at(-1); if (n && n.i === i && n.l === p.lab) n.b = q + pw; else N.push({i, l: p.lab, a: q, b: q + pw}); M.push({p, b, i, hx: q + pw / 2 + (xl - xr) / 2 * L, gy: CRO_GY + chrSol(p) * L}); q += pw; } });
  for (const m of M) if (KT) m.q = chrIdeal(m.p, m.i, KT);
  X.forEach(([tx, tw], t) => { const cv = cvs[t]; if (!cv) return; cv.width = Math.ceil(tw * k * dpr); cv.height = Math.round(CRO_H * k * dpr); cv.style.width = tw * k + 'px'; cv.style.height = CRO_H * k + 'px'; const g = cv.getContext('2d'); g.scale(cv.width / tw, k * dpr); g.translate(-tx, 0); const F = (w, z) => { g.font = `${w} ${z}px system-ui,-apple-system,Roboto,sans-serif`; };
    g.fillStyle = CRO_BG; g.fillRect(tx - 1, 0, tw + 2, y0 + 1);
    for (let i = Math.max(0, t - 1); i <= Math.min(9, t + 1); i++) { const b = D[i], [a, w] = X[i], c = col(b); g.textAlign = 'center';
      if (c) { g.fillStyle = c; g.globalAlpha = b.q === 2 ? 1 : .45; g.fillRect(a, y0, w + .5, 6); g.globalAlpha = 1; } else { g.fillStyle = f2; g.globalAlpha = .35; g.fillRect(a, y0, w + .5, 6); g.globalAlpha = 1; }
      if (!b.P.length) { g.fillStyle = 'rgba(255,255,255,.78)'; F(600, 13); g.fillText(chrT(b.v ? 'Image illisible' : 'Pas filmé'), a + w / 2, CRO_GY - 62); } }
    // Les mètres, posés sur la piste.
    for (let i = 0; i <= 10; i++) { const a = i < 10 ? X[i][0] : x; if (a < tx - 60 || a > tx + tw + 60) continue; g.fillStyle = fg; g.fillRect(clamp(a - 1, 0, x - 2), y0, 2, 14); g.textAlign = i === 0 ? 'left' : i === 10 ? 'right' : 'center'; F(700, 14); g.fillText(10 * i + ' m', clamp(a, 4, x - 4), y0 + 54); }
    const Z = M.filter(m => m.hx > tx - 130 && m.hx < tx + tw + 130);
    for (const {p, b, hx, gy} of Z) { g.globalAlpha = b.q === 2 ? 1 : .6; const I = im && CRO.img.get(p.id);
      if (I) { g.save(); g.translate(hx, gy); g.imageSmoothingQuality = 'high'; g.filter = 'brightness(1.22) contrast(1.03)'; g.drawImage(I.b, I.x0 * L, I.y0 * L, I.w * L, I.w * L); g.filter = 'none'; g.restore(); } else if (!im) { if (idl) g.globalAlpha *= .6; chrMan(g, p, hx, gy, L, '#fff'); } } g.globalAlpha = 1;
    F(600, 12); g.fillStyle = f2; g.textAlign = 'center'; for (const n of N) if (Math.abs((n.a + n.b) / 2 - tx - tw / 2) < tw / 2 + 80) g.fillText(chrT(chrLab(n.l)), (n.a + n.b) / 2, y0 + 30);
    for (const m of Z) if (m.q) chrMan(g, {p: m.q}, m.hx, CRO_GY, L, fg, CRO_GO, im ? .72 : 1); });
}
// Le bonhomme : gauche et droite gardent leurs couleurs, comme sur la vidéo.
function chrMan(g, p, hx, gy, L, fg, one, z = 1) {
  const q = j => [hx + p.p[j][0] * L, gy + p.p[j][1] * L], m = (a, b) => { const A = q(a), B = q(b); return [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; }, ln = (P, c, w) => { g.beginPath(); P.forEach((z, i) => i ? g.lineTo(...z) : g.moveTo(...z)); g.strokeStyle = c; g.lineWidth = w; g.stroke(); }; g.lineCap = g.lineJoin = 'round'; const h = m(23, 24), s = m(11, 12), hd = m(7, 8), A = g.globalAlpha;
  // Le dos : une courbe qui passe par le bassin, les reins, le haut du dos et les épaules, puis le cou jusqu'à la tête. La tête : un rond, et un petit trait du côté du nez.
  const no = q(0), nx = no[0] - hd[0], ny = no[1] - hd[1], nl = Math.hypot(nx, ny), back = (c, w) => { const nk = [hd[0] + (s[0] - hd[0]) * .5, hd[1] + (s[1] - hd[1]) * .5], P = p.p[34] ? [h, q(33), q(34), s, nk] : [h, s, nk]; g.beginPath(); g.moveTo(...P[0]); for (let i = 0; i < P.length - 1; i++) { const a = P[i - 1] || P[i], b = P[i], d = P[i + 1], e = P[i + 2] || d; g.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1]); } g.strokeStyle = c; g.lineWidth = w; g.stroke(); },
    head = (r, c, w) => { g.beginPath(); g.arc(hd[0], hd[1], r, 0, 7); g.strokeStyle = c; g.lineWidth = w; g.stroke(); if (nl > .02 * L) ln([[hd[0] + nx / nl * r, hd[1] + ny / nl * r], [hd[0] + nx / nl * r * 1.42, hd[1] + ny / nl * r * 1.42]], c, w); };
  if (one) { // La posture à viser : d'une seule couleur, un bord sombre pour se lire sur la photo.
    for (const [c, e] of [['rgba(0,0,0,.6)', 2.4], [one, 0]]) { for (const o of [0, 1]) { ln([h, q(25 + o), q(27 + o), q(31 + o)], c, 3 * z + e); ln([s, q(13 + o), q(15 + o)], c, 2 * z + e); } back(c, 3.2 * z + e); head(.14 * L, c, 2.4 * z + e); } return; }
  const side = o => { const c = o ? '#FF9F0A' : '#5AC8FA'; ln([h, q(25 + o), q(27 + o), q(31 + o)], c, 3.6); g.globalAlpha = A * .75; ln([s, q(13 + o), q(15 + o)], c, 2.4); g.globalAlpha = A; }; side(1); side(0); back(fg, 4); head(.15 * L, fg, 2.6);
}
// En défilant : la case sous les yeux. Tout à gauche c'est 0 m, tout à droite 100 m.
function chrAt() { const w = chrW(), X = CRO.X; if (!w || !X) return null; const t = X[9][0] + X[9][1], m = t - w.clientWidth; if (m <= 0) return null; const x = Math.max(0, Math.min(1, w.scrollLeft / m)) * t; const i = X.findIndex(([a, l]) => x < a + l); return i < 0 ? 9 : i; }
/* v275, ses mots : « il y a des images qui n'arrivent pas en même temps, et qui arrivent après ou pas du tout. Quand j'ouvre le truc, toutes les images soient déjà dans le truc ».
   · chrPrep : les images se préparent toutes seules, d'avance, quand l'appli est ouverte et qu'il n'y touche pas. Elles restent gardées dans le téléphone.
   · À l'ouverture, tout est montré d'un coup, jamais une par une. S'il en manque encore, un trait dit où ça en est, puis tout arrive ensemble.
   · Une seule découpe à la fois ; la page ouverte passe devant la préparation. */
var chrKeyOf = v => v.id + '|' + (v.an?.at || '');
// Combien d'images nettes dans chaque vidéo déjà préparée : le même jour, on montre celle qui en a le plus.
var chrQ = () => { if (!CRO.qn) try { CRO.qn = JSON.parse(localStorage.getItem('tnr-chrq') || '{}'); } catch (e) { CRO.qn = {}; } return CRO.qn; };
var chrNeed = C => (C?.L || []).filter(x => !x.im && !x.no);
async function chrCut(v, L, on) { CRO.want = (CRO.want || 0) + 1; const before = CRO.lock || Promise.resolve(); let free; CRO.lock = new Promise(r => { free = r; }); await before; CRO.want--; try { await TV.cut(v, L, on); } finally { free(); } }
// Tout ce qu'il faut pour ces cases. say(fait, total). Au départ, si « prêt » est collé à un autre coureur, on prend celui d'une autre vidéo de départ.
async function chrReady(B, live, say) {
  const V = [...new Map(B.filter(b => b.v).map(b => [b.v.id, b.v])).values()], J = []; let n = 0, all = 0; for (const v of V) { const C = await TV.cuts(v), L = chrNeed(C); if (L.length) { J.push([v, L]); all += L.length; } }
  for (const [v, L] of J) { if (!live()) return false; say(n, all); await chrCut(v, L, async () => { say(++n, all); return live(); }); }
  const b = B[0], ok = async v => { const x = (await TV.cuts(v))?.L.find(q => q.k === 'set'); return x ? x.im && !x.no ? 1 : x.no ? 0 : x : 0; };
  if (b.v && await ok(b.v) !== 1) for (const a of b.alt || []) { let r = await ok(a); if (r && r !== 1) { if (!live()) return false; await chrCut(a, [r], async () => live()); r = await ok(a); } if (r === 1) break; }
  return live();
}
function chrLoad(t, p) { const e = chrW()?.querySelector('.chload'); if (!e) return; e.hidden = t == null; if (t != null) { e.querySelector('span').textContent = t; e.querySelector('b').style.width = Math.round(100 * (p || 0)) + '%'; } }
async function chrFill() {
  const wr = chrW(); if (!wr) return; if (!wr._on) { wr._on = 1; wr.addEventListener('scroll', () => { if (chrW() !== wr) return; CRO.sc = wr.scrollLeft; if (Date.now() < (CRO.lk || 0) || CRO.rf) return; CRO.rf = requestAnimationFrame(() => { CRO.rf = 0; const i = chrAt(); if (i != null) chrGo(i, true); }); }, {passive: true}); }
  const key = B => (chrIm() ? 'im' : 'bon') + B.map(b => b.L.concat(b.alt || []).map(chrKeyOf).join('+') || '-').join(); let B = chrBoxes(), sig = key(B);
  const same = CRO.D && CRO.sig === sig; if (same) { CRO.D.forEach((b, i) => { b.s = B[i].s; }); if (CRO.full) { chrDraw(); CRO.lk = Date.now() + 120; wr.scrollLeft = CRO.sc; } } if (CRO.sig === sig && (CRO.full || CRO.busy)) { if (CRO.busy && CRO.say) chrLoad(...CRO.say); return; }
  const job = ++CRO.job, live = () => job === CRO.job; CRO.sig = sig; CRO.busy = true; CRO.full = false; CRO.say = null; const first = !CRO.D || CRO.mode !== chrIm() || CRO.dk !== CRO.pk; CRO.mode = chrIm(); CRO.dk = CRO.pk;
  const wait = setTimeout(() => { if (live() && !CRO.full) { CRO.say ||= ['Préparation de tes images', 0]; chrLoad(...CRO.say); } }, 220);
  try { let D = await chrData(B); if (!live()) return;
    // Une vidéo sans ses images sur ce téléphone laisse la place aux autres.
    for (let k = 0; k < 6; k++) { const no = [...new Set(D.flatMap(b => b.no))].filter(id => !CRO.no.has(id)); if (!no.length) break; no.forEach(id => CRO.no.add(id)); B = chrBoxes(); CRO.sig = key(B); D = await chrData(B); if (!live()) return; if (!B[CRO.i]?.v) CRO.i = (B.find(b => b.v) || B[0]).i; }
    if (chrIm()) { if (!VS.on) { await chrReady(B, () => live() && !VS.on, (n, t) => { if (!live()) return; CRO.say = [`Préparation de tes images · ${n} sur ${t}`, n / t]; if (n) chrLoad(...CRO.say); }); if (!live()) return; }
      D = await chrData(B); const U = new Map(D.flatMap(b => b.P).filter(p => p.im && !CRO.img.has(p.id)).map(p => [p.id, p])); await Promise.all([...U.values()].map(async p => { try { CRO.img.set(p.id, {b: await createImageBitmap(p.im), x0: p.x0, y0: p.y0, w: p.w}); } catch (e) {} })); if (!live()) return; }
    CRO.D = chrAlt(D); CRO.full = !(chrIm() && VS.on); clearTimeout(wait); chrLoad(null); chrDraw(); chrTop(); const w2 = chrW(); if (first) chrSee(); else if (w2) { CRO.lk = Date.now() + 120; w2.scrollLeft = CRO.sc; }
  } catch (e) { console.error(e); if (live()) chrLoad(null); } finally { clearTimeout(wait); if (live()) CRO.busy = false; }
}
// D'avance : d'abord les vidéos montrées, puis les autres, une par une, seulement quand il ne touche à rien.
async function chrPrep() {
  const calm = n => performance.now() - (ONE.act || 0) > n, pane = P.stack.at(-1)?.key === 'side', free = () => !VS.on && !S.live && !document.hidden && (!P.stack.length || P.stack.at(-1)?.key === 'side') && !CRO.want && !CRO.busy; if (CRO.pp || !S.rd?.app || !free() || !calm(6000)) return;
  const V = chrAll().map(x => x.v); if (!V.length) return; const mk = '4:' + V.map(chrKeyOf).sort().join(); try { if (localStorage.getItem('tnr-chrok') === mk) return; } catch (e) {} CRO.pp = true; let all = true, did = false;
  try { const im = new Set(chrBoxes().flatMap(b => b.L.map(v => v.id))); V.sort((a, b) => im.has(b.id) - im.has(a.id));
    for (const v of V) { const C = await TV.cuts(v), L = chrNeed(C); if (!L.length) continue; if (!free()) { all = false; break; } did = true; await chrCut(v, L, async () => free() && calm(2500)); if (chrNeed(await TV.cuts(v)).length) { all = false; break; } }
    { const Q = {}; for (const v of V) { const C = await TV.cuts(v); if (C && !chrNeed(C).length) Q[chrKeyOf(v)] = C.L.filter(x => x.im && chrSane(x.p, x.k, '')).length; } CRO.qn = Q; try { localStorage.setItem('tnr-chrq', JSON.stringify(Q)); } catch (e) {} }
    if (all) try { localStorage.setItem('tnr-chrok', mk); } catch (e) {} if (did && pane && !CRO.busy && chrW()) { CRO.sig = ''; chrFill(); }
  } catch (e) { console.error(e); } finally { CRO.pp = false; }
}
setInterval(() => { if (!document.hidden) { chrPrep(); if (!VS.on && !CRO.full && !CRO.busy && chrW()) chrFill(); } }, 10000);
function chrSee(soft) { const w = chrW(), X = CRO.X; if (!w || !X?.[CRO.i]) return; const t = X[9][0] + X[9][1], [a, l] = X[CRO.i], x = CRO.i === 0 ? 0 : a + l / 2, s = x / t * Math.max(0, t - w.clientWidth); CRO.lk = Date.now() + (soft ? 700 : 120); if (soft && !matchMedia('(prefers-reduced-motion:reduce)').matches) w.scrollTo({left: s, behavior: 'smooth'}); else w.scrollLeft = s; CRO.sc = s; }
/* ---------- à l'horizontale ----------
   v275, ses mots : « le petit bouton tourner le téléphone pour voir la chronophotographie en plus grand, à l'horizontale », « les séances, que je puisse la mettre en version horizontale ».
   L'écran tourne pour de bon si le téléphone le permet (le clavier suit) ; sinon la page est tournée à l'écran. Rend 'os' ou 'css'. */
async function oTurn() { const f = () => screen.orientation.lock('landscape'); try { await f(); return 'os'; } catch (e) {} if (matchMedia('(pointer:coarse)').matches && screen.orientation?.lock) { try { await document.documentElement.requestFullscreen({navigationUI: 'hide'}); await f(); return 'os'; } catch (e) { if (document.fullscreenElement) await document.exitFullscreen().catch(() => {}); } } return innerWidth > innerHeight ? 'os' : 'css'; }
function oTurnOff() { try { screen.orientation?.unlock?.(); } catch (e) {} if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); }
async function chrFs() {
  if (document.querySelector('.chfs')) { olClose(); return; } oneHap(8); const B = chrBoxes(), d = document.createElement('div'); d.className = 'olay chfs'; d.innerHTML = `<div class="chfs-in"><div class="chfs-t"><h3>Chronophotographie<small>${chrPer() ? esc(document.querySelector('.card.chr .pnav b')?.textContent || '') : '0 à 100 m'}</small></h3>${chrCtl()}<button type="button" class="chrot" data-olx aria-label="Fermer"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>${chrStrip(B)}</div>`;
  for (const ev of ['touchstart', 'touchmove', 'touchend', 'wheel']) d.addEventListener(ev, e => e.stopPropagation(), {passive: true});
  const fit = () => { if (!d.isConnected) return; d.classList.toggle('rot', innerHeight > innerWidth); if (CRO.full) { chrDraw(); chrSee(); } }, out = () => { if (!document.fullscreenElement && d._fs && OL.on?.d === d) olClose(); };
  olClose(); OL.on = {d, tok: Date.now(), close: () => { removeEventListener('resize', fit); document.removeEventListener('fullscreenchange', out); oTurnOff(); chrDraw(); chrSee(); }}; document.body.appendChild(d); bkSoon(); fit(); chrFill().then(fit); addEventListener('resize', fit); document.addEventListener('fullscreenchange', out); await oTurn(); d._fs = !!document.fullscreenElement; fit();
}
// Une autre période : les commandes, la bande et les points changent ; la page ne bouge pas.
function chrTurn() { const c = document.querySelector('.card.chr'); if (!c) return; c.querySelector('.chq').innerHTML = chrPq(); const B = chrBoxes(); if (!B[CRO.i]?.v) CRO.i = (B.find(x => x.v) || B[0]).i; chrTop(); chrFill(); if (CRO.full) chrSee(); }
function chrGo(i, stay) { if (CRO.i === i) return; oneHap(8); CRO.i = i; chrTop(); if (!stay) chrSee(true); }
function chrTop() { const c = document.querySelector('.card.chr'), b = c && chrBoxes()[CRO.i]; if (!b) return; document.querySelectorAll('.chl [data-chi]').forEach((x, i) => x.setAttribute('aria-pressed', i % 10 === CRO.i)); const t = document.createElement('template'); t.innerHTML = chrBox(b); c.querySelector('.chb').replaceWith(t.content.firstElementChild); }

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
  if ((b = at('[data-chm]'))) { oneHap(8); if (chrIm() === (b.dataset.chm === 'im')) return; S.app = {...(S.app || {}), chr2: b.dataset.chm}; document.querySelectorAll('[data-chm]').forEach(x => x.setAttribute('aria-pressed', x.dataset.chm === b.dataset.chm)); { const B = chrBoxes(); if (!B[CRO.i]?.v) CRO.i = (B.find(x => x.v) || B[0]).i; } chrTop(); chrFill(); dbSet('settings/app', {...S.app, updatedAt: new Date().toISOString()}); return; }
  if (at('[data-chfs]')) { chrFs(); return; }
  if ((b = at('[data-chq]'))) { if ((S.app?.chrP || '') === b.dataset.chq) return; oneHap(8); CRO.pk = null; S.app = {...(S.app || {}), chrP: b.dataset.chq}; chrTurn(); dbSet('settings/app', {...S.app, updatedAt: new Date().toISOString()}); return; }
  if ((b = at('[data-chv]'))) { const K = chrKeys(), i = K.indexOf(CRO.pk) + +b.dataset.chv; if (K[i]) { oneHap(8); CRO.pk = K[i]; chrTurn(); } return; }
  if ((b = at('[data-chp]'))) { oneHap(8); S.app = {...(S.app || {}), chrI: !chrId()}; document.querySelectorAll('[data-chp]').forEach(x => x.setAttribute('aria-pressed', chrId())); chrTop(); chrDraw(); dbSet('settings/app', {...S.app, updatedAt: new Date().toISOString()}); return; }
  if ((b = at('[data-vdf]'))) { const [id, k] = b.dataset.vdf.split('|'); TV.open(id, k); }
});
