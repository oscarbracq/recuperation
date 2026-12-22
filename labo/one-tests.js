/* ================= Page Tests : à gauche de l'Accueil (décembre 2026) =================
   Tous les tests au même endroit, en deux onglets : « Vidéo » (analyse de course et de muscu, sauts et sprints filmés)
   et « À la main » (sauts My Jump, équilibre gauche / droite, réaction, force, chronos). Les tests eux-mêmes sont ceux
   d'avant (Profil) : ici on les range, on montre le dernier résultat, et on les ouvre. Module « X » dans go() et renderMod(). */
const XT = {tab: (() => { try { return localStorage.getItem('tnr-xtab') === 'hand' ? 'hand' : 'vid'; } catch (e) { return 'vid'; } })(), all: false};
const xAgo = d => { const n = daysBetween(d, TODAY); return n <= 0 ? 'aujourd\'hui' : n === 1 ? 'hier' : n < 7 ? 'il y a ' + n + ' jours' : n > 56 ? 'il y a ' + Math.round(n / 7) + ' sem.' : fmtShort(d); };
// Une case : le nom, le dernier résultat en gros, sa date.
const xTile = (attr, n, val, sub) => `<button type="button" class="card xt" ${attr}><span class="xn">${esc(n)}</span><b class="xv${val ? '' : ' no'}">${esc(val || 'À faire')}</b><small>${esc(sub || '')}</small></button>`;
const xGrid = L => `<div class="xgrid">${L.join('')}</div>`;
function xJ(id, attr) {
  if (id === 'cmju') { const g = jLast(id, 'G'), d = jLast(id, 'D'); return xTile(attr, JT[id].n, g && d ? `G ${fx(+g.h, 1)} · D ${fx(+d.h, 1)}` : (g || d) ? jFmt(g || d).split(' · ')[0] : '', g || d ? xAgo([g?.date, d?.date].filter(Boolean).sort().at(-1)) : JT[id].hint); }
  const l = jLast(id); return xTile(attr, JT[id].n, l ? jFmt(l).split(' · ')[0] : '', l ? xAgo(l.date) : JT[id].hint);
}
const xReact = m => tests().filter(x => x.type === 'react' && (m === 'son' ? (x.mode || 'son') === 'son' : x.mode && x.mode !== 'son')).sort((a, b) => b.date.localeCompare(a.date))[0];
const xT = (t, attr, n, val, hint) => xTile(attr, n, t ? val(t) : '', t ? xAgo(t.date) : hint);
function xVideo() {
  const L = TV.list(), seen = XT.all ? L : L.slice(0, 4), pr = TV.progress(), hf = lastTest('hfv'), spr = ['spr10', 'spr20', 'spr30', 'spr60', 's505'].map(k => jLast(k)).filter(Boolean).sort((a, b) => b.date.localeCompare(a.date))[0];
  const pts = [['run', 'Course'], ['lift', 'Musculation']].map(([k, n]) => [n, TV.points(k)]).filter(([, P]) => P.good.length || P.bad.length);
  const pl = (A, c) => A.slice(0, 4).map(o => `<button type="button" class="xpt ${c}" data-vidplay="${esc(o.id)}"><b>${esc(o.n)}</b><small>${esc(o.txt)} · vu ${o.cnt} fois</small></button>`).join('');
  return `<div class="sec-label">Analyser une vidéo</div>
    <div class="xgrid"><button type="button" class="card xbig" data-xadd="run"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2.5 4.5 13.5h6L10 21.5l8.5-11h-6Z"/></svg><b>Sprint</b><small>Vitesse, appuis, posture</small></button>
      <button type="button" class="card xbig" data-xadd="lift"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6M7 6.5v11M17 6.5v11M20 9v6M7 12h10"/></svg><b>Musculation</b><small>Vitesse de barre, posture</small></button></div>
    ${L.length ? `<div class="sec-label">Mes vidéos</div><div class="vgrid xvids">${seen.map(v => `<button type="button" class="vcard" data-vidplay="${esc(v.id)}"><span class="vth" data-vth="${esc(v.id)}"></span><b>${esc(TV.title(v))}</b><small>${esc(cap(fmtShort(v.d)) + ' · ' + TV.line(v))}</small></button>`).join('')}</div>${L.length > 4 ? `<button type="button" class="btn ghost" data-xall style="margin-top:10px">${XT.all ? 'Voir moins' : 'Voir les ' + L.length + ' vidéos'}</button>` : ''}` : ''}
    ${pr ? `<div class="sec-label">Mes progrès</div><div class="card xprog">${pr}</div>` : ''}
    ${pts.length ? `<div class="sec-label">Ce qui revient sur mes vidéos</div>${pts.map(([n, P]) => `<div class="card xpts"><span class="eyebrow">${n}</span>${P.good.length ? `<p class="xh">Points forts</p>${pl(P.good, 'ok')}` : ''}${P.bad.length ? `<p class="xh">Points faibles</p>${pl(P.bad, 'no')}` : ''}</div>`).join('')}` : ''}
    <div class="sec-label">Sauts filmés</div>
    ${xGrid(['cmj', 'abk', 'sj', 'cmju', 'dj', 'rj105', 'pogo', 'rsimod'].map(id => xJ(id, `data-ltest="${id}"`)))}
    <div class="sec-label">Vitesse et réaction, filmées</div>
    ${xGrid([xTile('data-ltest="hfv"', 'Sprint 30 m, profil', hf ? 'Fait' : '', hf ? xAgo(hf.date) : 'force et vitesse, tous les 5 m'),
      xTile('data-ltest="sprint"', 'Sprint chronométré', spr ? jFmt(spr) : '', spr ? JT[spr.type].n + ' · ' + xAgo(spr.date) : '10, 20, 30 ou 60 m'),
      xT(xReact('cam'), 'data-xreact="cam"', 'Réaction dans les blocs', t => rcMs(t.best), 'à la caméra ou sur une vidéo')])}
    <details class="card xfilm"><summary>Comment bien filmer</summary><table><tr><th></th><th>Sprint</th><th>Musculation</th></tr>
      <tr><td>Téléphone</td><td>fixe, à hauteur de hanche, à 8–12 m</td><td>fixe, de côté, à 3–4 m</td></tr>
      <tr><td>Images/s</td><td>240 (Ralenti)</td><td>30 ou 60</td></tr>
      <tr><td>Dans l'image</td><td>2 plots à 10 m</td><td>le disque entier</td></tr></table></details>`;
}
function xHand() {
  const sym = lastTest('sym'), fv = lastTest('fv'), r5 = lastTest('5rm'), ck = cmjCheck();
  const gap = sym ? SYM.map(([ex, n]) => { const d = +sym.res?.[ex + 'D'], g = +sym.res?.[ex + 'G']; return d && g ? {n, p: Math.abs(d - g) / Math.max(d, g) * 100} : null; }).filter(Boolean).sort((a, b) => b.p - a.p)[0] : null;
  const sq = rmTest('squat');
  return `${ck ? `<div class="card" style="margin-top:12px"><span class="eyebrow">Forme du jour, d'après ton CMJ</span><p class="small" style="margin:6px 0 0">${esc(ck.txt)}</p></div>` : ''}
    <div class="sec-label">Sauts</div>
    ${xGrid(['cmj', 'abk', 'sj', 'cmju', 'broad', 'triple', 'box', 'dj'].map(id => xJ(id, `data-xj="${id}"`)))}
    <div class="xgrid" style="margin-top:10px"><button type="button" class="btn ghost xb" data-tmore>Importer My Jump</button><button type="button" class="btn ghost xb" data-tjumps>Tous mes sauts</button></div>
    <div class="sec-label">Équilibre et réaction</div>
    ${xGrid([xTile('data-tsymstart', 'Équilibre gauche / droite', gap ? 'Écart ' + fx(gap.p) + ' %' : '', sym ? (gap ? gap.n + ' · ' : '') + xAgo(sym.date) : 'la force de chaque jambe'),
      xT(xReact('son'), 'data-xreact="son"', 'Réaction au son', t => rcMs(t.best), 'le téléphone donne le départ')])}
    <div class="sec-label">Force</div>
    ${xGrid([xTile('data-ltest="5rm"', 'Test 5RM', r5 ? 'Fait' : '', r5 ? xAgo(r5.date) : 'ton max sans charge maximale'),
      xTile('data-rmlist', 'Max musculation', sq?.kg ? 'Squat ' + fx(sq.kg, sq.kg % 1 ? 1 : 0) + ' kg' : '', 'tous tes max'),
      xTile('data-baroga', 'Max haltérophilie', 'Voir', 'arraché, épaulé-jeté'),
      xTile('data-ltest="fv"', 'Profil force-vitesse', fv ? 'Fait' : '', fv ? xAgo(fv.date) : 'squat jumps avec charges')])}
    <div class="sec-label">Chronos</div>
    ${xGrid(['spr10', 'spr20', 'spr30', 'spr60', 's505'].map(id => xJ(id, `data-xj="${id}"`)))}`;
}
function vTests() {
  return `${trfMark()}<header class="top"><div class="sub">Vidéo et mesures</div><h1>Tests</h1></header>
    <div class="seg xseg" role="group" aria-label="Type de test">${[['vid', 'Vidéo'], ['hand', 'À la main']].map(([k, l]) => `<button type="button" data-xtab="${k}" aria-pressed="${XT.tab === k}">${l}</button>`).join('')}</div>
    ${XT.tab === 'vid' ? xVideo() : xHand()}`;
}
/* ---------- noter un saut ou un chrono : une petite fenêtre par test (mêmes champs que « Mes max en saut ») ---------- */
function xJump(id) {
  const t = JT[id]; JF = {type: id};
  openPane({title: t.n, render: () => {
    const f = (k, lab, unit) => `<div class="row"><label for="jf-${k}">${lab}</label><span><input class="mini-in" id="jf-${k}" inputmode="decimal" style="width:80px" data-jf="${k}" value="${esc(JF[k] ?? '')}"> ${unit}</span></div>`;
    const H = jumps().filter(j => j.type === id).sort((a, b) => b.date.localeCompare(a.date)), b = id === 'cmju' ? null : jBest(id), g = jBest('cmju', 'G'), d = jBest('cmju', 'D');
    const rec = id === 'cmju' ? (g || d ? `G ${g ? fx(+g.h, 1) : '–'} · D ${d ? fx(+d.h, 1) : '–'} cm` : '') : b ? jFmt(b).split(' · ')[0] : '';
    return `<div class="card xrec"><span class="eyebrow">Mon record</span><b>${esc(rec || '–')}</b><small>${esc(t.hint)}</small></div>
      <div class="sec-label">Noter un résultat</div><div class="list">
        ${id === 'cmju' ? `<div class="row"><span class="l">Jambe</span><div class="seg" role="group">${[['G', 'Gauche'], ['D', 'Droite']].map(([v, l]) => `<button type="button" data-jside="${v}" aria-pressed="${(JF.side || 'G') === v}">${l}</button>`).join('')}</div></div>` : ''}
        ${t.m === 'h' ? f('h', 'Hauteur', 'cm') : t.m === 'rsi' ? f('h', 'Hauteur', 'cm') + f('tc', 'Temps de contact', 'ms') + f('rsi', 'Ou RSI direct', '') : t.m === 'box' ? f('box', 'Hauteur de la box', 'cm') : t.m === 'time' ? f('t', 'Temps', 's') : f('d', 'Distance', 'cm')}
        <div class="row"><label for="jf-date">Date</label><input type="date" id="jf-date" class="mini-in" data-jf="date" value="${JF.date || TODAY}"></div></div>
      <button class="btn" data-jadd style="margin-top:12px">Ajouter</button>
      ${VT[id] ? `<button class="btn ghost" data-vatest="${id}" style="margin-top:8px">Le mesurer en vidéo</button>` : ''}
      ${H.length ? `<div class="sec-label">Historique</div><div class="list">${H.slice(0, 20).map(j => `<div class="row"><span class="l">${esc(jFmt(j))}<span class="hint">${esc(fmtShort(j.date))}${j.src === 'myjump' ? ' · My Jump' : j.src === 'video' ? ' · vidéo' : ''}</span></span><button type="button" class="chip" data-jdel="${j.id}" aria-label="Supprimer">×</button></div>`).join('')}</div>` : ''}`; }});
}
document.addEventListener('click', e => {
  const at = q => e.target.closest?.(q); let b;
  if ((b = at('[data-xtab]'))) { if (XT.tab === b.dataset.xtab) return; XT.tab = b.dataset.xtab; try { localStorage.setItem('tnr-xtab', XT.tab); } catch (er) {} oneHap(5); renderMod(true); return; }
  if ((b = at('[data-xadd]'))) { TV.add(b.dataset.xadd); return; }
  if (at('[data-xall]')) { XT.all = !XT.all; renderMod(true); return; }
  if ((b = at('[data-xj]'))) { xJump(b.dataset.xj); return; }
  if ((b = at('[data-xreact]'))) { RCT.mode = b.dataset.xreact; reactPane(); return; }
  if (at('[data-xgo]')) oneTests();
});
/* ---------- une seule page vidéo : tout ce qui ouvrait l'ancienne mène à la nouvelle ---------- */
vidPlayer = id => TV.open(id);
vidPane = () => { while (P.stack.length) closePane(); XT.tab = 'vid'; oneTests(); };
/* ---------- Profil : les tests et les vidéos sont partis dans la page Tests, un bouton y mène ---------- */
const xProfile0 = tProfile;
tProfile = function () {
  let h = xProfile0(), a = h.indexOf('<div class="sec-label">Mes analyses vidéo</div>'), b = h.indexOf('<div class="sec-label">Mes résultats</div>');
  if (a >= 0 && b > a) h = h.slice(0, a) + h.slice(b);
  h = h.replace(/<button class="banner pbn" data-tjumps>.*?<\/button>/s, '');   // « Mes max en saut » est dans Tests › À la main
  a = h.indexOf('<div class="sec-label">Autres tests</div>');
  return a < 0 ? h : h.slice(0, a) + `<div class="sec-label">Mes tests</div><div class="stack"><button class="banner pbn" data-xgo><span><b>Tests et vidéos</b></span>${ICON.chev}</button></div>`;
};
