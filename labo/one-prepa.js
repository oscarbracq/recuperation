/* ================= Préparer une course, 6 semaines avant (v241, décembre 2026) =================
   Oscar, le 25 décembre : « la compétition, c'est quelque chose qui se prépare plusieurs semaines avant […] un brief de comment préparer
   la compétition […] pour arriver frais et préparé ». Et : « mes séances de sprint sont toujours à la même heure ».
   · S'ouvre depuis le bouton « J-… » en haut de l'accueil (labo/one-haut.js) ou depuis la course, dans « Ma saison ».
   · La page : les semaines de S-6 à S-1, trois choses au plus par semaine, à cocher. Ce que l'appli peut voir seule se coche seul.
   · Jamais une séance changée : les chiffres viennent de son programme, les actions sont ce qui dépend de lui (échauffement, repas,
     pointes, sac, mot). « Prouvé » quand des études le montrent, « habitude » sinon.
     Affûtage : Bosquet 2007 (volume −41 à −60 % sur 2 semaines, même intensité), Haugen 2019. Heure du jour : Chtourou et Souissi 2012.
   Rangé dans settings/app.course[date].pr = {id: jour coché}. Tout est en « function » et en « var ». */
var PRP_MOT = {6: 'Pose les bases', 5: 'Monte en vitesse', 4: 'Règle ton départ', 3: 'Dernière grosse semaine', 2: 'Moins, mais vite', 1: 'Frais et relâché'};
function prpS(j) { return Math.min(6, Math.ceil(j / 7)); }
// La course à préparer : la plus proche, de 2 à 42 jours.
function prpRace() { const r = crsNext(); if (!r) return null; const j = daysBetween(TODAY, r.d); return j >= 2 && j <= 42 ? {...r, j, s: prpS(j)} : null; }
function prpDay(k, at) { const j = daysBetween(TODAY, k), part = at == null ? '' : at < 720 ? ' matin' : at >= 1020 ? ' soir' : ''; if (j <= 0) return part === ' soir' ? 'ce soir' : part ? 'ce matin' : 'aujourd\'hui'; if (j === 1) return 'demain' + part;
  const D = new Date(k + 'T12:00'); return j < 7 ? D.toLocaleDateString('fr-FR', {weekday: 'long'}) + part : 'le ' + D.toLocaleDateString('fr-FR', {day: 'numeric', month: 'long'}); }
// Les séances qui conviennent, entre deux jours : [{k, p, w : « lundi soir »}].
function prpAll(kd, a, b, ok) {
  const L = []; for (let k = a < TODAY ? TODAY : a; k <= b; k = addDays(k, 1)) { const p = planForK(k, kd); if (!p || kindDone(k, kd) || kindSkip(k, kd) || k === TODAY && sessWhen(k, kd).st !== 'before' || !ok(p)) continue; const x = bsTry(() => dayPlan(k).find(y => y.c === (kd === 'gym' ? 'muscu' : 'athle')), null), at = x ? tmin(x.a) : kd === 'gym' ? 600 : 1095; L.push({k, p, at, w: prpDay(k, at)}); }
  return L;
}
function prpBlk(p) { return (p.items || []).some(it => it.ex === 'blocks' || it.start === 'blocks' || /d[ée]part/i.test(p.name)) && (p.items || []).some(motMain); }
// Son programme, semaine par semaine : mètres de sprint et séries lourdes (85 % ou plus), faits ou prévus.
function prpVol(a, b) {
  const o = {m: 0, h: 0, n: 0}; for (let k = a; k <= b; k = addDays(k, 1)) {
    const L = logsOn(k), t = L.filter(l => l.kind === 'track'), g = L.filter(l => l.kind === 'gym'), pt = !t.length && k >= TODAY ? planForK(k, 'track') : null, pg = !g.length && k >= TODAY ? planForK(k, 'gym') : null;
    o.m += t.reduce((x, l) => x + (+l.sprintM || 0), 0) + (pt?.items || []).reduce((x, it) => { if (!motMain(it) || motType(it) === 'tech') return x; const n = it.seq ? Math.max(1, +it.blocks || 1) * it.seq.length : +it.reps || 1, d = it.seq ? bsMean(it.seq) : +it.dist || 0; return x + n * d; }, 0);
    for (const l of g) for (const it of l.items || []) { const M = bsTry(() => rmOf(it.ex, '', l.gym)?.kg, 0); if (M && exOf(it.ex).u === 'kg') o.h += (it.sets || []).filter(s => +s.reps <= 5 && +s.kg >= M * .845).length; }
    for (const it of pg?.items || []) if (+it.pct >= 85) o.h += +it.sets || 0;
    o.n += t.length + g.length + (pt ? 1 : 0) + (pg ? 1 : 0); }
  return o;
}

/* ---------- ce qui dépend de lui ----------
   a, b : de quelle semaine à quelle semaine (S-a à S-b). f : la séance qu'il faut ; w(x) : les mots, une fois la séance trouvée.
   ok : l'appli le voit toute seule (auto : il n'y a rien à cocher). */
function prpTasks(r) {
  const d = r.d, g = crsGet(d), tst = S.fset?.crsm?.[d]?.t || '', out = [], add = (id, a, b, o) => out.push({id, a, b, ...o}), shoe = typeof crsShoe === 'function' ? crsShoe(d) : 'SP4', word = bsTry(() => crsWord(d), ''), blk = {kd: 'track', ok: prpBlk}, at = x => x ? cap(x.w) + ' : ' : '', on = x => x ? ' ' + x.w : '', to = x => x ? 'plan:' + x.p.id : '';
  add('insc', 6, 3, {t: 'Vérifie ton inscription', s: 'Date limite et licence : vois avec ton club', h: 'Vérifie ton inscription avec ton club'});
  add('ech', 5, 3, {t: 'Répète ton échauffement de course', f: blk, w: x => ({s: `${at(x)}50 min, 3 accélérations, 2 départs`, h: `Répète ton échauffement de course${on(x)}`, go: to(x)})});
  const v = bsTry(() => TV.list().find(v => vKind(v) === 'run' && ['depart', 'acc'].includes(v.an?.ph || v.phase) && v.d >= addDays(d, -35)), null);
  add('film', 5, 2, {t: 'Filme un départ', ok: !!v, at: v?.d, f: v ? null : blk, w: x => v ? {s: `Fait ${bsDay(v.d)} : tu compareras le jour J`, go: 'vid:' + v.id} : {s: `${at(x)}tu compareras avec le jour J`, h: `Filme un départ${on(x)}`, go: 'film:depart'}});
  { const Q = bsTry(() => sp4Plan(), null), k = Q ? Object.keys(Q.days).filter(k => k < d).sort()[0] : null, n = k ? Q.days[k].n : 4, L = ['', 'les accélérations de l\'échauffement', 'les 2 premières courses', 'les 4 premières courses', 'toute la séance'][n] || 'toute la séance';
    if (Q && g.sh !== 'spikes' && (k || Q.done.length)) add('sp4', 4, 2, {t: k && n < 4 ? `Habitue-toi à tes ${shoe}` : `${shoe} : garde-les en pied`, s: k ? `${cap(prpDay(k))} : ${L}` : 'Prêtes', k, ok: !k, auto: 1, h: k ? `${shoe} ${prpDay(k)} : ${L}` : '', go: 'sp4'}); }
  add('rep', 4, 2, {t: 'Teste ton repas de course', s: tst ? `Prévu ${prpDay(tst)}` : 'Un soir de piste, avant la course', ok: !!tst && tst < TODAY, h: 'Teste ton repas de course', go: 'cmenu:' + d});
  add('jour', 3, 2, {t: 'Échauffe-toi en plein jour', f: {kd: 'gym', ok: p => !/maison/i.test(p.name), m: 780, need: 1}, w: x => ({s: `${at(x)}avant la muscu, 20 min. Ta course est en journée`, h: `Échauffement de course${on(x)}, avant la muscu`, go: to(x)})});
  add('sig', 3, 2, {t: 'Pars au signal', f: blk, w: x => ({s: `${at(x)}quelqu'un tape dans ses mains, 2 départs`, h: `Pars au signal${on(x)}, 2 départs`, go: to(x)})});
  { const x = prpAll('gym', TODAY, addDays(d, -4), p => p.items.some(it => +it.pct >= 85)).at(-1), p = x ? null : logs().filter(l => l.kind === 'gym' && l.date >= addDays(d, -21) && l.date < d).at(-1); if (x || p) add('lourd', 2, 2, {t: 'Ta dernière barre lourde', s: x ? `${cap(prpDay(x.k))}, à ${daysBetween(x.k, d)} jours. Après : léger et vite` : 'Faite. Maintenant : léger et vite', k: x?.k, ok: !x, yes: 1, auto: 1, h: x ? `Dernière barre lourde ${prpDay(x.k)}, puis léger et vite` : '', go: to(x)}); }
  if (r.but) add('aff', 2, 1, {t: 'Moitié moins de séries, même vitesse', s: 'Deux semaines : on coupe la quantité, jamais l\'intensité', yes: 1, h: 'Moitié moins de séries, même vitesse'});
  add('simu', 2, 1, {t: 'Fais une fausse course', f: {...blk, last: 1, b: 4}, w: x => ({s: `${at(x)}tenue, ${shoe}, échauffement complet, 1 départ à fond`, h: `Fausse course${on(x)} : tenue, ${shoe}, 1 départ à fond`, go: to(x)})});
  add('mot', 3, 1, {t: 'Ton mot de course', s: word ? `« ${word} », le même à chaque départ` : 'Un seul, le même à chaque départ', ok: !!word, auto: 1, h: 'Choisis ton mot de course, un seul', go: 'crs:' + d});
  add('heure', 2, 1, {t: 'Écris l\'heure de ta série', s: g.h ? `${tfr(g.h)} : ta journée est prête` : 'Ta journée se remplit toute seule', ok: !!g.h, auto: 1, h: 'Écris l\'heure de ta série', go: 'crs:' + d});
  { const L = crsBag(), n = L.filter(y => g.ok?.[y]).length; add('sac', 1, 1, {t: 'Prépare ton sac', s: `${n} sur ${L.length} prêts`, ok: n === L.length, auto: 1, h: `Prépare ton sac : ${n} sur ${L.length}`, go: 'crs:' + d}); }
  add('rien', 1, 1, {t: 'N\'ajoute rien', s: 'Tes séances sont déjà plus courtes. Même repas, mêmes pointes', h: 'N\'ajoute rien : même repas, mêmes pointes'});
  const pr = g.pr || {}; return out.map(x => ({...x, done: !!(x.ok || pr[x.id]), at: pr[x.id] || x.at || ''}));
}
// Chaque action dans une seule semaine, avec une séance de CETTE semaine, sur des jours différents. Trois au plus, la plus urgente d'abord.
function prpWeeks(r) {
  const d = r.d, s = r.s, o = {}, used = {}, put = (w, x) => { (o[w] ||= []).push(x); }, wk = k => prpS(Math.max(1, daysBetween(k, d))), say = (x, q) => ({...x, ...x.w?.(q), k: q?.k || x.k});
  const find = (x, w) => { const a = addDays(d, -7 * w), e = addDays(a, 6), m = x.f.b ? addDays(d, -x.f.b) : e, L = prpAll(x.f.kd, a, m < e ? m : e, x.f.ok).filter(q => !x.f.m || q.at < x.f.m); if (x.f.last) L.reverse(); return L.find(q => !used[q.k]) || L[0] || null; };
  let Q = []; for (const x of prpTasks(r)) if (x.done) put(Math.max(x.b, Math.min(x.a, x.at ? wk(x.at) : Math.max(s, x.b))), say(x)); else if (x.b > s) put(x.b, {...say(x), late: 1}); else Q.push(x);
  for (let w = s; w > 0; w--) {
    const C = Q.filter(x => x.a >= w && (!x.k || wk(x.k) >= w || x.b === w)).map(x => ({x, q: x.f ? find(x, w) : null})).filter(c => c.x.k ? wk(c.x.k) <= w || c.x.b === w : !c.x.f || c.q || c.x.b === w && !c.x.f.need).sort((p, q) => q.x.b - p.x.b || (q.x.auto || 0) - (p.x.auto || 0));
    let n = (o[w] || []).filter(x => !x.done && !x.late).length;
    for (const {x} of C) { if (n >= 3 && x.b !== w) continue; const q = x.f ? find(x, w) : null; if (q) used[q.k] = 1; put(w, say(x, q)); n++; Q = Q.filter(y => y !== x); } }
  for (const w in o) o[w].sort((p, q) => (p.done || p.late || 0) - (q.done || q.late || 0) || (p.k || '9').localeCompare(q.k || '9')); return o;
}
// La chose à faire maintenant : la première pas faite de la semaine, celle qui a une date proche d'abord.
function prpNow(r, W = prpWeeks(r)) { for (let w = r.s; w > 0; w--) { const L = (W[w] || []).filter(x => !x.done && !x.late); if (L.length) return L.find(x => x.k) || L[0]; } return null; }

/* ---------- à l'écran ---------- */
function prpBar(r) { return `<i class="prp-b" aria-hidden="true">${[6, 5, 4, 3, 2, 1].map(w => `<u${w > r.s ? ' class="on"' : w === r.s ? ` class="now" style="--p:${Math.round(Math.max(.08, Math.min(1, (7 * w - r.j) / 7)) * 100)}%"` : ''}></u>`).join('')}</i>`; }
// Son objectif se rentre ici (29 décembre : « mon objectif, je le rentre où ? […] il faudrait que tu le mettes dans J-12 ») : pour cette course, et pour la grande de sa saison.
function prpGoal(d) {
  const L = crsAll().filter(x => x.d >= TODAY && (x.d === d || x.but)), day = k => new Date(k + 'T12:00').toLocaleDateString('fr-FR', {day: 'numeric', month: 'long'});
  return L.length ? `<div class="card prpg"><b>Ton objectif</b>${L.map(x => `<label class="crs1"><span>${esc(x.n)}<small>${esc(x.ev)} · ${esc(day(x.d))}</small></span><input class="mini-in num" inputmode="decimal" data-prpobj="${x.d}" value="${x.to ? fx(x.to, 2) : ''}" placeholder="7,45" aria-label="Ton objectif, en secondes"></label>`).join('')}</div>` : '';
}
function prpHtml(d) {
  const q = crsOn(d); if (!q) return '<div class="empty" style="margin-top:14px">Cette course a été retirée.</div>';
  const j = daysBetween(TODAY, d), r = {...q, j, s: Math.max(1, prpS(j))}, W = prpWeeks(r), T = Object.values(W).flat(), n = T.filter(x => x.done).length, V = {}; for (let w = 6; w > 0; w--) V[w] = prpVol(addDays(d, -7 * w), addDays(d, -7 * w + 6));
  const big = Math.max(...[6, 5, 4, 3].map(w => V[w].m)), top = Math.max(1, ...Object.values(V).map(v => v.m)), next = crsAll().filter(x => x.d > TODAY && daysBetween(TODAY, x.d) <= 90);
  const row = x => `<li class="${x.done ? 'ok' : x.late ? 'late' : ''}"><button type="button" class="rap-m"${x.go ? ` data-bsgo="${esc(x.go)}"` : ''}><span><b>${esc(x.t)}</b><small>${esc(x.s)}</small></span><em class="${x.yes ? 'yes' : ''}">${x.yes ? 'prouvé' : ''}</em></button><button type="button" class="rap-o${x.done ? ' ok' : ''}" data-prpok="${x.id}" data-prpd="${d}"${x.auto ? ' disabled' : ''} aria-pressed="${x.done}" aria-label="${esc(x.t)}">${TICK}</button></li>`;
  const wk = w => { const a = addDays(d, -7 * w), b = addDays(d, -7 * w + 6), v = V[w], cut = w < 3 && big ? Math.round((v.m / big - 1) * 100) : 0, L = W[w] || [], past = w > r.s;
    return `<details class="prpw${w === r.s ? ' now' : past ? ' off' : ''}"${w === r.s ? ' open' : ''}><summary><span class="prpw-n num">S-${w}</span><span><b>${esc(PRP_MOT[w])}</b><small>${esc(bsRange(a, b))}</small></span><i>${L.length ? `${L.filter(x => x.done).length}/${L.length}` : ''}</i>${v.m && big ? `<span class="prpw-v"><u style="width:${Math.round(Math.min(1, v.m / top) * 100)}%"></u><em class="num">${fx(v.m)} m${cut <= -10 ? ` · ${fx(cut).replace('-', '−')} %` : ''}</em></span>` : ''}</summary>${L.length ? `<ul>${L.map(row).join('')}</ul>` : '<p class="small muted" data-tip="1" style="margin:4px 0 10px">Suis ton programme, rien de plus.</p>'}</details>`; };
  return `<div class="prpp">${next.length > 1 ? `<div class="chipsx">${next.map(x => `<button type="button" class="chip" data-prpto="${x.d}" aria-pressed="${x.d === d}">${esc(new Date(x.d + 'T12:00').toLocaleDateString('fr-FR', {day: 'numeric', month: 'short'}))}</button>`).join('')}</div>` : ''}
    <div class="crsh"><span class="eyebrow">${esc(cap(fmtDay(d)))}</span><h2 class="num">J-${j}</h2><p>${esc(r.n)} · ${esc(r.ev)}</p></div>
    ${j <= 42 ? prpBar(r) : ''}${prpGoal(d)}<p class="prpk"><b class="num">${n}<small>/${T.length}</small></b> prêt${n > 1 ? 's' : ''}${big ? '<span>Mètres de sprint par semaine</span>' : ''}</p>
    ${[6, 5, 4, 3, 2, 1].filter(w => w <= r.s).map(wk).join('')}${r.s < 6 ? `<details class="reu-d prpo"><summary>Les semaines passées</summary>${[6, 5, 4, 3, 2].filter(w => w > r.s).map(wk).join('')}</details>` : ''}
    <button type="button" class="btn" data-course="${d}" style="width:100%;margin-top:16px">Ma journée de course</button></div>`;
}
function prpPane(d) { d = d || crsNext()?.d; openPane({title: 'Préparer ma course', full: true, prp: d, render: () => prpHtml(P.stack.at(-1)?.prp || d)}); }
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset?.prpobj, r = d && crsOn(d); if (!r) return; const v = Math.round(parseFloat(t.value.replace(/["″]/g, ',').replace(',', '.')) * 100) / 100;
  if (v > 5 && v < 60) { crsSave(r, {n: r.n, d, ev: r.ev, to: v}); try { oneHap(8); } catch (er) {} } else if (t.value.trim()) toast('Écris ton chrono, ex. 7,45'); else if (!r.but) crsSave(r, {n: r.n, d, ev: r.ev, to: null});
  crsDraw();
});
document.addEventListener('click', e => {
  let b; const at = q => (b = e.target.closest?.(q));
  if (at('[data-prp]')) { e.preventDefault(); try { oneHap(6); } catch (er) {} prpPane(b.dataset.prp); return; }
  if (at('[data-prpto]')) { const v = P.stack.at(-1); if (v) v.prp = b.dataset.prpto; paneRender(); return; }
  if (at('[data-prpok]') && !b.disabled) { const d = b.dataset.prpd, id = b.dataset.prpok, pr = {...(crsGet(d).pr || {})}; if (pr[id]) delete pr[id]; else pr[id] = TODAY; try { oneHap(8); } catch (er) {} crsSet(d, {pr}); }
});
