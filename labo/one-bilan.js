/* ================= Accueil · le bilan : la carte de la semaine, puis la page Bilan (semaine + mois) =================
   · La carte (3 signes, un titre, 3 actions) : one-accueil.js.
   · Toucher la carte ouvre la page Bilan : un graphique et les vrais chiffres derrière chaque ligne de la carte (26 décembre : « si je
     clique dessus, c'est pour avoir un peu plus de détails »), les chiffres de la semaine face à ta normale, puis plus bas le bilan du mois : toutes les données du mois, tes notes (enregistrées toutes
     seules), et « Copier pour Claude » → la réponse de Claude se colle ici et reste dans l'appli.
   · Notifications : le vendredi soir (./?q=bilan) ouvre la page ; le 1er du mois (./?q=mois) ouvre le bilan du mois.
   Rangé dans settings/app.monthRev["AAAA-MM"] = {notes, at, rev}. */

/* ---------- la page Bilan ---------- */
let BLN = {off: 0, mo: null};
const blnMonth = () => { const d = +TODAY.slice(8, 10); return d <= 7 ? addDays(TODAY.slice(0, 8) + '01', -1).slice(0, 7) : TODAY.slice(0, 7); };
const moName = m => cap(new Date(m + '-15T12:00:00').toLocaleDateString('fr-FR', {month: 'long', year: 'numeric'}));
function blnOpen(part) { sayStop(); BLN = {off: 0, mo: blnMonth()}; openPane({title: 'Bilan', full: true, render: blnHtml, onClose: () => sayStop()}); if (part === 'mois') setTimeout(() => document.getElementById('blnmo')?.scrollIntoView({behavior: 'smooth', block: 'start'}), 450); }
const bf = (v, d = 0, u = '') => v == null || Number.isNaN(v) ? '–' : fx(v, d) + u;
function blnRows(A, N, end) {
  const dd = (a, b, d = 0, u = '', inv) => a == null || b == null ? '' : (() => { const x = a - b, good = inv ? x < 0 : x > 0; return Math.abs(x) < Math.pow(10, -d) / 2 ? '<span class="bln-eq">=</span>' : `<span class="${good ? 'bln-up' : 'bln-dn'}">${x > 0 ? '+' : '−'}${fx(Math.abs(x), d)}${u}</span>`; })();
  const R = [
    ['recovery', 'Récupération', bf(A.rec, 0, ' %'), bf(N.rec, 0, ' %'), dd(A.rec, N.rec, 0, ' pts')],
    ['hrv', 'VFC', bf(A.hrv, 0, ' ms'), bf(N.hrv, 0, ' ms'), dd(A.hrv, N.hrv, 0, ' ms')],
    ['rhr', 'FC au repos', bf(A.rhr, 0), bf(N.rhr, 0), dd(A.rhr, N.rhr, 0, '', true)],
    ['sleepH', 'Sommeil', A.sleep != null ? wkH(A.sleep) : '–', N.sleep != null ? wkH(N.sleep) : '–', dd(A.sleep, N.sleep, 1, ' h')],
    ['sleepH', 'Coucher moyen', A.bed != null ? wkT(A.bed) : '–', N.bed != null ? wkT(N.bed) : '–', A.bed != null && N.bed != null ? `<span class="${A.bed <= N.bed ? 'bln-up' : 'bln-dn'}">${A.bed <= N.bed ? '−' : '+'}${Math.round(Math.abs(A.bed - N.bed))} min</span>` : ''],
    ['effort', 'Charge (effort cumulé)', bf(A.load, 0), bf(N.load, 0), dd(A.load, N.load, 0)],
    ['effort', 'Jours durs', bf(A.hard, 0), bf(N.hard, 1), ''],
    ['', 'Séances muscu · piste', `${A.gym} · ${A.track}`, `${bf(N.gym, 1)} · ${bf(N.track, 1)}`, ''],
    ['', 'Protéines par jour', bf(A.prot, 0, ' g'), A.protG ? bf(A.protG, 0, ' g visés') : '–', ''],
    ['', 'Apports / dépense', A.kcal != null ? bf(A.kcal * 100, 0, ' %') : '–', '100 %', ''],
    ['', 'Jours à 2 L d\'eau', `${A.water}/${A.waterN || 7}`, '', ''],
    ['', 'Douleur', A.pain ? `${A.pain} j · max ${A.painMax}/10` : 'aucune', '', ''],
    ['', 'Récup active', bf(A.recov, 0, ' min'), bf(N.recov, 0, ' min'), ''],
    ['weight', 'Poids', bf(A.weight, 1, ' kg'), bf(N.weight, 1, ' kg'), dd(A.weight, N.weight, 1, ' kg')]];
  return `<div class="bln-t"><div class="bln-r bln-hd"><span></span><b>Cette semaine</b><b>Ta normale</b><b>Écart</b></div>${blnReu(end, dd)}${R.map(([m, l, a, n, d]) => `<div class="bln-r${m ? ' bln-go' : ''}"${m ? ` data-metric="${m}" role="button"` : ''}><span>${l}</span><b>${a}</b><span>${n}</span><span>${d}</span></div>`).join('')}</div>`;
}
// v241 : la réussite de cette semaine-là, face à la moyenne des 4 d'avant.
function blnReu(end, dd) {
  const X = typeof reuPast === 'function' ? reuSafe(() => reuPast(end)) : null; if (!X) return '';
  const n = wkMean([1, 2, 3, 4].map(i => reuSafe(() => reuPast(addDays(end, -7 * i)))?.v)); return `<div class="bln-r bln-go" data-reussite role="button"><span>Réussite</span><b>${bf(X.v, 0, ' %')}</b><span>${bf(n, 0, ' %')}</span><span>${dd(X.v, n, 0, n != null && Math.abs(X.v - n) < 1.5 ? ' pt' : ' pts')}</span></div>`;
}
/* ---------- le détail d'une ligne : son graphique, puis 2 ou 3 chiffres ----------
   Une fonction par graphique : [titre, graphique, [[libellé, valeur], …]]. Rien d'inventé : pas assez de valeurs, pas de graphique. */
const BP_RED = '#FF453A', BP_GRN = '#30D158', BP_BLU = '#0A84FF', BP_LOW = 'color-mix(in srgb,var(--fg) 26%,transparent)';
const bpDays = (end, n) => [...Array(n)].map((_, i) => addDays(end, i - n + 1)), bpDay = k => bsDay(k).replace(/^le /, '');
const bpWk = k => fmtMemo('bs', k, {day: 'numeric', month: 'short'});
const BPG = {
  // Ses mètres de sprint, semaine par semaine : faits puis prévus, avec sa course.
  load(C) { const r = bsTry(crsNext, null), j = r ? daysBetween(TODAY, r.d) : 99;
    // Les mêmes semaines que « Préparer ma course » : S-1 finit la veille.
    if (j >= 1 && j <= 21 && C.end === TODAY) { const now = prpS(j), L = [6, 5, 4, 3, 2, 1].map(w => { const a = addDays(r.d, -7 * w); return {w, k: a, e: addDays(a, 6), v: prpVol(a, addDays(a, 6)).m}; }), at = w => L.find(x => x.w === w);
      return ['Tes mètres de sprint par semaine', chart(L.map(x => ({k: x.k, v: x.v, lab: 'S-' + x.w, tip: `${bpWk(x.k)} – ${bpWk(x.e)}${x.w < now ? ' · prévu' : ''}`, plan: x.w < now})), {bars: true, noTrend: true, unit: 'm', color: BP_RED, colorFn: (v, p) => p?.plan ? `color-mix(in srgb,${BP_RED} 45%,transparent)` : BP_RED}),
        [...(at(now + 1) ? [['La semaine d\'avant', fx(at(now + 1).v) + ' m']] : []), ['Cette semaine', fx(at(now)?.v || 0) + ' m'], ...(at(now - 1) ? [['La suivante', fx(at(now - 1).v) + ' m']] : [])]]; }
    const L = [5, 4, 3, 2, 1, 0].map(i => ({k: addDays(C.end, -7 * i), v: i ? wkStats(addDays(C.end, -7 * i)).load : C.A.load}));
    return ['Ta charge, semaine par semaine', chart(L.map(x => ({k: x.k, v: Math.round(x.v), lab: bpWk(addDays(x.k, -6)), tip: `${bpWk(addDays(x.k, -6))} – ${bpWk(x.k)}`})), {bars: true, noTrend: true, unit: 'points', color: BP_RED, band: C.N.load ? [C.N.load * .85, C.N.load * 1.15] : null}), [['Cette semaine', fx(C.A.load)], ['Ta normale', bf(C.N.load)], ['Jours durs', `${C.A.hard}`]]]; },
  eff(C) { const D = bpDays(C.end, 14), E = D.map(k => Math.round((effortDay(k) || 0) * 10) / 10);
    return ['Ton effort, jour par jour', chart(D.map((k, i) => ({k, v: E[i], tip: `${fmtShort(k)}${E[i] >= 14 ? ' · jour dur' : ''}`})), {bars: true, noTrend: true, dec: 1, color: BP_BLU, colorFn: v => v >= 14 ? BP_RED : v >= 10 ? '#FF9F0A' : BP_BLU}), [['Jours durs', `${C.A.hard}`], ['D\'habitude', bf(C.N.hard, 1)], ['Collés', C.A.b2b ? `${C.A.b2b + 1} de suite` : 'aucun']]]; },
  carb(C) { const cb = bsCarb(C.end), D = bpDays(C.end, 28).filter(k => k < TODAY && kindDone(k, 'gym') && kindDone(k, 'track')).map(k => ({k, t: dayTotals(k)})).filter(x => x.t.kcal > 1200).slice(-8); if (!cb || D.length < 2) return null;
    const g = Math.max(0, Math.round((4 * cb.kg - cb.c) / 10) * 10), al = g ? [['En riz cuit', `+ ${Math.round(g / .28 / 10) * 10} g`], ['Ou en pain', `+ ${Math.round(g / .55 / 10) * 10} g`]] : [];
    return ['Tes glucides, les jours à deux séances', chart(D.map(x => ({k: x.k, v: Math.round(x.t.c / cb.kg * 10) / 10, lab: bpWk(x.k), tip: `${fmtShort(x.k)} · ${Math.round(x.t.c)} g`})), {bars: true, noTrend: true, dec: 1, unit: 'g par kilo', color: BP_GRN, band: [4, 6]}), [['Ton menu', `${Math.round(cb.c)} g`], ...(al.length ? al : [['Repère', '4 à 6 g par kilo']])]]; },
  kcal(C) { const D = bpDays(C.end, 14).filter(k => k <= TODAY), T = D.map(k => dayTotals(k)), G0 = D.map(k => wkSafe(() => fuelGoal(k).kcal)); if (T.filter(t => t.kcal).length < 3) return null;
    return ['Ce que tu manges, face à ton besoin', chart(D.map((k, i) => ({k, v: T[i].kcal ? Math.round(T[i].kcal) : null, tip: `${fmtShort(k)} · besoin ${G0[i] ? fx(G0[i]) : '–'}`})), {bars: true, noTrend: true, unit: 'kcal', color: BP_GRN, lines: [{vals: G0, color: 'var(--fg)'}]}), [['Mangé', bf(C.A.kcal != null ? C.A.kcal * 100 : null, 0, ' % du besoin')], ['Protéines', bf(C.A.prot, 0, ' g par jour')], ['Jours notés', `${C.A.foodN} sur 7`]]]; },
  prot(C) { const D = bpDays(C.end, 14), T = D.map(k => dayTotals(k)); return ['Tes protéines, jour par jour', chart(D.map((k, i) => ({k, v: T[i].kcal ? Math.round(T[i].p) : null})), {bars: true, noTrend: true, unit: 'g', color: BP_GRN, target: C.A.weight ? Math.round(C.A.weight * 1.8) : null, tlab: '1,8 g par kilo'}), [['Par jour', bf(C.A.prot, 0, ' g')]]]; },
  rec(C) { const D = bpDays(C.end, 21), V0 = D.map(k => wkSafe(() => recovery(k)?.score) ?? null); if (V0.filter(v => v != null).length < 4) return null;
    return ['Ta récup, matin par matin', chart(D.map((k, i) => ({k, v: V0[i]})), {bars: true, noTrend: true, unit: '%', color: BP_BLU, max: 100, colorFn: v => v >= 67 ? 'var(--good)' : v >= 34 ? '#FF9F0A' : 'var(--bad)'}), [['Cette semaine', bf(C.A.rec, 0, ' %')], ['Ta normale', bf(C.N.rec, 0, ' %')], ['Matins verts', `${C.A.green} sur ${C.A.recN}`]]]; },
  hrv: C => bpVit(C, 'hrv', 'Ta VFC, nuit par nuit', 'ms', BP_BLU), rhr: C => bpVit(C, 'rhr', 'Ton pouls au repos', 'bpm', BP_RED),
  // Une zone du corps, 45 jours : chaque douleur notée.
  pain(C, z) { const n = bsZone(z).n, D = bpDays(C.end, 45), v = D.map(k => Math.max(0, ...Object.entries(wkSafe(() => pains(k)) || {}).filter(([l]) => bsZone(l).n === n).map(([, x]) => +x || 0))), i = v.findLastIndex(x => x > 0); if (i < 0) return null;
    return [`Douleur ${bsZone(z).a}, 45 jours`, chart(D.map((k, i) => ({k, v: v[i]})), {bars: true, noTrend: true, unit: 'sur 10', color: 'var(--warn)', max: 10, colorFn: x => x >= 3 ? 'var(--bad)' : 'var(--warn)'}), [['Dernière fois', bpWk(D[i])], ['Au plus fort', `${fx(Math.max(...v), 0)} sur 10`], ['Jours avec douleur', `${v.filter(x => x > 0).length}`]]]; },
  // Son poids de forme : une valeur par semaine depuis avant son record.
  form(C) { const F = bsForm(C.end); if (!F) return null; const n = Math.min(52, Math.ceil(daysBetween(F.d, C.end) / 7) + 4), sg = v => `${v < 0 ? '−' : '+'}${fx(Math.abs(v), 1)} kg`;
    const L = [...Array(n)].map((_, i) => { const e = addDays(C.end, -7 * (n - 1 - i)); return {k: e, v: bsMean(wkDays(e).map(k => +W(k, 'weight') || null)), tip: `semaine du ${bpWk(addDays(e, -6))}`}; });
    return ['Ton poids, semaine par semaine', chart(L, {unit: 'kg', dec: 1, color: BP_BLU, noTrend: true, target: F.kg0, tlab: 'ton ' + F.rec}), [['Autour de ton ' + F.rec, fx(F.kg0, 1) + ' kg'], ...(F.mus && F.mus0 ? [['Muscle depuis', sg(F.mus - F.mus0)]] : []), ...(F.fat && F.fat0 ? [['Gras depuis', sg(F.fat - F.fat0)]] : [])]]; },
  // Une force : le même exercice, au même matériel, et rien d'autre.
  force(C, x) { const L = bsHist(x.ex, x.gym).filter(h => h.date <= C.end && h.date >= addDays(C.end, -150)).map(h => ({k: h.date, b: bsBest([h])})).filter(p => p.b).sort((a, b) => a.k.localeCompare(b.k)); if (!L.length) return null;
    const c = L.length > 1 ? chart(L.map(p => ({k: p.k, v: Math.round(p.b.v * 2) / 2, tip: `${fmtShort(p.k)} · ${bsSet(p.b)}`})), {unit: 'kg', dec: 1, color: BP_RED, noTrend: L.length < 4}) : '', s = b => `${bsKg(b.kg)} kg × ${b.n}`;
    return [`${exOf(x.ex).n} : ton max estimé${/^barre/i.test(exOf(x.ex).eq || '') || !x.gym ? '' : ', à ' + gymName(x.gym)}`, c, [...(x.old ? [['Avant, ' + bpWk(x.old.d), s(x.old)]] : []), ['Maintenant', s(x.now)], ...(x.now.rr != null ? [['En réserve', `${x.old?.rr != null ? bsKg(x.old.rr) + ' puis ' : ''}${bsKg(x.now.rr)}`]] : [])]]; },
  // Une vitesse : toutes les courses de la dernière séance, puis ce qu'elle a donné.
  vite(C, x) { const R = x.run; if (!R) return null; const last = R.L.map(q => q.k).sort().at(-1), T = R.L.filter(q => q.k === last).map(q => q.t), old = R.L.filter(q => q.k < last), kh = t => Math.round(R.d / t * 36) / 10, b = Math.min(...T); if (!T.length) return null;
    // Toutes au même temps (ou une seule) : la meilleure de chaque séance dit plus que ces points-là.
    const S0 = {}; for (const q of R.L) S0[q.k] = Math.min(S0[q.k] || 99, q.t); const E = Object.entries(S0).sort(), same = Math.max(...T) - b < .015;
    if (same) return E.length > 1 ? [`Ta meilleure, séance par séance : ${R.n}`, chart(E.map(([k, t]) => ({k, v: kh(t), tip: `${fmtShort(k)} · ${fx(t, 2)} s`})), {unit: 'km/h', dec: 1, color: BP_RED, noTrend: true}), [['Avant', fx(E.at(-2)[1], 2) + ' s'], ['Maintenant', fx(b, 2) + ' s'], ['Courses', T.length + '']]] : [`${cap(R.n)}, ${bpDay(last)}`, '', [['Ton temps', fx(b, 2) + ' s'], ['Courses', T.length + ''], ...(R.run ? [['Élan', R.run + ' m']] : [])]];
    return [`Tes ${T.length} courses : ${R.n}, ${bpDay(last)}`, chart(T.map((t, i) => ({k: last, v: kh(t), lab: i + 1 + '', tip: `course ${i + 1} · ${fx(t, 2)} s`})), {unit: 'km/h', dec: 1, color: BP_RED, noTrend: true}), [['La meilleure', fx(b, 2) + ' s'], ['La moyenne', fx(bsMean(T), 2) + ' s'], ...(T.length > 2 ? [['La dernière', fx(T.at(-1), 2) + ' s']] : []), ...(old.length ? [['Avant', fx(Math.min(...old.map(q => q.t)), 2) + ' s']] : [])].slice(0, 4)]; },
};
function bpVit(C, f, t, u, c) { const D = bpDays(C.end, 28), z = wkSafe(() => swcZone(f, C.end)), v = D.map(k => wkSafe(() => G(k, f)) ?? null); if (v.filter(x => x != null).length < 5) return null;
  return [t, chart(D.map((k, i) => ({k, v: v[i]})), {unit: u, color: c, avg: true, noTrend: true, band: z ? [z.lo, z.hi] : null}), [['Cette semaine', bf(C.A[f], 0, ' ' + u)], ['Ta normale', bf(C.N[f], 0, ' ' + u)]]]; }
// Quel graphique derrière quelle ligne.
function bpOf(x, C) {
  const m = {'met:recovery': 'rec', 'met:hrv': 'hrv', 'met:rhr': 'rhr', 'met:effort': 'eff', 'met:weight': 'form', fuel: 'carb'};
  return bsTry(() => x.f ? (x.g ? BPG[x.g.split(':')[0]](C, x.g.split(':')[1]) : null) : x.dom === 'force' ? BPG.force(C, x) : x.dom === 'vite' && x.go === 'prog' ? BPG.vite(C, x) : x.z ? BPG.pain(C, x.z) : m[x.go] ? BPG[m[x.go]](C) : null, null);
}
const BP_GO = {prog: 'Tous tes progrès', fuel: 'Tes repas', cal: 'Ton calendrier', pain: 'Ton corps', sick: 'Ta santé', met: 'Voir la courbe entière', ex: 'La page de l\'exercice', vid: 'Ta vidéo', crs: 'Ta course', cmenu: 'Mes repas de course'};
function bpCard(x, C, head) {
  const g = bpOf(x, C), go = BP_GO[(x.go || '').split(':')[0]], f = x.f || {vite: 'S', force: 'S', assiette: 'N', corps: 'R'}[x.dom], e = x.f ? BSF[x.f][0] : {vite: 'Vitesse', force: 'Force', assiette: 'Assiette', corps: x.form ? 'Poids de forme' : 'Corps'}[x.dom];
  return `<section class="bp${x.neg ? ' neg' : ''}"><i class="bp-e f${f}">${e}</i>${head}${g ? `<div class="bp-l">${esc(g[0])}</div>${g[1] || ''}${g[2]?.length ? `<div class="bp-c">${g[2].map(([l, v]) => `<div><small>${esc(l)}</small><b>${esc(v)}</b></div>`).join('')}</div>` : ''}` : ''}${x.why && (x.f || !g) ? `<p class="bp-w">${esc(bsDot(x.why))}</p>` : ''}${go ? `<button type="button" class="bp-g" data-bsgo="${esc(x.go)}">${go}</button>` : ''}</section>`;
}
// La même semaine que la carte : les 7 derniers jours. Puis on recule de 7 jours en 7 jours.
function blnHtml() {
  const end = addDays(TODAY, -7 * BLN.off), C = bsWeek(end), A = C.A, N = C.N, now = !BLN.off, u = now ? wkStore()?.upd : null; if (now) BSC = C;
  const W4 = [0, 1, 2, 3].map(i => ({e: addDays(end, -7 * i), s: i ? wkStats(addDays(end, -7 * i)) : A})).reverse();
  const upd = u && Date.now() - u.at < 6 * 3600e3 ? `<p class="wk-up"><i aria-hidden="true"></i>Mis à jour à ${esc(new Date(u.at).toLocaleTimeString('fr-FR', {hour: '2-digit', minute: '2-digit'}).replace(':', ' h '))}${u.why?.length ? ' · ' + esc(u.why.join(', ')) : ''}</p>` : '';
  const F = bsTry(() => bsForm(end), null), sig = C.sig.map(s => bpCard(s, C, `<div class="bp-t"><b>${esc(s.v)}${s.u ? `<small>\u202f${esc(s.u)}</small>` : ''}</b><span>${esc(s.t)}</span></div>`)).join('');
  const form = F && !C.sig.some(s => s.form) ? bpCard({dom: 'corps', form: F, go: 'met:weight'}, C, `<div class="bp-t"><b>${fx(F.kg, 1)}<small>\u202fkg</small></b><span>${Math.abs(F.dw) < .3 ? `comme à ton ${F.rec}` : `${fx(Math.abs(F.dw), 1)} kg ${F.dw > 0 ? 'de plus' : 'de moins'} qu'à ton ${F.rec}${F.dw > 0 && F.mus - F.mus0 >= .3 ? `, dont ${fx(F.mus - F.mus0, 1)} de muscle` : ''}`}</span></div>`) : '';
  return `<div class="bln">
    <div class="bln-nav"><button type="button" class="chip" data-blnoff="1" aria-label="Semaine d'avant">‹</button><span>${esc(bsRange(C.from, C.end))}</span><button type="button" class="chip" data-blnoff="-1"${BLN.off ? '' : ' disabled'} aria-label="Semaine d'après">›</button></div>
    ${upd}<div class="bs-hh"><h2 class="bln-h">${esc(C.title)}</h2>${now && C.sig.length ? sayBtn() : ''}</div>
    <div class="bp-s">${sig}</div>
    ${C.todo.length ? `<div class="sec-label bs-al">Pour les 7 jours qui viennent</div><div class="bp-a">${C.todo.map(x => bpCard(x, C, `<div class="bp-t2"><b>${esc(x.t)}</b><em>${esc(bsDot(x.s))}</em></div>`)).join('')}</div>` : ''}
    ${form ? `<div class="sec-label">Ton poids de forme</div>${form}` : ''}
    <div class="sec-label">Tes chiffres <small>face aux 4 semaines d'avant · touche une ligne pour sa courbe</small></div>${blnRows(A, N, end)}
    <div class="sec-label">Les 4 dernières semaines</div>
    <div class="bln-t bln-4"><div class="bln-r bln-hd"><span></span>${W4.map(w => `<b>${esc(fmtShort(addDays(w.e, -6)).replace(/\.$/, ''))}</b>`).join('')}</div>
      ${[['Récup', w => bf(w.rec, 0, ' %')], ['Sommeil', w => w.sleep != null ? wkH(w.sleep) : '–'], ['Charge', w => bf(w.load, 0)], ['Séances', w => `${w.gym + w.track}`], ['Douleur', w => w.pain ? `${w.pain} j` : '0'], ['Poids', w => bf(w.weight, 1)]].map(([l, f]) => `<div class="bln-r"><span>${l}</span>${W4.map(w => `<b>${f(w.s)}</b>`).join('')}</div>`).join('')}</div>
    ${blnMonthHtml()}</div>`;
}

/* ---------- le bilan du mois ---------- */
const moDays = m => { const L = []; for (let k = m + '-01'; k.startsWith(m) && k <= TODAY; k = addDays(k, 1)) L.push(k); return L; };
function moDay(k) {
  const s = f => wkSafe(f), t = s(() => dayTotals(k)), g = s(() => fuelGoal(k)), w = M(k, 'well') || {};
  return {k, rec: s(() => recovery(k)?.score), hrv: s(() => G(k, 'hrv')), rhr: s(() => G(k, 'rhr')), sl: s(() => VAL.sleepH(addDays(k, 1))), bed: s(() => G(addDays(k, 1), 'bed')),
    eff: s(() => effortDay(k)), gym: s(() => logsOn(k).some(l => l.kind === 'gym')) || !!M(k, 'gymRpe'), trk: s(() => logsOn(k).some(l => l.kind === 'track')) || !!M(k, 'trackRpe'),
    grpe: M(k, 'gymRpe'), trpe: M(k, 'trackRpe'), kcal: t?.kcal || null, kg: g?.kcal || null, p: t?.p || null, water: s(() => waterOf(k).L),
    pain: s(() => maxPain(k)) || 0, zones: s(() => Object.entries(pains(k)).filter(([, v]) => +v > 0).map(([z, v]) => `${painTxt(z)} ${v}`).join(', ')) || '',
    well: w, str: M(k, 'eve')?.dstr || null, wt: s(() => W(k, 'weight'))};
}
function moStats(m) {
  const D = moDays(m).map(moDay), avg = f => wkMean(D.map(f));
  return {D, n: D.length, rec: avg(d => d.rec), hrv: avg(d => d.hrv), rhr: avg(d => d.rhr), sl: avg(d => d.sl), gym: D.filter(d => d.gym).length, trk: D.filter(d => d.trk).length,
    eff: D.reduce((a, d) => a + (d.eff || 0), 0), pain: D.filter(d => d.pain > 0).length, painMax: Math.max(0, ...D.map(d => d.pain)), kcal: avg(d => d.kcal && d.kg ? d.kcal / d.kg : null), p: avg(d => d.p),
    w0: D.find(d => d.wt)?.wt, w1: [...D].reverse().find(d => d.wt)?.wt, food: D.filter(d => d.kcal).length, quest: D.filter(d => M(d.k, 'mornAt')).length};
}
const moRev = m => S.app?.monthRev?.[m] || {};
function blnMonthHtml() {
  const m = BLN.mo || blnMonth(), X = moStats(m), R = moRev(m), r = R.rev, mn = S.app?.mental?.[m] || S.app?.mental?.[addDays(m + '-01', 32).slice(0, 7)];
  const opts = [0, 1, 2].map(i => addDays(TODAY.slice(0, 8) + '01', -i * 28).slice(0, 7)).filter((x, i, a) => a.indexOf(x) === i);
  const kv = (l, v, mt) => `<div class="bln-kv"${mt ? ` data-metric="${mt}" role="button"` : ''}><span>${l}</span><b>${v}</b></div>`;
  return `<div id="blnmo" class="bln-mo"><div class="bln-moh"><span class="eyebrow">Bilan du mois</span><div class="seg segsm">${opts.map(o => `<button type="button" data-blnmo="${o}" aria-pressed="${o === m}">${esc(new Date(o + '-15T12:00:00').toLocaleDateString('fr-FR', {month: 'short'}))}</button>`).join('')}</div></div>
    <h2 class="bln-h">${esc(moName(m))}${m === TODAY.slice(0, 7) ? ' <small>en cours</small>' : ''}</h2>
    <div class="bln-grid">${kv('Récup moyenne', bf(X.rec, 0, ' %'), 'recovery')}${kv('VFC', bf(X.hrv, 0, ' ms'), 'hrv')}${kv('FC repos', bf(X.rhr, 0), 'rhr')}${kv('Sommeil', X.sl != null ? wkH(X.sl) : '–', 'sleepH')}
      ${kv('Séances muscu', X.gym)}${kv('Séances piste', X.trk)}${kv('Charge du mois', bf(X.eff, 0), 'effort')}${kv('Jours de douleur', X.pain ? `${X.pain} · max ${X.painMax}/10` : '0')}
      ${kv('Apports / dépense', X.kcal != null ? bf(X.kcal * 100, 0, ' %') : '–')}${kv('Protéines', bf(X.p, 0, ' g/j'))}${kv('Poids', X.w0 && X.w1 ? `${fx(X.w0, 1)} → ${fx(X.w1, 1)} kg` : '–', 'weight')}${kv('Bilan mental', mn ? mn.note + '/100' : 'pas fait')}</div>
    ${r ? `<div class="card bln-rev"><span class="eyebrow">L'analyse de Claude</span>${r.titre ? `<h3>${esc(r.titre)}</h3>` : ''}${r.resume ? `<p>${esc(r.resume)}</p>` : ''}
      ${r.forts?.length ? `<div class="sec-label">Points forts</div><ol>${r.forts.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}
      ${r.faibles?.length ? `<div class="sec-label">Points faibles</div><ol>${r.faibles.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}
      ${r.objectifs?.length ? `<div class="sec-label">Le mois qui vient</div><ol>${r.objectifs.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}
      ${r.domaines ? Object.entries(r.domaines).map(([k, v]) => `<p class="small"><b>${esc(k)} :</b> ${esc(v)}</p>`).join('') : ''}</div>` : ''}
    <div class="sec-label">Mes notes du mois <small>enregistrées toutes seules</small></div>
    <textarea class="mini-in bln-notes" data-blnnotes="${m}" rows="4" placeholder="Ce qui s'est passé ce mois : compétitions, sensations, fatigue, vie perso, ce que tu veux changer…">${esc(R.notes || '')}</textarea>
    <div class="btnrow two" style="margin-top:12px"><button type="button" class="btn" data-blncopy="${m}">Copier pour Claude</button><button type="button" class="btn ghost" data-blnpaste="${m}">Coller sa réponse</button></div>
    <p class="small muted" data-tip="1" style="margin:8px 4px 0">« Copier » prend toutes les données du mois, jour par jour (récup, sommeil, séances, nutrition, douleurs, ressenti, poids), ton bilan mental, Ton cap et tes vidéos. Colle-les dans Claude, puis colle sa réponse ici : elle reste dans l'appli.</p>
    <textarea class="mini-in" data-blnin="${m}" rows="3" placeholder="Colle ici la réponse de Claude (avec le bloc json)" style="width:100%;margin-top:8px;display:none"></textarea></div>`;
}
function moPrompt(m) {
  const X = moStats(m), f = (v, d = 0) => v == null || Number.isNaN(+v) ? '' : fx(+v, d);
  const rows = X.D.map(d => [d.k, f(d.rec), f(d.hrv), f(d.rhr), d.sl != null ? f(d.sl, 1) : '', d.bed || '', f(d.eff, 1), [d.gym ? 'muscu' + (d.grpe ? ' RPE ' + d.grpe : '') : '', d.trk ? 'piste' + (d.trpe ? ' RPE ' + d.trpe : '') : ''].filter(Boolean).join(' + '),
    d.kcal ? `${Math.round(d.kcal)}/${Math.round(d.kg || 0)}` : '', f(d.p), d.water != null ? f(d.water, 1) : '', d.pain ? d.zones : '', ['slq', 'fat', 'sor', 'str', 'moo'].map(x => d.well[x] || '-').join('/'), d.str || '', f(d.wt, 1)].join(' ; ')).join('\n');
  const mn = S.app?.mental?.[m] || S.app?.mental?.[addDays(m + '-01', 32).slice(0, 7)];
  const c = typeof capGet === 'function' ? capGet() : null, ax = c ? capAxes(c).filter(a => a.st !== 'done').slice(0, 5).map(a => `- ${a.n} (${a.subs.filter(s => s.done).length}/${a.subs.length})`).join('\n') : '';
  const vp = typeof anaPts === 'function' ? anaPts('run') : null;
  return `Utilise les skills recup-kine, nutrition-sport, prepa-physique, coach-sprint et preparateur-mental. Fais mon BILAN DU MOIS de ${moName(m)} : complet, rien d'oublié, chiffré, comparé à mes normales, avec les liens entre les données (sommeil → récup → séances, nutrition → poids, douleurs → charge, mental → performance).
Je suis Oscar, sprinteur 60/100 m. Objectif : ${c ? `${c.ev} en ${chr(c.to)} (${c.res}, ${c.date})` : ''}.

Résumé : ${X.n} jours · récup ${f(X.rec)} % · VFC ${f(X.hrv)} ms · FC repos ${f(X.rhr)} · sommeil ${X.sl != null ? wkH(X.sl) : '?'} · ${X.gym} séances muscu, ${X.trk} piste · charge ${f(X.eff)} · ${X.pain} jours de douleur (max ${X.painMax}/10) · apports ${X.kcal != null ? f(X.kcal * 100) + ' % de la dépense' : '?'} sur ${X.food} jours notés · protéines ${f(X.p)} g/j · poids ${X.w0 ? f(X.w0, 1) + ' → ' + f(X.w1, 1) + ' kg' : '?'} · questionnaire du matin ${X.quest}/${X.n} jours.

Jour par jour (date ; récup % ; VFC ; FC repos ; sommeil h ; coucher ; effort ; séances ; kcal mangées/besoin ; protéines g ; eau L ; douleurs ; ressenti sommeil/fatigue/courbatures/stress/humeur sur 5 ; stress du soir sur 4 ; poids) :
${rows}

${mn ? `Bilan mental du mois : ${mn.note}/100 (tension ${mn.sc.tens}, humeur ${mn.sc.mood}, énergie ${mn.sc.burn}, mental de compétition ${mn.sc.comp}, équilibre ${mn.sc.life}).\n` : ''}${ax ? `Mes axes de travail (Ton cap) :\n${ax}\n` : ''}${vp?.n ? `Vidéos de course (${vp.n}) · points forts : ${vp.forts.slice(0, 4).map(x => x.t).join(' ; ')} · points faibles : ${vp.faibles.slice(0, 4).map(x => x.t).join(' ; ')}\n` : ''}${moRev(m).notes ? `Mes notes : ${moRev(m).notes}\n` : ''}
Réponds en français simple, phrases courtes, tableaux. Termine par un seul bloc \`\`\`json : {"tnr":"mois","mois":"${m}","titre":"…","resume":"…","forts":["…"],"faibles":["…"],"objectifs":["…","…","…"],"domaines":{"Récupération":"…","Entraînement":"…","Sprint":"…","Nutrition":"…","Mental":"…"}}`;
}
function moParse(t) { const x = t.match(/```json\s*([\s\S]*?)```/) || t.match(/(\{[\s\S]*"tnr"\s*:\s*"mois"[\s\S]*\})/); if (!x) return null;
  try { const j = JSON.parse(x[1].trim()); if (j.tnr !== 'mois') return null; const L = a => (Array.isArray(a) ? a : []).map(v => String(v).slice(0, 300)).slice(0, 8);
    return {titre: String(j.titre || '').slice(0, 120), resume: String(j.resume || '').slice(0, 1500), forts: L(j.forts), faibles: L(j.faibles), objectifs: L(j.objectifs), domaines: j.domaines && typeof j.domaines === 'object' ? Object.fromEntries(Object.entries(j.domaines).slice(0, 8).map(([k, v]) => [String(k).slice(0, 30), String(v).slice(0, 500)])) : null}; } catch (e) { return null; } }
let BLNT = null;
function moSave(m, patch, now) { S.app = {...(S.app || {}), monthRev: {...(S.app?.monthRev || {}), [m]: {...moRev(m), ...patch}}}; clearTimeout(BLNT);
  const go = () => dbSet('settings/app', {...S.app, updatedAt: new Date().toISOString()}).catch(() => {}); if (now) return go(); BLNT = setTimeout(go, 800); }
document.addEventListener('click', async e => { let b; const at = q => (b = e.target.closest?.(q));
  if (at('[data-bilan]')) { if (e.target.closest('[data-metric]')) return; try { oneHap(6); } catch (er) {} blnOpen(); return; }
  if (at('[data-blnoff]')) { if (b.disabled) return; sayStop(); BLN.off = Math.max(0, BLN.off + +b.dataset.blnoff); paneRender(); return; }
  if (at('[data-blnmo]')) { BLN.mo = b.dataset.blnmo; const y = $('#pane-scroll')?.scrollTop; paneRender(); if (y != null) $('#pane-scroll').scrollTop = y; return; }
  if (at('[data-blncopy]')) { try { await navigator.clipboard.writeText(moPrompt(b.dataset.blncopy)); toast('Bilan copié : colle-le dans Claude'); } catch (er) { toast('Copie impossible'); } return; }
  if (at('[data-blnpaste]')) { const t = document.querySelector(`[data-blnin="${b.dataset.blnpaste}"]`); if (t) { t.style.display = ''; t.focus(); } return; }
});
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('[data-bilan]')) { e.preventDefault(); blnOpen(); } });
document.addEventListener('input', e => { const t = e.target;
  if (t.matches?.('[data-blnnotes]')) { moSave(t.dataset.blnnotes, {notes: t.value}); return; }
  if (t.matches?.('[data-blnin]')) { const r = moParse(t.value); if (!r) return; const m = t.dataset.blnin; moSave(m, {rev: r, at: new Date().toISOString()}, true); toast('Bilan du mois rangé'); const y = $('#pane-scroll')?.scrollTop; paneRender(); if (y != null) $('#pane-scroll').scrollTop = y; }
});
// Les notifications : vendredi soir → la page Bilan ; début du mois → le bilan du mois.
function blnAuto(part) { const t = setInterval(() => { if (!S.app || window.TNR_SPLASH_ON || document.getElementById('splash')) return; clearInterval(t); blnOpen(part); }, 250); }
navigator.serviceWorker?.addEventListener('message', e => { const o = e.data?.open || ''; if (/[?&]q=bilan/.test(o)) blnAuto(); else if (/[?&]q=mois/.test(o)) blnAuto('mois'); });
{ const q = new URLSearchParams(location.search).get('q'); if (q === 'bilan' || q === 'mois') { history.replaceState(history.state, '', location.pathname); blnAuto(q === 'mois' ? 'mois' : ''); } }
