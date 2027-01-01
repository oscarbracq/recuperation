/* ================= Forme du jour, au début de la séance =================
   Quand Oscar commence une séance de muscu, le préparateur lit ses données du moment (récupération, sommeil, ressenti du
   questionnaire, douleurs, maladie, fatigue des muscles de la séance, CMJ, antécédents) et propose des réglages classés
   du plus utile au moins utile. Rien n'est imposé : il active ce qu'il veut, ou garde la séance prévue, et peut revenir
   en arrière tant qu'aucune série n'est validée. Performer ET durer : en grande forme, il propose aussi de pousser.
   v237 : la baisse de charge conseillée est déjà cochée, donc la charge des cases est celle de « Proposé » et de « Visualiser ».
   Un réglage ne touche que les séries pas encore faites, et jamais une charge qu'il a écrite. */
function formCheck(items) {
  const sig = [], add = (v, t) => sig.push({v, t}); let sum = 0, top = 'good', jp = false;
  // Le départ : la forme du jour de Recovery (le même nombre, le même mot). Le reste ne peut que la baisser : la carte de la
  // séance ne dit jamais mieux que Recovery. Ses deux moitiés s'affichent, elles ne sont pas comptées une deuxième fois.
  try {
    const F = formNow();
    if (F && F.k >= addDays(TODAY, -1)) {
      const z = zoneOf(F.score), c = v => ({good: 1, warn: 0, bad: -1})[zoneOf(v)]; sum = z === 'bad' ? -3 : z === 'warn' ? -1 : 1; top = z === 'bad' ? 'low' : z === 'warn' ? 'mid' : 'good';
      if (F.rec != null) sig.push({v: c(F.rec), t: `Récupération ${F.rec} %`, n: true}); if (F.feel != null) sig.push({v: c(F.feel), t: `Ressenti ${F.feel} %`, n: true}); if (F.jump) { jp = true; sig.push({v: c(F.jump.v), t: `Sauts ${F.jump.d >= 0 ? '+' : '−'}${fx(Math.abs(F.jump.d), 1)} %`, n: true}); }
    }
    const sl = +G(TODAY, 'sleepS') || 0; if (sl) { const h = sl / 3600; if (h < 7) add(-1, `Nuit courte : ${fx(h, 1)} h`); else if (h >= 8.5) sig.push({v: 1, t: `Nuit complète : ${fx(h, 1)} h`, n: true}); }
  } catch (e) { console.error(e); }
  const m = S.manual?.[TODAY] || {};
  if (Array.isArray(m.sick) && m.sick.length) add(-1, 'Malade : ' + m.sick.map(id => (typeof SICK !== 'undefined' && SICK.find(x => x[0] === id)?.[1]) || id).join(', '));
  try { const P = painNow(); const top = P.sort((a, b) => b.v - a.v)[0]; if (top) add(top.v >= 3 ? -2 : -1, `Douleur : ${painTxt(top.l)} ${top.v}/10`); } catch (e) {}
  try {
    const mus = new Set(); for (const it of items || S.live?.items || []) for (const [k, c] of Object.entries(musCoef(it.ex))) if (c >= .75) mus.add(k);
    const st = musState().filter(x => mus.has(x.k));
    const hot = st.map(x => ({n: MUSI[x.k]?.n, p: (x.fatPct || 0) / 100})).filter(x => x.p >= .8).sort((a, b) => b.p - a.p)[0];
    if (hot) add(-1, `${hot.n} encore fatigué (${Math.round(hot.p * 100)} %)`);
  } catch (e) {}
  // Le CMJ d'un autre jour de la semaine. Celui d'aujourd'hui est déjà dans la forme : pas compté deux fois.
  try { const ck = jp ? null : cmjCheck(); if (ck && ck.date >= addDays(TODAY, -7)) { if (ck.d <= -5) add(-1, `CMJ ${fx(ck.d, 1)} % sous ta moyenne`); else if (ck.d >= 5) add(1, `CMJ +${fx(ck.d, 1)} %`); } } catch (e) {}
  if (lightOn()) add(-1, 'Semaine allégée');
  sum += sig.reduce((a, x) => a + (x.n ? 0 : x.v), 0);
  const lv = sum <= -3 ? 'low' : sum <= -1 ? 'mid' : 'good', lvl = top === 'low' || lv === 'low' ? 'low' : top === 'mid' || lv === 'mid' ? 'mid' : 'good';
  const inj = S.profile?.injury ? String(S.profile.injury).split(/[.(]/)[0].trim() : '';
  return {sig, lvl, inj};
}
// Les réglages, du plus utile au moins utile selon la forme. Les charges s'excluent entre elles, le reste se combine.
function formOpts(lvl) {
  const L = {
    low: [['k90', 'Charges −10 %', 'garde la vitesse, baisse la fatigue'], ['set', 'Une série de moins par exercice', 'même qualité, moins de volume'], ['plio', 'Sans sauts ni impacts', 'protège tendons, tibias et dos'], ['rpe', 'Arrêter à 3 répétitions en réserve', 'RPE 7 au plus']],
    mid: [['k95', 'Charges −5 %', 'la vitesse de barre reste haute'], ['rpe', 'Arrêter à 3 répétitions en réserve', 'RPE 7 au plus'], ['set', 'Une série de moins par exercice', 'si la fatigue monte pendant la séance']],
    good: [['k1025', 'Premier exercice +2,5 %', 'tu es frais : on pousse, dans ta règle des +2,5 %'], ['set+', 'Une série de plus au premier exercice', 'seulement si la barre reste rapide']]
  };
  return L[lvl] || [];
}
const FK = {k90: .9, k95: .95, k1025: 1.025};
// La baisse conseillée selon la forme : la même avant la séance (« Visualiser ») et pendant.
function formK(lvl) { return lightOn() ? {k: .9, why: 'semaine allégée : −10 %'} : lvl === 'low' ? {k: .9, why: 'forme basse : −10 %'} : lvl === 'mid' ? {k: .95, why: 'forme moyenne : −5 %'} : {k: 1, why: ''}; }
function formNew(items) { const f = formCheck(items), k = formK(f.lvl).k; return {...f, ...(lightOn() ? {light: 1} : {}), on: k === .9 ? ['k90'] : k === .95 ? ['k95'] : []}; }
// Le réglage choisi pour un exercice de la séance : {k, why}. Sans carte de forme (piste, séance d'avant) : rien.
function formF(it) {
  const f = S.live?.form; if (!f) return null; const id = (f.on || []).find(x => FK[x]), k = FK[id];
  if (!k || k > 1 && !it?.first) return FK_ONE; return k > 1 ? {k, why: 'bonne forme : +2,5 %'} : {k, why: (f.light && k === .9 ? 'semaine allégée' : 'forme du jour') + ` : −${Math.round((1 - k) * 100)} %`};
}
const formJump = it => exOf(it.ex).cat === 'Pliométrie' && !PLYO_NOT.test(exOf(it.ex).n);
// Met les réglages choisis dans la séance. On peut les changer dans tous les sens : chaque réglage se défait tout seul.
function formApply() {
  const L = S.live, f = L?.form; if (!f) return; const on = f.on || [];
  if (on.includes('plio')) { for (let i = L.items.length - 1; i >= 0; i--) if (formJump(L.items[i]) && !L.items[i].keep && !liveRows(L.items[i]).some(x => x.done)) liveOut(i, {plio: 1}); }
  else { const R = L.removed || []; for (let n = 0; n < R.length;) { if (!R[n].plio) { n++; continue; } const [r] = R.splice(n, 1); liveIn(r, R.slice(n)); } }
  for (const it of L.items) {
    if (!it.sets || it.tx) continue; const n = it.sets.some(x => x.side) ? 2 : 1, free = k => it.sets.slice(-k).every(x => !x.done);
    if (!on.includes('set')) { if (it.cut) { it.sets.push(...it.cut); delete it.cut; } } else if (!it.cut && it.sets.length > n && free(n)) it.cut = it.sets.splice(-n);
    if (!(on.includes('set+') && it.first)) { if (it.plus) { if (free(it.plus)) it.sets.splice(-it.plus); delete it.plus; } } else if (!it.plus) { it.sets.push(...it.sets.slice(-n).map(x => ({...x, done: false}))); it.plus = n; }
    if (on.includes('rpe')) it.tg = {...(it.tg || {}), cap: 7}; else if (it.tg?.cap) { it.tg = {...it.tg}; delete it.tg.cap; }
    liveLoads(it);
  }
}
// Tant que rien n'est validé et qu'il n'a rien choisi, la carte suit les données qui arrivent (montre, questionnaire).
function formSync() {
  const L = S.live; if (!L || L.kind !== 'gym' || L.past || L.fill || liveStarted()) return;
  if (L.formBase) { L.items = L.formBase; delete L.formBase; delete L.form; }        // commencée avec la version d'avant
  if (!L.items.some(x => x.first)) { const a = L.items.find(x => x.sets && !x.tx); if (a) a.first = 1; }
  if (L.form?.touched) return; const n = formNew(L.items), key = f => JSON.stringify([f?.lvl, f?.on, f?.sig, f?.inj]); if (L.form && key(L.form) === key(n)) return;
  L.form = n; formApply(); saveLive();
}
function formCard() {
  const L = S.live; if (!L || L.kind !== 'gym') return ''; formSync(); const started = liveStarted();
  const f = L.form; if (!f) return '';
  const lab = {low: 'Forme basse', mid: 'Forme moyenne', good: 'Bonne forme'}[f.lvl], cls = {low: 'bad', mid: 'mid', good: 'ok'}[f.lvl];
  const ops = formOpts(f.light ? 'low' : f.lvl), chosen = ops.filter(([id]) => f.on.includes(id)).map(([, n]) => n);
  if (started) return chosen.length ? `<div class="card formc ${cls}"><span class="eyebrow">Forme du jour · ${lab}</span><p class="small" style="margin:6px 0 0">Séance adaptée : ${esc(chosen.join(', '))}.</p></div>` : '';
  return `<div class="card formc ${cls}"><div class="chead" style="margin-bottom:6px"><span class="eyebrow">Forme du jour</span><b class="fclab">${lab}</b></div>
    ${f.sig.length ? `<div class="fsig">${f.sig.map(x => `<span class="${x.v < 0 ? 'm' : x.v > 0 ? 'p' : ''}">${esc(x.t)}</span>`).join('')}</div>` : '<p class="small muted" style="margin:0">Pas encore de données ce matin : remplis ton questionnaire pour un avis plus précis.</p>'}
    ${f.inj ? `<p class="small muted" style="margin:6px 2px 0">Antécédent pris en compte : ${esc(f.inj)}.</p>` : ''}
    <div class="sec-label" style="margin:12px 2px 6px">Ce que tu peux changer, du plus utile au moins utile</div>
    ${ops.map(([id, n, why], i) => `<button type="button" class="fopt" data-fopt="${id}" aria-pressed="${f.on.includes(id)}"><i>${i + 1}</i><span><b>${esc(n)}</b><small>${esc(why)}</small></span><em>${f.on.includes(id) ? '✓' : ''}</em></button>`).join('')}
    <button type="button" class="fopt keep" data-fopt="keep" aria-pressed="${!f.on.length}"><i>·</i><span><b>Garder la séance prévue</b><small>les charges de ton programme, rien ne change</small></span><em>${!f.on.length ? '✓' : ''}</em></button></div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-fopt]'); if (!b || !S.live?.form) return;
  const f = S.live.form, id = b.dataset.fopt, isK = !!FK[id]; f.touched = 1;
  f.on = id === 'keep' ? [] : f.on.includes(id) ? f.on.filter(x => x !== id) : [...f.on.filter(x => !(isK && FK[x])), id]; formApply();
  saveLive(); paneRender();
});
