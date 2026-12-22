'use strict';
/* TNR Boîtes · les calculs. Mêmes formules que TNR Athletics quand elles sont bonnes (récupération, sommeil, séance en
   3 versions, eau), refaites quand elles ne l'étaient pas (effort, décision du jour), et les ajouts du plan : budget
   vitesse, garde-fou du planning, coucher cible, assiette qui suit la charge. Les données sûres pèsent plus. */

/* ---------- lire les données ---------- */
const G = (k, f) => D.g[k]?.[f];
const W = (k, f) => D.w[k]?.[f];
const M = (k, f) => D.manual[k]?.[f];
const sleepGoal = () => +D.profile?.sleepGoal || 9;
const bedMin = k => { const b = tmin(G(k, 'bed')); return b == null ? null : b < 18 * 60 ? b + 1440 : b; };   // minutes depuis minuit la veille (2 h = 26 h)
const VAL = {
  hrv: k => G(k, 'hrv'), rhr: k => G(k, 'rhr'), resp: k => G(k, 'resp'),
  lnhrv: k => G(k, 'hrv') ? Math.log(G(k, 'hrv')) : null,
  sleepH: k => G(k, 'sleepS') > 7200 ? G(k, 'sleepS') / 3600 : null,
  sleepPerf: k => VAL.sleepH(k) != null ? clamp(VAL.sleepH(k) / sleepGoal() * 100, 0, 100) : null,
  bed: k => bedMin(k),
  weight: k => W(k, 'weight'), fat: k => W(k, 'fatPct'), muscle: k => W(k, 'muscleKg'), fatKg: k => W(k, 'fatKg'),
  sprint: k => dayFast(k) || null, load: k => sLoad(k).total || null, pain: k => maxPain(k),
  feel: k => feelOf(k), recovery: k => recovery(k)?.score ?? null
};
function series(f, n, end = TODAY) { const out = []; for (let i = n - 1; i >= 0; i--) { const k = addDays(end, -i); const v = VAL[f](k); out.push({k, v: v == null ? null : +v}); } return out; }
function base(f, end = TODAY, n = 28) {
  const v = series(f, n, addDays(end, -1)).map(p => p.v).filter(x => x != null);
  if (v.length < 7) return null;
  const m = mean(v), s = Math.sqrt(mean(v.map(x => (x - m) ** 2))) || 1;
  return {m, sd: s, n: v.length};
}
const avgN = (f, n = 7, end = TODAY) => mean(series(f, n, end).map(p => p.v).filter(v => v != null));
function lastKey(f, from = TODAY, max = 10) { for (let i = 0; i < max; i++) { const k = addDays(from, -i); if (VAL[f](k) != null) return k; } return null; }
const zOf = (v, b) => v == null || !b ? null : (v - b.m) / b.sd;
const sig = z => clamp(.5 + z / 4, 0, 1);

/* ---------- récupération (formule de TNR Athletics) ---------- */
function recovery(k, noPain) {
  const hrv = G(k, 'hrv'); if (hrv == null) return null;
  const bH = base('hrv', k, 60), bR = base('rhr', k, 60), bResp = base('resp', k, 60);
  if (!bH) return null;
  const h7 = avgN('hrv', 7, k);
  const zH = .5 * zOf(hrv, bH) + .5 * zOf(h7, bH);
  const zR = G(k, 'rhr') != null && bR ? zOf(G(k, 'rhr'), bR) : 0;
  const sp = (VAL.sleepPerf(k) ?? 85) / 100;
  let s = 100 * (.45 * sig(zH) + .2 * sig(-zR) + .35 * sp);
  const ill = (bResp && G(k, 'resp') != null && G(k, 'resp') - bResp.m > 1) || (G(k, 'skinTempC') ?? 0) > 1;
  if (ill) s -= 15;
  if (!noPain && (maxPain(k) ?? 0) >= 3) s = Math.min(s, 33);
  return {score: Math.round(clamp(s, 1, 99)), ill};
}
const zoneOf = s => s == null ? 'none' : s >= 67 ? 'good' : s >= 34 ? 'warn' : 'bad';

/* ---------- la VFC en tendance : la moyenne sur 7 jours du logarithme (Plews 2012), contre ta normale de 60 jours ---------- */
function hrvTrend(k = TODAY) {
  const kk = lastKey('hrv', k, 3); if (!kk) return null;
  const s7 = series('lnhrv', 7, kk).map(p => p.v).filter(v => v != null); if (s7.length < 4) return null;
  const b = base('lnhrv', addDays(kk, -6), 60); if (!b) return null;
  const m7 = mean(s7), z = (m7 - b.m) / b.sd;
  return {k: kk, m7: Math.exp(m7), base: Math.exp(b.m), z, pct: (Math.exp(m7) / Math.exp(b.m) - 1) * 100, low: z < -.5, vlow: z < -1, high: z > .5};
}
function rhrTrend(k = TODAY) {
  const kk = lastKey('rhr', k, 3); if (!kk) return null;
  const s7 = series('rhr', 7, kk).map(p => p.v).filter(v => v != null); if (s7.length < 4) return null;
  const b = base('rhr', addDays(kk, -6), 60); if (!b) return null;
  const m7 = mean(s7), z = (m7 - b.m) / b.sd;
  return {k: kk, m7, base: b.m, z, d: m7 - b.m, high: z > 1};
}

/* ---------- ressenti, douleurs, maladie ---------- */
const WELL = [['slq', 'Sommeil ressenti', 'très mauvais', 'excellent'], ['fat', 'Fatigue', 'épuisé', 'très frais'], ['sor', 'Courbatures', 'très fortes', 'aucune'],
  ['str', 'Stress', 'très stressé', 'très détendu'], ['mood', 'Humeur', 'très basse', 'excellente'], ['mot', "Envie de t'entraîner", 'aucune', 'à fond']];
function feelOf(k) { const w = M(k, 'well'); if (!w) return null; const v = WELL.map(([id]) => w[id]).filter(x => x != null); return v.length >= 3 ? mean(v) : null; }
function pains(k) { const p = {...(M(k, 'pains') || {})}; if (M(k, 'pain') != null && !Object.keys(p).length) p['Dos'] = M(k, 'pain'); return p; }
function maxPain(k) { const v = Object.values(pains(k)).map(Number); return v.length ? Math.max(...v) : null; }
function painNow(k = TODAY) {
  const out = {}; for (let i = 2; i >= 0; i--) Object.assign(out, pains(addDays(k, -i)));
  return Object.entries(out).filter(([, v]) => +v > 0).map(([l, v]) => ({l, v: +v, ks: [...new Set(PAIN_MUS.filter(([re]) => re.test(l)).flatMap(([, x]) => x))]}));
}
// Une douleur qui monte : plus haute aujourd'hui qu'il y a 2 à 4 jours, sur le même endroit.
function painRising(k = TODAY) {
  const now = pains(k), out = [];
  for (const [l, v] of Object.entries(now)) { const old = [2, 3, 4].map(i => +(pains(addDays(k, -i))[l] ?? -1)).filter(x => x >= 0); if (old.length && +v > Math.max(...old)) out.push({l, v: +v, from: Math.max(...old)}); }
  return out;
}
const painWords = l => String(l).replace(/[()]/g, '').replace(/ G$/, ' gauche').replace(/ D$/, ' droite').replace(/\s+/g, ' ').toLowerCase();
const sickOf = k => (M(k, 'sick') || []).map(id => SICK.find(s => s[0] === id)).filter(Boolean);
// La règle du cou : au-dessus du cou (nez, gorge) = séance allégée possible ; en dessous (fièvre, poitrine, tout le corps) = repos.
function sickLevel(k = TODAY) { const L = sickOf(k); if (!L.length) return null; return L.some(s => s[2] === 'gen' || s[2] === 'poit') ? 'rest' : L.some(s => s[2] === 'dig') ? 'light' : 'light'; }

/* ---------- la bibliothèque d'exercices (5 147, reprise de TNR Athletics) ---------- */
let EXL = null; const EXM = new Map();
const MUSK = ['glutes', 'hams', 'quads', 'calves', 'soleus', 'foot', 'pero', 'tib', 'adduct', 'psoas', 'gmed', 'piri', 'erect', 'ql', 'abs', 'obl', 'transv', 'lats', 'rhomb', 'traps', 'shoul', 'rotat', 'serr', 'pecs', 'tri', 'bi', 'forearm'];
const SPRINT_CATS = ['Accélération', 'Vitesse max', 'Endurance de vitesse', 'Résistance'];
async function exLoad() {
  if (EXL) return EXL;
  try {
    const r = await fetch('ex.json?v=1'); EXL = await r.json();
    for (const x of EXL.L) EXM.set(x[0], {id: x[0], n: x[1], t: ['gym', 'track', 'test'][x[2]], cat: EXL.cats[x[3]], u: x[4], vid: x[5], eq: EXL.eqs[x[6]], hide: !!x[7], ms: x[8]});
    dirty();
  } catch (e) { EXL = {L: [], fam: []}; }
  return EXL;
}
const exOf = id => EXM.get(id) || {id, n: id ? cap(String(id).replace(/^g_/, '').replace(/_/g, ' ')) : 'Exercice', t: 'gym', cat: '', u: '', ms: ''};
const exName = id => exOf(id).n;
function musCoef(id) { const e = EXM.get(id); if (!e || !e.ms) return {}; const o = {}; for (let i = 0; i + 1 < e.ms.length; i += 2) o[MUSK[e.ms.charCodeAt(i) - 48]] = (e.ms.charCodeAt(i + 1) - 48) / 20; return o; }
function painFor(ex, k = TODAY) { const c = musCoef(ex); let best = null; for (const pn of painNow(k)) { const hit = pn.ks.filter(x => (c[x] || 0) >= .5); if (hit.length && (!best || pn.v > best.v)) best = {...pn, hit}; } return best; }
function subFor(ex, ks) {
  const e = exOf(ex), c = musCoef(ex), main = Object.keys(c).filter(x => c[x] >= .75 && !ks.includes(x));
  let best = null, bs = 0;
  for (const x of EXM.values()) {
    if (x.t !== e.t || x.hide || x.id === ex || x.cat === 'Cardio' || x.id.startsWith('g_')) continue;
    const d = musCoef(x.id); if (ks.some(k => (d[k] || 0) >= .25)) continue;
    const sh = main.filter(k => (d[k] || 0) >= .5).length; if (!sh) continue;
    const s = sh + (x.eq === e.eq ? .5 : 0) + (x.cat === e.cat ? .3 : 0); if (s > bs) { bs = s; best = x; }
  }
  return best;
}

/* ---------- séances : celles faites (training) et celles prévues (plans + settings/training.dated) ---------- */
// Un nom de séance coupé par TNR au milieu d'une parenthèse (« … (allég ») : on retire la parenthèse inachevée.
const nmClean = s => { s = String(s || ''); return (s.match(/\(/g) || []).length > (s.match(/\)/g) || []).length ? s.replace(/\s*\([^()]*$/, '') : s; };
const logs = () => Object.values(D.logs).filter(l => l && !l.deleted).sort((a, b) => (b.date + (b.start || '')).localeCompare(a.date + (a.start || '')));
const logsOn = k => logs().filter(l => l.date === k);
const kindDone = (k, kind) => logsOn(k).some(l => l.kind === kind);
function tdvPlanN(n) {
  for (const p of D.tdv?.plans || []) {
    const s = (p.name || '').split(' · ')[0];
    const nums = [...s.matchAll(/(\d+)\s*à\s*(\d+)|(\d+)/g)].flatMap(m => m[1] ? Array.from({length: +m[2] - +m[1] + 1}, (_, i) => +m[1] + i) : [+m[3]]);
    if (nums.includes(n)) return {...p, n, name: 'Séance ' + n, title: (p.name || '').split(' · ').slice(1).join(' · ')};
  }
  return null;
}
const planById = id => D.plans[id] && !D.plans[id].deleted ? {id, ...D.plans[id]} : (D.tdv?.plans || []).find(p => p.id === id) || null;
const planOf = v => !v ? null : String(v).startsWith('n:') ? tdvPlanN(+String(v).slice(2)) : planById(v);
const dKey = (k, kind) => kind === 'track' ? k + '|t' : k;
function planForK(k, kind) {
  const a = planOf(D.tset.dated?.[k]);
  if (kind === 'track') return planOf(D.tset.dated?.[k + '|t']) || (a?.kind === 'track' ? a : null);
  return a && a.kind !== 'track' ? a : null;
}
// Les séances prévues d'un jour (muscu le matin, piste le soir), sans celles retirées pour ce jour.
function daySessions(k) {
  const out = [];
  for (const kind of ['gym', 'track']) {
    const p = planForK(k, kind); if (!p) continue;
    const sk = D.tset.skip?.[k + '|' + (kind === 'track' ? 'track' : 'gym')] || D.tset.skip?.[dKey(k, kind)];
    if (sk) continue;
    out.push({kind, p, done: logsOn(k).find(l => l.plan === p.id || (l.kind === kind && !l.plan)) || null});
  }
  for (const id of D.tset.more?.[k + '|gym'] || []) { const p = planById(id); if (p) out.push({kind: p.kind === 'track' ? 'track' : 'gym', p, extra: true, done: logsOn(k).find(l => l.plan === p.id) || null}); }
  return out;
}
const isHigh = k => daySessions(k).length > 0 || logsOn(k).some(l => l.kind !== 'extra');
// Le gymnase de la séance : certains exercices changent selon la salle (machine différente).
const gymOf = p => D.tset.gymPlan?.[p?.id] || null;
function gymSwap(items, gym) { const V = D.tset.gymVar?.[gym]; if (!V) return items; return items.map(it => V[it.ex] ? {...it, ex: V[it.ex], note: (it.note ? it.note + ' · ' : '') + 'remplace ' + exName(it.ex).toLowerCase() + ' dans cette salle'} : it); }

/* ---------- mètres rapides : 90 % ou plus de la vitesse max, en accélération, vitesse max, endurance de vitesse, résisté ---------- */
const itemFast = it => { const e = exOf(it.ex); if (!SPRINT_CATS.includes(e.cat)) return 0; if (it.pct != null && +it.pct < 90) return 0;
  if (Array.isArray(it.reps)) return sum(it.reps.map(r => +r.dist || 0));
  if (Array.isArray(it.seq)) return sum(it.seq) * (+it.blocks || 1);
  return (+it.reps || 0) * (+it.dist || 0) * (+it.sets || 1); };
const planFast = p => p ? sum((p.items || []).map(itemFast)) : 0;
function dayFast(k) { const L = logsOn(k).filter(l => l.kind === 'track'); const fromLogs = sum(L.map(l => +l.sprintM || 0)); const man = M(k, 'fromTraining') ? 0 : +(M(k, 'sprintM') || 0); return Math.max(fromLogs, man); }
function weekFast(ws) { let s = 0; for (let i = 0; i < 7; i++) s += dayFast(addDays(ws, i)); return s; }
const lightWeek = (k = TODAY) => !!(D.app?.light && D.app.light >= k && daysBetween(k, D.app.light) <= 13);
// Le budget vitesse de la semaine : ta moyenne des 4 semaines d'avant, plus 10 % (jamais plus de +10 % d'une semaine à l'autre,
// skill coach-sprint, Haugen 2019). 200 m au moins pour garder la vitesse. Semaine allégée : −35 %.
function budget(ws = monday(TODAY)) {
  const prev = [1, 2, 3, 4].map(i => weekFast(addDays(ws, -7 * i)));
  const chronic = mean(prev);
  let b = Math.max(200, Math.round(chronic * 1.1 / 10) * 10);
  const light = lightWeek(ws) || lightWeek(addDays(ws, 6));
  if (light) b = Math.round(b * .65 / 10) * 10;
  return {b, chronic, prev, light};
}
// La semaine en cours : fait + prévu (version conseillée), face au budget.
function weekPlan(ws = monday(TODAY)) {
  const days = [...Array(7)].map((_, i) => addDays(ws, i));
  let done = 0, plan = 0; const L = [];
  for (const k of days) {
    const f = dayFast(k); done += f;
    if (k >= TODAY) for (const s of daySessions(k)) if (s.kind === 'track' && !s.done) { const m = planFast(s.p); plan += m; L.push({k, s, m}); }
  }
  return {done, plan, total: done + plan, days, L, ...budget(ws)};
}
// Jours depuis la dernière vitesse max (ou un sprint qui en approche : 50 m ou plus à fond).
function lastVmax(k = TODAY) {
  for (let i = 0; i < 60; i++) {
    const d = addDays(k, -i);
    const hit = logsOn(d).some(l => l.kind === 'track' && (l.items || []).some(it => { const e = exOf(it.ex); const far = Array.isArray(it.reps) && it.reps.some(r => +r.dist >= 50);
      return (e.cat === 'Vitesse max' || e.cat === 'Endurance de vitesse' || (e.cat === 'Accélération' && far)) && (it.pct == null || +it.pct >= 90); }));
    if (hit) return {k: d, days: i};
  }
  return null;
}

/* ---------- la charge : RPE × durée (Foster 2001), la mesure validée ; le cœur seulement pour le vélo et la course ---------- */
const GYM_RE = /strength|fitness_equipment|hiit|cardio_training|training/;
const restHr = () => base('rhr', TODAY, 60)?.m ?? 55;
function trimpOf(a) { if (!a.avgHr || !a.min) return 0; const r = restHr(), hmax = D.hrMax || 195, x = clamp((a.avgHr - r) / (hmax - r), 0, 1); return a.min * x * .64 * Math.exp(1.92 * x); }
function sLoad(k) {
  const parts = [];
  const gR = M(k, 'gymRpe'), tR = M(k, 'trackRpe');
  for (const l of logsOn(k)) if (l.rpe && l.min) parts.push({t: l.kind === 'track' ? 'Piste' : l.kind === 'gym' ? 'Muscu' : (l.name || 'Exercice en plus'), rpe: +l.rpe, min: +l.min, v: +l.rpe * +l.min, sure: true});
  if (!logsOn(k).some(l => l.kind === 'gym') && gR) parts.push({t: 'Muscu', rpe: gR, min: M(k, 'gymMin') || 90, v: gR * (M(k, 'gymMin') || 90), sure: true});
  if (!logsOn(k).some(l => l.kind === 'track') && tR) parts.push({t: 'Piste', rpe: tR, min: M(k, 'trackMin') || 75, v: tR * (M(k, 'trackMin') || 75), sure: true});
  for (const a of M(k, 'acts') || []) if (a.min) parts.push({t: cap(a.t || 'Activité'), rpe: a.rpe || 5, min: a.min, v: (a.rpe || 5) * a.min, sure: true});
  // Vélo et course de la montre (pas la séance de muscu ou de piste, déjà comptée par le RPE) : TRIMP ramené en RPE × min.
  for (const a of G(k, 'acts') || []) {
    if (!/cycling|running|walking|biking/.test(a.type || '') || GYM_RE.test(a.type || '')) continue;
    if (/running|track/.test(a.type) && (tR || logsOn(k).some(l => l.kind === 'track'))) continue;
    const v = trimpOf(a) * 4; if (v > 20) parts.push({t: /cycling|biking/.test(a.type) ? 'Vélo' : /walking/.test(a.type) ? 'Marche' : 'Course', min: a.min, v, hr: a.avgHr, sure: false});
  }
  const bk = (G(k, 'trips') || []).reduce((s, t) => s + trimpOf(t) * 4, 0);
  if (bk > 20) parts.push({t: 'Trajets à vélo', min: G(k, 'bikeMin') || null, v: bk, sure: false});
  return {parts, total: Math.round(sum(parts.map(p => p.v)))};
}
// L'effort du jour sur 21, refait : il part de RPE × durée (et du cœur seulement pour le vélo et la course).
const toEffort = L => L > 0 ? clamp(21 * Math.log(1 + L / 12) / Math.log(1 + 2800 / 12), 0, 21) : 0;
const EFFORT = [[0, 10, 'Léger'], [10, 14, 'Modéré'], [14, 18, 'Soutenu'], [18, 21.01, 'Maximal']];
const effortLevel = v => (EFFORT.find(([a, b]) => v < b) || EFFORT[3])[2];
function weekLoad(ws) { let s = 0; for (let i = 0; i < 7; i++) s += sLoad(addDays(ws, i)).total; return s; }

/* ---------- la séance en 3 versions (reprise de TNR Athletics) ---------- */
const SVER = [['full', 'Complète'], ['light', 'Allégée'], ['flash', 'Flash']];
const VNAME = {full: 'Complète', light: 'Allégée', flash: 'Flash', rest: 'Repos', none: 'Jour bas'};
function sessVer(p0, v, k = TODAY) {
  if (!p0) return p0;
  let p = {...p0, items: gymSwap(p0.items || [], gymOf(p0))};
  if (!v || v === 'full') return {...p, ban: [], ver: 'full'};
  const own = p.vers?.[v]?.items ? {...p, ...p.vers[v]} : null;
  if (own) p = own;
  const isTrack = it => exOf(it.ex).t === 'track', mi = p.items.findIndex(x => exOf(x.ex).t !== 'test'), lim = v === 'flash' ? 2 : 3, ban = [];
  let L = p.items.map((it, i) => ({...it, _i: i})).filter(it => exOf(it.ex).t !== 'test' || v !== 'flash');
  L = L.flatMap(it => {
    const pn = exOf(it.ex).t === 'test' ? null : painFor(it.ex, k);
    if (!pn || pn.v < lim) return [it];
    const why = pn.l + ' ' + pn.v + '/10';
    if (isTrack(it)) { ban.push({ex: it.ex, cap: true, why}); return [{...it, pct: Math.min(+it.pct || 100, 80), ...(it.start === 'blocks' || /bloc/i.test(exName(it.ex)) ? {start: 'stand'} : {})}]; }
    const sub = subFor(it.ex, pn.hit);
    if (sub) { ban.push({ex: it.ex, to: sub.id, why}); return [{...it, ex: sub.id, pct: undefined, note: 'Remplace ' + exName(it.ex).toLowerCase() + ' : ' + why}]; }
    ban.push({ex: it.ex, why}); return [];
  });
  if (own) return {...p, items: L.map(({_i, ...x}) => x), ban, ver: v};
  if (v === 'flash' && L.length > 3) { const last = L.at(-1); L = [...L.slice(0, 2), last]; }
  L = L.map(it => {
    const x = {...it}, main = it._i === mi; delete x._i;
    if (isTrack(it)) {
      const f = v === 'flash' ? .5 : 2 / 3;
      if (x.seq) x.blocks = Math.max(1, Math.ceil((+x.blocks || 1) * f)); else if (+x.reps) x.reps = Math.max(1, Math.ceil(+x.reps * f));
      x.pct = Math.min(+x.pct || 100, v === 'flash' ? 85 : 90); return x;
    }
    const s = +x.sets || 1;
    x.sets = v === 'flash' ? Math.min(s, main ? 3 : 2) : main || s <= 2 ? s : Math.round(s * 2 / 3);
    if (v === 'light' && !main && s <= 2 && +x.reps >= 6 && x.u !== 's') x.reps = Math.round(+x.reps * .75);
    if (Array.isArray(x.rests)) x.rests = x.rests.slice(0, x.sets);
    return x;
  });
  // En contraste (squat puis saut), l'exercice lié garde autant de séries que celui qu'il suit : on les fait par paires.
  for (let i = 1; i < L.length; i++) if (L[i].link && !isTrack(L[i]) && !isTrack(L[i - 1])) L[i].sets = L[i - 1].sets;
  return {...p, items: L, ban, ver: v};
}
// Durée estimée d'une séance (en minutes, arrondie à 5).
function estMin(p) {
  if (!p) return 0;
  const warm = p.warm?.sel?.length ? Math.min(20, p.warm.sel.length * 1.6) : 0;
  const t = (p.items || []).reduce((s, it) => {
    if (it.min) return s + +it.min;
    const n = Array.isArray(it.seq) ? it.seq.length * (+it.blocks || 1) : (+it.sets || 1) * (exOf(it.ex).t === 'track' ? (+it.reps || 1) : 1);
    const work = exOf(it.ex).t === 'track' ? n * 0.4 : n * 0.7;
    return s + work + n * (+it.rest || (exOf(it.ex).t === 'track' ? 180 : 90)) / 60;
  }, 0);
  return Math.round((warm + t + (p.cool?.min || 0)) / 5) * 5;
}

/* ---------- la décision du jour : ce qui est sûr décide (douleur, maladie, ressenti, VFC sur 7 jours), une nuit seule ne décide rien ---------- */
const VORDER = {full: 0, light: 1, flash: 2, rest: 3};
function decide(k = TODAY) {
  const ses = daySessions(k).filter(s => !s.done), sig2 = [], why = [];
  let v = 'full';
  const up = (to, txt, sure = true) => { if (VORDER[to] > VORDER[v]) v = to; why.push(txt); sig2.push({to, txt, sure}); };
  const pn = painNow(k), pm = Math.max(0, ...pn.map(x => x.v)), pTop = pn.sort((a, b) => b.v - a.v)[0];
  if (pm >= 5) up('flash', `douleur ${pm}/10 (${painWords(pTop.l)})`); else if (pm >= 3) up('light', `douleur ${pm}/10 (${painWords(pTop.l)})`);
  const sk = sickLevel(k); if (sk === 'rest') up('rest', 'signes de maladie sous le cou'); else if (sk) up('light', 'signes de maladie au-dessus du cou');
  const f = feelOf(k);
  if (f != null && f <= 1.8) up('flash', `ressenti très bas (${fx(f, 1)} sur 5)`); else if (f != null && f <= 2.4) up('light', `ressenti bas (${fx(f, 1)} sur 5)`);
  const ht = hrvTrend(k), rt = rhrTrend(k), slH = VAL.sleepH(lastKey('sleepH', k, 2) || k);
  const soft = [];
  if (ht?.vlow) up('light', `VFC sur 7 jours à ${fx(ht.pct)} % de ta normale`); else if (ht?.low) soft.push(`VFC sur 7 jours un peu basse (${fx(ht.pct)} %)`);
  if (rt?.high) soft.push(`FC de repos sur 7 jours +${fx(rt.d, 0)} bpm`);
  if (slH != null && slH < 6) soft.push(`nuit courte (${durH(slH)})`);
  if (f != null && f <= 3 && f > 2.4) soft.push(`ressenti moyen (${fx(f, 1)})`);
  if (soft.length >= 2) up('light', soft.slice(0, 2).join(' et '), true); else if (soft.length) why.push(soft[0]);
  const y = logsOn(addDays(k, -1)).reduce((a, l) => a + (+l.rpe || 0) * (+l.min || 0), 0);
  if (y >= 900) up('light', 'grosse journée hier (' + fx(y) + ' RPE × min)');
  if (lightWeek(k)) up('light', 'semaine allégée');
  const wp = weekPlan(monday(k)), hasTrack = ses.some(s => s.kind === 'track');
  if (hasTrack && wp.total > wp.b) up('light', `budget vitesse dépassé (${fx(wp.total)} m prévus pour ${fx(wp.b)} m)`);
  if (!ses.length) return {v: daySessions(k).length ? 'done' : 'none', why, sig: sig2, ses, pm, f, ht, rt, slH};
  return {v, why: why.length ? why : ['aucun signe de fatigue'], sig: sig2, ses, pm, f, ht, rt, slH};
}
// La version choisie pour une séance (gardée comme dans TNR Athletics : settings/app.sver["jour|kind"]).
const chosenVer = (k, kind) => D.app?.sver?.[k + '|' + kind] || null;
const verFor = (k, kind) => chosenVer(k, kind) || (k === TODAY ? (decide(k).v === 'rest' ? 'flash' : decide(k).v) : 'full');

/* ---------- le garde-fou du planning : il prévient avant la semaine, pas après ---------- */
function guard(k0 = TODAY) {
  const out = [], days = [...Array(8)].map((_, i) => addDays(k0, i));
  const wp = weekPlan(monday(k0));
  if (wp.total > wp.b) out.push({lvl: 'bad', t: `Cette semaine : ${fx(wp.total)} m rapides prévus pour un budget de ${fx(wp.b)} m.`, s: 'Prends la version allégée de la prochaine piste, ou garde l\'intensité et coupe des répétitions.'});
  const nw = monday(addDays(k0, 7)), wn = weekPlan(nw); if (wn.plan > 0 && wn.plan > wn.b) out.push({lvl: 'fix', t: `Semaine prochaine : ${fx(wn.plan)} m prévus pour ${fx(wn.b)} m de budget.`, s: 'Le coach peut retirer une série maintenant.'});
  const sp = days.filter(k => daySessions(k).some(s => s.kind === 'track' && planFast(s.p) > 0));
  for (let i = 1; i < sp.length; i++) if (daysBetween(sp[i - 1], sp[i]) === 1) out.push({lvl: 'fix', t: `Deux pistes rapides de suite : ${fmtShort(sp[i - 1])} et ${fmtShort(sp[i])}.`, s: 'Laisse 48 h entre deux séances de vitesse.'});
  for (const k of sp) { const prev = addDays(k, -1); const g = daySessions(prev).find(s => s.kind === 'gym'); if (g && (g.p.items || []).some(it => /squat|deadlift|hbdl|hipthrust|rdl|clean/.test(it.ex) && +it.pct >= 80))
    out.push({lvl: 'fix', t: `Muscu lourde la veille de la piste du ${fmtShort(k)}.`, s: 'Le lourd la veille ralentit le sprint : mets-le le même jour, le matin.'}); }
  const lv = lastVmax(k0), nextSp = sp[0];
  if (lv && lv.days > 10 && nextSp) out.push({lvl: 'fix', t: `${lv.days} jours sans vitesse max avant la piste du ${fmtShort(nextSp)}.`, s: 'Reprends à la moitié du volume : 3 à 4 × 20 à 30 m lancés à 95 % (Malone 2017).'});
  if (!sp.length && D.profile?.sprinter) out.push({lvl: 'info', t: 'Aucune piste rapide dans les 7 jours.', s: 'Touche la vitesse max chaque semaine, en petite dose (150 à 300 m) : elle protège les ischios.'});
  const pn = painNow(k0).filter(p => p.v >= 3 && p.ks.some(x => ['hams', 'calves', 'soleus', 'quads', 'adduct', 'psoas', 'tib', 'foot', 'erect'].includes(x)));
  if (pn.length && sp.some(k => daysBetween(k0, k) <= 2)) out.push({lvl: 'bad', t: `Douleur ${pn[0].v}/10 (${painWords(pn[0].l)}) et piste dans 2 jours.`, s: 'Pas de sprint à fond tant qu\'elle dépasse 2/10 : demande l\'avis du kiné.'});
  if (D.profile?.trackInjury && sp.length && !kineOk('sprint')) out.push({lvl: 'info', t: 'Pas de feu vert du kiné noté pour le sprint à fond.', s: 'Note-le dans Récup, Douleurs, dès qu\'il te le donne.'});
  const lw = D.app?.light; if (lw && daysBetween(lw, k0) >= 21) out.push({lvl: 'info', t: `Dernière semaine allégée il y a ${Math.round(daysBetween(lw, k0) / 7)} semaines.`, s: 'Une semaine allégée toutes les 3 à 4 semaines (volume −30 à 40 %).'});
  return out;
}
// Feu vert du kiné (Récup, Douleurs) : rangé dans settings/boites.kine.
const kineOk = what => (D.bx?.kine || []).some(x => x.ok && x.what === what && (!x.until || x.until >= TODAY));

/* ---------- le coucher cible : l'heure de lever du lendemain, moins le besoin de sommeil ; on recale d'1 h par nuit au plus ---------- */
function wakeNeed(k) {
  // Lever : 1 h 30 avant la première séance du matin, sinon la fin du sommeil du planning, sinon 8 h 30.
  const blocks = planDay(k), sl = blocks.find(b => b.c === 'sommeil' && tmin(b.a) === 0), first = blocks.find(b => (b.c === 'muscu' || b.c === 'athle') && tmin(b.a) < 13 * 60);
  if (first) return tmin(first.a) - 90;
  if (sl) return tmin(sl.b);
  return daySessions(k).some(s => s.kind === 'gym') ? 8 * 60 + 30 : 9 * 60;
}
function planDay(k) {
  const P = D.planning; if (!P) return [];
  const own = P.days?.[k]; if (own) return own;
  const wk = P.saison === 'ete' ? P.weekEte : P.week; const d = wdOf(k);
  return (wk && (wk[d] || wk[String(d)])) || (P.week && (P.week[d] || P.week[String(d)])) || [];
}
function bedTarget(k = TODAY) {
  const wake = wakeNeed(addDays(k, 1)), need = sleepGoal() * 60, ideal = wake + 1440 - need - 15;   // en minutes depuis minuit la veille
  // Après des couchers tardifs, on recale d'1 h comme le coach récup : ce soir au plus 1 h après l'heure idéale, puis l'heure idéale.
  const recent = [0, 1].map(i => bedMin(addDays(k, -i))).filter(v => v != null), last = recent.length ? Math.max(...recent) : null;
  let t = ideal, shift = false;
  if (last != null && last - ideal > 60) { t = Math.min(last - 60, ideal + 60); shift = true; }
  return {t: Math.round(t / 15) * 15, ideal: Math.round(ideal / 15) * 15, wake, need, avg: last, shift};
}
// Les couchers cibles des 7 prochains soirs, avec le recalage progressif.
function bedPlan(k0 = TODAY) {
  const out = []; let prev = bedTarget(k0);
  out.push(prev.t);
  for (let i = 1; i < 7; i++) { const k = addDays(k0, i), wake = wakeNeed(addDays(k, 1)), ideal = Math.round((wake + 1440 - sleepGoal() * 60 - 15) / 15) * 15; const t = Math.max(ideal, prev.t - 60); out.push(t); prev = {t}; }
  return out;
}

/* ---------- l'assiette ---------- */
const MEALS = [['breakfast', 'Petit-déjeuner'], ['lunch', 'Déjeuner'], ['snack', 'Collation'], ['dinner', 'Dîner']];
const FUEL_PLAN_FROM = '2026-11-02';
const menuById = id => (D.fset?.menus || []).find(m => m.id === id) || null;
const menuOfDay = k => { const d = D.fset?.menuDated?.[k], w = D.fset?.menuWeek?.[monday(k)]; return (d && menuById(d)) || (w && menuById(w)) || null; };
const menuFor = k => menuOfDay(k)?.items || D.fset?.menu || menuById('wM1')?.items || [];
function fday(k) {
  const d = D.fuel[k];
  if (d && (d.items?.length || k >= FUEL_PLAN_FROM)) return d;
  return d || (D.fset?.planFill !== false && k >= FUEL_PLAN_FROM && k <= TODAY ? {items: structuredClone(menuFor(k)), fromPlan: true} : {items: []});
}
const totals = L => L.reduce((t, x) => ({kcal: t.kcal + (+x.kcal || 0), p: t.p + (+x.p || 0), c: t.c + (+x.c || 0), f: t.f + (+x.f || 0)}), {kcal: 0, p: 0, c: 0, f: 0});
const bodyW = (k = TODAY) => avgN('weight', 7, k) ?? W(lastKey('weight', k, 30) || k, 'weight') ?? D.profile?.weight ?? 80;
// Glucides selon la charge du jour (Burke 2011 ; skill nutrition-sport) : jour bas 3 à 4 g/kg, entraînement 4 à 6, grosse journée 5 à 7.
function carbNeed(k = TODAY) {
  const w = bodyW(k), ses = daySessions(k), L = sLoad(k).total, planned = sum(ses.filter(s => !s.done).map(s => (+verMin(s, k) || estMin(s.p)) * 6.5));
  const load = L + planned, fast = dayFast(k) + sum(ses.filter(s => s.kind === 'track' && !s.done).map(s => planFast(s.p)));
  const lvl = load >= 900 || ses.length >= 2 ? 'big' : load > 150 || ses.length ? 'train' : 'low';
  const gkg = {low: [3, 4], train: [4, 6], big: [5, 7]}[lvl];
  return {w, lvl, gkg, lo: Math.round(gkg[0] * w), hi: Math.round(gkg[1] * w), mid: Math.round((gkg[0] + gkg[1]) / 2 * w), load, fast,
    txt: {low: 'jour bas', train: 'jour d\'entraînement', big: 'grosse journée'}[lvl]};
}
const verMin = (s, k) => estMin(sessVer(s.p, verFor(k, s.kind), k));
// Énergie (comme TNR Athletics) : base de Katch-McArdle sur la masse maigre (Withings), × 1,4 pour la vie de tous les jours,
// plus les séances (RPE) et le vélo.
function energyNeed(k = TODAY) {
  const w = bodyW(k), fp = avgN('fat', 7, k) ?? W(lastKey('fat', k, 30) || k, 'fatPct'), lbm = fp != null ? w * (1 - fp / 100) : null;
  const h = D.profile?.height || 177, age = D.profile?.birthYear ? +k.slice(0, 4) - D.profile.birthYear : 22;
  const bmr = Math.round(lbm ? 370 + 21.6 * lbm : 10 * w + 6.25 * h - 5 * age + 5), rest = Math.round(bmr * 1.4);
  const met = r => Math.max(0, 1 + .6 * r) * w / 60;
  let act = 0;
  for (const p of sLoad(k).parts) act += p.rpe ? met(p.rpe) * (p.min || 0) : (p.v / 4) * .9;
  for (const s of daySessions(k).filter(s => !s.done)) act += met(s.kind === 'track' ? 7 : 6.5) * (verMin(s, k) || 75);
  return {bmr, rest, act: Math.round(act), total: Math.round((rest + act) / 10) * 10, lbm, w};
}
// L'eau (comme TNR Athletics v206) : 2 gourdes de 1 L (pleines d'office), 3 gourdes d'entraînement de 0,8 L, 3 verres des compléments.
const TB_L = .8, WQ_CL = [.1, .1, .2], WQ_FROM = '2026-12-05';
const wnum = x => x === true ? 1 : +x || 0;
const wtr = wb => Array.isArray(wb?.tr) ? wb.tr : (() => { let t = +wb?.t || 0; return [0, 1, 2].map(() => { const v = Math.min(1, Math.round(t * 2) / 2); t -= v; return Math.max(0, v); }); })();
const wqC = (wb, k) => Array.isArray(wb?.c) ? wb.c : k >= WQ_FROM ? [1, 1, 1] : [0, 0, 0];
const wL = (wb, k) => wnum(wb.b1) + wnum(wb.b2) + (+wb.t || 0) * TB_L + (k >= WQ_FROM ? wqC(wb, k).reduce((a, v, i) => a + (v ? WQ_CL[i] : 0), 0) : 0);
function waterOf(k) {
  const d = D.fuel[k];
  const wb = d?.wb || (k >= '2026-11-11' ? {b1: 1, b2: 1, t: 0} : {b1: 1, b2: 1, t: isHigh(k) ? 1.5 : 0});
  return {L: wL(wb, k), wb, auto: !d?.wb};
}
const waterGoal = k => isHigh(k) ? 2 + TB_L * 1.5 : 2;
async function setWater(k, patch) {
  const d = structuredClone(D.fuel[k] || fday(k)); d.items ||= []; d.date = k; delete d.fromPlan;
  const w = waterOf(k); d.wb = {...(w.wb || {b1: 0, b2: 0, t: 0}), ...patch};
  if (k >= WQ_FROM && !Array.isArray(d.wb.c)) d.wb.c = wqC(d.wb, k);
  if (patch.tr) d.wb.t = patch.tr.reduce((a, b) => a + b, 0);
  d.water = Math.round(wL(d.wb, k) * 4);
  await dbSet('fuel/' + k, d);
}
const SUPP = [['creat', 'Créatine', '3 à 5 g'], ['d3', 'Vitamine D3', '1 000 à 2 000 UI'], ['coll', 'Collagène et vitamine C', '10 à 15 g avant la séance'], ['omega3', 'Oméga-3', '1 à 2 g'], ['mag', 'Magnésium', '200 à 300 mg le soir'], ['whey', 'Whey', '30 g après la séance']];
const suppOn = id => ({creat: true, d3: true}[id] || false) && D.fset?.supps?.[id]?.on !== false || !!D.fset?.supps?.[id]?.on;

/* ---------- semaine et rapport ---------- */
const weekId = k => isoWeek(k);
const reportOf = id => D.reports.find(r => r.id === id) || null;
const lastReport = () => D.reports.find(r => r.title || r.summary) || null;
const decDone = (rid, i) => !!D.bx?.dec?.[rid]?.[i];

/* ---------- records ---------- */
const RM_NAMES = {squat: 'Squat', deadlift: 'Soulevé de terre', hbdl: 'Soulevé hexagonal', bench: 'Développé couché', ohp: 'Développé militaire', hipthrust: 'Hip thrust', pclean: 'Épaulé', psnatch: 'Arraché', snatch: 'Arraché', clean: 'Épaulé', jerk: 'Jeté', fsquat: 'Squat avant'};
// 1 RM estimé (Epley, comme TNR Athletics) : kg × (1 + reps / 30), 10 répétitions au plus.
const e1rm = (kg, reps) => kg > 0 && reps > 0 ? kg * (1 + Math.min(reps, 10) / 30) : 0;
function bestSets(ex, days = 90) {
  const from = addDays(TODAY, -days), out = [];
  for (const l of logs()) { if (l.date < from) break; for (const it of l.items || []) if (it.ex === ex) for (const s of it.sets || []) { const e = e1rm(+s.kg, +s.reps); if (e) out.push({k: l.date, kg: +s.kg, reps: +s.reps, e, side: s.side}); } }
  return out;
}
