/* ================= Page Tests : à gauche de l'Accueil (bêta, décembre 2026) =================
   Une seule page, rangée par ce qu'on veut savoir (et plus par la façon de mesurer) : un conseil, filmer sa technique,
   ses 6 qualités, ses max, son corps, ses outils de piste. Chaque test n'existe qu'à un endroit ; on choisit ensuite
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
const XGO = {squat: 'data-t5start', hipthrust: 'data-t5start', dl: 'data-t5start', pmax: 'data-tfvstart', f0: 'data-thfvstart', vmax: 'data-xo="cel"', ratio: ''};
const XBEST = {force: ['data-t5start', 'Test de force, 1 à 5 répétitions'], explo: ['data-xt="cmj"', 'Saut vertical (CMJ)'], react: ['data-xt="dj"', 'Rebond (drop jump)'], acc: ['data-thfvstart', 'Sprint 30 m filmé'], vmax: ['data-xo="cel"', 'Passage lancé, cellule photo']};
function xQual(k) {
  openPane({title: HX_Q.find(q => q.k === k).n, render: () => {
    const q = hxVals().find(x => x.k === k), b = XBEST[k];
    const row = t => { const d = hxDoubt(t.id), a = t.jt ? `data-xt="${t.jt}"` : XGO[t.id];
      const sub = t.r ? `${esc(cap(xAgo(t.r.date)) || 'Officiel')} ${t.r.est ? '<i class="xtag no">estimée</i>' : xfTag({ok: true})}` : d ? esc(cap(d.why)) : 'Pas encore testé';
      return `<${a ? 'button type="button"' : 'div'} class="rowbtn xr nx" ${a || ''}><span class="xm"><b>${esc(t.n)}</b><span class="meta">${sub}</span></span><span class="xval${t.r ? '' : ' off'}">${t.r ? `<b>${esc(xVal(t))}</b>` : d ? `<s>${esc(d.txt)}</s>` : '–'}</span>${a ? ICON.chev : ''}</${a ? 'button' : 'div'}>`; };
    const more = XMORE[k].map(id => { const l = jLast(id), f = l && xfJump(l); return `<button type="button" class="rowbtn xr nx" data-xt="${id}"><span class="xm"><b>${esc(JT[id].n)}</b><span class="meta">${l ? esc(cap(xAgo(l.date))) + ' ' + xfTag(f) : esc(cap(JT[id].hint))}</span></span><span class="xval${l ? '' : ' off'}">${l ? `<b>${esc(jFmt(l).split(' · ')[0])}</b>` : '–'}</span>${ICON.chev}</button>`; });
    if (k === 'vmax' || k === 'acc') more.unshift(`<button type="button" class="rowbtn xr nx" data-vatest="sprint"><span class="xm"><b>Chrono sur une vidéo</b><span class="meta">10, 20, 30 ou 60 m, au ralenti</span></span>${ICON.chev}</button>`);
    return `<div class="card xscore">${q.s == null ? '' : `<div><b>${q.s}</b><span>/ 100</span></div>`}<p>${q.s == null ? 'Pas encore de résultat sûr : cette branche de ta toile est vide.' : q.est ? 'Estimée par ton 100 m. Un vrai test la remplace.' : `${q.n0} résultat${q.n0 > 1 ? 's' : ''} sûr${q.n0 > 1 ? 's' : ''} dans ta toile.`}</p></div>
      ${b ? `<button type="button" class="btn xbtn" ${b[0]}>${esc(b[1])}</button>` : '<p class="xnote">Rien à faire : elle suit tes courses officielles.</p>'}
      <div class="sec-label">Dans ta note</div><div class="list xlist">${q.T.map(row).join('')}</div>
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
  openPane({title: t.n, onClose: () => { XF = null; }, render: () => {
    XF ||= {id, open: false, v: {}, how: xfHow(t.m)[0][0], side: 'G'};
    const A = jumps(), H = A.filter(j => j.type === id && jVal(j) > 0 && !(+j.add > 0)).sort((a, b) => b.date.localeCompare(a.date)), ok = H.filter(j => xfJump(j, A).ok), best = [...ok].sort((a, b) => jVal(b) - jVal(a))[0], l = H[0], f = l && xfJump(l, A);
    const two = id === 'cmju' ? ['G', 'D'].map(s => H.find(j => j.side === s)) : null, gap = two?.every(Boolean) ? Math.abs(two[0].h - two[1].h) / Math.max(two[0].h, two[1].h) * 100 : null;
    const head = two ? `<div class="xtwo"><div><b>${two[0] ? fx(+two[0].h, 1) : '–'}</b><span>gauche, cm</span></div><div><b>${two[1] ? fx(+two[1].h, 1) : '–'}</b><span>droite, cm</span></div></div>${gap != null ? `<p>Écart ${fx(gap)} %${gap > 10 ? ' : au-dessus de 10 %, à travailler' : ' : c\'est équilibré'}</p>` : ''}`
      : l ? `<b class="xbigv">${esc(jFmt(l).split(' · ')[0])}</b><p>${esc(cap(xAgo(l.date)))} ${xfTag(f)}</p>${f.ok ? '' : `<p class="xwhy">${esc(cap(f.why))}.</p>`}${best && best !== l ? `<p>Record sûr : ${esc(jFmt(best).split(' · ')[0])}</p>` : ''}` : `<b class="xbigv no">Pas encore testé</b><p>${esc(cap(t.hint))}</p>`;
    const C = id === 'cmju' ? '' : xCurve([...H].reverse().slice(-12).map(j => ({d: j.date, v: xNum(j), ok: xfJump(j, A).ok})), v => t.m === 'time' ? fx(v, 2) + ' s' : t.m === 'rsi' ? fx(v, 2) : fx(v, t.m === 'h' ? 1 : 0) + ' cm');
    const fld = (k, lab, u) => `<div class="row"><label for="xf-${k}">${lab}</label><span><input class="mini-in" id="xf-${k}" inputmode="decimal" style="width:84px" data-xf="${k}" value="${esc(XF.v[k] ?? '')}"> ${u}</span></div>`;
    const how = xfHow(t.m);
    const form = XF.open ? `<div class="sec-label">Mon résultat</div><div class="list">${id === 'cmju' ? `<div class="row"><span class="l">Jambe</span><div class="seg">${[['G', 'Gauche'], ['D', 'Droite']].map(([v, n]) => `<button type="button" data-xfside="${v}" aria-pressed="${XF.side === v}">${n}</button>`).join('')}</div></div>` : ''}
        ${t.m === 'h' ? fld('h', 'Hauteur', 'cm') : t.m === 'rsi' ? fld('rsi', 'Indice (RSI)', '') + fld('h', 'Hauteur', 'cm') + fld('tc', 'Contact au sol', 'ms') : t.m === 'box' ? fld('box', 'Hauteur de la box', 'cm') : t.m === 'time' ? fld('t', 'Temps', 's') : fld('d', 'Distance', 'cm')}
        <div class="row"><label for="xf-date">Date</label><input type="date" id="xf-date" class="mini-in" style="width:150px" data-xf="date" max="${TODAY}" value="${esc(XF.v.date || TODAY)}"></div></div>
        ${how.length > 1 ? `<div class="sec-label">Mesuré avec</div><div class="seg xhow">${how.map(([v, n]) => `<button type="button" data-xfhow="${v}" aria-pressed="${XF.how === v}">${n}</button>`).join('')}</div>` : ''}
        <button type="button" class="btn" data-xfsave style="margin-top:12px">Enregistrer</button>` : '';
    return `<div class="card xlast">${head}${C}</div>
      <div class="sec-label">Faire le test</div><div class="list xlist">
        ${spr && id !== 's505' ? xLine('data-xo="cel"', 'cell', 'Cellule photo', 'le téléphone chronomètre tout seul') : ''}
        ${film ? xLine(film, 'vid', 'Filmer', spr ? 'au ralenti, tu marques départ et arrivée' : 'au ralenti, tu marques décollage et atterrissage') : ''}
        ${xLine(`data-xform aria-expanded="${XF.open}"`, 'note', 'Noter', 'un résultat mesuré ailleurs')}
        ${t.m === 'h' || t.m === 'rsi' ? xLine('data-tmore', 'imp', 'Importer My Jump', 'le fichier de l\'application') : ''}</div>
      ${form}
      ${H.length ? `<div class="sec-label">Historique</div><div class="list">${H.slice(0, 24).map(j => { const g = xfJump(j, A); return `<div class="row xhist"><span class="l"><b>${esc(jFmt(j))}</b><span class="hint">${esc(cap(fmtShort(j.date)))} · ${esc(g.why)}</span></span>${xfTag(g)}<button type="button" class="chip" data-jdel="${j.id}" aria-label="Supprimer">×</button></div>`; }).join('')}</div>` : ''}`; }});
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

/* ---------- à faire maintenant : un seul conseil, avec sa raison et le bon moment ---------- */
const xDay = k => k === TODAY ? 'aujourd\'hui' : k === addDays(TODAY, 1) ? 'demain' : fmtDay(k).split(' ').slice(0, 2).join(' ').toLowerCase();
const xWhen = kind => { for (let i = 0; i < 10; i++) { const k = addDays(TODAY, i); if (planForK(k, kind) && !kindDone(k, kind)) return k; } return null; };
function xNext() {
  const race = [0, 1, 2].map(i => addDays(TODAY, i)).find(k => { const p = planForK(k, 'track'); return p && /comp[ée]t|\bopen\b|championnat|r[ée]gionaux|meeting/i.test(p.name + ' ' + (p.title || '')); });
  if (race) return {t: 'Pas de test avant ta course', why: `Compétition ${xDay(race)} : garde ton énergie.`};
  const A = jumps(), Q = hxVals(), gym = xWhen('gym'), trk = xWhen('track');
  const at = (kd, k) => !k ? 'Bien échauffé, avant le reste.' : `Bon moment : ${xDay(k)}, au début de ${kd === 'gym' ? 'ta muscu' : 'ta séance de piste'}.`;
  const bad = A.filter(j => HX_Q.some(q => q.T.some(t => t.jt === j.type)) && !(+j.add > 0) && daysBetween(j.date, TODAY) <= 60 && !xfJump(j, A).ok && !A.some(x => x.type === j.type && x.date >= j.date && xfJump(x, A).ok)).sort((a, b) => b.date.localeCompare(a.date))[0];
  if (bad) { const s = JT[bad.type].m === 'time'; return {t: `Refaire ton test : ${JT[bad.type].n.replace(/^./, c => c.toLowerCase())}`, why: `${jFmt(bad).split(' · ')[0]}, ${xfJump(bad, A).why}.`, when: at(s ? 'track' : 'gym', s ? trk : gym), attr: `data-xt="${bad.type}"`, b: 'Ouvrir le test'}; }
  const miss = ['acc', 'explo', 'react', 'vmax', 'force'].map(k => Q.find(q => q.k === k)).find(q => q.s == null || (q.est && q.k === 'vmax'));
  if (miss) { const [attr, n] = XBEST[miss.k], s = miss.k === 'acc' || miss.k === 'vmax'; return {t: n, why: `Il remplit la branche « ${miss.n} » de ta toile.`, when: at(s ? 'track' : 'gym', s ? trk : gym), attr, b: 'Ouvrir le test'}; }
  const old = Q.filter(q => q.date && XBEST[q.k]).sort((a, b) => a.date.localeCompare(b.date))[0];
  if (old && daysBetween(old.date, TODAY) > 56) { const [attr, n] = XBEST[old.k]; return {t: n, why: `Ton dernier test date de ${Math.round(daysBetween(old.date, TODAY) / 7)} semaines.`, attr, b: 'Ouvrir le test'}; }
  return {t: 'Tout est à jour', why: 'Prochain test à la fin de ta semaine allégée.'};
}
const xNextCard = () => { const n = xNext(); return `<article class="card xnext"><span class="eyebrow">À faire</span><h3>${esc(n.t)}</h3><p>${esc(n.why)}</p>${n.when ? `<p class="w">${esc(n.when)}</p>` : ''}${n.attr ? `<button type="button" class="btn" ${n.attr}>${esc(n.b)}</button>` : ''}</article>`; };

/* ---------- la page ---------- */
const xLastT = (type, f) => tests().filter(t => t.type === type && (!f || f(t))).sort((a, b) => b.date.localeCompare(a.date))[0];
function xBody() {
  const sym = xLastT('sym'), G = sym ? SYM.map(([ex, n]) => { const d = +sym.res?.[ex + 'D'], g = +sym.res?.[ex + 'G']; return d && g ? {n, p: Math.abs(d - g) / Math.max(d, g) * 100} : null; }).filter(Boolean).sort((a, b) => b.p - a.p)[0] : null;
  const mob = ['chev', 'isch', 'hanche', 'rot'].map(k => xLastT('mob', t => t.k === k)).filter(Boolean).sort((a, b) => b.date.localeCompare(a.date))[0], eq = xLastT('equi'), fr = xLastT('frais');
  return [xLine('data-xo="frais"', 'frais', 'Fraîcheur', fr ? esc(cap(xAgo(fr.date))) : '3 sauts, 30 secondes', fr ? `<b>${esc(fraWord(fr))}</b>` : ''),
    xLine('data-tsymstart', 'sym', 'Force gauche / droite', sym ? esc((G ? G.n + ' · ' : '') + xAgo(sym.date)) : 'mollets, quadriceps, ischios…', G ? `<b>${fx(G.p)} %</b>` : ''),
    xLine('data-xo="mob"', 'mob', 'Souplesse', mob ? esc(mobName(mob.k) + ' · ' + xAgo(mob.date)) : 'cheville, ischios, hanche', mob ? `<b>${fx(mob.G)}° · ${fx(mob.D)}°</b>` : ''),
    xLine('data-xo="equi"', 'equi', 'Équilibre', eq ? esc(cap(xAgo(eq.date))) : 'sur une jambe, 20 secondes', eq ? `<b>${fx(eq.G, 1)}° · ${fx(eq.D, 1)}°</b>` : '')];
}
function xMaxs() {
  const rm = S.tset?.rm || {}, L = [['squat', 'Squat'], ['deadlift', 'Soulevé'], ['hipthrust', 'Hip thrust'], ['bench', 'Couché']].filter(([k]) => rm[k]?.kg).slice(0, 3).map(([k, n]) => n + ' ' + xKg(rm[k].kg)), o = bgData().done || {};
  return [xLine('data-rmlist', 'force', 'Max musculation', esc(L.length ? L.join(' · ') : 'à noter')), xLine('data-baroga', 'lift', 'Max haltérophilie', esc(+o[1] || +o[17] ? `Arraché ${o[1] ? xKg(o[1]) : '–'} · Épaulé-jeté ${o[17] ? xKg(o[17]) : '–'}` : 'arraché et épaulé-jeté, à noter'))];
}
function xTools() {
  const R = tests().filter(t => t.type === 'react').sort((a, b) => b.date.localeCompare(a.date))[0], fl = xLastT('fly'), g = xLastT('jeu');
  return [xLine('data-xo="cel"', 'cell', 'Cellule photo', 'chronomètre un passage tout seul', fl ? `<b>${fx(+fl.v, 2)} m/s</b>` : ''),
    xLine('data-xreact="son"', 'start', 'Départ au pistolet', 'starter et temps de réaction', R ? `<b>${rcMs(R.best)}</b>` : ''),
    xLine('data-xo="pos"', 'pos', 'Position dans les blocs', 'tes angles en direct, à la caméra'),
    xLine('data-xo="mtr"', 'metro', 'Métronome', 'un bip par appui, pour la fréquence'),
    xLine('data-xo="rea"', 'jeux', 'Jeux de réaction', 'son, couleur, côté, feinte', g ? `<b>${rcMs(g.med)}</b>` : '')];
}
/* ---------- les outils, là où on s'en sert : à la piste (Training), le matin (Recovery), autour de l'eau (Nutrition) ----------
   Des « function » (et un try) : ces trois-là sont appelées par sprint-lab.html, peut-être avant que la suite soit lue. */
function xPiste() {
  try {
    const live = S.live?.kind === 'track'; if (!live && ![0, 1, 2, 3, 4].some(i => planForK(addDays(TODAY, i), 'track'))) return '';
    return `<div class="xpis" role="group" aria-label="Outils de piste">${[['data-xo="cel"', 'cell', 'Cellule photo'], ['data-xreact="son"', 'start', 'Départ'], ['data-xo="pos"', 'pos', 'Blocs'], ['data-xo="mtr"', 'metro', 'Métronome']].map(([a, i, n]) => `<button type="button" ${a}>${xIc(i)}<b>${n}</b></button>`).join('')}</div>`;
  } catch (e) { return ''; }
}
function xMatin() { try { const B = xBody(); return `<div class="list xlist">${B[0]}${B[2]}</div>`; } catch (e) { return ''; } }
function xEau() { try { const s = xLastT('sueur'); return `<div class="list xlist">${xLine('data-xo="sue"', 'sue', 'Eau perdue', s ? esc(cap(xAgo(s.date))) : 'pèse-toi avant et après ta séance', s ? `<b>${fx(+s.rate, 1)} L/h</b>` : '')}</div>`; } catch (e) { return ''; } }
function vTests() {
  const n = TV.list().length;
  return `${trfMark()}<header class="top"><div class="sub">Filmer, mesurer, progresser</div><h1>Tests</h1></header>
    <button type="button" class="card xnew" data-xnew>${xIc('star')}<span><b>Nouveau dans la bêta</b><small>${XNEWS.length} ajouts, un par un</small></span>${ICON.chev}</button>
    ${xNextCard()}
    <div class="sec-label">Filmer ma technique</div>
    <div class="xgrid"><button type="button" class="card xbig" data-xadd="run"><svg viewBox="0 0 24 24" aria-hidden="true">${XIP.run}</svg><b>Sprint</b><small>Appuis, posture, vitesse</small></button>
      <button type="button" class="card xbig" data-xadd="lift"><svg viewBox="0 0 24 24" aria-hidden="true">${XIP.lift}</svg><b>Musculation</b><small>Barre, posture, vitesse</small></button></div>
    ${n ? `<div class="list xlist" style="margin-top:10px">${xLine('data-xvid', 'vid', 'Mes vidéos', 'points forts, points faibles, progrès', `<b>${n}</b>`)}</div>` : ''}
    ${xSec('Mes qualités', xQuals())}
    ${xSec('Mes max', xMaxs())}
    ${xSec('Mon corps', xBody())}
    ${xSec('Outils de piste', xTools())}
    <div class="list xlist" style="margin-top:22px">${xLine('data-xlog', 'list', 'Tous mes résultats', 'du plus récent au plus ancien')}</div>`;
}

/* ---------- mes vidéos : la liste, ce qui revient, les progrès, comment filmer ---------- */
function xVids() {
  openPane({title: 'Mes vidéos', render: () => {
    const L = TV.list(), seen = XT.all ? L : L.slice(0, 6), pr = TV.progress(), pts = [['run', 'Course'], ['lift', 'Musculation']].map(([k, n]) => [n, TV.points(k)]).filter(([, p]) => p.good.length || p.bad.length);
    const pl = (A, c) => A.slice(0, 4).map(o => `<button type="button" class="xpt ${c}" data-vidplay="${esc(o.id)}"><b>${esc(o.n)}</b><small>${esc(o.txt)} · vu ${o.cnt} fois</small></button>`).join('');
    return `<div class="btnrow two" style="margin-top:14px"><button type="button" class="btn" data-xadd="run">Sprint</button><button type="button" class="btn ghost" data-xadd="lift">Musculation</button></div>
      ${pts.length ? `<div class="sec-label">Ce qui revient</div>${pts.map(([n, p]) => `<div class="card xpts"><span class="eyebrow">${n}</span>${p.good.length ? `<p class="xh">Points forts</p>${pl(p.good, 'ok')}` : ''}${p.bad.length ? `<p class="xh">Points faibles</p>${pl(p.bad, 'no')}` : ''}</div>`).join('')}` : ''}
      ${pr ? `<div class="sec-label">Mes progrès</div><div class="card xprog">${pr}</div>` : ''}
      <div class="sec-label">Toutes mes vidéos</div><div class="vgrid xvids">${seen.map(v => `<button type="button" class="vcard" data-vidplay="${esc(v.id)}"><span class="vth" data-vth="${esc(v.id)}"></span><b>${esc(TV.title(v))}</b><small>${esc(cap(fmtShort(v.d)) + ' · ' + TV.line(v))}</small></button>`).join('')}</div>
      ${L.length > 6 ? `<button type="button" class="btn ghost" data-xall style="margin-top:10px">${XT.all ? 'Voir moins' : 'Voir les ' + L.length + ' vidéos'}</button>` : ''}
      <details class="card xfilm"><summary>Comment bien filmer</summary><table><tr><th></th><th>Sprint</th><th>Musculation</th></tr>
        <tr><td>Téléphone</td><td>fixe, à hauteur de hanche, à 8–12 m</td><td>fixe, de côté, à 3–4 m</td></tr>
        <tr><td>Images/s</td><td>240 (Ralenti)</td><td>30 ou 60</td></tr>
        <tr><td>Dans l'image</td><td>2 plots à 10 m</td><td>le disque entier</td></tr></table></details>`; }});
}

/* ---------- tous mes résultats, du plus récent au plus ancien ---------- */
// Toucher un résultat ouvre son outil : on y trouve l'historique, et le × pour effacer une mesure ratée.
const XLOGO = {fly: 'data-xo="cel"', pos: 'data-xo="pos"', mob: 'data-xo="mob"', equi: 'data-xo="equi"', frais: 'data-xo="frais"', sueur: 'data-xo="sue"', jeu: 'data-xo="rea"', react: 'data-xreact="son"', sym: 'data-tsymstart'};
function xAllRes() {
  const A = jumps(), L = [], M1 = {son: 'au son', cam: 'dans les blocs', video: 'sur une vidéo'};
  for (const j of A) if (JT[j.type] && jVal(j) > 0) L.push({d: j.date, n: JT[j.type].n + (j.side ? (j.side === 'G' ? ' · gauche' : ' · droite') : '') + (+j.add ? ' · +' + j.add + ' kg' : ''), v: jFmt(j).split(' · ')[0], f: xfJump(j, A), a: `data-xt="${j.type}"`});
  for (const t of tests()) {
    const T = t.type, o = T === '5rm' ? {n: exOf(t.ex).n + ' · ' + (t.reps || 5) + 'RM', v: xKg(t.kg) + ' kg', f: xfRm(t)} : T === 'hfv' ? {n: 'Sprint 30 m, profil', v: fx(+t.vmax, 2) + ' m/s', f: xfHfv(t)} : T === 'fv' ? {n: 'Profil force-vitesse en saut', v: (r => r ? fx(r.Pmax, 1) + ' W/kg' : '–')(fvProfile(t)), f: xfFv(t)}
      : T === 'fly' ? {n: fx(+t.d) + ' m lancés, cellule photo', v: fx(+t.v, 2) + ' m/s', f: xfFly(t)} : T === 'react' ? {n: 'Réaction ' + (M1[t.mode || 'son'] || ''), v: rcMs(t.best)} : T === 'jeu' ? {n: 'Jeu de réaction · ' + reaName(t.mode), v: rcMs(t.med)} : T === 'sym' ? {n: 'Force gauche / droite', v: 'fait'}
      : T === 'mob' ? {n: 'Souplesse · ' + mobName(t.k), v: `${fx(t.G)}° · ${fx(t.D)}°`} : T === 'equi' ? {n: 'Équilibre', v: `${fx(t.G, 1)}° · ${fx(t.D, 1)}°`} : T === 'frais' ? {n: 'Fraîcheur', v: fx(t.h, 1) + ' cm'} : T === 'pos' ? {n: 'Position dans les blocs', v: `épaules ${fx(t.sh).replace('-', '−')} %`} : T === 'sueur' ? {n: 'Eau perdue', v: fx(t.rate, 1) + ' L/h'} : null;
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
  openPane({title: 'D\'où viennent ces notes ?', render: () => `<div class="card xrule"><p><i class="xtag ok">sûr</i> compte dans ta toile.</p><p><i class="xtag no">à confirmer</i> ne compte pas encore.</p></div>
    ${hxVals().map(q => `<div class="sec-label">${esc(q.n)}${q.s != null ? ' · ' + q.s : ''}</div><div class="list">${q.T.map(t => { const d = hxDoubt(t.id); if (!t.r && !d) return `<div class="rowbtn xr nx off"><span class="xm"><b>${esc(t.n)}</b><span class="meta">Pas encore testé</span></span></div>`;
      return (t.r ? `<div class="rowbtn xr nx"><span class="xm"><b>${esc(t.n)}</b><span class="meta">${esc(t.r.date ? cap(fmtShort(t.r.date)) : 'Course officielle')} ${t.r.est ? '<i class="xtag no">estimée</i>' : xfTag({ok: true})}</span></span><span class="xval"><b>${esc(xVal(t))}</b></span></div>` : '') + (d ? `<div class="rowbtn xr nx"><span class="xm"><b>${esc(t.n)}</b><span class="meta">${esc(cap(d.why))}</span></span><span class="xval off"><s>${esc(d.txt)}</s></span></div>` : ''); }).join('')}</div>`).join('')}
    <div class="sec-label">Ce qui rend un résultat sûr</div><div class="card xfilm"><table>
      <tr><td>Saut</td><td>filmé à 120 images/s ou plus, 2 essais proches ; ou My Jump, tapis, plateforme</td></tr><tr><td>Rebond</td><td>filmé à 240 images/s, ou une machine</td></tr>
      <tr><td>Sprint</td><td>officiel, cellules, cellule photo ou vidéo rapide ; jamais à la main</td></tr><tr><td>Max</td><td>1 à 5 répétitions</td></tr><tr><td>Tous</td><td>moins de 6 mois, valeur possible</td></tr></table></div>`});
}

/* ---------- ce qui est nouveau dans la bêta : une ligne par ajout, et un bouton pour y aller ---------- */
const XNEWS = [
  ['Page Tests refaite', 'Une seule page, rangée par ce que tu veux savoir.', ''],
  ['Max sortis du Profil', 'Musculation et haltérophilie sont ici, dans « Mes max ».', 'data-rmlist'],
  ['Toile plus honnête', 'Elle ne prend que les résultats sûrs, et dit pourquoi.', 'data-hxsrc'],
  ['Cellule photo', 'Le téléphone voit passer ton buste et chronomètre.', 'data-xo="cel"'],
  ['Position dans les blocs', 'Tes angles en direct, et une voix qui corrige.', 'data-xo="pos"'],
  ['Fraîcheur en 3 sauts', 'Téléphone contre la poitrine : prêt à pousser, ou pas.', 'data-xo="frais"'],
  ['Souplesse', 'Cheville, ischios, hanche, à gauche et à droite.', 'data-xo="mob"'],
  ['Équilibre', 'Quelle jambe bouge le plus en 20 secondes.', 'data-xo="equi"'],
  ['Métronome', 'Un bip par appui, réglé sur ta vraie fréquence.', 'data-xo="mtr"'],
  ['Jeux de réaction', 'Son, couleur, vibration, côté, feinte.', 'data-xo="rea"'],
  ['Eau perdue', 'Pèse-toi avant et après : combien boire à l\'heure.', 'data-xo="sue"'],
  ['Raccourcis', 'Outils de piste dans Training, fraîcheur dans Recovery, eau dans Nutrition.', ''],
  ['Analyse vidéo', 'Sprint et muscu, points forts et points faibles.', 'data-xvid'],
  ['Tout cocher', 'Un bouton en haut de l\'échauffement, dans ta séance.', ''],
  ['Tendances déplacé', 'Dans Training, entre Exercices et Mon corps.', 'data-xtend']
];
function xNew() {
  openPane({title: 'Nouveau dans la bêta', render: () => `<div class="list xlist" style="margin-top:14px">${XNEWS.map(([n, d, a], i) => `<${a ? `button type="button" ${a}` : 'div'} class="rowbtn xr nw"><span class="xnb">${i + 1}</span><span class="xm"><b>${esc(n)}</b><span class="meta">${esc(d)}</span></span>${a ? `<span class="xsee">Voir</span>` : ''}</${a ? 'button' : 'div'}>`).join('')}</div>`});
}

const XO = {cel: () => celPane(), pos: () => posPane(), mtr: () => mtrPane(), rea: () => reaPane(), mob: () => mobPane(), equi: () => eqPane(), frais: () => fraPane(), sue: () => suePane()};
document.addEventListener('click', e => {
  const at = q => e.target.closest?.(q); let b;
  if ((b = at('[data-xadd]'))) { TV.add(b.dataset.xadd); return; }
  if (at('[data-xall]')) { XT.all = !XT.all; paneRender(); return; }
  if (at('[data-xvid]')) { xVids(); return; }
  if (at('[data-xlog]')) { xLog(); return; }
  if (at('[data-xnew]')) { xNew(); return; }
  if (at('[data-hxsrc]')) { hxSrc(); return; }
  if ((b = at('[data-xq]'))) { xQual(b.dataset.xq); return; }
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
  return a < 0 ? h : h.slice(0, a) + `<div class="stack" style="margin-top:14px"><button class="banner pbn" data-xgo><span><b>Mes tests, mes max, mes vidéos</b></span>${ICON.chev}</button></div>`;
};
