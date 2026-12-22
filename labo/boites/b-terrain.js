'use strict';
/* TNR Boîtes · la boîte Terrain : Séance (3 versions, séance en direct), Planning (4 semaines, blocs, garde-fou),
   Vidéo (b-video.js), Charge (budget vitesse), Records. Une séance faite s'écrit comme dans TNR Athletics
   (training/<id>, puis manual/<jour> : gymRpe, gymMin, trackRpe, trackMin, sprintM, fromTraining). */

/* ---------- les bibliothèques : échauffement et retour au calme (reprises de TNR Athletics) ---------- */
let WU = null;
async function wuLoad() { if (WU) return WU; try { WU = await (await fetch('wu.json?v=1')).json(); } catch (e) { WU = {W: {}, R: {}}; } dirty(); return WU; }
const GYMS = [['dmarcq', 'Decathlon Marcq'], ['dlille', 'Decathlon Lille'], ['cmarcq', 'Club de Marcq'], ['maison', 'Maison']];
const gymName = g => (GYMS.find(x => x[0] === g) || [])[1] || '';
const MACH = new Set('legext legext1 legext_iso1 legcurl legcurl1 legcurl_iso1 seatcurl adductor hipabd hacksquat pendulum legpress legpress1 legpresscalf calf seatcalf isocalf machinechest mpress hrow pulldown pecdeck hipthrust_m multihip_ext multihip_flex kickback_m obliquemach crunchmach curlmach trimach isoadd_chair isoabd_chair bssmach'.split(' '));
const machineEx = id => MACH.has(id) || /Machine|Poulie/.test(exOf(id).eq || '');
const isoEx = id => /isométri/i.test(exOf(id).n || '') || /^iso|_iso/.test(id || '');
const unitOf = it => it.ct === 'iso' || (!it.u && isoEx(it.ex)) ? 's' : it.u || (exOf(it.ex).u === 's' ? 's' : /traîneau|prowler/i.test(exOf(it.ex).n) ? 'm' : 'reps');
const UNI_IDS = new Set(['tibkb', 'calf', 'legext', 'legcurl', 'copen', 'glutecable', 'suitcase', 'kbswing1', 'bupress', 'tgu']);
const isUni = it => UNI_IDS.has(it.ex) || /une jambe|un bras|un seul|à un haltère|unilat|bulgare|copenhag|pallof|fente|step-?up|step-?down|pistol|patineur|par c[ôo]t[ée]|chaque c[ôo]t[ée]|par jambe|par bras/i.test(exOf(it.ex).n + ' ' + (it.note || ''));
const SHOES = [['spikes', 'Pointes'], ['run', 'Running'], ['socks', 'Chaussettes'], ['bare', 'Pieds nus']];
const r25 = x => Math.round(x / 2.5) * 2.5;
const kgTxt = v => fx(v, v % 1 ? 1 : 0);

/* ---------- les maxima : ton test, sauf si tes séries d'après montrent plus (le max suit tes progrès) ---------- */
function exHistory(id) { const out = []; for (const l of logs()) for (const it of l.items || []) if (it.ex === id) out.push({it, date: l.date, gym: l.gym}); return out; }
function bestE1rm(id, from = '') {
  let lo = 0, hi = 0;
  for (const {it, date} of exHistory(id)) if (date > from && unitOf(it) === 'reps') for (const s of it.sets || []) {
    const kg = +s.kg, r = +s.reps; if (!(kg > 0 && r > 0)) continue;
    const rpe = s.rpe != null && s.rpe !== '' ? +s.rpe : s.rir != null && s.rir !== '' ? 10 - +s.rir : null;
    const v = e1rm(kg, r + (rpe >= 6 ? Math.max(0, 10 - rpe) : 0));
    if (r <= 5) lo = Math.max(lo, v); else if (r <= 12) hi = Math.max(hi, v);
  }
  return lo || hi;
}
function rmOf(ex, side = '', g = null) {
  const R = D.tset?.rm || {}, t = (machineEx(ex) && g ? R[ex + side + '@' + g] : R[ex + side]) || (side ? R[ex] : null);
  if (t) { const up = bestE1rm(ex, t.date); return up > +t.kg ? {kg: up, src: 'auto', since: t.date} : {kg: +t.kg, src: 'test', date: t.date}; }
  const a = bestE1rm(ex); return a ? {kg: a, src: 'auto'} : null;
}
const pctFor = (reps, rpe) => { const n = reps + (10 - rpe); return n <= 1 ? 1 : 1 / (1 + n / 30); };
// L'effort visé d'une série : écrit dans la séance (rpe, rir, « 2 en réserve », « RPE 8 »), sinon celui que donnent le % et les répétitions.
function effTarget(tg, n = 0) {
  if (!tg) return null;
  const pick = v => Array.isArray(v) ? v[Math.min(n, v.length - 1)] : v, ok = v => v != null && v !== '' && !isNaN(+v), num = s => +String(s).replace(',', '.');
  const r = pick(tg.rpes) ?? pick(tg.rpe); if (ok(r)) return +r;
  const rir = pick(tg.rir); if (ok(rir)) return Math.max(0, 10 - +rir);
  const t = String(tg.note || '');
  let m = t.match(/RPE\s*(\d+(?:[,.]5)?)/i); if (m) return num(m[1]);
  m = t.match(/(\d+(?:[,.]5)?)(?:\s*(?:à|-)\s*(\d+))?\s*(?:répétitions?\s+)?en réserve/i); if (m) return Math.max(5, 10 - (m[2] ? (num(m[1]) + +m[2]) / 2 : num(m[1])));
  if (/jusqu'à l'échec/i.test(t)) return 10;
  if (+tg.pct > 0 && +tg.reps > 0 && unitOf(tg) === 'reps') { const v = 10 - (30 * (100 / +tg.pct - 1) - +tg.reps); if (v >= 6 && v <= 10) return Math.round(v * 2) / 2; }
  return null;
}
function effDefault(tg) {
  const e = tg?.ex ? exOf(tg.ex) : null; if (!e || e.t !== 'gym' || /Mobilité|Cardio/.test(e.cat || '')) return null;
  const t = String(tg.note || '');
  if (/facile|l[ée]g[eè]re?\b/i.test(t)) return 6;
  if (/Haltérophilie|Pliométrie/.test(e.cat) || /explosi|le plus (fort|vite|loin|haut)/i.test(t)) return 7;
  if (/Prévention/.test(e.cat)) return 6;
  if (e.cat === 'Tronc' || unitOf(tg) === 's') return 7;
  return 8;
}
const effGoal = (tg, n = 0) => effTarget(tg, n) ?? effDefault(tg);
// RIR pour les répétitions (répétitions en réserve), RPE pour les exercices en secondes.
const effMode = it => unitOf(it.tg || it) === 'reps' ? 'rir' : 'rpe';
// La charge visée : le % de ton max, sinon l'effort visé et les répétitions, sinon ta dernière charge.
function suggestKg(tg, gym, side = '') {
  if (unitOf(tg) !== 'reps' && !tg.pct) return null;
  const rm = rmOf(tg.ex, side, gym);
  if (rm && +tg.pct > 0) return r25(rm.kg * +tg.pct / 100);
  const t = effGoal(tg); if (rm && t && +tg.reps > 0) return r25(rm.kg * pctFor(+tg.reps, t));
  return null;
}
function lastText(id) {
  const h = exHistory(id)[0]; if (!h) return '';
  const it = h.it;
  if (it.sets) { const u = unitOf(it), su = u === 's' ? ' s' : u === 'm' ? ' m' : '';
    return `Dernière fois (${fmtDM(h.date)}) : ${it.sets.slice(0, 6).map(x => (+x.kg ? kgTxt(+x.kg) + ' × ' + (x.reps ?? '') + su : (x.reps ?? '') + (su || ' répét.')) + (x.side ? ' ' + x.side : '')).join(', ')}`; }
  if (it.reps) { const t = it.reps.filter(r => +r.t > 0); return t.length ? `Dernière fois (${fmtDM(h.date)}) : ${t.slice(0, 6).map(r => r.dist + ' m en ' + fx(+r.t, 2)).join(', ')}` : ''; }
  return '';
}

/* ---------- le temps visé de chaque sprint (repris de TNR Athletics v220) ---------- */
// v(t) = Vmax·(1 − e^(−t/τ)), τ = 1,2 s (Furusawa 1927 ; Samozino 2016), calé sur ton record du 60 m moins 0,15 s de réaction.
const SPR_TAU = 1.2, SPR_RT = .15, RESISTED = /^(sled|bandres|heavysled)$/;
const sprNum = v => { const x = parseFloat(String(v ?? '').replace(/[″"]/g, '.').replace(',', '.')); return x > 0 ? x : null; };
function sprModel() {
  const sp = D.profile?.sprinter || {}, t60 = sprNum(sp.pb60) || 7.6, t100 = sprNum(sp.pb100);
  const a = Math.max(5.5, t60 - SPR_RT), f = t => t - SPR_TAU * (1 - Math.exp(-t / SPR_TAU)), vmax = 60 / f(a);
  const tAt = d => { let lo = 0, hi = 40; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (vmax * f(m) < d) lo = m; else hi = m; } return (lo + hi) / 2; };
  const b100 = t100 ? Math.max(t100 - SPR_RT, tAt(100)) : tAt(100) + .35;
  return {vmax, t: d => d <= 60 ? tAt(d) : d <= 100 ? a + (b100 - a) * (d - 60) / 40 : b100 * Math.pow(d / 100, 1.08)};
}
function sprBest(d, fly) {
  let b = null;
  for (const l of logs()) for (const it of l.items || []) {
    if (!it.reps || !Array.isArray(it.reps) || it.res || RESISTED.test(it.ex) || it.ex === 'tempo') continue;
    const f = it.start === 'fly' || it.ex === 'fly' || +it.run > 0; if (f !== !!fly) continue;
    for (const r of it.reps) if (+r.dist === d && +r.t > 0 && (!b || +r.t < b)) b = +r.t;
  }
  return b;
}
function runAim1(tg, d) {
  const pct = +tg.pct || 0; d = +d;
  if (!pct || !d || tg.res || RESISTED.test(tg.ex) || exOf(tg.ex).u === 'min') return null;
  const fly = tg.start === 'fly' || tg.ex === 'fly', Mo = sprModel();
  let best = fly ? d / Mo.vmax : Mo.t(d);
  const rec = sprBest(d, fly); if (rec && rec < best && rec > best * .9) best = rec;
  return best / (Math.min(100, pct) / 100);
}
function shoeDefault(it) {
  if (it.shoe) return it.shoe;
  for (const l of logs()) for (const x of l.items || []) if (x.ex === it.ex && x.shoe) return x.shoe;
  const e = exOf(it.ex); return e.cat === 'Tempo' || /tempo|footing/i.test(e.n) || (+it.pct && +it.pct < 80) ? 'run' : 'spikes';
}

/* ---------- ce qu'il faut faire, en une ligne : 3 × 2 · 115 kg (86 %) · récup 2'00 ---------- */
const restTxt = s => s == null || s === '' ? '' : +s === 0 ? '0' : +s < 60 ? +s + ' s' : Math.floor(+s / 60) + '\'' + (+s % 60 ? String(+s % 60).padStart(2, '0') : '');
function itemLine(it, gym, nxt) {
  const e = exOf(it.ex), u = unitOf(it), P = [];
  if (e.t === 'track') {
    if (it.seq) P.push(`${it.blocks || 1} × (${it.seq.join(' + ')} m)`); else if (it.min) P.push(it.min + ' min'); else P.push(`${it.reps || 1} × ${it.dist || '?'} m`);
    if (it.pct) P.push(it.pct + ' %'); if (it.start === 'fly') P.push('lancé'); else if (it.start === 'blocks') P.push('dans les blocs');
    if (it.res === 'band') P.push('retenu' + (it.rpct ? ' ' + it.rpct + ' %' : '')); if (it.res === 'sled' && it.kg) P.push('traîneau ' + it.kg + ' kg');
  } else if (it.min && !it.sets) P.push(it.min + ' min');
  else {
    P.push(`${it.sets || 1} × ${it.reps || '?'}${u === 's' ? ' s' : u === 'm' ? ' m' : ''}${isUni(it) ? ' par côté' : ''}`);
    const kg = suggestKg(it, gym); if (kg) P.push(kgTxt(kg) + ' kg' + (it.pct ? ' (' + it.pct + ' %)' : '')); else if (it.pct) P.push(it.pct + ' %');
    const t = effGoal(it); if (t != null && !it.pct) P.push(effMode(it) === 'rir' ? Math.max(0, 10 - t) + ' en réserve' : 'RPE ' + fx(t, t % 1 ? 1 : 0));
  }
  // En contraste (l'exercice suivant est « lié ») : la récup est le temps avant l'exercice suivant, pas une vraie pause.
  if (it.rest) P.push(nxt?.link ? restTxt(it.rest) + ' puis ' + exName(nxt.ex).toLowerCase() : 'récup ' + restTxt(it.rest)); if (it.tempo && e.t !== 'track') P.push('tempo ' + it.tempo.join('-'));
  return P.join(' · ');
}

/* ---------- la page Séance ---------- */
function terSeance() {
  if (!D.rd.logs || !D.rd.plans) return '<div class="card"><p class="t">Chargement…</p></div>';
  const ses = daySessions(TODAY), bad = guard().filter(x => x.lvl === 'bad');
  let out = `<h1 class="title">Séance</h1><p class="sub">${cap(fmtDay(TODAY))}</p>`;
  if (LIVE) out += card('', `<div class="hstack"><span class="accc">${ic('timer').replace('<svg', '<svg style="width:26px;height:26px"')}</span><div class="grow"><b class="mid">Séance en cours</b><p class="small muted" style="margin:2px 0 0">${esc(LIVE.name)} · <span data-lchrono>${liveChrono()}</span></p></div></div><div class="btns"><button type="button" class="btn" data-act="liveOpen">Reprendre</button></div>`, {cls: 'acc'});
  if (bad.length) out += card('Garde-fou', `<ul class="pts">${bad.map(g => `<li class="bad"><b>${esc(g.t)}</b> ${esc(g.s)}</li>`).join('')}</ul>`, {cls: 'alert'});
  if (!ses.length) {
    let nx = null; for (let i = 1; i < 21 && !nx; i++) { const k = addDays(TODAY, i), s = daySessions(k); if (s.length) nx = {k, s}; }
    out += card('Aujourd\'hui', `<p class="mid" style="margin:0">Pas de séance prévue.</p><p class="small muted" style="margin:6px 0 0">${wdOf(TODAY) === 2 ? 'Ton cours collectif compte comme une activité.' : 'Récupération : marche, mobilité douce, pas de sprint.'}</p>
      ${nx ? `<div class="list" style="margin:12px 0 0">${nx.s.map(s => rowBtn('dayOpen', s.kind === 'track' ? 'bolt' : 'watch', esc((s.kind === 'track' ? 'Piste · ' : 'Muscu · ') + nmClean(s.p.name)), cap(fmtDay(nx.k)), '', nx.k)).join('')}</div>` : ''}`);
  }
  for (const s of ses) out += s.done ? doneCard(s) : sessionCard(s);
  for (const l of logsOn(TODAY).filter(l => !ses.some(s => s.done === l))) out += doneCard({kind: l.kind, p: planById(l.plan) || {name: l.name}, done: l});
  out += coachBlock('T', {title: 'Le coach terrain'});
  return out + backBlocks('T');
}
function doneCard(s) {
  const l = s.done;
  return card(`${s.kind === 'track' ? 'Piste' : s.kind === 'gym' ? 'Muscu' : 'Séance'} · faite`, `<div class="hstack">${vdot('done')}<b class="mid grow">${esc(nmClean(l.name || s.p?.name))}</b></div>
    <div class="st3" style="margin-top:10px">${stat(l.rpe ?? '–', '/10', 'RPE')}${stat(l.min ? minTxt(+l.min) : '–', '', 'durée')}${l.kind === 'track' ? stat(fx(l.sprintM || 0), 'm', 'rapides') : stat(fx((l.tonnage || 0) / 1000, 1), 't', 'tonnage')}</div>
    <div class="btns"><button type="button" class="btn ghost sm" data-act="logOpen" data-arg="${esc(l.id)}">Voir le détail</button></div>`, {cls: 'okc'});
}
function sessionCard(s) {
  const kind = s.kind, p = s.p, dec = decide(TODAY), rec = dec.v === 'rest' ? 'flash' : (dec.v === 'none' || dec.v === 'done' ? 'full' : dec.v);
  const v = chosenVer(TODAY, kind) || rec, pv = sessVer(p, v), gym = gymOf(p), wp = weekPlan(), fast = planFast(pv), iv = SVER.findIndex(x => x[0] === v);
  const others = wp.total - (kind === 'track' ? planFast(sessVer(p, verFor(TODAY, 'track'))) : 0);
  const warmN = (p.warm?.sel || []).length;
  return card(`${kind === 'track' ? 'Piste' : 'Muscu'}${gym ? ' · ' + esc(gymName(gym)) : ''}${D.app?.gymDist?.[gym] ? ' · ' + esc(D.app.gymDist[gym]) : ''}`, `
    <p class="mid" style="margin:0">${esc(p.name || '')}</p>${p.title || p.desc ? `<p class="small muted" style="margin:4px 0 0">${esc(p.title || p.desc)}</p>` : ''}
    <div class="seg vseg" data-noswipe role="group" aria-label="Version de la séance" style="margin-top:12px"><span class="thumb" style="width:calc((100% - 6px)/3);transform:translateX(${iv * 100}%)"></span>
      ${SVER.map(([id, n], i) => `<button type="button" data-act="ver" data-arg="${kind}|${id}" aria-pressed="${id === v}">${n}${id === rec ? '<span class="rec">conseillée</span>' : ''}</button>`).join('')}</div>
    <p class="small muted" style="margin:8px 0 0">${v === rec ? 'Conseillée' : 'Tu as choisi'} : ${esc(VNAME[v].toLowerCase())}. Pourquoi : ${esc(dec.why.join(' · '))}.</p>
    <div class="st3" style="margin-top:12px">${stat('≈ ' + estMin(pv), 'min', 'durée')}${stat((pv.items || []).length, '', 'exercices')}${kind === 'track' ? stat(fx(fast), 'm', 'rapides') : stat(warmN, '', 'échauffement')}</div>
    ${kind === 'track' ? `<div style="margin-top:10px">${barLine(others + fast, Math.max(wp.b, others + fast) * 1.08, {mk: wp.b, label: 'Budget vitesse'})}<div class="barl"><span>semaine avec cette séance : ${fx(others + fast)} m</span><span>budget ${fx(wp.b)} m</span></div></div>` : ''}
    ${pv.ban?.length ? `<ul class="pts" style="margin-top:12px">${pv.ban.map(b => `<li class="fix">${esc(b.to ? `${exName(b.ex)} remplacé par ${exName(b.to).toLowerCase()}` : b.cap ? `${exName(b.ex)} : 80 % au plus, départ debout` : `${exName(b.ex)} retiré`)} (${esc(b.why)})</li>`).join('')}</ul>` : ''}
    <div class="list" style="margin:12px 0 0">${(pv.items || []).map((it, k, A) => rowBtn('exVid', null, esc(exName(it.ex)) + (it.link ? ' <small class="pill" style="height:22px;font-size:12px;margin-left:4px;vertical-align:2px">en contraste</small>' : ''), esc(itemLine(it, gym, A[k + 1])), '', it.ex)).join('')}</div>
    ${LIVE && LIVE.kind === kind ? '' : `<div class="btns"><button type="button" class="btn" data-act="liveStart" data-arg="${kind}">${ic('play')}Commencer la séance</button></div>`}`, {cls: 'acc'});
}
ACT.ver = el => {
  const [kind, v] = el.dataset.arg.split('|'), seg = el.closest('.seg'), i = SVER.findIndex(x => x[0] === v);
  if (seg) { const t = seg.querySelector('.thumb'); if (t) t.style.transform = `translateX(${i * 100}%)`; $$('button', seg).forEach(b => b.setAttribute('aria-pressed', String(b === el))); }
  hap('tick');
  setTimeout(() => dbSet('settings/app', {...D.app, sver: {...(D.app?.sver || {}), [TODAY + '|' + kind]: v}}), RM.matches ? 0 : 240);
};
// La vidéo de l'exercice (une vraie vidéo YouTube précise pour chaque exercice, comme TNR Athletics).
ACT.exVid = el => {
  const id = el.dataset.arg, e = exOf(id);
  openSheet({title: e.n, render: () => `${e.vid ? `<div class="yt"><iframe src="https://www.youtube-nocookie.com/embed/${esc(e.vid)}?rel=0&playsinline=1" title="${esc(e.n)}" allow="encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>
      <p class="small"><a href="https://www.youtube.com/watch?v=${esc(e.vid)}" target="_blank" rel="noopener">Ouvrir dans YouTube</a></p>` : '<p class="small dim">Pas encore de vidéo pour cet exercice.</p>'}
    <p class="small muted">${esc([e.cat, e.eq].filter(Boolean).join(' · '))}</p>${lastText(id) ? `<p class="small">${esc(lastText(id))}</p>` : ''}`});
};
ACT.logOpen = el => {
  const l = D.logs[el.dataset.arg]; if (!l) return;
  openSheet({title: l.name || 'Séance', render: () => `<p class="small muted" style="margin:0 0 10px">${cap(fmtDay(l.date))} · RPE ${l.rpe ?? '–'} · ${l.min ? minTxt(+l.min) : '–'}${l.gym ? ' · ' + esc(gymName(l.gym)) : ''}</p>
    <div class="list">${(l.items || []).map(it => `<div class="row"><span class="tx"><b>${esc(exName(it.ex))}</b><span>${esc(it.sets ? it.sets.map(x => (+x.kg ? kgTxt(+x.kg) + ' × ' : '') + x.reps + (x.side ? ' ' + x.side : '') + (x.rpe != null ? ' @' + fx(x.rpe, x.rpe % 1 ? 1 : 0) : '')).join(', ') : (it.reps || []).map(r => r.dist + ' m' + (+r.t ? ' ' + fx(+r.t, 2) + ' s' : '')).join(', '))}</span></span></div>`).join('')}</div>
    ${l.note ? `<p class="small">${esc(l.note)}</p>` : ''}`});
};

/* ---------- la séance en direct : grosses cases, la cible en gris, un toucher valide, la récup part toute seule ---------- */
let LIVE = store.get('live', null);
if (LIVE && LIVE.date < addDays(TODAY, -1)) LIVE = null;
const liveSave = () => store.set('live', LIVE);
const liveChrono = () => { if (!LIVE?.start) return '0:00'; const s = Math.max(0, Math.floor((Date.now() - Date.parse(LIVE.start)) / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
function liveItem(it, gym) {
  const e = exOf(it.ex);
  if (e.t === 'test') return null;
  if (it.seq) return {ex: it.ex, tg: it, reps: Array.from({length: it.blocks || 1}).flatMap((_, b) => it.seq.map(d => ({dist: d, blk: b + 1, t: '', rpe: '', done: false}))), shoe: shoeDefault(it)};
  if (e.t === 'track') return {ex: it.ex, tg: it, reps: Array.from({length: it.min ? 1 : it.reps || 1}, () => ({dist: it.dist || '', t: '', rpe: '', done: false})), shoe: shoeDefault(it)};
  const hs = exHistory(it.ex)[0]?.it.sets || [], lastKg = j => { const x = hs[j] || hs.at(-1); return x && +x.kg > 0 ? +x.kg : ''; };
  const mk = (side, j) => ({kg: '', reps: '', eff: '', done: false, ph: suggestKg(it, gym, side ? '' : '') || lastKg(j), ...(side ? {side} : {})});
  return {ex: it.ex, tg: it, u: unitOf(it), ...(it.ct ? {ct: it.ct} : {}), sets: Array.from({length: it.sets || 1}, (_, n) => isUni(it) ? [mk('D', 2 * n), mk('G', 2 * n + 1)] : [mk('', n)]).flat()};
}
ACT.liveStart = el => {
  const kind = el.dataset.arg, s = daySessions(TODAY).find(x => x.kind === kind && !x.done); if (!s) return;
  if (LIVE) { ACT.liveOpen(); return; }
  const v = verFor(TODAY, kind) === 'rest' ? 'flash' : verFor(TODAY, kind), p = sessVer(s.p, v), gym = gymOf(s.p);
  LIVE = {id: uid(), plan: s.p.id, name: s.p.name, kind, ver: v, gym, date: TODAY, start: nowISO(), items: (p.items || []).map(it => liveItem(it, gym)).filter(Boolean),
    warm: p.warm || null, cool: p.cool || null, warmOk: {}, note: '', open: true};
  if (!D.app?.sver?.[TODAY + '|' + kind]) dbSet('settings/app', {...D.app, sver: {...(D.app?.sver || {}), [TODAY + '|' + kind]: v}});
  liveSave(); hap('ok'); liveShow();
};
ACT.liveOpen = () => { if (!LIVE) return; LIVE.open = true; liveSave(); liveShow(); };
// Réduire : depuis le bouton (on retire aussi l'étape d'historique) ou depuis le bouton retour du téléphone (b-core).
ACT.liveMin = el => { if (!LIVE) return; LIVE.open = false; liveSave(); liveHide(); if (el) liveBack(); };
const liveBack = () => { try { if (history.state?.live) { IGNORE_POP++; history.back(); } } catch (e) {} };
function liveShow() {
  let el = $('#live'); if (!el) { el = document.createElement('div'); el.id = 'live'; el.className = 'live'; document.body.appendChild(el); }
  el.hidden = false; LIVE_R = liveTick; wakeOn(); wuLoad(); liveDraw();
  if (!RM.matches) { el.animate([{transform: 'translateY(40px)', opacity: 0}, {transform: 'none', opacity: 1}], {duration: 260, easing: 'cubic-bezier(.2,.8,.3,1)'}); }
  try { history.pushState({live: 1}, ''); } catch (e) {}
  $('#livepill')?.remove();
}
function liveHide() {
  const el = $('#live'); if (el) el.hidden = true; LIVE_R = null;
  if (LIVE) pillDraw(); else { $('#livepill')?.remove(); wakeOff(); }
  dirty();
}
// Réduite, la séance reste en bas de l'écran : un toucher la rouvre.
function pillDraw() {
  let p = $('#livepill'); if (!p) { p = document.createElement('button'); p.id = 'livepill'; p.type = 'button'; p.dataset.act = 'liveOpen'; document.body.appendChild(p); }
  p.innerHTML = `${ic('timer')}<span>Séance en cours · <b data-lchrono>${liveChrono()}</b></span>${LIVE?.rest ? `<span class="pr" data-lrest>${restLeft()}</span>` : ''}`;
}
const LV = {focus: false};
// L'exercice à faire maintenant : le premier pas fini ; en contraste (squat puis saut), on alterne les deux série par série.
function liveCur() {
  const L = LIVE.items, rows = it => it.sets || it.reps, left = it => rows(it).some(x => !x.done), nd = it => rows(it).filter(x => x.done).length;
  const c = L.findIndex(left); if (c < 0) return -1;
  const nx = L[c + 1];
  return nx?.tg.link && left(nx) && nd(L[c]) > nd(nx) ? c + 1 : c;
}
function liveDraw() {
  const el = $('#live'); if (!el || !LIVE) return;
  const a = document.activeElement; if (a && el.contains(a) && a.matches('input,textarea')) { LV.pending = true; return; }
  const top = el.querySelector('.lb')?.scrollTop || 0;
  const all = LIVE.items.reduce((s, it) => s + (it.sets || it.reps).length, 0), done = LIVE.items.reduce((s, it) => s + (it.sets || it.reps).filter(x => x.done).length, 0);
  const cur = liveCur();
  el.innerHTML = `<div class="lh"><button type="button" class="ibtn" data-act="liveMin" aria-label="Réduire la séance">${ic('down')}</button>
      <div class="lt"><b>${esc(LIVE.name)}</b><span>${esc(VNAME[LIVE.ver] || '')} · <span data-lchrono>${liveChrono()}</span> · ${done}/${all} séries</span></div>
      <button type="button" class="btn sm" data-act="liveEnd">Terminer</button></div>
    <div class="lb">${warmCard()}${LIVE.items.map((it, i) => excCard(it, i, i === cur)).join('')}${coolCard()}
      <div class="btns" style="margin-bottom:24px"><button type="button" class="btn" data-act="liveEnd">Terminer la séance</button></div></div>
    ${LIVE.rest ? timerHtml() : ''}`;
  const lb = el.querySelector('.lb'); lb.scrollTop = top;
  LV.pending = false;
}
document.addEventListener('focusout', e => { if (LV.pending && $('#live')?.contains(e.target)) setTimeout(() => { if (!$('#live')?.contains(document.activeElement)) liveDraw(); }, 60); });
function warmCard() {
  const sel = LIVE.warm?.sel || []; if (!sel.length) return '';
  const ok = LIVE.warmOk || {}, n = sel.filter(id => ok[id]).length, open = LIVE.warmOpen ?? n < sel.length;
  return `<div class="exc${n === sel.length ? ' done' : ''}"><button type="button" class="hstack" data-act="warmToggle" style="width:100%;text-align:left"><div class="grow"><div class="en">Échauffement</div><div class="ec">${n}/${sel.length} · environ ${Math.round(sum(sel.map(id => WU?.W?.[id]?.[3] || 1)))} min</div></div><span class="dim">${ic(open ? 'down' : 'chev').replace('<svg', '<svg style="width:20px;height:20px"')}</span></button>
    ${open ? `<div style="margin-top:8px">${sel.map(id => { const w = WU?.W?.[id]; return `<button type="button" class="todo${ok[id] ? ' on' : ''}" data-act="warmOk" data-arg="${esc(id)}"><span class="chk${ok[id] ? ' on' : ''}">${ic('check')}</span><span class="tx">${esc(w?.[0] || exName(id))}<span class="small muted" style="display:block">${esc(w?.[2] || '')}</span></span></button>`; }).join('')}</div>` : ''}</div>`;
}
function coolCard() {
  const sel = LIVE.cool?.sel || []; if (!sel.length) return '';
  return `<div class="exc"><div class="en">Retour au calme</div><div class="ec">${LIVE.cool.min ? LIVE.cool.min + ' min · ' : ''}${sel.map(id => esc(WU?.R?.[id]?.[0] || WU?.W?.[id]?.[0] || exName(id))).join(', ')}</div>
    ${sel.map(id => WU?.R?.[id] ? `<p class="small muted" style="margin:6px 0 0">${esc(WU.R[id][4])}</p>` : '').join('')}</div>`;
}
ACT.warmToggle = () => { LIVE.warmOpen = !(LIVE.warmOpen ?? true); liveSave(); liveDraw(); };
ACT.warmOk = el => { const id = el.dataset.arg; LIVE.warmOk = {...LIVE.warmOk, [id]: !LIVE.warmOk?.[id]}; hap('tick'); const sel = LIVE.warm.sel; if (sel.every(x => LIVE.warmOk[x])) LIVE.warmOpen = false; liveSave(); liveDraw(); };
function excCard(it, i, cur) {
  const e = exOf(it.ex), tg = it.tg, isT = !!it.reps, rows = it.sets || it.reps, done = rows.every(x => x.done);
  const aim = isT ? [...new Set(it.reps.map(r => +r.dist).filter(Boolean))].map(d => { const v = runAim1(tg, d); return v ? `${d} m en ${fx(v, 2)} s` : ''; }).filter(Boolean).join(' · ') : '';
  // Poids du corps (sauts, gainage…) : la 1re colonne est un lest éventuel, pas une charge à taper.
  const bw = ['pc', 'reps'].includes(e.u), em = isT ? 'rpe' : effMode(it), cols = isT ? ['m', 'temps', 'RPE'] : [bw ? 'lest' : 'kg', it.u === 's' ? 'secondes' : it.u === 'm' ? 'mètres' : 'répét.', em === 'rir' ? 'en réserve' : 'RPE'];
  let lastBlk = 0;
  const rowH = (x, j) => {
    const blk = isT && x.blk && x.blk !== lastBlk ? (lastBlk = x.blk, it.tg.blocks > 1 ? `<p class="tiny dim" style="margin:${j ? 6 : 0}px 0 -2px">Série ${x.blk}</p>` : '') : '';
    const t = !isT ? effGoal(tg, Math.floor(j / (x.side ? 2 : 1))) : null, effPh = t == null ? (em === 'rir' ? 'RIR' : 'RPE') : fx(em === 'rir' ? Math.max(0, 10 - t) : t, 0);
    const a = isT ? [['dist', x.dist, 'm', 'numeric'], ['t', x.t, runAim1(tg, x.dist) ? fx(runAim1(tg, x.dist), 2) : 's', 'decimal'], ['rpe', x.rpe, 'RPE', 'decimal']]
      : [['kg', x.kg, x.ph !== '' && x.ph != null ? kgTxt(+x.ph) : bw ? 'PDC' : 'kg', 'decimal'], ['reps', x.reps, String(tg.reps ?? ''), 'numeric'], ['eff', x.eff, effPh, 'decimal']];
    return blk + `<div class="set${x.done ? ' done' : ''}"><span class="sn">${isT ? j + 1 : x.side ? (Math.floor(j / 2) + 1) + x.side : j + 1}</span>
      ${a.map(([f, v, ph, im]) => `<input inputmode="${im}" enterkeyhint="done" data-lv="${i}.${j}.${f}" value="${esc(v ?? '')}" placeholder="${esc(ph)}" aria-label="${esc(f)} série ${j + 1}">`).join('')}
      <button type="button" class="ok" data-act="setOk" data-arg="${i}.${j}" aria-label="${x.done ? 'Série faite, toucher pour annuler' : 'Valider la série'}" aria-pressed="${x.done}">${ic('check')}</button></div>`;
  };
  const link = tg.link ? '<span class="pill" style="height:22px;font-size:12px;margin-left:6px">en contraste</span>' : '';
  return `<div class="exc${cur ? ' cur' : ''}${done ? ' done' : ''}" id="exc-${i}"><div class="hstack"><div class="grow"><div class="en">${esc(e.n)}${link}</div><div class="ec">${esc(itemLine(tg, LIVE.gym, LIVE.items[i + 1]?.tg))}</div></div>
      ${e.vid ? `<button type="button" class="ibtn" data-act="exVid" data-arg="${esc(it.ex)}" aria-label="Vidéo : ${esc(e.n)}">${ic('play')}</button>` : ''}</div>
    ${tg.note ? `<p class="small muted" style="margin:8px 0 0">${esc(tg.note)}</p>` : ''}
    ${aim ? `<p class="tiny dim" style="margin:6px 0 0">Temps visé à ${tg.pct} % : ${esc(aim)}</p>` : ''}
    ${isT ? `<div class="chips" style="margin-top:8px">${SHOES.map(([v, l]) => `<button type="button" class="chip sm" data-act="shoe" data-arg="${i}|${v}" aria-pressed="${it.shoe === v}">${l}</button>`).join('')}</div>` : ''}
    ${lastText(it.ex) ? `<p class="tiny dim" style="margin:6px 0 0">${esc(lastText(it.ex))}</p>` : ''}
    <div class="sets">${rows.map(rowH).join('')}<div class="set cap"><span></span>${cols.map(c => `<span>${c}</span>`).join('')}<span></span></div></div>
    ${stopHint(it)}</div>`;
}
// Série bien plus dure que prévu : on s'arrête là (règle des 20 % de perte de vitesse : même force, moins de fatigue).
function stopHint(it) {
  if (!it.sets || it.u !== 'reps') return '';
  const d = it.sets.filter(x => x.done), last = d.at(-1); if (!last || it.sets.every(x => x.done)) return '';
  const t = effGoal(it.tg), got = last.eff !== '' && last.eff != null ? (effMode(it) === 'rir' ? 10 - +last.eff : +last.eff) : null;
  if (t == null || got == null || got < t + 1.5) return '';
  return `<p class="small fix" style="margin:10px 0 0">Série plus dure que prévu (${fx(got, 1)} pour ${fx(t, 1)} visé). Arrête l'exercice ici : au-delà, la fatigue monte plus vite que la force. ${rel(false, 'estimé')}</p>`;
}
ACT.shoe = el => { const [i, v] = el.dataset.arg.split('|'); LIVE.items[+i].shoe = v; liveSave(); liveDraw(); };
document.addEventListener('input', e => {
  const t = e.target.closest?.('[data-lv]'); if (!t || !LIVE) return;
  const [i, j, f] = t.dataset.lv.split('.'), it = LIVE.items[+i], x = (it.sets || it.reps)[+j]; if (!x) return;
  x[f] = t.value.replace(',', '.'); liveSave();
});
ACT.setOk = el => {
  const [i, j] = el.dataset.arg.split('.').map(Number), it = LIVE.items[i], rows = it.sets || it.reps, x = rows[j]; if (!x) return;
  const inp = f => $(`#live [data-lv="${i}.${j}.${f}"]`)?.value;
  if (x.done) { x.done = false; if (LIVE.rest?.i === i && LIVE.rest?.j === j) LIVE.rest = null; liveSave(); liveDraw(); return; }
  if (it.sets) {
    x.kg = inp('kg') || x.kg || (x.ph !== '' && x.ph != null ? String(x.ph) : '');
    x.reps = inp('reps') || x.reps || String(it.tg.reps ?? '');
    const ev = inp('eff') || x.eff; if (ev) x.eff = ev; else { const t = effGoal(it.tg, Math.floor(j / (x.side ? 2 : 1))); if (t != null) { x.eff = String(effMode(it) === 'rir' ? Math.max(0, 10 - t) : t); x.effAuto = true; } }
  } else { x.t = inp('t') || x.t; x.rpe = inp('rpe') || x.rpe; x.dist = inp('dist') || x.dist; }
  x.done = true; x.at = nowISO(); hap('ok');
  // La récup du plan démarre toute seule : rien à taper. Pas de récup entre le côté droit et le côté gauche.
  const next = rows.findIndex((y, k) => k > j && !y.done), sideFirst = x.side === 'D' && rows[j + 1]?.side === 'G' && !rows[j + 1].done;
  const n = it.sets ? Math.floor(j / (x.side ? 2 : 1)) : j, R = Array.isArray(it.tg.rests) && it.tg.rests.length ? it.tg.rests[Math.min(n, it.tg.rests.length - 1)] : it.tg.rest;
  let sec = +R || (it.reps ? 120 : 90);
  if (it.reps && it.tg.blocks > 1 && rows[j + 1] && rows[j + 1].blk !== x.blk && +it.tg.brest) sec = +it.tg.brest;
  const lastOfAll = !LIVE.items.some((y, k) => (y.sets || y.reps).some((z, m) => !z.done && !(k === i && m === j)));
  if (!sideFirst && !lastOfAll) LIVE.rest = {end: Date.now() + sec * 1000, total: sec, i, j}; else if (lastOfAll) LIVE.rest = null;
  liveSave(); liveDraw();
  const nc = liveCur();
  if (nc >= 0 && nc !== i) { const nx = $(`#exc-${nc}`); if (nx) setTimeout(() => scrollToEl(nx, 'start'), 120); }
  if (lastOfAll) setTimeout(() => toast('Tout est validé : termine la séance quand tu veux'), 300);
};
/* ---------- le minuteur de récup : l'heure réelle, il tient même si l'écran se verrouille ---------- */
const restLeft = () => { if (!LIVE?.rest) return ''; const s = Math.ceil((LIVE.rest.end - Date.now()) / 1000); return s > 0 ? (s >= 60 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : s + ' s') : 'Go'; };
function timerHtml() {
  const R = LIVE.rest, left = Math.max(0, (R.end - Date.now()) / 1000), f = clamp(left / R.total, 0, 1);
  return `<div class="timer${left <= 0 ? ' end' : ''}" role="timer" aria-live="off"><b class="num" data-lrest>${restLeft()}</b><div class="grow"><div class="tb"><i data-lbar style="transform:scaleX(${f.toFixed(3)})"></i></div><p class="tiny dim" style="margin:6px 0 0">${left <= 0 ? 'C\'est reparti' : 'Récup · ' + restTxt(R.total)}</p></div>
    <button type="button" class="btn ghost sm" data-act="restAdd" data-arg="-15" aria-label="15 secondes de moins">−15</button><button type="button" class="btn ghost sm" data-act="restAdd" data-arg="15" aria-label="15 secondes de plus">+15</button><button type="button" class="btn ghost sm" data-act="restSkip" aria-label="Arrêter la récup">${ic('x')}</button></div>`;
}
ACT.restAdd = el => { if (!LIVE?.rest) return; const d = +el.dataset.arg; LIVE.rest.end += d * 1000; LIVE.rest.total = Math.max(5, LIVE.rest.total + d); LIVE.rest.rang = false; liveSave(); liveDraw(); };
ACT.restSkip = () => { if (!LIVE) return; LIVE.rest = null; liveSave(); liveDraw(); };
function liveTick() {
  if (!LIVE) return;
  $$('[data-lchrono]').forEach(x => { x.textContent = liveChrono(); });
  if (LIVE.rest) {
    const R = LIVE.rest, left = (R.end - Date.now()) / 1000;
    $$('[data-lrest]').forEach(x => { x.textContent = restLeft(); });
    const b = $('[data-lbar]'); if (b) b.style.transform = `scaleX(${clamp(left / R.total, 0, 1).toFixed(3)})`;
    if (left <= 0 && !R.rang) { R.rang = true; hap('done'); liveSave(); if ($('#live') && !$('#live').hidden) liveDraw(); }
    if (left < -20) { LIVE.rest = null; liveSave(); if ($('#live') && !$('#live').hidden) liveDraw(); }
  }
  if ($('#livepill')) pillDraw();
}
setInterval(() => { if (LIVE) liveTick(); }, 250);

/* ---------- fin de séance : RPE calculé des séries (les plus dures comptent plus, Day 2004), durée du chrono ---------- */
const FIN = {};
function finCalc() {
  const sr = LIVE.items.flatMap(it => (it.sets || it.reps).filter(x => x.done).map(x => it.sets ? (x.eff !== '' && x.eff != null ? (effMode(it) === 'rir' ? 10 - +x.eff : +x.eff) : null) : (x.rpe !== '' && x.rpe != null ? +x.rpe : null))).filter(v => v != null && !isNaN(v));
  const s = sr.slice().sort((a, b) => b - a), mAll = mean(sr), mTop = mean(s.slice(0, Math.max(1, Math.ceil(s.length / 3))));
  const open = Math.round((Date.now() - Date.parse(LIVE.start)) / 60000), est = estMin(planById(LIVE.plan) || {items: []}) || 90;
  return {auto: sr.length ? clamp(Math.round(.4 * mAll + .6 * mTop), 1, 10) : null, n: sr.length, min: open >= 1 && open <= 240 ? open : est, chrono: open >= 1 && open <= 240};
}
ACT.liveEnd = () => {
  if (!LIVE) return;
  const c = finCalc(); FIN.rpe = FIN.rpe ?? c.auto ?? 7; FIN.min = c.min; FIN.c = c;
  openSheet({title: 'Fin de séance', render: () => `<div class="st2">${stat(FIN.min, 'min', FIN.c.chrono ? 'ton chrono' : 'estimée')}${stat(FIN.rpe, '/10', FIN.c.auto ? 'RPE calculé de tes ' + FIN.c.n + ' séries' : 'RPE')}</div>
      <p class="lbl">Effort de la séance (RPE)</p><div class="p10 r10" role="group" aria-label="RPE de la séance">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(x => `<button type="button" data-act="finRpe" data-arg="${x}" aria-pressed="${FIN.rpe === x}"${FIN.rpe === x ? ' style="background:var(--acc)"' : ''}>${x}</button>`).join('')}</div>
      <p class="lbl">Durée</p><div class="hstack"><button type="button" class="btn ghost sm" data-act="finMin" data-arg="-5">−5</button><b class="mid grow center">${minTxt(FIN.min)}</b><button type="button" class="btn ghost sm" data-act="finMin" data-arg="5">+5</button></div>
      ${LIVE.kind === 'gym' ? `<p class="lbl">Salle</p><div class="chips">${GYMS.map(([g, n]) => `<button type="button" class="chip" data-act="finGym" data-arg="${g}" aria-pressed="${LIVE.gym === g}">${esc(n)}</button>`).join('')}</div>` : ''}
      <p class="lbl">Note</p><textarea class="field" data-fin="note" rows="3" placeholder="Sensations, douleurs, consignes du coach…">${esc(LIVE.note || '')}</textarea>
      <div class="btns"><button type="button" class="btn" data-act="liveSave">Enregistrer la séance</button></div>
      <div class="btns"><button type="button" class="btn ghost" data-act="sheetClose">Continuer</button><button type="button" class="btn danger" data-act="liveDrop">Abandonner</button></div>`});
};
document.addEventListener('input', e => { const t = e.target.closest?.('[data-fin]'); if (t && LIVE) { LIVE.note = t.value; liveSave(); } });
ACT.finRpe = el => { FIN.rpe = +el.dataset.arg; hap('tick'); sheetRender(SH.at(-1)); };
ACT.finMin = el => { FIN.min = Math.max(5, FIN.min + +el.dataset.arg); sheetRender(SH.at(-1)); };
ACT.finGym = el => { LIVE.gym = LIVE.gym === el.dataset.arg ? null : el.dataset.arg; liveSave(); sheetRender(SH.at(-1)); };
ACT.liveDrop = () => {
  const keep = LIVE; LIVE = null; liveSave(); closeSheet({force: true}); liveHide(); setTimeout(liveBack, 80); dirty();
  toast('Séance abandonnée', {undo: () => { LIVE = keep; liveSave(); liveShow(); }});
};
ACT.liveSave = async () => {
  const L = LIVE; if (!L) return;
  const items = L.items.map(it => {
    if (it.reps) { const R = it.reps.filter(r => r.done); if (!R.length) return null; const tg = it.tg;
      return {ex: it.ex, pct: tg.pct || null, ...(tg.res ? {res: tg.res} : {}), ...(tg.res === 'sled' && +tg.kg ? {kg: +tg.kg} : {}), ...(tg.res === 'band' && +tg.rpct ? {rpct: +tg.rpct} : {}), ...(tg.rest ? {rest: tg.rest} : {}), ...(tg.start ? {start: tg.start} : {}), ...(it.shoe ? {shoe: it.shoe} : {}),
        reps: R.map(r => ({dist: +r.dist || 0, t: +r.t || null, ...(r.rpe !== '' && r.rpe != null && !isNaN(+r.rpe) ? {rpe: +r.rpe} : {})}))}; }
    const S = it.sets.filter(s => s.done); if (!S.length) return null;
    return {ex: it.ex, ...(it.u === 's' ? {u: 's'} : {}), ...(it.ct ? {ct: it.ct} : {}), sets: S.map(s => {
      const v = s.eff !== '' && s.eff != null && !isNaN(+s.eff) ? +s.eff : null, rir = effMode(it) === 'rir';
      return {kg: +s.kg || 0, reps: +s.reps || 0, ...(v == null ? {} : rir ? {rpe: 10 - v, rir: v} : {rpe: v}), ...(s.side ? {side: s.side} : {})}; })};
  }).filter(Boolean);
  if (!items.length) { toast('Valide au moins une série'); return; }
  const tonnage = items.reduce((s, it) => s + (it.u === 's' ? 0 : (it.sets || []).reduce((a, x) => a + x.kg * x.reps, 0)), 0);
  const sprintM = items.reduce((s, it) => s + (it.reps && SPRINT_CATS.includes(exOf(it.ex).cat) && (it.pct ?? 100) >= 90 ? it.reps.reduce((a, r) => a + (+r.dist || 0), 0) : 0), 0);
  const doc = {id: L.id, plan: L.plan, name: L.name, kind: L.kind, gym: L.gym || null, date: L.date, start: L.start, min: FIN.min, rpe: FIN.rpe, note: (L.note || '').trim(), items, shoes: null, cond: null, place: null, tonnage: Math.round(tonnage), sprintM, ver: L.ver};
  LIVE = null; liveSave(); FIN.rpe = null; closeSheet({force: true}); liveHide(); setTimeout(liveBack, 80); hap('done');
  await dbSet('training/' + doc.id, doc);
  await feedReload(doc.date);
  toast('Séance enregistrée');
};
// « Ma journée » se refait à partir de toutes les séances du jour (comme TNR Athletics).
async function feedReload(k) {
  const day = logsOn(k), m = {...(D.manual[k] || {})};
  const part = kind => { const L = day.filter(l => l.kind === kind && l.min), mins = L.reduce((s, l) => s + +l.min, 0); return L.length ? {min: mins, rpe: Math.round(L.reduce((s, l) => s + (+l.rpe || 0) * +l.min, 0) / mins)} : null; };
  const g = part('gym'), t = part('track');
  if (g) { m.gymRpe = g.rpe; m.gymMin = g.min; }
  if (t) { m.trackRpe = t.rpe; m.trackMin = t.min; const sp = day.filter(l => l.kind === 'track').reduce((s, l) => s + (l.sprintM || 0), 0); if (sp) m.sprintM = sp; }
  if (m.fromTraining && !g) { delete m.gymRpe; delete m.gymMin; }
  if (m.fromTraining && !t) { delete m.trackRpe; delete m.trackMin; delete m.sprintM; }
  m.date = k; m.fromTraining = true;
  await dbSet('manual/' + k, m);
}

/* ---------- Planning : 4 semaines, le garde-fou avant la semaine, tes blocs et tes dates ---------- */
function seasonNow(k = TODAY) {
  const s = D.tset?.season; if (!s?.start || !s.blocks?.length) return null;
  let w0 = 0; const wk = Math.floor(daysBetween(monday(s.start), monday(k)) / 7);
  for (let i = 0; i < s.blocks.length; i++) { const [n, w, goal] = s.blocks[i]; if (wk < w0 + w) return {i, n, w, goal, wIn: wk - w0 + 1, next: s.blocks[i + 1], start: addDays(monday(s.start), w0 * 7), end: addDays(monday(s.start), (w0 + w) * 7 - 1), s}; w0 += w; }
  return null;
}
function terPlanning() {
  const g = guard(), sn = seasonNow(), s = D.tset?.season;
  const dotc = {bad: 'bad', fix: 'fix', info: ''};
  let out = `<h1 class="title">Planning</h1>`;
  out += card('Garde-fou', g.length ? `<ul class="pts">${g.map(x => `<li class="${dotc[x.lvl]}"><b>${esc(x.t)}</b> ${esc(x.s)}</li>`).join('')}</ul>` : '<p class="t" style="margin:0">Rien à signaler sur les 7 prochains jours.</p>', {cls: g.some(x => x.lvl === 'bad') ? 'alert' : ''});
  for (let w = 0; w < 4; w++) {
    const ws = addDays(monday(TODAY), 7 * w), wp = weekPlan(ws), days = [...Array(7)].map((_, i) => addDays(ws, i));
    out += card(`${w === 0 ? 'Cette semaine' : w === 1 ? 'Semaine prochaine' : 'Semaine du ' + fmtDM(ws)} · ${esc(isoWeek(ws).split('-W')[1] ? 'S' + +isoWeek(ws).split('-W')[1] : '')}`,
      `<div class="barl" style="margin:0 0 8px"><span>${fx(w === 0 ? wp.total : wp.plan)} m rapides prévus</span><span>budget ${fx(wp.b)} m${wp.light ? ' · allégée' : ''}</span></div>
      <div class="list" style="margin:0">${days.map(k => { const S2 = daySessions(k), past = k < TODAY;
        const txt = S2.length ? S2.map(x => (x.kind === 'track' ? 'Piste · ' : 'Muscu · ') + nmClean(x.p.name)).join(' + ') : (logsOn(k).length ? logsOn(k).map(l => l.name).join(' + ') : wdOf(k) === 2 ? 'Cours collectif' : 'Repos');
        const fast = sum(S2.filter(x => x.kind === 'track').map(x => planFast(x.p))) || dayFast(k);
        const v = S2.length ? (S2.every(x => x.done) ? 'done' : predVer(k, S2.find(x => !x.done) || S2[0])) : 'none';
        return `<button type="button" class="row" data-act="dayOpen" data-arg="${k}" style="min-height:52px${past ? ';opacity:.55' : ''}">${vdot(v)}<span class="tx"><b style="font-size:15.5px">${cap(wdShort(k))} ${kDate(k).getDate()}${k === TODAY ? ' · aujourd\'hui' : ''}</b><span>${esc(txt)}</span></span>${fast ? `<span class="val" style="color:var(--T);font-size:14px">${fx(fast)} m</span>` : ''}<span class="chev">${ic('chev')}</span></button>`; }).join('')}</div>`);
  }
  if (s && sn) {
    const comp = s.comp, cd = comp ? daysBetween(TODAY, comp) : null, c2 = s.comp2, cd2 = c2 ? daysBetween(TODAY, c2) : null;
    out += card('Mes blocs et dates', `<div class="hstack">${ring(sn.wIn, sn.w, {txt: sn.wIn + '/' + sn.w, sub: 'semaines', size: 86, fs: 18})}<div class="grow"><b class="mid">${esc(sn.n)}</b><p class="small muted" style="margin:2px 0 0">${esc(sn.goal || '')}</p><p class="tiny dim" style="margin:4px 0 0">du ${fmtDM(sn.start)} au ${fmtDM(sn.end)}${sn.next ? ' · ensuite : ' + esc(sn.next[0]) : ''}</p></div></div>
      <div class="st2" style="margin-top:12px">${comp && cd >= 0 ? stat('J-' + cd, '', 'compétition · ' + fmtDM(comp)) : ''}${c2 && cd2 >= 0 ? stat('J-' + cd2, '', 'été · ' + fmtDM(c2)) : ''}</div>
      <div class="list" style="margin:12px 0 0">${rowBtn('lightToggle', 'moon', lightWeek() ? 'Semaine allégée en cours' : 'Passer cette semaine en allégée', lightWeek() ? 'Jusqu\'au ' + fmtDM(D.app.light) + ' · toucher pour l\'arrêter' : 'Volume −35 %, les séances passent en allégée')}</div>`);
  }
  return out;
}
ACT.lightToggle = async () => {
  const on = lightWeek(), sun = addDays(monday(TODAY), 6);
  const app = {...D.app}; if (on) delete app.light; else app.light = sun;
  hap('tick'); await dbSet('settings/app', app); toast(on ? 'Semaine allégée arrêtée' : 'Semaine allégée jusqu\'à dimanche');
};

/* ---------- Charge : le budget vitesse (mètres rapides) et RPE × durée ---------- */
function terCharge() {
  const wp = weekPlan(), ws = monday(TODAY), wk = [...Array(12)].map((_, i) => addDays(ws, -7 * (11 - i)));
  const lw = wk.map(w => weekLoad(w)), lv = lastVmax(), today = sLoad(TODAY), ef = toEffort(today.total);
  const used = wp.total, f = used / (wp.b || 1);
  return `<h1 class="title">Charge</h1>
    ${card('Budget vitesse', `<div class="hstack">${ring(used, Math.max(wp.b, 1), {txt: fx(used), sub: 'sur ' + fx(wp.b) + ' m', size: 104, fs: 22, c: f > 1 ? 'var(--bad)' : f > .9 ? 'var(--fix)' : 'var(--T)'})}
      <div class="grow"><b class="mid">${f > 1 ? 'Budget dépassé de ' + fx(used - wp.b) + ' m' : 'Il reste ' + fx(wp.b - used) + ' m'}</b><p class="small muted" style="margin:4px 0 0">Fait ${fx(wp.done)} m · prévu ${fx(wp.plan)} m${wp.light ? ' · semaine allégée (−35 %)' : ''}</p></div></div>
      <div class="sep"></div><p class="small" style="margin:0">Ton budget = la moyenne de tes 4 semaines d'avant (${wp.prev.map(x => fx(x)).join(', ')} m), plus 10 %. Jamais moins de 200 m pour garder ta vitesse.</p>
      <table class="tbl" style="margin-top:10px"><tr><th>Par séance</th><th class="n">repère</th></tr><tr><td>Accélération</td><td class="n">150–300 m</td></tr><tr><td>Vitesse max</td><td class="n">100–300 m</td></tr><tr><td>Endurance de vitesse</td><td class="n">300–600 m</td></tr></table>
      <p class="tiny dim" style="margin:8px 0 0">+10 % par semaine au plus et une semaine allégée toutes les 3 à 4 semaines (Haugen 2019 ; Malone 2017). Tes pics de sprint ont précédé tes douleurs.</p>`)}
    ${card('Mètres rapides par semaine', barChart(wk.map(w => ({l: fmtDM(w).replace(/ .*/, ''), v: weekFast(w), dim: w === ws})), {h: 130, line: wp.b, c: 'var(--T)', label: 'Mètres rapides par semaine'}) + '<p class="tiny dim" style="margin:6px 0 0">Pointillés : ton budget de cette semaine. La dernière barre est en cours.</p>')}
    <div class="two">${card('RPE × durée par semaine', barChart(wk.map((w, i) => ({l: fmtDM(w).replace(/ .*/, ''), v: lw[i], dim: w === ws})), {h: 120, c: 'var(--T)', fmt: v => fx(v / 1000, 1) + 'k', label: 'Charge par semaine'}) + `<p class="tiny dim" style="margin:6px 0 0">RPE × minutes (Foster 2001) ${rel(true)}.</p>`)}
    ${card('Aujourd\'hui', `<div class="hstack">${ring(ef, 21, {txt: fx(ef, 1), sub: '/21', size: 84, c: 'var(--T)'})}<div class="grow"><b class="mid">Effort ${effortLevel(ef).toLowerCase()}</b><p class="small muted" style="margin:2px 0 0">${fx(today.total)} RPE × min</p></div></div>
      ${today.parts.length ? `<div class="list" style="margin:10px 0 0">${today.parts.map(p => `<div class="row" style="min-height:46px"><span class="tx"><b style="font-size:15px">${esc(p.t)}</b><span>${p.rpe ? 'RPE ' + fx(p.rpe) + ' · ' : ''}${p.min ? minTxt(Math.round(p.min)) : ''}</span></span><span class="val">${fx(p.v)}</span>${rel(p.sure)}</div>`).join('')}</div>` : ''}
      <p class="tiny dim" style="margin:8px 0 0">${lv ? 'Dernière vitesse max : il y a ' + lv.days + ' ' + plural(lv.days, 'jour') + '.' : 'Pas de vitesse max ces 60 derniers jours.'}</p>`)}</div>`;
}

/* ---------- Records : sprint, muscu, sauts, profil force-vitesse, symétrie ---------- */
const MAIN_LIFTS = ['squat', 'hipthrust', 'deadlift', 'hbdl', 'bench', 'ohp', 'pclean', 'clean', 'psnatch', 'snatch', 'fsquat'];
function terRecords() {
  const sp = D.profile?.sprinter || {}, rm = D.tset?.rm || {};
  const b30 = sprBest(30, false), b30f = sprBest(30, true), b20f = sprBest(20, true), vb = vmaxBest(365);
  const lifts = [...new Set([...MAIN_LIFTS.filter(x => rm[x] || bestE1rm(x)), ...Object.keys(rm).filter(k => !k.includes('@'))])].slice(0, 10);
  const J = (D.jumps || []).slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const bestJ = t => J.filter(j => j.type === t).sort((a, b) => b.h - a.h)[0];
  const fv = (D.tdv?.proto || []).find(p => /force-vitesse/i.test(p[0]));
  return `<h1 class="title">Records</h1>
    ${card('Sprint', `<div class="st3">${stat(sp.pb60 ? fx(sprNum(sp.pb60), 2) : '–', 's', '60 m · record')}${stat(sp.pb100 ? fx(sprNum(sp.pb100), 2) : '–', 's', '100 m · record')}${stat(vb ? fx(vb.v, 1) : '–', 'km/h', 'vitesse max (montre)')}</div>
      ${(() => { const T = [b30 ? stat(fx(b30, 2), 's', '30 m départ · entraînement') : '', b30f || b20f ? stat(fx(b30f || b20f, 2), 's', (b30f ? '30' : '20') + ' m lancé · entraînement') : '', sp.level ? stat(esc(sp.level.split(' · ')[0]), '', esc(sp.level.split(' · ').slice(1).join(' · ') || 'niveau FFA')) : ''].filter(Boolean);
        return T.length ? `<div class="st3" style="margin-top:8px">${T.join('')}</div>` : ''; })()}
      <p class="tiny dim" style="margin:8px 0 0">Records ${rel(true)}${b30 || b30f || b20f ? ' · temps d\'entraînement tapés à la main ' + rel(false) : ''} · vitesse de la montre (GPS) ${rel(false)}</p>`)}
    ${card('Muscu', lifts.length ? `<div class="list" style="margin:0">${lifts.map(ex => { const r = rmOf(ex); if (!r) return ''; return `<div class="row" style="min-height:50px"><span class="tx"><b>${esc(RM_NAMES[ex] || exName(ex))}</b><span>${r.src === 'test' ? 'test du ' + fmtDM(r.date) : 'estimé de tes séries' + (r.since ? ' depuis le test du ' + fmtDM(r.since) : '')}</span></span><span class="val">${kgTxt(Math.round(r.kg * 2) / 2)} kg</span>${rel(r.src === 'test', r.src === 'test' ? 'test' : 'estimé')}</div>`; }).join('')}</div>` : empty('Pas encore de max noté.'))}
    ${card('Sauts', J.length ? `<div class="st3">${['sj', 'cmj', 'dj'].map(t => { const j = bestJ(t); return stat(j ? fx(j.h, 1) : '–', 'cm', {sj: 'squat jump', cmj: 'contre-mouvement', dj: 'drop jump'}[t] + (j ? ' · ' + fmtDM(j.date) : '')); }).join('')}</div>${bestJ('sj')?.P ? `<p class="small muted" style="margin:8px 0 0">Puissance au squat jump : ${fx(bestJ('sj').P)} W.</p>` : ''}` : empty('Pas encore de saut noté.'))}
    ${card('Profil force-vitesse', fv ? `<ul class="pts">${fv[1].slice(0, 3).map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="tiny dim" style="margin:8px 0 0">Test au labo, méthode de Samozino et Morin ${rel(true)}. Pour le sprint : filme un départ et un lancé le même jour (2 plots, 240 i/s), l'appli calcule ton profil en course.</p>` : empty('Pas encore de profil.'))}
    ${symCard()}`;
}
// Gauche contre droite, sur les exercices à une jambe des 60 derniers jours. Les seuils de 10 à 15 % sont peu prouvés (Bishop 2018) :
// un écart compte seulement s'il revient sur plusieurs séances.
function symCard() {
  const from = addDays(TODAY, -60), by = {};
  for (const l of logs()) { if (l.date < from) break; for (const it of l.items || []) if (it.sets?.some(s => s.side)) for (const s of it.sets) { if (!s.side || !(+s.kg >= 0) || !(+s.reps > 0)) continue; const e = e1rm(+s.kg || 1, +s.reps); const b = (by[it.ex] ||= {D: [], G: [], days: new Set()}); b[s.side].push({e, k: l.date}); b.days.add(l.date); } }
  const all = Object.entries(by).map(([ex, b]) => { const d = Math.max(0, ...b.D.map(x => x.e)), g = Math.max(0, ...b.G.map(x => x.e)); if (!d || !g) return null; const gap = (Math.max(d, g) - Math.min(d, g)) / Math.max(d, g) * 100; return {ex, gap, weak: d < g ? 'droite' : 'gauche', n: b.days.size}; }).filter(Boolean);
  // Seulement les exercices vus sur 3 séances ou plus : en dessous, l'écart peut venir d'un jour sans.
  const rows = all.filter(r => r.n >= 3).sort((a, b) => b.gap - a.gap).slice(0, 6);
  if (!all.length) return '';
  if (!rows.length) return card('Symétrie gauche / droite', `<p class="small muted" style="margin:0">${all.length} ${plural(all.length, 'exercice')} à une jambe ces 60 jours, chacun sur moins de 3 séances : pas encore assez pour juger un écart.</p>`);
  return card('Symétrie gauche / droite', `<div class="list" style="margin:0">${rows.map(r => `<div class="row" style="min-height:50px"><span class="tx"><b>${esc(exName(r.ex))}</b><span>${r.gap >= 3 ? 'plus faible à ' + r.weak : 'équilibré'} · ${r.n} ${plural(r.n, 'séance')}</span></span><span class="val ${r.gap >= 15 ? 'fix' : ''}">${fx(r.gap, 0)} %</span></div>`).join('')}</div>
    <p class="tiny dim" style="margin:8px 0 0">Ton objectif de la charte : moins de 10 % d'écart. Un écart ne compte que s'il revient sur 3 séances ou plus.</p>`);
}

BOXES.T = {name: 'Terrain', icon: 'track', tabs: [['seance', 'Séance', 'watch', terSeance], ['planning', 'Planning', 'plan', terPlanning], ['video', 'Vidéo', 'cam', () => typeof terVideo === 'function' ? terVideo() : ''], ['charge', 'Charge', 'gauge', terCharge], ['records', 'Records', 'trophy', terRecords]]};
