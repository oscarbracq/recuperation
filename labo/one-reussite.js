/* ================= Ta préparation de la semaine (v241, décembre 2026 ; « Ta réussite » jusqu'à la v248) =================
   Le mot vient de lui (29 décembre) : « c'est pas ta réussite, c'est plutôt tout ce que je mets en place pour arriver à mon objectif ».
   Demande d'Oscar du 25 décembre : à côté du bilan de la semaine, un seul pourcentage pour tout ce qui va dans le sens
   de son objectif de sprint. C'est la moyenne de trois parts égales, sur les mêmes 7 jours que le bilan :
   · Séances : faites ÷ prévues sur la semaine. Pas la moyenne des jours, sinon un jour à 0 % ou à 100 % pèse trop.
     Un jour de repos ne compte pas. Une séance allégée, ou rattrapée un autre jour, compte comme faite.
   · Repas : la moyenne des jours notés, avec la note de la page Nutrition (jrN, dans one-jours.js).
   · Récup : la moyenne des matins, avec la note de la page Recovery (recovery, dans sprint-lab.html).
   Aujourd'hui, une séance pas encore faite et les repas ne comptent pas : la journée n'est pas finie.
   Parts égales : aucune étude ne dit combien pèse chaque part, et dans ce cas des parts égales font presque aussi bien
   que des poids calculés (Dawes 1979). Ce n'est pas une chance de faire le chrono : personne ne sait la calculer.
   Études : 33 athlètes internationaux suivis 5 ans, plus de 80 % des semaines prévues faites = 7 fois plus de chances
   d'atteindre l'objectif (Raysmith et Drew 2016) ; suivre ses progrès aide à atteindre son but, 138 études (Harkin 2016).
   Tout est en « function » : l'accueil s'affiche avant la fin du chargement de ce fichier. */
var REUK, REUP;
var REUC = [['T', 'Séances', '#FF453A'], ['N', 'Repas', '#30D158'], ['R', 'Récup', '#0A84FF']];
function reuParts() { return REUC || [['T', 'Séances', '#FF453A'], ['N', 'Repas', '#30D158'], ['R', 'Récup', '#0A84FF']]; }
function reuWeek(end) {
  const D = [...Array(7)].map((_, i) => addDays(end, i - 6)), W = {end, D, n: 0, due: 0, miss: [], T: {d: {}}, N: {d: {}}, R: {d: {}}};
  const L = logs().filter(l => l.plan && l.date >= D[0] && l.date <= end);
  for (const k of D) {
    const over = k < TODAY || !!M(k, 'closed'), c = {n: 0, due: 0, wait: 0};
    for (const kd of jrDue(k)) {
      if (repDid(k, kd)) { c.n++; c.due++; continue; }
      const p = planForK(k, kd);
      if (p && L.some(l => l.plan === p.id && l.date > k)) continue;   // rattrapée un autre jour : elle compte ce jour-là
      if (over) { c.due++; W.miss.push([k, kd]); } else c.wait++;
    }
    W.T.d[k] = c; W.n += c.n; W.due += c.due;
    if (k < TODAY) { const v = jrN(k).v; if (v != null) W.N.d[k] = v; }
    const r = recovery(k)?.score; if (r != null) W.R.d[k] = r;
  }
  const av = o => { const v = Object.values(o); return v.length >= 3 ? Math.round(v.reduce((a, x) => a + x, 0) / v.length) : null; };
  W.T.v = W.due ? Math.round(W.n / W.due * 100) : null; W.N.v = av(W.N.d); W.R.v = av(W.R.d);
  const P = [W.T.v, W.N.v, W.R.v].filter(v => v != null);
  W.v = P.length >= 2 ? Math.round(P.reduce((a, x) => a + x, 0) / P.length) : null;
  return W;
}
// Avant sa première séance notée dans l'appli, « prévu » ne veut rien dire : pas de pourcentage pour ces semaines-là.
function reuPast(end) { const f = logs().at(-1)?.date; if (!f || addDays(end, -6) < f) return null; const W = reuWeek(end); return W.v == null ? null : W; }
function reuSafe(f) { try { return f(); } catch (e) { console.error(e); return null; } }

/* ---------- L'accueil : le total en grand, puis un anneau par part. Ce sont les anneaux des autres pages (ring) ---------- */
function reuHome() {
  const W = reuSafe(() => reuWeek(TODAY)); if (!W || W.v == null) return '';
  const k = [W.v, ...reuParts().map(([m]) => W[m].v ?? '')].join(); if (k !== REUK) { queueMicrotask(reuIn); requestAnimationFrame(reuIn); }
  return `<button type="button" class="reu-t${k === REUK ? ' go' : ''}" data-reussite data-k="${k}" aria-label="Ta préparation des 7 derniers jours : ${W.v} %. Ouvrir le détail"><span class="reu-n"><b><i class="num">${W.v}</i><small>%</small></b><em>Préparation ›</em></span>${reuParts().map(([m, n, c]) => `<span class="reu-1" style="--c:${c}">${ring(W[m].v, 100, c, 'sm')}<b class="num">${W[m].v ?? '–'}</b><em>${n}</em></span>`).join('')}</button>`;
}
// À l'ouverture, et quand un chiffre change : les anneaux se dessinent et les chiffres montent (une seule fois par valeur).
function reuIn() {
  const b = document.querySelector('#hm .reu-t:not(.go)'); if (!b || document.getElementById('splash') || window.TNR_SPLASH_ON) return;
  const to = b.dataset.k.split(','), from = (REUK || '').split(','), t0 = performance.now(), D = 1150; REUK = b.dataset.k; b.classList.add('go');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || t0 - (ONE.swiped || 0) < 900) return;   // arrivé au pouce : la page était déjà là, avec ses vrais chiffres
  b.querySelectorAll('svg.ring').forEach((s, i) => { const c = s.lastElementChild, C = +c.getAttribute('stroke-dasharray'), o = v => C * (1 - (+v || 0) / 100); c.animate([{strokeDashoffset: o(from[i + 1])}, {strokeDashoffset: o(to[i + 1])}], {duration: D, easing: 'cubic-bezier(.3,.8,.25,1)'}); });
  const L = [...b.querySelectorAll('.num')].map((e, i) => [e.firstChild, +from[i] || 0, +to[i]]).filter(x => x[2]);
  const step = t => { const k = Math.min(1, Math.max(0, t - t0) / D), e = 1 - Math.pow(1 - k, 3); for (const [n, a, z] of L) if (n.isConnected) n.data = String(Math.round(a + (z - a) * e)); if (k < 1) requestAnimationFrame(step); };
  step(t0);
}

/* ---------- Le détail : d'où vient le chiffre, jour par jour, puis les 8 dernières semaines ---------- */
function reuCells(W, m, c) {
  return `<div class="reu-7" style="--accent:${c}">${W.D.map(k => {
    const n = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'][new Date(k + 'T12:00').getDay()]; let v = 0, t = '–', x = '', lab = 'pas de note';
    if (m === 'T') { const a = W.T.d[k], all = a.due + a.wait; if (all) { v = a.n / all * 100; t = `${a.n}<small>/${all}</small>`; lab = `${a.n} sur ${all}`; } else { t = crsOn(k) ? 'Course' : 'Repos'; x = ' jrr'; lab = t.toLowerCase(); } if (a.wait) { x += ' reu-w'; lab += ', pas encore compté'; } }
    else { let q = W[m].d[k]; if (q == null && m === 'N' && k === TODAY) { q = jrN(k).v; if (q != null) { x = ' reu-w'; } } if (q != null) { v = q; t = q + '<small>%</small>'; lab = q + ' %' + (x ? ', pas encore compté' : ''); } }
    return `<span class="jrc${x}${k === TODAY ? ' now' : ''}" role="img" aria-label="${esc(jrTitle(k))} : ${esc(lab)}" style="--v:${v}%">${v ? '<i><svg viewBox="0 0 80 6" preserveAspectRatio="none" aria-hidden="true"><path d="M0 6V3Q10 0 20 3T40 3T60 3T80 3V6Z"/></svg></i>' : ''}<span>${n}</span><b${v >= 100 && /%/.test(t) ? ' class="c3"' : ''}>${t}</b></span>`; }).join('')}</div>`;
}
function reuHist() { return [7, 6, 5, 4, 3, 2, 1, 0].map(i => [i, reuSafe(() => i ? reuPast(addDays(TODAY, -7 * i)) : reuWeek(TODAY))]).filter(x => x[1] && x[1].v != null); }
function reuRange(W) { const f = W.D[0], a = +f.slice(8), b = +W.end.slice(8), mo = k => new Date(k + 'T12:00').toLocaleDateString('fr-FR', {month: 'short'}); return f.slice(0, 7) === W.end.slice(0, 7) ? `${a} – ${b} ${mo(W.end)}` : `${a} ${mo(f)} – ${b} ${mo(W.end)}`; }
// Les séances pas faites, dites simplement. Malade : on le dit, et c'était le bon choix.
function reuMiss(W) {
  if (!W.miss.length) return ''; const by = {}; for (const [k, kd] of W.miss) (by[k] ||= []).push(kd === 'gym' ? 'muscu' : 'sprint');
  const ill = Object.keys(by).filter(k => [0, 1, 2].some(i => (M(addDays(k, -i), 'sick') || []).length));
  const all = ill.length === Object.keys(by).length;
  return `<p class="reu-m">${W.miss.length > 1 ? 'Pas faites' : 'Pas faite'} · ${Object.entries(by).map(([k, L]) => `<b>${esc(fmtShort(k))}</b> : ${L.join(' et ')}${!all && ill.includes(k) ? ' (malade)' : ''}`).join(' · ')}</p>${ill.length ? '<p class="reu-m">Tu étais malade : le repos était le bon choix.</p>' : ''}`;
}
function reuHtml() {
  const H = reuHist(), cur = H.find(x => x[0] === REUP.off) || H.at(-1); if (!cur) return '<p class="muted">Pas encore assez de jours notés.</p>';
  const [off, W] = cur, prev = H.find(x => x[0] === off + 1)?.[1], all = H.map(x => x[1].v), avg = Math.round(all.reduce((a, x) => a + x, 0) / all.length), best = H.reduce((a, x) => x[1].v > a[1].v ? x : a);
  const c = typeof capGet === 'function' ? capGet() : null, dj = c?.date ? daysBetween(TODAY, c.date) : null, d = prev ? W.v - prev.v : null;
  // Son objectif : il se rentre et se change dans « Préparer ma course » (prpGoal, labo/one-prepa.js).
  const goal = c?.to && dj >= 0 ? `<button type="button" class="reu-g" data-prp="${c.date}"><span>Ton objectif</span><b>${esc(c.ev)} en ${chr(c.to)}</b><span>J-${dj} ›</span></button>` : `<button type="button" class="reu-g" data-reubut><span>Ton objectif</span><b>Rentre ton chrono ›</b></button>`;
  const wait = off ? '' : W.T.d[TODAY].wait ? 'T' : jrN(TODAY).v != null ? 'N' : '';
  const part = ([m, n, col]) => { const x = W[m];
    return `<section class="card reu-p" style="--accent:${col}"><button type="button" class="reu-h" data-reugo="${m}"><i></i><b>${m === 'R' ? 'Récupération' : n}</b><span>${m === 'T' ? (W.due ? `${W.n} sur ${W.due}` : 'aucune prévue') : m === 'N' ? (n => `${n} jour${n > 1 ? 's' : ''} noté${n > 1 ? 's' : ''}`)(Object.keys(x.d).length) : (n => `${n} matin${n > 1 ? 's' : ''}`)(Object.keys(x.d).length)}</span><strong>${x.v == null ? '–' : x.v + '<small>%</small>'}</strong>${ICON.chev}</button>
      ${reuCells(W, m, col)}${m === 'T' ? reuMiss(W) : ''}${m === wait ? '<p class="reu-m">En pointillés : la journée n\'est pas finie, compté demain.</p>' : ''}</section>`; };
  return `<div class="reu"><div class="reu-top"><span class="reu-tot">${ring(W.v, 100, 'var(--c)', 'lg')}<b class="num">${W.v}<small>%</small></b></span><div class="reu-k">
      <div><b>${d == null ? '–' : (d > 0 ? '+' : d < 0 ? '−' : '') + Math.abs(d)}</b><span>${d != null && Math.abs(d) < 2 ? 'point' : 'points'} ${off ? 'sur la semaine d\'avant' : 'sur les 7 jours d\'avant'}</span></div>
      <div><b>${avg}<small>%</small></b><span>ta moyenne, ${H.length} semaine${H.length > 1 ? 's' : ''}</span></div>
      <div><b>${best[1].v}<small>%</small></b><span>ta meilleure, ${esc(reuRange(best[1]))}</span></div></div></div>
    ${H.length > 1 ? `<div class="sec-label">Semaine après semaine <small>touche une semaine</small></div><section class="card reu-w8"><div class="reu-col" style="--mn:${avg}">${H.map(([i, x]) => `<button type="button" data-reuoff="${i}"${i === off ? ' aria-current="true"' : ''} aria-label="${esc(reuRange(x))} : ${x.v} %"><b>${x.v}</b><span class="reu-bar"><i style="height:${x.v}%"></i></span><small>${i ? `${+x.end.slice(8)}/${+x.end.slice(5, 7)}` : 'Auj.'}</small></button>`).join('')}</div></section>` : ''}
    ${goal}
    <div class="sec-label">${off ? esc(reuRange(W)) : 'Tes 7 derniers jours'}</div>
    ${reuParts().map(part).join('')}
    <details class="card reu-d"><summary>Comment c'est compté</summary><ul><li><b>Trois parts égales</b> : séances, repas, récup. Le chiffre est leur moyenne.</li><li><b>Séances</b> : faites sur prévues. Le repos ne compte pas. Allégée ou rattrapée compte comme faite.</li><li><b>Repas et récup</b> : la moyenne des jours, les mêmes chiffres que dans Nutrition et Recovery.</li><li>Après une grosse semaine, la récup baisse : c'est normal. Regarde la suite des semaines.</li><li><b>Ce n'est pas ta chance</b> de faire ton chrono : personne ne sait la calculer.</li></ul></details>
    <details class="card reu-d"><summary>Ce que disent les études</summary><ul><li><b>Séances</b> : plus de 80 % des semaines prévues faites, 7 fois plus de chances d'atteindre l'objectif. 33 athlètes internationaux, 5 ans (Raysmith 2016).</li><li><b>Sommeil</b> : après une nuit de 6 h ou moins, environ 7,5 % de performance en moins. 69 études (Craven 2022).</li><li><b>Suivre ses progrès</b> aide à atteindre son but. 138 études (Harkin 2016).</li><li><b>Parts égales</b> : quand on ne connaît pas le bon poids, elles font presque aussi bien (Dawes 1979).</li></ul></details></div>`;
}
function reuPane(off) { REUP = {off: off || 0}; openPane({title: 'Ta préparation', inf: 'prepa', full: true, render: reuHtml}); }
document.addEventListener('click', e => { let b; const at = q => (b = e.target.closest?.(q));
  if (at('[data-reussite]')) { e.preventDefault(); e.stopPropagation(); reuPane(+b.dataset.reussite || 0); return; }
  if (at('[data-reubut]')) { const n = crsNext(); if (n) prpPane(n.d); else crsEdPane(''); return; }
  if (at('[data-reuoff]')) { REUP.off = +b.dataset.reuoff; const y = $('#pane-scroll')?.scrollTop; paneRender(); if (y != null) $('#pane-scroll').scrollTop = y; return; }
  if (at('.reu-h[data-reugo]')) { const m = b.dataset.reugo; e.stopPropagation(); closeAllPanes(); go(m); }
}, true);
