/* ================= Ses pointes de course, à plaque carbone (v241, décembre 2026) =================
   Le nom de la paire vient de sa liste (labo/one-gear.js : raceShoe()). Nouvelle paire : les paliers repartent. Sans plaque : pas de
   paliers, seulement la course et la dernière séance rapide avant.
   Oscar : « quand on arrive plus près de la compétition, le but c'est de prendre les chaussures carbone […] que ça soit bien
   ajouté sur les séances et que je ne l'oublie pas. Et que je sois bien préparé à courir avec […] j'ai du mal à les maîtriser ».
   La règle, avec ses études : skill coach-sprint, references/pointes-carbone.md.
   · Seulement ce qui ressemble à sa course : départs et lancés courts, à fond. Jamais en côte, en résistance, à 75 %, ni au-delà de 70 m.
   · Dans les 3 semaines avant une course, 3 jours au moins entre deux fois (course comprise).
   · La dernière séance rapide avant une course : toujours.
   · Par paliers : les accélérations de l'échauffement, puis un bloc, puis 4 courses au moins, puis toutes (300 m au plus). Toujours des
     blocs entiers (v244) : « tu vas pas faire 2 et après tu les enlèves ». Ce qu'il choisit sur un bloc passe devant (shpGet).
   · Un palier « dur à tenir » se refait. Tibia, pied, mollet ou Achille à 3/10 : pointes normales ce jour-là.
   Ce qui est écrit dans la séance (shoe) passe avant la règle.
   Gardé avec la séance : cb = les premières courses du bloc avec elles (shoe 'carbon' = tout le bloc) ; sp4 = 0 pas mises, 1 dures à
   tenir, 2 ça va, 3 à l'aise, 9 mises sans réponse.
   Tout est en « function » et en « var » : la première page s'affiche avant la fin du chargement de ce fichier. */
var SP4C = null;
var SP4_MAX = 300, SP4_WIN = 21, SP4_GAP = 3;
var SP4_FEEL = [[1, 'Dures à tenir'], [2, 'Ça va'], [3, 'À l\'aise'], [0, 'Pas mises']];

/* ---------- quelles courses, dans une séance ? ---------- */
function sp4Fast(it) { return !!it && motMain(it) && !it.res && (!it.shoe || it.shoe === 'carbon') && /^(s20|s30|s50|fly)$/.test(motType(it)) && (+it.pct || 100) >= 90; }
function sp4N(it) { return it.seq ? Math.max(1, +it.blocks || 1) * it.seq.length : Math.max(1, +it.reps || 1); }
function sp4M(it) { return Math.max(0, ...(it.seq || [+it.dist || 0])) + (it.start === 'fly' || it.ex === 'fly' ? +it.run || 0 : 0); }

/* ---------- ce qu'il a déjà fait avec ---------- */
function sp4Worn(l) { return l.sp4 != null ? l.sp4 > 0 : /SP4|carbone/i.test(l.shoes || '') || (l.items || []).some(it => (it.shoe === 'carbon' || +it.cb > 0) && it.reps?.length); }
function sp4Nm(n) { return String(n || '').replace(/^S\d+ · /, '') || 'Séance'; }
// Les séances où il portait la paire du moment, et ses courses (il court avec) : {k, f: ressenti, race}.
function sp4Log() {
  const f0 = raceFrom(), L = logs().filter(l => l.kind === 'track' && l.date <= TODAY && l.date >= f0 && sp4Worn(l)).map(l => ({k: l.date, f: l.sp4 ?? 9, n: sp4Nm(l.name)}));
  for (const r of crsAll()) if (r.d <= TODAY && r.d >= f0 && crsRes(r.d) && crsGet(r.d).sh !== 'spikes' && !L.some(x => x.k === r.d)) L.push({k: r.d, f: 9, race: true});
  return L.sort((a, b) => a.k.localeCompare(b.k));
}
// Le bas de la jambe fait mal : ce jour-là, pointes normales. La note du jour, sinon celle d'hier.
function sp4Hurt() {
  const P = S.manual?.[TODAY]?.pains ? pains(TODAY) : pains(addDays(TODAY, -1));
  const x = Object.entries(P || {}).filter(([z, v]) => +v >= 3 && /tibia|p[ée]riost|achille|pied|plantair|m[ée]tatars|orteil|mollet|sol[ée]aire|jumeau|gastro|cheville|calcan/i.test(z)).sort((a, b) => b[1] - a[1])[0];
  return x ? {z: x[0], v: +x[1]} : null;
}

/* ---------- les jours ---------- */
/* On part de chaque course et on remonte le temps. Une course écrite par le coach et pas encore ajoutée compte aussi ; une séance
   « Réglage » sans course connue compte comme juste avant une course. */
function sp4Plan() {
  if (SP4C) return SP4C;
  if (!raceOn()) return {days: {}, races: [], done: []};
  const races = [...crsAll().filter(r => crsGet(r.d).sh !== 'spikes').map(r => ({d: r.d, n: r.n})), ...crsHint(-14).filter(h => h.d).map(h => ({d: h.d, n: h.n, add: 1}))].sort((a, b) => a.d.localeCompare(b.d));
  const done = sp4Log(), plate = racePlate(), F = [], C = [], last = {}, days = {}, near = (d, k) => { const j = daysBetween(d, k); return j >= 0 && j < SP4_GAP; };
  for (let i = 0; i <= 45; i++) {
    const k = addDays(TODAY, i); if (!i && (kindDone(k, 'track') || kindSkip(k, 'track'))) continue;
    let p = null; try { p = planForK(k, 'track'); } catch (e) {}
    if (p?.items?.some(sp4Fast)) F.push({k, id: p.id, reg: /r[ée]glage|(veille|avant) (de )?(la )?(comp|course)/i.test(`${p.name || ''} ${p.title || ''}`)});
  }
  for (const s of F) if (s.reg && !races.some(r => r.d > s.k && daysBetween(s.k, r.d) <= 6)) races.push({d: addDays(s.k, 2), n: '', no: s.k});
  races.sort((a, b) => a.d.localeCompare(b.d));
  const G = races.filter(r => r.d > TODAY), free = F.filter(s => !races.some(r => near(r.d, s.k)));
  for (const r of G) { const s = free.filter(x => x.k < r.d && daysBetween(x.k, r.d) <= 6).at(-1); if (s && !C.includes(s.k)) { C.push(s.k); last[s.k] = r.d; } }
  if (plate) for (const r of G) for (const s of [...free].reverse()) if (s.k < r.d && daysBetween(s.k, r.d) <= SP4_WIN && !C.includes(s.k) && C.every(d => Math.abs(daysBetween(d, s.k)) >= SP4_GAP) && !done.some(x => near(x.k, s.k))) C.push(s.k);
  const hurt = sp4Hurt(), seen = [];
  for (const k of C.sort()) {
    const from = addDays(k, -28), n = 1 + done.filter(x => x.k >= from && x.k < k && x.f !== 1).length + seen.filter(d => d >= from).length + G.filter(r => !r.no && r.d < k && r.d >= from).length, id = F.find(s => s.k === k).id;
    if (k === TODAY && hurt) { days[k] = {id, n: 0, hurt}; continue; }
    days[k] = {id, n: !plate ? 4 : Math.min(4, last[k] ? Math.max(3, n) : n), last: last[k] || ''}; seen.push(k);
  }
  SP4C = {days, races, done}; queueMicrotask(() => { SP4C = null; }); return SP4C;
}
// Pour une séance (la version choisie) : les courses de chaque bloc avec sa paire de course, et si l'échauffement les met déjà.
function sp4Of(p, k) {
  const I = p?.items || [], o = {by: I.map(() => 0), warm: false, on: false, n: 0, tot: 0, hurt: null}; if (p?.kind !== 'track' || !I.length) return o;
  const id = p.src?.id || p.id, D = sp4Plan().days, d = k ? D[k]?.id === id ? D[k] : null : Object.keys(D).sort().map(x => D[x]).find(x => x.id === id), prog = (p.warm?.sel || []).some(x => WX[x]?.g === 'prog');
  if (I.some(it => it.shoe === 'carbon' && motMain(it))) o.w = 1, I.forEach((it, i) => { if (it.shoe === 'carbon' && motMain(it)) o.by[i] = sp4N(it); });
  else if (d?.hurt) o.hurt = d.hurt;
  else if (d) {
    let left = d.n === 1 && prog ? 0 : d.n <= 2 ? 1 : d.n === 3 ? 4 : 99, m = 0;
    I.forEach((it, i) => { const n = sp4N(it), x = n * sp4M(it); if (left > 0 && sp4Fast(it) && m + x <= SP4_MAX && (d.n > 2 || n <= 6)) { o.by[i] = n; left -= n; m += x; } });
    if (d.n === 1) o.warm = prog;
  }
  if (typeof shpGet === 'function') shpGet(p, k || Object.keys(D).sort().find(x => D[x].id === id) || TODAY).forEach((c, i) => { if (c) o.by[i] = c[0] === 'carbon' ? sp4N(I[i]) : 0; });
  I.forEach((it, i) => { if (o.by[i] || sp4Fast(it)) o.tot += sp4N(it); }); o.n = o.by.reduce((a, b) => a + b, 0);
  // Mises dès les accélérations quand le premier vrai bloc se court avec : une seule fois à changer de chaussures.
  if (o.n && prog && o.by[I.findIndex(it => motMain(it) && motType(it) !== 'tech')]) o.warm = true;
  o.on = o.n > 0 || o.warm; return o;
}

/* ---------- à l'écran ---------- */
function sp4T(on) { return on ? `<i class="sp4t">${esc(raceShoe())}</i>` : ''; }
// Le bloc entier, ou « 2 en » + le nom de la paire.
function sp4B(n, tot) { return !n ? '' : `<i class="sp4t">${n < tot ? `${n} en ${esc(raceShoe())}` : esc(raceShoe())}</i>`; }
// Le bas de la jambe fait mal : dit en haut de la séance. Un toucher ouvre le plan de ses pointes de course.
function sp4Chip(o) { return !o.on && o.hurt ? `<button type="button" class="chiptag sp4c no" data-sp4>Pointes normales · ${esc(o.hurt.z.toLowerCase())} ${fx(o.hurt.v, 0)}/10</button>` : ''; }

/* ---------- pendant la séance ---------- */
function sp4Start(p) {
  const L = S.live; if (!L || L.kind !== 'track') return; shpStart(p, L); const o = sp4Of(p, L.date); if (!o.on) return; L.sp4 = {w: o.warm ? 1 : 0};
  L.items.forEach((it, i) => { const n = o.by[i]; if (!n || !it.reps || !it.p) return; if (n >= it.reps.length) it.p.shoe = 'carbon'; else { it.p.shoe = 'spikes'; it.p.cb = n; } });
}
function sp4Run(it, j) { return it.p?.shoe === 'carbon' || j < (+it.p?.cb || 0); }
function sp4Live() { const L = S.live; return !!L && (/SP4|carbone/i.test(L.shoes || '') || !!L.sp4?.w || (L.items || []).some(it => it.reps && (it.p?.shoe === 'carbon' || +it.p?.cb > 0))); }
// Fin de séance : une question, seulement s'il devait les porter.
function sp4Fin() { if (!sp4Live()) return ''; const f = S.live.sp4?.f; return `<div class="sec-label">${esc(raceTes())}</div><div class="chips2b">${SP4_FEEL.map(([v, l]) => `<button type="button" class="chip" data-sp4f="${v}" aria-pressed="${f === v}">${esc(l)}</button>`).join('')}</div>`; }
// Ce qui est gardé avec la séance. « Pas mises » les enlève de chaque bloc.
function sp4Doc(L, items) {
  const f = L.sp4?.f, all = /SP4|carbone/i.test(L.shoes || ''), on = all || items.some(it => it.shoe === 'carbon' || +it.cb > 0) || !!L.sp4?.w; if (!on) return {};
  if (f === 0) for (const it of items) { if (it.shoe === 'carbon') { it.shoe = 'spikes'; delete it.gid; } delete it.cb; }
  return {sp4: f ?? 9, ...(all && f === 0 ? {shoes: null} : {})};
}
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-sp4f]');
  if (b && S.live) { const v = +b.dataset.sp4f, x = S.live.sp4 ||= {w: 0}; if (x.f === v) delete x.f; else x.f = v; saveLive(); b.parentElement.querySelectorAll('[data-sp4f]').forEach(c => c.setAttribute('aria-pressed', x.f === +c.dataset.sp4f)); oneHap?.(8); return; }
  if (e.target.closest?.('[data-sp4]')) { e.stopPropagation(); sp4Pane(); return; }
  if (e.target.closest?.('[data-sp4crs]')) crsList();
});

/* ---------- la page de sa paire de course : où il en est, les prochaines fois, la règle ---------- */
function raceTes() { const n = raceShoe(); return 'Tes ' + (eqpOf('carbon') ? n : n.toLowerCase()); }
// Paire de course ou pointes, sur la même course : la moyenne de ses chronos, dès 2 de chaque. Le gain change d'un sprinteur à l'autre.
function sp4Cmp() {
  const G = {}, lim = addDays(TODAY, -150), f0 = raceFrom();
  for (const l of logs()) if (l.kind === 'track' && l.date >= lim) for (const it of l.items || []) if (it.reps && !it.res) it.reps.forEach((r, j) => {
    const d = +r.dist, t = +r.t, c = eqpCode(l, it, j) === 'carbon' || j < (+it.cb || 0), fly = it.start === 'fly'; if (!(t > 0) || !(d > 0) || d > 70 || (!c && eqpCode(l, it, j) !== 'spikes') || l.date < f0) return;
    const g = G[`${d}|${it.start || ''}|${fly ? +it.run || 0 : ''}`] ||= {n: `${d} m${fly ? ' lancé' : it.start === 'blocks' ? ' départ' : ''}`, d, c: [], s: []}; g[c ? 'c' : 's'].push(t);
  });
  return Object.values(G).filter(g => g.c.length > 1 && g.s.length > 1).sort((a, b) => a.d - b.d).slice(0, 4);
}
function sp4CmpH() {
  const K = sp4Cmp(); return !K.length ? '' : `<div class="sec-label">Tes chronos, l'une et l'autre</div><div class="card sp4k"><div class="hd"><span></span><b>${esc(raceShoe())}</b><b>${esc(shoeNm('spikes'))}</b></div>${K.map(g => `<div><span>${esc(g.n)}</span><b class="num${mean(g.c) < mean(g.s) ? ' up' : ''}">${fx(mean(g.c), 2)}</b><b class="num${mean(g.s) < mean(g.c) ? ' up' : ''}">${fx(mean(g.s), 2)}</b></div>`).join('')}</div>`;
}
// Dans la fiche de sa paire de course (labo/one-gear.js) : les dates, ce qu'il en pense à chaque fois, ses chronos, la règle.
function sp4Body() {
  const {days, races, done} = sp4Plan(), from = addDays(TODAY, -28), W = done.filter(x => x.k >= from), R = [], sp = shoeNm('spikes');
  for (const x of W) R.push({k: x.k, off: 1, t: x.race ? crsOn(x.k)?.n || 'Course' : x.n, s: x.race ? `Courue en ${raceShoe()}` : (SP4_FEEL.find(f => f[0] === x.f) || [0, 'Mises'])[1]});
  for (const [k, d] of Object.entries(days)) { const p = planForK(k, 'track'); if (!p) continue; const o = sp4Of(sesOf(p), k); R.push({k, id: p.id, t: o.hurt ? 'Pointes normales' : !o.n ? 'À l\'échauffement seulement' : o.n < o.tot ? sesOf(p).items.filter((it, i) => o.by[i]).map(motLbl).join(' et ') : o.tot > 1 ? `Les ${o.tot} courses` : 'Ta course', s: o.hurt ? `${cap(o.hurt.z)} à ${fx(o.hurt.v, 0)}/10` : sp4Nm(p.name)}); }
  const end = Object.keys(days).sort().at(-1) || '', nx = races.find(r => r.d >= TODAY); for (const r of races) if (r.d >= TODAY && (r === nx || r.d <= addDays(end || TODAY, 6))) R.push({k: r.d, go: 1, t: r.no ? 'Ta course' : r.n, s: r.no ? 'Ajoute sa date' : r.add ? 'Écrite par ton coach : ajoute-la' : `En ${raceShoe()}`, add: r.no || r.add, no: r.no, d: r.d});
  R.sort((a, b) => a.k.localeCompare(b.k) || (a.go || 0) - (b.go || 0));
  const row = x => `<li class="${x.off ? 'off' : ''}${x.go ? ' go' : ''}"><time>${x.no ? '' : esc(fmtShort(x.k).replace(/^\S+\s+(?=\d)/, ''))}</time><div${x.id ? ` data-tplanv="${esc(x.id)}" role="button" tabindex="0"` : ''}><b>${esc(x.t)}</b><p>${esc(x.s)}</p>${x.add ? '<span class="crsb"><button type="button" class="chip" data-sp4crs>Mes courses</button></span>' : ''}</div></li>`;
  // D'abord jusqu'à sa prochaine course ; la suite reste à un toucher.
  const c = nx ? R.findIndex(x => x.go && x.k >= TODAY) + 1 : 0, A = c && R.length - c > 1 ? R.slice(0, c) : R, Z = R.slice(A.length);
  return `<div class="sec-label">Quand les mettre</div>${R.length ? `<ol class="crsl">${A.map(row).join('')}</ol>${Z.length ? `<details class="reu-d sp4d"><summary>Après ta course (${Z.length})</summary><ol class="crsl">${Z.map(row).join('')}</ol></details>` : ''}` : `<p class="crsask">Pas de course dans les 3 semaines : garde tes ${esc(sp)}.</p>`}
    ${sp4CmpH()}
    <details class="reu-d sp4d"><summary>La règle et les études</summary><div class="card sp4r"><div><b>Oui</b><span>Départs et lancés courts, à fond</span></div><div><b>Non</b><span>Côtes, résistance, 75 %, 80 m et plus</span></div><div><b>Repos</b><span>3 jours entre deux fois</span></div>${racePlate() ? `<div><b>Course</b><span>Encore dures à tenir 2 jours avant : cours en ${esc(sp)}</span></div>` : ''}<div><b>Douleur</b><span>Tibia, pied, mollet ou Achille à 3/10 : ${esc(sp)} ce jour-là</span></div></div>
    <p class="note" style="text-align:left">Études : <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC11364731/" target="_blank" rel="noopener">Bernuz 2024</a> · <a href="https://commons.nmu.edu/isbs/vol41/iss1/80" target="_blank" rel="noopener">Herrero Molleda 2023</a> · <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC10356879/" target="_blank" rel="noopener">Tenforde 2023</a></p></details>`;
}
// Le bouton « SP4 » d'une séance ouvre la fiche de la paire. Sans liste : la même page, toute seule.
function sp4Pane() { const g = eqpOf('carbon'); if (g) { eqpOpen(g.id); return; } openPane({title: raceTes(), key: 'sp4', render: () => `<div class="sp4p">${sp4Body()}</div>`}); }

/* ---------- pour les coachs (sprint, muscu, point du dimanche) ---------- */
function sp4Coach() {
  if (!raceOn()) return 'Pas de pointes de course en ce moment.'; const {days, done} = sp4Plan(), W = done.filter(x => x.k >= addDays(TODAY, -28)), T = ['l\'échauffement', 'un bloc rapide entier', 'des blocs entiers, 4 courses au moins', 'toutes les courses rapides'];
  return `Pointes de course (${eqpOf('carbon')?.n || 'pointes carbone'}${racePlate() ? ', plaque carbone' : ', sans plaque'}) : ${W.length ? `portées ${W.length} fois en 28 jours (${W.map(x => `${x.k} ${x.race ? 'course' : (SP4_FEEL.find(f => f[0] === x.f) || [0, 'sans avis'])[1].toLowerCase()}`).join(', ')})` : 'pas portées depuis 28 jours'}. L'appli les place seule : ${Object.entries(days).filter(([, d]) => d.n).map(([k, d]) => `${k} ${T[d.n - 1]}`).join(', ') || 'aucune séance prévue avec'}.`;
}
// Pour la muscu : seulement les soirs où il court avec.
function sp4Gym() { const D = Object.entries(sp4Plan().days).filter(([, d]) => d.n).map(([k]) => k); return D.length ? `Soirs en pointes de course : ${D.join(', ')}. Ces jours-là : aucun saut en plus, pas de mollets lourds le matin.` : ''; }
function sp4Rule() { return `pointes de course (${raceShoe()}) : l'appli les place seule sur les départs et lancés courts des 3 semaines avant une course, par paliers ; n'écris "shoe" sur une ligne que pour décider autrement ("carbon" = pointes de course, "spikes" = pointes normales, "run" = running)`; }
