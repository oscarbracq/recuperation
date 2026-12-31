/* ================= Ton équipement : tes paires, leur usure (v241, décembre 2026) =================
   Oscar, le 25 décembre : « il faut que ce soit adaptable. Si un jour j'ai des autres chaussures […] il faut que je puisse changer sur
   l'application et pas te changer directement ». Et : « un tout petit outil, sur Garmin il y a un truc […] pour savoir à quel niveau
   l'usure de la chaussure est arrivée […] je veux pas que tu fasses de doublons ». Et : une seule question pour les chaussures, par séance.
   · Ses paires sont dans SES données (settings/app.gear), jamais dans le code : {id, n nom, s nom court, t genre, c plaque carbone,
     km et nb au compteur le jour d, gm = compteur pris sur Garmin, max limite en km, from, end rangée, cur = depuis quels jours c'est
     sa paire du moment}.
   · Le compte d'un jour, sans doublon : la montre dit combien de kilomètres, l'appli dit avec quelles chaussures.
       total du jour = le plus grand des deux (montre ou appli), jamais la somme.
       Les mètres courus en pointes vont aux pointes, le reste à la paire de running du moment.
   · Un compteur pris sur Garmin contient déjà les courses de la montre jusqu'au jour d : on n'ajoute que ce qui n'y était pas
     (séances sans montre), et on déplace les mètres courus en pointes, que Garmin avait mis sur la running.
   · it.shoe reste « carbon, spikes, run, socks, bare » ; it.gid = une paire précise quand il en a plusieurs du même genre.
   · Ses vélos (26 décembre) : la montre donne les sorties, l'appli dit lequel. « Moins de 15 km, en général c'est que j'ai pas pris le vélo
     […] si je fais plus de kilomètres, ça ajoute plutôt l'autre » : chaque vélo a son seuil (lo, en km), et chaque sortie se change à la
     main (settings/app.ride[id de la sortie] = id du vélo). Une vraie sortie est demandée une fois dans « À ne pas oublier ».
   · Comment il est dedans : f = [[jour, 1 à 3]] (dures à tenir, ça va, à l'aise), plus ce qu'il répond en fin de séance pour la paire de course.
   Tout est en « function » et en « var » : la première page s'affiche avant la fin du chargement de ce fichier. */
var EQPC = null, EQPE = null, SHX = 'live';
var EQP_T = {race: 'Pointes carbone', spikes: 'Pointes normales', frac: 'Running de fractionné', easy: 'Running de footing', bike: 'Vélo', other: 'Autre'};
var EQP_CODE = {race: 'carbon', spikes: 'spikes', frac: 'run', easy: 'run'};
var EQP_MAX = {frac: 800, easy: 800};
var EQP_BASE = {carbon: 'Pointes carbone', spikes: 'Pointes normales', run: 'Running', socks: 'Pieds nus', bare: 'Pieds nus'};
function eqpAll() { const L = typeof S !== 'undefined' && S.app?.gear; return Array.isArray(L) ? L.filter(g => g && g.id && g.n) : []; }
function eqpOn(g, k = TODAY) { return (!g.from || g.from <= k) && (!g.end || g.end > k); }
// Depuis quand c'est sa paire du moment, vu de ce jour-là ('' : jamais).
function eqpCur(g, k = TODAY) { return (g.cur || []).filter(d => d <= k).sort().at(-1) || ''; }
// La paire qui correspond à un code, ce jour-là : la paire du moment, sinon celle de fractionné, sinon la plus récente.
function eqpOf(code, k = TODAY, gid) {
  const L = eqpAll(); if (!L.length || !EQP_CODE) return null; if (gid) { const g = L.find(g => g.id === gid); if (g) return g; }
  const T = Object.keys(EQP_CODE).filter(t => EQP_CODE[t] === code);
  return L.filter(g => T.includes(g.t) && eqpOn(g, k)).sort((a, b) => eqpCur(b, k).localeCompare(eqpCur(a, k)) || T.indexOf(a.t) - T.indexOf(b.t) || String(b.from || '').localeCompare(a.from || ''))[0] || null;
}
// Le nom court, pour ses séances : sans la marque ni les mots qui ne servent à rien.
function eqpShort(n) {
  let s = ` ${String(n || '').replace(/\s+/g, '  ')} `;
  s = s.replace(/\s(adidas|nike|hoka|one one|puma|asics|new|balance|saucony|brooks|mizuno|on|under|armour|salomon|decathlon|kiprun|kalenji|evadict|adizero|prime|zoom|air|fuelcell|evospeed|metaspeed|sprint|pointes?|running|chaussures?|homme|femme)(?=\s)/gi, ' ').replace(/\s+/g, ' ').trim();
  return (s || String(n || '').trim()).slice(0, 14);
}
function eqpS(g) { return g.s || eqpShort(g.n); }
function shoeNm(code, k, gid) { const g = eqpOf(code, k, gid); return g ? eqpS(g) : EQP_BASE?.[code] || ''; }
// Sa paire de course du moment. Sans liste : un mot simple.
function raceShoe(k) { return shoeNm('carbon', k || TODAY); }
function raceOn(k = TODAY) { return !eqpAll().length || !!eqpOf('carbon', k); }
// Avec une plaque : on s'y habitue par paliers. Sans plaque : rien à apprendre.
function racePlate(k = TODAY) { const g = eqpOf('carbon', k); return g ? g.c !== 0 : true; }
// Le jour où il a eu cette paire : ses paliers repartent de là.
function raceFrom() { return eqpOf('carbon')?.from || ''; }
function shoeTxt(v, gid) { return v === 'bare' || v === 'socks' ? 'pieds nus' : EQP_BASE[v] ? 'en ' + (eqpOf(v, TODAY, gid) ? shoeNm(v, TODAY, gid) : EQP_BASE[v].toLowerCase()) : ''; }

/* ---------- ses vélos ---------- */
// Les sorties d'un jour, vues par la montre : les vraies sorties, les trajets, et le reste du total du jour (petits trajets sans détail).
function bikeRides(k) {
  const L = [], ok = a => /cycl|bik/.test(a.type || '') && !/indoor|virtual/.test(a.type || '') && +a.km > 0;
  for (const a of G(k, 'acts') || []) if (ok(a)) L.push({id: String(a.id || k + ' ' + (a.start || '')), k, km: +a.km, t: a.start || '', n: 'Sortie à vélo'});
  for (const a of G(k, 'trips') || []) if (ok(a)) L.push({id: String(a.id || k + ' ' + (a.start || '')), k, km: +a.km, t: a.start || '', n: 'Trajet à vélo'});
  const r = (+G(k, 'bikeKm') || 0) - L.reduce((s, a) => s + a.km, 0); if (r > .3) L.push({id: k + ' +', k, km: r, t: '', n: 'Petits trajets', small: 1}); return L;
}
function bikeAll(k = TODAY) { return eqpAll().filter(g => g.t === 'bike' && eqpOn(g, k)).sort((a, b) => (+a.lo || 0) - (+b.lo || 0)); }
// Le vélo d'une sortie : celui qu'il a dit, sinon celui de cette distance.
function bikeOf(r) { const c = S.app?.ride?.[r.id], g = c && eqpAll().find(x => x.id === c); if (g) return g; const L = bikeAll(r.k); return (r.small ? L[0] : L.filter(x => (+x.lo || 0) <= r.km).at(-1)) || L[0] || null; }
// Une vraie sortie des 3 derniers jours, quand il a plusieurs vélos : on lui demande une fois.
function bikeAsk() { const O = []; for (let i = 0; i < 3; i++) { const k = addDays(TODAY, -i); if (bikeAll(k).length < 2) continue; for (const r of bikeRides(k)) if (r.km >= 10 && !r.small && !S.app?.ride?.[r.id]) O.push({...r, g: bikeOf(r)}); } return O; }
function bikeSet(id, gid) { S.app = {...(S.app || {}), ride: {...(S.app?.ride || {}), [id]: gid}}; EQPC = null; }

/* ---------- comment il est dedans ---------- */
var EQP_F = [[1, 'Dures à tenir'], [2, 'Ça va'], [3, 'À l\'aise']];
function eqpFeel(g) { const M = {}; for (const [k, v] of g.f || []) M[k] = +v; if (g.t === 'race' && g.id === eqpOf('carbon')?.id) for (const x of sp4Log()) if (x.f > 0 && x.f < 4) M[x.k] = x.f; return Object.keys(M).sort().map(k => ({k, v: M[k]})); }

/* ---------- le compte, sans doublon ---------- */
function eqpCode(l, it, j) { const w = l.shoes || ''; return it.shoe === 'carbon' || j < (+it.cb || 0) ? 'carbon' : it.shoe || (/SP4|carbone/i.test(w) ? 'carbon' : /pointes/i.test(w) ? 'spikes' : /running/i.test(w) ? 'run' : ''); }
// Le nom de la paire d'une course gardée (la j-ième du bloc).
function shoeOfRun(l, it, j) { const c = eqpCode(l, it, j); return c ? shoeNm(c, l.date, c === 'carbon' && it.shoe !== 'carbon' ? '' : it.gid) : ''; }
function eqpCalc() {
  if (EQPC) return EQPC; const L = eqpAll(), R = {}, D = {}, day = k => D[k] ||= {m: {}, a: 0, w: 0, n: '', rc: 0};
  for (const g of L) R[g.id] = {g, m: (+g.km || 0) * 1000, n: +g.nb || 0, rc: 0, p: 0, H: []};
  const w0 = addDays(TODAY, -56), t0 = L.map(g => g.d || '').filter(Boolean).sort()[0] || TODAY;
  for (const l of logs()) if (l.kind === 'track' && l.date <= TODAY) { const d = day(l.date); d.n = sp4Nm(l.name);
    for (const it of l.items || []) (it.reps || []).forEach((r, j) => { const m = +r.dist || 0; if (!(m > 0)) return; d.a += m; const c = eqpCode(l, it, j), g = c ? eqpOf(c, l.date, c === 'carbon' && it.shoe !== 'carbon' ? '' : it.gid) : null, id = g ? g.id : c === 'socks' || c === 'bare' ? '_' : ''; if (id) d.m[id] = (d.m[id] || 0) + m; }); }
  // Ses courses officielles : un chrono = une course, avec la paire de course.
  for (const c of S.app?.cap?.chronos || []) { const g = c.d && c.d <= TODAY ? eqpOf(crsGet(c.d).sh === 'spikes' ? 'spikes' : 'carbon', c.d) : null, m = parseInt(c.ev || '60', 10) || 0; if (!g || !m) continue; const d = day(c.d); d.m[g.id] = (d.m[g.id] || 0) + m; d.a += m; d.rc++; d.n = 'Course'; }
  for (let k = t0 < w0 ? t0 : w0; k <= TODAY; k = addDays(k, 1)) if (runKm(k) > .2) day(k);
  const ov = S.app?.gearday || {};
  for (const [k, d] of Object.entries(D).sort((a, b) => a[0].localeCompare(b[0]))) {
    d.w = runKm(k) > .2 ? runKm(k) * 1000 : 0;
    const def = eqpOf('run', k), to = (ov[k] && L.find(g => g.id === ov[k])) || def, M = {...d.m}, src = d.w && d.a ? 2 : d.w ? 1 : 0;
    if (to) M[to.id] = Math.max(0, Math.max(d.w, d.a) - Object.entries(M).reduce((s, [id, v]) => s + (id === to.id ? 0 : v), 0));
    for (const g of L) {
      const r = R[g.id], m = M[g.id] || 0, had = g.gm && k <= (g.d || '') && g === def ? d.w : 0; if ((!m && !had) || (g.from && k < g.from)) continue;
      if (k > w0) r.p += m; if (!g.gm && k <= (g.d || '')) continue;
      r.m += m - had; if (m) { if (!had) r.n++; if (EQP_CODE[g.t] && d.rc && M[g.id]) r.rc += d.rc; r.H.push({k, m, src, n: d.n, had}); }
    } }
  if (L.some(g => g.t === 'bike')) for (let k = t0 < w0 ? t0 : w0; k <= TODAY; k = addDays(k, 1)) for (const x of bikeRides(k)) {
    const g = bikeOf(x), r = g && R[g.id]; if (!r || (g.from && k < g.from)) continue; const m = x.km * 1000; if (k > w0) r.p += m; if (k <= (g.d || '')) continue; r.m += m; r.n++; r.H.push({k, m, src: 1, n: x.n, ride: x.id}); }
  EQPC = R; queueMicrotask(() => { EQPC = null; }); return R;
}
// Pour une paire : kilomètres, sorties, part de la limite, et le temps qu'il reste à son rythme des 8 dernières semaines.
function eqpStat(g) {
  const r = eqpCalc()[g.id] || {m: (+g.km || 0) * 1000, n: +g.nb || 0, rc: 0, p: 0, H: []}, km = Math.max(0, r.m / 1000), max = +g.max || 0, pct = max ? km / max : null, wk = r.p / 8000, left = max ? Math.max(0, max - km) : null, w = left != null && wk >= .4 ? left / wk : null;
  return {...r, km, max, pct, left, wk, t: w == null ? '' : w < 1 ? 'moins d\'une semaine' : w < 9 ? `${Math.round(w)} semaine${Math.round(w) > 1 ? 's' : ''}` : w < 78 ? `${Math.round(w / 4.35)} mois` : 'plus d\'un an'};
}
// Une paire presque finie : elle passe dans les choses à ne pas oublier (labo/one-rappels.js).
function gearWorn() { return eqpAll().filter(g => eqpOn(g) && +g.max > 0).map(g => ({g, x: eqpStat(g)})).filter(q => q.x.pct >= .9).map(q => ({id: q.g.id, n: eqpS(q.g), bike: q.g.t === 'bike', s: `${fx(q.x.km)} km sur ${fx(q.x.max)}`})); }

/* ---------- la page « Équipement » ---------- */
var EQP_IC = {
  race: '<path d="M3 14V8.500c1.800 1.600 3.800 1.600 5.300-.400l1.900 1.400c1.500 2.300 3.800 3.500 7.300 3.900 2 .200 3.500 1 3.500 2.600H4.500A1.500 1.500 0 0 1 3 14.500zM12.500 16l-.8 2.500M15.500 16l-.8 2.500M18.500 16l-.8 2.500"/>',
  spikes: '<path d="M3 14V8.500c1.800 1.600 3.800 1.600 5.300-.400l1.900 1.400c1.500 2.300 3.800 3.500 7.300 3.900 2 .200 3.500 1 3.500 2.600H4.500A1.500 1.500 0 0 1 3 14.500zM13 16v2.200M16 16v2.200M19 16v2.200"/>',
  run: '<path d="M3 13.500V8c1.800 1.600 3.800 1.600 5.300-.400l2 1.500c1.500 2.200 3.700 3.200 7.200 3.700 2 .300 3.500 1.200 3.500 2.900V17a1.500 1.500 0 0 1-1.500 1.500H4.500A1.500 1.500 0 0 1 3 17zM3 14.500h7c1.500 0 2.200 1.200 4 1.200h7M10.300 9.100l-1.200 1.500M12.200 11l-1.200 1.400"/>',
  bike: '<circle cx="6" cy="15.500" r="3.700"/><circle cx="18" cy="15.500" r="3.700"/><path d="M6 15.500 9.500 8.500h5.500l3 7M9.500 8.500l3 7H6M8 6h3M15 8.500 14 6h2.500"/>',
  other: '<path d="M4 8.500h16l-1.200 10a1.500 1.500 0 0 1-1.500 1.300H6.700a1.500 1.500 0 0 1-1.500-1.300zM8.500 8.500V7a3.500 3.500 0 0 1 7 0v1.500"/>'};
function eqpIc(t, s = 22) { return `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${EQP_IC?.[t === 'frac' || t === 'easy' ? 'run' : t] || ''}</svg>`; }
function eqpKm(km) { return km > 0 ? fx(km, km < 100 ? 1 : 0) : '0'; }
function eqpOuts(x) { return !x.n ? 'Pas encore de sortie' : `${x.n} sortie${x.n > 1 ? 's' : ''}${x.rc ? ` · ${x.rc} course${x.rc > 1 ? 's' : ''}` : ''}`; }
function eqpSub(g, x) { return !x.max ? (EQP_CODE[g.t] || g.t === 'bike' ? eqpOuts(x) : g.from ? 'Depuis le ' + fmtMemo('gq', g.from, {day: 'numeric', month: 'short'}) : '') : x.pct >= 1 ? (g.t === 'bike' ? 'Révision à faire' : 'À changer') : `Reste ${fx(x.left)} km${x.t ? ` · ${x.t}` : ''}`; }
function eqpBar(x) { return x.max ? `<i class="eqb${x.pct >= 1 ? ' bad' : x.pct >= .8 ? ' warn' : ''}"><u style="width:${Math.round(clamp(x.pct, .02, 1) * 100)}%"></u></i>` : ''; }
function eqpRow(g, mini) { const x = eqpStat(g); return `<button type="button" class="eqr" data-eqp="${esc(g.id)}"><i class="eqi">${eqpIc(g.t)}</i><span><b>${esc(mini ? eqpS(g) : g.n)}</b>${mini ? '' : `<small>${esc(g.t === 'bike' ? (+g.lo > 0 ? `Sorties de ${fx(+g.lo)} km et plus` : bikeAll().length > 1 ? 'Petites sorties' : 'Toutes tes sorties') : EQP_T[g.t] || '')}</small>`}${eqpBar(x)}<small>${esc(eqpSub(g, x))}</small></span><strong class="num">${eqpKm(x.km)}<small>km</small></strong></button>`; }
function eqpSort(L) { const O = Object.keys(EQP_T); return L.slice().sort((a, b) => O.indexOf(a.t) - O.indexOf(b.t) || eqpCur(b).localeCompare(eqpCur(a))); }
function eqpHtml() {
  const L = eqpAll(), A = eqpSort(L.filter(g => eqpOn(g))), Z = L.filter(g => !eqpOn(g)), grp = (t, X) => X.length ? `<div class="sec-label">${t}</div><div class="eql">${X.map(g => eqpRow(g)).join('')}</div>` : '';
  return `<div class="eqp">${A.length ? grp('Chaussures', A.filter(g => EQP_CODE[g.t])) + grp('Vélos', A.filter(g => g.t === 'bike')) + grp('Autre', A.filter(g => !EQP_CODE[g.t] && g.t !== 'bike')) : '<p class="crsask">Ajoute tes paires et tes vélos : l\'appli compte les kilomètres toute seule.</p>'}
    <button type="button" class="btn" data-eqpnew style="width:100%;margin-top:16px">+ Ajouter un équipement</button>
    ${Z.length ? `<details class="reu-d"><summary>Rangés (${Z.length})</summary><div class="eql">${eqpSort(Z).map(g => eqpRow(g)).join('')}</div></details>` : ''}
    <p class="note" style="text-align:left">Repère : une running se change entre 500 et 800 km (<a href="https://www.nike.com/a/how-often-to-replace-running-shoes" target="_blank" rel="noopener">Nike</a>, <a href="https://www.rei.com/learn/expert-advice/replace-shoes.html" target="_blank" rel="noopener">REI</a>). Des pointes : quand la semelle se décolle ou ne tient plus les pointes.</p></div>`;
}
function eqpPane() { openPane({title: 'Équipement', key: 'eqp', render: eqpHtml}); }
function gearPane() { eqpPane(); }
// Sur la page Profil et dans les chiffres du sprint : une petite case par paire et par vélo, puis « Ajouter ».
function eqpCard() {
  const A = eqpSort(eqpAll().filter(g => eqpOn(g))).slice(0, 8), sub = (g, x) => { const f = EQP_CODE[g.t] && !x.max ? eqpFeel(g).at(-1) : null; return f ? EQP_F.find(o => o[0] === f.v)[1] : eqpOuts(x); };
  return `<div class="card gqt"><button type="button" class="gqt-h" data-eqpall><b>Équipement</b>${ICON.chev}</button>${A.length ? `<div class="gqt-g">${A.map(g => { const x = eqpStat(g); return `<button type="button" data-eqp="${esc(g.id)}"><span>${eqpIc(g.t, 18)}<b>${esc(eqpS(g))}</b></span><strong class="num">${eqpKm(x.km)}<small>km</small></strong>${x.max ? eqpBar(x) : `<em>${esc(sub(g, x))}</em>`}</button>`; }).join('')}</div>` : '<p class="small muted" style="margin:6px 6px 0">Ajoute tes paires et tes vélos : l\'appli compte les kilomètres.</p>'}<button type="button" class="gqt-a" data-eqpnew>+ Ajouter</button></div>`;
}

/* ---------- la fiche d'une paire ou d'un vélo : ce qu'il a fait avec, comment il est dedans, quand la mettre ---------- */
function eqpOpen(id) { const g = eqpAll().find(x => x.id === id); if (!g) { eqpForm(''); return; } openPane({title: eqpS(g), inf: 'km', key: 'eqi' + id, render: () => eqpInfo(id)}); }
// Ses chronos officiels avec cette paire : la paire de course, sauf quand il a dit « pointes normales » pour cette course-là.
function eqpRuns(g) {
  const L = (S.app?.cap?.chronos || []).filter(c => c.d && c.d <= TODAY && +c.t > 0).map(c => ({d: c.d, t: +c.t, ev: c.ev || '60 m'})), p = S.profile?.sprinter || {};
  for (const [t, d, ev] of [[p.pb60, p.pb60Date, '60 m'], [p.pb100, p.pb100Date, '100 m']]) if (+t > 0 && d && S.app?.course?.[d]?.sh && !L.some(x => x.d === d)) L.push({d, t: +t, ev});
  return L.filter(c => eqpOf(crsGet(c.d).sh === 'spikes' ? 'spikes' : 'carbon', c.d)?.id === g.id).sort((a, b) => b.d.localeCompare(a.d)).slice(0, 6);
}
function eqpFeelH(g) {
  const L = eqpFeel(g).slice(-14), z = L.at(-1), dt = k => fmtMemo('gq', k, {day: 'numeric', month: 'short'});
  return `<div class="card eqf"><span class="eyebrow">Comment tu es dedans</span><div class="eqf3">${EQP_F.map(([v, l]) => `<button type="button" class="chip" data-eqfeel="${esc(g.id)}|${v}" aria-pressed="${z?.v === v}">${l}</button>`).join('')}</div>${L.length > 1 ? `<div class="eqfh" role="img" aria-label="Du ${dt(L[0].k)} au ${dt(z.k)}">${L.map(x => `<i class="f${x.v}"></i>`).join('')}</div><div class="eqfd"><span>${dt(L[0].k)}</span><span>${dt(z.k)}</span></div>` : z ? `<small class="eqfn">${z.k === TODAY ? 'Noté aujourd\'hui' : 'Noté le ' + dt(z.k)}</small>` : ''}</div>`;
}
function eqpInfo(id) {
  const g = eqpAll().find(x => x.id === id); if (!g) return '<div class="empty" style="margin-top:14px">Retiré de ta liste.</div>';
  const x = eqpStat(g), H = x.H.slice(-14).reverse(), code = EQP_CODE[g.t], bike = g.t === 'bike', race = g.t === 'race' && eqpOf('carbon')?.id === g.id, now = code && eqpOn(g) && eqpOf(code)?.id === g.id && eqpAll().some(q => q.id !== g.id && EQP_CODE[q.t] === code && eqpOn(q)), T = code ? eqpRuns(g) : [], B = bike ? bikeAll() : [], nx = B[B.findIndex(b => b.id === g.id) + 1], dt = k => esc(fmtShort(k).replace(/^\S+\s+(?=\d)/, ''));
  const rule = !bike || B.length < 2 || !eqpOn(g) ? '' : `<p class="crsask eqnow">${TICK} ${+g.lo > 0 ? `Choisi tout seul dès ${fx(+g.lo)} km` : nx ? `Choisi tout seul sous ${fx(+nx.lo || 0)} km` : 'Choisi tout seul'}</p>`;
  return `<div class="eqp eqe"><div class="eqh"><i class="eqi">${eqpIc(g.t, 30)}</i><div>${code || bike || x.km > 0 ? `<strong class="num">${eqpKm(x.km)}<small>km</small></strong>` : `<strong class="tx">${esc(eqpS(g))}</strong>`}<small>${esc([EQP_T[g.t], eqpSub(g, x), x.max ? eqpOuts(x) : ''].filter(Boolean).join(' · '))}</small></div><button type="button" class="cap-mod" data-eqmod="${esc(g.id)}">Modifier</button></div>${eqpBar(x)}
    ${eqpOn(g) ? '' : '<p class="crsask">Rangé : son compteur ne bouge plus.</p>'}${now ? `<p class="crsask eqnow">${TICK} ${code === 'run' ? 'Ta paire du moment : elle compte les courses de ta montre' : 'Ta paire du moment'}</p>` : ''}${rule}
    ${code ? eqpFeelH(g) : ''}
    ${T.length ? `<div class="sec-label">Tes chronos en course</div><div class="eqd">${T.map(c => `<button type="button" disabled><time>${dt(c.d)}</time><span>${esc(c.ev)}</span><b class="num">${chr(c.t)}</b></button>`).join('')}</div>` : ''}
    ${race ? `<div class="sp4p">${sp4Body()}</div>` : g.t === 'spikes' ? `<div class="sp4p">${sp4CmpH()}</div>` : ''}
    ${H.length ? `<div class="sec-label">${bike ? 'Tes sorties' : 'D\'où vient ce compte'}${bike && B.length > 1 ? ' <small>touche pour changer de vélo</small>' : ''}</div><div class="eqd">${H.map(h => `<button type="button"${h.ride ? ` data-ride="${h.k}|${esc(h.ride)}"` : code ? ` data-eqday="${h.k}"` : ' disabled'}><time>${dt(h.k)}</time><span>${esc(h.n || 'Course')}<small>${h.had ? 'Déjà compté par Garmin' : bike ? 'Ta montre' : ['Appli', 'Montre', 'Montre et appli, compté une fois'][h.src]}</small></span><b class="num">${h.m >= 1000 ? fx(h.m / 1000, 1) + ' km' : fx(h.m) + ' m'}</b></button>`).join('')}</div>` : ''}</div>`;
}

/* ---------- « Modifier » et « Ajouter » : tout se change ici ---------- */
function eqpForm(id) {
  const g = eqpAll().find(x => x.id === id); EQPE = g ? {...g, new: 0} : {id: 'g' + Date.now().toString(36), n: '', t: 'frac', km: 0, nb: 0, d: addDays(TODAY, -1), max: EQP_MAX.frac, from: TODAY, new: 1};
  openPane({title: g ? 'Modifier' : 'Nouvel équipement', key: 'eqp' + EQPE.id, render: eqpEdit, onClose: () => { EQPE = null; }});
}
function eqpEdit() {
  const e = EQPE; if (!e) return ''; const g = eqpAll().find(x => x.id === e.id), x = g ? eqpStat(g) : null, code = EQP_CODE[e.t], bike = e.t === 'bike', now = g && code && eqpOn(g) ? eqpOf(code) : null, more = code && eqpAll().some(q => q.id !== e.id && EQP_CODE[q.t] === code && eqpOn(q));
  return `<div class="eqp eqe">
    <div class="field"><span class="eyebrow">C'est quoi ?</span><div class="chips2b">${Object.entries(EQP_T).map(([k, l]) => `<button type="button" class="chip" data-eqt="${k}" aria-pressed="${e.t === k}">${l}</button>`).join('')}</div></div>
    <div class="field"><label class="eyebrow" for="eq-n">Nom</label><input id="eq-n" class="mini-in cap-in" data-eqf="n" value="${esc(e.n)}" placeholder="Marque et modèle" autocomplete="off"></div>
    ${code ? `<div class="field"><label class="eyebrow" for="eq-s">Son nom dans tes séances</label><input id="eq-s" class="mini-in cap-in" data-eqf="s" maxlength="14" value="${esc(e.s || '')}" placeholder="${esc(eqpShort(e.n) || 'Nom court')}" autocomplete="off"></div>` : ''}
    ${e.t === 'race' ? `<button type="button" class="eqs" data-eqc aria-pressed="${e.c !== 0}"><span><b>T'y habituer petit à petit</b><small>Quelques courses de plus à chaque fois, avant une compétition</small></span><i class="eqsw"></i></button>` : ''}
    ${bike ? `<div class="field"><label class="eyebrow" for="eq-lo">Choisi tout seul à partir de, en km</label><input id="eq-lo" class="mini-in cap-in num" inputmode="decimal" data-eqf="lo" value="${esc(e.lo || '')}" placeholder="0 : toutes les petites sorties"></div>` : ''}
    ${code || bike ? `<div class="eqg"><label><span class="eyebrow">Compteur, en km</span><input class="mini-in cap-in num" inputmode="decimal" data-eqf="kmv" value="${esc(e.kmv ?? (x ? String(Math.round(x.km * 10) / 10).replace('.', ',') : '0'))}"></label><label><span class="eyebrow">${bike ? 'Révision à' : 'À changer à'}</span><input class="mini-in cap-in num" inputmode="numeric" data-eqf="max" value="${esc(e.max || '')}" placeholder="–"></label></div>` : ''}
    <button type="button" class="btn" data-eqsave style="width:100%;margin-top:16px">${e.new ? 'Ajouter' : 'Enregistrer'}</button>
    ${now && more && now.id !== g.id ? '<button type="button" class="btn ghost" data-eqcur style="width:100%;margin-top:8px">En faire ma paire du moment</button>' : ''}
    ${g ? `<button type="button" class="btn ghost" data-eqend style="width:100%;margin-top:8px">${eqpOn(g) ? 'Ranger, je ne m\'en sers plus' : 'Remettre en service'}</button>` : ''}</div>`;
}
function eqpSave(L, more) { S.app = {...(S.app || {}), gear: L, ...(more || {})}; EQPC = null; SP4C = null; dbSet('settings/app', {...S.app, updatedAt: new Date().toISOString()}).catch(() => {}); renderMod(true); }
// Cette paire devient celle du moment, à partir d'aujourd'hui (les jours d'avant gardent la leur).
function eqpNow(L, id) { const g = L.find(x => x.id === id), code = EQP_CODE[g?.t]; return !code ? L : L.map(q => q.id === id ? {...q, cur: [...(q.cur || []).filter(d => d !== TODAY), TODAY]} : EQP_CODE[q.t] === code && (q.cur || []).includes(TODAY) ? {...q, cur: q.cur.filter(d => d !== TODAY)} : q); }
document.addEventListener('input', e => { const f = EQPE && e.target.dataset?.eqf; if (!f) return; EQPE[f] = e.target.value; if (f === 'n') { const s = document.querySelector('[data-eqf="s"]'); if (s) s.placeholder = eqpShort(EQPE.n) || 'Nom court'; } });
document.addEventListener('click', e => {
  let b; const at = q => (b = e.target.closest?.(q)), hap = () => { try { oneHap(6); } catch (er) {} };
  if (at('[data-eqpall]')) { hap(); eqpPane(); return; }
  if (at('[data-eqpnew]')) { hap(); eqpForm(''); return; }
  if (at('[data-eqmod]')) { hap(); eqpForm(b.dataset.eqmod); return; }
  // Comment il est dedans : une réponse par jour, un deuxième toucher l'enlève.
  if (at('[data-eqfeel]')) { const [id, v] = b.dataset.eqfeel.split('|'), y = $('#pane-scroll')?.scrollTop; hap(); eqpSave(eqpAll().map(g => { if (g.id !== id) return g; const was = (g.f || []).find(x => x[0] === TODAY), f = (g.f || []).filter(x => x[0] !== TODAY); if (!was || +was[1] !== +v) f.push([TODAY, +v]); return {...g, f: f.slice(-40)}; })); paneRender(); if (y != null && $('#pane-scroll')) $('#pane-scroll').scrollTop = y; return; }
  if (at('[data-ride]')) { hap(); const i = b.dataset.ride.indexOf('|'); ridePane(b.dataset.ride.slice(0, i), b.dataset.ride.slice(i + 1)); return; }
  if (at('[data-rideset]')) { const [k, id, gid] = b.dataset.rideset.split('|'), r = bikeRides(k).find(x => x.id === id), g = eqpAll().find(x => x.id === gid); hap(); bikeSet(id, gid); eqpSave(eqpAll()); closePane(); if (g && r) toast(`${eqpS(g)} : ${fx(r.km, 1)} km comptés`); return; }
  if (at('[data-eqp]')) { hap(); eqpOpen(b.dataset.eqp); return; }
  if (at('[data-eqday]')) { eqpDay(b.dataset.eqday); return; }
  if (at('[data-eqdset]')) { const [k, id] = b.dataset.eqdset.split('|'), D = {...(S.app?.gearday || {})}; if (eqpOf('run', k)?.id === id) delete D[k]; else D[k] = id; eqpSave(eqpAll(), {gearday: D}); closePane(); return; }
  if (!EQPE) return; const v = EQPE;
  if (at('[data-eqt]')) { const was = EQP_MAX[v.t] || ''; v.t = b.dataset.eqt; if (!v.max || +v.max === was) v.max = EQP_MAX[v.t] || ''; hap(); paneRender(); return; }
  if (at('[data-eqc]')) { v.c = v.c === 0 ? 1 : 0; hap(); paneRender(); return; }
  if (at('[data-eqcur]')) { hap(); eqpSave(eqpNow(eqpAll(), v.id)); paneRender(); return; }
  if (at('[data-eqend]')) { const on = eqpOn(eqpAll().find(g => g.id === v.id) || {}), L = eqpAll().map(g => { if (g.id !== v.id) return g; const q = {...g}; if (on) q.end = TODAY; else delete q.end; return q; }); eqpSave(L); closePane(); toast(on ? 'Rangé : son compteur est gardé' : 'Remis en service'); return; }
  if (at('[data-eqsave]')) {
    const n = String(v.n || '').trim(); if (!n) { toast('Écris son nom'); return; }
    const num = x => { const q = parseFloat(String(x ?? '').replace(',', '.')); return q >= 0 ? q : 0; }, old = eqpAll().find(g => g.id === v.id), st = old ? eqpStat(old) : null, km = num(v.kmv), g = {...(old || {}), id: v.id, n, s: String(v.s || '').trim(), t: v.t, max: num(v.max), from: v.from || TODAY};
    if (!g.s) delete g.s; if (v.t === 'race') g.c = v.c === 0 ? 0 : 1; else delete g.c; if (v.t === 'bike') g.lo = num(v.lo); else delete g.lo;
    // Le compteur : s'il le change, on repart de ce chiffre-là, à ce jour-là. Sinon on n'y touche pas.
    if (!old) Object.assign(g, {km, nb: 0, d: addDays(TODAY, -1)}); else if (v.kmv != null && Math.abs(km - Math.round(st.km * 10) / 10) > .05) { Object.assign(g, {km, nb: st.n, d: TODAY}); delete g.gm; }
    // Une nouvelle paire prend la place de l'ancienne du même genre.
    const was = EQP_CODE[g.t] ? eqpOf(EQP_CODE[g.t]) : null; let L = old ? eqpAll().map(q => q.id === g.id ? g : q) : [...eqpAll(), g]; if (!old && was && was.t === g.t) L = eqpNow(L, g.id);
    eqpSave(L); closePane(); toast(old ? 'Enregistré' : was && was.t === g.t ? `${eqpS(g)} : ta paire du moment` : `${eqpS(g)} : ajouté`); return; }
});
// Une sortie à vélo : lequel c'était.
function ridePane(k, id) {
  openPane({title: 'Quel vélo ?', key: 'ride' + id, render: () => { const r = bikeRides(k).find(x => x.id === id), L = bikeAll(k), on = r ? bikeOf(r)?.id : ''; if (!r) return '<div class="empty" style="margin-top:14px">Sortie introuvable.</div>';
    return `<div class="eqp"><p class="crsask">${esc(cap(fmtDay(k)))} · ${esc(r.n)} · <b>${fx(r.km, 1)} km</b></p><div class="eql">${L.map(g => `<button type="button" class="eqr" data-rideset="${k}|${esc(id)}|${esc(g.id)}" aria-pressed="${g.id === on}"><i class="eqi">${eqpIc('bike')}</i><span><b>${esc(g.n)}</b><small>${eqpKm(eqpStat(g).km)} km</small></span>${g.id === on ? `<em>${TICK}</em>` : ''}</button>`).join('')}</div><button type="button" class="btn ghost" data-eqpnew style="width:100%;margin-top:14px">Un autre vélo</button></div>`; }});
}
// Dans la fiche d'une activité de la montre.
function rideLine(r) {
  if (!bikeAll(r.k).length) return ''; const id = r.tot ? r.k + ' +' : String(r.a?.id || r.k + ' ' + (r.a?.start || '')), x = bikeRides(r.k).find(y => y.id === id), g = x && bikeOf(x);
  return g ? `<button type="button" class="shl" data-ride="${r.k}|${esc(id)}"><i class="eqi">${eqpIc('bike', 20)}</i><span><small>Vélo</small><b>${esc(g.n)}</b></span>${ICON.chev}</button>` : '';
}
// Un jour compté avec la mauvaise paire : on dit laquelle c'était.
function eqpDay(k) { const L = eqpSort(eqpAll().filter(g => EQP_CODE[g.t] && eqpOn(g, k))), now = S.app?.gearday?.[k] || eqpOf('run', k)?.id; openPane({title: cap(fmtShort(k)), key: 'eqd' + k, render: () => `<div class="eqp"><p class="crsask">Tes kilomètres de ce jour, sans les courses déjà notées avec tes pointes : avec quelle paire ?</p><div class="eql">${L.map(g => `<button type="button" class="eqr" data-eqdset="${k}|${esc(g.id)}" aria-pressed="${g.id === now}"><i class="eqi">${eqpIc(g.t)}</i><span><b>${esc(g.n)}</b><small>${esc(EQP_T[g.t])}</small></span>${g.id === now ? `<em>${TICK}</em>` : ''}</button>`).join('')}</div></div>`}); }

/* ---------- les chaussures de la séance : un petit menu sur chaque bloc (v244), les paires utilisées en haut ----------
   Dans une séance prévue, son choix est gardé dans SES données (settings/app.shp[jour|séance]), jamais dans la séance du coach. */
// Les choix : ses paires, puis pieds nus (chaussettes : pareil). [code, nom, paire]
function shoeOpts(k = TODAY) {
  const A = eqpSort(eqpAll().filter(g => EQP_CODE[g.t] && eqpOn(g, k))), P = [['bare', EQP_BASE.bare, '']];
  return [...(A.length ? A.map(g => [EQP_CODE[g.t], eqpS(g), g.id]) : ['carbon', 'spikes', 'run'].map(c => [c, EQP_BASE[c], ''])), ...P];
}
function shoeRuns(it) { return !!it && !it.test && it.ex !== 'warmup' && (Array.isArray(it.reps) || (!it.sets && exOf(it.ex).t === 'track')); }
// Chaque bloc a sa paire dès l'ouverture : celle de la séance, sinon la dernière portée, sinon pointes ou running selon la course.
function shoeInit(L) {
  for (const it of L?.items || []) { if (!shoeRuns(it) || !it.reps) continue; const p = it.p || (it.p = runP(it.tg || {ex: it.ex})); if (p.shoe != null) continue;
    p.shoe = shoeDefault(it); const gid = it.tg?.shoe ? it.tg.gid : exHistory(it.ex).find(x => x.it?.shoe === p.shoe)?.it.gid, g = gid && eqpAll().find(q => q.id === gid && eqpOn(q)); if (g && eqpOf(p.shoe)?.id !== gid) p.gid = gid; }
}
function shoeCtx() { return SHX === 'live' ? S.live ? {live: 1, k: S.live.date, I: S.live.items, of: it => it.p || {}} : null : typeof ED !== 'undefined' && ED ? {live: 0, k: ED.date || TODAY, I: ED.items, of: it => it} : null; }
function shoeIs(p, o, k) { return (p.shoe === 'socks' ? 'bare' : p.shoe) === o[0] && (!o[2] || eqpOf(p.shoe, k, p.gid)?.id === o[2]); }
function shoeN(it) { return Array.isArray(it.reps) ? it.reps.length : sp4N(it); }
// « Rival · SP4 sur 2 courses » : la paire principale, puis les autres.
function shoeSum(C) {
  const N = new Map(), add = (n, c) => { if (n && c > 0) N.set(n, (N.get(n) || 0) + c); }; let auto = 0;
  for (const it of C.I) { if (!shoeRuns(it)) continue; const p = C.of(it), n = shoeN(it), cb = p.shoe === 'carbon' ? 0 : Math.min(n, +p.cb || 0); if (!p.shoe) { auto++; continue; } add(raceShoe(C.k), cb); add(shoeNm(p.shoe, C.k, p.gid), n - cb); }
  const L = [...N].sort((a, b) => b[1] - a[1]), w = C.live && S.live.sp4?.w && !N.has(raceShoe(C.k)); if (!L.length) return 'Choisies toutes seules';
  return [L[0][0], ...L.slice(1).map(([n, c]) => `${n} sur ${c} course${c > 1 ? 's' : ''}`), ...(w ? [`${raceShoe(C.k)} à l'échauffement`] : []), ...(auto ? ['le reste tout seul'] : [])].join(' · ');
}
function shoeLine(x) { const was = SHX; SHX = x; const C = shoeCtx(); if (C?.live) shoeInit(S.live); const t = C && C.I.some(shoeRuns) ? shoeSum(C) : ''; SHX = was; return t ? `<button type="button" class="shl" data-shoes="${x}"><i class="eqi">${eqpIc('spikes', 20)}</i><span><small>Chaussures</small><b>${esc(t)}</b></span>${ICON.chev}</button>` : ''; }
function shoeBlk(it) { const s = it.seq?.length ? it.seq : null, n = Array.isArray(it.reps) ? it.reps.length : s ? Math.max(1, +it.blocks || 1) : +it.reps || 1, d = s ? s.join(', ') : Array.isArray(it.reps) ? it.reps[0]?.dist : it.dist; return `${exOf(it.ex).n.replace(/\s*\([^)]*\)/, '')}${d ? ` · ${n} × ${d} m` : ''}`; }
// Ce que la séance ajoute à chaque paire, en mètres (les courses cochées, sinon celles qui sont prévues).
function shoeAdd(C) {
  const M = new Map(), any = C.I.some(it => shoeRuns(it) && Array.isArray(it.reps) && it.reps.some(r => r.done));
  for (const it of C.I) { if (!shoeRuns(it) || !Array.isArray(it.reps)) continue; const p = C.of(it); if (!p.shoe || p.shoe === 'socks' || p.shoe === 'bare') continue; const cb = p.shoe === 'carbon' ? 0 : Math.min(it.reps.length, +p.cb || 0);
    it.reps.forEach((r, j) => { const m = +r.dist || 0, n = j < cb ? raceShoe(C.k) : shoeNm(p.shoe, C.k, p.gid); if (m > 0 && (!any || r.done)) M.set(n, (M.get(n) || 0) + m); }); }
  return {L: [...M].sort((a, b) => b[1] - a[1]), any};
}
function shoeAddH(C) { const A = C.live ? shoeAdd(C) : {L: []}; return A.L.length && eqpAll().length ? `<div class="sec-label">${A.any ? 'Compté aujourd\'hui' : 'Ce que la séance va compter'}</div><div class="eqd shad">${A.L.map(([n, m]) => `<div><span>${esc(n)}</span><b class="num">+ ${m >= 1000 ? fx(m / 1000, 1) + ' km' : fx(m) + ' m'}</b></div>`).join('')}</div>` : ''; }
function shoeHtml() {
  const C = shoeCtx(); if (!C) return ''; const O = shoeOpts(C.k), R = C.I.map((it, i) => ({it, i})).filter(x => shoeRuns(x.it)), rc = raceShoe(C.k), all = O.find(o => R.length && R.every(x => { const p = C.of(x.it); return shoeIs(p, o, C.k) && !(p.shoe !== 'carbon' && +p.cb > 0); }));
  const chips = (i, on) => `<div class="chips2b">${C.live ? '' : `<button type="button" class="chip" data-shset="${i}||" aria-pressed="${on === null}">L'appli choisit</button>`}${O.map(o => `<button type="button" class="chip" data-shset="${i}|${o[0]}|${esc(o[2])}" aria-pressed="${on === o}">${esc(o[1])}</button>`).join('')}</div>`;
  return `<div class="shp"><div class="card"><span class="eyebrow">Toute la séance</span>${chips('all', all || (!C.live && R.every(x => !C.of(x.it).shoe) ? null : 0))}</div>
    ${R.length > 1 || R.some(x => +C.of(x.it).cb > 0) ? `<div class="sec-label">Bloc par bloc</div>${R.map(({it, i}) => { const p = C.of(it), n = shoeN(it), cb = p.shoe === 'carbon' ? 0 : Math.min(n, +p.cb || 0), on = p.shoe ? O.find(o => shoeIs(p, o, C.k)) || 0 : null;
      return `<div class="card shb"><b>${esc(shoeBlk(it))}</b>${chips(i, on)}${C.live && raceOn(C.k) && n > 1 && p.shoe === 'spikes' && !p.res ? `<div class="shcb"><span>Les premières en ${esc(rc)}</span><span class="crsn"><button type="button" data-shcb="${i}.-1" aria-label="Une course de moins">−</button><b class="num">${cb}</b><button type="button" data-shcb="${i}.1" aria-label="Une course de plus">+</button></span></div>` : ''}</div>`; }).join('')}` : ''}
    ${C.live && raceOn(C.k) ? `<button type="button" class="eqs" data-shwarm aria-pressed="${!!S.live.sp4?.w}"><span><b>${esc(rc)} à l'échauffement</b><small>Pour les accélérations</small></span><i class="eqsw"></i></button>` : ''}
    ${shoeAddH(C)}
    <button type="button" class="btn ghost" data-eqpall style="width:100%;margin-top:14px">Mon équipement</button></div>`;
}
document.addEventListener('click', e => {
  let b; const at = q => (b = e.target.closest?.(q)), done = () => { if (SHX === 'live') saveLive(); try { oneHap(6); } catch (er) {} const y = $('#pane-scroll')?.scrollTop; paneRender(); if (y != null && $('#pane-scroll')) $('#pane-scroll').scrollTop = y; };
  if (at('[data-shoes]')) { e.preventDefault(); e.stopPropagation(); SHX = b.dataset.shoes; openPane({title: 'Chaussures', key: 'shoes' + SHX, render: shoeHtml}); return; }
  if (at('[data-shset]')) { const C = shoeCtx(); if (!C) return; const [i, c, g] = b.dataset.shset.split('|');
    C.I.forEach((it, j) => { if (!shoeRuns(it) || (i !== 'all' && +i !== j)) return; const p = C.live ? (it.p ||= runP(it.tg || {ex: it.ex})) : it; delete p.cb; delete p.gid; if (!c) { delete p.shoe; return; } p.shoe = c; if (g && eqpOf(c, C.k)?.id !== g) p.gid = g; });
    if (C.live && i === 'all' && c !== 'carbon' && S.live.sp4) S.live.sp4.w = 0; done(); return; }
  if (at('[data-shcb]')) { const [i, d] = b.dataset.shcb.split('.').map(Number), it = S.live?.items[i]; if (!it?.p) return; const v = clamp((+it.p.cb || 0) + d, 0, it.reps.length); delete it.p.cb; if (v >= it.reps.length) { it.p.shoe = 'carbon'; delete it.p.gid; } else if (v) it.p.cb = v; done(); return; }
  if (at('[data-shwarm]') && S.live) { const x = S.live.sp4 ||= {w: 0}; x.w = x.w ? 0 : 1; done(); }
});
// Gardé avec la séance : le genre de la paire qui a le plus couru.
function shoeSes(items) { const N = {}; for (const it of items || []) (it.reps || []).forEach((r, j) => { const c = eqpCode({}, it, j); if (c) N[c] = (N[c] || 0) + (+r.dist || 0); }); return {carbon: 'Pointes carbone', spikes: 'Pointes', run: 'Running fractionné'}[Object.entries(N).sort((a, b) => b[1] - a[1])[0]?.[0]] || null; }
/* ---------- le menu d'un bloc ---------- */
// Un bloc se reconnaît à sa course, pas à sa place : une version allégée garde le choix.
function shpSig(I, i) { const f = it => `${it.ex}|${(it.seq || [+it.dist || 0]).join('+')}|${it.start || ''}`, s = f(I[i]); return s + '|' + I.slice(0, i).filter(x => f(x) === s).length; }
// Ses choix pour cette séance, ce jour-là : [genre, paire] ou null, bloc par bloc.
function shpGet(p, k) { const I = p?.items || [], M = S.app?.shp?.[k + '|' + (p?.src?.id || p?.id)]; return I.map((it, i) => M && shoeRuns(it) && M[shpSig(I, i)] || null); }
// La paire de chaque bloc d'une séance prévue : son choix, sinon la règle des pointes de course, sinon la séance, sinon la dernière portée.
function shoePlan(p, k, o) {
  const I = p?.items || [], C = shpGet(p, k); o = o || sp4Of(p, k);
  return I.map((it, i) => { if (!shoeRuns(it)) return null; if (C[i]) return {c: C[i][0], g: C[i][1] || ''}; if (o.by[i]) return {c: 'carbon', g: ''}; const x = {ex: it.ex, tg: it.shoe === 'carbon' ? {...it, shoe: ''} : it, reps: (it.seq || [it.dist]).map(d => ({dist: d}))}, c = shoeDefault(x), h = it.shoe ? it.gid : exHistory(it.ex).find(y => y.it?.shoe === c)?.it.gid, g = h && eqpAll().find(q => q.id === h && eqpOn(q, k)); return {c: c === 'socks' ? 'bare' : c, g: g ? h : ''}; });
}
function shpStart(p, L) { shpGet(p, L.date).forEach((c, i) => { const it = L.items[i]; if (!c || !it?.reps || !it.p) return; it.p.shoe = c[0]; if (c[1]) it.p.gid = c[1]; }); }
var SHP_FOOT = '<path d="M9 4.500c3.500-1.500 7 .500 7 4.500 0 3-1.500 4-1.500 6.500 0 2.800-1.500 5-4 5S7 18.500 7.500 15.500c.300-2-1-3.500-1-6 0-2 .800-4.200 2.500-5z"/>';
function shoeSel(c, gid, k, a) {
  const O = shoeOpts(k), g = eqpOf(c, k, gid)?.id || '', on = O.findIndex(o => o[0] === c && (!o[2] || o[2] === g)), ic = c === 'bare' || c === 'socks' ? `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.600" stroke-linejoin="round" aria-hidden="true">${SHP_FOOT}</svg>` : eqpIc({carbon: 'race', spikes: 'spikes'}[c] || 'run', 18);
  return `<label class="shsel${c === 'carbon' ? ' car' : ''}">${ic}<select data-shb="${esc(a)}" aria-label="Chaussures de ce bloc">${on < 0 ? `<option selected disabled>${esc(shoeNm(c, k, gid) || 'Chaussures')}</option>` : ''}${O.map((o, i) => `<option value="${o[0]}|${esc(o[2])}"${i === on ? ' selected' : ''}>${esc(o[1])}</option>`).join('')}</select><svg class="shc" viewBox="0 0 12 12" width="11" height="11" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2.500 4.500 3.500 3.500 3.500-3.500"/></svg></label>`;
}
// Sur un bloc : dans une séance prévue, puis pendant la séance.
function shoeBlkP(p, i, x, k) { return x ? shoeSel(x.c, x.g, k, `v~${k}~${p.src?.id || p.id}~${shpSig(p.items, i)}`) : ''; }
function shoeTag(it) { const L = S.live; if (!L || !shoeRuns(it)) return ''; shoeInit(L); const p = it.p || {}, cb = +p.cb || 0; return shoeSel(cb && cb >= (it.reps || []).length ? 'carbon' : p.shoe, p.gid, L.date, 'l~' + L.items.indexOf(it)); }
// En haut : les paires de la séance, la paire de course d'abord. Où et quand : c'est écrit sur les blocs.
function shoeTopH(N) { const r = raceShoe(), A = [...new Set(N.filter(Boolean))].sort((a, b) => (b === r) - (a === r)); return A.length ? `<button type="button" class="chiptag sp4c" ${A[0] === r ? 'data-sp4' : 'data-eqpall'}>${esc(A.join(' · '))}</button>` : ''; }
function shoeTop(p, k, o) { return shoeTopH([o.on ? raceShoe(k) : '', ...shoePlan(p, k, o).map(x => x && shoeNm(x.c, k, x.g))]) + sp4Chip(o); }
function shoeTopL() { const L = S.live; if (!L) return ''; shoeInit(L); return shoeTopH([L.sp4?.w ? raceShoe(L.date) : '', ...L.items.filter(shoeRuns).flatMap(it => [+it.p?.cb ? raceShoe(L.date) : '', shoeNm(it.p?.shoe, L.date, it.p?.gid)])]); }
document.addEventListener('change', e => {
  const b = e.target.closest?.('[data-shb]'); if (!b) return; const [w, k, id, sig] = b.dataset.shb.split('~'), [c, g0] = b.value.split('|'), g = g0 && eqpOf(c, w === 'l' ? S.live?.date : k)?.id !== g0 ? g0 : '', put = it => { const p = it.p ||= runP(it.tg || {ex: it.ex}); delete p.cb; delete p.gid; p.shoe = c; if (g) p.gid = g; };
  if (w === 'l') { const it = S.live?.items[+k]; if (!it) return; put(it); saveLive(); }
  else {
    const old = addDays(TODAY, -7), M = Object.fromEntries(Object.entries(S.app?.shp || {}).filter(([x]) => x.slice(0, 10) >= old)), key = k + '|' + id; M[key] = {...(M[key] || {}), [sig]: g ? [c, g] : [c]};
    S.app = {...(S.app || {}), shp: M}; dbSet('settings/app', {...S.app, updatedAt: new Date().toISOString()}).catch(() => {});
    const L = S.live; if (L?.plan === id && L.date === k) { const I = L.items.map(it => ({...(it.tg || {}), ex: it.ex})), i = I.findIndex((_, j) => shpSig(I, j) === sig); if (i > -1 && L.items[i].reps) { put(L.items[i]); saveLive(); } }
  }
  SP4C = null; EQPC = null; try { oneHap(6); } catch (er) {} const s = $('#pane-scroll'), y = s?.scrollTop; paneRender(); if (y != null && s) s.scrollTop = y; renderMod(true);
});
