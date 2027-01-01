/* ================= La séance en cours : le temps, la fin de chaque exercice, le corps de la séance =================
   Demande d'Oscar (23 décembre 2026) : le chrono, la barre, l'avance ou le retard dans un beau bloc, juste au-dessus de l'exercice en cours.
   - « Terminer l'exercice » : il se replie en une ligne, passe au-dessus du bloc, et le bloc descend vers le suivant.
   - L'avance ou le retard change à chaque série validée, plus seulement à la fin d'un exercice.
   - Pendant l'échauffement, le bloc est en haut de la page ; à la fin, au-dessus de « Terminer la séance ».
   - Fin de séance : le corps avec les muscles de CETTE séance (rouge = le plus sollicité, orange = moyen, vert = peu). */
// Les deux coquilles vides posées par la page : ltPaint() les remplit, la page ne les refait jamais (data-own).
const LT_BOX = '<div class="card ltime" data-lt data-own data-key="lt"></div>', LT_MINI = '<div class="ltmini" data-ltmini data-own></div>';
const liveRows = it => it?.sets || it?.reps || it?.tr || [];
// Une séance remplie après coup (montre, jour passé) n'a pas de chrono.
const liveTimed = () => { const L = S.live; return !!(L?.start && L.items.length && !L.past && !L.fill); };
const liveAll = it => it.tx ? !!it.tx.end : it.test ? !!it.done : (a => a.length > 0 && a.every(x => x.done))(liveRows(it));
const liveFull = g => g.every(k => liveAll(S.live.items[k]));
const liveStarted = () => !!S.live?.items.some(it => it.fin || it.done || it.ramp?.some(Boolean) || liveRows(it).some(x => x.done));
// L'échauffement, de 0 (pas commencé) à 1 (fini, ou une première série déjà faite).
function liveWarm() {
  const L = S.live, ids = warmIds(L); if (liveStarted() || !ids.length && !warmText(L.warm).length) return 1;
  return ids.length ? ids.filter(id => L.warmOk?.[id]).length / ids.length : 0;
}
const liveWarmMin = () => (S.live.warm ? warmMin(S.live.warm) : 0) + (typeof xLiveMin === 'function' ? xLiveMin() : 0);

/* ---------- le temps prévu ---------- */
// Une ligne, en secondes : [l'effort, la récup qui la suit]. Une jambe à la fois : la récup vient après les deux côtés.
function liveRow(it, i, j) {
  const A = liveRows(it), x = A[j], tg = it.tg || {};
  if (!it.sets) {
    if (exOf(it.ex).u === 'min') return [(+x.min || +tg.min || 10) * 60, 0];
    return [(+x.dist || +tg.dist || 30) / 6, A[j + 1]?.blk > x.blk && +tg.brest ? +tg.brest : +(it.rest ?? tg.rest ?? 60) || 60];
  }
  const n = setNo(it, j), mate = x.side && A[j + 1]?.side && A[j + 1].side !== x.side && setNo(it, j + 1) === n;
  return [setSec({ex: it.ex, u: it.u, ct: it.ct}, x.reps), mate ? 0 : S.live.items[i + 1]?.tg?.link ? 15 : restAt(it, n) || 60];
}
// Un exercice, en minutes : d le temps prévu, x la part déjà faite, at la dernière case cochée (r : la récup qui la suit), e la dernière récup.
function liveItemT(it, i) {
  const A = liveRows(it), o = {d: 0, x: 0, at: 0, r: 0, e: 0}, put = (t, r) => { if (t && t >= o.at) { o.at = t; o.r = r / 60; } };
  if (it.tr) { A.forEach((s, j) => { const w = 20 + (s.r || 0); o.d += w / 60; o.e = (s.r || 0) / 60; if (s.done) { o.x += w / 60; put(s.at, s.r || 0); } }); if (it.fin || it.tx.end) { o.x = o.d; put(it.fin || it.tx.end, 0); } return o; }
  if (it.test || !A.length) { o.d = it.test ? 5 : +it.tg?.min || 0; if (it.done || it.fin) { o.x = o.d; put(it.fin || it.done, it.fin ? 0 : o.d * 60); } return o; }
  const M = it.sets ? rampOf(it) : [], some = A.some(x => x.done), full = !!it.tx?.end || A.every(x => x.done); let d = M.length * 75, x = some ? d : M.filter(m => m.done).length * 75;
  if (M.some(m => m.done)) put(it.rampAt, 45);
  A.forEach((s, j) => { const [w, r] = liveRow(it, i, j); d += w + r; o.e = r / 60; if (s.done) { x += w + r; put(s.at, r); } });
  if (it.fin && !full) put(it.fin, 0);
  o.d = d / 60; o.x = (it.fin || full ? d : x) / 60; return o;
}
const liveEl = ms => (ms - new Date(S.live.start)) / 60000;
// L'heure de la dernière case cochée d'un exercice (ou de sa réouverture).
const liveTick = it => Math.max(0, it.re || 0, it.test && it.done || 0, it.ramp?.some(Boolean) ? it.rampAt || 0 : 0, ...liveRows(it).map(x => x.done ? x.at || 0 : 0));
/* L'exercice en cours : celui de la dernière case cochée. Une fois terminé : celui qu'il a commencé sans le finir, sinon le suivant.
   -1 : tout est fait. */
function liveCur() {
  const A = S.live.items.map((it, i) => ({i, it, t: liveTick(it)})), late = L => L.filter(x => x.t).sort((a, b) => b.t - a.t)[0], last = late(A);
  if (last && !last.it.fin && (!last.it.test || last.it.tx && !last.it.tx.end)) return last.i;
  const T = A.filter(x => !x.it.fin && !liveAll(x.it)); return (late(T) || T[0])?.i ?? -1;
}
// Où poser le bloc : en haut de la page (échauffement), au-dessus d'un exercice (son numéro), à la fin, ou nulle part (null).
function livePlace() { if (!liveTimed()) return null; if (liveWarm() < 1) return 'top'; const c = liveCur(); return c < 0 ? 'end' : c; }
/* Où il en est. X : le temps prévu de tout ce qui est fait. À la dernière case cochée, il devrait être à X moins la récup qui commence.
   Ensuite le retard court tout seul si la suite tarde : la récup, une série et 35 s de marge quand il coche série par série ;
   tout l'exercice quand il coche tout d'un coup à la fin. */
function liveClock() {
  const L = S.live, w = liveWarm(), W = liveWarmMin(), I = L.items.map((it, i) => liveItemT(it, i)), cur = liveCur(), now = liveEl(Date.now());
  const X = W * w + I.reduce((a, x) => a + x.x, 0), T = W + I.reduce((a, x) => a + x.d, 0) + (L.cool?.min || 0);
  const E = I.reduce((a, b) => b.at > a.at ? b : a, {at: L.wat || 0, r: 0}), g0 = E.at ? liveEl(E.at) - (X - E.r) : 0;
  let nx = Infinity;
  if (w < 1) nx = W - X;
  else {
    const i = cur >= 0 && I[cur].x < I[cur].d ? cur : L.items.findIndex(it => !it.fin && !liveAll(it));
    if (i >= 0) { const it = L.items[i], pace = !it.test && exOf(it.ex).u !== 'min' && L.items.some(y => y.ramp?.some(Boolean) || new Set(liveRows(y).filter(x => x.done).map(x => x.at)).size > 1); nx = pace ? 1.25 : I[i].d - I[i].x; }
  }
  const gap = Math.max(g0, now - X - nx);
  return {I, W, T, cur, gap, now, end: T + gap - (cur < 0 && w >= 1 ? E.r : 0)};
}
// Quand l'exercice a été fini : sa dernière série si toutes sont faites, sinon le bouton « Terminer l'exercice ».
function liveItemEnd(it) { const A = liveRows(it), ts = A.length && A.every(x => x.done) ? A.map(x => x.at).filter(Boolean) : []; return ts.length ? Math.max(...ts) : it.fin || null; }
// Chaque exercice, depuis « Commencer la séance » : la fin prévue (avant sa dernière récup), la fin réelle, l'écart. Le même nombre que le bloc.
function livePlanT(I, W) {
  let t = W ?? liveWarmMin(); return (I || S.live.items.map((it, i) => liveItemT(it, i))).map((x, i) => { t += x.d; const e = liveItemEnd(S.live.items[i]), b = t - (e ? x.r : x.e); return {b, e, d: e ? liveEl(e) - b : null, c: t}; });
}
const mm = m => { m = Math.max(0, Math.round(m)); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0'); };
const gapTxt = d => Math.abs(d) < 1.5 ? 'dans les temps' : d < 0 ? `${mm(-d)} d'avance` : `${mm(d)} de retard`;
const gapCls = d => Math.abs(d) < 1.5 ? 'ok' : d < 0 ? 'ok' : d <= 8 ? 'mid' : 'bad';

/* ---------- le bloc ---------- */
function liveTimeHtml(K) {
  const L = S.live, {I, W, T, cur, gap, now, end} = K, P = livePlanT(I, W), pc = v => (Math.max(0, Math.min(1, v / Math.max(1, T))) * 100).toFixed(1), at = new Date(+new Date(L.start) + end * 6e4);
  const row = (n, b, e, d, on) => `<div class="ltr${on ? ' cur' : ''}"><span>${esc(n)}</span><span>${mm(b)}</span><span>${e ? mm(liveEl(e)) : on ? 'en cours' : '–'}</span><b class="${d == null ? '' : gapCls(d)}">${d == null ? '' : Math.abs(d) < 1.5 ? '=' : (d > 0 ? '+' : '−') + Math.round(Math.abs(d))}</b></div>`;
  return `<div class="lthead"><div><span class="eyebrow">Chrono</span><b class="num" data-lchrono>${liveChrono()}</b></div><span class="ltgap ${gapCls(gap)}">${gapTxt(gap)}</span></div>
    <div class="ltbar"><i style="width:${pc(now)}%"></i>${W ? `<em style="left:${pc(W)}%"></em>` : ''}${P.map(x => `<em${x.e ? ` class="${gapCls(x.d)}"` : ''} style="left:${pc(x.c)}%"></em>`).join('')}</div>
    <details class="ltdet"><summary><span>Prévu <b>${mm(T)}</b></span><span>Fin vers <b>${at.getHours()} h ${String(at.getMinutes()).padStart(2, '0')}</b></span><i>Détail</i></summary><div class="ltr hd"><span>Exercice</span><span>Prévu</span><span>Réel</span><span>Écart</span></div>${L.items.map((it, i) => row(exOf(it.ex).n, P[i].b, P[i].e, P[i].d, i === cur)).join('')}</details>`;
}
let LTO = null, LTW = [], LTP = null;
// Remplit le bloc (après chaque dessin de la page, puis toutes les 30 s). Hors de l'écran, un petit chrono reste en haut.
function ltPaint() {
  const el = document.querySelector('#pane-body [data-lt]'), mi = document.querySelector('#pane-body [data-ltmini]'); LTP = S.live ? livePlace() : null;
  if (el && S.live) { const K = liveClock(); putHtml(el, liveTimeHtml(K)); if (mi) putHtml(mi, `<button type="button" class="ltpill" data-ltgo aria-label="Revenir au chrono"><b class="num" data-lchrono>${liveChrono()}</b><span class="ltgap ${gapCls(K.gap)}">${gapTxt(K.gap)}</span></button>`); }
  else if (mi) { putHtml(mi, ''); mi.classList.remove('on'); }
  if (LTW[0] === el && LTW[1] === mi) return; LTO?.disconnect(); LTO = null; LTW = [el, mi];
  if (el && mi && window.IntersectionObserver) { LTO = new IntersectionObserver(E => mi.classList.toggle('on', !E.at(-1).isIntersecting), {root: $('#pane-scroll'), rootMargin: '-48px 0px 0px'}); LTO.observe(el); }
}
setInterval(() => { if (S.live && P.live && !document.hidden) ltPaint(); }, 30000);
const LT_MOVE = {duration: 480, easing: 'cubic-bezier(.32,.72,0,1)', fill: 'backwards'};
// La séance s'ouvre pile sur l'exercice en cours : le bloc du temps en haut de l'écran, sa dernière ligne finie juste au-dessus.
function ltSee() {
  const sc = $('#pane-scroll'), el = document.querySelector('#pane-body [data-lt]'); if (!sc || !el || typeof LTP !== 'number' && LTP !== 'end' || !P.live) return;
  const y = el.getBoundingClientRect().top - sc.getBoundingClientRect().top; if (y > sc.clientHeight * .45) sc.scrollTop += y - 88;
}
// L'écart vient de changer : la pastille le montre d'un petit battement.
function ltPulse() { if (oneCalm()) return; document.querySelectorAll('#pane-body .ltgap').forEach(x => x.animate([{transform: 'none'}, {transform: 'scale(1.09)'}, {transform: 'none'}], {duration: 340, easing: 'ease-out'})); }
// La case touchée reste sous le doigt : ce qui change de hauteur au-dessus ne fait pas bouger la page.
function liveKeep(sel, fn) {
  const sc = $('#pane-scroll'), y = () => sel ? document.querySelector('#pane-body ' + sel)?.getBoundingClientRect().top : null, a = y(); fn(); const b = y();
  if (sc && a != null && b != null && Math.abs(b - a) > .5) sc.scrollTop += b - a;
}
// Une série cochée (ou décochée) : la page se met à jour, l'avance ou le retard aussi.
function liveStep(sel, on) {
  const was = LTP; saveLive(); liveKeep(sel, paneRender);
  if (LTP !== was) document.querySelector('#pane-body [data-lt]')?.animate([{opacity: 0}, {opacity: 1}], {duration: 260, easing: 'ease-out'});
  if (on) ltPulse();
}
// Une étape d'échauffement cochée ; la dernière envoie le bloc au premier exercice.
function liveWarmed() { if (LTP === 'top' && livePlace() !== 'top') ltGo(() => {}); else { const y = $('#pane-scroll')?.scrollTop; saveLive(); paneRender(); if (y != null) $('#pane-scroll').scrollTop = y; ltPulse(); } }
/* Un exercice fini (ou rouvert) : le bloc glisse de son ancienne place à la nouvelle, la ligne de l'exercice fini juste au-dessus,
   l'exercice suivant monte derrière lui. Le mouvement ne dépasse jamais un écran. */
function ltGo(change) {
  const sc = $('#pane-scroll'), q = () => document.querySelector('#pane-body [data-lt]'), a = q()?.getBoundingClientRect(); change(); saveLive(); paneRender();
  const el = q(); if (!el || !sc) return; const top = sc.getBoundingClientRect().top, H = sc.clientHeight; sc.scrollTop += el.getBoundingClientRect().top - top - 88;
  const r = el.getBoundingClientRect(), row = el.closest('tr'), next = []; let n = (row || el).nextElementSibling; while (n && next.length < 3) { next.push(n); n = n.nextElementSibling; }
  const prev = (row || el).previousElementSibling, fade = [{opacity: 0}, {opacity: 1}];
  if (oneCalm() || !el.animate) { for (const x of [el, prev, ...next]) x?.animate?.(fade, {duration: 200, easing: 'ease-out'}); return; }
  const dy = a ? Math.max(top - r.bottom - 8, Math.min(H * .6, a.top - r.top)) : -60;
  el.animate([{transform: `translateY(${dy}px)`}, {transform: 'none'}], LT_MOVE); prev?.animate(row ? fade : [{opacity: 0, transform: 'scale(.97)'}, {opacity: 1, transform: 'none'}], {...LT_MOVE, duration: 360});
  next.forEach((x, k) => x.animate(row ? fade : [{opacity: 0, transform: 'translateY(44px)'}, {opacity: 1, transform: 'none'}], {...LT_MOVE, delay: 50 * k}));
}
// Les exercices terminés passent devant, dans l'ordre où il les a finis ; les autres gardent leur ordre. Le travail technique et la séance principale ne se mélangent pas.
function liveSort() {
  const L = S.live, old = L.items, R = []; for (const g of liveGroups()) { const t = !!old[g[0]].tg?.tw; if (R.at(-1)?.t === t) R.at(-1).g.push(g); else R.push({t, g: [g]}); }
  const fin = g => g.every(k => old[k].fin), G = R.flatMap(r => [...r.g.filter(fin), ...r.g.filter(g => !fin(g))]), ord = G.flat(); if (ord.every((k, n) => k === n)) return;
  // Le premier d'un groupe déplacé ne se colle pas au groupe d'avant.
  for (const [k] of G) if (old[k].tg?.link) old[k].tg = {...old[k].tg, link: false};
  L.items = ord.map(k => old[k]);
}
function exFinBox(it, i) {
  const A = liveRows(it), n = A.filter(x => x.done).length, x = liveTimed() ? livePlanT()[i] : null;
  return `<div class="exbox exdone"><span class="exck">${TICK}</span><span class="exdt"><b>${esc(exOf(it.ex).n)}</b><small>${it.tx?.res?.v ? `${it.tx.res.real ? 'Vrai max' : 'Max estimé'} ${kgT(it.tx.res.v)}` : it.tx?.res?.ok ? esc(it.tx.res.ok) : `${n}/${A.length} série${A.length > 1 ? 's' : ''}`}${x?.d != null ? ` · <i class="${gapCls(x.d)}">${gapTxt(x.d)}</i>` : ''}</small></span><button type="button" class="chip" data-tlreopen="${i}">Rouvrir</button></div>`;
}
document.addEventListener('click', e => {
  const L = S.live, at = q => e.target.closest?.(q); if (!L) return; let b;
  if ((b = at('[data-tlfin]'))) { const t = Date.now(), g = b.dataset.tlfin.split(',').map(Number).filter(k => L.items[k]); if (PREFS.haptic) navigator.vibrate?.(16); ltGo(() => { for (const k of g) { L.items[k].fin = t; delete L.items[k].re; } liveSort(); }); return; }
  if ((b = at('[data-tlreopen]'))) { const i = +b.dataset.tlreopen, t = Date.now(), g = liveGroups().find(x => x.includes(i)) || []; ltGo(() => { for (const k of g) { delete L.items[k].fin; L.items[k].re = t; } liveSort(); }); return; }
  if (at('[data-ltgo]')) { const sc = $('#pane-scroll'), el = document.querySelector('#pane-body [data-lt]'); if (sc && el) sc.scrollTo({top: sc.scrollTop + el.getBoundingClientRect().top - sc.getBoundingClientRect().top - 88, behavior: oneCalm() ? 'auto' : 'smooth'}); return; }
});

// Un test posé dans la séance : lancé, il compte comme fait (le bloc passe à l'exercice suivant). Avant la page du test, qui remplace celle-ci.
document.addEventListener('click', e => {
  const b = e.target.closest?.('#pane-body .exbox [data-ltest]'), it = b && S.live?.items[+(b.closest('.exbox').querySelector('[data-tlrm]')?.dataset.tlrm ?? -1)]; if (it?.test) { it.done = Date.now(); saveLive(); }
}, true);

/* ---------- retirer, remettre, remplacer un exercice ---------- */
// Une série de moins : la dernière pas encore faite, la droite et la gauche ensemble. any : la dernière tout court si toutes sont faites.
function liveLess(it, any) {
  const A = it?.sets || it?.reps; if (!A || A.length < 2) return false; const j = A.map(x => !x.done).lastIndexOf(true), k = j >= 0 ? j : any ? A.length - 1 : -1; if (k < 0) return false;
  const two = A[k].side && A.length > 2 ? (A[k].side === 'G' && A[k - 1]?.side === 'D' && !A[k - 1].done ? k - 1 : A[k].side === 'D' && A[k + 1]?.side === 'G' && !A[k + 1].done ? k : -1) : -1;
  if (two >= 0) A.splice(two, 2); else A.splice(k, 1); return true;
}
// Celui d'après, enchaîné à l'exercice retiré, ne se colle pas à celui d'avant ; remis, l'enchaînement revient.
function liveOut(i, more) {
  const L = S.live, [item] = L.items.splice(i, 1), nx = L.items[i], cut = !!nx?.tg?.link && !item.tg?.link; if (cut) nx.tg = {...nx.tg, link: false};
  // La liste reste dans l'ordre de la séance : chaque bloc retiré garde sa place, « Remettre » est écrit juste là.
  const R = L.removed ||= [], q = R.findIndex(x => x.at > i), n = q < 0 ? R.length : q; R.splice(n, 0, {at: i, item, ...(cut ? {cut: 1} : {}), ...(more || {})}); for (const x of R.slice(n + 1)) x.at--; return n;
}
function liveIn(r, after) { const L = S.live, i = Math.min(r.at, L.items.length), nx = L.items[i]; L.items.splice(i, 0, r.item); if (r.cut && nx?.tg?.link === false) nx.tg = {...nx.tg, link: true}; for (const x of after || []) x.at++; return i; }
/* Oscar, le 26 décembre : « si j'ai supprimé un bloc, je puisse le rajouter facilement ». La ligne du bloc retiré reste à sa place
   jusqu'à la fin de la séance ; remis, il retrouve ses séries cochées. */
function liveRmName(it) { const A = liveRows(it), n = A.filter(x => x.done).length, d = it.reps?.[0]?.dist; return [d ? `${A.length} × ${d} m` : '', n ? `${n} déjà faite${n > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ') || 'Retiré'; }
function liveRms(a, b) { return (S.live?.removed || []).map((r, n) => r.at >= a && r.at < b ? `<div class="rmline" data-rmn="${n}"><span><b>${esc(exOf(r.item.ex).n)}</b><small>${esc(liveRmName(r.item))}</small></span><button type="button" class="chip" data-tlback="${n}">Remettre</button></div>` : '').join(''); }
// Retiré ou remis : la ligne (ou le bloc) reste sous les yeux.
function liveSee(sel) { const sc = $('#pane-scroll'), el = document.querySelector('#pane-body ' + sel); if (!sc || !el) return; const r = el.getBoundingClientRect(), s = sc.getBoundingClientRect(); if (r.top < s.top + 70 || r.top > s.bottom - 120) sc.scrollTop += r.top - s.top - Math.min(220, s.height * .3); if (!oneCalm()) el.animate([{opacity: 0, transform: 'scale(.97)'}, {opacity: 1, transform: 'none'}], {duration: 280, easing: 'cubic-bezier(.32,.72,0,1)'}); }
/* Une séance abandonnée avec des séries faites : gardée jusqu'au soir, « Reprendre » la remet comme elle était. */
var BIN_K = 'trf-live-bin';
function binPut() { try { const L = S.live; if (L?.items?.some(it => liveRows(it).some(x => x.done))) localStorage.setItem(BIN_K, JSON.stringify({t: Date.now(), L})); } catch (e) {} }
function binGet() { try { const b = JSON.parse(localStorage.getItem(BIN_K) || 'null'); return b?.L?.date === TODAY && !S.live && !S.logs?.[b.L.id] ? b : null; } catch (e) { return null; } }
function binDrop() { try { localStorage.removeItem(BIN_K); } catch (e) {} }
function binLine(kd) { const b = binGet(); if (!b || kd && b.L.kind !== kd) return ''; const A = b.L.items.flatMap(liveRows), n = A.filter(x => x.done).length; return `<div class="rmline bin"><span><b>Séance abandonnée</b><small>${n} série${n > 1 ? 's' : ''} sur ${A.length}</small></span><button type="button" class="chip" data-tbin="1">Reprendre</button></div>`; }
// La charge proposée d'un exercice de la séance : son programme, son max, la dernière fois, la forme du jour.
const liveSug = it => it?.sets ? suggest({...(it.tg || {}), ex: it.ex, u: it.u}, formF(it)) : null;
// Les séries pas encore faites, et pas écrites par lui, reprennent la charge proposée.
function liveLoads(it) {
  if (!it.sets || it.tx) return; const sg = liveSug(it), k = (formF(it) || recFactor()).k;
  for (const s of it.sets) if (!s.done && !s.own) { if (sg) s.kg = sg.kg; else if (s.b) s.kg = k === 1 ? s.b : wKg(it.ex, s.b * k); }
}
// Un autre exercice à la place (variante, remplaçant, douleur) : autant de séries, SA charge à lui, ses secondes ou ses répétitions. Rend l'exercice du programme.
function liveSwap(it, x) {
  const now = it.tg || {}, t0 = it.tg0 || {...(it.tg || {ex: it.ex, ...(it.u ? {u: it.u} : {})})}, base = t0.from || t0.ex || it.ex, u0 = unitOf({...now, ex: it.ex, u: it.u}), sled = /^sled/.test(base) && SLED_SUB[x], tg = {...t0, ex: x, from: base !== x ? base : undefined};
  // Une adaptation à une douleur n'a plus de sens sur un autre exercice.
  for (const k of ['adSnap', 'adNew', 'adapted', 'adPn', 'adI']) delete it[k];
  if (x !== t0.ex) { delete tg.kg; delete tg.u; if (exOf(x).u === 's' || isoEx(x)) tg.u = 's'; if (sled) { Object.assign(tg, {reps: sled.reps, note: sled.note}, sled.u ? {u: sled.u} : {}); delete tg.pct; } }
  // L'enchaînement et la limite d'effort du jour sont ceux de maintenant.
  for (const k of ['link', 'cap']) if (now[k] === undefined) delete tg[k]; else tg[k] = now[k];
  it.tg0 = t0; it.ex = x; it.tg = tg; if (!it.sets) return base;
  const u1 = unitOf(tg); if (x !== t0.ex && !sled && u1 !== unitOf(t0)) tg.reps = {s: 30, m: 20, reps: 8}[u1];
  if (it.sets.some(s => s.done)) { if (u1 === 'reps') delete it.u; else it.u = u1; const sg = liveSug(it); for (const s of it.sets) if (!s.done) { s.kg = sg ? sg.kg : ''; delete s.own; delete s.b; if (u1 !== u0) s.reps = tg.reps; } return base; }
  // Rien de fait : les séries sont refaites pour lui (une jambe à la fois, montée en charge, charge). La série enlevée ou ajoutée par la forme du jour l'est de nouveau.
  const n = liveItem({...tg, sets: Math.max(1, nSets(it) + (it.cut ? 1 : 0) - (it.plus ? 1 : 0))}, formF(it)); if (n.sets) { it.sets = n.sets; it.u = n.u; }
  for (const k of ['rv', 'ramp', 'rampAt', 'cut', 'plus']) delete it[k]; if (S.live?.form) formApply(); return base;
}

/* ---------- revenir dans l'appli pendant une séance ---------- */
// La dernière chose faite dans la séance (la commencer, cocher). Au bout de 3 h sans rien, l'appli ne s'ouvre plus dessus toute seule.
const liveAt = () => { const L = S.live; return L ? Math.max(+new Date(L.start) || 0, L.wat || 0, ...L.items.map(it => Math.max(liveTick(it), it.fin || 0))) : 0; };
const liveFresh = () => liveTimed() && Date.now() - liveAt() < 3 * 36e5;
/* Une séance en cours : l'appli s'ouvre directement dessus, avec Training · Aujourd'hui juste derrière. */
function liveBack(boot) {
  if (!liveFresh() || P.stack.length || S.sheet) return; if (S.mod !== 'T' || S.ttab !== 'today') { if (boot) { S.ttab = 'today'; S.tday = null; go('T', false); } else oneSwitch('T', 0); } openLive();
}
let LIVE_HID = 0;
document.addEventListener('visibilitychange', () => { if (document.hidden) { LIVE_HID = Date.now(); if (S.live) saveLive(); } else { if (LIVE_HID && Date.now() - LIVE_HID > 6e4 && !DRAW.hold) liveBack(); if (S.live && P.live) ltPaint(); } });

// Fin de séance : les muscles de cette séance seulement, du plus sollicité (rouge) au moins sollicité (vert).
function finBody() {
  const L = S.live; if (!L || L.kind === 'class') return '';
  const m = logMuscle({items: L.items.filter(it => !it.test).map(it => it.sets ? {ex: it.ex, u: it.u, sets: it.sets.filter(x => x.done)} : {ex: it.ex, ...(it.p || {}), cones: it.tg?.cones, feet: it.tg?.feet, hn: it.tg?.hn, pct: it.p?.pct ?? it.tg?.pct, reps: (it.reps || []).filter(x => x.done)})});
  const mx = Math.max(0, ...Object.values(m)); if (!(mx > 0)) return '';
  const per = {}; for (const [k] of MUS) per[k] = {load: 0, pct: 0}; for (const v of ['front', 'back']) for (const [k] of MZ[v]) per[k] ||= {load: 0, pct: 0};
  for (const [k, v] of Object.entries(m)) { if (!(v > 0)) continue; const r = v / mx; per[k] = {load: v, pct: r >= .66 ? 115 : r >= .33 ? 85 : 45}; }
  const top = Object.entries(m).filter(([, v]) => v / mx >= .66).sort((a, b) => b[1] - a[1]).map(([k]) => MUSI[k]?.n).filter(Boolean).slice(0, 4);
  return `<div class="sec-label">Les muscles de cette séance</div><div class="card livebody fin"><div class="mbody nohit">${musFigure('front', per, null)}${musFigure('back', per, null)}</div>
    <div class="mlegend"><span><i style="background:var(--bad)"></i>très sollicités</span><span><i style="background:var(--warn)"></i>moyennement</span><span><i style="background:var(--good)"></i>peu</span></div>
    ${top.length ? `<p class="small muted" style="margin:8px 2px 0">Le plus travaillé : ${esc(top.join(', ').toLowerCase())}.</p>` : ''}</div>`;
}

/* ---------- v275 : la séance à l'horizontale ----------
   Oscar : « quand je filme, je note la séance et en même temps je prends des vidéos en horizontal […] que je puisse la mettre en version horizontale ».
   Le bouton est en haut à droite de la séance. Il reste tourné d'une page à l'autre tant que la séance est ouverte ; fermer la séance remet l'écran droit. */
var LTN = {on: false, fs: false};
function liveTurnCss(how) { const p = $('#pane'); p.classList.toggle('lturn', !!how); p.classList.toggle('lrot', how === 'css'); }
async function liveTurn(on) { if (on === LTN.on) return; LTN.on = on; oneHap(8); const sc = $('#pane-scroll'), y = sc.scrollTop / Math.max(1, sc.scrollHeight); if (on) { liveTurnCss(innerWidth > innerHeight ? 'os' : 'css'); const h = await oTurn(); if (!LTN.on) { oTurnOff(); return; } LTN.fs = !!document.fullscreenElement; liveTurnCss(h); } else { liveTurnCss(''); oTurnOff(); LTN.fs = false; } requestAnimationFrame(() => { sc.scrollTop = y * sc.scrollHeight; }); }
document.addEventListener('fullscreenchange', () => { if (LTN.on && LTN.fs && !document.fullscreenElement) liveTurn(false); });
const openLive0 = openLive; openLive = function (more) { const c = more?.onClose, phone = !(typeof isPC === 'function' && isPC()); return openLive0({...(phone ? {act: {icon: CRO_ROT, label: 'Mettre la séance à l\'horizontale', fn: () => liveTurn(!LTN.on)}} : {}), ...(more || {}), onClose: () => { if (LTN.on) liveTurn(false); c?.(); }}); };
