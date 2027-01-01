/* ================= v257 · Allégée et Flash : supersets, douleur dosée, Flash maison ou extérieure =================
   Demandes d'Oscar (30/12/2026) :
   · Allégée et Flash : moins de temps, et moins de volume ou d'intensité selon ce qui ne va pas (fatigue, douleur, manque de temps).
   · Des supersets sur certains exercices, pour gagner du temps sans trop toucher au volume ni à l'intensité.
   · Flash maison (son rack, sa barre, ses élastiques) ou Flash extérieure : en déplacement, sans matériel (sol, mur, debout).
   La version « flashx » est la Flash extérieure. Elle se garde dans la séance faite, comme les autres. */

const isFlash = v => v === 'flash' || v === 'flashx';

/* ---------- 1. Une douleur : ce que ça change pour un exercice de salle ---------- */
// Des plus petites douleurs aux plus fortes : charge un peu baissée, charge et une série en moins, exercice remplacé ou retiré.
// Suivi par la douleur (Silbernagel 2007) et règles du skill prepa-physique : pas de saut dès 2/10 sur une jambe ou le dos ;
// dos (antécédent L3) dès 2/10 : plus de barre qui charge les lombaires.
const PN_LEG = ['hams', 'quads', 'glutes', 'adduct', 'calves', 'soleus', 'tib', 'foot', 'erect', 'pero', 'psoas'];
const flIsJump = id => { const e = exOf(id); return e.cat === 'Pliométrie' && !PLYO_NOT.test(e.n); };
function painDose(it, v) {
  const e = exOf(it.ex), J = flIsJump(it.ex) ? painNow().filter(p => p.v >= 2 && p.ks.some(k => PN_LEG.includes(k)) && !dlEx(it.ex, p)?.keep).sort((a, b) => b.v - a.v)[0] : null;
  if (J) return {go: 'out', jump: true, pn: {...J, hit: J.ks}};
  const bk = backNo(e) ? painNow().filter(p => p.v >= 2 && p.ks.includes('erect')).sort((a, b) => b.v - a.v)[0] : null; if (bk) return {go: 'out', pn: {...bk, hit: bk.ks}};
  const pn = painFor(it.ex); if (!pn || pn.v < 2) return null;
  const c = musCoef(it.ex), top = Math.max(...pn.hit.map(k => c[k] || 0));
  // Un geste explosif chargé (épaulé, arraché) : plus dès 3/10 sur une jambe ou le dos.
  if (e.cat === 'Haltérophilie' && pn.v >= 3 && pn.hit.some(k => PN_LEG.includes(k))) return {go: 'out', pn};
  if (isFlash(v) || pn.v >= 5 || pn.v >= 3 && top >= .75) return {go: 'out', pn};
  return pn.v >= 3 ? {go: 'cut', k: .8, less: 1, pn} : {go: 'cut', k: .9, less: 0, pn};
}
// Le dos à 2/10 ou plus : pas de barre qui appuie sur la colonne (le pont et le hip thrust restent permis).
const backSore = () => painNow().some(p => p.v >= 2 && p.ks.includes('erect'));
const backNo = x => backSore() && (['Barre', 'Barre hexagonale', 'Smith'].includes(x.eq) && x.cat !== 'Haut du corps' && !/hip thrust|pont/i.test(x.n) || (musCoef(x.id).erect || 0) >= .25);
// Le remplaçant : contrôlé, jamais un saut ni un geste explosif, jamais deux fois le même. Plus léger : 6 répétitions au moins.
function painSub(it, pn, seen) {
  const ok = x => !seen.has(x.id) && x.cat !== 'Haltérophilie' && !flIsJump(x.id) && !/saut|au-dessus de la tête/i.test(x.n) && !backNo(x);
  // D'abord un exercice de sa bibliothèque habituelle ; une variante fabriquée seulement s'il n'y a rien d'autre.
  const s = subFor(it.ex, pn.hit, x => ok(x) && !/^(g|db)_/.test(x.id)) || subFor(it.ex, pn.hit, ok); if (!s) return null;
  const x = {...it, ex: s.id, rest: Math.min(+it.rest || 60, 120)}; for (const f of ['pct', 'kg', 'ct', 'rpe', 'tempo']) delete x[f];
  return flDose(x, it);
}
// Répétitions ou secondes d'un remplaçant : celles de la liste sans matériel si elle le connaît.
function flDose(x, it) {
  const o = OUT_EX.find(q => q[0] === x.ex), sec = exOf(x.ex).u === 's' || isoEx(x.ex);
  if (sec) { x.u = 's'; if (unitOf(it) !== 's') x.reps = o?.[1] || 30; } else { delete x.u; x.reps = o ? o[1] : Math.max(6, unitOf(it) === 'reps' ? +it.reps || 6 : 8); }
  return x;
}
// La charge baissée : le % ou les kilos du programme ; sans l'un ni l'autre, la proposition de l'appli (lk, lu par suggest).
function flLoad(it, k, less) {
  const x = {...it}, kg = exOf(it.ex).u === 'kg';
  if (kg) { if (+x.pct > 0) x.pct = Math.round(x.pct * k); else if (+x.kg > 0) x.kg = wKg(it.ex, x.kg * k); else x.lk = k; }
  if (less || !kg) x.sets = Math.max(1, (+x.sets || 1) - 1);
  return x;
}

/* ---------- 2. Les supersets ---------- */
// Jamais l'exercice principal, ni un exercice de vitesse, ni un exercice lourd : eux ont besoin de leur repos.
// Deux exercices qui ne prennent pas les mêmes muscles, et une seule machine ou barre à la fois (la salle est souvent pleine).
const SS_FIX = new Set(['Machine', 'Poulie', 'Barre', 'Smith', 'Barre hexagonale', 'Landmine', 'Traîneau', 'Barre de traction']);
const flFast = it => ['clean', 'snatch', 'saut', 'haut'].includes(wFam(it)) || /^sled|swing/i.test(it.ex) || /explosi/i.test(it.note || '');
const ssCan = (it, i, L) => i > 0 && !it.link && !L[i + 1]?.link && exOf(it.ex).t === 'gym' && it.ex !== 'warmup' && !it.min && !it.seq && !flFast(it) && !(+it.pct >= 75);
function ssLink(L, tired) {
  const free = new Set(L.filter(ssCan)), out = [], used = new Set();
  const mus = it => { const c = musCoef(it.ex); return Object.keys(c).filter(k => c[k] >= .5 && !['foot', 'pero', 'gmed', 'traps', 'forearm'].includes(k)); };
  for (const a of L) {
    if (used.has(a)) continue; used.add(a);
    const A = mus(a), b = free.has(a) && L.slice(L.indexOf(a) + 1).find(y => free.has(y) && !used.has(y) && !mus(y).some(k => A.includes(k)) && !(SS_FIX.has(exOf(a.ex).eq) && SS_FIX.has(exOf(y.ex).eq)));
    if (!b) { out.push(a); continue; }
    used.add(b); const n = Math[tired ? 'min' : 'max'](+a.sets || 1, +b.sets || 1), x = {...a, sets: n, rest: 15}, y = {...b, sets: n, rest: Math.max(45, Math.min(90, Math.max(+a.rest || 0, +b.rest || 0))), link: true, ss: true};
    delete x.rests; delete y.rests; out.push(x, y);
  }
  return out;
}

/* ---------- 3. L'Allégée : le temps d'abord, puis le volume si besoin ---------- */
// Durée d'une liste d'exercices, en secondes, comme estCalc : l'effort, la récup et la montée en charge.
const flRamp = it => { try { return exOf(it.ex).u === 'kg' && unitOf(it) === 'reps' ? rampSets(it.ex, suggest(it, FK_ONE)?.kg || 0, +it.reps || 0).length * 75 : 0; } catch (e) { return 0; } };
const flSec = L => L.reduce((a, it, i) => a + (exOf(it.ex).t === 'gym' ? flRamp(it) : 300) + (+it.sets || 1) * ((isUni(it) ? 2 : 1) * setSec(it, it.reps) + (L[i + 1]?.link ? 15 : +(it.rests?.[0] ?? it.rest) || 60)), 0);
// Fatigué : un tiers de volume en moins sur tout sauf le principal. En forme, juste pressé : les supersets, puis une série en moins
// tant que la séance dépasse les deux tiers de la Complète, et enfin l'exercice qui fait double emploi (les mêmes muscles qu'un autre).
function flLight(L, main, full, tired) {
  L = L.map((it, i) => {
    const x = {...it}, s = +x.sets || 1; if (it === main) return x;
    if (it.link && i && L[i - 1] === main) { if (tired && s > 2) x.sets = s - 1; return x; }
    if (tired) { if (s > 2) x.sets = Math.round(s * 2 / 3); else if (+x.reps >= 6 && x.u !== 's') x.reps = Math.round(+x.reps * .75); }
    return x;
  });
  // Un contraste (lourd puis explosif) se fait par paires : le même nombre de séries des deux côtés.
  if (L[1]?.link) L[0].sets = L[1].sets = Math.min(+L[0].sets || 1, +L[1].sets || 1);
  const goal = flSec(full) * .67, base = L.map(x => ({...x})); L = flTrim(ssLink(L, tired), goal);
  // Encore trop long : on retire celui qui fait double emploi, jamais le principal, ni sa paire, ni le dernier (point faible).
  let B = base; for (let k = 0; k < 2 && flSec(L) > goal * 1.08 && B.length > 4; k++) {
    const D = B.map((it, i) => { if (!i || it.link || B[i + 1]?.link || i === B.length - 1) return null; const c = musCoef(it.ex), K = Object.keys(c).filter(q => c[q] >= .75), hit = B.filter(y => y !== it && K.length && K.every(q => (musCoef(y.ex)[q] || 0) >= .5)).length; return hit ? {it, t: flSec([it])} : null; }).filter(Boolean).sort((a, b) => b.t - a.t)[0];
    if (!D) break; B = B.filter(x => x !== D.it); L = flTrim(ssLink(B.map(x => ({...x})), tired), goal);
  }
  for (const x of L) for (const f of ['rests', 'rpe']) if (Array.isArray(x[f])) x[f] = x[f].slice(0, x.sets);
  return L;
}
function flTrim(L, goal) {
  const grp = i => { let a = i, b = i; while (L[a]?.link) a--; while (L[b + 1]?.link) b++; return [a, b]; };
  for (let guard = 0; guard < 12 && flSec(L) > goal; guard++) {
    let best = null; for (let i = 0; i < L.length; i++) { const [a, b] = grp(i); if (a !== i || a === 0 || exOf(L[a].ex).t !== 'gym') continue; const s = +L[a].sets || 1; if (s > 2 && (!best || s >= best.s)) best = {a, b, s}; }
    if (!best) break; for (let i = best.a; i <= best.b; i++) L[i].sets = best.s - 1;
  }
  return L;
}

/* ---------- 4. La Flash extérieure : rien d'autre que le sol, un mur et son corps ---------- */
// [exercice, répétitions ou secondes, consigne]. Pas de saut (périostites), pas d'extension du dos (L3).
const OUT_EX = [['skater', 6, 'Descends en 3 s, remonte le plus vite possible.'], ['pistol', 5, 'Descends en 3 s.'], ['wallsit', 40, 'Cuisses à l\'horizontale. Trop facile : une jambe.'], ['g_fs_w_te', 8], ['atgsplit', 8],
  ['slbridge', 10, 'Pause de 2 s en haut, sans cambrer.'], ['frogpump', 20], ['hamwalk', 10, 'Bassin haut, petits pas avec les talons.'], ['cossack', 8, 'Un côté puis l\'autre : 4 et 4.'], ['g_ic_w_ugp', 30, 'Genou plié, talon juste décollé, une main au mur.'], ['g_cs_w_upa', 12, 'Une main au mur, 2 s en haut.'],
  ['tib', 20, 'Dos au mur, talons à 30 cm du mur.'], ['pushup', 12], ['diamond', 10], ['plyopush', 5], ['pike', 8], ['psoashold', 30], ['sideabd', 15], ['birddog', 8], ['deadbug', 30], ['hollow', 25], ['sideplank', 30], ['balance', 30, 'Yeux fermés si c\'est trop facile.']];
// Quand les muscles ne disent pas tout : la même intention (pousser vite depuis l'arrêt, étendre la hanche).
const OUT_SUB = {pclean: 'skater', hclean: 'skater', clean: 'skater', sledpush: 'skater', sleddrag: 'wallsit', kbswing: 'slbridge', mbchest: 'plyopush'};
const outOk = id => EXI[id] && gymHas('dehors', id) && !(painFor(id)?.v >= 2);
function outSub(ex, used) {
  if (flIsJump(ex)) return null; const c = musCoef(ex), K = Object.keys(c).filter(k => c[k] >= .5), O = OUT_EX.filter(([id]) => !used.has(id) && outOk(id)), fix = O.find(([id]) => id === ex) || O.find(([id]) => id === OUT_SUB[ex]); if (fix) return fix;
  return O.map(o => { const d = musCoef(o[0]); return [o, K.reduce((a, k) => a + c[k] * (d[k] || 0), 0) - Object.keys(d).filter(k => d[k] >= .75 && !K.includes(k)).length * .3]; }).filter(x => x[1] >= .5).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
}
// Dans l'ordre d'importance : le principal, le suivant, le dernier (point faible), puis les autres. Quatre exercices au plus.
function outVer(p) {
  const S0 = p.items.filter(it => exOf(it.ex).t === 'gym' && it.ex !== 'warmup'), pri = [...new Set([S0[0], S0[1], S0.at(-1), ...S0.slice(2)])].filter(Boolean), used = new Set(), got = [];
  // Pas deux fois les mêmes muscles : la place va à autre chose.
  const big = id => { const c = musCoef(id); return Object.keys(c).filter(k => c[k] >= .75); }, twin = id => { const K = big(id); return K.length > 0 && K.every(k => got.some(g => (musCoef(g.x.ex)[k] || 0) >= .75)); };
  for (const it of pri) {
    if (got.length >= 4) break; const o = outSub(it.ex, used); if (!o || twin(o[0])) continue; used.add(o[0]);
    const s = !!(exOf(o[0]).u === 's' || isoEx(o[0]));
    got.push({it, x: {ex: o[0], from: it.ex, sets: got.length ? 2 : 3, reps: o[1], ...(s ? {u: 's'} : {}), rest: got.length ? 30 : 60, ...(o[2] ? {note: o[2]} : {})}});
  }
  // Il reste de la place : ischios, tronc, haut du corps.
  for (const id of ['hamwalk', 'deadbug', 'pushup', 'sideplank', 'slbridge']) { if (got.length >= 4) break; if (used.has(id) || !outOk(id) || twin(id)) continue; used.add(id); const o = OUT_EX.find(q => q[0] === id); got.push({it: null, x: {ex: id, sets: got.length ? 2 : 3, reps: o[1], ...(exOf(id).u === 's' ? {u: 's'} : {}), rest: 30, ...(o[2] ? {note: o[2]} : {})}}); }
  const at = g => g === got[0] ? -1 : g.it ? S0.indexOf(g.it) : 99;
  return {...p, items: ssLink(got.slice().sort((a, b) => at(a) - at(b)).map(g => g.x), true), out: true};
}

/* ---------- 5. Le choix, sous Complète / Allégée / Flash ---------- */
const flSeg = (kd, cv) => kd === 'gym' && isFlash(cv) ? `<div class="seg flwh" role="group" aria-label="Où faire la Flash">${[['flash', 'Maison', 'ton matériel'], ['flashx', 'Extérieur', 'sans matériel']].map(([v, l, s]) => `<button type="button" data-sver="gym|${v}" aria-pressed="${v === cv}"><span>${l}</span><small>${s}</small></button>`).join('')}</div>` : '';
// Ce que les douleurs changent, une ligne par zone.
function banTxt(ban) {
  const G = new Map(); for (const x of ban) { const n = exOf(x.ex).n; (G.get(x.why) || G.set(x.why, []).get(x.why)).push(x.to ? `${n} remplacé par ${exOf(x.to).n}` : x.cap ? `${n} à 80 % au plus` : x.k ? `${n} : ${[exOf(x.ex).u === 'kg' ? `charge −${Math.round((1 - x.k) * 100)} %` : '', x.less || exOf(x.ex).u !== 'kg' ? 'une série en moins' : ''].filter(Boolean).join(', ')}` : `${n} retiré`); }
  return [...G].map(([w, L]) => `<p class="small sverb">${esc(cap(w))} : ${[...new Set(L)].map(esc).join(' · ')}</p>`).join('');
}
