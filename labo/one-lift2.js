/* ================= v222 · Analyse vidéo de musculation, plus poussée (skill prepa-physique) =================
   Demande d'Oscar (19/12/2026) : un outil vidéo plus poussé pour la musculation et l'haltérophilie. Comme les applis
   de vitesse de barre, mais sans capteur, à partir du bonhomme de MediaPipe déjà trouvé (anaLift) :
   · la vitesse de montée de chaque répétition en m/s (épaules au squat, poignets au soulevé et à l'épaulé, hanches au
     hip thrust), l'amplitude en cm et la perte de vitesse : en dessous de 80 % de la meilleure répétition, la série
     s'arrête (prepa-physique : perte > 20 % = fatigue, Pareja-Blanco 2017) ;
   · le point dur : l'endroit de la montée où ça va le moins vite (angle du genou ou de la hanche à cet instant) ;
   · au squat, les hanches qui montent avant les épaules (« bonjour ») ;
   · au soulevé et aux jambes tendues, la cambrure en haut (à éviter avec son L3) et le trajet de la barre ;
   · une profondeur régulière d'une répétition à l'autre.
   Échelle : la jambe tendue = 0,49 × la taille (± 5 %). Tout se calcule dans le téléphone. */
const L2_BAR = ex => ['deadlift', 'rdl', 'clean', 'snatch', 'jerk', 'pull'].includes(ex) ? 'wr' : ['hipthrust', 'jump'].includes(ex) ? 'hip' : 'sh';
const L2_NAME = {wr: 'aux poignets', hip: 'aux hanches', sh: 'aux épaules'};
Object.assign(LIFT_CUE, {bar: 'Barre collée aux jambes', lumbar: 'Fesses serrées, côtes basses en haut', depthsd: 'Même profondeur à chaque fois'});
Object.assign(AN_IMP, {bar: 7, lumbar: 8, depthsd: 4});

function lift2Calc(v, P, A) {
  const L = anaSmooth(P.F), n = L.length, slow = +v.slow || 1, dtr = P.step / slow, T = P.F.map(f => f.t / slow), ex = A.ex || v.ex || 'squat';
  if (ex === 'jump') return null;
  const idx = [...Array(n).keys()].filter(i => L[i]); if (idx.length < 8) return null;
  const sd = A.side === 'D' ? 'D' : 'G', J = AN_SIDE[sd], pt = (i, j) => L[i][j];
  const legPx = spdPct(idx.map(i => Math.max(anDist(pt(i, 23), pt(i, 27)), anDist(pt(i, 24), pt(i, 28)))), .9), ppm = legPx / (.49 * anH());
  if (!(ppm > 0)) return null;
  const bk = L2_BAR(ex), my = (i, a, b) => (pt(i, a)[1] + pt(i, b)[1]) / 2, mx = (i, a, b) => (pt(i, a)[0] + pt(i, b)[0]) / 2;
  const by = i => L[i] ? (bk === 'wr' ? my(i, 15, 16) : bk === 'hip' ? my(i, 23, 24) : my(i, 11, 12)) : NaN;
  const Y = [...Array(n).keys()].map(by);
  const toeAhead = anMean(idx.map(i => pt(i, J.toe)[0] - pt(i, J.heel)[0])), dir = toeAhead >= 0 ? 1 : -1;
  const trunk = i => anVA((pt(i, J.sh)[0] - pt(i, J.hip)[0]) * dir, pt(i, J.hip)[1] - pt(i, J.sh)[1]);
  const knee = i => anA3(pt(i, J.hip), pt(i, J.knee), pt(i, J.ank)), hipA = i => anA3(pt(i, J.sh), pt(i, J.hip), pt(i, J.knee));
  // Les répétitions : la barre au plus bas (un creux d'au moins 15 % de la jambe), puis jusqu'au plus haut qui suit.
  const w = Math.max(2, Math.ceil(.3 / dtr)), prom = .15 * legPx, B = [];
  for (const i of idx) { let isLow = true, hi = Infinity; for (let j = Math.max(0, i - w); j <= Math.min(n - 1, i + w); j++) if (Number.isFinite(Y[j]) && Y[j] > Y[i]) isLow = false;
    for (let j = Math.max(0, i - 5 * w); j <= Math.min(n - 1, i + 5 * w); j++) if (Number.isFinite(Y[j])) hi = Math.min(hi, Y[j]);
    if (isLow && Y[i] - hi > prom && !B.some(b => Math.abs(b - i) < w)) B.push(i); }
  B.sort((a, b) => a - b);
  const reps = [], oly = OLY.includes(ex), angK = /squat|lunge/.test(ex) ? 'genou' : 'hanche', angF = angK === 'genou' ? knee : hipA;
  B.forEach((ib, k) => {
    const lim = k + 1 < B.length ? B[k + 1] : n - 1; let it = ib; for (let j = ib; j <= lim; j++) if (Number.isFinite(Y[j]) && Y[j] < Y[it]) it = j;
    const rom = Y[ib] - Y[it]; if (!(rom > prom)) return;
    const D = j => (Y[ib] - Y[j]) / rom, fin = j => Number.isFinite(Y[j]);
    // Montée : du dernier passage à 5 % au premier passage à 95 % (entre deux images), robuste au bruit du repérage.
    let a = ib; for (let j = ib; j < it; j++) if (fin(j) && D(j) <= .05) a = j;
    let a1 = a + 1; while (a1 < it && !fin(a1)) a1++;
    let e = it; for (let j = a1; j <= it; j++) if (fin(j) && D(j) >= .95) { e = j; break; }
    let e0 = e - 1; while (e0 > a && !fin(e0)) e0--;
    const lerp = (i0, i1, q) => { const d0 = D(i0), d1 = D(i1); return T[i0] + (d1 > d0 ? Math.min(1, Math.max(0, (q - d0) / (d1 - d0))) : 0) * (T[i1] - T[i0]); };
    const t5 = lerp(a, a1, .05), t95 = e0 >= a ? lerp(e0, e, .95) : T[e], tw = t95 - t5; if (!(tw > 0)) return;
    // Les 5 % du bas et du haut sont lents (la barre repart de zéro, puis ralentit en haut, d'autant plus que genou et
    // hanche presque tendus ne la montent presque plus). Montée en cloche : 5 % à 95 % = 71 % du temps ; cloche dans les
    // articulations (squat simulé) : 63 %. On prend 67 % (± 6 %) : la montée complète, celle des capteurs de barre.
    const tc = tw / .67, vm = rom / ppm / tc;
    // Vitesse image par image (dérivée centrée, lissée 1-2-1) pour le pic et le point dur.
    const V0 = []; for (let j = a; j <= e; j++) V0[j] = fin(j - 1) && fin(j + 1) ? (Y[j - 1] - Y[j + 1]) / ppm / (T[j + 1] - T[j - 1]) : NaN;
    const Vs = j => { const q = [V0[j - 1], V0[j], V0[j], V0[j + 1]].filter(Number.isFinite); return q.length ? anMean(q) : NaN; };
    let vpk = 0; for (let j = a; j <= e; j++) if (Vs(j) > vpk) vpk = Vs(j);
    // Point dur : un vrai creux de vitesse au milieu de la montée (entre 15 et 85 %), plus bas que le pic d'avant
    // d'au moins 8 % (et 0,04 m/s), avec une reprise après. Une montée sans creux n'a pas de point dur.
    let stk = null;
    for (let j = a + 2; j <= e - 2; j++) { const f = D(j), vj = Vs(j); if (!(f > .15 && f < .85) || !Number.isFinite(vj) || !(vj <= Vs(j - 1) && vj <= Vs(j + 1))) continue;
      let pb = 0, pa = 0; for (let q = a; q < j; q++) pb = Math.max(pb, Vs(q) || 0); for (let q = j + 1; q <= e; q++) pa = Math.max(pa, Vs(q) || 0);
      const thr = Math.max(.04, .08 * vpk); if (pb - vj >= thr && pa - vj >= thr / 2 && (!stk || vj < stk.v)) stk = {j: angK, a: angF(j), at: Math.round(f * 100), v: vj}; }
    // Descente : depuis le haut d'avant (dernière image à 5 % du haut, ramenée au vrai départ), pause en bas comprise.
    const l0 = k ? B[k - 1] : 0; let tp = ib; for (let j = ib; j >= l0; j--) if (fin(j) && Y[j] < Y[tp]) tp = j;
    let d0 = tp; for (let j = tp; j <= ib; j++) if (fin(j) && Y[j] - Y[tp] <= .05 * (Y[ib] - Y[tp])) d0 = j;
    reps.push({ib, it, a, e, rom: rom / ppm, tc, v: vm, vpk, desc: tp < ib && Y[ib] - Y[tp] > prom ? Math.max(0, (t5 - .13 * tc - T[d0]) / .86) : null,
      kn: knee(ib), hp: hipA(ib), ang: angF(ib), stk}); });
  if (!reps.length) return null;
  const R = [], mk = oly ? 'vpk' : 'v', best = Math.max(...reps.map(r => r[mk])), last = reps.at(-1), loss = reps.length >= 2 ? (1 - last[mk] / best) * 100 : NaN;
  if (Number.isFinite(loss) && !oly) R.push(anRow('vloss', 'Perte de vitesse (dernière répétition)', loss, `${Math.round(loss)} % plus lente que la meilleure${loss > 20 ? ' : la série aurait dû s\'arrêter' : ''}`, anLv(loss, 15, 25), 'moins de 20 % en force et puissance'));
  // Au squat : le tronc qui se penche au début de la montée = les hanches montent d'abord.
  if (/squat/.test(ex)) { const dl = anMed(reps.map(r => { let j = r.a; while (j < r.e && (Y[r.ib] - Y[j]) < .4 * (Y[r.ib] - Y[r.it])) j++; return L[j] ? trunk(j) - trunk(r.a) : NaN; }).filter(Number.isFinite));
    if (Number.isFinite(dl)) R.push(anRow('hipfirst', 'Hanches et épaules à la montée', dl, dl > 6 ? `le tronc se penche de ${Math.round(dl)}° : les hanches montent d'abord` : 'montent ensemble', anLv(dl, 6, 12), 'le tronc garde son angle (6° au plus)')); }
  // Au soulevé et aux jambes tendues : la cambrure en haut et le trajet de la barre (poignets au-dessus du milieu du pied).
  if (['deadlift', 'rdl'].includes(ex)) {
    const lk = anMed(reps.map(r => trunk(r.it)));
    if (Number.isFinite(lk)) R.push(anRow('lumbar', 'Dos en fin de montée', lk, lk < -5 ? `penché en arrière de ${Math.round(-lk)}° : cambrure` : 'droit, sans cambrer', lk >= -5 ? 'good' : lk >= -10 ? 'warn' : 'bad', 'droit en haut, sans cambrer (dos L3)'));
    const dev = Math.max(...reps.map(r => { let m = 0; for (let j = r.a; j <= r.e; j++) if (L[j]) { const foot = (pt(j, J.heel)[0] + pt(j, J.toe)[0]) / 2; m = Math.max(m, (mx(j, 15, 16) - foot) * dir / legPx); } return m; }));
    if (Number.isFinite(dev)) R.push(anRow('bar', 'Trajet de la barre', dev, dev > .12 ? `part jusqu'à ${Math.round(dev * 100)} % de la jambe devant le milieu du pied` : 'au-dessus du milieu du pied', anLv(dev, .12, .2), 'vertical, collé aux jambes'));
  }
  // Une profondeur régulière (3 répétitions ou plus).
  if (reps.length >= 3 && /squat|lunge/.test(ex)) { const s = spdSd(reps.map(r => r.kn)); if (Number.isFinite(s)) R.push(anRow('depthsd', 'Profondeur d\'une répétition à l\'autre', s, s > 6 ? `varie de ± ${Math.round(s)}° au genou` : 'la même à chaque fois', anLv(s, 6, 10), 'à 6° près')); }
  // Le point dur n'est retenu que s'il revient sur au moins la moitié des répétitions.
  const stk = reps.map(r => r.stk).filter(Boolean), sa = stk.length * 2 >= reps.length ? anMed(stk.map(x => x.a)) : NaN, sAt = stk.length ? anMed(stk.map(x => x.at)) : NaN;
  const mD = anMean(reps.map(r => r.desc).filter(Number.isFinite)), mA = anMean(reps.map(r => r.tc));
  R.push(anRow('tempo', 'Tempo moyen', mA, `${Number.isFinite(mD) ? `descente ${fx(mD, 1)} s · ` : ''}montée ${fx(mA, 2)} s`, 'good', 'montée la plus rapide possible'));
  const k = {'répétitions': String(reps.length), [oly ? 'pic de vitesse' : 'meilleure vitesse']: fx(best, 2) + ' m/s', 'amplitude': Math.round(anMed(reps.map(r => r.rom)) * 100) + ' cm'};
  if (Number.isFinite(loss)) k['perte de vitesse'] = Math.round(loss) + ' %'; if (Number.isFinite(sa)) k['point dur'] = `${angK} à ${Math.round(sa)}°`;
  return {v: 1, bk, ppm: +ppm.toFixed(1), prec: Math.round(dtr * 1000), mk, ang: angK, best: +best.toFixed(2), loss: Number.isFinite(loss) ? +loss.toFixed(1) : null, stick: Number.isFinite(sa) ? {j: angK, a: Math.round(sa), at: Math.round(sAt)} : null, k, rows: R.filter(Boolean),
    reps: reps.map((r, q) => ({n: q + 1, t: +T[r.ib].toFixed(3), desc: r.desc != null ? +r.desc.toFixed(2) : null, asc: +r.tc.toFixed(2), v: +r.v.toFixed(2), vpk: +r.vpk.toFixed(2), rom: Math.round(r.rom * 100), kn: Math.round(r.kn), hp: Math.round(r.hp), ang: Math.round(r.ang)}))};
}
// L'analyse de musculation garde tout ce qu'elle mesurait ; ces mesures s'ajoutent (la perte de vitesse est remplacée
// par celle en m/s, plus juste).
const lift2Lift0 = anaLift;
anaLift = function (v, P) {
  const A = lift2Lift0.apply(this, arguments); if (!A || A.err || A.kind !== 'lift') return A;
  try { const L2 = lift2Calc(v, P, A); if (L2) { const ks = new Set(L2.rows.map(r => r.k)); let rows = [...(A.rows || []).filter(r => !ks.has(r.k)), ...L2.rows];
      // Disque suivi (« Repérer la barre ») : ses mesures sont plus justes, elles gardent la main (perte de vitesse, trajet).
      if (v.bar?.st && typeof barRows === 'function') rows = barRows({...v, an: {...A, rows}}, v.bar);
      return {...A, L2, rows}; } } catch (e) {}
  return A;
};

/* ---------- L'écran : la vitesse de chaque répétition, comme une appli de vitesse de barre ---------- */
function lift2Html(v) {
  const M = v.an?.L2; if (!M) return '';
  // Le disque suivi, s'il l'a été, donne des vitesses plus justes que le bonhomme : elles passent devant.
  const st = v.bar?.st, disc = st && !st.oly && st.reps?.length ? st : null, olyD = st?.oly && Number.isFinite(st.vmax) ? st : null, R = M.reps;
  const B = disc ? disc.reps.map((z, i) => ({n: i + 1, x: z.vm, t: disc.reps.length === R.length ? R[i].t : null})) : olyD ? [{n: 1, x: olyD.vmax, t: R[0]?.t ?? null}]
    : R.map(r => ({n: r.n, x: r[M.mk || 'v'], t: r.t}));
  const best = Math.max(...B.map(b => b.x)) || 1, stop = .8 * best, loss = disc ? (disc.loss != null ? disc.loss * 100 : null) : olyD ? null : M.loss;
  const bars = `<div class="l2-bars" role="list">${B.map(r => { const x = r.x, h = Math.max(8, x / best * 100), cls = x >= .9 * best ? 'g' : x >= stop ? 'y' : 'r';
    return `<button type="button" role="listitem" class="l2-b ${cls}"${r.t != null ? ` data-spdgo="${r.t}"` : ''} aria-label="Répétition ${r.n} : ${fx(x, 2)} mètre par seconde"><i style="height:calc((100% - 22px) * ${(h / 100).toFixed(3)})"><em>${fx(x, 2)}</em></i><span>${r.n}</span></button>`; }).join('')}
    <span class="l2-80" style="bottom:calc(22px + (100% - 42px) * .8)"><small>80 %</small></span></div>`;
  const hero = `<div class="spd-hero"><span>${olyD || (M.mk === 'vpk' && !disc) ? 'Vitesse max de la barre' : 'Vitesse moyenne de montée'}</span><b>${fx(best, 2)}<small> m/s</small></b><em>${B.length > 1 ? `meilleure des ${B.length} répétitions` : '1 répétition'} · mesurée ${disc || olyD ? 'au disque' : L2_NAME[M.bk]}</em></div>`;
  const note = loss != null ? `<p class="spd-note">${loss > 20 ? `Perte de vitesse ${Math.round(loss)} % : en dessous de la ligne des 80 %, arrête la série.` : `Perte de vitesse ${Math.round(loss)} % : la série reste dans la bonne zone.`}</p>` : '';
  const mean = k => { const a = R.map(r => r[k]).filter(Number.isFinite); return a.length ? anMean(a) : NaN; };
  const tiles = `<div class="spd-g">${Number.isFinite(mean('desc')) ? spdTile('Descente', fx(mean('desc'), 2), ' s', 'en moyenne') : ''}${spdTile('Montée', fx(mean('asc'), 2), ' s', 'en moyenne')}
    ${spdTile('Amplitude', Math.round(mean('rom')), ' cm', 'de la barre')}${M.stick ? spdTile('Point dur', `${M.stick.a}°`, '', `${M.stick.j}, à ${M.stick.at} % de la montée`) : spdTile('Pic de vitesse', fx(Math.max(...R.map(r => r.vpk)), 2), ' m/s', 'meilleure répétition')}</div>`;
  const tab = `<table class="spd-t"><tr><th>#</th><th>Descente</th><th>Montée</th><th>Vitesse</th><th>Amplitude</th><th>${M.ang === 'genou' ? 'Genou' : 'Hanche'}</th></tr>${R.map(r => `<tr data-spdgo="${r.t}"><td>${r.n}</td><td>${r.desc != null ? fx(r.desc, 2) + ' s' : '–'}</td><td>${fx(r.asc, 2)} s</td><td>${fx(r[M.mk || 'v'], 2)}</td><td>${r.rom} cm</td><td>${r.ang ?? r.kn}°</td></tr>`).join('')}</table>`;
  const prec = M.prec > 20 ? `<p class="spd-note">Filmé à ${Math.round(1000 / M.prec)} images/s : temps à ± ${M.prec} ms. Échelle : ta taille (± 5 %).</p>` : '<p class="spd-note">Échelle : ta taille (± 5 %).</p>';
  return `<div class="spd l2">${hero}${bars}${note}${tiles}${tab}${prec}</div>`;
}
const lift2Res0 = anaResHtml;
anaResHtml = function (v) { const h = lift2Res0.apply(this, arguments); if (vKind(v) !== 'lift' || !v.an?.L2 || v.an?.rel?.ok === false) return h; return lift2Html(v) + h.replace(/^<div class="vres">[\s\S]*?<\/div><\/div>/, ''); };
