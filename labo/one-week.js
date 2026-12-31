/* ================= Accueil · Bilan de la semaine =================
   Comme un coach qui fait le point le vendredi soir : pas la liste des chiffres, mais l'état de forme, ce qui a marché,
   ce qui a coincé, et 3 choses précises pour la semaine suivante.
   · La semaine : du samedi au vendredi. Le bilan change le vendredi à 20 h ; avant, c'est celui du vendredi d'avant.
   · Chaque donnée est comparée aux 4 semaines d'avant (sa « normale »), pas à une valeur toute faite.
   · Tout est calculé ici, à partir des données de l'appli : rien n'est envoyé ailleurs. */
// Le vendredi du bilan affiché : le dernier vendredi dont 20 h est passé.
function wkFriday(now = new Date()) {
  const d = new Date(now); d.setHours(20, 0, 0, 0);
  const back = (d.getDay() + 2) % 7; d.setDate(d.getDate() - back);   // vendredi de cette semaine ou d'avant
  if (d > now) d.setDate(d.getDate() - 7);
  return key(d);
}
const wkDays = end => [...Array(7)].map((_, i) => addDays(end, i - 6));
const wkMean = a => { const v = a.filter(x => x != null && !Number.isNaN(x)); return v.length ? mean(v) : null; };
const wkSafe = f => { try { return f(); } catch (e) { return null; } };
// Les chiffres d'une semaine (end = son vendredi).
function wkStats(end) {
  const D = wkDays(end), R = {days: D};
  const recs = D.map(k => wkSafe(() => recovery(k)?.score));
  R.rec = wkMean(recs); R.recN = recs.filter(x => x != null).length; R.red = recs.filter(x => x != null && x < 34).length; R.green = recs.filter(x => x != null && x >= 67).length;
  const sl = D.map(k => wkSafe(() => VAL.sleepH(addDays(k, 1)))); R.sleep = wkMean(sl); R.short = sl.filter(x => x != null && x < 7).length; R.sleepN = sl.filter(x => x != null).length;
  const bed = D.map(k => wkSafe(() => hm2min(G(addDays(k, 1), 'bed')))).filter(x => x != null);
  R.bed = bed.length ? mean(bed) : null; R.bedSd = bed.length >= 3 ? Math.sqrt(mean(bed.map(x => (x - R.bed) ** 2))) : null; R.late = bed.filter(x => x > 23 * 60 + 45).length;
  R.hrv = wkMean(D.map(k => wkSafe(() => G(k, 'hrv')))); R.rhr = wkMean(D.map(k => wkSafe(() => G(k, 'rhr'))));
  const eff = D.map(k => wkSafe(() => effortDay(k)) || 0); R.load = eff.reduce((a, x) => a + x, 0); R.hard = eff.filter(x => x >= 14).length;
  R.b2b = eff.slice(1).filter((x, i) => x >= 14 && eff[i] >= 14).length; R.rest = eff.filter(x => x < 6).length;
  R.gym = D.filter(k => wkSafe(() => logsOn(k).some(l => l.kind === 'gym') || !!M(k, 'gymRpe'))).length;
  R.track = D.filter(k => wkSafe(() => logsOn(k).some(l => l.kind === 'track') || !!M(k, 'trackRpe'))).length;
  const food = D.map(k => wkSafe(() => { const t = dayTotals(k); if (!fuelOk(k)) return null; const g = fuelGoal(k); return {k: kcalEat(k) / g.kcal, p: t.p, gp: g.p}; })).filter(Boolean);
  R.foodN = food.length; R.kcal = food.length ? mean(food.map(x => x.k)) : null; R.prot = food.length ? mean(food.map(x => x.p)) : null; R.protG = food.length ? mean(food.map(x => x.gp)) : null;
  const WD = D.filter(k => wkSafe(() => S.manual[k] && !waterOf(k).na)); R.water = WD.filter(k => waterOf(k).L >= 2).length; R.waterN = WD.length;
  const pn = D.map(k => wkSafe(() => maxPain(k)) || 0); R.pain = pn.filter(x => x > 0).length; R.painMax = Math.max(0, ...pn);
  R.zones = [...new Set(D.flatMap(k => wkSafe(() => Object.entries(pains(k)).filter(([, v]) => +v > 0).map(([l]) => l)) || []))];
  R.recov = D.reduce((a, k) => a + (S.manual?.[k]?.recov || []).reduce((b, x) => b + (+x.min || 0), 0), 0);
  R.weight = wkMean(D.map(k => wkSafe(() => W(k, 'weight'))));
  return R;
}
// La « normale » : la moyenne des 4 semaines d'avant, champ par champ.
function wkNorm(end) {
  const W4 = [1, 2, 3, 4].map(i => wkStats(addDays(end, -7 * i))), o = {};
  for (const f of ['rec', 'sleep', 'bed', 'hrv', 'rhr', 'load', 'hard', 'gym', 'track', 'kcal', 'prot', 'recov', 'weight', 'short', 'pain']) o[f] = wkMean(W4.map(w => w[f]));
  o.prevWeight = W4[0].weight; o.prevRec = W4[0].rec; o.prevLoad = W4[0].load; return o;
}
const wkH = v => { const h = Math.floor(v), m = Math.round((v - h) * 60); return m === 60 ? `${h + 1} h` : `${h} h${m ? ' ' + String(m).padStart(2, '0') : ''}`; };
const wkT = v => { v = Math.round(v) % 1440; return `${Math.floor(v / 60)} h ${String(v % 60).padStart(2, '0')}`; };
// Le bilan lui-même (3 signes, un titre, 3 actions) : one-accueil.js.
// L'accueil : la date, la phrase du jour, puis le bilan juste en dessous.
vHome = () => `<div class="hm one-hm" id="hm"><header class="hm-head" id="hm-head"><div class="sub">${fmtDay(TODAY)}</div><h1 class="hello">${esc(homeGreeting())}</h1></header>${wkCard()}</div>`;
// À l'arrivée sur l'accueil : le bilan monte doucement, ligne par ligne.
let WKIN = 0;
new MutationObserver(() => { const w = document.querySelector('#hm .wk:not([data-in])'); if (!w) return; w.dataset.in = '1'; // seulement juste après être arrivé sur l'accueil (pas à chaque mise à jour des données)
  // Arrivé au pouce : la page était déjà là pendant le glissement, elle ne se « réécrit » pas.
  if (performance.now() - (ONE.swiped || 0) < 1200 || document.documentElement.classList.contains('one-fd') && !ONE_FADE.out) return;
  if (performance.now() - (ONE.act || 0) > 1600 || performance.now() - WKIN < 1600 || matchMedia('(prefers-reduced-motion: reduce)').matches) return; WKIN = performance.now();
  [...w.querySelectorAll('.wk-h, .wk-t, .wk-s > div, .wk-n .eyebrow, li')].forEach((el, i) => el.animate([{opacity: 0, transform: 'translateY(10px)'}, {opacity: 1, transform: 'none'}], {duration: 520, delay: 80 + i * 70, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards'})); }).observe(document.body, {childList: true, subtree: true});
