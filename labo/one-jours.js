/* ================= Les 7 jours de la semaine, en haut de Training, Nutrition et Recovery (v233, décembre 2026) =================
   Chaque case se remplit comme un liquide, de la couleur de la page. 100 % veut dire quelque chose de précis :
   · Training : toutes les séances prévues ce jour-là sont faites. Aucune séance prévue = jour de repos, pas de pourcentage.
   · Nutrition : les calories à son objectif (40 % ; depuis la v275, chaque écart compte, sans marge de 5 % : un aliment ajouté après coup change la note) et protéines (30 %), glucides (20 %), lipides (10 %) dans leurs bornes Min–Max.
     Les bornes viennent des études citées dans one-repas.js ; les parts sont notre choix (l'énergie, puis les protéines, d'abord).
   · Recovery : la récupération du jour (la montre), recovery() dans sprint-lab.html.
   Tout est en « function » : la première page s'affiche avant la fin du chargement de ce fichier. */
var JRP, JRG;
function jrDue(k) {
  return ['gym', 'track'].filter(kd => { if (repDid(k, kd)) return true; const pl = planForK(k, kd); if (!pl && !planHas(k, kd === 'gym' ? 'muscu' : 'athle')) return false;
    return !(pl && logs().some(l => l.plan && l.plan === pl.id && l.date < k && l.date >= addDays(k, -6))); });
}
function jrT(k) { const L = jrDue(k); return !L.length ? (crsOn(k) ? {race: true, v: null} : {rest: true, v: null}) : {v: k > TODAY ? null : Math.round(L.filter(x => repDid(k, x)).length / L.length * 100)}; }
function jrIn(v, lo, hi, over) { return !(lo > 0) ? 0 : v < lo ? v / lo : v <= hi ? 1 : Math.max(0, 1 - (v / hi - 1) * over); }
function jrN(k) {
  if (k > TODAY || !(fday(k).items || []).length) return {v: null};
  const t = k === TODAY ? fuelSoFar(k) : dayTotals(k), id = k + '|' + goalOf(k).adj, now = Date.now(); JRG ||= {};
  if (!JRG[id] || k === TODAY || now - JRG[id].t > 15000) JRG[id] = {t: now, D: repDay(k)}; const D = JRG[id].D;
  const s = .4 * jrIn(t.kcal, D.kcal, D.kcal, 2.5) + .3 * jrIn(t.p, D.p[0], D.p[2], 1.5) + .2 * jrIn(t.c, D.c[0], D.c[2], 1.5) + .1 * jrIn(t.f, D.f[0], D.f[2], 1.5);
  return {v: Math.floor(s * 100 + .001)};
}
function jrVal(m, k) { try { return m === 'T' ? jrT(k) : m === 'N' ? jrN(k) : {v: k > TODAY ? null : recovery(k)?.score ?? null}; } catch (e) { console.error(e); return {v: null}; } }
function jrTitle(k) { const i = daysBetween(TODAY, k); return i === 0 ? 'Aujourd\'hui' : i === -1 ? 'Hier' : i === 1 ? 'Demain' : cap(fmtShort(k)); }
function jrChev(d) { return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`; }
function jrWave() { const w = '<svg viewBox="0 0 80 6" preserveAspectRatio="none" aria-hidden="true"><path d="M0 6V3Q10 0 20 3T40 3T60 3T80 3V6Z"/></svg>'; return '<i>' + w + w + '</i>'; }
function jrTop(m, k) {
  const mon = monday(k), now = Date.now(), fut = m === 'T', wv = now % 36000; if (!JRP || JRP.m !== m) JRP = {m, d: {}};
  const cells = [...Array(7)].map((_, i) => {
    const d = addDays(mon, i), x = jrVal(m, d), v = x.v == null ? 0 : clamp(x.v, 0, 100), p = JRP.d[d] ||= {v: 0, f: 0, t: 0};
    if (p.v !== v) Object.assign(p, {f: p.v, v, t: now + i * 55});
    const run = v && now - p.t < 1500, off = d > TODAY && !fut, n = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'][i];
    return `<button type="button" class="jrc${d === TODAY ? ' now' : ''}${d === k ? ' sel' : ''}${run ? ' in' : ''}${x.rest || x.race ? ' jrr' : ''}${x.race ? ' jrx' : ''}" data-jr="${m}|${d}"${off ? ' disabled' : ''}${d === k ? ' aria-current="date"' : ''} aria-label="${esc(jrTitle(d))} : ${x.race ? 'course' : x.rest ? 'repos' : x.v == null ? 'pas de note' : x.v + ' %'}" style="--v:${v}%;--f:${p.f}%;--w:${-wv - i * 1300}ms${run ? `;--dl:${p.t - now}ms` : ''}">${v ? jrWave() : ''}<span>${n}</span><b${x.v >= 100 ? ' class="c3"' : ''}>${x.race ? 'Course' : x.rest ? 'Repos' : x.v == null ? '–' : x.v + '<small>%</small>'}</b></button>`; }).join('');
  return `<div class="jr" role="group" aria-label="La semaine"><button type="button" class="jrw" data-jr="${m}|${addDays(k, -7)}" aria-label="Semaine d'avant">${jrChev(-1)}</button>${cells}<button type="button" class="jrw" data-jr="${m}|${!fut && addDays(k, 7) > TODAY ? TODAY : addDays(k, 7)}" aria-label="Semaine d'après"${!fut && addDays(mon, 7) > TODAY ? ' disabled' : ''}>${jrChev(1)}</button></div>
    <div class="rpday"><div class="daynav"><button type="button" data-jr="${m}|${addDays(k, -1)}" aria-label="Jour précédent">${jrChev(-1)}</button><b>${esc(jrTitle(k))}</b><button type="button" data-jr="${m}|${addDays(k, 1)}" aria-label="Jour suivant"${!fut && k >= TODAY ? ' disabled' : ''}>${jrChev(1)}</button></div></div>`;
}
/* ---------- Les 3 ronds d'effort, en haut de Training : la veille, le jour, le lendemain (v237) ----------
   Un jour passé : son effort réel. Aujourd'hui et demain : l'effort attendu, c'est-à-dire ce qui est déjà fait, plus ce qui reste.
   · une séance à venir pèse comme ses dernières du même type (RPE × minutes ÷ 4, la valeur du milieu des 6 dernières de 25 min ou plus) ;
   · le reste de la journée (cours à donner, vélo) pèse comme les 4 derniers mêmes jours de la semaine.
   Vérifié sur des journées passées, avec seulement ce qui était connu la veille : 1,5 point d'écart sur 21 en général,
   contre 3,1 avec les minutes écrites au programme. */
function efMid(a) { const L = a.slice().sort((x, y) => x - y), n = L.length; return n ? (L[(n - 1) >> 1] + L[n >> 1]) / 2 : 0; }
function efMin(k, kd) { return M(k, kd === 'gym' ? 'gymMin' : 'trackMin') || (kd === 'gym' ? gymAct : trackAct)(k)?.min || 0; }
function efSes(k, kd) { return (M(k, kd === 'gym' ? 'gymRpe' : 'trackRpe') || 0) * (efMin(k, kd) || (kd === 'gym' ? 90 : 75)) / 4; }
function efOth(k) { return Math.max(0, loadDay(k) - efSes(k, 'gym') - efSes(k, 'track')); }
function efUse(kd) { const L = []; for (let i = 1; i <= 90 && L.length < 6; i++) { const k = addDays(TODAY, -i), v = efSes(k, kd); if (v && efMin(k, kd) >= 25) L.push(v); } return L.length ? efMid(L) : kd === 'gym' ? 135 : 131; }
function efDay(k) {
  const now = loadDay(k), done = toEffort(now); if (k < TODAY || M(k, 'closed')) return {v: done, done, left: false};
  const due = jrDue(k).filter(kd => !repDid(k, kd) && !kindSkip(k, kd)); let L = 0;
  // La version choisie (complète, allégée, flash) raccourcit la séance d'aujourd'hui.
  for (const kd of due) { let f = 1; if (k === TODAY) try { const q = planForK(k, kd); if (q) f = clamp(estMin(sessVer(q, verOf(kd))) / estMin(q), .2, 1); } catch (e) { console.error(e); } L += efUse(kd) * f; }
  let d = k; while (d >= TODAY) d = addDays(d, -7);
  const c = clsDue(k); L += Math.max(c ? manLoad(c) : 0, efMid([0, 7, 14, 21].map(i => efOth(addDays(d, -i)))) - efOth(k));
  return {v: toEffort(now + L), done, left: L > 1};
}
// Ce qui revient d'habitude ce jour de la semaine, hors séances : « Cours collectif, 2 h ».
function efWho(k) {
  const n = {}; let d = k; while (d >= TODAY) d = addDays(d, -7);
  for (const i of [0, 7, 14, 21]) { const q = addDays(d, -i), g = gymAct(q), t = trackAct(q);
    for (const [l, m] of [...manActs(q).filter(a => !['gym', 'track'].includes(a.t)).map(a => [RACT_N[a.t] || a.t, a.min]), ...(G(q, 'acts') || []).filter(a => a !== g && a !== t).map(a => [ACT[a.type]?.[0] || a.name || a.type, a.min])]) if (m >= 10) (n[l] ||= []).push(+m); }
  return Object.entries(n).filter(([, L]) => L.length > 1).sort((a, b) => b[1].length * efMid(b[1]) - a[1].length * efMid(a[1])).slice(0, 2).map(([l, L]) => `${l}, ${durTxt(Math.round(efMid(L)))}`).join(' · ');
}
// L'objectif d'effort du jour : sous les 3 ronds de Training, là où il vient faire sa séance (demande d'Oscar, 24 décembre). Avant, il était dans Recovery.
function efGoal(D) {
  if (D > TODAY || crsOn(D)) return '';   // un jour de course, il n'y a pas d'effort à viser : il y a une série
  const F = D < TODAY ? dayForm(D) : formNow(), high = highDay(D), tgt = effortTarget(F?.score, high), effT = effortDay(D);
  return `<div class="target"><span class="eyebrow">${high ? 'Jour d\'entraînement' : crsOn(addDays(D, 1)) ? 'Veille de course' : 'Jour de récupération'} · objectif d'effort</span><b>${tgt.lvl[2]} <span class="muted">· ${tgt.lvl[0]} à ${tgt.lvl[1]} sur 21</span></b><div class="effbar">${EFFORT.map(([a, b, n]) => `<span class="${n === tgt.lvl[2] ? 'on' : ''}" style="flex:${b - a}">${b - a < 4 && !isPC() ? n.slice(0, 3) : n}</span>`).join('')}</div>${effScale(effT)}</div>`;
}
function efRings(k) {
  const C = 2 * Math.PI * 42, one = (d, big) => {
    const x = efDay(d), w = big ? 9 : 8, race = !!crsOn(d) && x.done < 1, rest = race || x.v < 1, t = d === TODAY ? 'Aujourd\'hui' : jrTitle(d);
    const arc = (v, o) => v < .3 ? '' : `<circle cx="50" cy="50" r="42" fill="none" stroke="var(--accent)" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - clamp(v / 21, 0, 1))}" transform="rotate(-90 50 50)" style="opacity:${o};transition:stroke-dashoffset .9s cubic-bezier(.32,.72,0,1)"/>`;
    return `<button type="button" class="ringbtn${big ? ' main' : ''}" ${big ? d < TODAY ? `data-f3day="${d}"` : 'data-metric="effort"' : `data-jr="T|${d}"`} aria-label="${esc(t)} : ${race ? 'course' : rest ? 'repos' : 'effort ' + fx(x.v, 1) + ' sur 21' + (x.left ? ', attendu' : '')}"><svg class="ring ${big ? 'lg' : 'sm'}" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" fill="none" stroke="var(--card2)" stroke-width="${w}"/>${x.left && !race ? arc(x.v, .4) : ''}${arc(x.done, 1)}</svg><b class="num${rest ? ' efr' : ''}">${race ? 'Course' : rest ? 'Repos' : fx(x.v, 1)}</b><span>${esc(t)}<small>${rest ? '' : x.left ? 'attendu' : ''}</small></span></button>`; };
  return `<article class="card hero efh"><span class="eyebrow">Effort · sur 21</span><div class="rings">${one(addDays(k, -1))}${one(k, true)}${one(addDays(k, 1))}</div>${typeof en3Strip === 'function' ? en3Strip(k) : ''}${efGoal(k)}</article>`;
}
// Un autre jour dans Training : ce qui a été fait, ce qui était prévu, ce qui vient.
function jrTrain(k) {
  const due = jrDue(k), L = logsOn(k), card = x => `<article class="card">${x}</article>`, out = [], race = crsOn(k);
  if (race) out.push(crsCard(race));
  for (const l of L) out.push(card(`<span class="chiptag okt">Fait</span><button type="button" class="linkcard" data-tlog="${l.id}"><div class="bigname">${esc(l.name)}</div><p class="small muted">${l.min} min · RPE ${l.rpe}/10${l.tonnage ? ' · ' + fx(l.tonnage) + ' kg soulevés' : ''}${l.sprintM ? ' · ' + fx(l.sprintM) + ' m de sprint' : ''}</p></button>`));
  for (const kd of due) {
    if (L.some(l => l.kind === kd)) continue;
    const p = planForK(k, kd), did = repDid(k, kd), a = did && (kd === 'gym' ? gymAct : trackAct)(k), lab = kd === 'gym' ? 'Musculation' : 'Sprint', b = dayPlan(k).find(x => x.c === (kd === 'gym' ? 'muscu' : 'athle')), sub = p?.title || p?.desc || '';
    const tag = `<span class="chiptag${did ? ' okt' : k < TODAY ? ' miss' : ''}">${did ? 'Fait' : k < TODAY ? 'Pas faite' : 'Prévue'} · ${lab}${b ? ' · ' + tfr(b.a) : ''}</span>`, txt = `<div class="bigname">${esc(p?.name || lab)}</div><p class="small muted">${[esc(sub), a?.min ? fx(a.min) + ' min' : ''].filter(Boolean).join(' · ')}</p>`;
    out.push(card(tag + (p ? `<button type="button" class="linkcard" data-tplanv="${p.id}"${p.n ? ` data-tn="${p.n}"` : ''}>${txt}</button>` : txt)));
  }
  const g = gymAct(k), r = trackAct(k), A = (G(k, 'acts') || []).filter(a => a.min && !(a === g && due.includes('gym')) && !(a === r && due.includes('track')));
  if (!out.length) { const w = k >= TODAY && efDay(k).v >= 1 ? efWho(k) : ''; out.push(card(w ? `<div class="bigname">${esc(w)}</div><p class="small muted">Comme les ${['dimanches', 'lundis', 'mardis', 'mercredis', 'jeudis', 'vendredis', 'samedis'][new Date(k + 'T12:00').getDay()]} d'avant, sans séance prévue</p>` : '<div class="bigname">Jour de repos</div>')); }
  return `<div class="stack" style="margin-top:12px">${efRings(k)}${out.join('')}${A.length ? `<div class="list">${A.map(a => `<div class="row"><span class="l">${esc((ACT[a.type] || [a.name || a.type])[0])}</span><span class="rb">${fx(a.min)} min${a.km ? ' · ' + fx(a.km, 1) + ' km' : ''}</span></div>`).join('')}</div>` : ''}</div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-jr]'); if (!b || b.disabled) return; const [m, k] = b.dataset.jr.split('|');
  if (m === 'N') { S.fday = k > TODAY ? TODAY : k; renderMod(); } else if (m === 'T') { S.tday = k === TODAY ? null : k; renderMod(); } else { S.rday = k >= TODAY ? null : k; render(); }
});
