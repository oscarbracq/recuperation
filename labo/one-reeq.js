/* ================= Rééquilibre et prévention (v235, décembre 2026) =================
   Le message sous « Ton corps » dit ce qui penche et ce qui est prévu pour le corriger. Un toucher ouvre l'exercice : déjà
   dans une séance à venir, ou à ajouter à la fin de la prochaine. Rien ne change sans qu'Oscar touche « Ajouter ».
   Règles du skill prepa-physique (points-faibles.md, parties 2 et 3) : une donnée ou rien, 1 ou 2 exercices de fin, léger à
   moyen, 2 à 3 répétitions en réserve, faisable dans la salle, rien sur une zone douloureuse ni sur un muscle déjà chargé. */
var RQSEL = {m: null, src: ''};
// Exercices de fin par muscle, du plus utile au moins utile.
function rqEx(m) {
  return ({hams: ['legcurl1', 'hamiso', 'hambridge', 'ballcurl'], quads: ['legext1', 'spanish', 'stepup'], glutes: ['slhipthrust', 'hipthrust', 'stepup'], adduct: ['copenshort', 'adductor', 'cableadd', 'addsqueeze'], gmed: ['hipabd', 'sideplankabd', 'monster'],
    psoas: ['psoasmarch', 'psoashold', 'hipflex'], tib: ['tibkb', 'tib'], calves: ['slcalf', 'isocalf', 'seatcalf'], soleus: ['seatcalf', 'soleusbent'], erect: ['birddog'], abs: ['deadbug', 'pallofiso', 'sideplank'],
    rhomb: ['chestrow', 'facepull', 'pullapart'], pecs: ['pushup', 'dbbench', 'machinechest'], bi: ['curl', 'chinup'], tri: ['triext', 'pushup']})[m] || [];
}
// Un muscle « visé » est travaillé par ces muscles de l'appli (le dos : rhomboïdes ou grand dorsal).
function rqHit(ex, m) { const c = musCoef(ex); return (m === 'rhomb' ? Math.max(c.rhomb || 0, c.lats || 0) : m === 'calves' ? Math.max(c.calves || 0, c.soleus || 0) : m === 'abs' ? Math.max(c.abs || 0, c.transv || 0, c.obl || 0) : c[m] || 0) >= .75; }
// Les deux côtés de chaque équilibre : [nom, muscle à travailler s'il est en retard].
function rqPairs() {
  return {'Ischios / quadriceps': [['Ischios', 'hams'], ['quadriceps', 'quads']], 'Fessiers / psoas': [['Fessiers', 'glutes'], ['psoas', 'psoas']], 'Adducteurs / moyen fessier': [['Adducteurs', 'adduct'], ['moyen fessier', 'gmed']], 'Mollets / tibial antérieur': [['Mollets', 'calves'], ['tibial antérieur', 'tib']],
    'Lombaires / abdominaux': [['Lombaires', 'erect'], ['abdominaux', 'abs']], 'Dos / pectoraux': [['Dos', 'rhomb'], ['pectoraux', 'pecs']], 'Biceps / triceps': [['Biceps', 'bi'], ['triceps', 'tri']]};
}
// Toutes les activités comptent, même si la page est réglée sur « Muscu ».
function rqAll(fn) { const sv = S.msrc; S.msrc = 'all'; try { return fn(); } finally { S.msrc = sv; } }
function rqList() {
  return rqAll(() => { const P = rqPairs(), lim = Object.fromEntries(MPAIRS.map(x => [x[0], x]));
    return musBalance().filter(b => b.off && P[b.n]).map(b => { const [A, B] = P[b.n], low = b.r < lim[b.n][3], big = low ? B : A, sm = low ? A : B, r = low ? (b.r > 0 ? 1 / b.r : 9) : b.r;
      return {m: sm[1], n: cap(sm[0]), r, t: `${cap(sm[0])} en retard : ${r >= 9 ? 'beaucoup' : fx(r, 1) + ' ×'} moins de ${b.s ? 'séries' : 'travail'} que ${/^(dos|psoas|moyen|tibial)/i.test(big[0]) ? 'le' : 'les'} ${big[0].toLowerCase()} en ${b.s ? '4 semaines' : '7 jours'}.`}; }).sort((a, b) => b.r - a.r); });
}
function rqDays() { return Array.from({length: 10}, (_, i) => addDays(TODAY, i)).map(k => ({k, p: kindDone(k, 'gym') || k === TODAY && sessWhen(k, 'gym').st === 'past' ? null : planForK(k, 'gym')})).filter(x => x.p); }
// Un exercice ciblé : de la liste, ou qui charge fort ce muscle et un autre au plus (un squat bulgare ne « rééquilibre » pas le moyen fessier).
function rqAim(ex, m) { return rqHit(ex, m) && (rqEx(m).includes(ex) || Object.values(musCoef(ex)).filter(v => v >= .75).length <= 2); }
// Déjà prévu dans les 7 jours ? La première séance qui travaille ce muscle.
function rqPlanned(m) { for (const {k, p} of rqDays()) { if (k > addDays(TODAY, 6)) break; const it = sesOf(p).items.find(x => x.ex !== 'warmup' && rqAim(x.ex, m)); if (it) return {k, p, it}; } return null; }
// La prochaine séance qu'on peut modifier, et les exercices possibles dans sa salle.
function rqNext() { const x = rqDays().find(d => S.plans?.[d.p.id]); return x ? {...x, gym: gymPlanOf(x.p.id) || perGym(x.k)} : null; }
// Deux ajouts au plus par séance : au-delà, la fin de séance prend trop de place.
function rqFull(nx) { return (nx?.p.items || []).filter(i => i.rq).length >= 2; }
function rqOpts(m) {
  const nx = rqNext(); if (!nx || rqFull(nx)) return [];
  const have = new Set([...nx.p.items, ...sesOf(nx.p).items].map(i => i.ex)), pct = rqAll(() => Object.fromEntries(musState().map(x => [x.k, x.pct])));
  return rqEx(m).filter(id => EXI[id] && !have.has(id) && gymHas(nx.gym, id) && !painFor(id) && (pct[m] || 0) < 85).slice(0, 3);
}
function rqDose(id) { return {ex: id, sets: 2, reps: exOf(id).u === 's' ? 20 : 12, rest: 60}; }
function rqBtn(a) {
  const pl = rqPlanned(a.m), o = pl ? null : rqOpts(a.m)[0], nx = o ? rqNext() : null;
  const sub = pl ? `Déjà prévu ${fmtShort(pl.k)} : ${exOf(pl.it.ex).n}` : o ? `À ajouter ${fmtShort(nx.k)} : ${exOf(o).n}` : '';
  return `<button type="button" class="malert mid rqb${pl ? ' ok' : ''}" data-rq="${a.m}"><span>${esc(a.t)}${sub ? `<b>${esc(sub)}</b>` : ''}</span>${ICON.chev}</button>`;
}
function rqPane(m) { RQSEL.m = m; openPane({title: 'Rééquilibre', inf: 'reeq', render: rqHtml}); }
function rqItem(it) { return `${it.sets || 2} × ${it.reps || 12}${(it.u || exOf(it.ex).u) === 's' ? ' s' : ''}`; }
function rqHtml() {
  const a = rqList().find(x => x.m === RQSEL.m), pl = rqPlanned(RQSEL.m), nx = rqNext(), mine = pl && pl.p.items.find(i => i.rq && i.ex === pl.it.ex), L = pl ? [] : rqOpts(RQSEL.m);
  const row = (ex, k, p, it) => `<div class="card rqc"><small>${esc(cap(fmtShort(k)))} · ${esc(p.name)}</small><b class="ott">${esc(exOf(ex).n)}</b><p>${esc(rqItem(it))}${it.pct ? ` · ${it.pct} %` : ''}</p>${exOf(ex).d ? `<p class="small muted">${esc(exOf(ex).d)}</p>` : ''}`;
  return `${a ? `<div class="card" style="margin-top:14px"><p style="margin:0">${esc(a.t)}</p></div>` : ''}
    ${pl ? `<div class="sec-label">${mine ? 'Ajouté' : 'Déjà prévu, rien à faire'}</div>${row(pl.it.ex, pl.k, pl.p, pl.it)}<button type="button" class="btn" data-rqsee="${esc(pl.p.id)}">Voir la séance</button>${mine ? `<button type="button" class="btn ghost" style="margin-top:8px" data-rqdel="${esc(pl.p.id)}|${esc(pl.it.ex)}">Annuler</button>` : ''}</div>`
      : L.length ? `<div class="sec-label">À la fin de ta prochaine séance</div>${L.map(id => `${row(id, nx.k, nx.p, rqDose(id))}<button type="button" class="btn" data-rqadd="${id}">Ajouter</button></div>`).join('')}`
      : `<div class="card" style="margin-top:14px"><p style="margin:0">${!nx ? 'Pas de séance de muscu à venir.' : rqFull(nx) ? 'Ta prochaine séance a déjà 2 exercices ajoutés.' : rqEx(RQSEL.m).some(id => painFor(id)) ? 'Douleur notée sur cette zone : on attend.' : 'Rien à ajouter à ta prochaine séance.'}</p></div>`}`;
}
async function rqSave(p, items) { const q = {...p, items, updatedAt: new Date().toISOString()}; S.plans = {...S.plans, [p.id]: q}; await dbSet('plans/' + p.id, q); renderMod(true); paneRender(); }
document.addEventListener('click', async e => {
  const at = q => e.target.closest?.(q); let b;
  if ((b = at('[data-rq]'))) { rqPane(b.dataset.rq); return; }
  if ((b = at('[data-rqsee]'))) { const id = b.dataset.rqsee; closeAllPanes(); setTimeout(() => { const x = document.createElement('button'); x.dataset.tplanv = id; x.hidden = true; $('#t-view').append(x); x.click(); x.remove(); }, 350); return; }
  if ((b = at('[data-rqadd]'))) { const nx = rqNext(); if (!nx) return; const a = rqList().find(x => x.m === RQSEL.m);
    await rqSave(nx.p, [...nx.p.items, {...rqDose(b.dataset.rqadd), rq: 1, note: 'Rééquilibre, léger : garde 2 à 3 répétitions.'}]); toast(`Ajouté ${fmtShort(nx.k)}`); return; }
  if ((b = at('[data-rqdel]'))) { const [id, ex] = b.dataset.rqdel.split('|'), p = S.plans?.[id]; if (!p) return; await rqSave(p, p.items.filter(i => !(i.rq && i.ex === ex))); toast('Retiré'); }
});
