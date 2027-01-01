/* ================= La frise de ma saison =================
   Demande d'Oscar (1er janvier 2027) : toucher le nom de la période, page Séances, ouvre une frise couchée, centrée sur aujourd'hui.
   4 niveaux : saison > période > semaine > séance, chacun avec son titre et son objectif. Toucher une séance ouvre la séance.
   Elle ne fait que LIRE ses plans et son carnet : rien n'est écrit ici. Ce qui n'est pas dans ses plans s'affiche « à compléter ».
   Déplacer ses séances reste dans l'ancienne page (bouton « Modifier ma saison »). */
const FZ = {lv: 'week', w: 0, s: null, x: null}, FZW = 118;
const FZAC = '<span class="fz-ac">à compléter</span>';
// La qualité que travaille chaque famille d'exercices. Une famille qui n'est pas ici ne donne pas de qualité.
const FZQ = {'Haltérophilie': 'Puissance', 'Pliométrie': 'Puissance', 'Accélération': 'Accélération', 'Vitesse max': 'Vitesse max', 'Endurance de vitesse': 'Endurance de vitesse', 'Résistance': 'Puissance en course', 'Tempo': 'Endurance', 'Bas du corps': 'Force', 'Chaîne postérieure': 'Force'};
const FZQO = ['Force', 'Puissance', 'Accélération', 'Vitesse max', 'Endurance de vitesse', 'Puissance en course', 'Endurance'];
const fzQual = ex => /^(kbswing|sledpush|jsquat)$/.test(ex) ? 'Puissance' : FZQ[exOf(ex).cat];
const fzDay = k => fmtShort(k).replace(/^\S+ /, ''), fzDow = k => cap(fmtShort(k).split(' ')[0]);
const fzNm = n => String(n || '').split(' · ').slice(1).join(' · ') || n || 'Séance notée';
const fzB = n => seLab(n).replace(/^PPG · Foncier /, 'PPG ');

// Les séances d'un jour : faites (son carnet), prévues (son planning), pas faites.
function fzSes(k) {
  const out = [];
  for (const kd of ['gym', 'track']) {
    const L = logsOn(k).filter(l => l.kind === kd), p = planForK(k, kd);
    if (L.length) for (const l of L) {
      // L'objectif vient du plan, seulement si c'est bien cette séance qu'il a faite.
      const q = l.plan ? planById(l.plan) : null, ex = new Set((q?.items || []).map(i => i.ex)), same = q && (l.items || []).some(i => i.ex !== 'warmup' && ex.has(i.ex));
      out.push({k, kd, st: 'f', n: fzNm(l.name), o: same ? q.title : '', log: l.id, src: l});
    }
    else if (kindDone(k, kd)) out.push({k, kd, st: 'f', n: p ? fzNm(p.name) : 'Séance notée', o: '', src: null});
    else if (p) out.push({k, kd, st: kindSkip(k, kd) || k < TODAY ? 'n' : 'p', n: fzNm(p.name), o: p.title || '', plan: p.id, pn: p.n || '', src: p});
    if (k >= TODAY) for (const r of moreOf(k, kd)) { const q = isExRef(r) ? null : planOf(r); if (q) out.push({k, kd, st: 'p', n: fzNm(q.name), o: q.title || '', plan: q.id, pn: q.n || '', src: q}); }
  }
  return out;
}
// Ses tests : les résultats notés, et ceux posés dans une séance à venir.
function fzTests(a, z) {
  const on = k => k >= a && k <= z, L = [], F = {}, NM = {squat: 'Squat', hipthrust: 'Hip thrust', deadlift: 'Soulevé de terre'};
  for (const t of tests()) { if (!on(t.date) || t.wait || t.no) continue;
    if (t.type === '5rm') { const m = F[t.date] ||= {}; if (!m[t.ex] || +t.kg > m[t.ex]) m[t.ex] = +t.kg; }
    else if (t.type === 'sym') L.push({k: t.date, n: 'Équilibre gauche / droite', x: ''});
    else if (t.type === 'fv') L.push({k: t.date, n: 'Profil force-vitesse', x: ''}); }
  for (const k in F) { const E = Object.keys(F[k]), M = E.filter(e => NM[e]); L.push({k, n: 'Force maximale', x: (M.length ? M : E.slice(0, 3)).map(e => `${NM[e] || exOf(e).n} ${fx(F[k][e], F[k][e] % 1 ? 1 : 0)} kg`).join(' · ')}); }
  const J = {}; for (const j of jumps()) if (on(j.date) && JT[j.type]) { const q = j.date + j.type; if (!J[q] || jVal(j) > jVal(J[q])) J[q] = j; }
  for (const j of Object.values(J)) L.push({k: j.date, n: j.type === 'sj' ? 'Saut départ fléchi' : JT[j.type].n, x: jFmt(j)});
  for (let k = a > TODAY ? a : TODAY; k <= z; k = addDays(k, 1)) for (const kd of ['gym', 'track']) { if (kindDone(k, kd) || kindSkip(k, kd)) continue;
    for (const i of planForK(k, kd)?.items || []) if (exOf(i.ex).t === 'test') L.push({k, n: exOf(i.ex).n, x: 'prévu'}); }
  return L.sort((p, q) => p.k.localeCompare(q.k));
}
function fzData() {
  const se = seasonOf(), B = proBlocks(se), W = [];
  for (const b of B) for (let j = 0; j < b.weeks; j++) { const a = addDays(b.from, j * 7), z = addDays(a, 6), S = []; for (let d = 0; d < 7; d++) S.push(...fzSes(addDays(a, d))); W.push({b: b.i, j, a, z, S, C: crsAll().filter(c => c.d >= a && c.d <= z), T: fzTests(a, z)}); }
  let now = W.findIndex(w => TODAY >= w.a && TODAY <= w.z); const out = now < 0; if (out) now = W.length && TODAY > W.at(-1).z ? W.length - 1 : 0;
  return {B, W, now, out, off: out ? 0 : (daysBetween(W[now].a, TODAY) + .5) / 7};
}
// Ce que travaille une semaine : tout est calculé à partir des exercices de ses séances (les « pas faites » ne comptent pas).
function fzWork(w) {
  const Q = {}, F = {}, M = {}, E = [[], []], add = (o, k, v) => { o[k] = (o[k] || 0) + v; };
  for (const s of w.S) { const I = (s.src?.items || []).filter(i => i.ex !== 'warmup' && exOf(i.ex).t !== 'test'); if (s.st === 'n' || !I.length) continue;
    let r = null; try { r = s.st === 'f' ? en3Ses(s.src, s.kd, s.k) : en3Plan(s.src, s.kd, s.k); } catch (e) {} if (r && r.al != null) add(F, r.al >= r.lc ? 'Alactique' : 'Lactique', 1);
    const seen = new Set(), ks = [];
    for (const i of I) { const q = fzQual(i.ex), len = v => Array.isArray(v) ? v.length : +v || 0, n = Math.min(6, len(i.sets) || len(i.reps) || 1);
      if (q) { if (!seen.has(q)) { seen.add(q); add(Q, q, 1); } if (!ks.includes(i.ex)) ks.push(i.ex); }
      const m = musCoef(i.ex) || {}; for (const k in m) add(M, k, m[k] * n); }
    if (ks[0]) E[0].push(ks[0]); if (ks[1]) E[1].push(ks[1]); }
  const top = (o, n) => Object.keys(o).sort((a, b) => o[b] - o[a]).slice(0, n);
  return {Q: Object.keys(Q).sort((a, b) => Q[b] - Q[a] || FZQO.indexOf(a) - FZQO.indexOf(b)).slice(0, 4), F: top(F, 2).map(k => [k, `${F[k]} séance${F[k] > 1 ? 's' : ''}`]), M: top(M, 4).map(k => MUS.find(x => x[0] === k)?.[1] || MUS_NAME[k] || k), E: [...new Set([...E[0], ...E[1]])].slice(0, 5).map(x => exOf(x).n.replace(/ \(.*\)$/, ''))};
}

/* ---------- les dessins ---------- */
const fzMk = s => `<i class="fz-m${s.kd === 'track' ? ' t' : ''}${s.st === 'f' ? ' f' : s.st === 'n' ? ' n' : ''}"></i>`;
const fzOb = x => x ? `<div class="fz-ob">${esc(x)}</div>` : FZAC;
const fzCh = L => L.length ? `<div class="fz-ch">${L.map(a => Array.isArray(a) ? `<span>${esc(a[0])} <small>${esc(a[1])}</small></span>` : `<span>${esc(a)}</span>`).join('')}</div>` : FZAC;
const fzK = (t, h) => `<div class="fz-k">${t}</div>${h}`;
const fzEv = (k, n, x) => `<div class="fz-ro"><span class="d wide">${esc(fzDay(k))}</span><span class="tx"><b>${esc(n)}</b>${x ? `<small>${esc(x)}</small>` : ''}</span></div>`;
const fzIn = k => { const n = daysBetween(TODAY, k); return n < 0 ? '' : !n ? 'aujourd\'hui' : n === 1 ? 'demain' : `dans ${n} jours`; };
const fzC = c => fzEv(c.d, c.n, [c.ev, fzIn(c.d)].filter(Boolean).join(' · ')), fzT = t => fzEv(t.k, t.n, t.x);
const FZST = {f: 'faite', p: 'prévue', n: 'pas faite'};
const fzGo = s => s.log ? `data-fzlog="${esc(s.log)}"` : s.plan ? `data-fzplan="${esc(s.plan)}"${s.pn ? ` data-n="${esc(String(s.pn))}"` : ''}` : '';
function fzRow(s, i) { const go = fzGo(s), t = go ? 'button' : 'div';
  return `<${t}${go ? ` type="button" ${go} data-i="${i}"` : ''} class="fz-ro"><span class="d">${esc(fzDow(s.k))}<small>${+s.k.slice(8)}</small></span>${fzMk(s)}<span class="tx"><b>${esc(s.n)}</b><small>${s.o ? esc(s.o) : 'Objectif à compléter'}</small></span>${go ? ICON.chev : ''}</${t}>`; }
function fzGoals() {
  // Un objectif par distance : la course marquée « grand objectif » d'abord, sinon la plus proche qui a un chrono visé.
  const L = crsAll(), sp = S.profile?.sprinter || {};
  return [...new Set(L.map(c => c.ev))].map(ev => { const R = L.filter(c => c.ev === ev), g = R.find(c => c.but && c.to) || R.find(c => c.to), pb = sprNum(sp['pb' + parseInt(ev)]);
    return fzK(`Objectif ${esc(ev)}`, g ? `<div class="fz-ob">${chr(g.to)}${pb ? ` <small>record ${chr(pb)}</small>` : ''}</div>` : FZAC); }).join('') || fzK('Objectif', FZAC);
}
function fzCard(D) {
  const w = D.W[FZ.w], b = D.B[w.b], per = w => D.W.filter(x => x.b === w.b);
  if (FZ.lv === 'season') { const C = crsAll().filter(c => c.d >= D.W[0].a && c.d <= D.W.at(-1).z), T = D.W.flatMap(x => x.T), a = D.W[0].a.slice(0, 4), z = D.W.at(-1).z.slice(0, 4);
    return `<h2>Saison ${a === z ? a : a + '-' + z}</h2><p class="fz-da">${esc(fzDay(D.W[0].a))} – ${esc(fzDay(D.W.at(-1).z))} · ${D.W.length} semaines</p>${fzGoals()}${fzK('Compétitions', C.map(fzC).join('') || FZAC)}${fzK('Tests', T.map(fzT).join('') || FZAC)}<button type="button" class="btn ghost fz-mod" data-tseason>Modifier ma saison</button>`; }
  if (FZ.lv === 'block') { const P = per(w), S0 = P.flatMap(x => x.S), f = S0.filter(s => s.st === 'f').length, C = P.flatMap(x => x.C), T = P.flatMap(x => x.T);
    return `<h2>${esc(seLab(b.name))}</h2><p class="fz-da">${esc(fzDay(b.from))} – ${esc(fzDay(b.to))} · ${b.weeks} semaine${b.weeks > 1 ? 's' : ''}</p>${fzK('Objectif', fzOb(b.goal))}${fzK('Séances', S0.length ? `<div class="fz-ob">${b.from > TODAY ? `${S0.length} prévue${S0.length > 1 ? 's' : ''}` : `${f} faite${f > 1 ? 's' : ''} sur ${S0.length}`}</div>` : FZAC)}${C.length ? fzK('Compétitions', C.map(fzC).join('')) : ''}${fzK('Tests', T.map(fzT).join('') || FZAC)}`; }
  if (FZ.lv === 'ses') { const i = FZ.s != null && w.S[FZ.s] ? FZ.s : Math.max(0, w.S.findIndex(s => s.st === 'p')), s = w.S[i];
    if (!s) return `<h2>Séance</h2><p class="fz-da">Semaine ${FZ.w + 1}</p>${FZAC}`;
    return `<h2>${esc(s.n)}</h2><p class="fz-da">${esc(fzDow(s.k))} ${esc(fzDay(s.k))} · ${s.kd === 'gym' ? 'Muscu' : 'Sprint'} · ${FZST[s.st]}</p>${fzK('Objectif', fzOb(s.o))}${fzGo(s) ? `<button type="button" class="btn fz-mod" ${fzGo(s)} data-i="${i}">Ouvrir la séance</button>` : ''}`; }
  const x = fzWork(w), kd = new Set(w.S.map(s => s.kd)), miss = w.S.length && kd.size < 2 ? (kd.has('gym') ? 'Sprint' : 'Muscu') : '';
  return `<h2>Semaine ${FZ.w + 1}</h2><p class="fz-da">${esc(fzDay(w.a))} – ${esc(fzDay(w.z))} · ${esc(fzB(b.name))}, semaine ${w.j + 1} sur ${b.weeks}</p>${fzK('Objectif', FZAC)}${w.C.length ? fzK('Compétition', w.C.map(fzC).join('')) : ''}${w.T.length ? fzK('Tests', w.T.map(fzT).join('')) : ''}
    <div class="fz-two"><div>${fzK('Qualités physiques', fzCh(x.Q))}</div><div>${fzK('Filières', fzCh(x.F))}</div><div>${fzK('Muscles principaux', fzCh(x.M))}</div><div>${fzK('Exercices clés', fzCh(x.E))}</div></div>
    ${fzK('Séances', w.S.map(fzRow).join('') || FZAC)}${miss ? `<div class="fz-ro"><span class="tx"><b>${miss}</b></span>${FZAC}</div>` : ''}`;
}
const fzTabs = () => [['season', 'Saison'], ['block', 'Période'], ['week', 'Semaine'], ['ses', 'Séance']].map(([k, n]) => `<button type="button" data-fzl="${k}" aria-pressed="${FZ.lv === k}">${n}</button>`).join('');
const fzCol = D => FZ.lv === 'season' ? 'var(--fg)' : D.B[D.W[FZ.w].b].col;
let FZD = null;
function fzHtml() {
  const D = FZD = fzData(); if (!D.W.length) return `<div class="card empty" style="margin-top:14px">${FZAC}</div>`;
  FZ.w = Math.min(FZ.w, D.W.length - 1);
  const sh = b => b.weeks > 1 ? fzB(b.name) : fzB(b.name).replace('Pré-compétition', 'Pré-comp.').replace('Compétition', 'Compét.').replace('Transition', 'Transit.');
  return `<div class="fz"><div class="fz-top"><div class="fz-mini" id="fz-mini" aria-hidden="true">${D.B.map(b => `<i style="--c:${b.col};flex:${b.weeks}"></i>`).join('')}<b></b></div><button type="button" class="fz-td" data-fznow>Aujourd'hui</button></div>
    <div class="fz-fr" id="fz-fr"><div class="fz-tr">${D.B.map(b => `<div class="fz-pe" style="--n:${b.weeks};--c:${b.col}"><button type="button" class="fz-pb" data-fzp="${b.i}" aria-label="${esc(seLab(b.name))}"><span>${esc(sh(b))}</span></button><div class="fz-ws">${D.W.map((w, j) => w.b !== b.i ? '' : `<button type="button" class="fz-wk${w.z < TODAY ? ' old' : ''}${j === FZ.w ? ' sel' : ''}" data-fzw="${j}"><b>${esc(fzDay(w.a))}</b><small>Semaine ${j + 1}</small><span class="fz-mk">${w.S.map(fzMk).join('')}</span><span class="fz-pl">${w.C.length ? '<em>Course</em>' : ''}${w.T.length ? '<em class="te">Test</em>' : ''}</span></button>`).join('')}</div></div>`).join('')}${D.out ? '' : `<div class="fz-now" style="--x:${((D.now + D.off) * FZW).toFixed(1)}px"><span>Aujourd'hui</span></div>`}</div></div>
    <div class="fz-lg"><span><i class="fz-m f"></i>Muscu</span><span><i class="fz-m t f"></i>Sprint</span><span><i class="fz-m"></i>Prévue</span><span><i class="fz-m n"></i>Pas faite</span></div>
    <div class="fz-lv" role="group" aria-label="Niveau">${fzTabs()}</div><div class="fz-cd" id="fz-cd" style="--c:${fzCol(D)}">${fzCard(D)}</div></div>`;
}
// La carte et l'onglet changent, la frise ne bouge pas sous le doigt.
function fzDraw() { const c = $('#fz-cd'); if (!c || !FZD) return; c.style.setProperty('--c', fzCol(FZD)); c.innerHTML = fzCard(FZD); $('.fz-lv').innerHTML = fzTabs(); document.querySelectorAll('.fz-wk').forEach(e => e.classList.toggle('sel', +e.dataset.fzw === FZ.w)); }
const fzPad = f => f.clientWidth / 2 - FZW / 2;
function fzCtr(j, sm) { const f = $('#fz-fr'); if (f) f.scrollTo({left: fzPad(f) + (j + .5) * FZW - 2 - f.clientWidth / 2, behavior: sm && !matchMedia('(prefers-reduced-motion:reduce)').matches ? 'smooth' : 'auto'}); }
function fzMini() { const f = $('#fz-fr'), m = $('#fz-mini'); if (!f || !m || !FZD) return; FZ.x = f.scrollLeft; const T = FZD.W.length * FZW, a = Math.max(0, (f.scrollLeft - fzPad(f)) / T), z = Math.min(1, (f.scrollLeft - fzPad(f) + f.clientWidth) / T), b = m.lastElementChild; b.style.left = a * 100 + '%'; b.style.width = Math.max(6, (z - a) * 100) + '%'; }
let FZMV = 0;
function fzBind() {
  const f = $('#fz-fr'), m = $('#fz-mini'); if (!f) return;
  if (FZ.x == null) fzCtr(FZ.w); else f.scrollLeft = FZ.x; fzMini(); f.onscroll = fzMini;
  // À la souris : attraper la frise et la tirer, ou la molette. Au doigt, c'est le défilement du téléphone.
  let d = null; f.onpointerdown = e => { FZMV = 0; if (e.pointerType === 'mouse' && !e.button) d = [e.clientX, f.scrollLeft]; };
  f.onpointermove = e => { if (!d) return; if (!e.buttons) { d = null; f.classList.remove('dr'); return; } FZMV = Math.max(FZMV, Math.abs(e.clientX - d[0])); if (FZMV > 6) { if (!f.classList.contains('dr')) { f.classList.add('dr'); f.setPointerCapture(e.pointerId); } f.scrollLeft = d[1] - (e.clientX - d[0]); } };
  f.onpointerup = f.onpointercancel = () => { d = null; f.classList.remove('dr'); };
  const go = e => { const r = m.getBoundingClientRect(); f.scrollLeft = fzPad(f) + clamp((e.clientX - r.left) / r.width, 0, 1) * FZD.W.length * FZW - f.clientWidth / 2; };
  m.onpointerdown = e => { m.setPointerCapture(e.pointerId); go(e); }; m.onpointermove = e => { if (e.buttons) go(e); };
}
function friseOpen() { FZ.lv = 'week'; FZ.s = null; FZ.x = null; FZ.w = fzData().now; openPane({title: 'Ma saison', key: 'frise', render: fzHtml, after: fzBind}); }
addEventListener('resize', () => { if ($('#fz-fr')) { fzCtr(FZ.w); fzMini(); } });
document.addEventListener('click', e => {
  const at = q => e.target.closest(q); let b;
  if (at('[data-frise]')) { friseOpen(); return; }
  if (!at('.fz') || P.stack.at(-1)?.key !== 'frise' || !FZD) return;
  if (at('.fz-fr') && FZMV > 6) { FZMV = 0; return; }
  if (at('[data-fznow]')) { FZ.w = FZD.now; FZ.lv = 'week'; FZ.s = null; fzDraw(); fzCtr(FZ.w, 1); }
  else if ((b = at('[data-fzw]'))) { FZ.w = +b.dataset.fzw; FZ.lv = 'week'; FZ.s = null; fzDraw(); fzCtr(FZ.w, 1); }
  else if ((b = at('[data-fzp]'))) { const i = +b.dataset.fzp; if (FZD.W[FZ.w].b !== i) FZ.w = FZD.W.findIndex(w => w.b === i); FZ.lv = 'block'; FZ.s = null; fzDraw(); }
  else if ((b = at('[data-fzl]'))) { FZ.lv = b.dataset.fzl; fzDraw(); }
  else if ((b = at('[data-fzlog]'))) { FZ.s = +b.dataset.i; logView(b.dataset.fzlog); }
  else if ((b = at('[data-fzplan]'))) { FZ.s = +b.dataset.i; planView(b.dataset.fzplan, b.dataset.n ? +b.dataset.n : null); }
});
