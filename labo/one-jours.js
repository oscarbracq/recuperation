/* ================= Les 7 jours de la semaine, en haut de Training, Nutrition et Recovery (v233, décembre 2026) =================
   Chaque case se remplit comme un liquide, de la couleur de la page. 100 % veut dire quelque chose de précis :
   · Training : toutes les séances prévues ce jour-là sont faites. Aucune séance prévue = jour de repos, pas de pourcentage.
   · Nutrition : les calories à son objectif (40 %) et protéines (30 %), glucides (20 %), lipides (10 %) dans leurs bornes Min–Max.
     Les bornes viennent des études citées dans one-repas.js ; les parts sont notre choix (l'énergie, puis les protéines, d'abord).
   · Recovery : la note de récupération du jour (physiologie, et ressenti et habitudes), recovery() dans sprint-lab.html.
   Tout est en « function » : la première page s'affiche avant la fin du chargement de ce fichier. */
var JRP, JRG;
function jrDue(k) {
  return ['gym', 'track'].filter(kd => { if (repDid(k, kd)) return true; const pl = planForK(k, kd); if (!pl && !planHas(k, kd === 'gym' ? 'muscu' : 'athle')) return false;
    return !(pl && logs().some(l => l.plan && l.plan === pl.id && l.date < k && l.date >= addDays(k, -6))); });
}
function jrT(k) { const L = jrDue(k); return !L.length ? {rest: true, v: null} : {v: k > TODAY ? null : Math.round(L.filter(x => repDid(k, x)).length / L.length * 100)}; }
function jrIn(v, lo, hi, over) { return !(lo > 0) ? 0 : v < lo ? v / lo : v <= hi ? 1 : Math.max(0, 1 - (v / hi - 1) * over); }
function jrN(k) {
  if (k > TODAY || !(fday(k).items || []).length) return {v: null};
  const t = k === TODAY ? fuelSoFar(k) : dayTotals(k), id = k + '|' + goalOf(k).adj, now = Date.now(); JRG ||= {};
  if (!JRG[id] || k === TODAY || now - JRG[id].t > 15000) JRG[id] = {t: now, D: repDay(k)}; const D = JRG[id].D;
  const s = .4 * jrIn(t.kcal, D.kcal * .95, D.kcal * 1.05, 2.5) + .3 * jrIn(t.p, D.p[0], D.p[2], 1.5) + .2 * jrIn(t.c, D.c[0], D.c[2], 1.5) + .1 * jrIn(t.f, D.f[0], D.f[2], 1.5);
  return {v: Math.floor(s * 100 + .001)};
}
function jrVal(m, k) { try { return m === 'T' ? jrT(k) : m === 'N' ? jrN(k) : {v: k > TODAY ? null : recovery(k)?.score ?? null}; } catch (e) { console.error(e); return {v: null}; } }
function jrTitle(k) { const i = daysBetween(TODAY, k); return i === 0 ? 'Aujourd\'hui' : i === -1 ? 'Hier' : i === 1 ? 'Demain' : cap(fmtShort(k)); }
function jrChev(d) { return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`; }
function jrTop(m, k) {
  const mon = monday(k), now = Date.now(), fut = m === 'T'; if (!JRP || JRP.m !== m) JRP = {m, d: {}};
  const cells = [...Array(7)].map((_, i) => {
    const d = addDays(mon, i), x = jrVal(m, d), v = x.v == null ? 0 : clamp(x.v, 0, 100), p = JRP.d[d] ||= {v: 0, f: 0, t: 0};
    if (p.v !== v) Object.assign(p, {f: p.v, v, t: now + i * 55});
    const run = v && now - p.t < 1500, off = d > TODAY && !fut, n = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'][i];
    return `<button type="button" class="jrc${d === TODAY ? ' now' : ''}${d === k ? ' sel' : ''}${run ? ' in' : ''}${x.rest ? ' jrr' : ''}" data-jr="${m}|${d}"${off ? ' disabled' : ''}${d === k ? ' aria-current="date"' : ''} aria-label="${esc(jrTitle(d))} : ${x.rest ? 'repos' : x.v == null ? 'pas de note' : x.v + ' %'}" style="--v:${v}%;--f:${p.f}%${run ? `;--dl:${p.t - now}ms` : ''}">${v ? '<i><svg viewBox="0 0 80 6" preserveAspectRatio="none" aria-hidden="true"><path d="M0 6V3Q10 0 20 3T40 3T60 3T80 3V6Z"/></svg></i>' : ''}<span>${n}</span><b>${x.rest ? 'Repos' : x.v == null ? '–' : x.v + '<small>%</small>'}</b></button>`; }).join('');
  return `<div class="jr" role="group" aria-label="La semaine"><button type="button" class="jrw" data-jr="${m}|${addDays(k, -7)}" aria-label="Semaine d'avant">${jrChev(-1)}</button>${cells}<button type="button" class="jrw" data-jr="${m}|${!fut && addDays(k, 7) > TODAY ? TODAY : addDays(k, 7)}" aria-label="Semaine d'après"${!fut && addDays(mon, 7) > TODAY ? ' disabled' : ''}>${jrChev(1)}</button></div>
    <div class="rpday"><div class="daynav"><button type="button" data-jr="${m}|${addDays(k, -1)}" aria-label="Jour précédent">${jrChev(-1)}</button><b>${esc(jrTitle(k))}</b><button type="button" data-jr="${m}|${addDays(k, 1)}" aria-label="Jour suivant"${!fut && k >= TODAY ? ' disabled' : ''}>${jrChev(1)}</button></div></div>`;
}
// Un autre jour dans Training : ce qui a été fait, ce qui était prévu, ce qui vient.
function jrTrain(k) {
  const due = jrDue(k), L = logsOn(k), card = x => `<article class="card">${x}</article>`, out = [];
  for (const l of L) out.push(card(`<span class="chiptag okt">Fait</span><button type="button" class="linkcard" data-tlog="${l.id}"><div class="bigname">${esc(l.name)}</div><p class="small muted">${l.min} min · RPE ${l.rpe}/10${l.tonnage ? ' · ' + fx(l.tonnage) + ' kg soulevés' : ''}${l.sprintM ? ' · ' + fx(l.sprintM) + ' m de sprint' : ''}</p></button>`));
  for (const kd of due) {
    if (L.some(l => l.kind === kd)) continue;
    const p = planForK(k, kd), did = repDid(k, kd), a = did && (kd === 'gym' ? gymAct : trackAct)(k), lab = kd === 'gym' ? 'Musculation' : 'Sprint', b = dayPlan(k).find(x => x.c === (kd === 'gym' ? 'muscu' : 'athle')), sub = p?.title || p?.desc || '';
    const tag = `<span class="chiptag${did ? ' okt' : k < TODAY ? ' miss' : ''}">${did ? 'Fait' : k < TODAY ? 'Pas faite' : 'Prévue'} · ${lab}${b ? ' · ' + tfr(b.a) : ''}</span>`, txt = `<div class="bigname">${esc(p?.name || lab)}</div><p class="small muted">${[esc(sub), a?.min ? fx(a.min) + ' min' : ''].filter(Boolean).join(' · ')}</p>`;
    out.push(card(tag + (p ? `<button type="button" class="linkcard" data-tplanv="${p.id}"${p.n ? ` data-tn="${p.n}"` : ''}>${txt}</button>` : txt)));
  }
  const g = gymAct(k), r = trackAct(k), A = (G(k, 'acts') || []).filter(a => a.min && !(a === g && due.includes('gym')) && !(a === r && due.includes('track')));
  if (!out.length) out.push(card('<div class="bigname">Jour de repos</div>'));
  return `<div class="stack" style="margin-top:12px">${out.join('')}${A.length ? `<div class="list">${A.map(a => `<div class="row"><span class="l">${esc((ACT[a.type] || [a.name || a.type])[0])}</span><span class="rb">${fx(a.min)} min${a.km ? ' · ' + fx(a.km, 1) + ' km' : ''}</span></div>`).join('')}</div>` : ''}</div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-jr]'); if (!b || b.disabled) return; const [m, k] = b.dataset.jr.split('|');
  if (m === 'N') { S.fday = k > TODAY ? TODAY : k; renderMod(); } else if (m === 'T') { S.tday = k === TODAY ? null : k; renderMod(); } else { S.rday = k >= TODAY ? null : k; render(); }
});
