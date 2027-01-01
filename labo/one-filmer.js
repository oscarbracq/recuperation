/* ================= Filmer (v241) =================
   Oscar, le 25 décembre : « me conseiller au niveau du placement de la caméra […] si c'est un starting block ou si c'est de la vitesse max.
   Le placement est différent […] que ça puisse être utilisé directement en séance […] je suis dans un groupe, il est peut-être 25-30
   et des fois il y a des gens qui peuvent passer devant la caméra ».
   · Chaque bloc de sprint a son bouton : la partie à filmer, le dessin (où poser le téléphone, à combien de mètres), puis Filmer ou Importer.
     La vidéo se range avec le bloc (v.ses), la phase et l'écart des plots se remplissent tout seuls. Pendant la séance ou après (Séance faite).
   · Un seul bloc conseillé par séance : la partie de course filmée il y a le plus longtemps.
   · Une vidéo partagée depuis la galerie (Partager, puis TNR Athletics) arrive ici aussi : un toucher dit de quel bloc elle vient.
   Les distances : un téléphone posé à l'horizontale (objectif « 1× ») voit environ 1,27 fois sa distance. À 6 m : 7,6 m (la position « prêt » et
   4 appuis) ; à 10 m : 12,7 m (6 appuis à pleine vitesse). Plus près : le corps est plus grand à l'image, et moins de monde passe devant.
   Hauteur de hanche, téléphone posé, 240 images/s. Un appui dure environ 1 dixième de seconde : 3 images à 30 images/s, 24 images à 240. */
var FLM = {two: false, how: false, k: 'run', i: 0, L: [], f: null, u: null, go: false};

/* ---------- quoi filmer, bloc par bloc ----------
   ph : la phase remplie dans la vidéo ; t : la partie ; a, b : les 2 plots ; pl : leur écart ; d : le téléphone, en mètres du couloir ; w : en face de quoi. */
function flmSpec(it) {
  try {
    if (!it || it.ex === 'warmup' || it.tw || it.tg?.tw || it.min || exOf(it.ex).t !== 'track' || exOf(it.ex).u === 'min') return null;
    const p = it.p || {}, D = Math.max(0, +it.dist || 0, ...(it.seq || []).map(x => +x || 0), ...(Array.isArray(it.reps) ? it.reps.map(r => +r.dist || 0) : [])), q = {ex: it.ex, dist: D, pct: +(p.pct || it.pct || it.tg?.pct) || 100, start: p.start || it.start || it.tg?.start || '', res: p.res ?? it.res ?? it.tg?.res ?? ''}, n = Array.isArray(it.reps) ? it.reps.length : (+it.blocks || 1) * (it.seq?.length || +it.reps || 1);
    if (!D) return null; const ty = motType(q), bl = q.start === 'blocks', o = (ph, lb, t, a, b, pl, d, w, c, x) => ({ph, lb, t, a, b, pl, d, w, c: [c, n >= 3 ? 'Filme ta 2e course.' : '', d === 10 ? 'Pas la place ? 8 m suffisent.' : ''].filter(Boolean), ...x});
    if (ty === 'easy' || ty === 'tech') return null;
    if (ty === 'res') return o('sled', `Retenu ${D} m`, 'De 5 à 10 m', '5 m', '10 m', 5, 6, 'en face des 7 m', '');
    if (ty === 'hill') return o('acc', `Côte ${D} m`, 'Le milieu de la côte', '', '', 10, 8, 'à mi-côte', 'Téléphone droit, pas penché comme la pente.');
    if (ty === 'fly') { const g = Math.min(10, D), a = Math.round((D - g) / 2); return o('vmax', `Lancé ${D} m`, D > 10 ? `Le milieu des ${D} m lancés` : 'Les 10 m lancés', a + ' m', a + g + ' m', g, 10, `en face des ${fx(a + g / 2, (a + g / 2) % 1 ? 1 : 0)} m de la zone`, ''); }
    if (ty === 'se') return o('vmax', `${D} m`, 'La fin de la course', '', '', 10, 10, '10 m avant l\'arrivée', '', {fin: 1});
    if (bl) return o('depart', `Blocs ${D} m`, 'Les 5 premiers mètres', 'Départ', '5 m', 5, 6, 'en face des 2 m', 'Au « prêt », reste 2 secondes sans bouger.', {st: 1, bl: 1});
    if (D < 30) return o('depart', `Départ ${D} m`, 'Les 5 premiers mètres', 'Départ', '5 m', 5, 6, 'en face des 2 m', '', {st: 1});
    if (D < 40) return o('acc', `${D} m`, 'De 10 à 20 m', '10 m', '20 m', 10, 10, 'en face des 15 m', '');
    const a = Math.min(35, D - 10); return o('vmax', `${D} m`, `De ${a} à ${a + 10} m`, a + ' m', a + 10 + ' m', 10, 10, `en face des ${a + 5} m`, '');
  } catch (e) { return null; }
}
// Sans séance ce jour-là : les trois parties d'une course.
function flmAny() {
  return [{any: 1, ph: 'depart', lb: 'Départ', t: 'Les 5 premiers mètres', a: 'Départ', b: '5 m', pl: 5, d: 6, w: 'en face des 2 m', c: ['Au « prêt », reste 2 secondes sans bouger.'], st: 1, bl: 1}, {any: 1, ph: 'acc', lb: 'Accélération', t: 'De 10 à 20 m', a: '10 m', b: '20 m', pl: 10, d: 10, w: 'en face des 15 m', c: ['Pas la place ? 8 m suffisent.']}, {any: 1, ph: 'vmax', lb: 'Vitesse max', t: 'De 35 à 45 m', a: '35 m', b: '45 m', pl: 10, d: 10, w: 'en face des 40 m', c: ['Pas la place ? 8 m suffisent.']}];
}
// Les blocs à filmer d'une séance (en cours, faite ou prévue). Deux blocs pareils : un seul bouton.
function flmBlocks(I, id) { const L = []; (I || []).forEach((it, i) => { const s = flmSpec(it); if (s && !L.some(x => x.lb === s.lb)) L.push({...s, i, id: id || ''}); }); return L; }
// La séance de sprint d'un jour : celle en cours, sinon celle qui est faite, sinon celle qui est prévue.
function flmDay(k) {
  const L = S.live; if (L?.kind === 'track' && L.date === k) return flmBlocks(L.items, L.id);
  for (const l of logsOn(k)) if (l.kind === 'track') { const B = flmBlocks(l.items, l.id); if (B.length) return B; }
  if (k !== TODAY) return []; const p = planForK(k, 'track'); return p ? flmBlocks(sesOf(p, verOf('track')).items) : [];
}
function flmPh(v) { return v.an?.sled || v.phase === 'sled' ? 'sled' : v.an?.ph || (v.phase !== 'auto' && v.phase) || v.phB; }
function flmVids(id, lb) { try { return id ? TV.list().filter(v => v.ses?.id === id && v.ses.n === lb) : []; } catch (e) { return []; } }
// Le bloc conseillé : la partie de course sans vidéo depuis le plus longtemps (6 jours au moins). Jamais filmée : le départ d'abord.
function flmBest(B, k) {
  try { const V = TV.list().filter(v => vKind(v) === 'run' && v.d <= k), P = {depart: 9e3, vmax: 8e3, acc: 7e3}; let m = 6, b = null;
    // Le sprint retenu : seulement s'il n'y a rien d'autre à filmer, et une fois par mois.
    for (const s of B) { const v = V.find(v => flmPh(v) === s.ph), j = v ? daysBetween(v.d, k) : P[s.ph] || 99; if (s.ph === 'sled' ? B.every(x => x.ph === 'sled') && j > 27 : j > m) { m = j; b = s; } } return b; } catch (e) { return null; }
}
// Le seul bloc à filmer (ou à chronométrer) d'une séance : celui du test prévu ce jour-là, sinon celui qu'il court avec ses pointes de course
// quand il n'y en a qu'une partie, sinon la partie de course filmée il y a le plus longtemps. t : le test, by : les courses en pointes de course.
function flmOn(I, k, t, by) {
  const n = t && t.env === 'trk' ? xBlk(t.id, I) : -1; if (n > -1) return {i: n, cel: t.id === 'vmax'};
  const B = flmBlocks(I), P = B.filter(b => by?.[b.i]), b = (P.length < B.length && flmBest(P, k)) || flmBest(B, k); return {i: b ? b.i : -1};
}
var FLM_CAM = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6.500" width="12" height="11" rx="3"/><path d="m15 11 6-3.500v9L15 13"/></svg>';
// Le bouton d'un bloc : « + Vidéo » sur le bloc conseillé (filmer ou importer, pendant ou après), la caméra seule sur les autres, « Voir » quand elle est là.
var FLM_PLAY = '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M8 5.200v13.600a1 1 0 0 0 1.530.850l10.900-6.800a1 1 0 0 0 0-1.700L9.530 4.350A1 1 0 0 0 8 5.200Z"/></svg>';
function flmBtn(it, src, I, k) {
  try { const s = flmSpec(it); if (!s) return ''; const V = flmVids(src, s.lb), L = S.live, J = L && I === L.items ? I.map(x => ({...(x.tg || {}), ex: x.ex, dist: +x.tg?.dist || +x.reps?.[0]?.dist || 0})) : null, f = J ? flmOn(J, k, L.xt && !L.xt.later ? L.xt : null, I.map(x => +(x.p?.shoe === 'carbon'))) : null, on = !V.length && (f ? f.i === I.indexOf(it) && !f.cel : flmBest(flmBlocks(I, src), k)?.lb === s.lb);
    if (f?.cel && f.i === I.indexOf(it) && !V.length) return `<button type="button" class="flb on" data-xo="cel">${xIc('cell')}<b>Cellule photo</b></button>`;
    return `<button type="button" class="flb${V.length ? ' ok' : on ? ' on' : ''}" data-flblk="${esc((src || '') + '|' + k + '|' + s.lb)}" aria-label="${V.length ? 'Voir la vidéo de ce bloc' : 'Ajouter une vidéo de ce bloc'}">${V.length ? FLM_PLAY : FLM_CAM}${V.length ? `<b>${V.length > 1 ? V.length + ' vidéos' : 'Voir'}</b>` : on ? '<b>+ Vidéo</b>' : ''}</button>`; } catch (e) { return ''; }
}

/* ---------- les dessins ---------- */
var flmTel = (x, y, w, h) => `<rect class="tel" x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/><circle class="len" cx="${x + 9}" cy="${y + h / 2}" r="3"/>`;
// Vue du dessus : toi dans le couloir près du téléphone, le groupe qui revient de l'autre côté.
function flmTop(s) {
  const g = (x, y, c, o = 2) => `<g class="${c}"><ellipse class="ep" cx="${x}" cy="${y}" rx="4" ry="8.500"/><circle cx="${x + o}" cy="${y}" r="4.200"/></g>`, X = s.st ? 74 : s.fin ? 128 : 116, bl = y => s.bl ? `<path class="blo" d="M${X - 22} ${y - 5}h8M${X - 26} ${y + 5}h8"/>` : '';
  return `<svg class="flms" viewBox="0 0 320 170" role="img" aria-label="Téléphone à ${s.d} m du couloir, ${esc(s.w)}"><rect class="pis" width="320" height="80" y="4" rx="8"/><path class="cou" d="M0 24h320M0 44h320M0 64h320"/>
    <path class="cha" d="M160 152 44 4h232Z"/>${s.st ? '<path class="dep" d="M84 24v60"/>' : ''}${s.fin ? '<path class="dep" d="M238 24v60"/><text x="246" y="102">Arrivée</text>' : ''}
    ${[206, 178, 150, 118, 92].map((x, i) => g(x + i * i, 14, 'grp', -2)).join('')}<path class="fle grp" d="M70 14H34m8-6-8 6 8 6"/>
    ${g(X - (s.st ? 0 : 26), 34, 'aut') + g(X - (s.st ? 0 : 12), 54, 'aut') + bl(74) + g(X, 74, 'moi')}<path class="fle moi" d="M${X + 16} 74h38m-8-6 8 6-8 6"/>
    ${s.a ? `<path class="plo" d="m${s.st ? 84 : 78} 82 7 12h-14ZM242 82l7 12h-14Z"/><text x="${s.st ? 84 : 78}" y="110" text-anchor="middle">${esc(s.a)}</text><text x="242" y="110" text-anchor="middle">${esc(s.b)}</text>` : ''}
    <path class="dis" d="M160 146V88"/><text class="gr" x="169" y="${s.a ? 131 : 124}">${s.d} m</text><rect class="tel" x="136" y="150" width="48" height="11" rx="3.500"/><circle class="len" cx="160" cy="154" r="2.800"/></svg>`;
}
// Vue de côté : le téléphone posé, à la hauteur de la hanche.
function flmHip(lift) {
  const man = lift ? '<circle cx="38" cy="14" r="7.500"/><path d="M38 25v31M38 56l5 18-4 18M38 56l-5 18 2 18M38 30l14 8"/>' : '<circle cx="42" cy="15" r="7.500"/><path d="M39 26 35 56M35 56l13 14-5 22M35 56 25 73 8 78M39 30l12 12 11-7M39 30 26 42l-9-8"/>';
  return `<svg class="flms" viewBox="0 0 150 100" aria-hidden="true"><path class="sol" d="M2 94h146"/><g class="bon">${man}</g>${lift ? '<circle class="dsq fin" cx="54" cy="38" r="14"/>' : ''}
    <path class="dis" d="M45 56h56"/><circle class="han" cx="${lift ? 38 : 35}" cy="56" r="5"/><path class="pie" d="M120 64 108 94M120 64l12 30M120 64v30"/>${flmTel(102, 46, 36, 20)}</svg>`;
}
// Un seul appui au sol, vu à 30 puis à 240 images par seconde.
function flmFps() {
  const b = (n, y, w) => Array.from({length: n}, (_, i) => `<rect x="${(46 + i * 100 / n).toFixed(1)}" y="${y}" width="${w}" height="22" rx="${w > 5 ? 3 : 1}"/>`).join('');
  return `<svg class="flms" viewBox="0 0 150 100" aria-hidden="true"><text x="0" y="33">30</text><g class="im0">${b(3, 17, 8)}</g><text class="gr" x="0" y="74">240</text><g class="im1">${b(24, 58, 2.7)}</g></svg>`;
}
// En salle : la barre vue du dessus, le téléphone dans l'axe de la barre, face au disque.
function flmBar() {
  return `<svg class="flms" viewBox="0 0 320 130" aria-hidden="true"><path class="cha" d="M282 65 24 8v114Z"/><path class="bar" d="M26 65h136"/><path class="dsk" d="M36 40v50M46 46v38M142 46v38M152 40v50"/><g class="cor"><ellipse cx="94" cy="65" rx="22" ry="8"/><circle cx="94" cy="62" r="8"/></g>
    <path class="dis" d="M166 65h104"/><text class="gr" x="216" y="54" text-anchor="middle">3 à 4 m</text><rect class="tel" x="282" y="43" width="10" height="44" rx="3"/><circle class="len" cx="285" cy="65" r="2.500"/></svg>`;
}
function flmDsk() {
  return `<svg class="flms" viewBox="0 0 150 100" aria-hidden="true"><rect class="cad" x="12" y="6" width="126" height="86" rx="9"/><circle class="dsq" cx="75" cy="56" r="26"/><circle class="han" cx="75" cy="56" r="4.500"/><path class="dis" d="M75 26V12"/></svg>`;
}

/* ---------- la page ---------- */
/* v265 : la largeur filmée se choisit (10, 15 ou 20 m ; sa salle ne permet pas plus). Un téléphone voit 1,27 fois sa distance : 8, 12 ou 16 m.
   Plus c'est serré, plus le corps est grand à l'image, donc plus les angles sont justes : 10 m pour un départ, 15 m à pleine vitesse (4 appuis au moins).
   La distance se compte en pas : un pas normal = 0,41 fois la taille, d'orteils à orteils. À un mètre près, rien ne change : l'échelle vient de sa taille ou des plots. */
var FLM_W = {10: 8, 15: 12, 20: 16};
function flmW(s) { const w = +S.app?.flmW?.[s.ph]; return FLM_W[w] ? w : s.ph === 'vmax' ? 15 : 10; }
function flmWide(s) { const w = flmW(s); return {...s, W: w, d: FLM_W[w], w: s.st ? `en face des ${Math.round(w / 2 - 1)} m` : s.w, c: s.c.filter(x => !/Pas la place/.test(x))}; }
function flmPas(d) { return Math.round(d / (.41 * (+S.profile?.height || 177) / 100)); }
var FLM_G = [['Prends le couloir près du téléphone', '<path d="M5 21 9 3M19 21 15 3M12 4v3M12 10.500v3M12 17v3"/>'], ['Le groupe revient de l\'autre côté', '<path d="M4 9h13a3.500 3.500 0 0 1 0 7H9"/><path d="m12.500 12.500-3.500 3.500 3.500 3.500M7 6 4 9l3 3"/>'], ['Du monde ? Touche-toi sur la vidéo', '<circle cx="12" cy="8.500" r="3"/><path d="M12 8.500v9M12 13.500c3 0 5.500.800 5.500 3.500 0 2.500-1.500 4.500-5 4.500-3 0-4.500-1.500-6-4.500"/>']];
function flmHtml() {
  const run = FLM.k !== 'lift', L = FLM.L, s0 = L[FLM.i] || L[0], s = run ? flmWide(s0) : s0, open = FLM.how || !(run && flmVids(s0.id, s0.lb).length), c = (t, x, d, w) => `<div class="card flmc${w ? ' w' : ''}">${d}<b>${esc(t)}</b><small>${esc(x)}</small></div>`, V = run ? flmVids(s.id, s.lb).filter(v => !vsHid(v)) : [];
  return `${FLM.two ? `<div class="seg flmsg" role="group" aria-label="Sprint ou musculation">${[['run', 'Sprint'], ['lift', 'Musculation']].map(([k, n]) => `<button type="button" data-flmk="${k}" aria-pressed="${FLM.k === k}">${n}</button>`).join('')}</div>` : ''}${run && L.length > 1 ? `<div class="seg flmsg${L.length > 3 ? ' roll' : ''}" role="group" aria-label="Le bloc à filmer">${L.map((x, i) => `<button type="button" data-flmi="${i}" aria-pressed="${x === s0}">${esc(x.lb)}</button>`).join('')}</div>` : ''}
    ${V.length ? `<div class="vgrid xvids flmv2">${V.map(v => vidCard(v)).join('')}</div>` : ''}${run && s0.id ? vsBusyHtml(s0.id) : ''}
    ${open ? '' : `<button type="button" class="linkbtn flmhow" data-flmhow>Revoir où poser le téléphone</button>`}
    ${!open ? '' : `<div class="flmg">${run ? `<div class="card flmc w top"><b class="flmt">${esc(s.t)}</b><div class="seg flmw" role="group" aria-label="Largeur filmée">${Object.keys(FLM_W).map(w => `<button type="button" data-flmw="${w}" aria-pressed="${+w === s.W}">${w} m</button>`).join('')}</div>${flmTop(s)}<p>À <b>${s.d} m</b> du couloir, ${esc(s.w)}.</p><div class="flmpas"><span><b>${flmPas(s.d)}</b>pas normaux</span></div>${s.a ? '<small>Avec ou sans plots.</small>' : ''}${s.c.map(x => `<small>${esc(x)}</small>`).join('')}</div>` + c('À la hanche', 'Trépied au plus haut.', flmHip()) + c('Ralenti, en 240', 'Chaque appui, 8 fois plus net.', flmFps()) + `<div class="card flmc w"><ul class="flmgr">${FLM_G.map(([t, p]) => `<li><svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>${esc(t)}</li>`).join('')}</ul></div>`
      : c('De côté, à 3 ou 4 m', 'Face au disque, dans l\'axe de la barre.', flmBar(), 1) + c('Posé, à la hanche', 'Il ne bouge pas.', flmHip(true)) + c('Le disque entier', 'Du début à la fin du mouvement.', flmDsk())}</div>`}
    <div class="flmok two"><button type="button" class="btn" data-flmgo="1">Filmer<small>vidéo normale</small></button><button type="button" class="btn ghost" data-flmgo="0">Importer<small>depuis ta galerie</small></button></div>`;
}
// lb : le bloc touché. Sans lui : le bloc conseillé de la séance du jour, sinon les trois parties d'une course.
function flmPane(kind, B, lb, two) {
  FLM.two = !!two; FLM.how = false;
  FLM.k = kind === 'lift' ? 'lift' : 'run'; FLM.f = null; FLM.L = FLM.k === 'lift' ? [] : B?.length ? B : flmDay(TODAY); if (!FLM.L.length) FLM.L = flmAny();
  const b = lb ? FLM.L.findIndex(x => x.lb === lb) : FLM.L.indexOf(flmBest(FLM.L, TODAY)); FLM.i = Math.max(0, b);
  openPane({title: FLM.k === 'lift' ? 'Filmer en musculation' : lb && FLM.L.length === 1 ? lb : 'Où poser ton téléphone', render: flmHtml});
}
// cam : l'appareil photo s'ouvre tout de suite ; sinon la galerie. La vidéo se range avec son bloc.
function flmPick(cam) {
  const s = FLM.k === 'run' ? FLM.L[FLM.i] : null, k = FLM.k, inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'video/*'; if (cam) inp.setAttribute('capture', 'environment'); else if (k === 'run') inp.multiple = true;
  inp.onchange = () => { const F = [...inp.files || []]; if (!F.length) return; if (k === 'run') { if (!s?.id) sidePane('run'); vsTake(F, s); } else TV.take(F[0], k); }; inp.click();   // v262 : sans séance, l'onglet ne sert qu'à placer le téléphone : la vidéo dit elle-même sa phase
}
function flmTie(s) { return {pl: s.pl, ...(s.id ? {ses: {id: s.id, n: s.lb}} : {n: s.lb})}; }

/* ---------- une vidéo partagée depuis la galerie ---------- */
async function vidShareCheck() {
  if (!/[?&]videoshare=1/.test(location.search)) return;
  history.replaceState(null, '', location.pathname);
  let f = null;
  try {
    const r = await (await caches.open('jump-share')).match('./video-share');
    if (r) { const b = await r.blob(); f = new File([b], decodeURIComponent(r.headers.get('x-nom') || '') || 'video.mp4', {type: b.type || 'video/mp4', lastModified: +r.headers.get('x-date') || Date.now()}); }
  } catch (e) {}
  if (!f || !f.size) { toast('Vidéo pas reçue : choisis-la dans Tests'); return; }
  if (typeof closeAllPanes === 'function') closeAllPanes();
  FLM.go = false; FLM.f = f; if (FLM.u) URL.revokeObjectURL(FLM.u); FLM.u = URL.createObjectURL(f);
  // Les blocs de la séance du jour où elle a été filmée ; sans séance, les trois parties d'une course.
  const dk = new Date(f.lastModified).toLocaleDateString('fr-CA'); FLM.L = flmDay(dk); const any = !FLM.L.length; if (any) FLM.L = flmAny(); const g = flmBest(FLM.L, dk);
  openPane({title: 'Ta vidéo', onClose: () => { if (!FLM.go) flmFree(); }, render: () => `<video class="flmv" src="${FLM.u}#t=0.1" muted playsinline preload="metadata"></video><div class="sec-label">C'est quoi ?</div>
    <div class="flmq">${any ? '<button type="button" class="card on" data-flmis="0">Sprint</button>' : FLM.L.map((x, i) => `<button type="button" class="card${x === g ? ' on' : ''}" data-flmis="${i}">${esc(x.lb)}</button>`).join('')}<button type="button" class="card" data-flmis="lift">Musculation</button><button type="button" class="card" data-flmis="saut">Test de saut</button></div>`});
}
// La vidéo ne reste dans la réserve de partage que le temps de la ranger.
async function flmFree() { if (FLM.u) URL.revokeObjectURL(FLM.u); FLM.u = null; FLM.f = null; try { await (await caches.open('jump-share')).delete('./video-share'); } catch (e) {} }

document.addEventListener('click', async e => {
  const at = q => e.target.closest?.(q); let b;
  if ((b = at('[data-flmi]'))) { FLM.i = +b.dataset.flmi; oneHap(8); paneRender(); return; }
  if ((b = at('[data-flmk]'))) { oneHap(8); FLM.k = b.dataset.flmk; FLM.L = FLM.k === 'lift' ? [] : flmDay(TODAY); if (!FLM.L.length) FLM.L = flmAny(); FLM.i = 0; paneRender(); return; }
  if ((b = at('[data-flmw]'))) { const s = FLM.L[FLM.i]; oneHap(8); S.app = {...(S.app || {}), flmW: {...(S.app?.flmW || {}), [s.ph]: +b.dataset.flmw}}; paneRender(); dbSet('settings/app', {...S.app, updatedAt: new Date().toISOString()}); return; }
  if (at('[data-flmhow]')) { FLM.how = true; paneRender(); return; }
  if ((b = at('[data-flmgo]'))) { if (b.dataset.flmgo === '0' && FLM.k === 'run') { impOpen(FLM.L[FLM.i]?.id ? FLM.L[FLM.i] : null); return; } flmPick(b.dataset.flmgo === '1'); return; }
  if ((b = at('[data-flblk]'))) { e.preventDefault(); e.stopPropagation(); const [id, k, lb] = b.dataset.flblk.split('|'), l = id && (S.live?.id === id ? S.live : S.logs[id]), p = !l && planForK(k, 'track'); flmPane('run', l ? flmBlocks(l.items, id) : p ? flmBlocks(sesOf(p, verOf('track')).items) : null, lb); return; }
  if ((b = at('[data-flmis]')) && FLM.f) {
    const f = FLM.f, k = b.dataset.flmis, s = k === 'lift' ? null : FLM.L[+k]; FLM.go = true; FLM.f = null; closePane();
    if (k === 'saut') { sjShare({file: f, free: flmFree}); return; }
    try { if (s) { if (!s.id) sidePane('run'); else flmPane('run', FLM.L, s.lb); await vsTake([f], s); } else await TV.take(f, 'lift'); } finally { flmFree(); }
  }
});
