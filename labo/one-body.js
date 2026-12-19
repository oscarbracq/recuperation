/* ================= Le corps anatomique en 3 couches, dans Training, Recovery et Nutrition =================
   · Training · Mon corps : les vrais muscles, colorés par leur charge. Un bouton en haut : Superficiels ou Profonds
     (Profonds = les muscles du milieu et les plus profonds ; les superficiels restent en ombre pour garder les repères).
     1re touche : le groupe (ex. Ischio-jambiers) ; 2e touche sur le même groupe : le muscle précis (ex. Semi-tendineux).
   · Recovery (douleurs) : le même corps, muscles grisés ; on touche toujours les mêmes endroits qu'avant (les zones
     de douleur ne sont pas toutes des muscles : genou, cheville, dos…).
   · Nutrition · Mon corps : le même corps en simple forme, avec les taches de couleur des segments ; masse musculaire
     à gauche, masse grasse à droite. */
// Le muscle du corps → le muscle suivi par l'appli (charge, limites).
function b3Key(g, sub) {
  const t = String(sub).toLowerCase(), R = [[/fibulaire/, 'pero'], [/pédieux|abducteur de l'hallux|abducteur du petit orteil/, 'foot'], [/dentelé/, 'serr'], [/moyen fessier|petit fessier/, 'gmed'], [/piriforme|jumeaux et obt|obturateur|carré fémoral/, 'piri'], [/soléaire|tibial postérieur|long fléchisseur de|long fléchisseur des orteils/, 'soleus'],
    [/transverse/, 'transv'], [/carré des lombes/, 'ql'], [/psoas|iliaque/, 'psoas'], [/tibial antérieur|extenseur.*(orteils|hallux)/, 'tib'], [/sus-épineux|infra-épineux|petit rond|sous-scapulaire/, 'rotat'],
    [/rhombo|élévateur/, 'rhomb'], [/oblique/, 'obl'], [/grand droit|bas-ventre/, 'abs'], [/érecteur|multifide|épineux de la tête|splénius/, 'erect'], [/trapèze/, 'traps'], [/grand dorsal|grand rond/, 'lats'],
    [/deltoïde/, 'shoul'], [/pectoral|subclavier/, 'pecs'], [/^biceps$|brachial|coraco/, 'bi'], [/triceps/, 'tri'], [/biceps fémoral|semi-|ischio/, 'hams'], [/jumeau|poplité/, 'calves'],
    [/fléchisseur|extenseur|brachio-radial|pronateur|supinateur|abducteur du pouce/, 'forearm'], [/vaste|droit fémoral/, 'quads'], [/adducteur|gracile|pectiné/, 'adduct'], [/grand fessier/, 'glutes']];
  for (const [re, k] of R) if (re.test(t)) return k;
  return {pecs: 'pecs', delts: 'shoul', traps: 'traps', lats: 'lats', lowb: 'erect', biceps: 'bi', triceps: 'tri', fore: 'forearm', abs: 'abs', obl: 'obl', glutes: 'glutes', quads: 'quads', add: 'adduct',
    hams: 'hams', calves: 'calves', tib: 'tib', rot: 'rotat', rhomb: 'rhomb', arm: 'bi', hip: 'psoas', hiprot: 'piri', pero: 'pero', foot: 'foot'}[g] || null;
}
const B3VB = {front: [94, 84, 540, 1268], back: [813.5, 84, 540, 1268]};
// Les couleurs du corps : sombres en mode sombre, claires en mode clair (le corps n'est plus noir sur fond blanc).
const b3Light = () => { const t = document.documentElement.dataset.theme; return t === 'light' || (!t && matchMedia('(prefers-color-scheme: light)').matches); };
const B3_DARK = {skin: '#2f3036', ghost: '#25262b', line: '#141416', oline: '#6a6d78', obg: '#1a1b20', hair: '#26272d', none: '#3a3b42', zero: '#4a4d57'};
const B3_LIGHT = {skin: '#d5d7dd', ghost: '#e3e5ea', line: '#f7f8fa', oline: '#a4a8b3', obg: '#eceef2', hair: '#b4b8c2', none: '#c3c6ce', zero: '#b3b7c1'};
const B3C = new Proxy({}, {get: (o, k) => (b3Light() ? B3_LIGHT : B3_DARK)[k]});
// Le thème change : la page se redessine avec les bonnes couleurs.
new MutationObserver(() => { try { renderMod(true); } catch (e) {} }).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
matchMedia('(prefers-color-scheme: light)').addEventListener?.('change', () => { try { renderMod(true); } catch (e) {} });
// Le corps dessiné, en coordonnées d'origine. paint(key, sub) → {fill, cls} pour chaque muscle ; layer : 'm' (superficiels), 'deep' (moyens et profonds), 'shape' (la forme seule).
function b3Inner(view, layer, paint) {
  const B = B3D[view], mir = `transform="translate(${2 * B.cx} 0) scale(-1 1)"`, hd = `transform="translate(${B.dx} 0)"`, nm = view === 'front' ? ['droit', 'gauche'] : ['gauche', 'droit'];
  const all = [...B.s, ...B.m.map(x => x[2])].map(d => `<path d="${d}"/>`).join(''), head = B.c.map(d => `<path d="${d}"/>`).join('');
  // La main : paume, doigts et pouce sont des formes qui se chevauchent ; on la dessine d'un seul bloc, sans trait dedans.
  const skin = [...B.s, B.x[1]].map(d => `<path d="${d}" fill="${B3C.skin}"/>`).join('') + `<path d="${B.x[0]}" fill="${B3C.skin}" stroke="${B3C.skin}" stroke-width="1"/>`;
  // 'sil' : la silhouette seule (Recovery, Nutrition) ; 'outline' : la silhouette avec le tour de chaque muscle superficiel
  // (sous les muscles profonds de Training).
  const outline = lines => { const ln = B3C.oline, bg = B3C.obg, parts = [...B.s, ...B.x, ...B.m.map(x => x[2])].map(d => `<path d="${d}"/>`).join('');
    const both = x => `${x}<g ${mir}>${x}</g><g ${hd}>${head}</g>`, L = [...B.s, B.x[1], ...B.m.map(x => x[2])].map(d => `<path d="${d}"/>`).join('');
    return `<g stroke-linejoin="round"><g fill="${ln}" stroke="${ln}" stroke-width="28">${both(parts)}</g><g fill="${bg}" stroke="${bg}" stroke-width="20">${both(parts)}</g><rect x="${B.cx - 14}" y="300" width="28" height="470" fill="${bg}"/>
      ${lines ? `<g fill="none" stroke="${ln}" stroke-opacity=".45" stroke-width="2.6">${L}<g ${mir}>${L}</g></g>${B.hair ? `<path ${hd} d="${B.hair}" fill="none" stroke="${ln}" stroke-opacity=".45" stroke-width="2.6"/>` : ''}` : ''}</g>`; };
  // La silhouette de Recovery et Nutrition : un seul contour lissé autour de tout le corps (tracé une fois, gardé dans B3D),
  // sans creux aux épaules, aux coudes ni aux hanches, et sans trou aux genoux ; dedans, c'est vide.
  if (layer === 'sil') return B.sil ? `<path d="${B.sil}" fill="${B3C.obg}" stroke="${B3C.oline}" stroke-width="5" stroke-linejoin="round"/>` : outline(false);
  if (layer === 'outline') return outline(true);
  const mus = (list, k) => list.map(([g, sub, d]) => { const key = b3Key(g, sub), p = paint ? paint(key, sub, g) : null;
    return `<path d="${d}" class="m3${p?.cls ? ' ' + p.cls : ''}" ${key ? `data-mz3="${key}"` : ''} data-sub="${esc(sub)}" data-side="${nm[k]}" fill="${p?.fill || B3C.skin}"/>`; }).join('');
  // Profonds : les muscles superficiels ne sont plus qu'un contour, les muscles profonds en couleur par-dessus.
  // Les muscles du cou (et l'élévateur de la scapula, qui part du cou) sont resserrés vers le milieu pour tenir dans le cou,
  // et tous les muscles profonds restent dans la silhouette : rien ne dépasse du corps.
  if (layer === 'deep') {
    const nk = x => x[0] === 'neck' || /Élévateur/.test(x[1]), L = [...B.i, ...B.d], A = L.filter(x => !nk(x)), N = L.filter(nk);
    // … et ils commencent sous le crâne (pas dans la tête).
    const sq = `transform="translate(${B.cx} 0) scale(.74 1) translate(${-B.cx} 0)"`, side = k => mus(A, k) + `<g ${sq} clip-path="url(#nclip-${view})">${mus(N, k)}</g>`;
    const clip = B.sil ? `<defs><clipPath id="dclip-${view}"><path d="${B.sil}"/></clipPath><clipPath id="nclip-${view}"><rect x="0" y="238" width="4000" height="2000"/></clipPath></defs>` : '';
    return outline(true) + clip + `<g stroke="${B3C.line}" stroke-width="3.2" stroke-linejoin="round">${side(0)}<g ${mir}>${side(1)}</g></g>`;
  }
  const half = k => layer === 'shape' ? skin + B.m.map(x => `<path d="${x[2]}" fill="${B3C.skin}"/>`).join('') : skin + mus(B.m, k);
  const top = B.hair ? `<g ${hd}><g fill="${B3C.skin}" stroke="${B3C.skin}">${head}</g><path d="${B.hair}" fill="${B3C.hair}" stroke="${B3C.line}" stroke-width="3"/></g>` : `<g ${hd} fill="${B3C.skin}">${head}</g>`;
  return `<g stroke="${B3C.line}" stroke-width="3.2" stroke-linejoin="round"><g fill="${B3C.skin}" stroke="${B3C.skin}" stroke-width="12">${all}<g ${mir}>${all}</g><g ${hd}>${head}</g></g>${top}${half(0)}<g ${mir}>${half(1)}</g></g>`;
}
function b3Svg(view, layer, paint, cls = '') {
  return `<svg class="b3 ${cls}" viewBox="0 0 200 392" role="img" aria-label="${view === 'front' ? 'Face' : 'Dos'}">${b3In200(view, layer, paint)}</svg>`;
}
// Le même corps posé dans l'ancien repère 200 × 392 (là où étaient placées les zones de douleur et les taches des segments).
const B3FIT = {front: null, back: null};
function b3Fit(view) {
  if (B3FIT[view]) return B3FIT[view];
  // La silhouette d'origine : de la tête (y 6) aux pieds (y 383), centrée sur x 100 ; on cale le nouveau corps sur la même hauteur.
  const B = B3D[view], top = 96, bot = 1341, s = (383 - 6) / (bot - top), cx = B.cx;
  return (B3FIT[view] = `translate(${100 - cx * s} ${6 - top * s}) scale(${s})`);
}
const b3In200 = (view, layer, paint) => `<g transform="${b3Fit(view)}">${b3Inner(view, layer, paint)}</g>`;

/* ---------- Training · Mon corps ---------- */
const MZONE_C = {good: '#30D158', mid: '#FFD60A', bad: '#FF453A'};
musFigure = function (view, per, sel) {
  const lay = S.mlay === 'deep' ? 'deep' : 'm', sub = S.msub || '';
  const paint = key => { if (!key || !per[key]) return {fill: B3C.none}; const x = per[key];
    const f = x.load ? MZONE_C[musZone(x.pct)] : B3C.zero, on = sel === key && (!sub || true);
    return {fill: f, cls: sel ? (on ? 'on' : 'off') : (x.load ? '' : 'idle')}; };
  let svg = b3Svg(view, lay, paint, sel ? 'dim' : '');
  if (sel && sub) svg = svg.replace(/class="m3 on"([^>]*data-sub="([^"]*)")/g, (m, rest, sb) => sb === sub ? `class="m3 on pick"${rest}` : `class="m3 on soft"${rest}`);
  return `<figure style="margin:0">${svg}<figcaption>${view === 'front' ? 'Face' : 'Dos'}</figcaption></figure>`;
};
const oneBodyCard1 = bodyCard;
bodyCard = () => {
  let h = oneBodyCard1(); if (!h) return h;
  const lay = S.mlay === 'deep' ? 'deep' : 'm';
  const sw = `<div class="seg b3seg" role="group" aria-label="Couche">${[['m', 'Superficiels'], ['deep', 'Profonds']].map(([v, l]) => `<button type="button" data-mlay="${v}" aria-pressed="${lay === v}">${l}</button>`).join('')}</div>`;
  h = h.includes('<div class="mlegend">') ? h.replace('<div class="mlegend">', sw + '<div class="mlegend">') : h.replace(/(<div class="mbody">[\s\S]*?<\/figure><\/div>)/, '$1' + sw);
  // Le muscle précis touché, au-dessus du groupe.
  if (S.msel && S.msub) h = h.replace(`<b>${esc(MUSI[S.msel].n)}</b>`, `<b>${esc(S.msub)}</b> · ${esc(MUSI[S.msel].n)}`);
  return h;
};
document.addEventListener('click', e => {
  const l = e.target.closest('[data-mlay]'); if (l) { S.mlay = l.dataset.mlay; S.msub = ''; renderMod(true); return; }
  const m = e.target.closest('svg.b3 [data-mz3]'); if (!m || !m.closest('#t-view, .tab-ghost')) return;
  e.stopPropagation();
  // 1re touche : le groupe ; 2e touche sur le même groupe : le muscle précis ; encore : le groupe ; ailleurs : on ferme.
  const k = m.dataset.mz3, sub = m.dataset.sub;
  if (S.msel === k && S.msub !== sub) S.msub = sub; else if (S.msel === k && S.msub === sub) S.msub = ''; else { S.msel = k; S.msub = ''; }
  renderMod(true);
}, true);
document.addEventListener('click', e => { if (S.mod === 'T' && S.msel && e.target.closest('.mbody') && !e.target.closest('[data-mz3]')) { S.msel = null; S.msub = ''; renderMod(true); } });

/* ---------- Recovery : douleurs ---------- */
// Le corps grisé sous les zones qu'on touche (les mêmes qu'avant : tendons, articulations, dos…).
// L'ancienne silhouette fine est remplacée partout par le contour du même corps (et la découpe des taches suit ce corps).
const B3CLIP = {};
function b3Clip(view) {
  if (B3CLIP[view]) return B3CLIP[view];
  const B = B3D[view], fit = b3Fit(view), mir = `translate(${2 * B.cx} 0) scale(-1 1)`, hd = `translate(${B.dx} 0)`;
  const P = (d, t = '') => `<path transform="${fit}${t ? ' ' + t : ''}" d="${d}"/>`, parts = [...B.s, ...B.x, ...B.m.map(x => x[2])];
  if (B.sil) return (B3CLIP[view] = P(B.sil));
  return (B3CLIP[view] = parts.map(d => P(d) + P(d, mir)).join('') + B.c.map(d => P(d, hd)).join(''));
}
silBase = function (view, u = '') {
  return `<defs><filter id="soft${u}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4"/></filter><clipPath id="silc${u}">${b3Clip(view)}</clipPath></defs>${b3In200(view, 'sil')}`;
};

/* ---------- Nutrition · Mon corps : masse musculaire à gauche, masse grasse à droite ---------- */
// Chaque segment : la moyenne de la période choisie (ou la pesée du jour), et l'écart avec la moyenne de la période d'avant
// (7 jours → les 7 jours d'avant, 30 jours → les 30 jours d'avant…). Plus = vert, moins = rouge. Le total suit bodyPer,
// la même règle que Tendances.
// Kilos ou pourcentage du poids du corps (bouton en haut, sous la période, à la place d'un vide : le corps reste au même niveau
// que dans Training et Recovery).
// Une seule unité pour Tendances et Mon corps : S.nunit, gardée aussi dans le téléphone.
const nUnit = () => { if (S.nunit === 'pct' || S.nunit === 'kg') return S.nunit; try { return localStorage.getItem('tnr-nunit') === 'pct' ? 'pct' : 'kg'; } catch (e) { return 'kg'; } };
try { if (!S.nunit) S.nunit = nUnit(); } catch (e) {}
document.addEventListener('click', e => { const b = e.target.closest('[data-nunit]'); if (!b) return; try { localStorage.setItem('tnr-nunit', b.dataset.nunit); } catch (err) {} renderMod(true); });
fBody = function () {
  const P = periodOf(S.gran, S.off), day = S.gran === 'day', U = nUnit();
  const head = `<header class="top tophead"><div><div class="sub">Segment par segment · ta Withings Body Scan</div><h1>Mon corps</h1></div></header>${granSeg()}<div class="card" style="margin-top:10px;padding:8px 12px">${periodNav(P)}</div>
    <div class="seg" role="group" aria-label="Unité">${[['kg', 'Kilos'], ['pct', '% du poids']].map(([v, l]) => `<button type="button" data-nunit="${v}" aria-pressed="${U === v}">${l}</button>`).join('')}</div>`;
  const span = (A, m) => { const r = []; for (let k = A.from; k <= A.to && k <= TODAY; k = addDays(k, 1)) { const sg = W(k, 'seg'); if (sg?.[m]) r.push({k, sg: sg[m], w: W(k, 'weight')}); } return r; };
  const before = m => { if (P.all) return [];
    if (day) { for (let k = addDays(P.from, -1), n = 0; n < 120; k = addDays(k, -1), n++) { const sg = W(k, 'seg'); if (sg?.[m]) return [{k, sg: sg[m], w: W(k, 'weight')}]; } return []; }
    return span(periodOf(S.gran, S.off + 1), m); };
  const D = {mm: span(P, 'mm'), fm: span(P, 'fm')};
  if (!D.mm.length && !D.fm.length) { const any = Object.values(S.w || {}).some(d => d?.seg);
    // Une pesée sans segments (la Body Scan ne les donne pas à chaque fois) : les totaux restent visibles, les mêmes que dans Tendances.
    const pu = U === 'pct', tm = bodyPer(pu ? VAL.musPct : VAL.muscle, P), tf = bodyPer(pu ? VAL.fat : VAL.fatKgV, P), uu = pu ? ' %' : ' kg';
    const sg1 = d => d == null ? '' : ` <small class="${d >= 0 ? 'up' : 'down'}">${d >= 0 ? '+' : '−'}${fx(Math.abs(d), 1)}</small>`;
    if (tm.v != null || tf.v != null) return head + `<div class="card" style="margin-top:12px"><span class="eyebrow">${day ? 'Pesée du jour' : 'Composition · ' + esc(P.title.toLowerCase())}</span>
      <div class="stats" style="margin-top:10px"><div><b>${tm.v == null ? '–' : fx(tm.v, 1) + uu}${sg1(tm.d)}</b><span>masse musculaire</span></div><div><b>${tf.v == null ? '–' : fx(tf.v, 1) + uu}${sg1(tf.d)}</b><span>masse grasse</span></div></div>
      <p class="small muted" style="margin:8px 2px 0">Pas de segments sur cette pesée, seulement les totaux.</p><p class="small muted" style="margin:2px 2px 0">${bodyRule()}</p></div>`;
    return head + `<div class="card empty" style="margin-top:12px"><b>${any ? 'Pas de pesée sur cette période' : 'Tes segments arrivent avec la prochaine pesée'}</b>${any ? 'Change de période, ou monte sur ta balance demain matin.' : 'Ta Body Scan mesure la masse grasse et la masse musculaire de chaque bras, de chaque jambe et du tronc.'}</div>`; }
  // Une valeur : en kilos, ou en % du poids du corps de la même pesée (moyenne de la période).
  const pick = (d, id) => { const v = d.sg[id]; if (v == null) return null; if (U !== 'pct') return v; return d.w ? v / d.w * 100 : null; };
  const avg = (days, id) => { if (!days.length) return null; if (day) return pick(days.at(-1), id); const v = days.map(d => pick(d, id)).filter(x => x != null); return v.length ? mean(v) : null; };
  const u = U === 'pct' ? ' %' : ' kg', dec = U === 'pct' ? 1 : 2;
  const sign = d => d == null ? '' : Math.abs(d) < .005 ? '±0' : (d > 0 ? '+' : '−') + fx(Math.abs(d), dec);
  const tone = d => d == null || Math.abs(d) < .005 ? '#8e8e93' : d > 0 ? '#30D158' : '#FF453A';
  // Le total s'écrit comme dans Tendances (une décimale), pour lire exactement les mêmes chiffres.
  const sign1 = d => d == null ? '' : (d >= 0 ? '+' : '−') + fx(Math.abs(d), 1);
  const one = m => { const days = D[m], [lab, col] = SEGM[m]; if (!days.length) return null;
    const prev = before(m), last = days.at(-1);
    const V = Object.fromEntries(SEGS.map(([id]) => [id, avg(days, id)])), sgTot = Object.values(V).reduce((a, x) => a + (x || 0), 0);
    const delta = id => { const a = avg(prev, id); return a != null && V[id] != null ? V[id] - a : null; };
    // Le total : la même règle et les mêmes pesées que Tendances (bodyPer), y compris les pesées sans segments.
    const T = bodyPer(m === 'mm' ? (U === 'pct' ? VAL.musPct : VAL.muscle) : (U === 'pct' ? VAL.fat : VAL.fatKgV), P), tot = T.v ?? sgTot, dTot = T.v != null ? T.d : null;
    // Densité : la part du segment dans le total, comparée à sa part habituelle. Pâle en dessous, pleine couleur au-dessus.
    const dens = id => V[id] == null || !sgTot ? null : V[id] / sgTot / SEG_REF[id];
    const ell = SEGS.map(([id, n, cx, cy, rx, ry]) => { const d = dens(id); if (d == null) return ''; const t = clamp((d - .86) / .28, 0, 1);
      return `<ellipse cx="${cx}" cy="${cy}" rx="${rx + 4 + t * 3}" ry="${ry + t * 4}" fill="${col}" opacity="${(.05 + Math.pow(t, 1.25) * .95).toFixed(2)}" filter="url(#soft${m}n)"/>`; }).join('');
    return {m, lab, col, tot, V, delta, days, last, prev, dTot, n: T.n || days.length,
      fig: `<div><div class="lab" style="color:${col}">${m === 'mm' ? 'MASSE MUSCULAIRE' : 'MASSE GRASSE'}</div><svg viewBox="0 0 200 392" role="img" aria-label="${lab}"><defs><filter id="soft${m}n" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="4.5"/></filter><mask id="mk${m}n"><g fill="#fff" stroke="#fff" stroke-width="2" stroke-linejoin="round">${b3Clip('front')}</g></mask></defs>${b3In200('front', 'sil')}<g mask="url(#mk${m}n)" pointer-events="none">${ell}</g></svg>
        <b class="num" style="display:block;margin-top:4px">${fx(tot, 1)}${u}${dTot != null ? ` <small style="color:${tone(dTot)};font-weight:600">${sign1(dTot)}</small>` : ''}</b></div>`};
  };
  const A = one('mm'), B = one('fm');
  const block = X => X ? `<div class="card pc6"><div class="chead" style="margin-bottom:6px"><span class="eyebrow" style="color:${X.col}">${X.lab} · ${day ? esc(cap(fmtShort(X.last.k))) : 'moyenne de ' + X.n + ' pesée' + (X.n > 1 ? 's' : '')}</span><b class="num nowrap">${fx(X.tot, 1)}${u}</b></div>
    <div class="segl3">${SEGS.map(([id, n]) => { if (X.V[id] == null) return ''; const d = X.delta(id);
      return `<button type="button" class="row" data-segjump="${id}" data-segm="${X.m}"><span class="l">${n}</span><b class="num">${fx(X.V[id], dec)}${u}${d != null ? ` <small style="color:${tone(d)}">${sign(d)}</small>` : ''}</b>${ICON.chev}</button>`; }).join('')}</div>
    <p class="small muted" style="margin:8px 2px 0">${bodyRule()}</p></div>` : '';
  const leg = X => X ? `<div class="segleg"><span>moins dense</span><i style="background:linear-gradient(90deg,${X.col}14,${X.col})"></i><span>plus dense</span></div>` : '';
  const sym = (a, b) => a && b ? Math.abs(a - b) / ((a + b) / 2) * 100 : null;
  const sA = A && sym(A.V.ra, A.V.la), sL = A && sym(A.V.rl, A.V.ll);
  return head + `<div class="stack" style="margin-top:12px">
    <div class="card pc6"><span class="eyebrow">Composition · ${day ? esc(cap(fmtShort((A || B).last.k))) : esc(P.title.toLowerCase())}</span>
      <div class="one-2body b3n">${A ? A.fig : '<div></div>'}${B ? B.fig : '<div></div>'}</div>
      <div class="segleg2">${leg(A)}${leg(B)}</div>
      <p class="small muted" style="margin:8px 0 0">Couleur : la part de chaque segment dans ton total, comparée à la part habituelle de ce segment. Écart gauche / droite (muscle) : bras ${sA != null ? fx(sA, 1) + ' %' : '–'}, jambes ${sL != null ? fx(sL, 1) + ' %' : '–'}.</p></div>
    ${block(A)}${block(B)}</div>`;
};
// Toucher un segment (bras droit, tronc…) dans un des deux blocs : sa courbe, pour la bonne mesure.
document.addEventListener('click', e => { const b = e.target.closest('[data-segm]'); if (b) S.nseg = b.dataset.segm; }, true);
