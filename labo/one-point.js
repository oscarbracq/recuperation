/* ================= Le point du dimanche =================
   Une fois par semaine (le dimanche si possible, sinon quand il veut) : tout ce qui s'est passé part chez ses préparateurs
   physiques (Claude, skills prepa-physique et coach-sprint), qui réadaptent la suite du plan. Rien à adapter : rien ne bouge.
   · « Copier ma semaine » : UN texte complet (jour par jour, prévu et fait, forme, douleurs, muscles, max, tests, vidéos, et
     toutes les séances à venir avec leur date et leur identifiant).
   · Sa réponse se colle au même endroit : chaque séance changée montre l'avant et l'après, on la garde ou on la refuse.
   · Une séance changée REMPLACE celle du même jour et du même type, sous le même identifiant : jamais deux séances.
     L'ancienne reste dans la séance (« was ») : « Annuler » la remet.
   Rangé dans settings/training.point = [{at, date, bilan, ch: [{id, key, why…}]}], les 12 derniers. */
const PD = {who: 'all', say: '', paste: '', res: null, err: '', no: new Set(), sent: false, dol: null};   // dol : le point fait pour une douleur (labo/one-quest.js)
const PD_W = {gym: 'Muscu', track: 'Sprint'};
const pdList = () => Array.isArray(S.tset?.point) ? S.tset.point : [];
const pdLast = () => pdList()[0] || null;
// Depuis le dernier point : 7 jours au moins, 28 au plus. Le tout premier : les 14 derniers jours.
function pdFrom() { const l = pdLast(), a = l ? addDays(l.date, 1) : addDays(TODAY, -13), min = addDays(TODAY, -27), max = addDays(TODAY, -6); return a < min ? min : a > max ? max : a; }
// La pastille : le dimanche, tant que le point du jour n'est pas fait.
const pdDue = () => dow(TODAY) === 0 && !!S.tsetReady && !pdList().some(p => p.date === TODAY && !p.dol);
// Le bouton : en haut de l'accueil, entre la roue et « + » (labo/one-haut.js).
// Muscu par défaut ; Sprint s'il vient d'une page réglée sur Sprint. « Les deux » reste à un toucher.
const pdSide = () => [...document.querySelectorAll('[data-tkind="track"][aria-pressed="true"]')].some(b => b.checkVisibility ? b.checkVisibility() && b.getBoundingClientRect().left >= 0 && b.getBoundingClientRect().left < innerWidth : false) ? 'track' : 'gym';

/* ---------- ce qui part : toute la semaine, en texte ---------- */
const pdN = (v, d = 0) => v == null || v === '' || Number.isNaN(+v) ? '-' : fx(+v, d);
const pdDn = k => `${DAYS_FR[dow(k)].toLowerCase()} ${k}`;
// Ce qu'il a fait en plus de ses séances : vélo, cours donné, marche (la charge que le plan ne voit pas).
function pdActs(k) {
  const own = kd => logsOn(k).some(l => l.kind === kd) || !!M(k, kd + 'Rpe'), g = wkSafe(() => gymAct(k)), t = wkSafe(() => trackAct(k)), rec = (M(k, 'recov') || []).reduce((a, x) => a + (+x.min || 0), 0);
  return [...(G(k, 'acts') || []).filter(a => !(a === g && own('gym')) && !(a === t && own('track')) && a.min >= 5).map(a => `${(ACT[a.type]?.[0] || a.name || a.type || 'activité').toLowerCase()} ${Math.round(a.min)} min${a.km ? ` ${fx(a.km, 1)} km` : ''}${a.avgHr ? ` FC ${Math.round(a.avgHr)}` : ''}`),
    ...(M(k, 'acts') || []).filter(a => a.t !== 'gym' && a.t !== 'track').map(a => `${(RACT_N[a.t] || a.t).toLowerCase()} ${a.min || '?'} min${a.rpe && !clsMine(a) ? ` RPE ${a.rpe}` : ''}`), rec ? `récup active ${rec} min` : ''].filter(Boolean).join(', ');
}
function pdDays(from) {
  const L = [];
  for (let k = from; k <= TODAY; k = addDays(k, 1)) {
    const s = wkSafe, w = M(k, 'well') || {}, t = s(() => dayTotals(k)), g = s(() => fuelGoal(k)), P = Object.entries(s(() => pains(k)) || {}).filter(([, v]) => +v > 0).map(([z, v]) => `${painTxt(z)} ${v}/10`), sick = M(k, 'sick') || [];
    L.push([pdDn(k), pdN(s(() => recovery(k)?.score)), pdN(s(() => feelScore(k).c)), pdN(s(() => dayForm(k)?.score)), pdN(G(k, 'hrv')), pdN(G(k, 'rhr')), pdN(s(() => VAL.sleepH(k)), 1), G(k, 'bed') || '-', pdN(s(() => effortDay(k)), 1),
      ['slq', 'fat', 'sor', 'str', 'mood', 'mot'].map(x => w[x] || '-').join('/'), P.join(', ') || (S.manual?.[k] ? '0' : '-'), pdActs(k) || '-', M(k, 'eve')?.dstr || '-', sick.length ? 'malade : ' + sick.join(', ') : '-', t?.kcal ? `${Math.round(t.kcal)}/${Math.round(g?.kcal || 0)} kcal, ${Math.round(t.p || 0)} g` : '-', pdN(W(k, 'weight'), 1), M(k, 'notes') ? `« ${String(M(k, 'notes')).replace(/\s+/g, ' ').slice(0, 300)} »` : ''].filter((x, i) => i < 16 || x).join(' ; '));
  }
  return L.join('\n');
}
// Des séries pareilles à la suite se lisent en une fois : « 3 × (60 kg × 8, RPE 7) ».
const pdGrp = L => { const o = []; for (const t of L) { if (o.at(-1)?.t === t) o.at(-1).n++; else o.push({t, n: 1}); } return o.map(x => x.n > 1 ? `${x.n} × (${x.t})` : x.t).join(', '); };
// Gauche et droite pareilles : une seule série « par côté ».
function pdSides(L) { const o = []; for (let i = 0; i < L.length; i++) { const a = L[i], b = L[i + 1]; if (a.side && b?.side && a.side !== b.side && a.kg === b.kg && a.reps === b.reps && a.rpe === b.rpe && a.rir === b.rir) { o.push({...a, side: 'par côté'}); i++; } else o.push(a); } return o; }
const pdSets = it => Array.isArray(it.reps) ? pdGrp(it.reps.map(r => [r.dist ? r.dist + ' m' : '', r.t ? fx(+r.t, 2) + ' s' : '', r.v ? fx(+r.v, 2) + ' m/s' : '', r.rpe ? 'RPE ' + r.rpe : ''].filter(Boolean).join(' '))) || (it.min ? it.min + ' min' : '')
  : pdGrp(pdSides(it.sets || []).map(s => [`${s.kg ? fx(+s.kg, +s.kg % 1 ? 1 : 0) + ' kg × ' : ''}${uVal(it, s.reps)}`, s.side || '', s.rir != null && s.rir !== '' ? 'RIR ' + s.rir : s.rpe ? 'RPE ' + s.rpe : ''].filter(Boolean).join(' ')));
// La dose prévue, avec les kilos que son max donne : de quoi voir s'il a pris plus lourd ou plus léger.
function pdPlan(it, g) { it = planFix(it); const r = it.pct && !it.kg && exOf(it.ex).t === 'gym' ? wkSafe(() => rmOf(it.ex, '', g || undefined)) : null; return (itemText({...it, note: ''}) || '') + (r?.kg ? ` (≈ ${fx(Math.round(r.kg * it.pct / 250) * 2.5, 1).replace(/,0$/, '')} kg)` : ''); }
function pdLog(l, p) {
  const q = p ? sesOf(p, 'full', l.kind === 'gym' ? l.gym || undefined : undefined) : null, left = (q?.items || []).filter(it => it.ex !== 'warmup' && !it.min), L = [], I = l.items || [], own = new Map();
  for (const it of I) { const i = left.findIndex(x => x.ex === it.ex); if (i >= 0) own.set(it, left.splice(i, 1)[0]); }
  for (const it of I) if (!own.has(it) && exOf(it.ex).t === 'gym') { const F = famOf(it.ex) || [], c = exOf(it.ex).cat, i = left.findIndex(x => F.includes(x.ex) || x.from === it.ex); if (i >= 0) own.set(it, {...left.splice(i, 1)[0], swap: true}); }
  for (const it of I) { const pl = own.get(it), min = it.min || it.tw || exOf(it.ex).u === 'min';
    L.push(`  - ${exOf(it.ex).n} (${it.ex}) : ${pl ? `prévu ${pl.swap ? exOf(pl.ex).n + ' ' : ''}${pdPlan(pl, l.gym)} → ` : q && !min ? 'ajouté → ' : ''}fait ${pdSets(it) || 'sans détail'}${it.shoe === 'carbon' ? ' · en ' + raceShoe(l.date) : +it.cb ? ` · les ${it.cb} premières en ${raceShoe(l.date)}` : ''}${it.note ? ` · note : ${String(it.note).slice(0, 160)}` : ''}`); }
  if (left.length) L.push('  - pas fait : ' + left.map(it => `${exOf(it.ex).n} (${it.ex}) ${pdPlan(it)}`).join(' ; '));
  return `${pdDn(l.date)} · ${PD_W[l.kind] || l.kind} · ${l.name}${l.gym && l.kind === 'gym' ? ' · ' + gymName(l.gym) : ''} · FAITE · ${l.min || '?'} min${p && l.kind === 'gym' ? ` (prévu ${estMin(p)})` : ''} · RPE ${l.rpe || '?'}${l.sprintM ? ` · ${l.sprintM} m de sprint` : ''}${l.shoes ? ' · ' + l.shoes : ''}${l.sp4 != null && l.sp4 < 9 ? ` · ${raceShoe(l.date)} : ` + SP4_FEEL.find(f => f[0] === l.sp4)[1].toLowerCase() : ''}${l.note ? ` · son commentaire : « ${String(l.note).replace(/\s+/g, ' ').slice(0, 400)} »` : ''}\n${L.join('\n')}`;
}
function pdDone(from) {
  const L = [];
  for (let k = from; k <= TODAY; k = addDays(k, 1)) for (const kd of ['gym', 'track']) {
    const p = planForK(k, kd), lg = logsOn(k).filter(l => l.kind === kd);
    if (lg.length) { for (const l of lg) L.push(pdLog(l, planById(l.plan) || p)); continue; }
    if (kindDone(k, kd)) L.push(`${pdDn(k)} · ${PD_W[kd]} · ${p ? p.name : 'séance'} · FAITE, sans le détail des séries${M(k, kd + 'Rpe') ? ` · RPE ${M(k, kd + 'Rpe')}` : ''}${M(k, kd + 'Min') ? ` · ${M(k, kd + 'Min')} min` : ''}`);
    else if (p && k < TODAY) L.push(`${pdDn(k)} · ${PD_W[kd]} · ${p.name} · PAS FAITE${kindSkip(k, kd) ? ' (il l\'a passée)' : ''} : ${p.items.filter(it => !it.min).map(it => `${it.ex} ${pdPlan(it)}`).join(', ')}`);
  }
  return L.join('\n') || 'Aucune séance notée sur la période.';
}
function pdTrend() {
  const E = [3, 2, 1, 0].map(i => addDays(TODAY, -7 * i)), A = E.map(e => ({e, s: wkStats(e), f: wkMean(wkDays(e).map(k => wkSafe(() => feelScore(k).c))), m: wkDays(e).reduce((a, k) => a + logsOn(k).reduce((b, l) => b + (l.sprintM || 0), 0), 0), t: wkDays(e).reduce((a, k) => a + logsOn(k).reduce((b, l) => b + (l.tonnage || 0), 0), 0)}));
  const R = [['Récupération %', x => pdN(x.s.rec)], ['Ressenti %', x => pdN(x.f)], ['VFC ms', x => pdN(x.s.hrv)], ['FC au repos', x => pdN(x.s.rhr)], ['Sommeil h', x => pdN(x.s.sleep, 1)], ['Effort cumulé', x => pdN(x.s.load)], ['Jours durs', x => pdN(x.s.hard)], ['Séances muscu', x => pdN(x.s.gym)], ['Séances sprint', x => pdN(x.s.track)], ['Mètres de sprint', x => pdN(x.m)], ['Kilos soulevés', x => pdN(x.t)], ['Jours avec douleur (max)', x => `${x.s.pain} (${x.s.painMax}/10)`], ['Protéines g/jour', x => pdN(x.s.prot)], ['Apports / besoin %', x => pdN(x.s.kcal == null ? null : x.s.kcal * 100)], ['Poids kg', x => pdN(x.s.weight, 1)], ['Masse grasse %', x => pdN(wkMean(wkDays(x.e).map(k => W(k, 'fatPct'))), 1)]];
  return `7 jours finissant le : ${A.map(x => x.e).join(' ; ')}\n` + R.map(([n, f]) => `${n} : ${A.map(f).join(' ; ')}`).join('\n');
}
function pdMus() {
  const st = musState(), hi = st.filter(x => x.pct >= 60 || x.fatPct >= 60).sort((a, b) => b.pct - a.pct), lo = st.filter(x => x.pct < 25).map(x => x.n), off = musBalance(st).filter(x => x.off);
  return [`Muscles les plus chargés sur 7 jours (100 % = sa limite de la semaine) : ${hi.map(x => `${x.n} ${Math.round(x.pct)} %${x.fatPct >= 60 ? ` (fatigue ${Math.round(x.fatPct)} %)` : ''}`).join(', ') || 'aucun au-dessus de 60 %'}.`, lo.length ? `Peu travaillés (sous 25 %) : ${lo.join(', ')}.` : '', off.length ? `Équilibres à surveiller : ${off.map(x => `${x.n} ${fx(x.r, 2)}`).join(', ')}.` : ''].filter(Boolean).join('\n');
}
function pdWho() {
  const L = [], n = seasonNow(TODAY), pr = S.profile || {}, sp = pr.sprinter || {}, c = wkSafe(() => capGet()), se = S.tset?.season, l = pdLast();
  if (n && !n.before && !n.after) L.push(`Saison : bloc « ${n.name} », semaine ${n.week} sur ${n.of}${n.goal ? ' (' + n.goal + ')' : ''}${n.comp != null ? `, compétition dans ${n.comp} jour${n.comp > 1 ? 's' : ''}` : ''}.`);
  if (se?.blocks?.length) L.push(`Blocs, depuis le ${se.start} : ${se.blocks.map(b => `${b[0]} ${b[1]} sem.`).join(' → ')}.${se.comp ? ` Dernières compétitions de 60 m : ${se.comp}.` : ''}${se.comp2 ? ` De 100 m : ${se.comp2}.` : ''}`);
  if (crsLine()) L.push(crsLine());
  if (sp.pb60 || sp.pb100) L.push(`Records : 60 m ${sp.pb60 || '?'} · 100 m ${sp.pb100 || '?'}.`);
  if (c) { L.push(`Objectif : ${c.ev || '60 m'} en ${c.to ? chr(c.to) : '?'} (${c.res || 'championnats'}, ${c.date}).${(c.steps || []).length ? ` Étapes : ${c.steps.map(x => `${x.d} ${x.t}${x.done ? ' (fait)' : ''}`).join(' ; ')}.` : ''}${(c.chronos || []).length ? ` Derniers chronos : ${c.chronos.slice(-6).map(x => `${x.d || ''} ${x.ev || ''} ${x.t}`).join(' ; ')}.` : ''}`); const A = capAxes(c).filter(a => a.st !== 'done').slice(0, 6); if (A.length) L.push('Défauts à corriger, le plus important d\'abord : ' + A.map(a => `${a.n} (« ${a.id} »)`).join(' ; ') + '.'); }
  if (pr.injury || pr.notes) L.push('Profil : ' + [pr.injury, pr.notes].filter(Boolean).join(' · ').slice(0, 900));
  const mn = Object.entries(mnAll()).filter(([, x]) => x?.sc).sort((a, b) => b[0].localeCompare(a[0]))[0]; if (mn && mn[0] >= addDays(TODAY, -45).slice(0, 7)) L.push(`Bilan mental de ${mn[0]} (sur 100, 100 = tout va bien) : ${mn[1].note} · ${Object.entries(MN_TXT).map(([k, n]) => `${n.toLowerCase()} ${mn[1].sc[k]}`).join(', ')}.`);
  const nt = (S.app?.notes || []).filter(x => (x.to || x.from) >= pdFrom()).map(x => `${x.from}${x.to && x.to !== x.from ? ' au ' + x.to : ''} : ${String(x.text).replace(/\s+/g, ' ').slice(0, 300)}`); if (nt.length) L.push('Ses notes pour ses coachs : ' + nt.join(' | '));
  if (l) L.push(`Dernier point : ${l.date}. ${l.bilan || ''} ${(l.ch || []).length && !l.off ? 'Changements faits : ' + l.ch.map(x => `${x.key.slice(0, 10)} ${x.name} (${x.why || 'sans raison notée'})`).join(' ; ') + '. Dis si ça a marché.' : l.off ? 'Il a annulé ces changements.' : 'Rien n\'avait changé.'}`);
  return L.join('\n');
}
function pdVid() {
  const o = []; for (const [k, n] of [['run', 'course'], ['lift', 'musculation']]) { const v = wkSafe(() => anaPts(k)); if (!v?.n) continue; o.push(`Vidéos de ${n} (${v.n}) · points faibles : ${v.faibles.slice(0, 5).map(x => x.t).join(' ; ') || 'aucun'} · points forts : ${v.forts.slice(0, 4).map(x => x.t).join(' ; ') || 'aucun'}`); }
  const s = typeof vsText === 'function' ? vsText(pdFrom()) : ''; if (s) o.push(s);
  return o.join('\n') || 'Aucune vidéo analysée.';
}
// Une séance à venir, telle que l'appli l'affiche : note du coach courte, mot de chaque bloc, champs vides retirés.
function pdNote(it, p, k) { const o = exOf(it.ex).t === 'gym' ? wkSafe(() => cnOf(it, p, k)) : null; return o ? [o.lvl ? CN_SPD[o.lvl] + '.' : '', o.t, o.cond, o.ad].filter(Boolean).join(' ') : it.note || ''; }
const pdSlim = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v != null && v !== '' && v !== false && !(Array.isArray(v) && !v.length)));
function pdSes(k, kd, p) {
  const W = kd === 'track' ? motsOf(p) : [], it2 = (it0, i) => { const it = planFix(it0), {note, from, ...x} = it; if (kd === 'track' && x.seq) { delete x.reps; delete x.dist; } return pdSlim({...x, mot: W[i] || x.mot, note: pdNote(it0, p, k)}); };
  return JSON.stringify(pdSlim({date: k, jour: DAYS_FR[dow(k)].toLowerCase(), kind: kd, id: caleRef(p), gym: gymPlanOf(p.id), name: p.name, title: p.title, axe: p.axe, coach: /^Coach ?:/.test(p.desc || '') ? String(p.desc).slice(0, 600) : '', items: (p.items || []).map(it2)}));
}
function pdNext() {
  const J = [], F = [], C = [];
  for (let i = 0; i <= 120; i++) { const k = addDays(TODAY, i);
    for (const kd of ['gym', 'track']) { if (!i && kindDone(k, kd)) continue; const p = planForK(k, kd); if (!p?.items?.length) continue;
      if (PD.who !== 'all' && PD.who !== kd) C.push(`${pdDn(k)} · ${p.name} : ${p.items.filter(it => !it.min).map(it => `${exOf(it.ex).n} ${pdPlan(it)}`).join(', ')}`);
      else if (i <= 35) J.push(pdSes(k, kd, p)); else F.push(`${pdDn(k)} · ${kd} · ${caleRef(p)} · ${p.name} : ${p.items.map(it => `${it.ex} ${pdPlan(it)}`).join(', ')}`); } }
  return {n: J.length + F.length, txt: [J.join('\n'), F.length ? 'Plus tard, en résumé :\n' + F.join('\n') : '', C.length ? `${PD.who === 'gym' ? 'Sprint' : 'Muscu'}, pour information (ne les change pas) :\n` + C.join('\n') : ''].filter(Boolean).join('\n') || 'Aucune séance prévue.'};
}
function pdSlots() { const L = []; for (let i = 1; i <= 14; i++) { const k = addDays(TODAY, i), b = dayPlan(k).filter(x => x.c === 'muscu' || x.c === 'athle').map(x => `${x.c === 'muscu' ? 'muscu' : 'sprint'} ${x.a}-${x.b}`); if (b.length) L.push(`${pdDn(k)} ${b.join(', ')}`); } return L.join(' ; ') || 'aucun créneau noté'; }
// Les exercices qu'il connaît déjà (dans ses plans et ses séances) : identifiant et nom, de quoi remplacer sans se tromper.
function pdIds() { const s = new Set(); for (const p of myPlans()) for (const it of p.items || []) s.add(it.ex); for (const l of logs().slice(0, 60)) for (const it of l.items || []) s.add(it.ex); for (const id of S.tset?.myEx || []) s.add(id); return [...s].filter(id => EXI[id] && id !== 'warmup').sort((a, b) => (exOf(a).t > exOf(b).t ? 1 : -1) || 0).map(id => `${id} = ${exOf(id).n}`).join(' ; '); }
const PD_RULE = `CE QUE TU FAIS, DANS CET ORDRE
1. Compare le prévu et le fait : charges, répétitions en réserve (RIR), effort (RPE), chronos, séances sautées, exercices ajoutés ou pas faits.
2. Lis sa forme : récupération de la montre, ressenti, sommeil, VFC et FC au repos face à ses 4 dernières semaines, douleurs, muscles proches de leur limite.
3. Décide séance par séance : garder, monter, baisser, remplacer, déplacer.
   - S'IL N'Y A RIEN À ADAPTER, N'ADAPTE RIEN : c'est une bonne réponse. Une séance change seulement si une donnée du texte le demande, et tu cites cette donnée.
   - La semaine qui vient : regarde chaque séance en détail. Le reste du plan : seulement si quelque chose a vraiment bougé (max nettement en hausse ou en baisse, blessure, séances manquées, date de compétition). Garde la logique des blocs et l'échéance.
   - Plus fort que prévu (il lui restait plus de répétitions que prévu, deux séances de suite) : + 2,5 à 3 % d'intensité, jamais plus de + 10 % de volume.
   - Fatigué (récupération ou ressenti bas plusieurs jours, VFC sous sa normale, RPE plus haut à charge égale) : d'abord moins de volume, l'intensité reste.
   - Douleur à 3/10 ou plus, ou qui revient : retire ou remplace ce qui charge la zone. Si elle monte, réveille la nuit ou descend dans la jambe : dis-lui de voir son kiné ou son médecin.
   - Séances de sprint : si le champ "coach" existe, elles viennent de son coach de club. Ne les change que pour une douleur, une grosse fatigue ou une charge trop haute, et écris dans "why" qu'il doit prévenir son coach. Les mots des blocs, eux, peuvent changer librement.
   - Compte aussi ce qu'il fait en plus de ses séances (vélo, cours donné) : c'est de la charge.
   - Si le plan contredit une contrainte de son profil ou de ton skill, dis-le en une ligne et propose le changement.
4. Avant de répondre, fais chaque séance changée à sa place, exercice par exercice, dans la salle choisie.`;
const PD_FORM = `LA RÉPONSE
- D'abord, en français simple, sans mot anglais : ce que la semaine dit, en 3 lignes au plus. Puis un tableau court (séance, ce qui change, la donnée qui le justifie), ou « Rien à changer ».
- Ensuite, UN SEUL bloc \`\`\`json, que l'appli relit. Dedans, SEULEMENT les séances qui changent, chacune COMPLÈTE (tous ses exercices, dans l'ordre, même ceux qui ne changent pas).
- Une séance changée REMPLACE celle du même jour : garde sa "date", son "kind" et son "id". Jamais une 2e séance du même type le même jour.
- Déplacer : ajoute "to":"AAAA-MM-JJ". Enlever : "skip":true. Ajouter un jour libre : sans "id".
- "why" : la raison en une phrase courte, avec le chiffre qui la justifie (120 signes au plus).
- Champs d'un exercice de muscu : "ex", "sets", "reps", "pct" (% de son max actuel, jamais de kilos fixes), "rest" et "rests" en secondes, "tempo" [descente, bas, montée, haut], "u":"s" et "ct":"iso" pour une isométrie, "link":true pour enchaîner avec le précédent, "note". Traîneau : "reps" = mètres.
- Champs d'une course : "ex", "seq" (distances d'un bloc, en m), "blocks", "pct", "start" (blocks, stand, 3pts, fly + "run" = élan en m), "rest", "brest" en secondes, "res" + "rpct" ou "kg", "mot", "note".
- L'échauffement et les versions Allégée et Flash : si tu ne les donnes pas ("warm", "vers"), l'appli garde l'échauffement et recalcule les versions.
- Rien à changer : "sessions":[].
{"tnr":"point","date":"${'AAAA-MM-JJ'}","bilan":"une ou deux phrases courtes","sessions":[{"date":"AAAA-MM-JJ","kind":"gym","id":"…","why":"…","gym":"dmarcq","name":"…","title":"…","items":[{"ex":"hipthrust_m","sets":3,"reps":4,"pct":80,"rest":180,"tempo":[2,0,1,1],"note":"Explosif. Bassin haut, sans cambrer."}]},{"date":"AAAA-MM-JJ","kind":"track","id":"…","why":"…","items":[{"ex":"fly","seq":[30],"blocks":3,"start":"fly","run":20,"rest":360,"mot":"Frappe"}]}]}`;
function pdText() {
  if (PD.dol) return pdTextDol();
  const from = pdFrom(), s = (f, d = 'Pas de donnée.') => { try { return f() || d; } catch (e) { (window.__pdErr ||= []).push(String(e)); return d; } }, N = pdNext(), sk = PD.who === 'gym' ? 'le skill « prepa-physique »' : PD.who === 'track' ? 'le skill « coach-sprint »' : 'les skills « prepa-physique » et « coach-sprint »';
  return `Utilise ${sk} (préparateurs physiques d'Oscar, sprinteur 60 / 100 m et coach de musculation). ${DL_SK2} C'est son POINT DU DIMANCHE : lis tout ce qui s'est passé, puis réadapte la suite de son plan${PD.who === 'gym' ? ', la musculation seulement' : PD.who === 'track' ? ', le sprint seulement' : ', musculation et sprint'}. Tout est dans ce texte : pas besoin d'autre chose.
Nous sommes le ${pdDn(TODAY)}. Période relue : du ${from} au ${TODAY}.
${PD.say.trim() ? `\nCE QU'OSCAR AJOUTE\n${PD.say.trim()}\n` : ''}
${PD_RULE}

NOTES ET MOTS
${CN_RULE}
- Sprint : ${MOT_RULE}.

OÙ IL EN EST
${s(pdWho)}

JOUR PAR JOUR
(jour ; récupération % de la montre ; ressenti % du questionnaire ; forme du jour % ; VFC ms ; FC au repos ; sommeil de la nuit, h ; coucher ; effort du jour sur 21 ; matin sur 5, 5 = très bien : sommeil/fatigue/courbatures/stress/humeur/motivation ; douleurs ; en plus de ses séances ; stress du soir sur 5, 5 = très stressé ; malade ; mangé/besoin et protéines ; poids ; ses mots)
${s(() => pdDays(from))}

SÉANCES : PRÉVU ET FAIT
${s(() => pdDone(from))}

4 SEMAINES CÔTE À CÔTE
${s(pdTrend)}

MUSCLES
${s(pdMus)}

MAX ET TESTS
${s(xForCoach)}

VIDÉOS
${s(pdVid)}

SES SALLES (identifiant, matériel)
${GYMS.map(([g, n]) => `${g} = ${n} : ${GYM_EQ[g].join(', ')}`).join('\n')}
Traîneau : à Decathlon Lille seulement (dlille), et il aime en faire. Une séance se fait dans une seule salle.
${s(perRule)}
Tu ne changes donc jamais la salle d'une séance au milieu d'un bloc. Si une autre salle irait mieux pour un bloc à venir, dis-le dans ton bilan avec la raison : c'est lui qui la change, d'un geste, dans « Ma saison ».

SES CRÉNEAUX DES 14 PROCHAINS JOURS
${s(pdSlots)}

EXERCICES QU'IL CONNAÎT (identifiant = nom) : prends d'abord ceux-là
${s(pdIds)}

SES SÉANCES À VENIR (${N.n}), telles qu'elles sont dans l'appli
${N.txt}
${s(() => PD.who === 'gym' ? sp4Gym() : `${sp4Coach()} ${sp4Gym()} Règle : ${sp4Rule()}.`, '')}

${PD_FORM.replace('"date":"AAAA-MM-JJ","bilan"', `"date":"${TODAY}","bilan"`)}`;
}

/* ---------- ce qui revient : la réponse de Claude ---------- */
const pdNorm = t => String(t || '').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, ' ').trim();
let PD_NAMES = null;
// L'identifiant d'un exercice ; s'il a écrit le nom à la place, on le retrouve.
function pdEx(x) { x = String(x || '').trim(); if (EXI[x]) return x; PD_NAMES ||= new Map(EX.filter(e => !e.hide).map(e => [pdNorm(e.n), e.id])); return PD_NAMES.get(pdNorm(x)) || null; }
const pdNum = (v, lo, hi) => { const x = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(x) && x >= lo && x <= hi ? x : undefined; };
// Le dernier bloc json de la réponse ; null : il n'y en a pas, undefined : abîmé ou coupé.
function pdJson(t) {
  const c = [...t.matchAll(/```(?:json)?\s*([\s\S]*?)```/g)].map(m => m[1]).filter(x => /"sessions"/.test(x)), i = t.indexOf('{'), m = c.at(-1) || (/"sessions"/.test(t) && i >= 0 ? t.slice(t.lastIndexOf('{', t.indexOf('"sessions"')), t.lastIndexOf('}') + 1) : null);
  if (!m) return /"sessions"\s*:/.test(t) ? undefined : null;
  for (const f of [x => x, x => x.replace(/,\s*([}\]])/g, '$1'), x => x.replace(/[“”]/g, '"').replace(/,\s*([}\]])/g, '$1')]) try { const j = JSON.parse(f(m.trim())); if (j && typeof j === 'object') return Array.isArray(j) ? {sessions: j} : j; } catch (e) {}
  return undefined;
}
// Un exercice de la réponse, remis au propre. Ce qu'il n'a pas répété (unité, tempo, récup…) vient de la séance d'avant.
const PD_GYM = [['sets', 1, 20], ['reps', 1, 400], ['pct', 10, 130], ['kg', .5, 400], ['rest', 0, 1200], ['dist', 1, 400], ['rpe', 1, 10], ['rir', 0, 9], ['min', 1, 90]];
const PD_TRK = [['blocks', 1, 30], ['reps', 1, 40], ['dist', 5, 1000], ['pct', 30, 110], ['kg', .5, 200], ['run', 1, 60], ['rest', 0, 2400], ['brest', 0, 2400], ['rpct', 1, 100], ['rpe', 1, 10], ['min', 1, 90]];
function pdItem(r, kd, o, near, unk) {
  const ex = pdEx(r?.ex), trk = kd === 'track'; if (ex && exOf(ex).t === 'test') return {ex, reps: pdNum(r.reps, 1, 5) ?? 3, ...(pdEx(r.on) ? {on: pdEx(r.on)} : {}), ...(r.mode === 'max' ? {mode: 'max'} : {})};
  if (!ex || (trk && exOf(ex).t !== 'track')) { unk.add(String(r?.ex || '?')); return null; }
  const it = {ex}, has = k => r[k] != null && r[k] !== '';
  for (const [k, lo, hi] of trk ? PD_TRK : PD_GYM) { const v = has(k) ? pdNum(r[k], lo, hi) : undefined; if (v != null) it[k] = v; }
  for (const k of trk ? ['start', 'res', 'tw', 'im', 'shoe'] : ['u', 'ct']) if (has(k)) it[k] = String(r[k]).slice(0, 12);
  if (it.u === 'reps') delete it.u;
  if (!trk) { if (Array.isArray(r.tempo) && r.tempo.length === 4 && r.tempo.every(x => Number.isFinite(+x))) it.tempo = r.tempo.map(Number); if (Array.isArray(r.rests) && r.rests.length && r.rests.every(x => +x >= 0)) it.rests = r.rests.map(Number); if (r.link === true) it.link = true; }
  if (trk && has('seq')) { let q = (Array.isArray(r.seq) ? r.seq : [r.seq]).map(Number).filter(x => x > 0); if (q.length) { let b = +it.blocks || 1; if (q.length > 1 && b === 1 && q.every(x => x === q[0])) { b = q.length; q = [q[0]]; } it.seq = q; it.blocks = b; it.reps = q.length * b; it.dist = Math.round(q.reduce((a, x) => a + x, 0) / q.length); } }
  if (o) {
    for (const k of trk ? ['rest', 'brest', 'start', 'run', 'res', 'rpct', 'tw', 'im', 'shoe', 'min'] : ['u', 'ct', 'tempo', 'rest', 'min']) if (!has(k) && it[k] == null && o[k] != null) it[k] = o[k];
    if (!trk && !has('rest') && !it.rests && o.rests && o.sets === it.sets) it.rests = o.rests;
    if (it.pct == null && it.kg == null && it.rpe == null && it.rir == null) for (const k of ['pct', 'kg']) if (o[k] != null) it[k] = o[k];
    if (!trk && !('link' in r) && o.link && near) it.link = true;
    if (trk && !it.seq && !it.reps) for (const k of ['seq', 'blocks', 'reps', 'dist']) if (o[k] != null) it[k] = o[k];
  }
  if (!trk) { if (it.sets == null && !it.min) it.sets = o?.sets || 3; if (it.reps == null && !it.min) it.reps = o?.reps || 8; }
  else { if (!it.min && !it.seq && !(it.reps && it.dist)) { unk.add(exOf(ex).n + ' sans distance'); return null; } if (motMain(it)) { const w = motClean(has('mot') ? r.mot : o?.mot); if (w) it.mot = w; } }
  if (has('note')) it.note = String(r.note).replace(/\s+/g, ' ').trim().slice(0, 500); else if (o?.note) it.note = o.note;
  return it;
}
const pdDose = (a, b) => ['sets', 'reps', 'pct', 'kg', 'dist', 'min', 'blocks'].some(k => (a[k] ?? null) !== (b[k] ?? null)) || String(a.seq || '') !== String(b.seq || '');
function pdItems(R, kd, old, unk, k) {
  const left = old.map((it, i) => ({it, i})), out = []; let last = null;
  for (const r of R) {
    const id = pdEx(r?.ex), j = left.findIndex(x => x.it.ex === id), o = j < 0 ? null : left.splice(j, 1)[0], it = pdItem(r, kd, o?.it, o && o.i > 0 && old[o.i - 1].ex === last, unk); if (!it) continue;
    // La dose change mais la vieille note parle encore de l'ancienne (« puis 3 × 2 à 89 % ») : on garde la consigne, sans les chiffres.
    if (kd === 'gym' && o?.it.note) { const n = pdNote(o.it, {items: old, kind: kd}, k), eq = !it.note || pdNorm(it.note) === pdNorm(n) || pdNorm(it.note) === pdNorm(o.it.note); if (eq) it.note = pdDose(planFix(o.it), planFix(it)) ? n : o.it.note; }
    out.push(it); last = id;
  }
  if (out[0]?.link) delete out[0].link;
  return out;
}
// Allégée et Flash écrites à la main : elles suivent si les exercices n'ont pas changé, sinon l'appli les recalcule.
function pdVers(s, p, items, unk, k) {
  const g = v => Array.isArray(s.vers?.[v]?.items) ? {items: pdItems(s.vers[v].items, p?.kind || s.kind, [], unk, k), ...(s.vers[v].warm?.sel?.length ? {warm: s.vers[v].warm} : {})} : null, L = g('light'), F = g('flash'), X = g('flashx');
  if (L || F || X) return {...(L ? {light: L} : {}), ...(F ? {flash: F} : {}), ...(X ? {flashx: X} : {})};
  if (!p?.vers || p.items.map(x => x.ex).join() !== items.map(x => x.ex).join()) return null;
  const P0 = Object.fromEntries(p.items.map(x => [x.ex, x])), P1 = Object.fromEntries(items.map(x => [x.ex, x]));
  return Object.fromEntries(Object.entries(p.vers).map(([v, x]) => [v, Array.isArray(x?.items) ? {...x, items: x.items.map(it => { const a = P0[it.ex], b = P1[it.ex]; return a && b && it.pct && a.pct && b.pct ? {...it, pct: Math.max(10, Math.round(it.pct + b.pct - a.pct))} : it; })} : x]));
}

/* ---------- l'avant et l'après, exercice par exercice ---------- */
const pdMain = (it, kd) => (it = planFix(it), kd === 'track' && it.seq ? partTxt({...it, rest: 0, brest: 0}) : itemText({...it, note: ''}));
const PD_ST = {blocks: 'départ blocs', stand: 'départ debout', fly: 'lancé', '3pts': 'départ 3 appuis'};
const pdBits = (it, kd) => [['', pdMain(it, kd)], ['récup ', it.rests?.length ? it.rests.map(fmtRest).join(', ') : it.rest ? fmtRest(it.rest) : ''], ['entre blocs ', it.seq?.length > 1 && it.brest ? fmtRest(it.brest) : ''], ['tempo ', (it.tempo || []).join('-')], ['', it.link ? 'enchaîné' : ''], ['', kd === 'track' && it.start !== 'fly' ? PD_ST[it.start] || '' : ''], ['', it.rpct ? `résistance ${it.rpct} %` : ''], ['mot ', it.mot ? `« ${it.mot} »` : '']];
function pdDiff(A, B, kd) {
  const left = A.map((it, i) => ({it, i})), P2 = B.map((b, j) => { const L = left.filter(x => x.it.ex === b.ex).sort((x, y) => Math.abs(x.i - j) - Math.abs(y.i - j))[0]; if (L) left.splice(left.indexOf(L), 1); return {b, j, a: L || null}; }), out = []; let same = 0;
  for (const r of P2) if (!r.a) { const n = left.filter(x => Math.abs(x.i - r.j) <= 1).sort((x, y) => Math.abs(x.i - r.j) - Math.abs(y.i - r.j))[0]; if (n) { left.splice(left.indexOf(n), 1); r.rep = n.it; } }
  for (const {b, a, rep} of P2) {
    const n = exOf(b.ex).n;
    if (rep) { out.push({t: 'rep', n: exOf(rep.ex).n, to: n, b: pdMain(b, kd)}); continue; }
    if (!a) { out.push({t: 'add', n, b: pdMain(b, kd)}); continue; }
    const x = pdBits(a.it, kd), y = pdBits(b, kd), D = y.map(([l, v], i) => v === x[i][1] ? null : [l, x[i][1], v]).filter(Boolean);
    if (D.length) out.push({t: 'chg', n, D}); else if ((a.it.note || '') !== (b.note || '') && b.note) out.push({t: 'note', n, b: b.note}); else same++;
  }
  for (const x of left) out.push({t: 'del', n: exOf(x.it.ex).n, b: pdMain(x.it, kd)});
  const O = P2.filter(r => r.a).map(r => r.a.i), moved = O.some((x, i) => i && x < O[i - 1]);
  return {out, same, moved};
}
function pdLine(l) {
  const ar = '<i aria-label="devient">→</i>', v = x => `<b>${esc(x)}</b>`;
  if (l.t === 'chg') return `<div class="pdl"><span>${esc(l.n)}</span>${l.D.map(([a, x, y]) => `<p>${x ? `${esc(a)}${esc(x)} ${ar} ` : ''}${y ? v((x ? '' : a) + y) : v('retiré')}</p>`).join('')}</div>`;
  if (l.t === 'rep') return `<div class="pdl"><span>${esc(l.n)} ${ar} ${v(l.to)}</span><p>${v(l.b)}</p></div>`;
  if (l.t === 'note') return `<div class="pdl"><span>${esc(l.n)}</span><p>${v(l.b)}</p></div>`;
  return `<div class="pdl"><span>${esc(l.n)}</span><p>${esc(l.b)} · ${v(l.t === 'add' ? 'ajouté' : 'retiré')}</p></div>`;
}

/* ---------- une séance de la réponse, face à celle du planning ---------- */
const pdDay = k => cap(fmtDay(k));
function pdOne(s) {
  const okD = d => /^\d{4}-\d\d-\d\d$/.test(d || ''), I = Array.isArray(s?.items) ? s.items : [], byId = s?.id ? planOf(s.id) : null, on = s?.id ? caledOn(s.id) : [];
  const kd = s.kind === 'track' || s.kind === 'gym' ? s.kind : byId?.kind || (I.some(r => exOf(pdEx(r?.ex) || '').t === 'track') ? 'track' : 'gym');
  let k = okD(s.date) ? s.date : null; if (on.length && !on.includes(k)) k = on[0]; // déplacée depuis la copie, ou date mal recopiée
  if (!k) return {no: `${s.name || 'Une séance'} : sans date, laissée de côté.`};
  const lb = `${pdDay(k)}, ${PD_W[kd].toLowerCase()}`; if (k < TODAY || kindDone(k, kd)) return {no: `${lb} : déjà passée, pas touchée.`};
  const p = planForK(k, kd); if (!p && s.id && !s.to && byId) return {no: `${lb} : tu l'as retirée du planning, pas remise.`};
  const x = {k, kd, p, why: String(s.why || '').replace(/\s+/g, ' ').trim().slice(0, 220), warn: [], out: [], same: 0}, unk = new Set();
  if (s.skip === true) return p ? {...x, skip: true, name: p.name} : {no: `${lb} : aucune séance à enlever.`};
  const items = pdItems(I, kd, p?.items || [], unk, k); if (unk.size) x.warn.push(`Inconnu de l'appli, retiré : ${[...unk].join(', ')}`);
  if (!items.length && (I.length || !p)) return {no: `${lb} : aucun exercice lisible, pas touchée.`};
  const it = items.length ? items : p.items, name = String(s.name || p?.name || (kd === 'gym' ? 'Séance' : 'Piste')).slice(0, 60), warm = s.warm?.sel?.length ? s.warm : p?.warm || (kd === 'track' ? TRACK_WARM : kd === 'gym' ? {sel: warmDefault({kind: 'gym', gym: s.gym, items: it}), preset: 'auto'} : null), vers = pdVers(s, p, it, unk, k), cue = kd === 'track' ? it.find(z => z.mot)?.mot || p?.cue || '' : p?.cue;
  const set = {name, title: String(s.title || p?.title || '').slice(0, 90), desc: String(s.desc || p?.desc || '').slice(0, 600), items: it, warm, cool: s.cool || p?.cool, vers, ...(kd === 'track' ? {cue: String(cue).slice(0, 60), axe: s.axe || p?.axe, seqAuto: true} : {})};
  x.q = {...(p || {coach: true}), kind: kd}; for (const f of ['vers', 'ver', 'ban']) delete x.q[f];
  for (const [f, v] of Object.entries(set)) if (v != null && (v !== '' || p?.[f] != null)) x.q[f] = v;
  x.name = name; x.isNew = !p;
  const wd = q => { const W = motsOf(q); return q.items.map((z, i) => W[i] ? {...z, mot: W[i]} : z); };
  if (p) Object.assign(x, kd === 'track' ? pdDiff(wd(p), wd(x.q), kd) : pdDiff(p.items, it, kd));
  else x.out = it.map(z => ({t: 'add', n: exOf(z.ex).n, b: pdMain(z, kd)}));
  if (kd === 'gym') {
    // Une salle par période : une séance garde la sienne ; déplacée dans une autre période, elle prend la salle de celle-ci.
    const kk = okD(s.to) && s.to >= TODAY ? s.to : k, g0 = p ? gymPlanOf(p.id) : null, g1 = s.gym === 'maison' || g0 === 'maison' ? 'maison' : g0 && perIdx(kk) === perIdx(k) ? g0 : perGym(kk);
    x.gym = g1; if (p && g1 !== g0) x.gymTo = [g0 ? gymName(g0) : '', gymName(g1)];
    const D = gymDiff(x.q, 'full', g1); if (D.length) x.warn.push(`${gymName(g1)} : ${diffTxt(D)}`); if (GYMS.some(z => z[0] === s.gym) && s.gym !== g1) x.warn.push(`Claude proposait ${gymName(s.gym)} : ${g1 === 'maison' ? 'gardée à la maison.' : `gardée à ${gymName(g1)}, une salle par période.`}`);
    const w0 = p ? planCheck(p.items).warn.map(z => z.replace(/\d+/g, '')) : [], w1 = planCheck(it).warn.filter(z => !w0.includes(z.replace(/\d+/g, ''))); if (w1.length) x.warn.push(cap(w1.join(' · ')));
  } else if (p && /^Coach ?:/.test(p.desc || '') && x.out.some(l => l.t !== 'note' && !(l.t === 'chg' && l.D.every(d => d[0] === 'mot ')))) x.warn.push('Séance de ton coach de club : préviens-le.');
  if (okD(s.to) && s.to !== k) { if (s.to < TODAY) x.warn.push('Déplacement dans le passé : elle reste à sa date.'); else x.to = s.to; }
  if (p && p.name !== name && !x.out.length) x.ren = true;
  return p && !x.out.length && !x.moved && !x.gymTo && !x.to && !x.ren ? {eq: true} : x;
}
// Les jours, une fois les choix faits : d'abord ce qui part, puis ce qui arrive. Un jour déjà pris : la séance reste où elle était.
function pdPlace(L) {
  const dated = {...(S.tset?.dated || {})}, bad = new Set(), ref = x => { const a = dKey(x.k, x.kd); return dated[a] ? a : x.kd === 'track' && planOf(dated[x.k])?.kind === 'track' ? x.k : a; }, R = L.map(x => ({x, key: ref(x)}));
  const taken = k => k in dated && !!planOf(dated[k]), free = (k, kd) => !taken(dKey(k, kd)) && !(kd === 'track' && planOf(dated[k])?.kind === 'track');
  for (const r of R) { r.ref = dated[r.key]; if (r.x.skip || r.x.to) delete dated[r.key]; }
  let again = true; while (again) { again = false; const cur = {...dated}; for (const r of R) if (r.x.to && !bad.has(r.x)) { const k = dKey(r.x.to, r.x.kd); if ((k in cur && planOf(cur[k])) || (r.x.kd === 'track' && planOf(cur[r.x.to])?.kind === 'track')) { bad.add(r.x); dated[r.key] = r.ref; again = true; break; } cur[k] = r.ref || '?'; } }
  for (const r of R) { if (r.x.skip) continue; r.to = r.x.to && !bad.has(r.x) ? dKey(r.x.to, r.x.kd) : r.key; }
  return {dated, R, bad, free};
}
function pdParse(t) {
  PD.err = ''; PD.res = null; PD.no = new Set(); PD.undo = false; t = String(t || '').trim(); if (!t) return;
  if (/^Utilise le/.test(t) && /POINT DU DIMANCHE|POINT POUR UNE DOULEUR/.test(t.slice(0, 500))) { PD.err = 'Ça, c\'est ta semaine, pas sa réponse. Copie la réponse de Claude, puis recolle ici.'; return; }
  const j = pdJson(t);
  if (!j) {
    if (j === null && /rien (?:à|a) (?:changer|adapter|modifier)/i.test(t)) { PD.res = {bilan: '', L: [], out: [], eq: 0}; return; }
    PD.err = j === null ? 'Il manque le bloc « json » de la fin. Recopie toute la réponse de Claude.' : 'La réponse est coupée ou abîmée. Recopie-la en entier.'; return;
  }
  const M2 = new Map(), out = []; let eq = 0;
  for (const s of Array.isArray(j.sessions) ? j.sessions : []) { let x; try { x = pdOne(s); } catch (e) { console.error(e); x = {no: `${s?.name || s?.date || 'Une séance'} : illisible, laissée de côté.`}; } if (x.no) out.push(x.no); else if (x.eq) eq++; else M2.set(x.k + '|' + x.kd, x); }
  PD.res = {bilan: String(j.bilan || '').replace(/\s+/g, ' ').trim().slice(0, 400), L: [...M2.values()].sort((a, b) => (a.k + a.kd).localeCompare(b.k + b.kd)), out, eq};
}

/* ---------- appliquer, annuler ---------- */
const PD_F = ['name', 'title', 'desc', 'items', 'warm', 'cool', 'vers', 'cue', 'axe', 'seqAuto']; // ce qu'un point peut changer, et ce qu'« Annuler » remet
const pdId = (k, kd) => `${kd === 'gym' ? 'coach' : 'csp'}-${k}-${Math.random().toString(36).slice(2, 6)}`;
async function pdApply() {
  const R = PD.res; if (!R) return; if (!S.tsetReady) { toast('Tes données ne sont pas encore chargées : réessaie'); return; }
  const L = R.L.filter(x => !PD.no.has(x.k + '|' + x.kd)), now = new Date().toISOString(), Z = pdPlace(L), dated = Z.dated, gp = {...(S.tset.gymPlan || {})}, docs = {}, ch = [], trash = [];
  for (const r of Z.R) {
    const x = r.x, n0 = x.p?.name || x.name, c = {key: r.key, name: x.name || n0, why: x.why, kd: x.kd};
    if (x.skip) { ch.push({...c, id: r.ref, skip: true}); continue; }
    if (x.isNew) { const id = pdId(x.k, x.kd); docs[id] = {...x.q, id, updatedAt: now}; if (x.gym) gp[id] = x.gym; dated[r.to] = id; ch.push({...c, key: r.to, id, add: true}); continue; }
    const ref = caleRef(x.p), used = Object.values(S.tset.dated || {}).filter(v => v === ref).length, own = !!S.plans[x.p.id] && !x.p.n && used <= 1, id = own ? x.p.id : pdId(x.k, x.kd), g0 = gp[x.p.id] || null;
    if (x.out.length || x.moved || x.ren || !own) { docs[id] = {...x.q, id, updatedAt: now, was: Object.fromEntries(PD_F.filter(f => f in x.p).map(f => [f, x.p[f]]))}; if (!own) for (const f of ['was', 'n', 'deleted']) delete docs[id][f]; }
    if (x.gym) gp[id] = x.gym; dated[r.to] = id;
    ch.push({...c, id, ...(own ? {} : {old: ref}), ...(r.to !== r.key ? {to: r.to} : {}), ...(x.gymTo ? {g0} : {}), ...(docs[id]?.was ? {ed: true} : {})});
  }
  S.plans = {...(S.plans || {}), ...docs}; for (const [id, d] of Object.entries(docs)) await dbSet('plans/' + id, d);
  const e = {at: now, date: TODAY, who: PD.who, bilan: R.bilan, ch, pains: dolNow(), ...(PD.dol ? {dol: PD.dol.map(x => [x.z, x.v])} : {})};
  PD.res = null; PD.dol = null; PD.paste = ''; PD.say = ''; PD.no = new Set(); PD.sent = false;
  await saveTset({dated, gymPlan: gp, point: [e, ...pdList()].slice(0, 12)});
  toast(ch.length ? `${ch.length} séance${ch.length > 1 ? 's' : ''} adaptée${ch.length > 1 ? 's' : ''}` : 'Point enregistré : rien ne bouge'); try { renderMod(true); } catch (er) {}
}
// Annuler le dernier point : chaque séance pas encore faite redevient ce qu'elle était.
async function pdUndo() {
  const l = pdLast(); if (!l || l.off || !l.ch?.length || !S.tsetReady) return;
  const dated = {...(S.tset.dated || {})}, gp = {...(S.tset.gymPlan || {})}, docs = {}, now = new Date().toISOString(); let kept = 0;
  const done = c => kindDone((c.to || c.key).slice(0, 10), c.kd), C = l.ch.filter(c => { if (done(c)) { kept++; return false; } return true; });
  for (const c of C) if (c.to && dated[c.to] === c.id) delete dated[c.to];
  for (const c of C) {
    if (c.add) { if (dated[c.key] === c.id) delete dated[c.key]; if (S.plans[c.id]) docs[c.id] = {...S.plans[c.id], deleted: true, updatedAt: now}; continue; }
    if (c.skip) { if (!dated[c.key] && planOf(c.id)) dated[c.key] = c.id; continue; }
    if (c.ed && S.plans[c.id]?.was) { const {was, ...q} = S.plans[c.id]; for (const f of PD_F) delete q[f]; docs[c.id] = {...q, ...was, updatedAt: now}; }
    if ('g0' in c) { if (c.g0) gp[c.id] = c.g0; else delete gp[c.id]; }
    if (c.old) { if (dated[c.key] === c.id || c.to) dated[c.key] = c.old; if (S.plans[c.id]) docs[c.id] = {...S.plans[c.id], deleted: true, updatedAt: now}; } else if (c.to && !dated[c.key]) dated[c.key] = c.id;
  }
  S.plans = {...S.plans, ...docs}; for (const [id, d] of Object.entries(docs)) await dbSet('plans/' + id, d);
  await saveTset({dated, gymPlan: gp, point: [{...l, off: true}, ...pdList().slice(1)]});
  toast(kept ? `Annulé, sauf ${kept} séance${kept > 1 ? 's' : ''} déjà faite${kept > 1 ? 's' : ''}` : 'Annulé : tes séances d\'avant sont revenues'); try { renderMod(true); } catch (e) {}
}

/* ---------- la page ---------- */
function pdCardOf(x, Z) {
  const id = x.k + '|' + x.kd, off = PD.no.has(id), r = Z.R.find(y => y.x === x), clash = Z.bad.has(x);
  const hd = `<label class="pdh"><span><b>${esc(pdDay(x.k))}</b><small>${esc(PD_W[x.kd])} · ${esc(x.name)}</small></span><span class="switch"><input type="checkbox" data-pdkeep="${id}"${off ? '' : ' checked'} aria-label="Garder ce changement"><span></span></span></label>`;
  const L = []; if (x.skip) L.push('<div class="pdl"><p><b>Séance enlevée</b></p></div>'); if (x.isNew) L.push('<div class="pdl"><p><b>Nouvelle séance</b></p></div>');
  if (x.to && !clash) L.push(`<div class="pdl"><span>Jour</span><p>${esc(fmtDay(x.k))} <i>→</i> <b>${esc(fmtDay(x.to))}</b></p></div>`);
  if (x.gymTo) L.push(`<div class="pdl"><span>Salle</span><p>${x.gymTo[0] ? esc(x.gymTo[0]) + ' <i>→</i> ' : ''}<b>${esc(x.gymTo[1])}</b></p></div>`);
  L.push(...x.out.map(pdLine)); if (x.moved) L.push('<div class="pdl"><p><b>L\'ordre des exercices change</b></p></div>');
  const w = [...x.warn, ...(clash ? [`Le ${fmtDay(x.to)} est déjà pris : elle reste le ${fmtDay(x.k)}.`] : [])];
  return `<section class="card pdc${off ? ' off' : ''}">${hd}${x.why ? `<p class="pdw">${esc(x.why)}</p>` : ''}<div class="pdls">${L.join('')}</div>${x.same ? `<p class="pds">${x.same} exercice${x.same > 1 ? 's ne bougent' : ' ne bouge'} pas</p>` : ''}${w.map(t => `<p class="pdz">${esc(t)}</p>`).join('')}</section>`;
}
function pdResHtml() {
  const R = PD.res, keep = R.L.filter(x => !PD.no.has(x.k + '|' + x.kd)), Z = pdPlace(keep), Z0 = keep.length === R.L.length ? Z : pdPlace(R.L);
  return `${R.bilan ? `<p class="pdb">${esc(R.bilan)}</p>` : ''}
    ${R.L.length ? R.L.map(x => pdCardOf(x, keep.includes(x) ? Z : Z0)).join('') : `<div class="card pdnone"><b>Rien à changer</b><p>${R.eq ? 'Les séances de sa réponse sont déjà les tiennes.' : 'Ton plan reste comme il est.'}</p></div>`}
    ${R.out.map(t => `<p class="pdz">${esc(t)}</p>`).join('')}
    <button type="button" class="btn" style="width:100%;margin-top:12px" data-pdok>${R.L.length ? keep.length ? `Appliquer ${keep.length} changement${keep.length > 1 ? 's' : ''}` : 'Garder mon plan comme il est' : 'C\'est noté'}</button>
    <button type="button" class="btn ghost" style="width:100%;margin-top:8px" data-pdre>Recoller une autre réponse</button>`;
}
const pdWhen = d => d === TODAY ? 'aujourd\'hui' : fmtDay(d);
const pdSum = l => l.off ? 'annulé' : l.ch?.length ? `${l.ch.length} séance${l.ch.length > 1 ? 's' : ''} adaptée${l.ch.length > 1 ? 's' : ''}` : 'rien à changer';
function pdHist() {
  const H = pdList(); if (!H.length) return ''; const l = H[0], can = !l.off && l.ch?.length && l.ch.some(c => !kindDone((c.to || c.key).slice(0, 10), c.kd));
  return `<div class="sec-label">Dernier point</div>
    <div class="card pdhis"><b class="pdhd">${esc(cap(pdWhen(l.date)))} · ${pdSum(l)}</b>${l.dol ? `<p>${esc(l.dol.map(([z, v]) => `${cap(painTxt(z))} ${v}/10`).join(', '))}</p>` : ''}${l.bilan ? `<p>${esc(l.bilan)}</p>` : ''}${(l.ch || []).map(c => `<div class="pdl"><span>${esc(pdDay((c.to || c.key).slice(0, 10)))} · ${esc(c.name)}</span><p>${esc(c.why || (c.skip ? 'enlevée' : c.add ? 'ajoutée' : 'adaptée'))}</p></div>`).join('') || (l.bilan ? '' : '<p>Rien n\'a bougé.</p>')}
    ${can ? `<button type="button" class="btn ghost" style="width:100%;margin-top:10px" data-pdundo>${PD.undo ? 'Toucher encore pour annuler' : 'Annuler ces changements'}</button>` : ''}</div>
    ${H.length > 1 ? `<div class="list pdold">${H.slice(1).map(x => `<div class="row"><span class="l">${esc(cap(pdWhen(x.date)))}</span><span class="kc">${pdSum(x)}</span></div>`).join('')}</div>` : ''}`;
}
function pdHtml() {
  if (PD.res) return `<div class="pd">${pdResHtml()}</div>`;
  const seg = `<div class="seg" role="group" aria-label="Ce qu'il réadapte">${[['gym', 'Muscu'], ['track', 'Sprint'], ['all', 'Les deux']].map(([v, l]) => `<button type="button" data-pdwho="${v}" aria-pressed="${PD.who === v}">${l}</button>`).join('')}</div>`;
  if (PD.dol) return pdDolHtml();
  return `<div class="pd"><div class="card"><span class="eyebrow">1 · Ma semaine</span>${seg}
      <label class="ctf"><span>Quelque chose à lui dire ?</span><textarea data-pdk="say" rows="2" placeholder="ex. mollet dur jeudi, examens la semaine prochaine">${esc(PD.say)}</textarea></label>
      <button type="button" class="btn" style="width:100%;margin-top:12px" data-pdcopy>${PD.sent ? 'Copiée · copier encore' : 'Copier ma semaine'}</button>
      ${PD.sent ? '<button type="button" class="btn ghost" style="width:100%;margin-top:8px" data-pdgo>Ouvrir Claude</button>' : ''}
      <button type="button" class="linkbtn pdsee" data-pdsee aria-expanded="${!!PD.txt}">${PD.txt ? 'Cacher' : 'Voir ce qui part'}</button>${PD.txt ? `<pre class="ctctx pdtxt">${esc(PD.txt)}</pre>` : ''}</div>
    <div class="card" style="margin-top:12px"><span class="eyebrow">2 · La réponse de Claude</span>
      <button type="button" class="btn${PD.sent ? '' : ' ghost'}" style="width:100%;margin-top:10px" data-pdpaste>Coller sa réponse</button>
      <textarea class="pdin" data-pdk="paste" rows="3" aria-label="La réponse de Claude" placeholder="ou colle-la ici">${esc(PD.paste)}</textarea>
      ${PD.err ? `<p class="pdz" role="alert">${esc(PD.err)}</p>` : ''}</div>
    ${pdHist()}</div>`;
}
function pointOpen(txt, who) { if (PD.dol && !txt) { PD.dol = null; PD.sent = false; PD.res = null; PD.err = PD.paste = PD.say = ''; } if (!PD.sent && !PD.res) PD.who = who || (txt ? 'all' : 'gym'); PD.txt = ''; PD.undo = false; if (txt) { PD.paste = txt; pdParse(txt); } openPane({title: PD.dol ? 'Adapter à ma douleur' : 'Point du dimanche', side: true, render: pdHtml}); }
/* ---------- le même point, pour une douleur au-dessus de 3/10 ----------
   Z = [{z zone, v note, c {v, d} : la dernière adaptation}]. Muscu et sprint ensemble : une douleur ne choisit pas. */
function pointPain(Z, onClose) { if (JSON.stringify((PD.dol || []).map(x => [x.z, x.v])) !== JSON.stringify(Z.map(x => [x.z, x.v]))) Object.assign(PD, {sent: false, res: null, err: '', paste: '', say: ''}); PD.dol = Z; PD.who = 'all'; PD.txt = ''; PD.undo = false; openPane({title: 'Adapter à ma douleur', side: true, render: pdHtml, ...(onClose ? {onClose} : {})}); }
function pdDolHtml() {
  const Z = PD.dol, x = Z[0], up = x.c;
  return `<div class="pd"><div class="card pddol">${Z.map(y => `<div class="pdz1"><b>${esc(cap(painTxt(y.z)))}</b><strong class="num">${y.c ? `<s>${y.c.v}</s> ` : ''}${y.v}<small>/10</small></strong></div>`).join('')}
      <p>${up ? 'Elle a monté depuis la dernière adaptation. Tes préparateurs et ton kiné revoient toutes tes séances à venir.' : 'Elle est un peu haute : tes prochaines séances peuvent être compliquées. Tes préparateurs et ton kiné les revoient une par une.'}</p></div>
    <div class="card" style="margin-top:12px"><span class="eyebrow">1 · Ma douleur et mes séances</span>
      <button type="button" class="btn ghost" style="width:100%;margin-top:10px" data-dlz="${esc(x.z)}">${dlX(x.z)?.n ? 'Mon explication' : 'Expliquer ma douleur'}</button>
      <label class="ctf"><span>Autre chose à lui dire ?</span><textarea data-pdk="say" rows="2" placeholder="ex. course samedi, je veux garder les départs">${esc(PD.say)}</textarea></label>
      <button type="button" class="btn" style="width:100%;margin-top:12px" data-pdcopy>${PD.sent ? 'Copié · copier encore' : 'Copier pour Claude'}</button>
      ${PD.sent ? '<button type="button" class="btn ghost" style="width:100%;margin-top:8px" data-pdgo>Ouvrir Claude</button>' : ''}
      <button type="button" class="linkbtn pdsee" data-pdsee aria-expanded="${!!PD.txt}">${PD.txt ? 'Cacher' : 'Voir ce qui part'}</button>${PD.txt ? `<pre class="ctctx pdtxt">${esc(PD.txt)}</pre>` : ''}</div>
    <div class="card" style="margin-top:12px"><span class="eyebrow">2 · La réponse de Claude</span>
      <button type="button" class="btn${PD.sent ? '' : ' ghost'}" style="width:100%;margin-top:10px" data-pdpaste>Coller sa réponse</button>
      <textarea class="pdin" data-pdk="paste" rows="3" aria-label="La réponse de Claude" placeholder="ou colle-la ici">${esc(PD.paste)}</textarea>
      ${PD.err ? `<p class="pdz" role="alert">${esc(PD.err)}</p>` : ''}</div></div>`;
}
const PD_RULE_DOL = `CE QUE TU FAIS, DANS CET ORDRE
1. En kiné et médecin du sport : d'après la zone, l'heure, son mot et l'évolution, dis ce que ça peut être (jamais un diagnostic) et cherche les signes d'alerte. S'il y en a un, dis-le en premier : qui voir, et quand. Au-dessus de 5/10, ou si elle monte de jour en jour : kiné ou médecin, même si les séances sont adaptées.
2. En préparateurs physiques : passe TOUTES les séances à venir au crible, muscu et sprint, exercice par exercice, et CIBLE.
   - S'il a expliqué sa douleur (« Fait mal », « Ne fait rien », « Fait du bien ») ou s'il y a un bilan : juge chaque exercice sur son MOUVEMENT, son angle et sa vitesse, pas sur la zone. Tu changes seulement ce qui demande un mouvement noté « mal ». Ce qui ne fait rien ou fait du bien reste, même sur la même jambe et le même muscle.
   - Change le moins possible, dans cet ordre : l'amplitude ou l'angle, puis la charge ou la vitesse, puis l'exercice (même muscle, même but, sans le mouvement qui fait mal), et le retirer en dernier.
   - Écris dans "why" le mouvement précis qui a décidé (ex. « fentes : même flexion profonde que le squat qui fait mal »). Jamais « mal au genou, donc pas de jambes ».
   - Pas d'explication : pose d'abord 3 questions courtes (quel mouvement, quel moment, ce qui fait du bien), ou écris ton hypothèse. Ce qui charge la zone est alors allégé avec prudence.
   - Remplace par un exercice qu'il connaît, du même but, sans douleur (3/10 au plus pendant l'effort, et revenu à la normale le lendemain matin).
   - Les premiers jours : le plus prudent. Ensuite, remonte par étapes jusqu'aux séances prévues, et écris dans "why" le signe qui permet de passer à l'étape d'après.
   - Pointes, sauts, départs, côtes, vitesse maximale : seulement si la zone le permet.
   - Garde l'échéance de la saison en tête, mais une séance perdue coûte moins qu'une blessure.
   - Séances de sprint : si le champ "coach" existe, elles viennent de son coach de club. Tu peux les changer pour cette douleur, et écris dans "why" qu'il doit prévenir son coach.
   - Une séance qui ne charge pas la zone : n'y touche pas.
3. Si elle avait déjà été adaptée et qu'elle a monté : la dernière adaptation ne suffisait pas. Va un cran plus loin que la dernière fois, et dis lequel.
4. Avant de répondre, fais chaque séance changée à sa place, exercice par exercice, dans la salle choisie.`;
function pdTextDol() {
  const s = (f, d = 'Pas de donnée.') => { try { return f() || d; } catch (e) { (window.__pdErr ||= []).push(String(e)); return d; } }, Z = PD.dol, D = [...Array(21)].map((_, i) => addDays(TODAY, i - 21)), dol = Z; PD.dol = null; const T = s(pdText); PD.dol = dol;
  const evo = z => { const id = painZone(z); return D.map(k => { const v = Object.entries(pains(k) || {}).filter(([l]) => painZone(l) === id).map(x => +x[1]); return v.length ? `${k} ${Math.max(...v)}/10${M(k, 'painAt')?.[z] ? ' à ' + M(k, 'painAt')[z] : ''}` : ''; }).filter(Boolean).join(' ; ') || 'première fois'; };
  const mots = z => dlDays(z, 21).flatMap(d => d.G.filter(x => x[2]).map(x => `${d.k}${x[0] ? ' à ' + x[0] : ''} : « ${x[2]} »`)).join(' ; ');
  const oth = Object.entries(pains(TODAY)).filter(([z, v]) => +v > 0 && !Z.some(x => x.z === z)).map(([z, v]) => `${painTxt(z)} ${v}/10`);
  const top = `Utilise les skills « recup-kine » (kiné et médecin du sport), « prepa-physique » et « coach-sprint » (préparateurs physiques d'Oscar, sprinteur 60 / 100 m et coach de musculation). ${DL_SK2} C'est un POINT POUR UNE DOULEUR : il a mal, réadapte toutes ses séances à venir, musculation et sprint. Tout est dans ce texte : pas besoin d'autre chose.
Nous sommes le ${pdDn(TODAY)}, il est ${new Date().toTimeString().slice(0, 5)}.

LA DOULEUR
${Z.map(x => `- ${cap(painTxt(x.z))} : ${x.v}/10 aujourd'hui${M(TODAY, 'painAt')?.[x.z] ? ' à ' + M(TODAY, 'painAt')[x.z] : ''}. ${x.c ? `Séances déjà adaptées le ${x.c.d}, quand elle était à ${x.c.v}/10 : elle a monté de ${x.v - x.c.v} points depuis.` : 'Pas encore adaptée.'}\n  Ses 3 dernières semaines : ${evo(x.z)}.${mots(x.z) ? `\n  Ses notes : ${mots(x.z)}` : ''}${dlSay(x.z) ? `\n${dlSay(x.z, '  ')}` : ''}`).join('\n')}${oth.length ? `\n- Aussi : ${oth.join(', ')}.` : ''}
${PD.say.trim() ? `\nCE QU'OSCAR EN DIT\n${PD.say.trim()}\n` : ''}
${PD_RULE_DOL}

NOTES ET MOTS`;
  const i = T.indexOf('NOTES ET MOTS'); return (i < 0 ? T : top + T.slice(i + 13)).replace('ce que la semaine dit, en 3 lignes au plus', 'ce que la douleur peut être et s\'il faut consulter, en 3 lignes au plus');
}
const pdTop = () => requestAnimationFrame(() => { const el = document.querySelector('.pd')?.closest('.pane-b, .sheet, [data-scroll], .pane') || null; if (el) el.scrollTop = 0; });
let PD_T = 0;
document.addEventListener('input', e => { const k = e.target.dataset?.pdk; if (!k) return; PD[k] = e.target.value; if (k !== 'paste') return; clearTimeout(PD_T); PD_T = setTimeout(() => { pdParse(PD.paste); if (PD.res || PD.err) paneRender(); if (PD.res) pdTop(); }, 260); });
document.addEventListener('change', e => { const k = e.target.dataset?.pdkeep; if (!k) return; if (e.target.checked) PD.no.delete(k); else PD.no.add(k); paneRender(); });
document.addEventListener('click', async e => {
  const at = q => e.target.closest?.(q); let b;
  if (at('[data-point]')) { pointOpen(); return; }
  if ((b = at('[data-pdwho]'))) { PD.who = b.dataset.pdwho; PD.sent = false; if (PD.txt) PD.txt = pdText(); paneRender(); return; }
  if (at('[data-pdsee]')) { PD.txt = PD.txt ? '' : pdText(); paneRender(); return; }
  if (at('[data-pdcopy]')) { try { await navigator.clipboard.writeText(pdText()); PD.sent = true; toast(PD.dol ? 'Copié : colle-le dans Claude' : 'Semaine copiée : colle-la dans Claude'); } catch (er) { PD.txt = pdText(); toast('Copie bloquée : sélectionne le texte et copie-le'); } paneRender(); return; }
  if (at('[data-pdgo]')) { aiOpenClaude(); return; }
  if (at('[data-pdpaste]')) { let t = ''; try { t = await navigator.clipboard.readText(); } catch (er) { const i = document.querySelector('[data-pdk="paste"]'); i?.focus(); toast('Appuie longtemps dans la case, puis « Coller »'); return; }
    if (!t.trim()) { PD.err = 'Rien à coller : copie d\'abord la réponse de Claude.'; paneRender(); return; } PD.paste = t; pdParse(t); if (!PD.res) PD.paste = ''; paneRender(); if (PD.res) pdTop(); return; }
  if (at('[data-pdre]')) { PD.res = null; PD.paste = ''; PD.err = ''; paneRender(); pdTop(); return; }
  if ((b = at('[data-pdok]'))) { if (b.disabled) return; b.disabled = true; const d = !!PD.dol; await pdApply(); if (d) closePane(); else { paneRender(); pdTop(); } return; }
  if (at('[data-pdundo]')) { if (!PD.undo) { PD.undo = true; paneRender(); return; } PD.undo = false; await pdUndo(); paneRender(); return; }
});
