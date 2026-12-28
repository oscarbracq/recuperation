/* ================= v244 · Les 4 batteries : influx nerveux, alactique, lactique, aérobie (demande d'Oscar, 28 décembre 2026) =================
   « La batterie de chaque filière, à quel point elle est rechargée […]. Le besoin et la réalité, qu'on comprenne que c'est la même chose. »
   UNE échelle, de 0 à 100 : ce qu'une séance demande à une filière = ce qu'elle enlève à sa batterie. Le moteur est dans one-filieres.js.
   · Influx nerveux : 100 = deux séances maximales de sprint, de squats lourds ou de sauts (Thomas 2018). Se recharge avec le temps, deux fois plus
     vite en dormant ; moins bien après une nuit courte (Craven 2022, 69 études) ou sans protéines (Davies 2018) ; un peu plus vite avec une sieste
     (Mesas 2023) ou un bain froid (Moore 2023). Il en reste un cinquième à 48 h, un dixième à 72 h, comme dans les mesures.
   · Alactique : 1 point = un dixième de la réserve de phosphocréatine. Elle se refait en quelques minutes (Bogdanis 1995) : la séance la vide
     plusieurs fois, la batterie, elle, est presque toujours pleine. Seule une petite part traîne un jour ou deux (Stathis 1999, Zhao 2000).
   · Lactique : le sucre des fibres rapides (Greenhaff 1994, Koopman 2006), et l'acidité, partie en une heure. Se recharge avec les glucides.
   · Aérobie : le sucre des fibres lentes et du foie (Vøllestad 1985, Gonzalez 2016). Le foie se vide la nuit et se remplit à chaque repas
     (Taylor 1996, Rothman 1991). Le gras, lui, est presque sans limite.
   Passer d'une étude à des points est un choix de notre part : c'est écrit sur la page de chaque batterie. */
var BTN = [['n', 'Influx nerveux', 'var(--fg)'], ['a', 'Alactique', 'var(--f1)'], ['l', 'Lactique', 'var(--f2)'], ['o', 'Aérobie', 'var(--f3)']];
var BTI = {n: 0, a: 1, l: 2, o: 3};
// Le sucre d'une batterie pleine, en g par kilo de corps : fibres rapides, fibres lentes, foie.
var BTG = {r: 1.9, s: 1.2, f: 1.3};
/* ---------- Ce qu'une séance enlève à chaque batterie ---------- */
// Une part de la baisse des jambes va aux fibres rapides (× 1,2), l'autre aux lentes (× 0,7) : en moyenne, ce que montrent les biopsies.
function btCost(r) { const q = 1 - Math.exp(-(r.gq || 0)); return {n: 50 * ((r.nl || 0) + (r.ns || 0)), a: 10 * r.al / EN3.A, l: 120 * q + 100 * (r.gf || 0) / BTG.r, o: 100 * (.7 * BTG.s * q + (r.go || 0)) / (BTG.s + BTG.f)}; }
// Un jour de course : l'échauffement, 3 accélérations, 2 départs, puis chaque tour à fond.
function btRace(k, race) {
  const p = crsPlan(k), L = (S.app?.cap?.chronos || []).filter(x => x.d === k && x.crs), H = p ? p.H : 900, end = (p ? p.end : H) + 10, n = Math.max(1, L.length || (p && p.end > p.H ? 2 : 1)), d0 = +new Date(k + 'T00:00:00'), t = d0 + end * 6e4;
  const did = k < TODAY ? L.length > 0 || !!trackAct(k) || !!M(k, 'trackRpe') : k === TODAY && t <= Date.now(); if (k < TODAY && !did) return null;
  const r = en3Ses({id: 'crs' + k + race.ev + n, min: 75 + end - H, items: [{ex: 'warmup', min: 25}, {ex: 'accel', seq: [40], sets: 3, pct: 90, rest: 180}, {ex: 'blocks', seq: [20], sets: 2, pct: 100, rest: 240}, {ex: 'blocks', seq: [+(String(race.ev).match(/\d+/) || [60])[0]], sets: n, pct: 100, rest: 1800}]}, 'track', k);
  return r && {k, n: 'Course · ' + race.ev, r, kd: 'track', a: d0 + (H - 65) * 6e4, t: Math.min(t, did ? Date.now() : t), did};
}
// Le reste d'une journée à venir (cours à donner, vélo) : ce que ces jours de la semaine demandent d'habitude, moins ce qui est déjà fait.
function btUsual(k, done) {
  let d = k; while (d >= TODAY) d = addDays(d, -7);
  const V = [0, 7, 14, 21].map(i => { const o = {al: 0, gq: 0, gf: 0, go: 0, nl: 0, ns: 0, la1: 0, kcal: 0, act: 0}; for (const x of en3Day(addDays(d, -i))?.P || []) if (x.r.kind === 'act') for (const q in o) o[q] += x.r[q] || 0; return o; }).sort((p, q) => p.go - q.go), v = V[1];   // le 2e plus petit des 4 : prudent
  const f = v.go > 0 ? Math.max(0, 1 - done / v.go) : 0; if (v.go * f < .08) return null;
  const r = {kind: 'act', m: 0, hv: 0, ju: 0, lac: 0}; for (const q in v) r[q] = v[q] * f; return r;
}
// Tous les efforts d'un jour, faits puis prévus. a = le début, t = la fin, c = le coût pour chaque batterie.
function btSes(k) {
  const now = Date.now(), d0 = +new Date(k + 'T00:00:00'), at = a => d0 + tmin(a) * 6e4, race = typeof crsOn === 'function' && crsOn(k), L = [];
  if (k <= TODAY) for (const x of en3Day(k)?.P || []) if (!(race && x.r.kind === 'track' && !x.l)) L.push({...x, k, t: Math.min(x.t || at('13:00'), now), did: true});
  if (race) { const x = !L.some(y => y.r.kind === 'track') && btRace(k, race); if (x) L.push(x); }
  else if (k >= TODAY && !(M(k, 'closed') && k === TODAY)) for (const kd of ['gym', 'track']) {
    let p = repDid(k, kd) || kindSkip(k, kd) ? null : planForK(k, kd); if (!p || logs().some(l => l.plan === p.id && l.date < k && l.date >= addDays(k, -6))) continue;
    if (k === TODAY) try { const v = verOf(kd); p = {...sessVer(p, v), id: p.id + '~' + v}; } catch (e) { console.error(e); }
    const r = en3Plan(p, kd, k), b = dayPlan(k).find(x => x.c === (kd === 'gym' ? 'muscu' : 'athle')), t = at(b?.b || (kd === 'gym' ? '12:00' : '20:30'));
    if (r) L.push({k, n: p.name, r, kd, a: at(b?.a || (kd === 'gym' ? '10:00' : '18:00')), t: t > now ? t : now + 36e5, pl: p, did: false});
  }
  if (k >= TODAY && !race && !(M(k, 'closed') && k === TODAY)) { const r = btUsual(k, L.reduce((s, x) => s + (x.did && x.r.kind === 'act' ? x.r.go : 0), 0)), c = dayPlan(k).find(x => x.c === 'cours'); if (r) L.push({k, n: efWho(k) || 'Le reste de ta journée', r, kd: 'act', a: at(c?.a || '17:00'), t: Math.max(at(c?.b || '19:00'), now + 6e5), did: false}); }
  for (const x of L) x.c = btCost(x.r); return L.sort((x, y) => x.t - y.t);
}
/* ---------- Ce qui recharge : les nuits, les siestes, les repas ---------- */
function btUse() { const L = []; for (let i = 0; i < 28; i++) { const h = VAL.sleepH(addDays(TODAY, -i)); if (h != null) L.push(h); } return L.length >= 5 ? mean(L) : 7.7; }
// La nuit qui finit le matin de k : mesurée par la montre ; sinon (ou à venir), son coucher prévu et sa durée habituelle.
function btNight(k) {
  const d = addDays(k, -1), t0 = +new Date(d + 'T00:00:00'), h = k <= TODAY ? VAL.sleepH(k) : null, b = h != null ? hm2min(G(k, 'bed')) : null, w = h != null && G(k, 'wake') ? tmin(G(k, 'wake')) + 1440 : null;
  if (b != null && w > b) return {k, a: t0 + b * 6e4, b: t0 + w * 6e4, h, ok: true};
  const u = h ?? btUse(), b0 = hm2min(bedGoal(d)) ?? 1395; return {k, a: t0 + b0 * 6e4, b: t0 + (b0 + u * 64) * 6e4, h: u, ok: h != null};
}
// Une sieste : notée dans la récup, sinon celle du planning, sauf s'il l'a décochée dans son questionnaire.
function btNaps(k) {
  const at = a => +new Date(k + 'T00:00:00') + tmin(a) * 6e4, no = new Set(M(k, 'planSkip') || []), N = (M(k, 'recov') || []).filter(x => /sieste/i.test(x.t || '') && /^\d\d:\d\d/.test(x.at || '')).map(x => { const m = clamp(+x.min || 20, 10, 120); return {a: at(x.at) - m * 6e4, b: at(x.at), m}; });
  return N.length ? N : dayPlan(k).filter(x => x.c === 'sommeil' && tmin(x.a) >= 600 && tmin(x.a) < 1200 && !no.has(planDoneId(x))).map(x => ({a: at(x.a), b: at(x.b), m: clamp(tmin(x.b) - tmin(x.a), 10, 120)}));
}
// Ses repas : g = les glucides, en g par kilo, à l'heure du planning. Rien de noté : 4 g par kilo dans la journée.
function btEats(k) {
  const w = bodyWk(k > TODAY ? TODAY : k).w || 75, c = {}; let s = 0; for (const i of (k > TODAY ? menuFor(k) : fday(k).items) || []) { c[i.meal] = (c[i.meal] || 0) + (+i.c || 0); s += +i.c || 0; }
  if (s < 80) for (const m in GLYT) c[m] = w;
  return Object.keys(c).map(m => ({id: 'm|' + m + '|' + k, a: +new Date(k + 'T00:00:00') + tmin(mealBlk(m, k)?.a || GLYT[m] || '12:30') * 6e4, g: c[m] / w}));
}
/* ---------- La simulation, demi-heure par demi-heure ----------
   De « back » jours avant tn à « more » heures après, avec les séances prévues. V = [heure, 4 niveaux] ; J = les 24 h avant tn :
   chaque baisse et chaque hausse, avec sa cause. Le niveau d'il y a 24 h + J = le niveau de tn, exactement. */
function btRun(tn, back, more) {
  const H = 36e5, t0 = tn - back * 24 * H, n0 = back * 48, end = n0 + Math.max(0, Math.round(more * 2)), ses = [], eat = [], nap = [], ngt = [], cold = [], pf = {}, use = btUse(), ref = clamp(use, 7, 9);
  for (let k = key(new Date(t0 - 24 * H)), z = key(new Date(tn + (more + 14) * H)); k <= z; k = addDays(k, 1)) {
    for (const x of btSes(k)) if (x.t > t0) ses.push(x);
    ngt.push(btNight(k)); nap.push(...btNaps(k)); eat.push(...btEats(k));
    for (const x of k <= TODAY && M(k, 'recov') || []) if (/bain (froid|glac)|eau froide|cryo/i.test(x.t || '')) cold.push(+new Date(k + 'T00:00:00') + tmin(x.at || '20:00') * 6e4);
    // Les protéines : de 0,8 à 1,6 g par kilo, la force revient mieux (Davies 2018, Pearson 2023). Seulement si la journée est vraiment notée.
    const T = k <= TODAY ? dayTotals(k) : null; pf[k] = T && T.kcal >= 1200 ? clamp(.85 + .15 * (T.p / (bodyWk(k).w || 75) - .8) / .8, .85, 1) : 1;
  }
  ses.sort((x, y) => x.t - y.t);
  // a, b : fatigue nerveuse longue et courte ; d : manque de sommeil ; e : part lente de l'alactique ; u, v : fibres rapides et lentes vidées ; f : foie ; ac : acidité.
  const s = {a: 0, b: 0, d: 0, e: 0, u: .05, v: .05, f: 1.1, ac: 0}, J = [], V = [];
  const lv = () => [100 - Math.min(100, s.a + s.b + s.d), 100 - Math.min(100, s.e), 100 * (1 - Math.min(1, s.u)) * (1 - s.ac), 100 * (BTG.s * (1 - Math.min(1, s.v)) + s.f) / (BTG.s + BTG.f)];
  let cur = lv(), i = 0;
  const op = (t, W, f) => { f(); const n = lv(), d = n.map((x, q) => x - cur[q]); cur = n; if (t <= tn && t > tn - 24 * H + 1 && d.some(x => Math.abs(x) > 1e-9)) { const T = W.reduce((q, x) => q + x[1], 0) || 1; for (const [c, w] of W) if (w > 0) J.push([t, c, d.map(x => x * w / T)]); } };
  for (let j = 0; j <= end; j++) {
    const t = t0 + j * H / 2;
    if (j) {
      const p = t - H / 2, k = key(new Date(p + 1)), over = x => Math.max(0, Math.min(t, x.b) - Math.max(p, x.a)) / H, nt = ngt.find(x => x.a < t && x.b > p), on = nt ? over(nt) : 0, sn = nap.filter(x => x.a < t && x.b > p), os = Math.min(.5 - on, sn.reduce((q, x) => q + over(x), 0)), aw = .5 - on - os, last = ngt.filter(x => x.b <= t).at(-1);
      // Une nuit plus courte que la sienne, ce qu'une sieste rattrape en partie : 0 = rien ne manque, 1 = 4 heures ou plus.
      const lk = last?.ok ? clamp((ref - last.h - nap.reduce((q, x) => q + (x.b <= t && x.a > last.b ? x.m / 60 : 0), 0) - .5) / 3.5, 0, 1) : 0;
      const de = nt ? Math.min(1, nt.h * H / (nt.b - nt.a)) : 0, rn = on * (de / 20 + (1 - de) / 40), rs = os / 20, rt = aw / 40, cz = cold.some(c => t > c + 2 * H && t <= c + 24 * H) ? 1.15 : 1, R = (rn + rs + rt) * (pf[k] ?? 1);
      op(t, [['nuit', rn], ['sieste', rs], ['temps', rt], ['froid', (rn + rs + rt) * (cz - 1)]], () => { s.a *= Math.exp(-R * cz); s.b *= Math.exp(-1.5 * R * cz); });
      op(t, [['temps', 1]], () => { s.e *= Math.exp(-1 / 72); s.ac *= .17; });
      if (on > 0 && s.d > 0) op(t, [['nuit', 1]], () => { s.d *= Math.max(0, 1 - on / Math.max(on, (nt.b - Math.max(p, nt.a)) / H)); });
      if (aw > 0 && lk > 0) op(t, [['court', 1]], () => { s.d += 2 * lk * aw; });
      for (const x of sn) if (x.b <= t) op(t, [['sieste', 1]], () => { const g = 5 * Math.min(1, x.m / 45), d = Math.min(s.d, g), f = s.a + s.b; s.d -= d; if (f > 0) { const m = Math.max(0, 1 - (g - d) / f); s.a *= m; s.b *= m; } });
      const E = eat.filter(x => x.g > .02 && p >= x.a - 1 && p < x.a + GLY.h * H - 1), r = E.reduce((q, x) => q + x.g / GLY.h, 0), fill = q => Math.max(q * Math.exp(-.5 * (GLY.w0 + GLY.w1 * r)), q - GLY.mx / 2), sl = 1 - .35 * lk;
      op(t, [['temps', GLY.w0], ...E.map(x => [x.id, GLY.w1 * x.g / GLY.h])], () => { s.u -= (s.u - fill(s.u)) * sl; s.v -= (s.v - fill(s.v)) * sl; });
      // Le foie : 19 % des glucides d'un repas y vont (Taylor 1996) ; à jeun, il donne environ 4 g de sucre par heure.
      if (r >= .05) op(t, E.map(x => [x.id, x.g]), () => { s.f = Math.min(BTG.f, s.f + .19 * r * .5); }); else op(t, [['jeun', 1]], () => { s.f = Math.max(0, s.f - .053 * .5); });
    }
    for (; i < ses.length && ses[i].t <= t; i++) { const x = ses[i], r = x.r; op(t, [['s|' + i, 1]], () => {
      s.a += 50 * (r.nl || 0); s.b += 50 * (r.ns || 0); const f = s.a + s.b; if (f > 130) { s.a *= 130 / f; s.b *= 130 / f; }   // plus vide que vide : jusqu'à un tiers de batterie
      s.e += .06 * x.c.a; s.u += x.c.l / 100; const q = 1 - Math.exp(-(r.gq || 0)), z = (r.go || 0) + (r.gf || 0), fo = Math.min(s.f, .25 * z); s.f -= fo; s.v += (.7 * BTG.s * q + (r.go || 0) - fo) / BTG.s;
      if (s.v > 1) { s.u += (s.v - 1) * BTG.s / BTG.r; s.v = 1; } s.u = Math.min(1, s.u); s.ac = Math.min(.5, Math.max(s.ac, (r.la1 || 0) / 20)); }); }
    V.push([t, ...cur]);
  }
  return {V, J, ses, n0, ngt, nap, eat, ref, tn, now: V[n0].slice(1), old: V[Math.max(0, n0 - 48)].slice(1), at: t => V[clamp(Math.floor((t - t0) / H * 2 + 1e-6), 0, V.length - 1)].slice(1)};
}
// La même simulation sert à toute la page : elle n'est faite qu'une fois par affichage.
function btSim(tn, back, more) {
  tn = Math.floor(tn / 6e4) * 6e4; const c = 'btSim|' + tn + '|' + back + '|' + more; if (!PASS.d) return btRun(tn, back, more);
  if (!PASS.m.has(c)) PASS.m.set(c, btRun(tn, back, more)); return PASS.m.get(c);
}
// Un jour : ce qu'il demande (d fait, p prévu) et ce qu'il a : maintenant ; au réveil pour un autre jour. Au-delà d'une semaine, on ne prévoit plus.
function btDay(k) {
  const L = btSes(k), need = {}, now = k === TODAY, far = daysBetween(TODAY, k); for (const [q] of BTN) need[q] = {d: L.reduce((s, x) => s + (x.did ? x.c[q] : 0), 0), p: L.reduce((s, x) => s + (x.did ? 0 : x.c[q]), 0)};
  const w = btNight(k).b, X = far > 7 ? null : now ? btSim(Date.now(), 8, 0) : far > 0 ? btSim(Date.now(), 8, Math.ceil((w - Date.now()) / 36e5) + 1) : btSim(w, 8, 0);
  return {k, L, need, X, have: X && (now || far < 0 ? X.now : X.at(w)), seen: far >= 0 || !!X?.ses.length};
}
// La batterie nerveuse, pour l'accueil et le bilan.
function en3Nerve(at) { const X = btSim(Date.now(), 8, Math.max(0, Math.ceil((+at - Date.now()) / 36e5))); return {pc: Math.round(X.at(+at)[0])}; }
// Le jour de sa prochaine séance de sprint ou de musculation (celle d'aujourd'hui compte si elle n'est pas faite).
function en3Next() { for (let i = 0; i < 8; i++) { const d = addDays(TODAY, i); for (const c of ['track', 'gym']) if (planForK(d, c) && !repDid(d, c) && !(i === 0 && new Date().getHours() >= 21)) return d; } return null; }
function en3When(d) {
  const k = key(d), h = d.getHours() + (d.getMinutes() >= 30 ? 1 : 0), n = daysBetween(TODAY, k), wd = d.toLocaleDateString('fr-FR', {weekday: 'long'}), j = n === 0 ? 'aujourd\'hui' : n === 1 ? 'demain' : n > 1 && n < 7 ? wd : 'le ' + fmtShort(k).replace(/^\S+ /, '');
  return h < 7 ? j + ' au réveil' : h >= 23 ? j + ' soir' : `${j} vers ${h} h`;
}
/* ================= Ce qu'il voit =================
   Dans Training, sous l'effort sur 21 : l'influx nerveux en grand, puis les 3 filières. Pour chacun, deux barres à la même échelle, l'une sur
   l'autre : ce que la journée demande (plein = fait, clair = prévu), et ce qu'il a. En rouge : ce qui manque. */
function btCol(q, v) { const [a, b] = q === 'n' ? [85, 60] : q === 'l' ? [70, 45] : [65, 35]; return v >= a ? 'var(--good)' : v >= b ? 'var(--warn)' : 'var(--bad)'; }
function btN(v) { return v > 100.5 ? '100+' : fx(Math.round(v)); }
function btNeed(x, col) { const t = Math.min(100, x.d + x.p); return `<i class="bqn" style="--mc:${col}" aria-hidden="true">${x.p > .5 ? `<u class="p" style="width:${t.toFixed(1)}%"></u>` : ''}<u style="width:${Math.min(100, x.d).toFixed(1)}%"></u></i>`; }
function btBat(q, v, need, c) { const x = Math.round(v), gap = q !== 'a' && need > v + 2 ? Math.min(100, need) - x : 0; return `<i class="bqb${c ? ' ' + c : ''}" style="--bc:${btCol(q, v)}" aria-hidden="true"><span><u style="width:${x}%"></u>${gap >= 2 ? `<s style="left:${x}%;width:${gap.toFixed(1)}%"></s>` : ''}</span></i>`; }
function btFour(k) {
  const D = btDay(k), now = k === TODAY, past = k < TODAY; if (!D.seen) return '';
  const t1 = past ? 'Donné ce jour-là' : now ? 'À donner aujourd\'hui' : 'À donner', t2 = now ? 'Tu as maintenant' : past ? 'Tu avais au réveil' : 'Tu auras au réveil';
  const one = ([q, n, col], i) => { const x = D.need[q], t = x.d + x.p, v = D.have?.[i], a = `<b class="num">${btN(t)}<small>/100</small></b>`, b = v == null ? '' : `<b class="num">${Math.round(v)}<small> %</small></b>`, bar = btNeed(x, col) + (v == null ? '' : btBat(q, v, past ? t : x.p, i ? '' : 'l'));
    return `<button type="button" class="bq1${i ? '' : ' big'}" data-bq="${q}|${k}" aria-label="${n}. ${t1} : ${btN(t)} sur 100.${v == null ? '' : ` ${t2} : ${Math.round(v)} %.`}">${i ? `<span class="t">${n}</span>${a}${bar}${b}` : `<span class="t">${n}${jrChev(1)}</span><span class="r"><small>${t1}</small>${a}</span>${bar}${v == null ? '' : `<span class="r"><small>${t2}</small>${b}</span>`}`}</button>`; };
  return `<div class="bq4">${one(BTN[0], 0)}<div class="bq3">${BTN.slice(1).map((x, i) => one(x, i + 1)).join('')}</div></div>`;
}
function en3Strip(k) { try { return btFour(k); } catch (e) { console.error(e); return ''; } }
// Dans Recovery : les 4 batteries, en petit.
function btMini(k) {
  try { const D = btDay(k); if (!D.have || !D.seen) return '';
    return `<article class="card bqm"><span class="eyebrow">Tes batteries${k === TODAY ? '' : ', au réveil'}</span><div>${BTN.map(([q, n], i) => `<button type="button" data-bq="${q}|${k}" aria-label="${n} : ${Math.round(D.have[i])} %">${btBat(q, D.have[i], 0)}<b class="num">${Math.round(D.have[i])}<small> %</small></b><span>${n}</span></button>`).join('')}</div></article>`;
  } catch (e) { console.error(e); return ''; }
}
/* ---------- La page d'une batterie ---------- */
// Des séances types, passées dans le même moteur que les siennes.
function btRef() {
  const T = (n, min, ...items) => [n, btCost(en3Ses({id: 'ref' + n, min, items}, 'track', TODAY))], Y = (n, min, ex, sets, reps, pct, rest) => [n, btCost(en3Ses({id: 'ref' + n, min, items: [{ex, sets, reps, pct, rest}]}, 'gym', TODAY))], w = bodyWk(TODAY).w || 75;
  return [T('15 × 30 m à fond', 110, {ex: 'accel', seq: [30], sets: 15, pct: 100, rest: 300}), T('5 × 60 m à fond', 90, {ex: 'accel', seq: [60], sets: 5, pct: 100, rest: 480}), T('6 × 120 m à 90 %', 90, {ex: 'speedend', seq: [120], sets: 6, pct: 90, rest: 480}),
    Y('10 × 5 squats à 80 %', 60, 'squat', 10, 5, 80, 180), Y('10 × 5 squats sautés', 45, 'jsquat', 10, 5, 0, 180), Y('5 × 3 épaulés à 80 %', 35, 'pclean', 5, 3, 80, 180), ['Vélo tranquille, 1 h', btCost(en3Act(6 * w, 60, .68, TODAY))], ['Footing, 30 min', btCost(en3Act(4.8 * w, 30, .76, TODAY))]];
}
var BTX = {
  n: {d: 'Ton cerveau, tes nerfs et tes fibres rapides, prêts à tout donner d\'un coup. Basse, tu es moins rapide et moins explosif.',
    z: [['85 % et plus', 'sprint à fond, records'], ['60 à 85 %', 'force, technique, sprint court'], ['Sous 60 %', 'rien à fond']],
    r: [['Une nuit de 8 h', 'un tiers de la fatigue part'], ['16 h éveillé', 'un tiers aussi'], ['Sieste de 45 min', '+ 5 points'], ['Nuit de 4 h', '− 25 à 30 points le soir'], ['1,6 g de protéines par kilo', '15 % plus vite qu\'à 0,8 g'], ['Bain froid', '15 % plus vite pendant 24 h'], ['Massage', 'moins de courbatures, pas plus rapide']],
    s: [['Ce qui la vide', '15 × 30 m, 10 × 5 squats ou 10 × 5 sauts : 48 à 72 h pour revenir (Thomas 2018)'], ['Lourd ou léger', 'le lourd fatigue plus (Brandon 2015, Raastad 2000) ; l\'échec ajoute 24 à 48 h (Morán-Navarro 2017)'], ['Volumes de sprint', 'les repères des meilleurs entraîneurs (Haugen 2019)'], ['Sommeil', '69 études : force, vitesse et explosivité baissent après 6 h ou moins (Craven 2022)'], ['Sieste', 'méta-analyse de 2023 (Mesas)'], ['Bain froid et protéines', 'méta-analyses (Moore 2023, Davies 2018)'], ['Cerveau ou muscle ?', 'le cerveau revient en 24 à 48 h, le muscle en 72 h : cette batterie compte les deux'], ['Notre choix', 'une séance maximale = 50 points']]},
  a: {d: 'La phosphocréatine : l\'énergie des premières secondes à fond. Ta séance la vide plusieurs fois, tes repos la remplissent.',
    z: [['50 sur 100', 'la réserve vidée 5 fois dans la journée']],
    r: [['1 min de repos', 'la moitié'], ['3 min', 'presque tout, après 30 m'], ['6 min', '85 %, après 30 s à fond'], ['Le lendemain', 'il manque 5 % au plus']],
    s: [['Recharge', 'la moitié en 57 secondes, 85 % en 6 min (Bogdanis 1995)'], ['10 sprints de 6 s', 'le premier en prend plus de la moitié (Gaitanos 1993)'], ['Ce qui traîne', 'un peu d\'énergie perdue un à trois jours après des sprints répétés (Stathis 1999, Zhao 2000)'], ['Notre choix', '1 point = un dixième de la réserve']]},
  l: {d: 'Le sucre de tes fibres rapides, brûlé sans oxygène. C\'est lui qui porte tes 100, 120 et 150 m.',
    z: [['70 % et plus', 'séance lactique'], ['45 à 70 %', 'séance courte'], ['Sous 45 %', 'les sprints répétés baissent']],
    r: [['100 g de glucides', '+ 10 à 20 points en 4 h'], ['Tes repas habituels', 'pleine en 24 h'], ['Sans manger', '3 à 4 jours'], ['Nuit trop courte', 'jusqu\'à un tiers plus lent'], ['L\'acidité', 'partie en 1 h']],
    s: [['Fibres rapides', 'elles prennent le plus de sucre en sprint et en muscu (Greenhaff 1994, Koopman 2006)'], ['Musculation', '20 études réunies (Hamidvand 2025)'], ['Recharge', 'glucides : 1 g par kilo et par heure au plus (Burke 2017, Craven 2021)'], ['Quand elle est basse', 'les sprints répétés ralentissent (Vigh-Larsen 2021)'], ['Précision', 'à une dizaine de points près']]},
  o: {d: 'Le sucre de tes fibres lentes et de ton foie, brûlé avec l\'oxygène. Le gras aide aussi, presque sans limite.',
    z: [['65 % et plus', 'tout est possible'], ['35 à 65 %', 'mange avant une longue sortie'], ['Sous 35 %', 'le mur approche']],
    r: [['Un repas de 100 g de glucides', '+ 10 points en 4 h'], ['La nuit, à jeun', '− 10 à 15 points : le foie nourrit ton cerveau'], ['Fruits ou miel avec tes féculents', 'le foie se remplit 2 fois plus vite'], ['Le gras', 'il ne manque jamais']],
    s: [['Fibres lentes', 'elles se vident les premières à allure facile (Vøllestad et Blom 1985)'], ['Le foie', '100 g de sucre ; un repas en remet 28 g (Gonzalez 2016, Taylor 1996)'], ['La nuit', 'il se vide régulièrement (Rothman 1991)'], ['Sucre ou gras', 'selon l\'allure et la durée (van Loon 2001, Rothschild 2022 : 434 études)'], ['Précision', 'à une dizaine de points près']]}
};
// La courbe : 48 h avant, 48 h après. Bandes = ses nuits ; chiffres = ce que chaque séance a pris. Toucher la courbe lit une heure.
var BTC = null;
function btCurve(q, X, a, b, tn) {
  const i = BTI[q], W = 340, T = 22, B = 118, x = t => (t - a) / (b - a) * W, y = v => B - v / 100 * (B - T), V = X.V.filter(v => v[0] >= a - 1 && v[0] <= b + 1), path = L => L.map((v, j) => (j ? 'L' : 'M') + x(v[0]).toFixed(1) + ' ' + y(v[i + 1]).toFixed(1)).join(''), P1 = V.filter(v => v[0] <= tn + 1), P2 = V.filter(v => v[0] >= tn - 1), days = [];
  for (let k = key(new Date(a)); k <= key(new Date(b)); k = addDays(k, 1)) days.push([k, +new Date(k + 'T00:00:00')]);
  const nx = P1.at(-1), S = X.ses.filter(s => s.c[q] >= .8 && s.t > a && s.t < b); let px = -99;
  BTC = {V: V.map(v => [v[0], v[i + 1]]), a, b};
  return `<div class="bqc" data-bqc><p><b class="num"></b><span></span></p><svg viewBox="0 0 ${W} 138" role="img" aria-label="Ta batterie, 48 heures avant et après">
    ${X.ngt.filter(n => n.b > a && n.a < b).map(n => `<rect x="${Math.max(0, x(n.a)).toFixed(1)}" y="${T - 6}" width="${(Math.min(W, x(n.b)) - Math.max(0, x(n.a))).toFixed(1)}" height="${B - T + 6}" fill="var(--violet)" opacity=".16"/>`).join('')}
    ${[0, 50, 100].map(v => `<path d="M0 ${y(v)}H${W}" stroke="var(--line)" stroke-width="1"/>`).join('')}
    ${days.map(([k, t]) => { const c = x(t + 432e5); return c > 14 && c < W - 14 ? `<text x="${c.toFixed(1)}" y="133" text-anchor="middle">${k === TODAY ? 'auj.' : new Date(k + 'T12:00').toLocaleDateString('fr-FR', {weekday: 'short'})}</text>` : ''; }).join('')}
    ${P2.length > 1 ? `<path d="${path(P2)}" fill="none" stroke="var(--fg)" stroke-width="2" stroke-dasharray="3 4" opacity=".55" stroke-linejoin="round"/>` : ''}${P1.length > 1 ? `<path d="${path(P1)}" fill="none" stroke="var(--fg)" stroke-width="2.5" stroke-linejoin="round"/>` : ''}
    ${S.map(s => { const c = clamp(x(s.t), 12, W - 12); if (c - px < 24) return ''; px = c; return `<text class="s" x="${c.toFixed(1)}" y="11" text-anchor="middle">−${btN(s.c[q])}</text>`; }).join('')}
    ${nx ? `<circle cx="${x(nx[0]).toFixed(1)}" cy="${y(nx[i + 1]).toFixed(1)}" r="5" fill="${btCol(q, nx[i + 1])}" stroke="var(--card)" stroke-width="2"/>` : ''}<path class="cur" d="M0 ${T - 6}V${B}" stroke="var(--fg)" stroke-width="1" opacity="0"/></svg></div>`;
}
document.addEventListener('pointerdown', e => {
  const c = e.target.closest?.('[data-bqc]'); if (!c || !BTC) return; const g = c.querySelector('svg'), l = c.querySelector('.cur'), p = c.querySelector('p');
  const go = ev => { const r = g.getBoundingClientRect(), f = clamp((ev.clientX - r.left) / r.width, 0, 1), t = BTC.a + f * (BTC.b - BTC.a), v = BTC.V.reduce((m, q) => Math.abs(q[0] - t) < Math.abs(m[0] - t) ? q : m, BTC.V[0]); if (!v) return; l.setAttribute('transform', `translate(${(f * 340).toFixed(1)} 0)`); l.setAttribute('opacity', '.5'); p.children[0].textContent = Math.round(v[1]) + ' %'; p.children[1].textContent = new Date(v[0]).toLocaleDateString('fr-FR', {weekday: 'long'}) + ', ' + tfr(new Date(v[0]).toTimeString().slice(0, 5)); };
  const end = () => { l.setAttribute('opacity', '0'); p.children[0].textContent = p.children[1].textContent = ''; removeEventListener('pointermove', go); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); };
  go(e); addEventListener('pointermove', go); addEventListener('pointerup', end); addEventListener('pointercancel', end);
});
function btWhy(c, X) {
  if (c === 'nuit') { const n = X.ngt.filter(x => x.b <= X.tn + 1 && x.b > X.tn - 864e5).at(-1); return 'Ta nuit' + (n?.ok ? ', ' + hmH(n.h) : ''); }
  if (c === 'temps') return 'Le temps'; if (c === 'sieste') return 'Ta sieste'; if (c === 'froid') return 'Bain froid'; if (c === 'court') return 'Nuit trop courte'; if (c === 'jeun') return 'À jeun';
  const [t, m, k] = c.split('|'); return t === 'm' ? mealLab(m, k) + (k === key(new Date(X.tn)) ? '' : ' de la veille') : X.ses[+m]?.n || 'Séance';
}
// Le relevé des dernières 24 h : ce qui a rempli, ce qui a vidé. Les arrondis tombent juste : la somme fait la différence affichée.
function btLedger(q, X) {
  const i = BTI[q], M = new Map(); for (const [t, c, d] of X.J) if (Math.abs(d[i]) > 1e-9) { const x = M.get(c) || {c, t, v: 0}; x.v += d[i]; M.set(c, x); }
  const L = [...M.values()], a = Math.round(X.old[i]), b = Math.round(X.now[i]); L.forEach(x => { x.r = Math.round(x.v); });
  let e = b - a - L.reduce((s, x) => s + x.r, 0); while (e && L.length) { const x = L.reduce((m, y) => (y.v - y.r) * Math.sign(e) > (m.v - m.r) * Math.sign(e) ? y : m); x.r += Math.sign(e); e -= Math.sign(e); }
  return {a, b, L: L.filter(x => x.r).sort((x, y) => x.t - y.t)};
}
function btRaw(q, L) {   // les chiffres bruts derrière le besoin du jour
  const s = f => L.reduce((t, x) => t + (x.r[f] || 0), 0), r = (n, v) => [n, v];
  if (q === 'n') return [s('m') >= 10 && r('Sprint', fx(s('m')) + ' m'), s('hv') >= 1 && r('Répétitions lourdes', fx(Math.round(s('hv')))), s('ju') >= 1 && r('Sauts', fx(Math.round(s('ju'))))].filter(Boolean);
  if (q === 'a') return s('al') > 200 ? [r('Réserve vidée', '≈ ' + fx(s('al') / EN3.A, 1).replace(',0', '') + ' fois')] : [];
  if (q === 'l') { const m = Math.max(0, ...L.map(x => x.r.lac || 0)); return m >= 2.5 ? [r('Lactate le plus haut', '≈ ' + fx(m) + ' mmol/l')] : []; }
  return s('act') >= 5 ? [r('Temps en mouvement', durTxt(Math.round(s('act'))))] : [];
}
function btBody(q, k) {
  const [, n, col] = BTN[BTI[q]], i = BTI[q], D = btDay(k), now = Date.now(), past = k < TODAY, x = D.need[q], t = x.d + x.p, I = BTX[q], v = D.have?.[i], row = (a, b, c) => `<div class="row${c ? ' ' + c : ''}"><span class="l">${a}</span><b class="num">${b}</b></div>`;
  const e0 = Math.min(now, +new Date(k + 'T23:59:00')), Y = past ? btSim(e0, 8, Math.min(24, (now - e0) / 36e5)) : btSim(now, 8, Math.max(48, D.X ? Math.ceil((btNight(k).b - now) / 36e5) + 24 : 48)), tn = past ? e0 : now, G24 = k <= TODAY ? btLedger(q, Y) : null;
  // Prêt : quand l'influx nerveux repasse au-dessus de 85 %, séances prévues comprises ; les autres, quand la batterie est pleine.
  const goal = q === 'n' ? 85 : 95, F = k === TODAY && q !== 'a' && v < goal ? btSim(now, 8, 96).V.slice(8 * 48).find(z => z[i + 1] >= goal) : null, nx = k === TODAY && D.L.find(z => !z.did && z.kd !== 'act'), left = v != null && k === TODAY && x.p >= 1 ? Math.max(0, v - x.p) : null;
  return `<div class="card bqh"><div class="bqh1"><b class="num">${v == null ? '–' : Math.round(v)}<small> %</small></b><span>${k === TODAY ? 'maintenant' : esc((past ? 'au réveil, ' : 'au réveil, ') + jrTitle(k).toLowerCase())}</span></div>${v == null ? '' : btBat(q, v, past ? t : x.p, 'l')}<p>${I.d}</p>
      ${k === TODAY && v != null ? row(q === 'n' ? 'Prêt pour un sprint à fond' : q === 'a' ? 'Entre deux sprints' : 'Pleine', q === 'a' ? '3 à 6 min' : v >= goal ? 'maintenant' : F ? esc(en3When(new Date(F[0]))) : 'dans plus de 4 jours') : ''}</div>
    <div class="card"><div class="chead"><span class="eyebrow">${past ? 'Ce que tu as donné' : 'À donner'}${k === TODAY ? ' aujourd\'hui' : ''}</span><b class="num bqv">${btN(t)}<small>/100</small></b></div>${btNeed(x, col)}
      <div class="bqrows">${D.L.filter(z => z.c[q] >= .5).map(z => row(esc(z.n) + (z.did ? '' : '<small>prévu</small>'), btN(z.c[q]))).join('')}${btRaw(q, D.L).map(([a, b]) => row(a, b, 'g')).join('')}${left != null ? row('Ce qu\'il te restera', Math.round(left) + ' %', 'g') : ''}</div></div>
    ${v == null ? '' : `<div class="card"><span class="eyebrow">${past ? 'Autour de ce jour' : '48 h avant, 48 h après'}</span>${btCurve(q, Y, tn - 48 * 36e5, past ? Math.min(now, tn + 864e5) : Y.V.at(-1)[0], tn)}</div>`}
    ${G24 && G24.L.length ? `<div class="card"><span class="eyebrow">${past ? 'Ce jour-là' : 'Depuis 24 heures'}</span><div class="bqrows">${row(past ? 'À minuit, la veille' : 'Hier, même heure', G24.a + ' %')}${G24.L.map(z => row(esc(btWhy(z.c, Y)), (z.r > 0 ? '+ ' : '− ') + Math.abs(z.r), z.r > 0 ? 'up' : 'dn')).join('')}${row(past ? 'À minuit' : 'Maintenant', G24.b + ' %', 'tot')}</div></div>` : ''}
    <div class="card"><span class="eyebrow">Ce qui la recharge</span><div class="bqrows">${I.r.map(([a, b]) => row(a, b)).join('')}</div></div>
    <div class="card"><span class="eyebrow">Ce qui la vide</span><div class="bqrows">${btRef().map(([a, c]) => [a, c[q]]).sort((a, b) => b[1] - a[1]).map(([a, c]) => row(a, c < .5 ? '0' : '− ' + btN(c))).join('')}</div></div>
    ${q === 'a' ? '' : `<div class="card"><span class="eyebrow">Comment la lire</span><div class="bqrows">${I.z.map(([a, b], j) => row(`<i class="dot" style="background:var(--${['good', 'warn', 'bad'][j]})"></i>${a}`, b)).join('')}</div></div>`}
    <details class="card xfilm"><summary>D'où viennent ces chiffres</summary><table>${I.s.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table></details>`;
}
function btPane(q, k) { openPane({title: BTN[BTI[q]][1], key: 'bt' + q + k, bty: true, render: () => `<div class="stack bqp">${btBody(q, k)}</div>`}); }
document.addEventListener('click', e => { const b = e.target.closest?.('[data-bq]'); if (!b) return; const [q, k] = b.dataset.bq.split('|'); btPane(q, k); });
/* ---------- Une séance : ce qu'elle a coûté, et ce qui a travaillé au fil des minutes ---------- */
// La même séance, relancée minute par minute : [alactique, lactique, aérobie, g de glucides, g de lipides], par kilo.
function btTrace(x) {
  const r = x.r, src = x.l || x.pl; if (!r) return null;
  if (r.kind !== 'act' && src?.items?.length) { EN3TR = {t: 0, b: []}; let L; try { x.l ? en3Ses(x.l, r.kind, x.k) : en3Plan(x.pl, r.kind, x.k); L = EN3TR.b; } finally { EN3TR = null; }
    // Le lactate d'un sprint est brûlé dans le quart d'heure qui suit : c'est là que vont les glucides en plus de la séance.
    const w = bodyWk(x.k).w || 75; let p = 0; const X = Math.max(0, r.c / w - L.reduce((s, b) => s + b[3], 0) / 17000), W = L.map(b => { p = p * .94 + b[1]; return p * Math.max(0, b[4] - b[3]); }), sw = W.reduce((a, b) => a + b, 0) || 1;
    return L.map((b, i) => { const c = Math.min(.95 * b[4], b[3] + 17000 * X * W[i] / sw); return [b[0], b[1], b[2], c / 17000, (b[4] - c) / 37000]; }); }
  if (r.kind !== 'act' || !(r.act >= 5)) return null;
  // La montre : son cœur, minute par minute, quand la courbe est arrivée ; sinon son cœur moyen. Le gras prend 8 points de plus par heure (Rothschild 2022).
  const N = Math.min(600, Math.round(r.act)), C = x.a?.id ? GACT[x.a.id] : null, z = C?.t?.at(-1) || 0, H = C?.hr?.some(Boolean) && z ? [...Array(N)].map((_, m) => { const a = m / N * z, b = (m + 1) / N * z, L = C.hr.filter((h, i) => h && C.t[i] >= a && C.t[i] < b); return L.length ? mean(L) / S.hrMax : null; }) : null, av = (x.a?.avgHr || S.hrMax * .68) / S.hrMax;
  if (H) H.forEach((h, m) => { if (h == null) H[m] = H[m - 1] ?? av; });
  const h = m => H ? H[m] : av, U = [...Array(N)].map((_, m) => clamp((h(m) - .37) / .64, .08, 1.1)), O = U.map((u, m) => H ? u * clamp((h(m) - .86) / .1, 0, 1) : u), su = U.reduce((a, b) => a + b, 0), so = O.reduce((a, b) => a + b, 0) || 1, w = bodyWk(x.k).w || 75;
  let Q = U.map((u, m) => u * clamp((H ? repMixHr(h(m), 60).c : r.c * 4 / (r.kcal || 1)) + .08 * (N / 2 - m) / 60, .12, .97)); const sq = Q.reduce((a, b) => a + b, 0) || 1, F = U.map((u, m) => Math.max(0, u - Q[m])), sf = F.reduce((a, b) => a + b, 0) || 1;
  return U.map((u, m) => [0, r.lc * O[m] / so, r.ae * u / su, r.c / w * Q[m] / sq, r.f / w * F[m] / sf]);
}
function btFlow(x) {
  const L = btTrace(x); if (!L || L.length < 8) return ''; const n = Math.ceil(L.length / 30), B = []; for (let i = 0; i < L.length; i += n) { const q = L.slice(i, i + n); B.push([0, 1, 2, 3, 4].map(j => q.reduce((s, y) => s + y[j], 0) / q.length)); }
  const mx = Math.max(...B.map(b => b[0] + b[1] + b[2])) || 1, W = 340, g = W / B.length, pc = b => b[3] * 17 / (b[3] * 17 + b[4] * 37 || 1), avg = q => Math.round(100 * pc([0, 0, 0, q.reduce((s, b) => s + b[3], 0), q.reduce((s, b) => s + b[4], 0)])), m = Math.max(1, Math.round(B.length / 5)), c0 = avg(B.slice(0, m)), c1 = avg(B.slice(-m)), cm = avg(B.slice(Math.floor(B.length * .35), Math.ceil(B.length * .75)));
  const bar = (b, i) => { let y = 92; return [2, 1, 0].map(j => { const h = b[j] / mx * 90; y -= h; return h > .3 ? `<rect x="${(i * g + .7).toFixed(1)}" y="${y.toFixed(1)}" width="${(g - 1.4).toFixed(1)}" height="${h.toFixed(1)}" fill="var(--f${j + 1})"/>` : ''; }).join(''); };
  const lab = `<div class="bqx"><span>0</span><span>${durTxt(Math.round(L.length / 2))}</span><span>${durTxt(L.length)}</span></div>`;
  return `<div class="bqf"><span class="eyebrow">Tes filières, au fil de la séance</span><svg viewBox="0 0 ${W} 92" preserveAspectRatio="none" aria-hidden="true">${B.map(bar).join('')}</svg>${lab}<div class="bql">${BTN.slice(1).map(([, t, c]) => `<span><i style="background:${c}"></i>${t}</span>`).join('')}</div>
    <span class="eyebrow">Ton carburant</span><svg class="c" viewBox="0 0 ${W} 40" preserveAspectRatio="none" shape-rendering="crispEdges" aria-hidden="true">${B.map((b, i) => { const h = pc(b) * 40; return `<rect x="${(i * g).toFixed(1)}" y="0" width="${(g + .4).toFixed(1)}" height="40" fill="${RPC.f[1]}"/><rect x="${(i * g).toFixed(1)}" y="${(40 - h).toFixed(1)}" width="${(g + .4).toFixed(1)}" height="${h.toFixed(1)}" fill="${RPC.c[1]}"/>`; }).join('')}</svg>
    <table class="bqt"><tr><th></th><th>Début</th><th>Milieu</th><th>Fin</th></tr>${[['Glucides', RPC.c[1], v => v], ['Lipides', RPC.f[1], v => 100 - v]].map(([t, c, f]) => `<tr><td><i style="background:${c}"></i>${t}</td>${[c0, cm, c1].map(v => `<td class="num">${f(v)} %</td>`).join('')}</tr>`).join('')}</table></div>`;
}
function btCostCard(x, fuel) {
  const c = btCost(x.r); return `<div class="card bqs" style="margin-top:12px"><span class="eyebrow">Ce qu'elle t'a coûté · sur 100</span>${BTN.map(([q, n, col]) => `<button type="button" class="bqr" data-bq="${q}|${x.k}" aria-label="${n} : ${btN(c[q])} sur 100"><span>${n}</span>${btNeed({d: c[q], p: 0}, col)}<b class="num">${btN(c[q])}</b></button>`).join('')}</div><div class="card bqs" style="margin-top:12px">${btFlow(x)}${fuel ? `<div class="f3s"><span class="eyebrow">Brûlé, ajouté à Nutrition</span>${en3Fuel(fuel)}</div>` : ''}</div>`;
}
// Dans une séance du carnet.
function en3LogCard(l) {
  try {
    const kind = l.kind === 'track' ? 'track' : 'gym', r = en3Ses(l, kind, l.date); if (!r) return ''; const one = logsOn(l.date).filter(x => x.kind === l.kind).length < 2 && ['gym', 'track'].includes(l.kind);
    return btCostCard({r, l, k: l.date}, repCost([{kcal: one ? repKcalSes(l.date, l.kind) : r.kcal, mix: en3Mix(r)}]));
  } catch (e) { console.error(e); return ''; }
}
// Dans la page d'une activité : la séance du carnet si elle existe, sinon la montre.
function btActCard(r) {
  try {
    const L = en3Day(r.k)?.P || [], x = L.find(q => r.log && q.l?.id === r.log.id) || L.find(q => r.a && q.a === r.a) || L.find(q => r.a?.id && q.a?.id === r.a.id) || (r.kind === 'gym' || r.kind === 'track' ? L.find(q => q.r.kind === r.kind) : null) || L.find(q => !q.a && !q.l && q.n === r.name);
    if (!x) return ''; const o = {...x, k: r.k}, kd = x.r.kind; return btCostCard(o, kd === 'act' ? {kcal: x.r.kcal, c: x.r.c, f: x.r.f, p: x.r.p} : repCost([{kcal: repKcalSes(r.k, kd), mix: en3Mix(x.r)}]));
  } catch (e) { console.error(e); return ''; }
}
/* ---------- La page de l'effort : un jour, une semaine, un mois, une année ---------- */
// Une barre de carburant : glucides, lipides, protéines, en grammes et aux couleurs de Nutrition.
function en3Fuel(o) {
  const L = [['Glucides', o.c, 4, RPC.c[1]], ['Lipides', o.f, 9, RPC.f[1]], ['Protéines', o.p, 4, RPC.p[1]]], t = L.reduce((a, x) => a + x[1] * x[2], 0) || 1;
  return `<div class="f3b" aria-hidden="true">${L.map(([, g, q, col]) => `<i style="flex:${(g * q / t).toFixed(3)};background:${col}"></i>`).join('')}</div><div class="f3l">${L.map(([n, g, , col]) => `<span><i style="background:${col}"></i>${n}<b class="num">${fx(g)} g</b></span>`).join('')}</div>`;
}
function en3FuelCard(P, gran) {
  if (!['day', 'week', 'month'].includes(gran)) return ''; const o = {kcal: 0, p: 0, c: 0, f: 0}; for (let k = P.from; k <= P.to && k <= TODAY; k = addDays(k, 1)) { const q = repDay(k).out; for (const x in o) o[x] += q[x]; }
  if (o.kcal < 20) return ''; const day = gran === 'day';
  return `<${day ? `button type="button" data-rpout="${P.from}"` : 'div'} class="card f3c"><div class="chead"><span class="eyebrow">Carburant brûlé</span><b class="num">${fx(o.kcal)} kcal</b></div>${en3Fuel(o)}${day ? '<p class="f3t"><span>Ajouté à ton objectif de Nutrition</span></p>' : ''}</${day ? 'button' : 'div'}>`;
}
// Une période : pour chaque batterie, ce qu'il a donné par jour. En semaine, derrière : ce qu'il avait au réveil.
function btCols(P, gran) {
  const C = [], cost = L => { const V = L.map(k => en3Day(k)).filter(Boolean); return BTN.map(([q]) => V.reduce((s, d) => s + d.P.reduce((t, x) => t + btCost(x.r)[q], 0), 0) / (L.length || 1)); }; let any = false;
  if (gran === 'week') { const X = btSim(Date.now(), 8 + Math.max(0, daysBetween(P.from, TODAY)), 0); for (let k = P.from; k <= P.to; k = addDays(k, 1)) { const D = k <= TODAY; C.push([DOW[(new Date(k + 'T12:00').getDay() + 6) % 7], D ? BTN.map(([q]) => btSes(k).reduce((s, x) => s + (x.did ? x.c[q] : 0), 0)) : null, D && btNight(k).b <= Date.now() ? X.at(btNight(k).b) : null, k]); } }
  else if (gran === 'month') for (let i = 3; i >= 0; i--) { const e = addDays(P.to, -7 * i), L = [...Array(7)].map((_, j) => addDays(e, j - 6)).filter(k => k <= TODAY); C.push([short(addDays(e, -6)) + '<br>au ' + short(e), cost(L)]); }
  else { const M = new Map(); let on = false; for (let k = P.from; k <= P.to && k <= TODAY; k = addDays(k, 1)) { if (!on && !en3Day(k)) continue; on = true; const m = k.slice(0, 7); if (!M.has(m)) M.set(m, []); M.get(m).push(k); } for (const [m, L] of [...M].slice(-12)) C.push([cap(new Date(m + '-15T12:00').toLocaleDateString('fr-FR', {month: 'short'}).replace('.', '')), cost(L)]); }
  for (const c of C) if (c[1]?.some(v => v >= .5)) any = true; if (!any || !C.length) return '';
  return `<div class="card"><span class="eyebrow">Ce que tu as donné, par jour · sur 100</span>${gran === 'week' ? '<p class="bqk"><i></i>ta batterie au réveil</p>' : ''}${BTN.map(([q, n, col], i) => { const mx = gran === 'week' ? 100 : Math.max(20, ...C.map(c => c[1][i])) * 1.1; return `<div class="bqg"><b>${n}</b><div>${C.map(([l, v, h, k]) => `<${k && v ? `button type="button" data-bq="${q}|${k}"` : 'span'} class="c"><em class="num">${v ? btN(v[i]) : ''}</em><span>${h ? `<u style="height:${h[i].toFixed(0)}%"></u>` : ''}<i style="height:${v ? Math.min(100, v[i] / mx * 100).toFixed(1) : 0}%;background:${col}"></i></span><small>${l}</small></${k && v ? 'button' : 'span'}>`).join('')}</div></div>`; }).join('')}</div>`;
}
function en3Cards(P, gran) {
  try { if (gran === 'day') { const h = btFour(P.from); return (h ? `<div class="card">${h}</div>` : '') + en3FuelCard(P, gran); } return btCols(P, gran) + en3FuelCard(P, gran); } catch (e) { console.error(e); return ''; }
}
// Toucher le grand rond d'un jour ouvre ce jour-là ; en refermant, la période choisie ailleurs revient.
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-f3day]'); if (!b) return; const g = S.gran, o = S.off; S.gran = 'day'; S.off = Math.max(0, daysBetween(b.dataset.f3day, TODAY)); groupPane('eff');
  const w = P.stack.at(-1); if (w) w.onClose = () => { if (S.gran === 'day') { S.gran = g; S.off = o; } };
});
