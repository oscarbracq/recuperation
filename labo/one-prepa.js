/* ================= Préparer une course (v241, refaite en v250) =================
   Oscar, le 29 décembre : « 3 sur 13, c'est quoi 13 ? », « il faut que je m'y habitue pendant 5 séances, bah là il va y avoir 5 traits »,
   « quand je clique sur quelque chose, j'aimerais que ça soit intuitif, que ça m'explique un peu plus », « je veux pas faire plus de
   séances que ce qui est écrit déjà ».
   · Cette semaine, la semaine prochaine… : jamais de code (S-2). Une ligne = une chose. La toucher la déplie : pourquoi, comment, un bouton.
   · Ce qui se répète a une barre : un trait par séance, plein quand c'est fait. Ce que l'appli ne voit pas a un rond à cocher.
   · Aucune séance en plus : tout se glisse dans celles de son coach.
   · Affûtage : Bosquet 2007 (moins de volume, même intensité). Rituel : Rupprecht 2021 (méta-analyse), Brooks 2016, Fincham 2023 (souffle).
   Rangé dans settings/app.course[date] : pr = {id: jour coché}, buy = {aliment: 1}. Le rituel : settings/app.mprep.rit = {g, mot, days}.
   Tout est en « function » et en « var ». */
function prpS(j) { return Math.min(6, Math.ceil(j / 7)); }
// La course à préparer : la plus proche, de 2 à 42 jours.
function prpRace() { const r = crsNext(); if (!r) return null; const j = daysBetween(TODAY, r.d); return j >= 2 && j <= 42 ? {...r, j, s: prpS(j)} : null; }
function prpDay(k, at) { const j = daysBetween(TODAY, k), part = at == null ? '' : at < 720 ? ' matin' : at >= 1020 ? ' soir' : ''; if (j <= 0) return part === ' soir' ? 'ce soir' : part ? 'ce matin' : 'aujourd\'hui'; if (j === 1) return 'demain' + part;
  const D = new Date(k + 'T12:00'); return j < 7 ? D.toLocaleDateString('fr-FR', {weekday: 'long'}) + part : 'le ' + D.toLocaleDateString('fr-FR', {day: 'numeric', month: 'long'}); }
// Les séances qui conviennent, entre deux jours : [{k, p, w : « lundi soir »}].
function prpAll(kd, a, b, ok) {
  const L = []; for (let k = a < TODAY ? TODAY : a; k <= b; k = addDays(k, 1)) { const p = planForK(k, kd); if (!p || kindDone(k, kd) || kindSkip(k, kd) || k === TODAY && sessWhen(k, kd).st !== 'before' || !ok(p)) continue; const x = bsTry(() => dayPlan(k).find(y => y.c === (kd === 'gym' ? 'muscu' : 'athle')), null), at = x ? tmin(x.a) : kd === 'gym' ? 600 : 1095; L.push({k, p, at, w: prpDay(k, at)}); }
  return L;
}
function prpBlk(p) { return (p.items || []).some(it => it.ex === 'blocks' || it.start === 'blocks' || /d[ée]part/i.test(p.name)) && (p.items || []).some(motMain); }
// Son programme, semaine par semaine : mètres de sprint et séries lourdes (85 % ou plus), faits ou prévus.
function prpVol(a, b) {
  const o = {m: 0, h: 0, n: 0}; for (let k = a; k <= b; k = addDays(k, 1)) {
    const L = logsOn(k), t = L.filter(l => l.kind === 'track'), g = L.filter(l => l.kind === 'gym'), pt = !t.length && k >= TODAY ? planForK(k, 'track') : null, pg = !g.length && k >= TODAY ? planForK(k, 'gym') : null;
    o.m += t.reduce((x, l) => x + (+l.sprintM || 0), 0) + (pt?.items || []).reduce((x, it) => { if (!motMain(it) || motType(it) === 'tech') return x; const n = it.seq ? Math.max(1, +it.blocks || 1) * it.seq.length : +it.reps || 1, d = it.seq ? bsMean(it.seq) : +it.dist || 0; return x + n * d; }, 0);
    for (const l of g) for (const it of l.items || []) { const M = bsTry(() => rmOf(it.ex, '', l.gym)?.kg, 0); if (M && exOf(it.ex).u === 'kg') o.h += (it.sets || []).filter(s => +s.reps <= 5 && +s.kg >= M * .845).length; }
    for (const it of pg?.items || []) if (+it.pct >= 85) o.h += +it.sets || 0;
    o.n += t.length + g.length + (pt ? 1 : 0) + (pg ? 1 : 0); }
  return o;
}

/* ---------- le rituel : 1 min 30, toujours pareil ----------
   Oscar : « je suis très stressé […] mon petit rituel de compète […] pour être un peu plus dans leur zone, serein ».
   Souffle, relâche avec son geste, voit son départ, dit son mot. Sans voix : le cercle, le texte et une vibration à chaque étape. */
var RIT = null;
var RIT_MOTS = ['Je suis prêt', 'C\'est mon moment', 'Je sais le faire', 'J\'ai fait le travail'];
var RIT_G = ['Je frappe mes cuisses 2 fois', 'Je serre les poings, je relâche', 'Je souffle dans mes mains'];
function ritGet() { return {g: RIT_G[0], days: {}, ...(S.app?.mprep?.rit || {})}; }
function ritSet(o, keep) { S.app = {...(S.app || {}), mprep: {...(S.app?.mprep || {}), rit: {...(S.app?.mprep?.rit || {}), ...o}}}; clearTimeout(RIT_T); const go = () => dbSet('settings/app', {...S.app, updatedAt: new Date().toISOString()}).catch(() => {}); if (keep) RIT_T = setTimeout(go, 700); else go(); }
var RIT_T;
function ritMot() { const r = crsNext(); return (r ? crsWord(r.d) : S.app?.mprep?.rit?.mot) || RIT_MOTS[0]; }
function ritMotSet(v, keep) { ritSet({mot: v}, keep); const r = crsNext(); if (r && crsGet(r.d).w != null) crsPut(a => { a.course = {...a.course, [r.d]: {...a.course[r.d], w: v}}; }, keep); }
function ritTrk(k) { return !!planForK(k, 'track') && !kindSkip(k, 'track') || logsOn(k).some(l => l.kind === 'track') || !!crsOn(k); }
function ritDays() { return Object.keys(ritGet().days || {}).filter(k => k >= addDays(TODAY, -21) && ritTrk(k)).sort(); }
function ritSteps() { const w = ritMot(), g = ritGet().g; return [['Souffle', '', 45], ['Relâche', `Secoue tes bras et tes jambes.${g ? ' Puis ton geste : ' + g.replace(/^Je /, 'je ') + '.' : ''}`, 15], ['Vois ton départ', 'Ferme les yeux. Le signal, et tu pars : bas, fort, facile.', 20], [w ? `« ${w} »` : 'Ton mot', 'Dis-le dans ta tête, une fois. Puis vas-y.', 10]]; }
function ritHtml() {
  const R = RIT || {}, G = ritGet(), L = ritSteps(), w = ritMot();
  if (R.on || R.end) { const i = R.end ? 4 : R.i; return `<div class="mp-run rit"><div class="mn-prog" aria-hidden="true">${L.map((_, j) => `<i class="${j < i ? 'ok' : j === i ? 'on' : ''}"></i>`).join('')}</div>
    ${R.end ? `<h2 class="rit-w">« ${esc(w)} »</h2><button type="button" class="btn" data-ritend>C'est fait</button>` : `<h2${i === 3 ? ' class="rit-w"' : ''}>${esc(L[i][0])}</h2>${i === 0 ? '<div class="mp-circle" data-own><i></i><b data-ritph>Inspire</b></div>' : `<p class="mp-step">${esc(L[i][1])}</p>`}<p class="mp-left num" data-ritleft data-own></p><button type="button" class="btn ghost" data-ritstop>Arrêter</button>`}</div>`; }
  const S1 = [['Souffle', '5 fois : inspire, encore un peu, puis expire longtemps'], ['Relâche', 'Secoue tout, puis fais ton geste'], ['Vois ton départ', 'Une fois, réussi'], ['Dis ton mot', '« ' + w + ' »']];
  return `<div class="rit"><button type="button" class="btn" data-ritgo style="width:100%;margin-top:16px">Commencer, 1 min 30</button>
    <ol class="crsl rit-l">${S1.map(([a, b], i) => `<li><time class="num">${i + 1}</time><div><b>${a}</b><p>${esc(b)}</p></div></li>`).join('')}</ol>
    <div class="sec-label">Ton mot</div><div class="chips2b">${RIT_MOTS.map(x => `<button type="button" class="chip" data-ritmot="${esc(x)}" aria-pressed="${x === w}">${esc(x)}</button>`).join('')}</div><input class="mini-in rit-i" data-ritin="mot" value="${esc(RIT_MOTS.includes(w) ? '' : w)}" placeholder="Ou le tien" aria-label="Ton mot">
    <div class="sec-label">Ton geste</div><div class="chips2b">${RIT_G.map(x => `<button type="button" class="chip" data-ritg="${esc(x)}" aria-pressed="${x === G.g}">${esc(x)}</button>`).join('')}</div><input class="mini-in rit-i" data-ritin="g" value="${esc(RIT_G.includes(G.g) ? '' : G.g)}" placeholder="Ou le tien" aria-label="Ton geste">
    <div class="card rit-c"><b>Derrière tes blocs, 10 secondes</b><p>Un long souffle, ton geste, ton mot.</p></div>
    <details class="reu-d"><summary>Pourquoi ça marche</summary><ul class="cmw"><li><b>Toujours pareil</b>Les athlètes qui ont une routine font mieux, surtout sous pression (<a href="https://www.eurekalert.org/news-releases/934597" target="_blank" rel="noopener">112 résultats, 15 sports</a>).</li><li><b>Le souffle</b>Respirer lentement fait baisser le stress, un peu mais vraiment (<a href="https://pubmed.ncbi.nlm.nih.gov/36624160/" target="_blank" rel="noopener">12 études</a>).</li><li><b>Avant chaque piste</b>Le jour J, ton corps le connaît déjà.</li></ul></details></div>`;
}
function ritPane() { RIT = {}; openPane({title: 'Mon rituel', full: true, key: 'rit', render: ritHtml, onClose: () => { ritStop(); RIT = null; }}); }
function ritStop() { cancelAnimationFrame(RIT?.raf); if (RIT) { RIT.on = false; RIT.end = false; if (typeof oWake === 'function') oWake(false); } }
function ritRun() {
  RIT = {on: true, i: 0, t0: performance.now()}; if (typeof oWake === 'function') oWake(true); paneRender(); $('#pane-scroll')?.scrollTo(0, 0);
  const D = ritSteps().map(x => x[2]), B = MP_BR.sigh[1], vib = n => { try { navigator.vibrate?.(n); } catch (e) {} };
  const loop = now => { if (!RIT?.on) return; let t = (now - RIT.t0) / 1000, i = 0; while (i < D.length && t >= D[i]) { t -= D[i]; i++; }
    if (i >= D.length) { ritStop(); RIT.end = true; vib([30, 60, 30]); ritSet({days: {...Object.fromEntries(Object.entries(ritGet().days).filter(([k]) => k >= addDays(TODAY, -60))), [TODAY]: 1}}); paneRender(); return; }
    if (i !== RIT.i) { RIT.i = i; vib(40); paneRender(); }
    const lf = $('[data-ritleft]'), s = Math.ceil(D[i] - t) + ' s'; if (lf && lf.textContent !== s) lf.textContent = s;
    if (!i) { let x = t % 9, j = 0; while (x >= B[j][1]) { x -= B[j][1]; j++; } const k = x / B[j][1], c = $('.rit .mp-circle i'), ph = $('[data-ritph]'), z = j === 0 ? .55 + .35 * k : j === 1 ? .9 + .1 * k : 1 - .45 * k; if (c) c.style.transform = `scale(${z.toFixed(3)})`; if (ph && ph.textContent !== B[j][0]) { ph.textContent = B[j][0]; vib(15); } }
    RIT.raf = requestAnimationFrame(loop); };
  RIT.raf = requestAnimationFrame(loop);
}

/* ---------- la liste de courses : ses menus de la veille et du jour J, et ce qui va dans le sac ----------
   [{id, n, q, ok, eve : à acheter la veille}]. Quantités à acheter : riz et viande crus, compotes en pots. */
function crsShop(d) {
  const by = {}, ok = crsGet(d).buy || {}, out = [], q = g => g >= 1000 ? fx(Math.ceil(g / 100) / 10, 1) + ' kg' : fx(Math.ceil(g / 50) * 50) + ' g';
  for (const x of [...menuFor(addDays(d, -1)), ...menuFor(d)]) { const id = Object.keys(CM_F).find(k => CM_F[k][0].test(x.n)) || x.n, fd = foodById(x.food), r = fd?.raw ? (fd.cuit && +fd.yf ? 1 / fd.yf : 1) : id === 'riz' ? .37 : id === 'pou' ? 1.28 : 1; (by[id] ||= {id, n: x.n, g: 0}).g += x.g * r; }
  const S2 = ['hui', 'soj', 'mie', 'noi', 'cho'];
  for (const x of Object.values(by)) { const c = CM_F[x.id], n = {hui: 'Huile d\'olive', soj: 'Sauce soja', pou: 'Poulet', pai: 'Pain blanc', gal: 'Galettes de riz', riz: 'Riz blanc', pom: 'Compotes'}[x.id] || (c ? cap(c[2]) : x.n.replace(/ cuit(e|s|es)?$/i, ''));
    out.push({id: x.id, n, q: x.id === 'pom' ? Math.ceil(x.g / cmPot()) + 2 + ' pots' : x.id === 'gal' ? '1 paquet' : x.id === 'pai' ? Math.max(1, Math.ceil(x.g / 250)) + ' baguette' + (x.g > 250 ? 's' : '') : S2.includes(x.id) ? 's\'il n\'en reste plus' : q(x.g) + (x.id === 'riz' || x.id === 'pou' ? ' cru' : ''), eve: x.id === 'pai', w: S2.includes(x.id) ? 1 : 0}); }
  if (!by.gal) out.push({id: 'gal', n: 'Galettes de riz', q: '1 paquet', w: 0}); if (!by.pom) out.push({id: 'pom', n: 'Compotes', q: '2 pots', w: 0});
  out.push({id: 'eau', n: 'Eau', q: '1 bouteille d\'1 L', w: 0});
  return out.map(x => ({...x, ok: !!ok[x.id]})).sort((a, b) => a.w - b.w || (a.eve || 0) - (b.eve || 0));
}

/* ---------- ce qui dépend de lui ----------
   a, b : de quelle semaine à quelle semaine avant la course. bar : [faits, total]. man : à cocher à la main. x : ce qui se déplie.
   k : le jour où ça se passe. rap : 0 = jamais dans « À ne pas oublier » (elle a sa propre ligne, ou il n'y a rien à faire). */
function prpTasks(r) {
  const d = r.d, g = crsGet(d), pr = g.pr || {}, out = [], P1 = t => `<p>${t}</p>`, go = (to, t) => `<button type="button" class="btn ghost" data-bsgo="${esc(to)}">${t}</button>`, add = (id, a, b, o) => out.push({id, a, b, ...o, done: o.man ? !!pr[id] : !!o.done});
  const tr = prpAll('track', TODAY, addDays(d, -1), () => true);
  add('insc', 6, 1, {t: 'Vérifie ton inscription', s: 'Avec ton club', man: 1, x: P1('Demande à ton coach si tu es bien inscrit, et sur quelle épreuve.')});
  // Ses pointes de course : un trait par séance avec elles, faite ou prévue.
  if (raceOn(d)) { const nr = shoeNm('spikes', d), nc = raceShoe(d), Q = sp4Plan(), D = Q.done.filter(x => x.k >= addDays(d, -42) && x.k < d), N = Object.keys(Q.days).filter(k => k < d && (Q.days[k].n > 0 || Q.days[k].last)).sort(), F = D.filter(x => x.f >= 1 && x.f <= 3), hard = F.slice(-2).length === 2 && F.slice(-2).every(x => x.f === 1), K = sp4Cmp(), slow = K.length && K.filter(q => mean(q.c) > mean(q.s)).length > K.length / 2, sp = g.sh === 'spikes', L = ['', 'aux accélérations de l\'échauffement', 'sur le premier bloc', 'sur 4 courses au moins', 'toute la séance'];
    const adv = sp ? `Tu cours avec tes ${nr}.` : hard ? `Dures à tenir deux fois de suite : garde tes ${nr} pour cette course.` : slow ? `Tu vas plus vite avec tes ${nr} : garde-les pour cette course.` : F.at(-1)?.f === 3 ? `À l'aise avec : cours avec tes ${nc}.` : `Si elles restent dures à tenir, garde tes ${nr}.`;
    if (sp || D.length || N.length) add('sp4', 6, 1, {t: sp ? `Tu cours en ${nr}` : `Habitue-toi à tes ${nc}`, s: sp ? 'Les pointes que tu connais' : N.length ? `${D.length} séance${D.length > 1 ? 's' : ''} sur ${D.length + N.length} · prochaine ${prpDay(N[0])}` : 'Tu es prêt à courir avec', h: N.length ? `${cap(prpDay(N[0]))}, ${L[Q.days[N[0]].n] || L[4]}` : '', bar: sp ? null : [D.length, D.length + N.length], k: N[0], done: sp || !N.length, rap: sp ? 0 : 1,
      x: `${sp ? '' : `<ul class="prl-u">${D.map(x => `<li class="ok"><b>${esc(cap(fmtShort(x.k)))}</b><span>${esc(SP4_FEEL.find(f => f[0] === x.f)?.[1] || 'Faite')}</span></li>`).join('')}${N.map(k => `<li><b>${esc(cap(fmtShort(k)))}</b><span>${esc(cap(L[Q.days[k].n] || L[4]))}</span></li>`).join('')}</ul>${P1('Dans les séances de ton coach, rien en plus. À la fin de la séance, dis comment tu les as senties : le trait se remplit.')}`}${g.sh === 'spikes' || !eqpOf('spikes', d) ? '' : sp4CmpH()}<b class="prl-q">${esc(adv)}</b>${eqpOf('spikes', d) ? `<div class="chips2b">${[['', nc], ['spikes', nr]].map(([v, n]) => `<button type="button" class="chip" data-crssh="${d}|${v}" aria-pressed="${(g.sh || '') === v}">${esc(n)}</button>`).join('')}</div>` : ''}`}); }
  { const D = ritDays().filter(k => k < d), N = tr.filter(x => !D.includes(x.k) && !crsOn(x.k)), T = D.length + N.length; if (T) add('rit', 6, 1, {t: 'Apprends ton rituel', s: `1 min 30 avant ta séance de piste · ${D.length} sur ${T}`, bar: [D.length, T], k: N[0]?.k, done: !N.length, rap: 0, x: P1('Quatre gestes, toujours les mêmes, pour faire redescendre le stress : tu souffles, tu te relâches, tu vois ton départ, tu dis ton mot.') + P1('Tu le fais juste avant l\'échauffement. Le jour de ta course, tu le refais en chambre d\'appel : ton corps le connaît déjà.') + go('rit', 'Ouvrir mon rituel')}); }
  const v = bsTry(() => TV.list().find(v => vKind(v) === 'run' && ['depart', 'acc'].includes(v.an?.ph || v.phase) && v.d >= addDays(d, -35)), null), B = tr.filter(x => prpBlk(x.p) && daysBetween(x.k, d) >= 2)[0];
  if (v || B) add('film', 5, 2, {t: 'Filme un de tes départs', s: v ? `Fait ${bsDay(v.d)}` : `${cap(B.w)}, dans ta séance`, h: B ? `${cap(B.w)}, dans ta séance` : '', k: v ? null : B.k, done: !!v, x: P1('Un départ de ta séance, rien de plus. Tu verras ce qui est déjà bon, et tu le compareras avec ta course.') + (v ? go('vid:' + v.id, 'Voir la vidéo') : go('film:depart', 'Où poser le téléphone'))});
  { const x = prpAll('gym', TODAY, addDays(d, -4), p => p.items.some(it => +it.pct >= 85)).at(-1), p = x ? null : logs().filter(l => l.kind === 'gym' && l.date >= addDays(d, -21) && l.date < d).at(-1); if (r.s <= 2 && (x || p)) add('lourd', 2, 1, {t: 'Ta dernière muscu lourde', s: x ? `${cap(prpDay(x.k))}, à ${daysBetween(x.k, d)} jours de ta course` : 'Faite', k: x?.k, done: !x, rap: 0, x: P1('Après elle, tes séances restent légères et rapides. Tes jambes ont le temps de récupérer, et ta force ne se perd pas en quelques jours.') + (x ? go('plan:' + x.p.id, 'Voir la séance') : '')}); }
  if (r.but) add('aff', 2, 1, {t: 'Moitié moins de séries, même vitesse', s: 'Les deux dernières semaines', rap: 0, inf: 1, x: P1('On coupe la quantité, jamais la vitesse : c\'est ce qui fait arriver frais. Vois-le avec ton coach.') + '<p class="small muted"><a href="https://pubmed.ncbi.nlm.nih.gov/17762369/" target="_blank" rel="noopener">Bosquet 2007, 27 études</a></p>'});
  { const L = bsTry(() => crsShop(d), []), n = L.filter(x => x.ok).length; if (L.length && r.j <= 14) add('buy', 1, 1, {t: 'Fais tes courses', s: n ? `${n} sur ${L.length} dans le panier` : 'Pour la veille et le jour J', done: n === L.length, rap: 0, x: `<ul class="prl-c">${L.map(x => `<li><button type="button" data-prpbuy="${esc(x.id)}" data-prpd="${d}" aria-pressed="${x.ok}"><i class="rap-o${x.ok ? ' ok' : ''}">${TICK}</i><b>${esc(x.n)}</b><span>${esc(x.q)}${x.eve ? ' · la veille' : ''}</span></button></li>`).join('')}</ul>${go('cmenu:' + d, 'Voir mes repas de course')}`}); }
  add('heure', 2, 1, {t: 'Écris l\'heure de ta série', s: g.h ? `${tfr(g.h)}, elle peut bouger d'une heure` : 'Quand tu la connais', h: 'Quand tu la connais', done: !!g.h, rap: r.j <= 5 ? 1 : 0, x: `<label class="crs1"><span>Heure de ta série</span><input type="time" class="mini-in" data-crsh="h" data-crsd="${d}" value="${esc(g.h || '')}"></label>` + P1('Réveil, repas, trajet, échauffement : tout se cale dessus.') + '<ul class="prl-u"><li><b>Elle bouge ?</b><span>Change-la ici, ta journée suit</span></li><li><b>+ 30 min</b><span>Habille-toi chaud, marche, une compote</span></li><li><b>+ 1 h</b><span>Refais 10 min : mobilité, 2 accélérations</span></li></ul>' + go('crs:' + d, 'Ma journée de course')});
  { const L = crsBag(d), n = L.filter(y => g.ok?.[y]).length; add('sac', 1, 1, {t: 'Prépare ton sac', s: 'La veille', bar: [n, L.length], done: n === L.length, rap: 0, x: `<ul class="prl-u">${L.map(y => `<li class="${g.ok?.[y] ? 'ok' : ''}"><b>${esc(y)}</b></li>`).join('')}</ul>${go('crs:' + d, 'Cocher ma liste')}`}); }
  add('cam', 1, 1, {t: 'Trouve quelqu\'un pour filmer ta course', s: 'Un proche ou quelqu\'un du club', man: 1, x: P1('Sur le côté, à hauteur des 10 m, téléphone à l\'horizontale. Il filme du signal jusqu\'à ce que tu sortes de l\'image.')});
  return out;
}
// Chaque chose dans une seule semaine : celle de sa date, sinon la première où elle peut se faire.
function prpWeeks(r) {
  const o = {}, wk = k => prpS(Math.max(1, daysBetween(k, r.d)));
  for (const x of prpTasks(r)) { const w = x.done ? r.s : x.k ? Math.min(r.s, wk(x.k)) : Math.max(1, Math.min(r.s, x.a)); (o[w] ||= []).push(x); }
  for (const w in o) o[w].sort((p, q) => p.done - q.done || (p.k || '9').localeCompare(q.k || '9')); return o;
}
// La chose à faire maintenant : celle d'aujourd'hui ou de demain d'abord, sinon une sans date.
function prpNow(r) { const L = (prpWeeks(r)[r.s] || []).filter(x => !x.done && x.rap !== 0 && !x.inf && !(x.k > addDays(TODAY, 1))); return L.find(x => x.k) || L[0] || null; }

/* ---------- à l'écran ---------- */
function prpBar(r) { return `<i class="prp-b" aria-hidden="true">${[6, 5, 4, 3, 2, 1].map(w => `<u${w > r.s ? ' class="on"' : w === r.s ? ` class="now" style="--p:${Math.round(Math.max(.08, Math.min(1, (7 * w - r.j) / 7)) * 100)}%"` : ''}></u>`).join('')}</i>`; }
// Son objectif se rentre ici (29 décembre : « mon objectif, je le rentre où ? […] il faudrait que tu le mettes dans J-12 ») : pour cette course, et pour la grande de sa saison.
function prpGoal(d) {
  const L = crsAll().filter(x => x.d >= TODAY && (x.d === d || x.but)), day = k => new Date(k + 'T12:00').toLocaleDateString('fr-FR', {day: 'numeric', month: 'long'});
  return L.length ? `<div class="card prpg"><b>Ton objectif</b>${L.map(x => `<label class="crs1"><span>${esc(x.n)}<small>${esc(x.ev)} · ${esc(day(x.d))}</small></span><input class="mini-in num" inputmode="decimal" data-prpobj="${x.d}" value="${x.to ? fx(x.to, 2) : ''}" placeholder="7,45" aria-label="Ton objectif, en secondes"></label>`).join('')}</div>` : '';
}
function prpHtml(d) {
  const q = crsOn(d); if (!q) return '<div class="empty" style="margin-top:14px">Cette course a été retirée.</div>';
  const j = daysBetween(TODAY, d), r = {...q, j, s: Math.max(1, prpS(j))}, W = j > 0 && j <= 42 ? prpWeeks(r) : {}, next = crsAll().filter(x => x.d > TODAY && daysBetween(TODAY, x.d) <= 90), op = P.stack.at(-1)?.px || '';
  const bar = b => b?.[1] ? `<i class="prl-b" role="img" aria-label="${b[0]} sur ${b[1]}">${[...Array(b[1])].map((_, i) => `<u${i < b[0] ? ' class="on"' : ''}></u>`).join('')}</i>` : '';
  const row = x => `<li class="prl${x.done ? ' ok' : ''}${op === x.id ? ' op' : ''}" id="prl-${x.id}"><div class="prl-h"><button type="button" class="prl-m" data-prpx="${x.id}" aria-expanded="${op === x.id}"><span><b>${esc(x.t)}</b><small>${esc(x.s)}</small>${bar(x.bar)}</span>${x.done && !x.man ? `<i class="prl-k">${TICK}</i>` : ICON.chev}</button>${x.man ? `<button type="button" class="rap-o${x.done ? ' ok' : ''}" data-prpok="${x.id}" data-prpd="${d}" aria-pressed="${x.done}" aria-label="C'est fait : ${esc(x.t)}">${TICK}</button>` : ''}</div>${op === x.id ? `<div class="prl-d">${x.x}</div>` : ''}</li>`;
  const nm = w => w === 1 ? 'La semaine de ta course' : w === r.s ? 'Cette semaine' : w === r.s - 1 ? 'La semaine prochaine' : `Dans ${r.s - w} semaines`;
  return `<div class="prpp">${next.length > 1 ? `<div class="chipsx">${next.map(x => `<button type="button" class="chip" data-prpto="${x.d}" aria-pressed="${x.d === d}">${esc(new Date(x.d + 'T12:00').toLocaleDateString('fr-FR', {day: 'numeric', month: 'short'}))}</button>`).join('')}</div>` : ''}
    <div class="crsh"><span class="eyebrow">${esc(cap(fmtDay(d)))}</span><h2 class="num">J-${j}</h2><p>${esc(r.n)} · ${esc(r.ev)}</p></div>
    ${j <= 42 ? prpBar(r) : ''}${prpGoal(d)}
    ${[6, 5, 4, 3, 2, 1].filter(w => W[w]?.length).map(w => `<section class="prs"><h3>${nm(w)}<small>${esc(bsRange(w === r.s ? TODAY : addDays(d, -7 * w), addDays(d, -7 * w + 6)))}</small></h3><ul>${W[w].map(row).join('')}</ul></section>`).join('')}
    <button type="button" class="btn" data-course="${d}" style="width:100%;margin-top:16px">Ma journée de course</button></div>`;
}
function prpPane(d, x) { d = d || crsNext()?.d; openPane({title: 'Préparer ma course', full: true, prp: d, px: x || '', render: () => prpHtml(P.stack.at(-1)?.prp || d)}); if (x) setTimeout(() => $('#prl-' + x)?.scrollIntoView({block: 'center'}), 380); }
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset?.prpobj, r = d && crsOn(d); if (!r) return; const v = Math.round(parseFloat(t.value.replace(/["″]/g, ',').replace(',', '.')) * 100) / 100;
  if (v > 5 && v < 60) { crsSave(r, {n: r.n, d, ev: r.ev, to: v}); try { oneHap(8); } catch (er) {} } else if (t.value.trim()) toast('Écris ton chrono, ex. 7,45'); else if (!r.but) crsSave(r, {n: r.n, d, ev: r.ev, to: null});
  crsDraw();
});
document.addEventListener('click', e => {
  let b; const at = q => (b = e.target.closest?.(q));
  if (at('[data-prp]')) { e.preventDefault(); try { oneHap(6); } catch (er) {} prpPane(b.dataset.prp); return; }
  if (at('[data-prpto]')) { const v = P.stack.at(-1); if (v) { v.prp = b.dataset.prpto; v.px = ''; } paneRender(); return; }
  if (at('[data-prpx]')) { const v = P.stack.at(-1), y = $('#pane-scroll')?.scrollTop; if (!v) return; v.px = v.px === b.dataset.prpx ? '' : b.dataset.prpx; try { oneHap(5); } catch (er) {} paneRender(); if (y != null) $('#pane-scroll').scrollTop = y; return; }
  if (at('[data-prpbuy]')) { const d = b.dataset.prpd, id = b.dataset.prpbuy, y = {...(crsGet(d).buy || {})}; if (y[id]) delete y[id]; else y[id] = 1; try { oneHap(8); } catch (er) {} crsSet(d, {buy: y}); return; }
  if (at('[data-ritgo]')) { ritRun(); return; } if (at('[data-ritstop]')) { ritStop(); paneRender(); return; } if (at('[data-ritend]')) { closePane(); renderMod(true); return; } if (at('[data-rit]')) { e.preventDefault(); ritPane(); return; }
  if (at('[data-ritmot]')) { ritMotSet(b.dataset.ritmot); paneRender(); return; } if (at('[data-ritg]')) { ritSet({g: b.dataset.ritg}); paneRender(); return; }
  if (at('[data-prpok]') && !b.disabled) { const d = b.dataset.prpd, id = b.dataset.prpok, pr = {...(crsGet(d).pr || {})}; if (pr[id]) delete pr[id]; else pr[id] = TODAY; try { oneHap(8); } catch (er) {} crsSet(d, {pr}); }
});
document.addEventListener('input', e => { const t = e.target, k = t.dataset?.ritin, v = t.value.trim(); if (!k || !v) return; if (k === 'mot') ritMotSet(v, true); else ritSet({g: v}, true); });
document.addEventListener('change', e => { if (e.target.dataset?.ritin) paneRender(); });
