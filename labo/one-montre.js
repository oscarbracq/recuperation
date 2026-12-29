/* ---------- La montre dans la séance (v251) ----------
   Il note sa séance sur le téléphone, la montre tourne pendant ce temps : elle apporte ce qu'il ne note pas. Sa durée réelle, son cœur, et surtout
   ses vrais repos : la vitesse de la montre montre chaque course. Vérifié sur ses séances : 7 lancés notés, 7 vus ; 12 côtes notées, 13 vues.
   Le cœur seul ne suffit pas (il monte aussi en marchant), et un élastique ou un traîneau freine trop : là, on ne compte pas. */
const WTV = 1;
// Les courses vues par la montre : la vitesse passe au-dessus de 65 % de la plus rapide du jour. La première minute ne compte pas (la montre se cale).
function wtRuns(C) {
  if (!C?.spd || !C.t) return []; const V = C.spd.map((v, i) => C.t[i] >= 75 ? v || 0 : 0), top = Math.max(...V), R = []; if (top < 15) return [];
  V.forEach((v, i) => { if (v < top * .65) return; const p = R.at(-1), t = C.t[i]; if (p && t - p.e <= 40) { p.e = t; if (v > p.v) { p.v = v; p.t = t; p.i = i; } } else R.push({t, e: t, v, i}); });
  return R;
}
// Le seul exercice de course libre de la séance, avec au moins 3 courses : à plusieurs, on ne saurait pas quel repos va avec quoi.
function wtItem(l) {
  if (l.kind !== 'track') return null; const L = l.items.filter(i => i.reps?.some(r => +r.dist > 0));
  return L.length === 1 && L[0].reps.length >= 3 && !L[0].res && !/^(sled|heavysled|bandres|resband)$/.test(L[0].ex) && !SPR.drills[L[0].ex] ? L[0] : null;
}
function wtRead(l, a, C) {
  const w = {v: WTV, id: a.id, min: a.min}, it = wtItem(l), R = it ? wtRuns(C) : [], n = it?.reps.length || 0; if (!it || R.length < Math.ceil(n * .8)) return w;
  const D = R.slice(-n), G = D.slice(1).map((r, i) => r.t - D[i].t).filter(g => g <= 1200).sort((x, y) => x - y); if (G.length < 2) return w;
  const run = mean(it.reps.map(r => +r.t || (+r.dist || 30) / 7)), m = G.length % 2 ? G[G.length >> 1] : (G[G.length / 2 - 1] + G[G.length / 2]) / 2;
  w.rest = Math.max(20, Math.round((m - run) / 10) * 10); w.at = D.map(r => r.t); return w;
}
function wtAct(l) { return ['gym', 'track'].includes(l.kind) && logsOn(l.date).filter(x => x.kind === l.kind).length === 1 ? (l.kind === 'gym' ? gymAct : trackAct)(l.date) : null; }
// Les 14 derniers jours : dès que la courbe d'une séance est arrivée, ce que la montre a vu se range dans la séance, une seule fois.
let WTB = false;
async function wtMerge() {
  if (WTB || S.status !== 'ready' || !S.db) return; WTB = true; let n = 0;
  try {
    for (const l of logs().filter(x => x.date >= addDays(TODAY, -14) && x.date <= TODAY && x.items?.length)) {
      const a = wtAct(l); if (!a?.id || !(a.min >= 10) || l.w?.id === a.id && l.w.v === WTV && l.w.min === a.min) continue;
      const C = await gactGet(a.id); if (!C) { delete GACT[a.id]; continue; }
      const now = S.logs[l.id]; if (!now) continue; now.w = wtRead(now, a, C); if (await dbSet('training/' + now.id, now)) n++;
    }
  } catch (e) { console.error(e); } finally { WTB = false; }
  if (n) { REST = null; if (P.stack.length) paneRender(); drawSoon(); }
}
// La montre relue sans rien demander : au retour dans l'appli (20 minutes au moins entre deux), et après une séance, le temps que la montre l'envoie.
let WTT = Date.now();
async function wtSync(force) {
  if (!window.RECUP_SYNC || !PREFS.autoSync || document.hidden || navigator.onLine === false || !force && Date.now() - WTT < 12e5) return; WTT = Date.now();
  try { await window.RECUP_SYNC(true); await S.db?.refresh?.(); } catch (e) { return; } setTimeout(wtMerge, 1500);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(wtSync, 1500); });
function wtAfter() { for (const m of [2, 8, 20]) setTimeout(() => wtSync(true), m * 6e4); }
setTimeout(wtMerge, 2e4); setTimeout(wtMerge, 9e4);
const wtDur = s => s < 60 ? s + ' s' : Math.floor(s / 60) + ' min' + (s % 60 ? ' ' + String(s % 60).padStart(2, '0') : '');
// La carte, dans la page de la séance.
function wtCard(l) {
  try {
    const a = wtAct(l); if (!a) return ''; if (a.id && !(a.id in GACT)) gactGet(a.id).then(() => { if (P.stack.at(-1)?.key === l.id) paneRender(); });
    const C = a.id ? GACT[a.id] : null, H = btHr(C?.hr), w = l.w?.id === a.id ? l.w : null, it = wtItem(l), R = [], x = (n, v, sub, why) => R.push(why ? `<details class="wmr"><summary><span>${n}${sub ? `<small>${sub}</small>` : ''}</span><b class="num">${v}</b>${ICON.chev}</summary><p>${why}</p></details>` : `<div class="wmr"><span>${n}${sub ? `<small>${sub}</small>` : ''}</span><b class="num">${v}</b></div>`);
    if (w?.rest && it) {
      const d = mean(it.reps.map(r => +r.dist || 0)), full = d * 6, fast = !/^(hill|longhill)$/.test(it.ex) && (it.pct || 95) >= 90, ok = w.rest >= full * .85;
      x('Repos entre tes courses', wtDur(w.rest), +it.rest ? 'prévu ' + wtDur(+it.rest) : '', (fast ? (ok ? `Pour ${Math.round(d)} m à fond, il faut environ ${wtDur(Math.round(full / 30) * 30)}. Ton repos était complet : c'était de la vitesse.` : `Pour ${Math.round(d)} m à fond, il faut environ ${wtDur(Math.round(full / 30) * 30)}. Ton repos était plus court : la filière lactique a travaillé en plus.`) + ' ' : '') + 'Tes filières sont calculées avec ce repos-là.');
    }
    if (a.min >= 10 && Math.abs(a.min - (l.min || 0)) >= 3) x('Durée sur ta montre', durTxt(Math.round(a.min)), l.min ? 'notée ' + durTxt(l.min) : '');
    if (a.avgHr) x('Cœur', a.avgHr + ' bpm', a.maxHr && a.maxHr <= S.hrMax + 5 ? `jusqu'à ${a.maxHr}, ${Math.round(a.maxHr / S.hrMax * 100)} % de ton maximum` : '');
    if (H) { let s = 0; for (let i = 1; i < H.length; i++) if (H[i] >= S.hrMax * .8) s += Math.min(120, C.t[i] - C.t[i - 1]);
      x('Au-dessus de 80 %', s < 60 ? '0 min' : durTxt(Math.round(s / 60)), `plus de ${Math.round(S.hrMax * .8)} bpm`, l.kind === 'track' ? 'Une séance de vitesse pure en a très peu. Plus il y en a, plus la séance a tiré sur la lactique et l\'oxygène.' : 'En force, il y en a très peu. Plus il y en a, plus tes repos étaient courts.'); }
    if (!R.length) return ''; let g = '';
    if (H) { const V = H.filter(Boolean), lo = Math.min(...V) - 5, hi = Math.max(...V) + 5, e = C.t.at(-1) || 1, X = t => (t / e * 320).toFixed(1), Y = v => (78 - (v - lo) / (hi - lo) * 70).toFixed(1), at = t => { const i = C.t.findIndex(q => q >= t); return H[i] || H[i + 1] || H[i - 1] || lo; };
      g = `<svg class="wmg" viewBox="0 0 320 84" role="img" aria-label="Ton cœur pendant la séance"><polyline points="${H.map((v, i) => v ? X(C.t[i]) + ',' + Y(v) : '').filter(Boolean).join(' ')}"/>${(w?.at || []).map(t => `<circle cx="${X(t)}" cy="${Y(at(t))}" r="4"/>`).join('')}</svg><div class="wml"><span>0</span>${w?.at ? `<span><i></i>tes ${w.at.length} courses</span>` : ''}<span>${durTxt(Math.round(e / 60))}</span></div>`; }
    return `<div class="card wmc" style="margin-top:12px"><span class="eyebrow">Ta montre</span>${g}${R.join('')}</div>`;
  } catch (e) { console.error(e); return ''; }
}
