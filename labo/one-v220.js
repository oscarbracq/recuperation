/* ================= v220 · Séances : objectif en gris, temps visé, chaussures, Flash à la maison, poignée =================
   Demandes d'Oscar (19/12/2026) :
   · Sous chaque exercice, en gris, le RPE ou le RIR visé (RPE pour les exercices en secondes, RIR pour les répétitions).
     « Valider » garde la valeur visée ; une autre valeur tapée garde la réelle (effFill, déjà en place).
   · Sprint : un temps visé par répétition, du départ à l'arrivée, selon l'intensité et la distance. Facultatif : il est en
     gris dans la case, rien n'est enregistré s'il ne tape rien (son téléphone est souvent dans le sac).
   · Sprint : des chaussures pour chaque exercice (pointes, running, chaussettes, pieds nus).
   · La séance Flash se fait toujours à la maison, avec son matériel (GYM_EQ.maison, barre jusqu'à 130 kg), rien d'inventé.
   · Une poignée en bas à droite de chaque carte pour la déplacer : en séance, dans l'éditeur et dans l'aperçu.
   · Temps de récup : 1'30, l'apostrophe se met toute seule, il ne tape que des chiffres. */

/* ---------- 1. RPE ou RIR visé, en gris sous l'exercice ---------- */
const aimFmt = v => fx(v, v % 1 ? 1 : 0);
function effAimTxt(it, tg, ns) {
  const em = effMode(it), V = [];
  for (let n = 0; n < ns; n++) { const t = effGoal(tg, n); if (t == null) continue; V.push(aimFmt(em === 'rir' ? Math.max(0, 10 - t) : t)); }
  if (!V.length) return '';
  const u = [...new Set(V)];
  return `${em.toUpperCase()} visé : ${u.length === 1 ? u[0] : V.join(' · ')}`;
}
function effAim(it) { const s = effAimTxt(it, it.tg, typeof nSets === 'function' ? nSets(it) : (it.sets || []).length); return s ? `<p class="aim">${esc(s)}</p>` : ''; }

/* ---------- 2. Sprint : le temps visé de chaque répétition ---------- */
// Vitesse en exponentielle (Furusawa 1927 ; Samozino 2016) : v(t) = Vmax·(1 − e^(−t/τ)), τ = 1,2 s, calée sur son record
// du 60 m (moins 0,15 s de réaction : à l'entraînement, le chrono part au premier mouvement). De 60 à 100 m : la fin de
// son 100 m. Au-delà : × (d/100)^1,08. Lancé : d ÷ Vmax. S'il a déjà couru plus vite sur la distance, son temps gagne.
const SPR_TAU = 1.2, SPR_RT = .15;
// v259 : son accélération à lui, si un 30 m filmé et découpé la donne (moins de 6 mois, sans traîneau, courbe bien collée) ; sinon τ = 1,2 s.
function sprTau() { const h = tests().filter(t => t.type === 'hfv' && +t.tau > 0 && !(+t.sled > 0) && (t.r2 == null || +t.r2 >= .995) && t.date >= addDays(TODAY, -180)).sort((a, b) => b.date.localeCompare(a.date))[0]; return h ? clamp(+h.tau, .9, 1.7) : SPR_TAU; }
const sprNum = v => { const x = parseFloat(String(v ?? '').replace(/[″"]/g, '.').replace(',', '.')); return x > 0 ? x : null; };
function sprModel() {
  const sp = S.profile?.sprinter || {}, t60 = sprNum(sp.pb60) || 7.6, t100 = sprNum(sp.pb100);
  const tau = sprTau(), a = Math.max(5.5, t60 - SPR_RT), f = t => t - tau * (1 - Math.exp(-t / tau)), vmax = 60 / f(a);
  const tAt = d => { let lo = 0, hi = 40; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (vmax * f(m) < d) lo = m; else hi = m; } return (lo + hi) / 2; };
  const b100 = t100 ? Math.max(t100 - SPR_RT, tAt(100)) : tAt(100) + .35;
  return {vmax, t: d => d <= 60 ? tAt(d) : d <= 100 ? a + (b100 - a) * (d - 60) / 40 : b100 * Math.pow(d / 100, 1.08)};
}
// Freiné, porté ou sur une pente : le temps du plat n'y a aucun sens, donc pas de temps visé.
const RESISTED = /^(sled|bandres|heavysled|hill|longhill|resband|stairs|downhill|parachute|sand|harness|vest)$/;
function sprBest(d, fly) {
  let b = null;
  for (const l of logs()) for (const it of l.items || []) {
    if (!it.reps || it.res || RESISTED.test(it.ex) || it.ex === 'tempo') continue;
    const f = it.start === 'fly' || it.ex === 'fly' || +it.run > 0; if (f !== !!fly) continue;
    for (const r of it.reps) if (+r.dist === d && +r.t > 0 && (!b || +r.t < b)) b = +r.t;
  }
  return b;
}
/* L'intensité d'une course : celle de la séance, sinon celle de son genre (son coach n'écrit pas toujours le %).
   À fond pour les départs, les lancés et les côtes ; 95 % jusqu'à 150 m et 90 % au-delà : à plusieurs, on ne tient pas le maximum. */
function runQ(it) { const p = it.p || {}, g = it.tg || {}; return {ex: it.ex, seq: Array.isArray(it.reps) && it.reps.length ? it.reps.map(r => +r.dist || 0) : null, dist: it.dist, pct: p.pct ?? g.pct ?? it.pct, start: p.start || g.start || it.start, res: p.res ?? g.res ?? it.res}; }
function runPct(it) { const q = runQ(it), v = +q.pct; if (v > 0) return v; const t = motType(q), d = Math.max(0, ...(q.seq || [+q.dist || 0])); return t === 'tech' ? 85 : t === 'easy' ? 75 : t === 'se' ? d > 150 ? 90 : 95 : 100; }
// En côte, au traîneau, retenu : le temps du plat n'y a aucun sens. Son dernier temps noté sur la même course, sinon rien.
function runLast(it, d) {
  const p = it.p || {}; for (const l of logs()) { const v = []; for (const x of l.items || []) if (x.ex === it.ex && (x.res || '') === (p.res || '')) for (const r of x.reps || []) if (+r.dist === +d && +r.t > 0) v.push(+r.t); if (v.length) return mean(v); } return null;
}
/* L'effort attendu, sur 10 : ce qu'il note d'habitude sur ce genre de course (60 jours), plus dur vers la fin si c'est son habitude.
   Sans note : un repère. Il ne remplace jamais une vraie note. */
var RUN_RPE = {s20: 6, s30: 6, s50: 7, fly: 7, res: 7, hill: 8, se: 8, easy: 5, tech: 5}, RUN_H = null;
function runHist(t) {
  const k = TODAY + '|' + logs().length; if (RUN_H?.k !== k) { RUN_H = {k, m: {}}; const lim = addDays(TODAY, -60);
    for (const l of logs()) if (l.kind === 'track' && l.date >= lim && l.date < TODAY) for (const it of l.items || []) if (Array.isArray(it.reps)) it.reps.forEach((r, j) => { if (+r.rpe > 0) (RUN_H.m[motType(runQ(it))] ||= []).push([it.reps.length > 1 ? j / (it.reps.length - 1) : .5, +r.rpe]); }); }
  return RUN_H.m[t] || [];
}
function runRpe(it, j) {
  const t = motType(runQ(it)), H = runHist(t), n = it.reps?.length || 1; let v = RUN_RPE[t] ?? 7;
  if (H.length > 2) { const mx = mean(H.map(h => h[0])), my = mean(H.map(h => h[1])), s = H.reduce((a, h) => a + (h[0] - mx) ** 2, 0), b = s > 0 ? H.reduce((a, h) => a + (h[0] - mx) * (h[1] - my), 0) / s : 0; v = my + Math.max(0, Math.min(3, b)) * ((n > 1 ? j / (n - 1) : .5) - mx); }
  return Math.max(1, Math.min(10, Math.round(v * 2) / 2));
}
// L'effort de la séance proposé à la fin quand rien n'est noté : ce que ses courses faites demandent, les plus dures en premier.
function runSes(L) {
  const V = L?.kind === 'track' ? L.items.flatMap(it => Array.isArray(it.reps) && exOf(it.ex).u === 'm' ? it.reps.map((r, j) => r.done ? runRpe(it, j) : 0).filter(Boolean) : []).sort((a, b) => b - a) : []; if (!V.length) return null;
  return Math.max(1, Math.min(10, Math.round(.4 * mean(V) + .6 * mean(V.slice(0, Math.max(1, Math.ceil(V.length / 3)))))));
}
function runAim1(it, d) {
  const p = it.p || {}, pct = runPct(it); d = +d;
  if (!pct || !d || p.res || it.tg?.res || RESISTED.test(it.ex) || exOf(it.ex).u === 'min') return null;
  const fly = (p.start || it.tg?.start) === 'fly' || it.ex === 'fly', M = sprModel();
  // Lancé : son élan (20 m sauf s'il est écrit) compte ; après 20 m, il n'est pas encore à sa vitesse maximale.
  const e = fly ? Math.max(5, +(p.run ?? it.tg?.run) || 20) : 0; let best = fly ? M.t(e + d) - M.t(e) : M.t(d);
  const rec = sprBest(d, fly); if (rec && rec < best && rec > best * .9) best = rec;
  return best / (Math.min(100, pct) / 100);
}
const runAimT = (it, j) => { const r = it.reps?.[j]; if (!r) return '–'; const v = runAim1(it, r.dist); if (v) return fx(v, 2); const l = runLast(it, r.dist); return l ? fx(l, 1) : '–'; };
function runAimTxt(it) {
  const pct = runPct(it), ds = [...new Set((it.reps || []).map(r => +r.dist).filter(Boolean))];
  const L = ds.map(d => { const v = runAim1(it, d); return v ? `${d} m en ${fx(v, 2)} s` : ''; }).filter(Boolean);
  return L.length ? `Temps visé à ${pct} % : ${L.join(' · ')}` : '';
}
function runAim(it) { const s = runAimTxt(it); return s ? `<p class="aim">${esc(s)}${iB('vise')}</p>` : ''; }
// L'aperçu de la séance (avant de la commencer) : la même ligne grise.
function planAim(it, trk, raw) {
  const e = exOf(it.ex); if (e.t === 'test' || it.ex === 'warmup' || it.min) return '';
  let s = '';
  if (e.t === 'track' || trk) { const ds = it.seq ? it.seq : [+it.dist].filter(Boolean); s = runAimTxt({ex: it.ex, tg: it, p: {pct: it.pct, start: it.start, res: it.res}, reps: ds.map(d => ({dist: d}))}); }
  else s = effAimTxt(it, it, +it.sets || 1);
  return raw ? s : s ? `<p class="aim">${esc(s)}</p>` : '';
}

/* ---------- 3. Chaussures de chaque bloc de sprint (le choix, une seule fois : labo/one-gear.js) ---------- */
// Ce que dit la séance, sinon ce qu'il avait la dernière fois, sinon : running pour le tempo et les courses longues ou lentes, pointes sinon.
// La paire de course ne se reprend jamais de la dernière fois : c'est la règle des pointes carbone qui les place (labo/one-sp4.js).
function shoeDefault(it) {
  if (it.tg?.shoe) return it.tg.shoe;
  const h = exHistory(it.ex).find(x => x.it?.shoe && x.it.shoe !== 'carbon'); if (h) return h.it.shoe;
  const pct = +(it.p?.pct ?? it.tg?.pct) || 0, d = Math.max(0, ...(it.reps || []).map(r => +r.dist || 0));
  return it.ex === 'tempo' || it.tg?.tw || (pct && pct < 85) || d >= 150 ? 'run' : 'spikes';
}

/* ---------- 4. Flash : toujours faisable à la maison ---------- */
// Le plus proche que la maison permet : mêmes muscles principaux, même famille, puis une vidéo. Jamais de saut à
// réception dure (périostites) : seuls les lancers restent en pliométrie.
function homeSub(ex, used = new Set()) {
  const e = exOf(ex), c = musCoef(ex), main = Object.keys(c).filter(k => c[k] >= .75), fam = famOf(ex) || [];
  const ok = x => x.t === 'gym' && !x.hide && x.id !== ex && !used.has(x.id) && !(painFor(x.id)?.v >= 2) && !backNo(x) && x.cat !== 'Cardio' && !/^db_/.test(x.id) && gymHas('maison', x.id) && !(x.cat === 'Pliométrie' && !PLYO_NOT.test(x.n));
  return EX.filter(ok).map(x => { const d = musCoef(x.id), sh = main.filter(k => (d[k] || 0) >= .75).length;
    return sh ? [x, sh + (fam.includes(x.id) ? 2 : 0) + (x.cat === e.cat ? .3 : 0) + (EX_VID[x.id] || EX_CLIP[x.id] ? .4 : 0) - (/^g_/.test(x.id) ? .2 : 0)] : null; })
    .filter(Boolean).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
}
// Le traîneau n'a pas d'équivalent de muscles : à la maison, la même intention (pousser fort depuis l'arrêt).
const HOME_SUB = {
  sledpush: {ex: 'pinsquat', reps: 3, note: "À la maison, à la place de la poussée de traîneau : départ arrêté sur les sécurités du rack, monte le plus vite possible. Pourquoi : la même poussée depuis l'arrêt qu'en sortie de départ."},
  sleddrag: {ex: 'spanish', reps: 30, u: 's', note: 'À la maison, à la place du traîneau en marche arrière : squat espagnol, élastique derrière les genoux. Pourquoi : quadriceps et tendon rotulien, sans choc.'}};
function homeVer(p) {
  if (!p || p.ver !== 'flash' || p.kind !== 'gym') return p;
  const used = new Set(), items = p.items.map(it => {
    const e = exOf(it.ex); if (e.t !== 'gym' || it.ex === 'warmup') return it;
    const x = gymItem(it, 'maison'), over = GYM_MAX.maison && exOf(x.ex).eq === 'Barre' && +x.kg > GYM_MAX.maison;
    if (gymHas('maison', x.ex) && !over && !used.has(x.ex) && !backNo(exOf(x.ex))) { used.add(x.ex); return x; }
    const h = HOME_SUB[it.ex] && !used.has(HOME_SUB[it.ex].ex) && !(painFor(HOME_SUB[it.ex].ex)?.v >= 2) && !backNo(exOf(HOME_SUB[it.ex].ex)) && gymHas('maison', HOME_SUB[it.ex].ex) ? HOME_SUB[it.ex] : null;
    const s = h ? exOf(h.ex) : homeSub(x.ex, used); if (!s) return null; used.add(s.id);
    const y = {...x, ex: s.id, from: it.ex, note: h ? h.note : 'À la maison, à la place de ' + exOf(it.ex).n.toLowerCase() + '.'}; delete y.kg; delete y.pct; delete y.dist;
    if (h) { y.reps = h.reps; if (h.u) y.u = h.u; else delete y.u; }
    else if (s.u === 's' || isoEx(s.id)) { y.u = 's'; if (unitOf(it) !== 's') y.reps = 30; }
    else { delete y.u; if (unitOf(it) !== 'reps' || !(+y.reps > 1)) y.reps = unitOf(it) === 's' ? 10 : 5; }
    if (!h && s.u !== 'kg') { const o = OUT_EX.find(q => q[0] === s.id); if (o) y.reps = Math.max(+y.reps || 0, o[1]); }
    return y;
  }).filter(Boolean);
  // Le repos long reste au principal et aux gestes de vitesse ; ailleurs, 1 min 30 au plus.
  const own = p.vers?.flash?.items; return {...p, items: own ? items : ssLink(items.map((it, i) => i && !it.link && !flFast(it) && !items[i + 1]?.link && +it.rest > 90 ? {...it, rest: 90, rests: undefined} : it), true), home: true};
}

/* ---------- 5. Temps de récup : 1'30, l'apostrophe se met toute seule ---------- */
const RMASK = '[data-lrs],[data-lrest],[data-edrest],[data-edbrest]';
const rmEndCaret = t => { try { t.setSelectionRange(t.value.length, t.value.length); } catch (er) {} };
document.addEventListener('input', e => {
  const t = e.target; if (!t.matches?.(RMASK) || RSEP.test(t.value)) return;
  const d = t.value.replace(/\D/g, '').replace(/^0+/, '').slice(-4);
  t.value = d ? (x => `${+x.slice(0, -2)}'${x.slice(-2)}`)(d.padStart(3, '0')) : '';
  rmEndCaret(t);
}, true);
// En entrant dans la case, tout est sélectionné : le premier chiffre tapé remplace l'ancien temps (1, 3, 0 → 1'30).
// Ensuite le curseur reste au bout : effacer enlève le dernier chiffre, jamais l'apostrophe.
let rmFocusAt = 0;
document.addEventListener('focusin', e => { const t = e.target; if (!t.matches?.(RMASK)) return; rmFocusAt = performance.now(); setTimeout(() => { try { t.select(); } catch (er) {} }, 0); });
document.addEventListener('click', e => { const t = e.target; if (t.matches?.(RMASK) && performance.now() - rmFocusAt > 400) setTimeout(() => rmEndCaret(t), 0); }, true);
// En quittant la case, 1'90 devient 2'30.
document.addEventListener('change', e => { const t = e.target; if (!t.matches?.(RMASK) || RSEP.test(t.value)) return; const s = parseRest(t.value); if (s != null) t.value = restMask(s); }, true);

/* ---------- 6. La poignée : glisser une carte pour la remettre où on veut ---------- */
// Dès que le doigt bouge, toutes les cartes se replient en barres (le nom seulement) : la séance tient sur un écran et
// la carte attrapée suit le doigt. On lâche : la séance se redéplie, la carte à sa nouvelle place. Au clavier (ordinateur),
// flèche haut / bas sur la poignée.
const GRIP_BTN = '<button type="button" class="grip2" data-grip aria-label="Déplacer l\'exercice (glisser, ou flèches haut et bas)" title="Glisser pour déplacer"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 8h14M5 12h14M5 16h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>';
let GD = null;
const gdScroller = el => el.closest('#pane-scroll, .pane-scroll, #sheet-scroll') || document.querySelector('#pane-scroll') || document.scrollingElement;
// Les blocs dans l'ordre : en séance une carte ou un groupe enchaîné ; dans l'éditeur et l'aperçu, un exercice et ceux
// qui lui sont enchaînés (A1, A2…) bougent ensemble.
function gdUnits(kind, root) {
  if (kind === 'live') return [...root.querySelectorAll(':scope > .lvblk')].map(el => ({els: [el], idx: el.dataset.lvg.split(',').map(Number)}));
  const lk = kind === 'ed' ? 'linked' : 'plink', U = [];
  [...root.querySelectorAll(kind === 'ed' ? ':scope > .edx' : ':scope > .ptab')].forEach((el, n) => {
    const i = kind === 'ed' ? +el.dataset.edi : n;
    if (el.classList.contains(lk) && U.length) { U.at(-1).els.push(el); U.at(-1).idx.push(i); } else U.push({els: [el], idx: [i]});
  });
  return U;
}
const gdRoot = kind => kind === 'live' ? document.querySelector('.lvblk')?.parentElement : kind === 'ed' ? document.querySelector('#ed-list') || document.querySelector('.edx')?.parentElement : document.querySelector('.ptabs[data-ptid]');
const gdBox = u => { const a = u.els[0].getBoundingClientRect(), b = u.els.at(-1).getBoundingClientRect(); return {top: a.top, bottom: b.bottom, mid: (a.top + b.bottom) / 2}; };
function gdTarget(d) { const O = d.U.filter(x => x !== d.u && x.els.length); const to = O.findIndex(x => d.y < gdBox(x).mid); return {O, to: to < 0 ? O.length : to}; }
// Range les exercices : le bloc déplacé va avant le bloc n° « to » des autres (ou à la fin).
function gdApply(kind, root, u, O, to) {
  const A = kind === 'live' ? S.live?.items : kind === 'ed' ? ED?.items : S.plans?.[root.dataset.ptid]?.items; if (!A) return false;
  const mv = [...u.idx].sort((a, b) => a - b), rest = A.map((_, k) => k).filter(k => !mv.includes(k));
  const pos = to < O.length ? rest.indexOf(Math.min(...O[to].idx)) : rest.length;
  const ord = [...rest.slice(0, pos), ...mv, ...rest.slice(pos)];
  if (ord.every((k, n) => k === n)) return false;
  const B = ord.map(k => A[k]), head = B[pos];
  // Le premier exercice déplacé n'est plus enchaîné à celui d'avant.
  // En séance, les exercices finis restent devant, dans leur ordre.
  if (kind === 'live') { if (head.tg?.link) head.tg = {...head.tg, link: false}; S.live.items = B; liveSort(); saveLive(); }
  else if (kind === 'ed') { if (head.link) B[pos] = {...head, link: false}; ED.items = B; }
  else { const id = root.dataset.ptid, p = S.plans[id]; if (head.link) B[pos] = {...head, link: false}; const q = {...p, items: B, updatedAt: new Date().toISOString()}; S.plans = {...S.plans, [id]: q}; dbSet('plans/' + id, q); }
  paneRender();
  return head;
}
// Le bloc qui contient l'exercice déplacé, à sa nouvelle place.
const gdMoved = (kind, r, head, to) => r && (kind === 'live' ? gdUnits(kind, r).find(x => x.idx.some(k => S.live?.items[k] === head)) : gdUnits(kind, r)[to]);
function gdPaint() {
  const d = GD; if (!d?.on) return;
  const el = d.u.els[0], nat = el.getBoundingClientRect().top - d.dy;
  d.dy = d.y - d.off - nat;
  d.u.els.forEach(x => { x.style.transform = `translateY(${d.dy}px)`; });
  const {O, to} = gdTarget(d);
  d.root.querySelectorAll('.gdrop-b, .gdrop-a').forEach(x => x.classList.remove('gdrop-b', 'gdrop-a'));
  if (to < O.length) O[to].els[0].classList.add('gdrop-b'); else O.at(-1)?.els.at(-1).classList.add('gdrop-a');
}
// Près du haut ou du bas de l'écran, la liste défile toute seule, plus vite quand le doigt va plus loin.
function gdLoop() {
  const d = GD; if (!d?.on) return;
  const r = d.sc === document.scrollingElement ? {top: 0, bottom: innerHeight} : d.sc.getBoundingClientRect(), edge = 90;
  const k = d.y < r.top + edge ? d.y - (r.top + edge) : d.y > r.bottom - edge ? d.y - (r.bottom - edge) : 0;
  if (k) { const f = Math.min(1, Math.abs(k) / edge); d.sc.scrollTop += Math.sign(k) * Math.ceil(3 + 22 * f * f); gdPaint(); }
  d.raf = requestAnimationFrame(gdLoop);
}
function gdStart() {
  const d = GD; d.on = true;
  d.u.els.forEach(el => el.classList.add('glift'));
  document.body.classList.add('gdragging');
  // Repliée, la carte attrapée revient sous le doigt.
  const r1 = d.u.els[0].getBoundingClientRect(); d.off = Math.min(28, r1.height / 2);
  d.sc.scrollTop += r1.top - (d.y - d.off);
  if (PREFS?.haptic) navigator.vibrate?.(10);
  gdPaint(); d.raf = requestAnimationFrame(gdLoop);
}
function gdFind(g) {
  const card = g.closest('.lvblk, .edx, .ptab'); if (!card) return null;
  const kind = card.classList.contains('lvblk') ? 'live' : card.classList.contains('edx') ? 'ed' : 'pv', root = card.parentElement;
  if (kind === 'pv' && !root.dataset.ptid) return null;
  let U = gdUnits(kind, root), u = U.find(x => x.els.includes(card)); if (!u) return null;
  // Un exercice enchaîné qu'on sort de son groupe part seul (il n'est plus enchaîné).
  if (u.els[0] !== card) { const k = u.els.indexOf(card), solo = {els: [card], idx: [u.idx[k]]}; u.els.splice(k, 1); u.idx.splice(k, 1); U = [...U, solo]; u = solo; }
  return {kind, root, U, u};
}
document.addEventListener('pointerdown', e => {
  const g = e.target.closest?.('[data-grip]'); if (!g || e.button > 0 || GD) return;
  const f = gdFind(g); if (!f) return;
  e.preventDefault();
  try { g.setPointerCapture(e.pointerId); } catch (er) {}
  const sc = gdScroller(g);
  GD = {...f, g, pid: e.pointerId, y: e.clientY, y0: e.clientY, sc, s0: sc.scrollTop, dy: 0, off: 28, on: false};
});
document.addEventListener('pointermove', e => {
  const d = GD; if (!d || e.pointerId !== d.pid) return; e.preventDefault(); d.y = e.clientY;
  if (!d.on) { if (Math.abs(d.y - d.y0) > 6) gdStart(); return; }
  gdPaint();
}, {passive: false});
function gdEnd(cancel) {
  const d = GD; if (!d) return; GD = null; cancelAnimationFrame(d.raf);
  if (!d.on) return;
  const {O, to} = gdTarget(d);
  d.u.els.forEach(el => { el.classList.remove('glift'); el.style.transform = ''; });
  d.root.querySelectorAll('.gdrop-b, .gdrop-a').forEach(x => x.classList.remove('gdrop-b', 'gdrop-a'));
  document.body.classList.remove('gdragging');
  const head = !cancel && gdApply(d.kind, d.root, d.u, O, to); if (!head) { d.sc.scrollTop = d.s0; return; }
  if (PREFS?.haptic) navigator.vibrate?.(8);
  // Redéplié : on montre l'exercice à sa nouvelle place.
  requestAnimationFrame(() => { const el = gdMoved(d.kind, gdRoot(d.kind), head, to)?.els[0]; if (!el) return;
    const sc = gdScroller(el), top = el.getBoundingClientRect().top - (sc === document.scrollingElement ? 0 : sc.getBoundingClientRect().top);
    sc.scrollTop += top - 72; });
}
document.addEventListener('pointerup', e => { if (GD && e.pointerId === GD.pid) gdEnd(false); });
document.addEventListener('pointercancel', e => { if (GD && e.pointerId === GD.pid) gdEnd(true); });
// Au clavier : flèche haut / bas sur la poignée déplace d'un cran.
document.addEventListener('keydown', e => {
  if (!/^Arrow(Up|Down)$/.test(e.key)) return; const g = e.target.closest?.('[data-grip]'); if (!g || GD) return;
  const f = gdFind(g); if (!f) return; e.preventDefault();
  const k = f.U.indexOf(f.u), O = f.U.filter(x => x !== f.u && x.els.length), to = e.key === 'ArrowUp' ? Math.max(0, k - 1) : Math.min(O.length, k + 1);
  const head = gdApply(f.kind, f.root, f.u, O, to); if (!head) return;
  requestAnimationFrame(() => { const el = gdMoved(f.kind, gdRoot(f.kind), head, to)?.els.at(-1).querySelector(':scope > [data-grip], :scope [data-grip]'); el?.focus(); el?.scrollIntoView({block: 'nearest'}); });
});
