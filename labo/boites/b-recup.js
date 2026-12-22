'use strict';
/* TNR Boîtes · la boîte Récup : Ce matin (récupération, VFC, FC au repos, nuit, coucher cible, séance de récup),
   Douleurs (carte du corps, évolution, feu vert du kiné), Mental (bilan du mois, respiration guidée), Tendances.
   Repères du skill recup-kine : la VFC se lit en moyenne de 7 jours contre ta base de 60 jours (Plews 2013). */

const ZC = {good: 'var(--ok)', warn: 'var(--fix)', bad: 'var(--bad)', none: 'var(--ink3)'}, ZN = {good: 'Bien récupéré', warn: 'Récupération moyenne', bad: 'Peu récupéré', none: 'Pas de données'};
function rcMatin() {
  const k = TODAY, R = recovery(k), z = zoneOf(R?.score), ht = hrvTrend(k), rt = rhrTrend(k), sl = VAL.sleepH(k), yd = sLoad(addDays(k, -1)), ef = toEffort(yd.total), bt = bedTarget(k), fe = feelOf(k);
  const why = [];
  if (ht) why.push(`VFC ${fx(ht.m7, 0)} ms sur 7 jours, ${ht.pct >= 0 ? '+' : ''}${fx(ht.pct, 0)} % par rapport à ta base`);
  if (rt) why.push(`FC au repos ${fx(rt.m7, 0)} /min, ${rt.d >= 0 ? '+' : ''}${fx(rt.d, 1)} par rapport à ta base`);
  if (sl != null) why.push(`${durH(sl)} de sommeil sur ${sleepGoal()} h`);
  if (R?.ill) why.push('respiration ou température plus hautes que d\'habitude : début de maladie possible');
  const g = G(k, 'bed'), wk = G(k, 'wake');
  return `<h1 class="title">Ce matin</h1>
    ${M(k, 'well') ? '' : `<div class="btns" style="margin:0 0 12px"><button type="button" class="btn" data-act="qMatin">${ic('sun')}Mon matin</button></div>`}
    ${card('', `<div class="hstack">${ring(R?.score ?? 0, 100, {txt: R ? R.score : '–', sub: '/100', size: 112, c: ZC[z], fs: 30})}<div class="grow"><b class="mid">${ZN[z]}</b><p class="small muted" style="margin:4px 0 0">${R ? 'Montre de la nuit' + (fe != null ? ' · ressenti ' + fx(fe, 1) + '/5' : '') : 'La montre n\'a pas encore envoyé la nuit.'}</p></div></div>
      ${why.length ? `<ul class="pts" style="margin-top:12px">${why.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      <p class="tiny dim" style="margin:4px 0 0">VFC et FC ${rel(true)} · phases du sommeil non utilisées (la montre les devine mal).</p>`, {cls: z === 'bad' ? 'alert' : z === 'good' ? 'okc' : ''})}
    <div class="two">${card('La nuit', `<div class="st3">${stat(sl != null ? durH(sl) : '–', '', 'sommeil')}${stat(g ? esc(g) : '–', '', 'coucher')}${stat(wk ? esc(wk) : '–', '', 'lever')}</div>
      <div class="sep"></div><p class="small" style="margin:0">Ce soir : couche-toi vers <b>${hfr(bt.t)}</b>.${bt.shift ? ` Tes derniers couchers étaient tard : on recale d'1 h, puis ${hfr(bt.ideal)} les soirs suivants.` : ''} Lever à ${hfr(bt.wake)} (ton but : ${sleepGoal()} h de sommeil).</p>`)}
    ${card('Hier', `<div class="hstack">${ring(ef, 21, {txt: fx(ef, 1), sub: '/21', size: 84, c: 'var(--R)'})}<div class="grow"><b class="mid">Effort ${effortLevel(ef).toLowerCase()}</b><p class="small muted" style="margin:2px 0 0">${fx(yd.total)} RPE × min</p></div></div>`)}</div>
    ${card('Séance de récup du jour', `<p class="small muted" style="margin:0 0 10px">${recPlan().length} exercices, environ ${Math.round(sum(recPlan().map(x => x.min)))} min, choisis selon ta charge et tes douleurs.</p><div class="btns" style="margin:0"><button type="button" class="btn soft" data-act="recupSession">${ic('play')}Commencer</button></div>`, {cls: 'acc'})}
    ${card('30 jours', `<div class="two">${['hrv', 'rhr', 'sleepH', 'feel'].map(f => { const P = series(f, 30).filter(p => p.v != null); const n = {hrv: 'VFC (ms)', rhr: 'FC au repos', sleepH: 'Sommeil (h)', feel: 'Ressenti (1 à 5)'}[f];
      return `<div><p class="small muted" style="margin:0 0 2px">${n}</p>${P.length >= 3 ? lineChart(P, {h: 80, avg7: f === 'hrv', c: 'var(--R)', fmt: v => fx(v, f === 'sleepH' ? 1 : 0), label: n}) : empty('Pas assez de données.')}</div>`; }).join('')}</div>`)}
    ${coachBlock('R', {title: 'Le coach récup'})}${backBlocks('R')}`;
}
// La séance de récup du jour : respiration, puis rouleau et mobilité si la charge ou une douleur le demande (skill recup-kine).
function recPlan(k = TODAY) {
  const R = WU?.R || {}, all = Object.entries(R).map(([id, r]) => ({id, n: r[0], kind: r[1], tool: r[2], min: +r[3] || 3, how: r[4]}));
  const by = kind => all.filter(x => x.kind === kind), pick = (L, n) => L.slice(0, n);
  const ef = toEffort(sLoad(addDays(k, -1)).total), pn = painNow(k), ht = hrvTrend(k), out = [];
  out.push(...pick(by('respi').sort((a, b) => (b.id === 'r_coh') - (a.id === 'r_coh')), 1));
  if (ef >= 12 || pn.length) out.push(...pick(by('tissu'), 1), ...pick(by('mob'), 2)); else out.push(...pick(by('mob'), 1), ...pick(by('etir'), 1));
  if (ht?.low) out.push(...pick(by('nerv'), 1));
  if (ef >= 16) out.push(...pick(by('circ'), 1));
  return out.filter(Boolean).slice(0, 6);
}
ACT.recupSession = async () => {
  await wuLoad();
  const k = TODAY, L = recPlan(k);
  openSheet({title: 'Séance de récup', full: true, render: () => { const done = D.manual[k]?.recDone || [];
    return `<p class="small muted" style="margin:0 0 12px">${L.length} exercices · environ ${Math.round(sum(L.map(x => x.min)))} min</p>${L.map(x => `<div class="card flat"><button type="button" class="todo${done.includes(x.id) ? ' on' : ''}" data-act="recTick" data-arg="${esc(x.id)}" aria-pressed="${done.includes(x.id)}" style="margin:0"><span class="chk${done.includes(x.id) ? ' on' : ''}">${ic('check')}</span><span class="tx"><b>${esc(x.n)}</b><span class="small muted" style="display:block">${x.min} min${x.tool ? ' · ' + esc(x.tool) : ''}</span></span></button>${x.how ? `<p class="small" style="margin:8px 0 0">${esc(x.how)}</p>` : ''}${x.id === 'r_coh' ? `<div class="btns" style="margin-top:8px"><button type="button" class="btn ghost sm" data-act="breathe">${ic('wave')}Respirer avec le guide</button></div>` : ''}</div>`).join('')}`; }});
};
ACT.recTick = async el => { const id = el.dataset.arg, k = TODAY, m = {...(D.manual[k] || {}), date: k}, L = new Set(m.recDone || []); if (L.has(id)) L.delete(id); else L.add(id); m.recDone = [...L]; hap(L.has(id) ? 'ok' : 'tick'); await dbSet('manual/' + k, m); sheetRender(SH.at(-1)); };

/* ---------- la respiration guidée : 5 s inspire, 5 s expire, 5 minutes (cohérence cardiaque) ---------- */
const BR = {raf: 0, t0: 0, min: 5};
ACT.breathe = () => {
  BR.t0 = performance.now(); wakeOn();
  openSheet({title: 'Cohérence cardiaque', full: true, render: () => `<div class="breath" data-noswipe><div class="bc"><i data-bc></i></div><p class="big center" data-bt style="margin:18px 0 4px">Inspire</p><p class="small muted center" data-bn style="margin:0">5:00</p></div>
    <div class="chips" style="justify-content:center;margin-top:12px">${[3, 5, 10].map(m => `<button type="button" class="chip" data-act="brMin" data-arg="${m}" aria-pressed="${BR.min === m}">${m} min</button>`).join('')}</div>
    <p class="tiny dim center" style="margin:12px 0 0">6 respirations par minute : le rythme qui fait monter ta VFC (Lehrer 2014).</p>`, onClose: () => { cancelAnimationFrame(BR.raf); wakeOff(); }});
  cancelAnimationFrame(BR.raf); BR.raf = requestAnimationFrame(brTick);
};
function brTick(now) {
    const t = (now - BR.t0) / 1000, left = Math.max(0, BR.min * 60 - t), ph = (t % 10) / 10, inh = ph < .5;
    const s = inh ? .55 + .45 * (1 - Math.cos(Math.PI * ph * 2)) / 2 : .55 + .45 * (1 + Math.cos(Math.PI * (ph - .5) * 2)) / 2;
    const c = $('[data-bc]'), tx = $('[data-bt]'), n = $('[data-bn]'); if (!c) return;
    if (!RM.matches) c.style.transform = `scale(${s.toFixed(3)})`;
    const lab = left <= 0 ? 'Terminé' : inh ? 'Inspire' : 'Expire'; if (tx.textContent !== lab) { tx.textContent = lab; if (left > 0) hap('tick'); else hap('done'); }
    n.textContent = `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}${RM.matches && left > 0 ? ' · ' + (5 - Math.floor((t % 5))) : ''}`;
    if (left > 0) BR.raf = requestAnimationFrame(brTick); else wakeOff();
}
ACT.brMin = el => { BR.min = +el.dataset.arg; BR.t0 = performance.now(); sheetRender(SH.at(-1)); cancelAnimationFrame(BR.raf); wakeOn(); BR.raf = requestAnimationFrame(brTick); };

/* ---------- Douleurs : la carte, l'évolution, le feu vert du kiné ---------- */
const PV = {view: 'back'};
function bodyMap(view, P) {
  const R = BODY[view], col = v => v >= 5 ? '#ff7a6b' : v >= 3 ? '#e9b949' : '#8fb6f0';
  const lab = {}; for (const [l, v] of Object.entries(P)) lab[l] = Math.max(lab[l] || 0, +v);
  const reg = R.map(([id, t, dx, cy, rx, ry]) => {
    const sides = dx ? [['D', view === 'front' ? 100 - dx : 100 + dx], ['G', view === 'front' ? 100 + dx : 100 - dx]] : [['', 100]];
    return sides.map(([s, cx]) => { const v = lab[t + (s ? ' ' + s : '')] ?? Object.entries(lab).filter(([l]) => l.startsWith(t) && (!s || l.endsWith(' ' + s))).reduce((a, [, x]) => Math.max(a, x), 0);
      return v > 0 ? `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${col(v)}" opacity=".85"/><text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="#111">${v}</text>` : ''; }).join(''); }).join('');
  return `<svg class="body" viewBox="0 0 200 392" role="img" aria-label="Carte des douleurs, vue de ${view === 'front' ? 'face' : 'dos'}"><path d="${SIL}" fill="rgba(255,255,255,.08)" stroke="rgba(255,255,255,.25)"/>${reg}</svg>`;
}
function rcDouleurs() {
  const now = painNow(TODAY), rise = painRising(TODAY), P = Object.fromEntries(now.map(x => [x.l, x.v])), K = (D.bx?.kine || []).slice().sort((a, b) => (b.at || '').localeCompare(a.at || ''));
  const hist = l => [...Array(14)].map((_, i) => addDays(TODAY, -13 + i)).map(k => ({k, v: pains(k)[l] != null ? +pains(k)[l] : null}));
  return `<h1 class="title">Douleurs</h1>
    ${card('', `<div class="seg" role="group" aria-label="Vue" style="margin-bottom:10px"><span class="thumb" style="width:calc((100% - 6px)/2);transform:translateX(${PV.view === 'back' ? 100 : 0}%)"></span><button type="button" data-act="pView" data-arg="front" aria-pressed="${PV.view === 'front'}">Face</button><button type="button" data-act="pView" data-arg="back" aria-pressed="${PV.view === 'back'}">Dos</button></div>
      <div class="bodies one" data-noswipe>${bodyMap(PV.view, P)}</div>
      ${now.length ? '' : '<p class="small muted center" style="margin:8px 0 0">Aucune douleur ces 3 derniers jours.</p>'}
      <div class="btns"><button type="button" class="btn ghost" data-act="qMatin">Noter dans Mon matin</button></div>`)}
    ${now.map(x => { const r = rise.find(y => y.l === x.l), H = hist(x.l).filter(p => p.v != null);
      return card(esc(cap(painWords(x.l))), `<div class="hstack"><b class="big ${x.v >= 5 ? 'bad' : x.v >= 3 ? 'fix' : ''}">${x.v}<span class="mid muted">/10</span></b><span class="grow small muted">${r ? `monte : ${r.from} → ${r.v}` : 'stable ou en baisse'}</span></div>
        ${H.length >= 2 ? lineChart(H, {h: 70, min: 0, max: 10, c: x.v >= 5 ? 'var(--bad)' : 'var(--fix)', fmt: v => fx(v), label: 'Douleur sur 14 jours'}) : ''}
        <p class="small" style="margin:8px 0 0">${x.v >= 5 ? 'Pas de sprint ni de lourd sur cette zone. Si ça dure plus de 3 jours ou réveille la nuit : kiné ou médecin.' : x.v >= 3 ? 'Séance allégée : rien d\'explosif sur cette zone. Si elle monte demain, on arrête.' : 'Surveille : une douleur à 2 qui reste n\'empêche pas l\'entraînement.'}</p>`, {cls: x.v >= 5 ? 'alert' : ''}); }).join('')}
    ${pastPains(P, hist)}
    ${card('Feu vert du kiné', `<p class="small muted" style="margin:0 0 6px">Ce que ton kiné t'autorise. L'appli en tient compte pour tes séances.</p>
      <div class="list" style="margin:0">${Object.entries(KW).map(([w, n]) => { const x = K.find(y => y.what === w), until = x?.until ? ' jusqu\'au ' + fmtDM(x.until) : '';
        return `<div class="row krow"><span class="tx"><b>${esc(n)}</b><span>${x ? (x.ok ? 'autorisé' : 'pas encore') + until + ' · noté le ' + fmtDM((x.at || TODAY).slice(0, 10)) : 'rien de noté'}</span></span>
          <span class="k2" role="group" aria-label="${esc(n)}"><button type="button" class="y" data-act="kSet" data-arg="${w}|1" aria-pressed="${x?.ok === true}">Oui</button><button type="button" class="n" data-act="kSet" data-arg="${w}|0" aria-pressed="${x?.ok === false}">Pas encore</button></span></div>`; }).join('')}</div>`)}`;
}
// Les douleurs des 14 derniers jours qui sont parties : on voit qu'elles sont revenues à 0, et depuis quand.
function pastPains(P, hist) {
  const L = [...new Set([...Array(14)].flatMap((_, i) => Object.keys(pains(addDays(TODAY, -i)))))].filter(l => P[l] == null)
    .map(l => { const H = hist(l), on = H.filter(p => p.v > 0); return on.length ? {l, H, max: Math.max(...on.map(p => p.v)), last: on.at(-1).k} : null; }).filter(Boolean).sort((a, b) => b.last.localeCompare(a.last));
  if (!L.length) return '';
  return card('Parties ces 14 jours', `<div class="list" style="margin:0">${L.slice(0, 5).map(x => `<div class="row" style="min-height:52px"><span class="ic ok">${ic('check')}</span><span class="tx"><b>${esc(cap(painWords(x.l)))}</b><span>jusqu'à ${x.max}/10 · plus rien depuis le ${fmtDM(addDays(x.last, 1))}</span></span></div>`).join('')}</div>`);
}
const KW = {sprint: 'Sprint à fond', vmax: 'Vitesse max', depart: 'Départs', sauts: 'Sauts', lourd: 'Muscu lourde', cotes: 'Côtes'};
ACT.pView = el => { PV.view = el.dataset.arg; const seg = el.closest('.seg'); seg.querySelector('.thumb').style.transform = `translateX(${PV.view === 'back' ? 100 : 0}%)`; hap('tick'); setTimeout(() => dirty('R'), RM.matches ? 0 : 200); };
ACT.kAdd = async el => { const [what, ok] = el.dataset.arg.split('|'), L = (D.bx?.kine || []).filter(x => x.what !== what); L.unshift({id: uid(), what, ok: ok === '1', at: nowISO()}); hap('ok'); await dbSet('settings/boites', {...D.bx, kine: L}); toast((ok === '1' ? 'Feu vert noté : ' : 'Noté : pas encore de ') + KW[what].toLowerCase()); };
ACT.kDel = async el => { const id = el.dataset.arg, L = D.bx?.kine || [], x = L.find(y => y.id === id); await dbSet('settings/boites', {...D.bx, kine: L.filter(y => y.id !== id)}); toast('Retiré', {undo: () => dbSet('settings/boites', {...D.bx, kine: [x, ...(D.bx?.kine || [])]})}); };
// Oui / Pas encore pour chaque activité ; toucher encore le choix en cours l'enlève (avec Annuler).
ACT.kSet = async el => {
  const [what, ok] = el.dataset.arg.split('|'), L0 = D.bx?.kine || [], cur = L0.find(x => x.what === what), on = ok === '1';
  hap('tick');
  if (cur && cur.ok === on) { await dbSet('settings/boites', {...D.bx, kine: L0.filter(x => x.what !== what)}); toast('Retiré : ' + KW[what].toLowerCase(), {undo: () => dbSet('settings/boites', {...D.bx, kine: [cur, ...(D.bx?.kine || []).filter(x => x.what !== what)]})}); return; }
  await dbSet('settings/boites', {...D.bx, kine: [{id: uid(), what, ok: on, at: nowISO()}, ...L0.filter(x => x.what !== what)]});
  toast((on ? 'Feu vert noté : ' : 'Noté : pas encore de ') + KW[what].toLowerCase());
};

/* ---------- Mental ---------- */
function rcMental() {
  const noteOf = x => x?.note ?? (x?.a ? mnScore(x.a).note : null), mo = mnMonth(), cur0 = mnAll()[mo], cur = cur0 ? {...cur0, note: noteOf(cur0)} : null;
  const all = Object.entries(mnAll()).sort(([a], [b]) => a.localeCompare(b)).slice(-6).map(([m, x]) => [m, {note: noteOf(x)}]), fe = feelOf(TODAY), wl = M(TODAY, 'well') || {};
  const st = [stat(fe != null ? fx(fe, 1) : '–', '/5', 'ressenti du jour'), stat(wl.str ?? '–', '/5', 'stress (5 = calme)'), stat(wl.mood ?? '–', '/5', 'humeur')];
  return `<h1 class="title">Mental</h1>
    ${card('Bilan du mois', cur ? `<div class="hstack">${ring(cur.note ?? 0, 100, {txt: cur.note ?? '–', sub: '/100', size: 96, c: 'var(--R)'})}<div class="grow"><b class="mid">${esc(cur.note != null ? mnLvl(cur.note)[0] : '')}</b><p class="small muted" style="margin:4px 0 0">Fait le ${fmtDM((cur.at || TODAY).slice(0, 10))}</p></div></div><div class="btns"><button type="button" class="btn ghost" data-act="mental">Voir ou refaire</button></div>`
      : `<p class="t" style="margin:0">Pas encore fait ce mois-ci : 5 minutes, 4 petits questionnaires validés (APSQ, PHQ-2, GAD-2, ABQ).</p><div class="btns"><button type="button" class="btn" data-act="mental">Faire mon bilan</button></div>`, {cls: 'acc'})}
    ${card('Aujourd\'hui', `<div class="st3">${st.join('')}</div>`)}
    ${card('Outils', `<div class="list" style="margin:0">${rowBtn('breathe', 'wave', 'Cohérence cardiaque', '5 min · avant de dormir ou avant une course')}${rowBtn('mnRoutine', 'note', 'Ma routine d\'avant-course', 'Respiration, image, mot-clé')}</div>`)}
    ${all.length >= 2 ? card('6 derniers mois', barChart(all.map(([m, x]) => ({l: m.slice(5), v: x.note || 0})), {h: 110, max: 100, c: 'var(--R)', label: 'Bilan mental par mois'})) : ''}
    <p class="tiny dim" style="margin:0 4px">Ce n'est pas un diagnostic. Si ça ne va pas, parles-en : 3114 (souffrance psychique), jour et nuit, gratuit.</p>`;
}
ACT.mnRoutine = () => openSheet({title: 'Routine d\'avant-course', render: () => `<ol class="pts" style="padding-left:0">${['3 respirations lentes : 4 s par le nez, 6 s par la bouche.', 'Image : tu te vois sortir des blocs, bas et long, 3 fois.', 'Ton mot-clé du jour, dit une fois à voix basse : « ' + esc(lastCue() || 'Pousse') + ' ».', 'Épaules basses, visage mou. Tu ne penses qu\'au premier appui.'].map(x => `<li>${x}</li>`).join('')}</ol><p class="tiny dim">Le mot-clé vient de ta dernière vidéo de sprint, sinon de ta séance (skill preparateur-mental).</p>`});
function lastCue() { const v = vlist().find(x => x.kind !== 'lift' && x.an?.rows); if (!v || typeof VE === 'undefined') return daySessions(TODAY).find(s => s.p?.cue)?.p.cue || null; return sw(v).cue; }

/* ---------- Tendances : 90 jours ---------- */
function rcTendances() {
  const C = [['hrv', 'VFC (ms)', 0, true], ['rhr', 'FC au repos (/min)', 0, true], ['sleepH', 'Sommeil (h)', 1, false], ['recovery', 'Récupération (/100)', 0, false], ['feel', 'Ressenti (1 à 5)', 1, false], ['weight', 'Poids (kg)', 1, true], ['fat', 'Masse grasse (%)', 1, true], ['muscle', 'Masse musculaire (kg)', 1, true]];
  const wk = [...Array(12)].map((_, i) => addDays(monday(TODAY), -7 * (11 - i)));
  return `<h1 class="title">Tendances</h1><p class="sub">90 jours · moyenne de 7 jours en trait plein</p>
    <div class="two">${C.map(([f, n, d, a7]) => { const P0 = series(f, 90), P = a7 ? P0 : P0.filter(p => p.v != null); return card(n, P0.filter(p => p.v != null).length >= 5 ? lineChart(P, {h: 100, avg7: a7, c: 'var(--R)', fmt: v => fx(v, d), label: n}) : empty('Pas assez de données.')); }).join('')}</div>
    ${card('Mètres rapides et charge, 12 semaines', '<p class="lbl" style="margin-top:0">Mètres rapides par semaine</p>' + barChart(wk.map(w => ({l: fmtDM(w).replace(/ .*/, ''), v: weekFast(w), dim: w === monday(TODAY)})), {h: 100, c: 'var(--T)', label: 'Mètres rapides'}) + '<p class="lbl">Charge (RPE × minutes) par semaine</p>' + barChart(wk.map(w => ({l: fmtDM(w).replace(/ .*/, ''), v: weekLoad(w), dim: w === monday(TODAY)})), {h: 80, c: 'var(--R)', fmt: v => fx(v / 1000, 1) + 'k', label: 'Charge RPE × min'}) + '<p class="tiny dim" style="margin:6px 0 0">La dernière semaine est en cours.</p>')}`;
}

BOXES.R = {name: 'Récup', icon: 'moon', tabs: [['matin', 'Ce matin', 'sun', rcMatin], ['douleurs', 'Douleurs', 'body', rcDouleurs], ['mental', 'Mental', 'heart', rcMental], ['tendances', 'Tendances', 'trend', rcTendances]]};
