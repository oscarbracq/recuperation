'use strict';
/* TNR Boîtes · la boîte Bilan (l'accueil). Du plus important au moins important ; ce qui ne sert pas aujourd'hui
   ne s'affiche pas. Onglets : Jour, Semaine, Mois, Coach. */

const VCOL = {full: 'var(--ok)', light: 'var(--fix)', flash: '#f19a5b', rest: 'var(--ink3)', none: 'transparent', done: 'var(--ok)'};
const vdot = v => `<span class="vdot ${v === 'full' || v === 'done' ? '' : v}" aria-hidden="true"></span>`;

/* ---------- la décision du jour ---------- */
function decisionCard() {
  const d = decide(TODAY), ses = daySessions(TODAY);
  if (d.v === 'none') {
    const tue = wdOf(TODAY) === 2;
    return card('La décision du jour', `<div class="hstack">${vdot('rest')}<span class="big">Jour bas</span></div>
      <p class="t">${tue ? 'Ton cours du mardi compte comme une activité légère. Pas de sprint ni de muscu lourde.' : 'Récupération : marche, mobilité douce, pas de sprint.'}</p>
      ${d.why.length && d.why[0] !== 'aucun signe de fatigue' ? `<p class="small muted" style="margin:6px 0 0">À noter : ${esc(d.why.join(' · '))}.</p>` : ''}
      <div class="btns"><button class="btn soft" data-act="goRecupSession">Séance de récup du jour</button></div>`, {cls: 'acc'});
  }
  if (d.v === 'done') {
    const L = logsOn(TODAY).filter(l => l.kind !== 'extra');
    return card('La décision du jour', `<div class="hstack">${vdot('done')}<span class="big">Séance faite</span></div>
      <p class="t">${L.map(l => `${esc(nmClean(l.name) || (l.kind === 'track' ? 'Piste' : 'Muscu'))} : RPE ${l.rpe ?? '–'} × ${l.min ?? '–'} min${l.sprintM ? ' · ' + fx(l.sprintM) + ' m rapides' : ''}`).join('<br>')}</p>
      <p class="small muted" style="margin:6px 0 0">Ce soir : au lit à ${hfr(bedTarget().t)}. Mange tes glucides du dîner.</p>`, {cls: 'okc'});
  }
  const names = d.ses.map(s => `${s.kind === 'track' ? 'Piste' : 'Muscu'} · ${esc(nmClean(s.p.name))}`).join('<br>');
  const v = d.v === 'rest' ? 'rest' : d.v, word = v === 'rest' ? 'Repos' : VNAME[v];
  const sure = d.sig.length ? d.sig.every(x => x.sure) : true;
  return card('La décision du jour', `<div class="hstack">${vdot(v)}<span class="big">${word}</span><span class="right">${rel(sure)}</span></div>
    <p class="t" style="font-weight:650">${names}</p>
    <p class="small muted" style="margin:6px 0 0">Pourquoi : ${esc(d.why.join(' · '))}.</p>
    ${v === 'rest' ? '<p class="small" style="margin:6px 0 0">Pas de séance aujourd\'hui. Si ça va mieux demain, reprends en version allégée.</p>' : ''}
    <div class="btns"><button class="btn" data-act="goSeance">${v === 'rest' ? 'Voir la séance' : 'Voir ma séance ' + word.toLowerCase()}</button></div>`, {cls: 'acc'});
}
ACT.goSeance = () => go('T', 'seance', {top: true});
ACT.goRecupSession = () => { go('R', 'matin'); setTimeout(() => ACT.recupSession?.(), 350); };

/* ---------- l'alerte santé : seulement s'il y a un signal ---------- */
function alertCard() {
  const pn = painNow().filter(p => p.v >= 3).sort((a, b) => b.v - a.v), up = painRising().filter(p => p.v >= 2), sk = sickOf(TODAY);
  if (!pn.length && !up.length && !sk.length) return '';
  const L = [];
  for (const p of pn.slice(0, 2)) L.push(`<li class="bad"><b>${esc(cap(painWords(p.l)))} : ${p.v}/10.</b> ${p.v >= 5 ? 'Séance flash, sans charger cette zone. Appelle ton kiné si ça ne baisse pas demain.' : 'Pas de charge sur la zone au-dessus de 3/10 pendant l\'exercice.'}</li>`);
  for (const p of up.filter(x => !pn.some(y => y.l === x.l)).slice(0, 2)) L.push(`<li class="fix"><b>${esc(cap(painWords(p.l)))} monte : ${p.from} → ${p.v}/10.</b> Surveille-la ce soir et demain matin.</li>`);
  if (sk.length) { const lv = sickLevel(); L.push(`<li class="${lv === 'rest' ? 'bad' : 'fix'}"><b>${esc(sk.map(s => s[1]).slice(0, 3).join(', '))}.</b> ${lv === 'rest' ? 'Sous le cou : repos complet, pas de séance (règle du cou).' : 'Au-dessus du cou : séance allégée possible si tu te sens bien.'}</li>`); }
  return card(`<span class="bad">${ic('alert')}</span>`.replace('<svg', '<svg style="width:18px;height:18px;display:inline-block;vertical-align:-3px;margin-right:6px"') + 'Alerte santé', `<ul class="pts">${L.join('')}</ul>`, {cls: 'alert'});
}

/* ---------- tes 3 actions du jour (à cocher ; le rapport de la semaine les lit) ---------- */
function actionsToday() {
  const A = D.analysis;
  if (A?.date === TODAY && Array.isArray(A.today) && A.today.length) return {list: A.today.slice(0, 3), src: 'coach'};
  // Pas encore de bilan du coach aujourd'hui : 3 actions calculées ici.
  const d = decide(TODAY), bt = bedTarget(), L = [];
  if (d.v === 'done') L.push('Séance faite : ta collation de récup dans l\'heure (20 à 30 g de protéines).');
  else if (d.ses.length && d.v !== 'rest') L.push(`Séance ${d.ses.map(s => s.kind === 'track' ? 'de piste' : 'de muscu').join(' et ')} en version ${VNAME[d.v].toLowerCase()}.`);
  else L.push('Jour bas : 20 à 30 min de marche ou de mobilité, pas de sprint.');
  L.push(`Au lit à ${hfr(bt.t)} ce soir${bt.shift ? ', puis une heure plus tôt demain' : ''}.`);
  const cn = carbNeed(TODAY), t = totals(fday(TODAY).items || []);
  L.push(t.c && t.c < cn.lo ? `Ajoute environ ${Math.round((cn.lo - t.c) / .28 / 25) * 25} g de riz cuit pour atteindre tes glucides.` : `Bois tes ${fx(waterGoal(TODAY), 1)} L d'eau dans la journée.`);
  return {list: L, src: 'app'};
}
function actionsCard() {
  const {list, src} = actionsToday(), done = M(TODAY, 'todo') || {};
  const A = D.analysis, head = A?.date === TODAY && A.headline ? `<p class="mid" style="margin:0 0 4px">${esc(A.headline)}</p>${A.summary ? `<p class="small muted" style="margin:0 0 8px">${esc(A.summary)}</p>` : ''}` : '';
  return card('Tes 3 actions du jour', `${head}<div>${list.map((t, i) => `<button type="button" class="todo${done[i] ? ' on' : ''}" data-act="todo" data-arg="${i}" aria-pressed="${!!done[i]}"><span class="chk${done[i] ? ' on' : ''}">${ic('check')}</span><span class="tx">${esc(t)}</span></button>`).join('')}</div>
    ${src === 'app' ? `<p class="tiny dim" style="margin:8px 0 0">${M(TODAY, 'mornAt') ? 'Calculées par l\'appli. Le bilan du coach les remplace dès qu\'il arrive.' : 'Le bilan du coach arrive après ton questionnaire du matin.'}</p>` : ''}`);
}
ACT.todo = async el => {
  const i = +el.dataset.arg, {list} = actionsToday(), m = structuredClone(D.manual[TODAY] || {date: TODAY}), t = {...(m.todo || {})};
  if (t[i]) delete t[i]; else { t[i] = nowISO(); hap('ok'); }
  m.todo = t; m.todoTxt = list; m.date = TODAY;
  await dbSet('manual/' + TODAY, m);
};

/* ---------- les 7 jours qui viennent : séance, version, mètres rapides prévus, coucher cible ---------- */
function predVer(k, s) {
  if (s.done) return 'done';
  if (k === TODAY) { const d = decide(TODAY); return chosenVer(k, s.kind) || (d.v === 'rest' ? 'rest' : d.v); }
  if (chosenVer(k, s.kind)) return chosenVer(k, s.kind);
  if (lightWeek(k)) return 'light';
  if (s.kind === 'track') { const wp = weekPlan(monday(k)); if (wp.total > wp.b) return 'light'; }
  return 'full';
}
function days7() {
  const beds = bedPlan(), out = [];
  for (let i = 0; i < 7; i++) {
    const k = addDays(TODAY, i), ses = daySessions(k), vs = ses.map(s => predVer(k, s));
    const fast = sum(ses.map((s, j) => s.kind === 'track' && !s.done ? planFast(sessVer(s.p, vs[j] === 'rest' ? 'flash' : vs[j], k)) : 0));
    const lab = ses.length ? ses.map(s => s.kind === 'track' ? 'Piste' : 'Muscu').join(' + ') : (wdOf(k) === 2 ? 'Cours' : 'Bas');
    const v = vs.length ? vs.sort((a, b) => (VORDER[b] ?? -1) - (VORDER[a] ?? -1))[0] : 'none';
    out.push({k, ses, v, fast, lab, bed: beds[i]});
  }
  return out;
}
function daysCard() {
  const L = days7();
  return card('Les 7 jours qui viennent', `<div class="days" data-noswipe>${L.map(d => `<button type="button" class="day${d.k === TODAY ? ' today' : ''}" data-act="dayOpen" data-arg="${d.k}" aria-label="${esc(fmtDay(d.k))} : ${esc(d.lab)}">
      <span class="dn">${d.k === TODAY ? 'Auj.' : cap(wdShort(d.k))}</span><span class="dd">${kDate(d.k).getDate()}</span>${vdot(d.v)}
      <span class="dk">${esc(d.lab)}</span><span class="dm">${d.fast ? fx(d.fast) + ' m' : ''}</span><span class="db">${hm(d.bed).replace(':', 'h')}</span></button>`).join('')}</div>
    <div class="legend"><span>${vdot('full')}Complète</span><span>${vdot('light')}Allégée</span><span>${vdot('flash')}Flash</span><span>${vdot('none')}Pas de séance</span><span style="color:var(--T)">m rapides</span><span style="color:var(--R)">coucher</span></div>`);
}
ACT.dayOpen = el => {
  const k = el.dataset.arg;
  openSheet({title: cap(fmtDay(k)), render: () => {
    const d = days7().find(x => x.k === k) || {ses: daySessions(k), v: 'none', fast: 0, bed: bedTarget(k).t};
    const ses = d.ses.map(s => { const v = predVer(k, s), p = sessVer(s.p, v === 'rest' || v === 'done' ? 'full' : v, k);
      return `<div class="card"><div class="hstack">${vdot(v)}<b class="grow">${s.kind === 'track' ? 'Piste' : 'Muscu'} · ${esc(nmClean(s.p.name))}</b><span class="pill">${v === 'done' ? 'faite' : VNAME[v] || ''}</span></div>
        <p class="small muted" style="margin:6px 0 0">${esc(s.p.title || s.p.desc || '')}</p>
        <p class="small" style="margin:6px 0 0">${(p.items || []).length} exercices · environ ${estMin(p)} min${s.kind === 'track' ? ' · ' + fx(planFast(p)) + ' m rapides' : ''}</p></div>`; }).join('');
    const menu = menuOfDay(k), mt = totals(menuFor(k));
    return `${ses || `<div class="card"><b>Pas de séance prévue.</b><p class="small muted" style="margin:4px 0 0">${wdOf(k) === 2 ? 'Ton cours collectif du mardi.' : 'Récupération, mobilité, marche.'}</p></div>`}
      <div class="list">${rowBtn('noop', 'bed', 'Coucher cible', 'Pour ' + durH(sleepGoal()) + ' de sommeil avant ton lever', hfr(d.bed))}
      ${rowBtn('noop', 'fork', 'Menu', menu ? esc(menu.name) : 'Ton menu de base', fx(mt.kcal) + ' kcal')}</div>
      ${k === TODAY ? '' : `<p class="small dim">La version se décide le matin même, avec ton ressenti et ta VFC.</p>`}`;
  }});
};
ACT.noop = () => {};

/* ---------- ta forme : ton ressenti d'abord, puis VFC et FC de repos sur 7 jours, heures de sommeil ---------- */
function formCard() {
  const w = M(TODAY, 'well'), f = feelOf(TODAY), ht = hrvTrend(), rt = rhrTrend(), ks = lastKey('sleepH', TODAY, 2), sl = ks ? VAL.sleepH(ks) : null, s7 = avgN('sleepH', 7);
  const feel = f == null ? `<div class="hstack"><p class="t grow" style="margin:0">Ton ressenti n'est pas encore noté. Il compte autant que ta VFC.</p></div><div class="btns"><button class="btn sm soft" data-act="qMatin">Mon matin · 2 min</button></div>`
    : `<div class="hstack"><span class="huge num">${fx(f, 1)}</span><span class="muted">sur 5<br><span class="small">ton ressenti ${rel(true)}</span></span></div>
      <div class="st3" style="margin-top:10px">${WELL.map(([id, n]) => { const v = w?.[id]; return `<div class="stat"><b class="num" style="color:${v >= 4 ? 'var(--ok)' : v >= 3 ? 'var(--ink)' : v ? 'var(--bad)' : 'var(--ink3)'}">${v ?? '–'}<small>/5</small></b><span>${esc(n)}</span></div>`; }).join('')}</div>`;
  const hv = ht ? `${fx(ht.m7)}<small>ms</small>` : '–', hs = ht ? `VFC 7 j · ${ht.pct >= 0 ? '+' : ''}${fx(ht.pct)} %` : 'VFC 7 jours';
  const rv = rt ? `${fx(rt.m7)}<small>bpm</small>` : '–', rs = rt ? `FC repos 7 j · ${rt.d >= 0 ? '+' : ''}${fx(rt.d, 1)}` : 'FC repos 7 jours';
  return card('Ta forme', `${feel}<div class="sep"></div>
    <div class="st3"><div class="stat" data-act="goRecup" role="button" tabindex="0"><b class="num ${ht?.low ? 'fix' : ''}">${hv}</b><span>${hs}</span></div>
      <div class="stat" data-act="goRecup" role="button" tabindex="0"><b class="num ${rt?.high ? 'fix' : ''}">${rv}</b><span>${rs}</span></div>
      <div class="stat" data-act="goRecup" role="button" tabindex="0"><b class="num">${sl ? durH(sl).replace(' ', '').replace('h', '<small>h</small>') : '–'}</b><span>Nuit · moy. 7 j ${s7 ? durH(s7) : '–'}</span></div></div>
    <p class="tiny dim" style="margin:8px 0 0">VFC et FC en moyenne sur 7 jours ${rel(true)} · une nuit seule ${rel(false)}</p>`);
}
ACT.goRecup = () => go('R', 'matin');

/* ---------- ta charge : mètres rapides face au budget, RPE × durée, hausse depuis la semaine dernière ---------- */
function loadCard() {
  // La charge sur 7 jours glissants (hier compris, aujourd'hui s'il est fait) face aux 7 jours d'avant :
  // jamais de « −100 % » un lundi matin, comme dans l'ancienne tendance.
  const wp = weekPlan(), lv = lastVmax(), end = sLoad(TODAY).total > 0 ? TODAY : addDays(TODAY, -1);
  const roll = e => sum([...Array(7)].map((_, i) => sLoad(addDays(e, -i)).total || 0)), L = roll(end), Lp = roll(addDays(end, -7));
  const rise = Lp > 0 && L > 0 ? (L / Lp - 1) * 100 : null;
  return card('Ta charge', `<div class="hstack"><span class="big num">${fx(wp.done)}<small class="muted" style="font-size:16px"> m</small></span><span class="muted small">rapides cette semaine<br>budget ${fx(wp.b)} m${wp.light ? ' (semaine allégée)' : ''}</span><span class="right">${rel(true)}</span></div>
    <div style="margin-top:10px">${barLine(wp.total, Math.max(wp.b, wp.total) * 1.08, {mk: wp.b, label: 'Mètres rapides face au budget'})}
    <div class="barl"><span>fait ${fx(wp.done)} m${wp.plan ? ' · prévu ' + fx(wp.plan) + ' m' : ''}</span><span>${wp.total > wp.b ? '<b class="bad">+' + fx(wp.total - wp.b) + ' m</b>' : 'reste ' + fx(wp.b - wp.total) + ' m'}</span></div></div>
    <div class="st3" style="margin-top:12px">${stat(fx(L), '', 'RPE × min sur 7 jours')}${stat(rise == null ? '–' : (rise >= 0 ? '+' : '') + fx(rise), rise == null ? '' : '%', 'face aux 7 jours d\'avant (' + fx(Lp) + ')', {cls: rise > 30 ? 'fix' : ''})}${stat(lv ? lv.days : '–', lv ? plural(lv.days, 'jour') : '', 'depuis ta vitesse max', {cls: lv?.days > 10 ? 'fix' : ''})}</div>
    <p class="tiny dim" style="margin:8px 0 0">Budget = ta moyenne des 4 semaines d'avant + 10 %.</p>`, {more: more('goCharge', 'Détail')});
}
ACT.goCharge = () => go('T', 'charge');

/* ---------- ton assiette : énergie et glucides face à la charge du jour ---------- */
function plateCard() {
  const cn = carbNeed(), en = energyNeed(), it = fday(TODAY).items || [], t = totals(it), w = waterOf(TODAY);
  if (!it.length) return '';
  const low = t.c < cn.lo, add = low ? Math.round((cn.lo - t.c) / .28 / 25) * 25 : 0;
  return card('Ton assiette', `<div class="st3">${stat(fx(t.c), 'g', `glucides · ${cn.lo}–${cn.hi} g visés`, {cls: low ? 'fix' : 'ok'})}${stat(fx(t.kcal), 'kcal', `sur ${fx(en.total)} environ`)}${stat(fx(w.L, 1), 'L', `eau sur ${fx(waterGoal(TODAY), 1)} L`)}</div>
    <p class="t">${cap(cn.txt)} : ${fx(cn.gkg[0])} à ${fx(cn.gkg[1])} g de glucides par kilo. ${low ? `Il te manque environ ${fx(cn.lo - t.c)} g : ${add} g de riz cuit en plus.` : 'Ton menu couvre la charge du jour.'}</p>`, {more: more('goAssiette', 'Ouvrir')});
}
ACT.goAssiette = () => go('N', 'repas');

/* ---------- tes progrès : records, vitesse max, contact au sol, vitesse de barre ---------- */
function vmaxBest(days = 28, end = TODAY) {
  let best = null;
  for (let i = 0; i < days; i++) { const k = addDays(end, -i); for (const a of G(k, 'acts') || []) if (/running|track/.test(a.type || '') && a.vmax && (!best || a.vmax > best.v)) best = {v: a.vmax, k}; const h = G(k, 'vmaxRun'); if (h && (!best || h > best.v)) best = {v: h, k}; }
  return best;
}
function progressCard() {
  // Les levées qui comptent le plus pour un sprinteur d'abord (squat, hip thrust…), puis les autres maxima notés.
  const rm = D.tset?.rm || {}, top = [...new Set([...MAIN_LIFTS, ...Object.keys(rm)])].filter(x => !x.includes('@') && rm[x]?.kg).slice(0, 3).map(x => [x, rm[x]]);
  const vb = vmaxBest(28), V = vidResults(), lastRun = V.find(x => x.kind === 'run' && x.ct && x.ctSure), lastBar = V.find(x => x.kind === 'bar');
  const rows = [];
  if (vb) rows.push(stat(fx(vb.v, 1), 'km/h', `vitesse max (montre) · ${fmtDM(vb.k)}`, {cls: 'fix'}));
  if (lastRun?.ct) rows.push(stat(fx(lastRun.ct * 1000), 'ms', `contact au sol · ${fmtDM(lastRun.d)}`));
  if (lastBar?.v) rows.push(stat(fx(lastBar.v, 2), 'm/s', `barre · ${esc(liftName(lastBar.ex))}${lastBar.kg ? ' ' + kgTxt(lastBar.kg) + ' kg' : ''} · ${fmtDM(lastBar.d)}`));
  for (const [ex, x] of top) if (rows.length < 6) rows.push(stat(fx(x.kg, x.kg % 1 ? 1 : 0), 'kg', `${esc(RM_NAMES[ex] || exName(ex))} · ${x.from || 'max'}`));
  if (!rows.length) return '';
  return card('Tes progrès', `<div class="st3">${rows.join('')}</div><p class="tiny dim" style="margin:8px 0 0">Vitesse de la montre (GPS) ${rel(false)} · records notés ${rel(true)}</p>`, {more: more('goRecords', 'Records')});
}
ACT.goRecords = () => go('T', 'records');

/* ---------- le rapport de la semaine ---------- */
function reportCard() {
  const r = lastReport(); if (!r) return '';
  const dec = r.decisions || [], n = dec.filter((_, i) => decDone(r.id, i)).length;
  return card('Le rapport de la semaine', `<p class="mid" style="margin:0">${esc(r.headline || r.title || '')}</p>
    <p class="small muted" style="margin:6px 0 0">${esc(r.title || '')} · ${r.date ? fmtDM(r.date) : esc(r.id)} · ${esc(r.stateLabel || '')}</p>
    ${dec.length ? `<div style="margin-top:10px">${barLine(n, dec.length, {c: 'var(--ok)'})}<div class="barl"><span>${n} décision${n > 1 ? 's' : ''} sur ${dec.length} suivie${n > 1 ? 's' : ''}</span></div></div>` : ''}
    <div class="btns"><button class="btn soft" data-act="goSemaine">Lire le rapport</button></div>`);
}
ACT.goSemaine = () => go('B', 'semaine', {top: true});

/* ---------- le mois : bilan mental, tendances longues, prise de sang ---------- */
function monthCard() {
  const mo = TODAY.slice(0, 7), mn = D.app?.mental?.[mo], wt = series('weight', 30).filter(p => p.v != null);
  const dw = wt.length >= 2 ? wt.at(-1).v - wt[0].v : null, nb = D.blood?.next;
  const showMental = !mn?.at;
  if (!showMental && !(nb && daysBetween(TODAY, nb) <= 30) && kDate(TODAY).getDate() > 7) return '';
  return card('Le mois', `<div class="list" style="margin:0;background:none;border:0;-webkit-backdrop-filter:none;backdrop-filter:none">
    ${rowBtn('mental', 'wave', 'Bilan mental du mois', mn?.at ? `Fait · ${mn.note ?? '–'}/100` : 'Pas encore fait · 5 min')}
    ${dw != null ? rowBtn('goTrends', 'trend', 'Poids sur 30 jours', `${dw >= 0 ? '+' : '−'}${fx(Math.abs(dw), 1)} kg`, fx(wt.at(-1).v, 1) + ' kg') : ''}
    ${nb ? rowBtn('goBody', 'drop', 'Prochaine prise de sang', fmtDay(nb)) : ''}</div>`);
}
ACT.goTrends = () => go('R', 'tendances');
ACT.goBody = () => go('N', 'corps');

/* ---------- les boutons Mon matin, Mon soir, Note ---------- */
function questButtons() {
  const m = D.manual[TODAY] || {}, morn = !!m.mornAt || !!m.well, eve = !!m.closed, h = new Date().getHours();
  const b = (act, done, t, s) => `<button type="button" class="btn ${done ? 'ghost' : ''} sm" data-act="${act}" style="flex:1">${done ? ic('check') : ''}${t}${s ? ` <span style="opacity:.7;font-weight:600">${s}</span>` : ''}</button>`;
  return `<div class="btns" style="margin:0 0 12px">${b('qMatin', morn, 'Mon matin', morn ? '' : '2 min')}${b('qSoir', eve, 'Mon soir', eve || h < 16 ? '' : '3 min')}<button type="button" class="btn ghost sm icn" data-act="qNote" aria-label="Note pour le coach">${ic('note')}</button></div>`;
}

/* ---------- la page Jour ---------- */
function bilanJour() {
  if (!D.rd.g || !D.rd.manual) return '<div class="card"><p class="t">Chargement de tes données…</p></div>';
  const h = new Date().getHours(), hi = h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir';
  return `<h1 class="title">${cap(fmtDay(TODAY))}</h1><p class="sub">${hi} ${esc(D.profile?.name || 'Oscar')}${syncLate() ? ` · <span class="fix">${esc(syncLate())}</span>` : ''}</p>
    ${questButtons()}${alertCard()}${decisionCard()}${actionsCard()}${daysCard()}${formCard()}${loadCard()}${plateCard()}${progressCard()}${reportCard()}${monthCard()}${backBlocks('B')}`;
}

/* ---------- la Semaine : le rapport, les décisions à cocher, la lecture à voix haute avec le mot surligné ---------- */
const RD = {id: null};
function reportView(r) {
  if (!r) return empty('Pas encore de rapport cette saison.');
  const dec = r.decisions || [];
  const sec = (t, arr, cls) => arr?.length ? card(t, `<ul class="pts">${arr.map(x => `<li class="${cls || ''}">${rdWords(x)}</li>`).join('')}</ul>`) : '';
  const txt = (t, s) => s ? card(t, `<div class="rpt"><p>${rdWords(s)}</p></div>`) : '';
  return `<div class="card acc"><div class="hstack"><span class="pill ${r.state === 'good' ? 'ok' : r.state === 'bad' ? 'bad' : 'fix'}">${esc(r.stateLabel || '')}</span><span class="small muted right">${esc(r.title || '')} · ${r.date ? fmtDM(r.date) : esc(r.id)}</span></div>
      <p class="big" style="margin:10px 0 6px">${rdWords(r.headline || '')}</p><div class="rpt"><p class="muted">${rdWords(r.summary || '')}</p></div>
      <div class="btns"><button class="btn soft" data-act="readAloud">${ic('speaker')}${SPEAK.on ? 'Arrêter la lecture' : 'Lire à voix haute'}</button></div></div>
    ${dec.length ? card(`Les décisions de la semaine · ${dec.filter((_, i) => decDone(r.id, i)).length}/${dec.length}`, dec.map((t, i) => `<button type="button" class="todo${decDone(r.id, i) ? ' on' : ''}" data-act="decTick" data-arg="${i}" aria-pressed="${decDone(r.id, i)}"><span class="chk${decDone(r.id, i) ? ' on' : ''}">${ic('check')}</span><span class="tx">${rdWords(t)}</span></button>`).join('') + '<p class="tiny dim" style="margin:8px 0 0">Coche ce que tu as fait : le prochain rapport le lit.</p>') : ''}
    ${txt('Le suivi', r.followup)}${sec('Ce qui a marché', r.wins, 'ok')}${sec('À surveiller', r.alerts, 'bad')}${sec('Ce que disent tes données', r.insights)}${sec('Tes actions', r.actions)}${txt('Douleurs', r.injury)}${txt('Assiette', r.nutrition)}`;
}
// Chaque mot est dans une balise <w> : la lecture à voix haute surligne le mot lu.
let RDW = 0;
const rdWords = s => String(s || '').split(/(\s+)/).map(w => /\s+/.test(w) || !w ? w : `<w data-w="${RDW++}">${esc(w)}</w>`).join('');
function bilanSemaine() {
  RDW = 0;
  const all = D.reports.filter(r => r.title || r.summary), r = (RD.id && reportOf(RD.id)) || all[0];
  const others = all.filter(x => x !== r).slice(0, 8);
  return `<h1 class="title">La semaine</h1><div class="rd">${reportView(r)}</div>
    ${others.length ? `<h3 class="eb" style="margin:18px 4px 8px">Les semaines d'avant</h3><div class="list">${others.map(x => rowBtn('repOpen', 'cal7', esc(x.title || x.id), esc(x.headline || ''), '', x.id)).join('')}</div>` : ''}`;
}
ACT.repOpen = el => { RD.id = el.dataset.arg; speakStop(); dirty('B'); $('.box[data-box="B"]').scrollTo({top: 0}); };
ACT.decTick = async el => {
  const all = D.reports.filter(r => r.title || r.summary), r = (RD.id && reportOf(RD.id)) || all[0]; if (!r) return;
  const i = el.dataset.arg, bx = structuredClone(D.bx || {}), dec = (bx.dec ||= {}), m = (dec[r.id] ||= {});
  if (m[i]) delete m[i]; else { m[i] = nowISO(); hap('ok'); }
  await dbSet('settings/boites', bx);
};
const SPEAK = {on: false, u: null, t: 0, p0: 0, n: 0, ts: null, at: -1};
// Les mots du rapport tels qu'ils sont à l'écran (la boîte peut se redessiner pendant la lecture).
const rdW = () => $$('.box[data-box="B"] .rd w');
const speakBtn = () => { const b = $('.box[data-box="B"] [data-act="readAloud"]'); if (b) b.innerHTML = ic('speaker') + (SPEAK.on ? 'Arrêter la lecture' : 'Lire à voix haute'); };
function speakStop() { SPEAK.on = false; SPEAK.ts = null; SPEAK.at = -1; try { speechSynthesis.cancel(); } catch (e) {} clearInterval(SPEAK.t); $$('.rd w.on').forEach(w => w.classList.remove('on')); speakBtn(); }
// Lu phrase par phrase (200 signes au plus) : Android refuse un texte trop long d'un seul bloc (≈ 4 000 signes),
// et Chrome coupe une longue lecture au bout de 15 s. Le mot lu est surligné.
ACT.readAloud = () => {
  if (SPEAK.on) { speakStop(); return; }
  if (!('speechSynthesis' in window)) { toast('La lecture à voix haute n\'existe pas sur ce navigateur'); return; }
  const W = rdW(); if (!W.length) return;
  const parts = []; let cur = null;
  W.forEach((w, i) => { const t = w.textContent;
    if (!cur || cur.len + t.length > 200 || (cur.len > 40 && /[.!?;:]$/.test(W[i - 1].textContent))) { cur = {i0: i, w: [], len: 0}; parts.push(cur); }
    cur.w.push(t); cur.len += t.length + 1; });
  const v = speechSynthesis.getVoices().find(x => /^fr/i.test(x.lang));
  let got = false, k = 0, started = false;
  const mark = i => { const L = rdW(); if (i === SPEAK.at || i < 0 || i >= L.length) return; L[SPEAK.at]?.classList.remove('on'); SPEAK.at = i; L[i].classList.add('on'); if (i % 8 === 0) scrollToEl(L[i]); };
  const next = () => {
    if (!SPEAK.on) return;
    const P = parts[k++]; if (!P) { speakStop(); if (!started) toast('La voix ne démarre pas : monte le son, ou installe la voix française du téléphone'); return; }
    const starts = []; let p = 0; for (const t of P.w) { starts.push(p); p += t.length + 1; }
    const u = new SpeechSynthesisUtterance(P.w.join(' ')); u.lang = 'fr-FR'; u.rate = 1; if (v) u.voice = v;
    u.onstart = () => { started = true; SPEAK.p0 = P.i0; SPEAK.n = P.w.length; SPEAK.ts = Date.now(); mark(P.i0); };
    u.onboundary = e => { if (e.name && e.name !== 'word') return; got = true; const j = starts.findIndex((s0, jj) => s0 <= e.charIndex && (starts[jj + 1] ?? 1e9) > e.charIndex); if (j >= 0) mark(P.i0 + j); };
    u.onend = next;
    u.onerror = e => { if (!SPEAK.on || e.error === 'interrupted' || e.error === 'canceled') return; speakStop(); if (e.error === 'not-allowed') toast('Touche le bouton pour lancer la lecture'); };
    SPEAK.u = u; speechSynthesis.speak(u);
  };
  SPEAK.on = true; speechSynthesis.cancel(); next();
  // Sans repère de mot (certaines voix), le surlignage avance au rythme moyen de la lecture (≈ 2,6 mots par seconde) dans la phrase lue.
  SPEAK.t = setInterval(() => { if (!SPEAK.on || got || SPEAK.ts == null) return; mark(SPEAK.p0 + Math.min(SPEAK.n - 1, Math.floor((Date.now() - SPEAK.ts) / 385))); }, 120);
  speakBtn();
};

/* ---------- le Mois ---------- */
function bilanMois() {
  const mo = TODAY.slice(0, 7), all = D.app?.mental || {}, cur = all[mo], keys = Object.keys(all).sort();
  const prevK = keys.filter(x => x < mo).at(-1), prev = prevK ? all[prevK] : null;
  let mental;
  if (cur?.sc) {
    const c = mnConc(cur, prev);
    mental = card('Bilan mental du mois', `<div class="hstack">${ring(cur.note, 100, {txt: cur.note, sub: '/100', size: 92})}<div class="grow"><p class="mid" style="margin:0">${esc(c.head)}</p><p class="small muted" style="margin:4px 0 0">${esc(c.txt)}</p></div></div>
      <div class="sep"></div>${Object.keys(MN_W).map(k => `<div style="margin:8px 0"><div class="barl" style="margin:0 0 4px"><span>${esc(MN_TXT[k])}</span><b>${cur.sc[k]}</b></div>${barLine(cur.sc[k], 100, {c: cur.sc[k] >= 65 ? 'var(--ok)' : cur.sc[k] >= 50 ? 'var(--fix)' : 'var(--bad)'})}</div>`).join('')}
      ${c.al.length ? `<ul class="pts" style="margin-top:10px">${c.al.map(x => `<li class="bad">${esc(x)}</li>`).join('')}</ul>` : ''}
      <p class="small" style="margin:10px 0 0"><b>À essayer ce mois-ci :</b> ${esc(c.act.join(' '))}</p>
      <p class="tiny dim" style="margin:8px 0 0">Questionnaires validés (APSQ du CIO, PHQ-2, GAD-2, ABQ) ${rel(true)}. Ce n'est pas un diagnostic.</p>
      <div class="btns"><button class="btn ghost sm" data-act="mental">Refaire le bilan</button></div>`);
  } else mental = card('Bilan mental du mois', `<p class="t">Pas encore fait ce mois-ci. 38 questions, environ 5 minutes. Les réponses restent dans ton compte.</p><div class="btns"><button class="btn" data-act="mental">Faire le bilan du mois</button></div>`);
  const hist = keys.filter(k => all[k]?.note != null).slice(-6);
  const histC = hist.length >= 2 ? card('Ta note mentale, mois par mois', barChart(hist.map(k => ({l: kDate(k + '-15').toLocaleDateString('fr-FR', {month: 'short'}).replace('.', ''), v: all[k].note})), {max: 100, h: 110})) : '';
  const wk = [...Array(12)].map((_, i) => monday(addDays(TODAY, -7 * (11 - i))));
  const fastC = card('Mètres rapides, 12 semaines', barChart(wk.map(ws => ({l: fmtDM(ws).split(' ')[0], v: weekFast(ws), c: ws === monday(TODAY) ? 'var(--T)' : 'var(--T)', dim: ws === monday(TODAY)})), {h: 120, line: budget().b, fmt: v => fx(v)}) + '<p class="tiny dim" style="margin:6px 0 0">Ligne : ton budget de cette semaine.</p>');
  const hrv = series('hrv', 90);
  const hrvC = card('VFC sur 90 jours', lineChart(hrv, {avg7: true, c: 'var(--R)', label: 'VFC 90 jours', fmt: v => fx(v) + ' ms'}) + `<p class="tiny dim" style="margin:6px 0 0">Trait épais : moyenne sur 7 jours ${rel(true)}.</p>`);
  const wt = series('weight', 90);
  const wtC = card('Poids sur 90 jours', lineChart(wt, {avg7: true, c: 'var(--N)', label: 'Poids 90 jours', fmt: v => fx(v, 1)}));
  return `<h1 class="title">Le mois</h1>${mental}${histC}<div class="two">${fastC}${hrvC}</div>${wtC}${bloodCard()}`;
}
function bloodCard() {
  const L = D.blood?.list || []; if (!L.length) return '';
  const b = [...L].sort((a, x) => x.date.localeCompare(a.date))[0], out = [];
  for (const [k, v] of Object.entries(b.vals || {})) { const r = b.refs?.[k]; if (!r) continue; if ((r[0] != null && v < r[0]) || (r[1] != null && v > r[1])) out.push([k, v, r]); }
  const N = {ferr: 'Ferritine', fol: 'Folates', b12: 'Vitamine B12', vitd: 'Vitamine D', hb: 'Hémoglobine', testo: 'Testostérone', tsh: 'TSH', crea: 'Créatinine', tg: 'Triglycérides', hdl: 'HDL', ldl: 'LDL', glu: 'Glycémie', wbc: 'Globules blancs', pnn: 'Neutrophiles', mono: 'Monocytes', ggt: 'GGT', asat: 'ASAT', alat: 'ALAT'};
  return card('Prise de sang', `<p class="small muted" style="margin:0 0 8px">Dernière : ${fmtDay(b.date)}${b.lab ? ' · ' + esc(b.lab) : ''}${D.blood.next ? ' · prochaine : ' + fmtDM(D.blood.next) : ''}</p>
    ${out.length ? `<ul class="pts">${out.map(([k, v, r]) => `<li class="fix"><b>${esc(N[k] || k.toUpperCase())} : ${fx(v, v % 1 ? 1 : 0)}</b> (normes ${r[0] ?? '–'} à ${r[1] ?? '–'})</li>`).join('')}</ul>` : '<p class="t" style="margin:0">Toutes les valeurs sont dans les normes.</p>'}
    <p class="tiny dim" style="margin:8px 0 0">La donnée la plus sûre ${rel(true)}, mais rare.</p>`, {more: more('goBody', 'Détail')});
}

/* ---------- le Coach : les conseils T, N, R et le bouton IA ---------- */
const AI_URL = 'https://claude.ai/project/01a1e00d-19f9-7639-b74f-52770ce8fac5';
const AI_Q = [
  {id: 'forme', t: 'Ma forme du jour', s: 'Récup, sommeil, douleurs : que faire ?', q: 'Utilise le connecteur TNR Athletics. Comment est ma forme aujourd\'hui (récupération, VFC, sommeil, douleurs) ? Dis-moi ce que je peux faire à l\'entraînement. Réponds court, en tableau.'},
  {id: 'seance', t: 'Ma séance du jour', s: 'La garder, l\'alléger ou la décaler ?', q: 'Utilise le connecteur TNR Athletics. Regarde ma séance prévue aujourd\'hui et ma forme du jour. Je la garde, je l\'allège ou je la décale ? Donne une seule consigne. Réponds court, en tableau.'},
  {id: 'semaine', t: 'Ma semaine', s: 'Le bilan et 3 priorités', q: 'Utilise le connecteur TNR Athletics. Fais le bilan de mes 7 derniers jours (récupération, sommeil, charge, nutrition, douleurs) et donne-moi 3 priorités pour les 7 prochains jours. Réponds court, en tableau.'},
  {id: 'assiette', t: 'Mon assiette du jour', s: 'Ce qu\'il manque ce soir', q: 'Utilise le connecteur TNR Athletics. Compare ce que j\'ai mangé aujourd\'hui à mes objectifs du jour. Qu\'est-ce que je dois ajouter ou enlever ce soir ? Réponds court, en tableau.'},
  {id: 'video', t: 'Ma dernière vidéo', s: 'Ce qui va, ce qui freine, une consigne', q: 'Utilise le connecteur TNR Athletics. Lis ma dernière analyse vidéo (settings/boites.vids). Qu\'est-ce qui va bien, qu\'est-ce qui me freine ? Donne UNE consigne pour ma prochaine séance. Réponds court, en tableau.'}];
const COACH_N = {T: 'Terrain', N: 'Assiette', R: 'Récup'};
function coachBlock(b, o = {}) {
  const L = D.coach?.coach?.[b]; if (!L?.length) return '';
  const fresh = D.coach?.date === TODAY;
  return card((o.title || `Le coach ${COACH_N[b].toLowerCase()}`) + (fresh || !D.coach?.date ? '' : ' · conseils du ' + fmtDM(D.coach.date)), L.slice(0, 3).map(([lvl, t, why], i) => `<details class="cadv" style="padding:8px 0;${i ? 'border-top:1px solid var(--ln)' : ''}"><summary style="list-style:none;display:flex;gap:10px;cursor:pointer">${vdot(lvl === 'good' ? 'full' : lvl === 'mid' ? 'light' : 'flash')}<span class="t" style="margin:0">${esc(t)}</span></summary>
    <p class="small muted" style="margin:8px 0 0 20px"><b>Pourquoi :</b> ${esc(why)}</p></details>`).join(''), {more: o.more});
}
function bilanCoach() {
  const ai = card('Demander à Claude', `<p class="small muted" style="margin:0 0 6px">Projet TNR : il lit tes données à jour. Un toucher copie la question et ouvre Claude : il reste à coller.</p>
    <div class="list" style="margin:0;background:none;border:0;-webkit-backdrop-filter:none;backdrop-filter:none">${AI_Q.slice(0, 4).map(q => rowBtn('askQ', 'spark', esc(q.t), esc(q.s), '', q.id)).join('')}
    ${rowBtn('askGo', 'chat', 'Ouvrir Claude sans question', 'Projet TNR')}</div>`);
  return `<h1 class="title">Le coach</h1>${ai}${coachBlock('T')}${coachBlock('N')}${coachBlock('R')}
    <div class="list">${rowBtn('qNote', 'note', 'Note pour le coach', 'Ce qui change les conseils : fatigue, voyage, examen, douleur…')}</div>`;
}
function openClaude() {
  if (/Android/i.test(navigator.userAgent)) location.href = 'intent://' + AI_URL.replace(/^https:\/\//, '') + '#Intent;scheme=https;package=com.anthropic.claude;S.browser_fallback_url=' + encodeURIComponent(AI_URL) + ';end';
  else window.open(AI_URL, '_blank', 'noopener');
}
ACT.askQ = el => { const q = AI_Q.find(x => x.id === el.dataset.arg); try { navigator.clipboard?.writeText(q.q).catch(() => {}); } catch (e) {} toast('Question copiée : colle-la dans Claude', {ms: 3600}); setTimeout(openClaude, 350); };
ACT.askGo = () => openClaude();

/* ---------- la synchro Garmin et Withings : l'alerte ne s'affiche qu'après 36 h sans données ---------- */
function syncLate() {
  const at = [D.sync.garmin, D.sync.withings, D.status?.checkedAt].filter(Boolean).sort().at(-1);
  const lastG = lastKey('hrv', TODAY, 4) || lastKey('sleepH', TODAY, 4);
  if (lastG && daysBetween(lastG, TODAY) <= 1) return '';
  if (!at) return D.fresh ? 'montre pas encore synchronisée' : '';
  const h = (Date.now() - Date.parse(at)) / 36e5;
  return h > 36 ? `montre sans nouvelles depuis ${Math.round(h / 24)} jours` : '';
}

BOXES.B = {name: 'Bilan', icon: 'compass', tabs: [['jour', 'Jour', 'sun', bilanJour], ['semaine', 'Semaine', 'cal7', bilanSemaine], ['mois', 'Mois', 'cal30', bilanMois], ['coach', 'Coach', 'chat', bilanCoach]]};
