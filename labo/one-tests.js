/*    Une seule page, rangée par ce qu'on veut savoir (et plus par la façon de mesurer) : un conseil, filmer sa technique,
   ses 6 qualités (avec ses max de force et d'haltérophilie), son corps, ses outils de piste. Chaque test n'existe qu'à un endroit ; on choisit ensuite
   comment le mesurer (filmer, capteurs, noter, importer). Module « X » dans go() et renderMod().
   La toile du Profil lit ces résultats, mais seulement les « sûrs » (labo/one-fiab.js). */
const XT = {all: false};
const xAgo = d => { if (!d) return ''; const n = daysBetween(d, TODAY); return n <= 0 ? 'aujourd\'hui' : n === 1 ? 'hier' : n < 7 ? 'il y a ' + n + ' jours' : n > 56 ? 'il y a ' + Math.round(n / 7) + ' sem.' : fmtShort(d); };
const xKg = v => fx(+v, +v % 1 ? 1 : 0);
const XIP = {
  run: '<path d="M13 2.5 4.5 13.5h6L10 21.5l8.5-11h-6Z"/>', lift: '<path d="M4 9v6M7 6.5v11M17 6.5v11M20 9v6M7 12h10"/>', vid: '<rect x="3" y="6.500" width="12" height="11" rx="3"/><path d="m15 11 5.500-3v8L15 13"/>',
  force: '<path d="M9 8.500a3.200 3.200 0 1 1 6 0"/><path d="M7 8.500h10l2 10.600a1.200 1.200 0 0 1-1.200 1.400H6.200A1.200 1.200 0 0 1 5 19.100Z"/>', explo: '<path d="M12 16.500V3.500M7 8.500l5-5 5 5M5 20.500h14"/>', react: '<path d="M2.500 7c2.200 0 3.600 4.400 4.300 12.500C7.700 11 9 7.500 11.400 7.500s3.600 3.600 4.300 12c.7-6 2.300-9 5.800-9"/>',
  acc: '<path d="M3.500 18.500 9.500 12l3.500 3.500L20.500 6"/><path d="M15 5.500h5.500V11"/>', vmax: '<path d="M4.600 18.500a9 9 0 1 1 14.800 0"/><path d="m12 14 4.200-4.800"/>', send: '<circle cx="12" cy="13.500" r="7.300"/><path d="M12 9.500v4l2.600 2M9.500 2.800h5"/>',
  sym: '<path d="M12 4v16M8 20h8M4.500 7h15M4.500 7 2 13.500h5ZM19.500 7 17 13.500h5Z"/>', mob: '<path d="M3.500 19.500h17M3.500 19.500 15 5.500"/><path d="M11 19.500a7.500 7.500 0 0 0-2.700-5.800"/>', equi: '<circle cx="12" cy="4.500" r="2"/><path d="M12 7.500v6.500M5 10l7-1 7 1M12 14v6.500M12 14l4.200 2.600-2.200 3"/>',
  frais: '<rect x="2.500" y="7.500" width="16.500" height="9.500" rx="2.600"/><path d="M21.500 11v2.500M6.200 10.800v3M9.600 10.800v3M13 10.800v3"/>', start: '<path d="M3.500 10v4H7l4.500 4V6L7 10Z"/><path d="M15 9.300a4 4 0 0 1 0 5.400M17.800 6.800a7.600 7.600 0 0 1 0 10.400"/>', cell: '<path d="M5 3.500v17M19 3.500v17"/><path d="M5 12h14" stroke-dasharray="2.200 2.600"/>',
  metro: '<path d="M8.500 3.500h7l3 17h-13Z"/><path d="M12 15.500 17 6M6.700 15.500h10.600"/>', jeux: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="3.200"/>', pos: '<path d="M2.500 20.500h19M5.500 20.500l3.200-6.300 5.300.8 3.500-4.500"/><circle cx="19" cy="7.500" r="2.200"/>',
  sue: '<path d="M12 3.200c3.500 4.300 6 7.200 6 10.600a6 6 0 0 1-12 0c0-3.400 2.500-6.300 6-10.600Z"/>', list: '<path d="M8.500 6h12M8.500 12h12M8.500 18h12M4 6h.01M4 12h.01M4 18h.01"/>', star: '<path d="m12 3.500 2.400 5.400 5.900.6-4.400 3.900 1.300 5.800L12 16.200l-5.200 3 1.300-5.800-4.400-3.900 5.900-.6Z"/>', note: '<path d="M4 20h4L19 9l-4-4L4 16Z"/>', imp: '<path d="M12 3.500v11M7.500 10.500l4.500 4.500 4.500-4.500M4.500 20h15"/>'};
const xIc = k => `<span class="xi"><svg viewBox="0 0 24 24" aria-hidden="true">${XIP[k] || XIP.list}</svg></span>`;
// Une ligne : une icône, le nom, une petite phrase, la valeur à droite. « sub » et « val » sont déjà du HTML sûr.
const xLine = (attr, ic, n, sub, val) => `<button type="button" class="rowbtn xr" ${attr}>${xIc(ic)}<span class="xm"><b>${esc(n)}</b>${sub ? `<span class="meta">${sub}</span>` : ''}</span>${val == null || val === '' ? '' : `<span class="xval">${val}</span>`}${ICON.chev}</button>`;
const xSec = (t, L) => `<div class="sec-label">${esc(t)}</div><div class="list xlist">${L.filter(Boolean).join('')}</div>`;

/* ---------- les 6 qualités de la toile ---------- */
const XSH = {squat: 'Squat', hipthrust: 'Hip thrust', dl: 'Soulevé', cmj: 'CMJ', sj: 'Squat jump', pmax: 'Puissance', broad: 'Longueur', dj: 'Drop jump', rj105: 'Test 10/5', rsimod: 'RSI modifié', spr10: '10 m', spr30: '30 m', f0: 'Force au départ', vmax: '', ratio: '100 m ÷ 60 m'};
const xVal = t => t.id === 'ratio' ? fx(t.r.x, 2) : t.r.txt.split(/, | · /)[0].replace(/^trap bar /, '').replace(/(kg) ≈.*$/, '$1');
const xProof = q => q.T.filter(t => t.r).sort((a, b) => b.w - a.w).slice(0, 2).map(t => (t.id === 'dl' && t.r.txt.startsWith('trap') ? 'Trap bar ' : XSH[t.id] ? XSH[t.id] + ' ' : '') + xVal(t)).join(' · ');
const XTODO = {force: 'squat, hip thrust, soulevé', explo: 'sauts verticaux et longueur', react: 'rebonds : drop jump, test 10/5', acc: 'sprint 10 et 30 m', vmax: 'passage lancé ou 30 m filmé', send: 'ton 100 m comparé à ton 60 m'};
function xQuals() {
  return hxVals().map(q => { const D = q.T.map(t => [t, hxDoubt(t.id)]).find(x => x[1]), p = xProof(q);
    const sub = p ? esc(p) + (q.est ? ' · estimée' : '') : D ? esc(((XSH[D[0].id] || '') + ' ' + D[1].txt).trim()) + ' ' + xfTag({ok: false}) : esc(XTODO[q.k]);
    return xLine(`data-xq="${q.k}"`, q.k, q.n, sub, q.s != null ? `<b>${q.s}</b>` : '<em>à tester</em>'); });
}
// Les tests de chaque qualité : ceux de la note (dans l'ordre de la toile), puis les autres.
const XMORE = {force: [], explo: ['abk', 'cmju', 'triple', 'box'], react: ['pogo'], acc: ['spr20', 's505'], vmax: ['spr60'], send: []};
const XGO = {squat: 'data-xrm="squat"', hipthrust: 'data-xrm="hipthrust"', pmax: 'data-xpf="pmax"', f0: 'data-xpf="f0"', vmax: 'data-xpf="vmax"', ratio: ''};
const xDlEx = () => { const a = hxRm('deadlift', TODAY), b = hxRm('hbdl', TODAY); return b && (!a || b.kg / 1.05 > a.kg) ? 'hbdl' : 'deadlift'; };
const XBEST = {force: ['data-xrm="hipthrust"', 'Max hip thrust'], explo: ['data-xt="cmj"', 'Saut vertical (CMJ)'], react: ['data-xt="dj"', 'Rebond (drop jump)'], acc: ['data-thfvstart', 'Sprint 30 m filmé'], vmax: ['data-xo="cel"', 'Passage lancé, cellule photo']};
function xQual(k) {
  openPane({title: HX_Q.find(q => q.k === k).n, inf: k === 'send' ? 'ratio' : 'qual', render: () => {
    const q = hxVals().find(x => x.k === k), b = XBEST[k];
    const row = t => { const d = hxDoubt(t.id), rx = k === 'force' ? (t.id === 'dl' ? xDlEx() : t.id) : null, a = rx ? `data-xrm="${rx}"` : t.jt ? `data-xt="${t.jt}"` : XGO[t.id], w = rx && t.r ? xrWhere(rx, {d: t.r.date, gym: xrTests(rx, null).find(x => x.date === t.r.date)?.gym}) : null;
      const sub = t.r ? `${xrPill(w)}${esc(cap(xAgo(t.r.date)) || 'Officiel')} ${t.r.est ? '<i class="xtag no">estimée</i>' : xfTag({ok: true})}` : d ? esc(cap(d.why)) : 'Pas encore testé';
      return `<${a ? 'button type="button"' : 'div'} class="rowbtn xr nx" ${a || ''}><span class="xm"><b>${esc(t.n)}</b><span class="meta">${sub}</span></span><span class="xval${t.r ? '' : ' off'}">${t.r ? `<b>${esc(xVal(t))}</b>` : d ? `<s>${esc(d.txt)}</s>` : '–'}</span>${a ? ICON.chev : ''}</${a ? 'button' : 'div'}>`; };
    const more = XMORE[k].map(id => { const l = jLast(id), f = l && xfJump(l); return `<button type="button" class="rowbtn xr nx" data-xt="${id}"><span class="xm"><b>${esc(JT[id].n)}</b><span class="meta">${l ? esc(cap(xAgo(l.date))) + ' ' + xfTag(f) : esc(cap(JT[id].hint))}</span></span><span class="xval${l ? '' : ' off'}">${l ? `<b>${esc(jFmt(l).split(' · ')[0])}</b>` : '–'}</span>${ICON.chev}</button>`; });
    if (k === 'vmax' || k === 'acc') more.unshift(`<button type="button" class="rowbtn xr nx" data-vatest="sprint"><span class="xm"><b>Chrono sur une vidéo</b><span class="meta">10, 20, 30 ou 60 m, au ralenti</span></span>${ICON.chev}</button>`);
    return `<div class="card xscore">${q.s == null ? '' : `<div><b>${q.s}</b><span>/ 100</span></div>`}<p>${q.s == null ? 'Pas encore de résultat sûr : cette branche de ta toile est vide.' : q.est ? 'Estimée par ton 100 m. Un vrai test la remplace.' : `${q.n0} résultat${q.n0 > 1 ? 's' : ''} sûr${q.n0 > 1 ? 's' : ''} dans ta toile.`}</p></div>
      ${b ? `<button type="button" class="btn xbtn" ${b[0]}>${esc(b[1])}</button>` : '<p class="xnote">Rien à faire : elle suit tes courses officielles.</p>'}
      <div class="sec-label">Dans ta note</div><div class="list xlist">${q.T.map(row).join('')}</div>
      ${k === 'force' ? xmCard() : ''}${k === 'force' || k === 'explo' ? xMaxs(k === 'explo') : ''}
      ${more.length ? `<div class="sec-label">Autres tests</div><div class="list xlist">${more.join('')}</div>` : ''}`; }});
}

/* ---------- un test : le dernier résultat, comment le refaire, l'historique ---------- */
let XF = null;
// La courbe d'un test : un point par résultat, plein = sûr, creux = à confirmer.
function xCurve(L, fmt) {
  if (L.length < 2) return ''; const W = 300, H = 92, V = L.map(x => x.v), lo = Math.min(...V), hi = Math.max(...V), pad = (hi - lo) * .2 || hi * .05 || 1;
  const X = i => 10 + i / (L.length - 1) * (W - 20), Y = v => 20 + (1 - (v - lo + pad) / (hi - lo + 2 * pad)) * (H - 34), P = L.map((x, i) => [X(i), Y(x.v)]);
  const lab = (i, v) => `<text x="${P[i][0].toFixed(1)}" y="${(P[i][1] - 9).toFixed(1)}" text-anchor="${i ? 'end' : 'start'}">${esc(fmt(v))}</text>`;
  return `<svg class="xcurve" viewBox="0 0 ${W} ${H}" role="img" aria-label="Évolution"><polyline points="${P.map(p => p.map(z => z.toFixed(1)).join(',')).join(' ')}"/>${P.map(([x, y], i) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" class="${L[i].ok ? 'ok' : 'no'}"/>`).join('')}${lab(0, V[0])}${lab(L.length - 1, V.at(-1))}<text x="10" y="${H - 1}" class="d">${esc(fmtShort(L[0].d))}</text><text x="${W - 10}" y="${H - 1}" text-anchor="end" class="d">${esc(fmtShort(L.at(-1).d))}</text></svg>`;
}
const xNum = j => { const m = JT[j.type].m; return m === 'time' ? +j.t : m === 'rsi' ? +j.rsi || 0 : m === 'box' ? +j.box : m === 'd' ? +j.d : +j.h; };
function xTest(id) {
  const t = JT[id], spr = t.m === 'time', film = VT[id] ? `data-vatest="${id}"` : spr ? 'data-vatest="sprint"' : '';
  XF = {id, open: false, v: {}, how: xfHow(t.m)[0][0], side: 'G'};
  openPane({title: t.n, inf: id === 'cmju' ? 'gd' : {h: 'saut', rsi: 'rebond', d: 'long', time: 'cell'}[t.m], onClose: () => { XF = null; }, render: () => {
    XF ||= {id, open: false, v: {}, how: xfHow(t.m)[0][0], side: 'G'};
    const A = jumps(), H = A.filter(j => j.type === id && jVal(j) > 0 && !(+j.add > 0)).sort((a, b) => b.date.localeCompare(a.date)), ok = H.filter(j => xfJump(j, A).ok), best = [...ok].sort((a, b) => jVal(b) - jVal(a))[0], l = H[0], f = l && xfJump(l, A);
    const two = id === 'cmju' ? ['G', 'D'].map(s => H.find(j => j.side === s)) : null, gap = two?.every(Boolean) ? Math.abs(two[0].h - two[1].h) / Math.max(two[0].h, two[1].h) * 100 : null;
    const head = two ? `<div class="xtwo"><div><b>${two[0] ? fx(+two[0].h, 1) : '–'}</b><span>gauche, cm</span></div><div><b>${two[1] ? fx(+two[1].h, 1) : '–'}</b><span>droite, cm</span></div></div>${gap != null ? `<p>Écart ${fx(gap)} %${gap > SYM_LIM ? ' : au-dessus de 15 %, à travailler' : ' : c\'est équilibré'}</p>` : ''}`
      : l ? `<b class="xbigv">${esc(jFmt(l).split(' · ')[0])}</b><p>${esc(cap(xAgo(l.date)))} ${xfTag(f)}</p>${f.ok ? '' : `<p class="xwhy">${esc(cap(f.why))}.</p>`}${best && best !== l ? `<p>Record sûr : ${esc(jFmt(best).split(' · ')[0])}</p>` : ''}` : `<b class="xbigv no">Pas encore testé</b><p>${esc(cap(t.hint))}</p>`;
    const C = id === 'cmju' ? ['G', 'D'].map(s => { const c = xCurve([...H].filter(j => j.side === s).reverse().slice(-12).map(j => ({d: j.date, v: +j.h, ok: xfJump(j, A).ok})), v => fx(v, 1) + ' cm'); return c ? `<p class="xleg">${s === 'G' ? 'Gauche' : 'Droite'}</p>${c}` : ''; }).join('') : xCurve([...H].reverse().slice(-12).map(j => ({d: j.date, v: xNum(j), ok: xfJump(j, A).ok})), v => t.m === 'time' ? fx(v, 2) + ' s' : t.m === 'rsi' ? fx(v, 2) : fx(v, t.m === 'h' ? 1 : 0) + ' cm');
    const fld = (k, lab, u) => `<div class="row"><label for="xf-${k}">${lab}</label><span><input class="mini-in" id="xf-${k}" inputmode="decimal" style="width:84px" data-xf="${k}" value="${esc(XF.v[k] ?? '')}"> ${u}</span></div>`;
    const how = xfHow(t.m);
    const form = XF.open ? `<div class="sec-label">Mon résultat</div><div class="list">${id === 'cmju' ? `<div class="row"><span class="l">Jambe</span><div class="seg">${[['G', 'Gauche'], ['D', 'Droite']].map(([v, n]) => `<button type="button" data-xfside="${v}" aria-pressed="${XF.side === v}">${n}</button>`).join('')}</div></div>` : ''}
        ${t.m === 'h' ? fld('h', 'Hauteur', 'cm') : t.m === 'rsi' ? fld('rsi', 'Indice (RSI)', '') + fld('h', 'Hauteur', 'cm') + fld('tc', 'Contact au sol', 'ms') : t.m === 'box' ? fld('box', 'Hauteur de la box', 'cm') : t.m === 'time' ? fld('t', 'Temps', 's') : fld('d', 'Distance', 'cm')}
        <div class="row"><label for="xf-date">Date</label><input type="date" id="xf-date" class="mini-in" style="width:150px" data-xf="date" max="${TODAY}" value="${esc(XF.v.date || TODAY)}"></div></div>
        ${how.length > 1 ? `<div class="sec-label">Mesuré avec</div><div class="seg xhow">${how.map(([v, n]) => `<button type="button" data-xfhow="${v}" aria-pressed="${XF.how === v}">${n}</button>`).join('')}</div>` : ''}
        <button type="button" class="btn" data-xfsave style="margin-top:12px">Enregistrer</button>` : '';
    return `<div class="card xlast">${head}${C || (id === 'cmju' ? '' : '<p class="xleg">La courbe apparaît à partir de 2 résultats.</p>')}</div>
      ${xActs([film && [film, 'vid', 'Filmer', 'au ralenti'], [`data-xform aria-expanded="${XF.open}"`, 'note', 'Noter', 'à la main'], t.m === 'h' || t.m === 'rsi' ? ['data-tmore', 'imp', 'Importer', 'My Jump'] : spr && id !== 's505' ? ['data-xo="cel"', 'cell', 'Cellule', 'automatique'] : null])}
      ${form}
      ${xInfo(id)}
      ${H.length ? `<div class="sec-label">Historique</div><div class="list">${H.slice(0, 24).map(j => { const g = xfJump(j, A); return `<div class="row xhist"><span class="l"><b>${esc(jFmt(j))}</b><span class="hint dt">${esc(cap(fmtShort(j.date)))} · ${esc(g.why)}</span></span>${xfTag(g)}<button type="button" class="chip" data-jdel="${j.id}" aria-label="Supprimer">×</button></div>`; }).join('')}</div>` : ''}`; }});
}
async function xfSave() {
  const t = JT[XF.id], v = {}; document.querySelectorAll('[data-xf]').forEach(i => { XF.v[i.dataset.xf] = i.value; });
  for (const k of ['h', 'rsi', 'tc', 'box', 't', 'd']) { const x = +String(XF.v[k] ?? '').replace(',', '.'); if (x > 0) v[k] = x; }
  if (v.d && v.d < 20) v.d = Math.round(v.d * 100);   // « 2,85 » tapé en mètres
  if (t.m === 'rsi' && !v.rsi && v.h && v.tc) v.rsi = +(v.h / 100 / (v.tc / 1000)).toFixed(2);
  const need = {h: 'h', rsi: 'rsi', box: 'box', time: 't', d: 'd'}[t.m]; if (!v[need]) { toast('Écris ton résultat'); return; }
  const j = {id: uid(), type: XF.id, date: XF.v.date || TODAY, src: 'manuel', ...(xfHow(t.m).length > 1 ? {how: XF.how} : {}), ...v, ...(XF.id === 'cmju' ? {side: XF.side} : {})};
  if (await saveJumps([...jumps(), j])) { if (XF) { XF.open = false; XF.v = {}; } const f = xfJump(j); toast(f.ok ? 'Enregistré' : 'Enregistré, à confirmer : ' + f.why, 3600); if (P.stack.length) paneRender(); }
}

/* ---------- la même page pour chaque test : résultat, courbe, boutons sur une ligne, ce qu'il faut savoir ---------- */
const xActs = L => { const A = L.filter(Boolean); return `<div class="xacts" style="grid-template-columns:repeat(${A.length},1fr)">${A.map(([a, i, n, s]) => `<button type="button" ${a}>${xIc(i)}<b>${esc(n)}</b><small>${esc(s)}</small></button>`).join('')}</div>`; };
// [à quoi ça sert, comment bien le faire, ce qui rend le chiffre fiable, vrai progrès, quand et où]
const XINF = {
  cmj: ['ta puissance de jambes, et ta fraîcheur', 'mains sur les hanches, descends vite, saute haut', '240 images/s et 2 essais proches, ou My Jump', '1,5 cm au moins', 'chaque mois, bien frais'],
  abk: ['la même chose, avec l\'aide des bras', 'bras libres, le reste comme le CMJ', '240 images/s et 2 essais proches', '1,5 cm au moins', 'tous les 2 mois, bien frais'],
  sj: ['ta force explosive sans élan', 'cuisses à 90°, 2 s d\'arrêt, puis saute sans redescendre', 'un petit rebond avant le saut fausse tout', '1,5 cm au moins', 'tous les 2 mois, bien frais'],
  cmju: ['l\'écart entre tes deux jambes', 'une jambe, mains sur les hanches, même chaussure', '2 essais proches par jambe', 'un écart de plus de 10 % se travaille', 'tous les 2 mois, bien frais'],
  dj: ['ta raideur de cheville au sol', 'box de 30 à 40 cm, contact le plus court possible', '240 images/s obligatoires', '0,2 d\'indice au moins', 'tous les 2 mois, jamais avec les tibias sensibles'],
  pogo: ['le rebond, chevilles raides', 'genoux presque tendus, 10 rebonds', '240 images/s obligatoires', '0,2 d\'indice au moins', 'tous les 2 mois, jamais avec les tibias sensibles'],
  rj105: ['ta raideur sur plusieurs rebonds', '10 rebonds, l\'appli garde les 5 meilleurs', '240 images/s obligatoires', '0,2 d\'indice au moins', 'tous les 2 mois, jamais avec les tibias sensibles'],
  rsimod: ['la vitesse à laquelle tu produis ton saut', 'comme le CMJ, le plus vite possible', '240 images/s, du début de la descente au décollage', '0,05 au moins', 'tous les 2 mois, bien frais'],
  box: ['un défi, pas une mesure de ta puissance', 'monte sur la box, redescends à pied', 'dépend beaucoup de ta souplesse de hanche', 'non utilisé dans ta note', 'quand tu veux, en muscu'],
  broad: ['ta puissance vers l\'avant', 'pieds joints, mesure du bout du pied au talon', 'au mètre, 3 essais, même sol', '5 cm au moins', 'tous les 2 mois, bien frais'],
  triple: ['ta puissance vers l\'avant, en 3 bonds', 'départ sans élan, sur sol souple', 'au mètre, 3 essais', '15 cm au moins', 'au printemps, jamais avec les tibias sensibles'],
  spr10: ['ton départ', 'départ debout, pied sur la ligne, pointes', 'cellule photo ou vidéo à 120 images/s, jamais à la main', '0,05 s au moins', 'tous les 2 mois, début de piste'],
  spr20: ['ton accélération', 'départ debout, pied sur la ligne, pointes', 'cellule photo ou vidéo à 120 images/s', '0,05 s au moins', 'tous les 2 mois, début de piste'],
  spr30: ['ton accélération complète', 'départ debout, pied sur la ligne, pointes', 'cellule photo ou vidéo à 60 images/s', '0,05 s au moins', 'tous les 2 mois, début de piste'],
  spr60: ['ta course de l\'hiver', 'comme en compétition', 'chrono officiel d\'abord', '0,05 s au moins', 'en compétition'],
  s505: ['ton changement de direction', '5 m, demi-tour, 5 m', 'cellules ou vidéo à 120 images/s', '0,05 s au moins', 'peu utile au sprint'],
  pmax: ['si tu manques de force ou de vitesse', '3 à 5 charges, un squat jump à chaque', 'les sauts doivent s\'aligner sur une droite', '5 % au moins', '2 fois par saison, début de muscu'],
  f0: ['la force que tu mets vers l\'avant au départ', '30 m à fond, téléphone fixe de côté', 'des repères tous les 5 m, 60 images/s ou plus', '5 % au moins', 'tous les 2 mois, début de piste'],
  vmax: ['ta vitesse de pointe', '30 m d\'élan, puis 10 à 20 m à fond', 'la cellule photo ; ta montre n\'est jamais prise en compte', '1 % au moins, soit 0,1 m/s', 'toutes les 6 semaines, début de piste']
};
const xInfo = id => { const I = XINF[id]; return I ? `<div class="sec-label">Comprendre ce test</div><div class="card xfilm"><table>${['Il mesure', 'Bien le faire', 'Fiable si', 'Vrai progrès', 'Quand'].map((n, i) => `<tr><td>${n}</td><td>${esc(I[i])}</td></tr>`).join('')}</table></div>` : ''; };
// Les 3 mesures qui viennent d'un profil ou de la cellule photo : même page que les autres.
function xProf(id) {
  const C = {pmax: ['Puissance max', 'W/kg', 1, 'fv', t => fvProfile(t)?.Pmax, xfFv], f0: ['Force au départ', 'N/kg', 1, 'hfv', t => +t.F0, xfHfv], vmax: ['Vitesse max', 'm/s', 2, 'hfv', t => +t.vmax, xfHfv]}[id];
  openPane({title: C[0], inf: {pmax: 'fvs', f0: 'hfv', vmax: 'vmax'}[id], render: () => {
    const H = tests().filter(t => t.type === C[3] || (id === 'vmax' && t.type === 'fly')).map(t => t.type === 'fly' ? {t, d: t.date, v: +t.v, f: xfFly(t), s: `${fx(+t.d)} m lancés`} : {t, d: t.date, v: C[4](t), f: C[5](t), s: C[3] === 'fv' ? 'sauts chargés' : '30 m filmé'}).filter(x => x.v > 0).sort((a, b) => b.d.localeCompare(a.d)), l = H[0], q = hxVals().flatMap(x => x.T).find(t => t.id === id), est = id === 'vmax' && q?.r?.est;
    return `<div class="card xlast">${l ? `<b class="xbigv">${fx(l.v, C[2])} ${C[1]}</b><p>${esc(cap(xAgo(l.d)))} ${xfTag(l.f)}</p>${l.f.ok ? '' : `<p class="xwhy">${esc(cap(l.f.why))}.</p>`}` : '<b class="xbigv no">Pas encore testé</b>'}${est ? `<p>Dans ta note : ${fx(q.r.x, 2)} m/s, calculé avec tes records.</p>` : ''}${xCurve([...H].reverse().slice(-12).map(x => ({d: x.d, v: x.v, ok: x.f.ok})), v => fx(v, C[2])) || '<p class="xleg">La courbe apparaît à partir de 2 résultats.</p>'}</div>
      ${id === 'pmax' ? xActs([['data-tfvstart', 'vid', 'Faire le test', 'filmer ou noter les sauts']]) : xActs([id === 'vmax' && ['data-xo="cel"', 'cell', 'Cellule', 'passage lancé'], ['data-thfvstart', 'vid', 'Filmer', 'un 30 m entier']])}
      ${xInfo(id)}
      ${H.length ? `<div class="sec-label">Historique</div><div class="list">${H.slice(0, 20).map(x => `<div class="row xhist"><span class="l"><b>${fx(x.v, C[2])} ${C[1]}</b><span class="xsub">${esc(cap(fmtShort(x.d)))} · ${esc(x.s)}</span></span>${xfTag(x.f)}${oX(x.t)}</div>`).join('')}</div>` : ''}`; }});
}

/* ---------- prochain test : peu de tests, au bon rythme, au bon endroit ----------
   · Salle : dans la séance de muscu la mieux placée (pas la plus dure, pas le lendemain d'une grosse séance). Piste : pareil.
   · Sauts filmés (My Jump ou vidéo) : hors séance, un jour calme, car il faut préparer, filmer, puis monter la vidéo.
     Réglage settings/training.testFilm = 'in' : au début de la muscu, comme les autres.
   · Maison : un jour d'entraînement, mais en dehors.
   · Un seul test par lieu et par semaine. Rien dans les 2 jours avant une course ; pas de force lourde dans les 10 jours.
   · Tibias, mollets ou Achille sensibles : aucun test de rebond. Dos : le max se teste au hip thrust, jamais au squat.
   · « Une autre fois » : settings/training.testLater = {id: date} ; le test passe à la bonne séance suivante.
   · Un test écrit par le préparateur (dans une séance, ou dans settings/training.testPlan) passe devant. */
const XPL = [
  // [id, lieu, tous les x jours, minutes, bouton, nom, pour quoi, date du dernier résultat sûr]
  ['cmj', 'gym', 28, 4, 'data-xt="cmj"', 'Saut vertical (CMJ)', 'suivre ta puissance de jambes', () => xLastJ(['cmj'])],
  ['force', 'gym', 35, 13, 'data-txinfo="force"', 'Max hip thrust, estimé', 'régler tes charges et suivre ta force', () => [...tests().filter(t => t.type === '5rm' && /^hipthrust(_m)?$/.test(t.ex)).map(t => t.date), hxRm('hipthrust', TODAY)?.date].filter(Boolean).sort().at(-1)],
  ['cmju', 'gym', 56, 5, 'data-xt="cmju"', 'CMJ sur une jambe', 'voir l\'écart entre gauche et droite', () => xLastJ(['cmju'])],
  ['react', 'gym', 56, 5, 'data-xt="dj"', 'Rebond (drop jump)', 'mesurer ta raideur au sol', () => xLastJ(['dj', 'rj105'])],
  ['broad', 'gym', 56, 4, 'data-xt="broad"', 'Saut en longueur sans élan', 'mesurer ta poussée vers l\'avant', () => xLastJ(['broad'])],
  ['acc', 'trk', 56, 3, 'data-xpf="f0"', 'Sprint 30 m filmé', 'voir ton départ et ton accélération', () => [hxT('hfv', TODAY, xfHfv)[0]?.date, xLastJ(['spr30', 'spr10']), xVidL(['depart', 'acc'])].filter(Boolean).sort().at(-1)],
  ['vmax', 'trk', 42, 3, 'data-xo="cel"', 'Passage lancé, cellule photo', 'connaître ta vraie vitesse max', () => hxT('fly', TODAY, xfFly)[0]?.date],
  ['frais', 'home', 7, 1, 'data-xo="frais"', 'Fraîcheur, 3 sauts', 'savoir si tu peux pousser', () => xLastT('frais')?.date],
  ['mob', 'home', 28, 8, 'data-xo="mbf"', 'Test de mobilité', 'voir ce qui te bloque', () => mobState()?.n >= 4 ? mobState().date : null],
  ['equi', 'home', 28, 3, 'data-xo="equi"', 'Équilibre', 'comparer tes deux jambes', () => xLastT('equi')?.date],
  ['rea', 'home', 28, 3, 'data-xo="rea"', 'Réaction', 'partir plus vite au pistolet', () => [xLastT('jeu')?.date, xLastT('react')?.date].filter(Boolean).sort().at(-1)]
];
const xLastJ = T => { const A = jumps(); return A.filter(j => T.includes(j.type) && !(+j.add > 0) && xfJump(j, A).ok).map(j => j.date).sort().at(-1); };
// La dernière vidéo de sprint d'une de ces phases.
const xVidL = P => { try { return TV.list().filter(v => vKind(v) === 'run' && P.includes(flmPh(v)) && v.d <= TODAY).map(v => v.d).sort().at(-1); } catch (e) { return undefined; } };
/* Un test de piste se fait sur un bloc déjà dans la séance, jamais en plus (v244) : la salle est pleine, il faut un couloir, des blocs et le
   téléphone. Le 30 m filmé : sur une course de 30 à 60 m, à fond, sans élan. Le passage lancé : sur les lancés. -1 : pas de bloc pour lui. */
function xBlk(id, I) { return (I || []).findIndex(it => { if (!motMain(it) || it.res || (+it.pct || 100) < 95) return false; const y = motType(it), d = Math.max(0, +it.dist || 0, ...(it.seq || [])); return id === 'vmax' ? y === 'fly' : (y === 's30' || y === 's50') && d >= 30 && d <= 60; }); }
const XTST = {tst_cmj: 'cmj', tst_cmju: 'cmju', tst_dj: 'react', tst_rj105: 'react', tst_broad: 'broad', tst_5rm: 'force', tst_hfv: 'acc', tst_sprint: 'acc'};
const xIsRace = p => !!p && /comp[ée]t(?!.*s\d)|\bopen\b|championnat|r[ée]gionaux|meeting/i.test(p.name + ' ' + (p.title || ''));
const xDay = k => k === TODAY ? 'aujourd\'hui' : k === addDays(TODAY, 1) ? 'demain' : fmtDay(k).split(' ').slice(0, 2).join(' ').toLowerCase();
const XFILM = new Set(['cmj', 'cmju', 'react']);
const xFilmIn = () => S.tset?.testFilm === 'in';
const xEnvOf = (id, env) => XFILM.has(id) && !xFilmIn() ? 'film' : env;
const xMinOf = (id, min) => XFILM.has(id) ? (xFilmIn() ? 10 : 15) : min;
// La dureté d'une séance prévue, de 0 (facile) à 8 (très dure) : charges, nombre de séries, durée, type de course.
function xHard(k, kind) {
  const p = planForK(k, kind); if (!p) return 0; if (xIsRace(p)) return 8;
  const x = p.name + ' ' + (p.title || ''), I = p.items || [], easy = /all[ée]g|court|r[ée]glage|facile|r[ée]cup|technique/i.test(x) ? 2 : 0;
  if (kind === 'track') return Math.max(1, (/lactique|endur|c[ôo]te|sp[ée]cifique/i.test(x) ? 5 : /tempo/i.test(x) ? 3 : 3) - easy);
  const n = I.reduce((a, it) => a + (+it.sets || 0), 0), pc = Math.max(0, ...I.map(it => +it.pct || 0));
  return Math.max(1, 1 + (/lourd|force|contraste|max/i.test(x) ? 2 : 0) + (pc >= 85 ? 2 : pc >= 80 ? 1 : 0) + (n >= 21 ? 2 : n >= 17 ? 1 : 0) + (estMin(p) >= 85 ? 1 : 0) - easy);
}
// La note d'un jour pour un test : la plus basse gagne. Frais, séance pas trop dure, bon type de séance, pas trop loin.
function xScore(t, k, H) {
  const day = d => Math.max(H(d, 'gym'), H(d, 'track')), i = daysBetween(TODAY, k), r = k === TODAY ? dayForm(TODAY)?.score : null;
  let s = .2 * i + .5 * day(addDays(k, -1)) + (r != null && r < 50 ? 4 : 0);
  for (const j of [1, 2]) if (crsOn(addDays(k, -j)) || xIsRace(planForK(addDays(k, -j), 'track'))) s += 4;
  if (t.env === 'film') { const g = H(k, 'gym'), p = H(k, 'track'); return s + (g || p ? 1.5 + .5 * (g + p) : 0); }
  if (t.env === 'trk') { const p = planForK(k, 'track'), x = p.name + ' ' + (p.title || ''), ok = t.id === 'vmax' ? /lanc|vitesse max/i : /d[ée]part|acc[ée]l|bloc/i; return s + (ok.test(x) ? 0 : /lanc|vitesse|d[ée]part|acc[ée]l|bloc/i.test(x) ? 2 : 7) + (/lactique|tempo|endur|c[ôo]te/i.test(x) ? 3 : 0) + .4 * H(k, 'gym'); }
  const p = planForK(k, 'gym'), g = gymPlanOf(p.id); s += H(k, 'gym');
  if (t.id === 'force') { s += (p.items || []).some(it => /hipthrust/.test(it.ex)) ? -2 : 1; if (g && GYM_EQ[g] && !gymHas(g, 'hipthrust')) s += 50; }
  return s;
}
function xPlan() {
  const race = [...Array(24)].map((_, i) => addDays(TODAY, i)).find(k => crsOn(k) || xIsRace(planForK(k, 'track'))), dr = k => race ? daysBetween(k, race) : 99;
  const sore = painNow().some(p => p.v >= 2 && /tibia|mollet|achille|cheville|pied/i.test(p.l)), back = painNow().some(p => p.v >= 2 && /dos|lomb|hanche|fess/i.test(p.l));
  const T = XPL.map(([id, e0, ev, m0, attr, n, why, f]) => { const last = f() || null, late = last ? daysBetween(last, TODAY) / ev : 3; return {id, env: xEnvOf(id, e0), ev, min: xMinOf(id, m0), attr, n, why, last, late}; }).filter(t => !(t.id === 'react' && sore) && !(t.id === 'force' && back));
  const out = {race: race && dr(TODAY) <= 2 ? race : null, sore}, hc = {}, H = (k, kind) => hc[k + kind] ??= xHard(k, kind), later = S.tset?.testLater || {}, used = new Set();
  const ask = (S.tset?.testPlan || []).filter(x => x.date >= TODAY && x.date <= addDays(TODAY, 21));
  for (const env of ['gym', 'trk', 'film', 'home']) {
    const ses = env === 'gym' || env === 'trk', kind = env === 'trk' ? 'track' : 'gym', E = T.filter(t => t.env === env && !used.has(t.id)), lastE = E.filter(t => t.ev > 7).map(t => t.last).filter(Boolean).sort().at(-1), free = lastE ? addDays(lastE, env === 'home' ? 1 : 6) : TODAY;
    const lt = E.map(t => later[t.id]).filter(Boolean).sort().at(-1) || '', open = k => k > lt;
    const days = [...Array(21)].map((_, i) => addDays(TODAY, i)).filter(k => env === 'film' ? true : env === 'home' ? trainDay(k) : planForK(k, kind) && !kindDone(k, kind) && !kindSkip(k, kind));
    const okDay = t => k => open(k) && (dr(k) > 2 || dr(k) < 0 || t.id === 'frais') && !(t.id === 'force' && dr(k) >= 0 && dr(k) <= 10) && !(env === 'trk' && xBlk(t.id, planForK(k, 'track')?.items) < 0);
    // Le meilleur jour : la note la plus basse parmi les 14 premiers jours possibles.
    const best = (t, from) => { const L = days.filter(k => k >= from && okDay(t)(k)); if (env === 'home') return L[0]; const end = L[0] && addDays(L[0], 13); return L.filter(k => k <= end).map(k => [xScore(t, k, H), k]).sort((a, b) => a[0] - b[0] || a[1].localeCompare(b[1]))[0]?.[1]; };
    // 1. Le préparateur l'a écrit dans une séance, ou dans sa liste de tests.
    let hit = null;
    if (ses) for (const k of days) { const it = (planForK(k, kind)?.items || []).map(x => XTST[x.ex]).find(Boolean), t = it && T.find(x => x.id === it); if (t && !(later[t.id] >= k)) { hit = {...t, env, k, coach: true, inPlan: true}; break; } }
    const a = ask.map(x => ({x, t: E.find(t => t.id === x.id)})).filter(y => y.t && !(y.t.last >= addDays(y.x.date, -3))).sort((p, q) => p.x.date.localeCompare(q.x.date))[0];
    if (a && (!hit || a.x.date < hit.k)) hit = {...a.t, k: days.find(k => k >= a.x.date && open(k)) || a.x.date, coach: true, why: a.x.why ? String(a.x.why).slice(0, 90) : a.t.why};
    // 2. Sinon, le plus en retard sur son rythme, dans la séance (ou le jour) la mieux placée.
    if (!hit) for (const t of E.filter(t => t.late >= .85).sort((p, q) => q.late - p.late)) { const k = best(t, t.ev <= 7 ? TODAY : free > TODAY ? free : TODAY); if (k) { hit = {...t, k}; break; } }
    out[env] = hit; if (hit) used.add(hit.id);
  }
  return out;
}
const XENV = {gym: ['lift', 'au début de ta muscu'], trk: ['run', 'dans ta séance de piste'], film: ['vid', 'hors séance'], home: ['equi', 'à la maison']};
const XES = ['gym', 'trk', 'film', 'home'];
// « au début de Pré-compét. S1 · Force » : la séance choisie, par son nom.
const xWhere = t => { const p = (t.env === 'gym' || t.env === 'trk') && planForK(t.k, t.env === 'trk' ? 'track' : 'gym'); return p ? 'dans « ' + p.name.split(' · ').slice(-1)[0] + ' »' : XENV[t.env][1]; };
// Le test placé dans cette séance (le même programme, au jour choisi), sinon rien.
function xTestOf(p) { try { const e = p?.kind === 'track' ? 'trk' : 'gym', P = xPlan(), t = P[e]; return t && !t.inPlan && !P.race && planForK(t.k, p.kind)?.id === p.id ? t : null; } catch (err) { return null; } }
const xSesCard = p => { const t = xTestOf(p); return t && !(t.env === 'trk' && xBlk(t.id, p.items) > -1) ? `<button type="button" class="card xdue" ${t.attr}>${xIc(XENV[t.env][0])}<span><small>Test, juste après l'échauffement</small><b>${esc(t.n)}</b></span><i>${t.min} min</i></button>` : ''; };
// Pendant la séance : faire le test, ou une autre fois. Le chrono de la séance ne s'arrête jamais.
function xLiveTest() {
  try {
    const L = S.live; if (!L || L.fill || (L.kind !== 'gym' && L.kind !== 'track')) return '';
    if (L.xt === undefined) { const t = xTestOf({id: L.plan, kind: L.kind}); L.xt = t ? {id: t.id, env: t.env, k: t.k} : null; saveLive(); }
    const x = L.xt && XPL.find(r => r[0] === L.xt.id); if (!x || L.xt.env === 'trk' && xBlk(x[0], liveSes().items) > -1) return '';
    const ty = {cmj: ['cmj'], cmju: ['cmju'], react: ['dj', 'rj105'], broad: ['broad'], acc: ['spr10', 'spr30']}[x[0]] || [], ok = x[7]() === TODAY || jumps().some(j => j.date === TODAY && ty.includes(j.type)), ic = xIc(XENV[L.xt.env][0]);
    if (L.xt.in) return '';
    if (ok) return `<div class="card xdue ok"><span class="xi">${TICK}</span><span><small>Test fait</small><b>${esc(x[5])}</b></span></div>`;
    if (L.xt.later) return `<div class="card xdue off">${ic}<span><small>${L.xt.to ? 'Reporté à ' + esc(xDay(L.xt.to)) : 'Reporté'}</small><b>${esc(x[5])}</b></span><button type="button" class="chip" data-xback>Le faire</button></div>`;
    return `<div class="card xlt"><div class="xdue">${ic}<span><small>Test, juste après l'échauffement</small><b>${esc(x[5])}</b></span><i>${xMinOf(x[0], x[3])} min</i></div><div class="btnrow two"><button type="button" class="btn" ${TXX[x[0]] ? `data-txadd="${x[0]}"` : x[4]}>Faire le test</button><button type="button" class="btn ghost" data-xlater>Une autre fois</button></div></div>`;
  } catch (e) { return ''; }
}
const xLiveMin = () => { try { const t = S.live?.xt, x = t && !t.later && !t.in && t.env !== 'trk' && XPL.find(r => r[0] === t.id); return x ? xMinOf(x[0], x[3]) : 0; } catch (e) { return 0; } };
async function xLater(id, on, k = TODAY) { const L = {...(S.tset?.testLater || {})}; if (on) L[id] = k > TODAY ? k : TODAY; else delete L[id]; S.tset = {...S.tset, testLater: L}; const t = XES.map(e => xPlan()[e]).find(t => t?.id === id); return [t?.k || null, () => saveTset({testLater: L})]; }
document.addEventListener('click', async e => {
  const at = q => e.target.closest?.(q), L = S.live; let b;
  if (at('[data-xlater]') && L?.xt) { const [to, save] = await xLater(L.xt.id, true, L.xt.k); L.xt.later = true; L.xt.to = to; saveLive(); paneRender(); toast(to ? 'Test reporté à ' + xDay(to) : 'Test reporté'); await save(); return; }
  if (at('[data-xback]') && L?.xt) { const [, save] = await xLater(L.xt.id, false); delete L.xt.later; delete L.xt.to; saveLive(); paneRender(); await save(); return; }
  if ((b = at('[data-xtrm]'))) { const id = XTST[b.dataset.xtrm]; if (id) { const [, save] = await xLater(id, true); await save(); } return; }
  if ((b = at('[data-xfilm]'))) { await saveTset({testFilm: b.dataset.xfilm}); }
});
function xNextCard() {
  const p = xPlan(), L = XES.map(e => p[e]).filter(Boolean).sort((a, b) => a.k.localeCompare(b.k)), m = L.find(t => t.env !== 'home') || L[0], o = L.filter(t => t !== m);
  if (p.race) { return `<article class="card xnext"><span class="eyebrow">Prochain test</span><h3>Après ta course</h3><p>Compétition ${xDay(p.race)} : garde ton énergie.</p></article>`; }
  if (!m) return `<article class="card xnext"><span class="eyebrow">Prochain test</span><h3>Tout est à jour</h3><p>Rien à tester pour l'instant.</p></article>`;
  return `<article class="card xnext"><span class="eyebrow">Prochain test</span><h3>${esc(m.n)}</h3><p>Pour ${esc(m.why)}.</p><p class="w">${esc(cap(xDay(m.k)))}, ${esc(xWhere(m))} · ${m.min} min</p>
    <button type="button" class="btn" ${m.attr}>Ouvrir le test</button>
    ${o.map(t => `<button type="button" class="xoth" ${t.attr}>${xIc(XENV[t.env][0])}<span><b>${esc(t.n)}</b><small>${esc(cap(xDay(t.k)))}, ${esc(xWhere(t))} · ${t.min} min</small></span>${ICON.chev}</button>`).join('')}
    <button type="button" class="xoth all" data-xplan><span><b>Mon rythme de tests</b></span>${ICON.chev}</button><button type="button" class="xoth all" data-xadapt><span><b>Adapter mes séances à mes tests</b></span>${ICON.chev}</button></article>`;
}
function xPlanPane() {
  openPane({title: 'Mon rythme de tests', render: () => { const p = xPlan(); return `${[['gym', 'En salle, au début de la muscu'], ['trk', 'Sur la piste, sur un bloc de ta séance'], ['film', 'Sauts filmés, hors séance'], ['home', 'À la maison, un jour d\'entraînement']].map(([e, n]) => XPL.some(x => xEnvOf(x[0], x[1]) === e) ? `<div class="sec-label">${n}</div><div class="list xlist">${XPL.filter(x => xEnvOf(x[0], x[1]) === e).map(([id, , ev, m0, attr, nm, why, f]) => { const min = xMinOf(id, m0); const l = f(), t = p[e]?.id === id ? p[e] : null, no = id === 'react' && p.sore; return `<button type="button" class="rowbtn xr nx" ${attr}><span class="xm"><b>${esc(nm)}</b><span class="meta">${no ? 'en pause : tibias ou mollets sensibles' : `${ev === 7 ? 'chaque semaine' : ev === 28 ? 'chaque mois' : ev === 35 ? 'toutes les 4 à 6' : 'toutes les ' + ev / 7 + ' semaines'} · ${min} min`}</span></span><span class="xval">${t ? `<em>${esc(xDay(t.k))}</em>` : l ? esc(xAgo(l)) : '–'}</span>${ICON.chev}</button>`; }).join('')}</div>` : '').join('')}
    <div class="sec-label">Sauts filmés, My Jump</div><div class="btnrow two">${[['out', 'Hors séance'], ['in', 'Dans la séance']].map(([v, n]) => `<button type="button" class="btn${(v === 'in') === xFilmIn() ? '' : ' ghost'}" data-xfilm="${v}" aria-pressed="${(v === 'in') === xFilmIn()}">${n}</button>`).join('')}</div>
    <div class="sec-label">La règle</div><div class="card xfilm"><table><tr><td>Peu de tests</td><td>un par lieu et par semaine, au plus</td></tr><tr><td>Séance dure</td><td>le test va dans une séance plus légère</td></tr><tr><td>Course</td><td>aucun test les 2 jours d'avant</td></tr><tr><td>Tibias</td><td>aucun rebond s'ils sont sensibles</td></tr><tr><td>Dos</td><td>le max se teste au hip thrust</td></tr></table></div>`; }});
}
// Dans Training : le test du jour, au début de la bonne séance ; celui de la maison à part.
function xDue(kind) { try { const e = kind === 'track' ? 'trk' : kind, t = xPlan()[e]; if (!t || t.k !== TODAY || xPlan().race || e === 'trk' && xBlk(t.id, planForK(TODAY, 'track')?.items) > -1) return ''; return `<button type="button" class="card xdue${e === 'home' ? ' pc6' : ''}" ${t.attr}>${xIc(XENV[e][0])}<span><small>${e === 'home' ? 'Test à la maison, hors séance' : 'Test, juste après l\'échauffement'}</small><b>${esc(t.n)}</b></span><i>${t.min} min</i></button>`; } catch (e) { return ''; } }

/* ---------- ce que les tests disent, en texte : pour le préparateur physique et le coach sprint (Claude) ---------- */
function xForCoach() {
  const L = [], Q = hxVals(), on = Q.filter(q => q.s != null && !q.est).sort((a, b) => a.s - b.s);
  L.push('Qualités physiques, notées sur 100 avec des résultats sûrs seulement : ' + Q.map(q => `${q.n} ${q.s == null ? 'pas testée' : q.s + (q.est ? ' (estimée)' : '')}`).join(' ; ') + '.');
  if (on.length > 1) L.push(`Parmi les qualités testées (${on.length} sur ${Q.length}), point faible : ${on[0].n}, point fort : ${on.at(-1).n}. Une qualité pas testée n'est ni forte ni faible.`);
  for (const q of Q) { const R = q.T.filter(t => t.r).map(t => `${t.n} ${t.r.txt}${t.r.date ? ' (' + t.r.date + ')' : ''}`); if (R.length) L.push(`- ${q.n} : ${R.join(' ; ')}`); }
  const bad = Q.flatMap(q => q.T).map(t => [t, hxDoubt(t.id)]).filter(x => x[1]).map(([t, d]) => `${t.n} ${d.txt} (${d.why})`); if (bad.length) L.push('À ne pas utiliser, résultats douteux : ' + bad.join(' ; ') + '.');
  const M = xrKnown(false).concat(xrKnown(true)).slice(0, 40).map(x => `${x.n} ${xKg(x.m.v)} kg${x.g || xrWhere(x.id, x.m) ? ' à ' + xrGymS(x.g || xrWhere(x.id, x.m)) : ''} (${x.m.ok ? 'test' : 'calculé'}${x.m.d ? ' ' + x.m.d : ''})`); if (M.length) L.push('Max par exercice et par salle : ' + M.join(' ; ') + '.');
  const xm = xmReview(); if (xm.length) L.push('Max que ses dernières séances font bouger, pas encore validés : ' + xm.map(x => `${exOf(x.id).n} ${xKg(x.old)} → ${xKg(x.v)} kg (${x.d}, ${x.s})`).join(' ; ') + '.');
  const mo = mobState(); if (mo) L.push(`Mobilité (${mo.date}) : ${mo.s} % · ` + mo.Z.map(z => `${z.n} ${mobTxt(z)} (${z.pG === z.pD ? z.pG : z.pG + ' / ' + z.pD} %)`).join(' ; ') + '.');
  const u = ['G', 'D'].map(s => jLast('cmju', s)); if (u.every(Boolean)) L.push(`CMJ une jambe : gauche ${fx(+u[0].h, 1)} cm, droite ${fx(+u[1].h, 1)} cm.`);
  const eq = xLastT('equi'), fr = xLastT('frais'), jeu = xLastT('jeu'); if (eq) L.push(`Équilibre (${eq.date}) : gauche ${fx(eq.G, 1)}°, droite ${fx(eq.D, 1)}° d'oscillation.`); if (fr) L.push(`Fraîcheur (${fr.date}) : ${fx(fr.h, 1)} cm, ${fraWord(fr).toLowerCase()}.`); if (jeu) L.push(`Réaction (${jeu.date}) : ${Math.round(jeu.med)} ms.`);
  const p = xPlan(); L.push('Prochains tests prévus par l\'appli : ' + (XES.map(e => p[e] && `${p[e].k} ${p[e].n} (id « ${p[e].id} », ${xWhere(p[e])})`).filter(Boolean).join(' ; ') || 'aucun') + '.');
  return L.join('\n');
}
const xCoachRule = 'Sers-toi de ces tests : travaille d\'abord le point faible, entretiens le point fort, corrige les écarts gauche / droite et les zones raides. Tu peux demander des tests dans le bloc json, avec un champ "tests" : [{"id":"cmj","date":"AAAA-MM-JJ","why":"…"}]. Identifiants : ' + XPL.map(x => x[0]).join(', ') + '. Peu de tests : un par lieu et par semaine au plus. Mets le test au début d\'une séance pas trop dure, jamais le lendemain d\'une grosse séance. Les sauts filmés (cmj, cmju, react) se font hors séance, un jour calme. Un test est un exercice de la séance : dans "items", {"ex":"tst_5rm","on":"hipthrust","mode":"est","reps":3} (on = l\'exercice testé ; est = max estimé, 2 ou 3 répétitions avec 1 en réserve ; max = vrai max, rare, jamais à moins de 10 jours d\'une course) ; l\'appli écrit la montée, les charges et les repos, calcule le max et demande à Oscar avant de changer ses charges. Sauts et sprints : {"ex":"tst_cmj","reps":3}, tst_cmju, tst_broad, tst_dj, tst_sprint. Le test remplace le travail lourd du même exercice ce jour-là.';
// Les séances déjà prévues, à revoir après des tests : la demande complète, à coller dans Claude (skill prepa-physique).
function xFuture() { const out = []; for (let i = 1; i <= 60; i++) { const k = addDays(TODAY, i), p = sesOf(planForK(k, 'gym')); if (p && (p.items || []).length) out.push(`${k} · salle ${p.gym || 'non notée'} · ${p.name} : ` + p.items.filter(it => it.ex !== 'warmup').map(it => `${it.ex}${it.from ? ` (à la place de ${it.from})` : ''} ${it.sets || ''}×${Array.isArray(it.reps) ? it.reps.join('/') : it.reps || ''}${it.u === 's' ? ' s' : ''}${it.pct ? ' à ' + it.pct + ' %' : it.kg ? ' à ' + it.kg + ' kg' : ''}`).join(', ')); } return out; }
function xAdapt() {
  openPane({title: 'Adapter mes séances', render: () => { const F = xFuture(); return `<div class="card otcard"><b class="ott">Tes tests changent la suite</b><ol class="otl"><li>Copie la demande : tes tests et ${F.length > 1 ? `tes ${F.length} séances` : 'ta séance'} de muscu à venir sont dedans.</li><li>Colle-la dans Claude. Ton préparateur physique revoit la suite.</li><li>Colle sa réponse ici, puis envoie-la dans le planning.</li></ol></div>
      ${F.length ? '' : '<p class="xnote">Aucune séance de muscu prévue : crée d\'abord un programme.</p>'}
      <button type="button" class="btn" data-xadcopy ${F.length ? '' : 'disabled'}>Copier la demande</button><button type="button" class="btn ghost" style="margin-top:8px" data-coachtr>Coller la réponse</button>
      <div class="sec-label">Ce que tes tests disent</div><pre class="ctctx xpre">${esc(xForCoach())}</pre>`; }});
}
document.addEventListener('click', async e => { if (!e.target.closest?.('[data-xadcopy]')) return;
  const k = CTR.notes; let txt; try { CTR.notes = 'Des tests viennent d\'être faits. Garde la logique du programme (blocs, volume, intensité, échéance) et change seulement ce que les tests justifient. Rends seulement les séances modifiées, à leur date, complètes. Dis pour chaque changement quel test le justifie.\nSéances de musculation déjà prévues :\n' + xFuture().join('\n'); txt = ctPrompt().replace(/Crée ses séances de musculation pour les \d+ prochaines semaines\./, 'Revois ses séances de musculation déjà prévues, à la lumière de ses tests.'); } finally { CTR.notes = k; }
  try { await navigator.clipboard.writeText(txt); toast('Demande copiée : colle-la dans Claude'); } catch (err) { toast('Copie impossible'); } });

/* ---------- la page ---------- */
const xLastT = (type, f) => tests().filter(t => t.type === type && (!f || f(t))).sort((a, b) => b.date.localeCompare(a.date))[0];
function xBody() {
  const sym = xLastT('sym'), G = sym ? SYM.map(([ex, n]) => { const d = +sym.res?.[ex + 'D'], g = +sym.res?.[ex + 'G']; return d && g ? {n, p: Math.abs(d - g) / Math.max(d, g) * 100} : null; }).filter(Boolean).sort((a, b) => b.p - a.p)[0] : null;
  const mob = mobState(), eq = xLastT('equi'), fr = xLastT('frais'), su = xLastT('sueur');
  return [xLine('data-xo="frais"', 'frais', 'Fraîcheur', fr ? esc(cap(xAgo(fr.date))) : '3 sauts, 30 secondes', fr ? `<b>${esc(fraWord(fr))}</b>` : ''),
    xLine('data-tsymstart', 'sym', 'Force gauche / droite', sym ? esc((G ? G.n + ' · ' : '') + xAgo(sym.date)) : 'mollets, quadriceps, ischios…', G ? `<b>${fx(G.p)} %</b>` : ''),
    xLine('data-xo="mbf"', 'mob', 'Test de mobilité', mob ? esc(cap(xAgo(mob.date))) : '10 positions faciles', mob ? `<b>${mob.s} %</b>` : ''),
    xLine('data-xo="equi"', 'equi', 'Équilibre', eq ? esc(cap(xAgo(eq.date))) : 'sur une jambe, 3 essais de 20 secondes', eq ? `<b>${fx(eq.G, 1)}° · ${fx(eq.D, 1)}°</b>` : ''),
    xLine('data-xo="sue"', 'sue', 'Eau perdue', su ? esc(cap(xAgo(su.date))) : 'pèse-toi avant et après ta séance', su ? `<b>${fx(+su.rate, 1)} L/h</b>` : '')];
}
// Tous les autres max, avec leur salle : la musculation dans Force, l'haltérophilie dans Explosivité.
function xMaxs(olym) {
  const no = olym ? [] : ['squat', 'hipthrust', xDlEx()], L = xrKnown(olym).filter(x => !no.includes(x.id));
  return `<div class="sec-label">${olym ? 'Max haltérophilie' : 'Max'}${L.length ? ` <small>${L.length} exercice${L.length > 1 ? 's' : ''}</small>` : ''}</div><div class="list xlist">${L.map(xrRow).join('')}
    <button type="button" class="addbtn" ${olym ? 'data-baroga' : 'data-rmlist'}>${olym ? 'Ouvrir ma table d\'haltérophilie' : '+ Un autre exercice'}</button></div>`;
}
function xTools() {
  const R = tests().filter(t => t.type === 'react').sort((a, b) => b.date.localeCompare(a.date))[0], fl = xLastT('fly'), g = xLastT('jeu');
  return [xLine('data-xo="cel"', 'cell', 'Cellule photo', 'chronomètre un passage tout seul', fl ? `<b>${fx(+fl.v, 2)} m/s</b>` : ''),
    xLine('data-xreact="son"', 'start', 'Départ au pistolet', 'starter et temps de réaction', R ? `<b>${rcMs(reacMed(R))}</b>` : ''),
    xLine('data-xo="pos"', 'pos', 'Position dans les blocs', 'tes angles en direct, à la caméra'),
    xLine('data-xo="mtr"', 'metro', 'Métronome', 'un bip par appui, pour la fréquence'),
    xLine('data-xo="rea"', 'jeux', 'Jeux de réaction', 'son, couleur, côté, feinte', g ? `<b>${rcMs(reaLvl(g.mode)?.v ?? g.med)}</b>` : '')];
}
/* ---------- les outils, là où on s'en sert : à la piste (Training), le matin (Recovery) ----------
   Des « function » (et un try) : ces deux-là sont appelées par sprint-lab.html, peut-être avant que la suite soit lue. */
function xPiste() {
  try {
    const live = S.live?.kind === 'track'; if (!live && ![0, 1, 2, 3, 4].some(i => planForK(addDays(TODAY, i), 'track'))) return '';
    return `<div class="xpis" role="group" aria-label="Outils de piste">${[['data-xadd="run"', 'vid', 'Filmer'], ['data-xo="cel"', 'cell', 'Cellule photo'], ['data-xreact="son"', 'start', 'Départ'], ['data-xo="pos"', 'pos', 'Blocs'], ['data-xo="mtr"', 'metro', 'Métronome']].map(([a, i, n]) => `<button type="button" ${a}>${xIc(i)}<b>${n}</b></button>`).join('')}</div>`;
  } catch (e) { return ''; }
}
function xMatin() { try { const B = xBody(); return `<div class="list xlist">${B[0]}${B[2]}</div>`; } catch (e) { return ''; } }
function vTests() {
  const nv = k => { const n = sideN(k).length; return n ? n + ' vidéo' + (n > 1 ? 's' : '') : k === 'run' ? 'Appuis, posture, vitesse' : 'Barre, posture, vitesse'; };
  return `${trfMark()}<header class="top"><div class="sub">Filmer, mesurer, progresser</div><h1>Tests</h1></header>
    <div class="sec-label">Filmer ma technique</div>
    <div class="xgrid"><div class="card xside"><button type="button" class="xbig" data-side="run"><svg viewBox="0 0 24 24" aria-hidden="true">${XIP.run}</svg><b>Sprint</b><small>${nv('run')}</small></button><button type="button" class="xgoi" data-xadd="run">${FLM_CAM}Filmer, importer</button></div>
      <div class="card xside"><button type="button" class="xbig" data-side="lift"><svg viewBox="0 0 24 24" aria-hidden="true">${XIP.lift}</svg><b>Musculation</b><small>${nv('lift')}</small></button><button type="button" class="xgoi" data-xadd="lift">${FLM_CAM}Filmer, importer</button></div></div>
    ${xNextCard()}
    <button type="button" class="card xnew" data-xnew>${xIc('star')}<span><b>Les nouveautés</b><small>${XNEWS.length} ajouts, un par un</small></span>${ICON.chev}</button>
    ${xSec('Mes qualités', xQuals())}
    ${xSec('Mon corps', xBody())}
    ${xSec('Outils de piste', xTools())}
    <div class="list xlist" style="margin-top:22px">${xLine('data-xlog', 'list', 'Tous mes résultats', 'du plus récent au plus ancien')}</div>`;
}

/* ---------- mes vidéos : la liste, ce qui revient, les progrès, comment filmer ---------- */
function xVids(k) { sidePane(k); }   // v265 : la page est dans one-chrono.js, sprint et musculation séparés

/* ---------- tous mes résultats, du plus récent au plus ancien ---------- */
// Toucher un résultat ouvre son outil : on y trouve l'historique, et le × pour effacer une mesure ratée.
const XLOGO = {fly: 'data-xo="cel"', pos: 'data-xo="pos"', mob: 'data-xo="mob"', equi: 'data-xo="equi"', frais: 'data-xo="frais"', sueur: 'data-xo="sue"', jeu: 'data-xo="rea"', react: 'data-xreact="son"', sym: 'data-tsymstart'};
function xAllRes() {
  const A = jumps(), L = [], M1 = {son: 'au son', cam: 'dans les blocs', video: 'sur une vidéo'};
  for (const j of A) if (JT[j.type] && jVal(j) > 0) L.push({d: j.date, n: JT[j.type].n + (j.side ? (j.side === 'G' ? ' · gauche' : ' · droite') : '') + (+j.add ? ' · +' + j.add + ' kg' : ''), v: jFmt(j).split(' · ')[0], f: xfJump(j, A), a: `data-xt="${j.type}"`});
  for (const t of tests()) {
    const T = t.type, o = T === '5rm' ? {n: exOf(t.ex).n + ' · ' + (t.reps || 5) + 'RM' + (t.gym ? ' · ' + xrGymS(t.gym) : ''), v: xKg(t.kg) + ' kg', f: xfRm(t), a: `data-xrm="${t.ex}${t.gym && machineEx(t.ex) ? '@' + t.gym : ''}"`} : T === 'olym' ? {n: xrName('bg' + t.n) + ' · ' + (t.reps || 1) + 'RM', v: xKg(t.kg) + ' kg', a: `data-xrm="bg${t.n}"`} : T === 'hfv' ? {n: 'Sprint 30 m, profil', v: fx(+t.vmax, 2) + ' m/s', f: xfHfv(t)} : T === 'fv' ? {n: 'Profil force-vitesse en saut', v: (r => r ? fx(r.Pmax, 1) + ' W/kg' : '–')(fvProfile(t)), f: xfFv(t)}
      : T === 'fly' ? {n: fx(+t.d) + ' m lancés, cellule photo', v: fx(+t.v, 2) + ' m/s', f: xfFly(t)} : T === 'react' ? {n: 'Réaction ' + (M1[t.mode || 'son'] || ''), v: rcMs(reacMed(t))} : T === 'jeu' ? {n: 'Jeu de réaction · ' + reaName(t.mode), v: rcMs(t.med)} : T === 'sym' ? {n: 'Force gauche / droite', v: 'fait'}
      : T === 'mob' ? {n: 'Souplesse · ' + mobName(t.k), v: MOB_T[t.k] ? mobPct(t.k, t.G, t.cG) === mobPct(t.k, t.D, t.cD) ? mobPct(t.k, t.G, t.cG) + ' %' : `${mobPct(t.k, t.G, t.cG)} % · ${mobPct(t.k, t.D, t.cD)} %` : `${fx(t.G)}° · ${fx(t.D)}°`} : T === 'equi' ? {n: 'Équilibre', v: `${fx(t.G, 1)}° · ${fx(t.D, 1)}°`} : T === 'frais' ? {n: 'Fraîcheur', v: fx(t.h, 1) + ' cm'} : T === 'pos' ? {n: 'Position dans les blocs', v: `épaules ${fx(t.sh).replace('-', '−')} %`} : T === 'sueur' ? {n: 'Eau perdue', v: fx(t.rate, 1) + ' L/h'} : null;
    if (o) L.push({d: t.date, a: XLOGO[T] || '', ...o});
  }
  for (const v of TV.list()) L.push({d: v.d, n: 'Vidéo · ' + TV.title(v), v: TV.line(v), id: v.id});
  return L.sort((a, b) => b.d.localeCompare(a.d));
}
function xLog() {
  openPane({title: 'Tous mes résultats', render: () => { const L = xAllRes(), by = {}; for (const r of L) (by[r.d.slice(0, 7)] ||= []).push(r);
    return L.length ? Object.entries(by).map(([m, R]) => `<div class="sec-label">${esc(new Date(m + '-15T12:00:00').toLocaleDateString('fr-FR', {month: 'long', year: 'numeric'}))}</div><div class="list">${R.map(r => `<${r.id ? `button type="button" data-vidplay="${esc(r.id)}"` : r.a ? `button type="button" ${r.a}` : 'div'} class="rowbtn xr nx"><span class="xm"><b>${esc(r.n)}</b><span class="meta">${esc(cap(fmtShort(r.d)))}${r.f ? ' ' + xfTag(r.f) : ''}</span></span><span class="xval"><b>${esc(r.v)}</b></span></${r.id || r.a ? 'button' : 'div'}>`).join('')}</div>`).join('') : '<div class="card" style="margin-top:14px"><p style="margin:0">Tes résultats s\'afficheront ici.</p></div>'; }});
}

/* ---------- d'où viennent les notes de la toile ---------- */
function hxSrc() {
  openPane({title: 'D\'où viennent ces notes ?', inf: 'qual', render: () => `<div class="card xrule"><p><i class="xtag ok">sûr</i> compte dans ta toile.</p><p><i class="xtag no">à confirmer</i> ne compte pas encore.</p></div>
    ${hxVals().map(q => `<div class="sec-label">${esc(q.n)}${q.s != null ? ' · ' + q.s : ''}</div><div class="list">${q.T.map(t => { const d = hxDoubt(t.id); if (!t.r && !d) return `<div class="rowbtn xr nx off"><span class="xm"><b>${esc(t.n)}</b><span class="meta">Pas encore testé</span></span></div>`;
      return (t.r ? `<div class="rowbtn xr nx"><span class="xm"><b>${esc(t.n)}</b><span class="meta">${esc(t.r.date ? cap(fmtShort(t.r.date)) : 'Course officielle')} ${t.r.est ? '<i class="xtag no">estimée</i>' : xfTag({ok: true})}</span></span><span class="xval"><b>${esc(xVal(t))}</b></span></div>` : '') + (d ? `<div class="rowbtn xr nx"><span class="xm"><b>${esc(t.n)}</b><span class="meta">${esc(cap(d.why))}</span></span><span class="xval off"><s>${esc(d.txt)}</s></span></div>` : ''); }).join('')}</div>`).join('')}
    <div class="sec-label">Ce qui rend un résultat sûr</div><div class="card xfilm"><table>
      <tr><td>Saut</td><td>filmé à 120 images/s ou plus, 2 essais proches ; ou My Jump, tapis, plateforme</td></tr><tr><td>Rebond</td><td>filmé à 240 images/s, ou une machine</td></tr>
      <tr><td>Sprint</td><td>officiel, cellules, cellule photo ou vidéo rapide ; jamais à la main</td></tr><tr><td>Max</td><td>1 à 5 répétitions</td></tr><tr><td>Tous</td><td>moins de 6 mois, valeur possible</td></tr></table></div>`});
}

/* ---------- ce qui est nouveau dans la bêta : une ligne par ajout, et un bouton pour y aller ---------- */
// Le nombre de lignes de la dernière version (en haut de la liste).
const XNEWS_N = 3;
const XNEWS = [
  ['Explique ta douleur', 'Raconte ce qui fait mal et ce qui fait du bien : l\'appli classe les pistes, puis Claude cherche la cause.', 'data-qh="douleur"'],
  ['Adapté au bon mouvement', 'Une douleur expliquée ne retire que le mouvement qui fait mal. Le reste de ta séance ne change pas.', 'data-qh="douleur"'],
  ['Tes coachs sur le téléphone', 'Les textes pour Claude marchent aussi quand un skill manque.', ''],
  ['Toi, et personne d\'autre', 'Un coureur derrière toi, même habillé pareil, n\'est plus mélangé à tes images.', 'data-side="run"'],
  ['Mois par mois', 'Ta chronophotographie du mois ou de l\'année, avec les flèches pour comparer.', 'data-side="run"'],
  ['En grand, à l\'horizontale', 'Un bouton tourne ta course. Le dos suit maintenant ta vraie courbe.', 'data-side="run"'],
  ['Ta séance à l\'horizontale', 'Pendant une séance, le bouton en haut à droite tourne la page : pratique quand tu filmes.', ''],
  ['Chaque douleur reste', 'Chaque chiffre garde son heure, avec une note si tu veux. Tu vois l\'évolution dans la journée.', 'data-qh="douleur"'],
  ['Les pistes d\'une douleur', 'Ce que ça peut être d\'après tes notes, puis Claude pour approfondir.', 'data-qh="douleur"'],
  ['Ta note d\'hier se recalcule', 'Un aliment ajouté ou une séance supprimée après coup change le pourcentage du jour.', 'data-bq="n|auj"'],
  ['Chronophotographie', 'Ta course 0 à 100 m, image par image, avec ta posture idéale en vert par-dessus.', 'data-side="run"'],
  ['Supprimer en un toucher', 'La croix suffit, et « Annuler » la remet. Plus jamais deux fois la même vidéo.', 'data-side="run"'],
  ['Toi, en entier', 'Chaque vidéo montre ton corps en action, avec la partie de course et les mètres.', 'data-side="run"'],
  ['Ma posture idéale', 'Sur ta course 0 à 100 m : en vert, la posture à viser, avec tes longueurs de jambes.', 'data-side="run"'],
  ['Que des vrais sprints', 'Marche, trot, mauvaise personne, vidéo pas fiable : retirés tout seuls, avec la raison.', 'data-side="run"'],
  ['C\'est toi ?', 'Une longue vidéo : touche les carrés où ce n\'est pas toi, ils sont retirés.', 'data-side="run"'],
  ['Importer, en deux questions', 'Envoie ta tenue, puis tes vidéos coupées ou pas : l\'appli te retrouve.', 'data-side="run"'],
  ['Tes vidéos validées', 'Regarde une vidéo, touche « Valider » : la coche reste sur son image.', 'data-side="run"'],
  ['La frise de ta saison', 'Page Séances : touche le nom de ta période.', 'data-frise'],
  ['Ta course moyenne', 'Le bonhomme fait la moyenne de tes 5 dernières vidéos.', 'data-side="run"'],
  ['Ta course en images', 'Mieux découpée, avec le 1er appui, le 2e, le 3e, gauche puis droite.', 'data-side="run"'],
  ['La ligne défile avec toi', 'Glisse : les mètres et la couleur suivent.', 'data-side="run"'],
  ['Des petits schémas', 'Un trait pour une distance, un angle dessiné, deux barres pour un temps.', 'data-side="run"'],
  ['Ta course de 0 à 100 m', 'Tes vidéos mises bout à bout. En dessous, une ligne verte ou rouge.', 'data-side="run"'],
  ['Un défaut, en un toucher', 'La vidéo s\'arrête dessus, entouré. Un bouton montre la bonne position, sur ton corps.', 'data-side="run"'],
  ['Une seule vidéo pour toute la séance', 'Touche-toi une fois : seuls tes sprints sont gardés.', 'data-side="run"'],
  ['Sprint et musculation séparés', 'Chacun sa page : vidéos, points forts, points faibles.', 'data-side="lift"'],
  ['10, 15 ou 20 m à filmer', 'Où poser le téléphone, compté en pas.', 'data-xadd="run"'],
  ['Le bonhomme suit mieux ton corps', 'Au ralenti, ta jambe gauche reste la gauche.', 'data-side="run"'],
  ['Suivi sur une seule personne', 'Quelqu\'un te croise ? Le squelette reste sur toi. Caché ou sorti de l\'image : plus personne.', 'data-xvid'],
  ['Le calcul d\'une donnée, en un toucher', 'Le petit « i » : le calcul, et sa fiabilité en %.', ''],
  ['Ta forme, avec tes sauts', '3 sauts filmés le matin : ta forme du jour est plus juste.', 'data-xo="frais"'],
  ['Moins de chiffres, plus sûrs', 'Ce qui n\'était pas prouvé a disparu.', ''],
  ['La phase trouvée toute seule', 'Envoie ta vidéo de sprint : départ, accélération ou vitesse max est déjà coché.', 'data-xvid'],
  ['Tes sauts, à l\'image près', 'L\'appli trouve le saut dans ta vidéo, tu valides chaque image.', 'data-vatest="cmj"'],
  ['Une loupe pour poser les plots', 'Reste appuyé et vise : le centre est vide.', 'data-xvid'],
  ['Ton contour en orange', 'Touche-toi sur la vidéo : tu vois qui est suivi.', 'data-xvid'],
  ['Une séance faite, tout sur une page', 'Tes séries, ton cœur et tes filières, sans autre bouton.', ''],
  ['Tes assiettes, lues plus vite', 'Un premier résultat, puis il se corrige tout seul.', 'data-xo="plate"'],
  ['Exercices enchaînés : un seul bloc', 'A1, A2, la montée en charge, puis les séries.', ''],
  ['Un échauffement qui suit ta séance', '3 à 6 exercices, choisis pour ton premier gros mouvement.', ''],
  ['Les vidéos de ta séance', 'Ouvre une séance de sprint : une vidéo par série.', ''],
  ['Une longue vidéo suffit', 'L\'appli garde seulement tes passages.', ''],
  ['Le point de la séance', 'Points forts, points faibles, et ton mot : réussi ou pas.', ''],
  ['Comparer, refait', 'Tu choisis la vidéo. Même travail, mêmes images par seconde.', ''],
  ['Ta montre dans tes séances', 'Ton cœur et tes vrais repos entre les courses.', ''],
  ['Tes filières, plus justes', 'Calculées avec les repos que ta montre a vus.', ''],
  ['Préparer ma course, en clair', 'Touche une ligne : elle t\'explique quoi faire.', 'data-xo="prp"'],
  ['Mon rituel', '1 min 30 pour faire redescendre le stress.', 'data-qh="rit"'],
  ['Ta liste de courses d\'avant-course', 'Tout pour la veille et le jour J.', 'data-xo="prp"'],
  ['Ton échauffement : 45 min', 'En séance comme en compétition.', ''],
  ['Tes 4 réserves en lignes fines', 'La barre : ce que tu as. Le trait blanc : ce que ta journée demande.', 'data-bq="n|auj"'],
  ['Ce qui change dans ton menu', 'Grammes et aliments en couleur, face au menu d\'avant.', ''],
  ['Une autre douleur, à toute heure', 'Ou celle du matin qui a monté.', 'data-qh="douleur"'],
  ['Ton objectif', 'Il se rentre dans « Préparer ma course ».', 'data-xo="prp"'],
  ['Tes 4 batteries', 'Fraîcheur, alactique, lactique, aérobie : ce que ta journée demande, et ce que tu as.', 'data-metric="effort"'],
  ['Ce que coûte une séance', 'Avant de la faire, et juste après : la même échelle que tes batteries.', ''],
  ['Petite séance le matin', 'Le soir, ta fraîcheur est presque revenue.', 'data-bq="n|auj"'],
  ['Repas pas noté', 'Tes batteries suivent ton menu, puis tes repas habituels.', ''],
  ['Le + ouvre tes questionnaires', 'Matin, soir, point du dimanche, santé mentale et douleur.', 'data-hday'],
  ['Douleur à toute heure', 'Plus de 3/10 : l\'appli te propose d\'adapter tes séances.', 'data-qh="douleur"'],
  ['Une chaussure par bloc', 'Tu la choisis sur le bloc, ses kilomètres se comptent.', ''],
  ['Tests de piste sur tes blocs', 'Rien en plus : tu filmes une course de ta séance.', ''],
  ['Ronds de Nutrition', 'Ton activité pousse l\'optimal, comme sur les calories.', ''],
  ['Sommeil et effort, en détail', 'Touche une ligne : tes 7 derniers jours, un par un.', 'data-part="reg"'],
  ['Ton bilan en 3 signes', 'Ce qui a bougé cette semaine, et 3 choses à faire.', 'data-bilan'],
  ['À ne pas oublier', 'Sous ton bilan. Rien à faire : elle disparaît.', 'data-rapall'],
  ['Préparer ta course', 'Semaine par semaine, jusqu\'au jour J.', 'data-xo="prp"'],
  ['Équipement', 'Tes chaussures et tes vélos. L\'usure se compte toute seule.', 'data-eqpall'],
  ['Filmer, bloc par bloc', 'Où poser ton téléphone. Filme ou importe pendant la séance.', 'data-xadd="run"'],
  ['Ton objectif avance', 'Tes séances ajoutent des calories. Ce que tu as mangé ne bouge plus.', ''],
  ['Des mots clairs en sprint', 'Compris tout de suite. Touche un mot pour mettre le tien.', ''],
  ['Un bloc retiré par erreur', 'Un bouton le remet dans ta séance.', ''],
  ['Vidéo de sprint plus juste', 'Toutes tes foulées servent à en mesurer une seule.', 'data-xvid'],
  ['Calories plus justes', 'Vérifiées avec ta balance et tes repas.', 'data-xo="cal"'],
  ['Assiette : deux lectures', 'Deux avis au lieu d\'un, et tes corrections comptent.', ''],
  ['Ta préparation de la semaine', 'Séances, repas et récup en un seul chiffre, sur l\'accueil.', 'data-reussite'],
  ['Tes pointes de course', 'Quand les mettre, et pour quelles courses, avant une compétition.', 'data-sp4'],
  ['Jour de course', 'Écris l\'heure de ta série : ta journée se remplit toute seule.', 'data-crslist'],
  ['Affûtage avant tes courses', 'Ta saison garde du sprint jusqu\'au grand jour.', 'data-tseason'],
  ['« Allégée » coupe des courses', 'Tu cours moins, mais aussi vite.', ''],
  ['Partager une vidéo', 'Depuis ta galerie : Partager, puis TNR Athletics.', ''],
  ['Chronos dans ta séance', 'La cellule photo remplit tes courses toute seule.', 'data-xo="cel"'],
  ['Bouger une séance', 'Dans la semaine : un autre jour, une autre heure.', ''],
  ['Assiette en plus du menu', 'Ton repas préparé reste compté. Tu peux choisir l\'inverse.', ''],
  ['Point du dimanche', 'Ta semaine part chez Claude, sa réponse réadapte tes séances.', 'data-point'],
  ['Forme du jour', 'Dans Recovery : ta montre et ton ressenti, à parts égales.', ''],
  ['Questionnaire à glisser', 'Matin et soir séparés, une question par page.', 'data-qopen="matin"'],
  ['3 ronds dans Training', 'Effort d\'hier, d\'aujourd\'hui et de demain.', ''],
  ['3 ronds dans Nutrition', 'La grande marque, c\'est ton optimal. Touche pour le détail.', ''],
  ['Séance en salle', 'Le chrono te suit : avance ou retard après chaque série.', ''],
  ['Notes du coach', 'Sous chaque exercice : la vitesse, le réglage, l\'image.', ''],
  ['Un mot par bloc de sprint', 'Un ou deux mots à garder en tête.', ''],
  ['Une salle par période', 'Dans Ma saison. Tu peux changer pour une seule séance.', 'data-tseason'],
  ['Nouveau matériel à Marcq', 'Barre hexagonale, barre au sol, fente guidée.', ''],
  ['Images de la foulée', 'Les moments clés de ton sprint, côte à côte.', 'data-xvid'],
  ['Comparer deux sprints', 'Deux vidéos calées sur la même foulée.', 'data-xvid'],
  ['Angles et mesures', 'Écrits sur la vidéo, ou posés par ton doigt.', 'data-xvid'],
  ['Tes max dans Force', 'Tous tes exercices, avec la salle et leur courbe.', 'data-xq="force"'],
  ['Max haltérophilie', 'Rangés dans Explosivité.', 'data-xq="explo"'],
  ['Max qui suivent tes séances', 'Une série plus lourde monte ton max, et tes charges suivent.', 'data-xq="force"'],
  ['Test de mobilité', '10 positions faciles, chacune avec sa petite vidéo.', 'data-xo="mbf"'],
  ['Voix coupée', 'Des bips seulement. Un bouton la rallume.', ''],
  ['Prochain test', 'Le bon test, le bon jour, au bon endroit.', 'data-xplan'],
  ['Adapter mes séances', 'Tes tests partent chez ton préparateur physique.', 'data-xadapt'],
  ['Page Tests refaite', 'Une seule page, rangée par ce que tu veux savoir.', ''],
  ['Toile plus honnête', 'Elle ne prend que les résultats sûrs, et dit pourquoi.', 'data-hxsrc'],
  ['Cellule photo', 'Le téléphone voit passer ton buste et chronomètre.', 'data-xo="cel"'],
  ['Position dans les blocs', 'Tes angles en direct, avec la correction.', 'data-xo="pos"'],
  ['Fraîcheur en 3 sauts', 'Téléphone contre la poitrine : prêt à pousser, ou pas.', 'data-xo="frais"'],
  ['Équilibre', 'Quelle jambe bouge le plus en 20 secondes.', 'data-xo="equi"'],
  ['Métronome', 'Le temps entre deux appuis : il baisse quand tu vas plus vite.', 'data-xo="mtr"'],
  ['Jeux de réaction', 'Son, couleur, vibration, côté, feinte.', 'data-xo="rea"'],
  ['Eau perdue', 'Pèse-toi avant et après : combien boire à l\'heure.', 'data-xo="sue"'],
  ['Photo de l\'assiette', 'Dans un repas : Ajouter une assiette.', ''],
  ['Raccourcis', 'Outils de piste dans Training, fraîcheur dans Recovery.', ''],
  ['Analyse vidéo', 'Sprint et muscu, points forts et points faibles.', 'data-xvid'],
  ['Tout cocher', 'Un bouton en haut de l\'échauffement, dans ta séance.', ''],
  ['Tendances déplacé', 'Dans Training, entre Exercices et Mon corps.', 'data-xtend']
];
function xNew() {
  const L = (a, k) => `<div class="list xlist"${k ? '' : ' style="margin-top:14px"'}>${a.map(([n, d, a], j) => { const i = j + k; return `<${a ? `button type="button" ${a}` : 'div'} class="rowbtn xr nw"><span class="xnb">${i + 1}</span><span class="xm"><b>${esc(n)}</b><span class="meta">${esc(d)}</span></span>${a ? `<span class="xsee">Voir</span>` : ''}</${a ? 'button' : 'div'}>`; }).join('')}</div>`;
  openPane({title: 'Les nouveautés', render: () => L(XNEWS.slice(0, XNEWS_N), 0) + '<div class="sec-label">Versions d\'avant</div>' + L(XNEWS.slice(XNEWS_N), XNEWS_N)});
}

const XO = {prp: () => { const r = crsNext(); r ? prpPane(r.d) : crsList(); }, cal: () => { const i = ONE.keys.N.indexOf('goals'); closeAllPanes(); if (i >= 0) { ONE.lm = 'N'; oneSwitch('N', i); } }, cel: () => celPane(), pos: () => posPane(), mtr: () => mtrPane(), rea: () => reaPane(), mob: () => mobPane(), mbf: () => mobFull(), equi: () => eqPane(), frais: () => fraPane(), sue: () => suePane()};
document.addEventListener('click', e => {
  const at = q => e.target.closest?.(q); let b;
  if ((b = at('[data-xadd]'))) { flmPane(b.dataset.xadd, null, null, true); return; }
  if (at('[data-xvid]')) { xVids(); return; }
  if (at('[data-xlog]')) { xLog(); return; }
  if (at('[data-xnew]')) { xNew(); return; }
  if (at('[data-hxsrc]')) { hxSrc(); return; }
  if ((b = at('[data-xq]'))) { xQual(b.dataset.xq); return; }
  if ((b = at('[data-xpf]'))) { xProf(b.dataset.xpf); return; }
  if (at('[data-xplan]')) { xPlanPane(); return; }
  if (at('[data-xadapt]')) { xAdapt(); return; }
  if ((b = at('[data-xt]'))) { xTest(b.dataset.xt); return; }
  if ((b = at('[data-xo]'))) { XO[b.dataset.xo]?.(); return; }
  if ((b = at('[data-xreact]'))) { RCT.mode = b.dataset.xreact; reactPane(); return; }
  if (at('[data-xtend]')) { closeAllPanes(); const i = ONE.keys.T.indexOf('progress'); if (i >= 0) { ONE.lm = 'T'; oneSwitch('T', i); } return; }
  if (at('[data-xgo]')) { oneTests(); return; }
  if (!XF) return;
  const keep = () => document.querySelectorAll('[data-xf]').forEach(i => { XF.v[i.dataset.xf] = i.value; });
  if (at('[data-xform]')) { XF.open = !XF.open; paneRender(); if (XF.open) document.querySelector('[data-xf]')?.focus({preventScroll: true}); return; }
  if ((b = at('[data-xfhow]'))) { keep(); XF.how = b.dataset.xfhow; paneRender(); return; }
  if ((b = at('[data-xfside]'))) { keep(); XF.side = b.dataset.xfside; paneRender(); return; }
  if (at('[data-xfsave]')) xfSave();
});
/* ---------- une seule page vidéo : tout ce qui ouvrait l'ancienne mène à la nouvelle ---------- */
vidPlayer = id => TV.open(id);
vidPane = () => { while (P.stack.length) closePane(); oneTests(); xVids(); };
/* ---------- Profil : il garde la fiche et la toile ; les tests, les vidéos et les max sont dans la page Tests ---------- */
const xProfile0 = tProfile;
tProfile = function () {
  let h = xProfile0(), a = h.indexOf('<div class="sec-label">Mes analyses vidéo</div>'), b = h.indexOf('<div class="sec-label">Mes résultats</div>');
  if (a >= 0 && b > a) h = h.slice(0, a) + h.slice(b);
  a = h.indexOf('<div class="sec-label">Mes résultats</div>');
  return a < 0 ? h : h.slice(0, a) + `<div class="stack" style="margin-top:14px"><button class="banner pbn" data-xgo><span><b>Mes tests et mes vidéos</b></span>${ICON.chev}</button></div>${typeof eqpCard === 'function' ? eqpCard() : ''}`;
};
