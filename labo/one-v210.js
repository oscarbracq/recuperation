/* ================= v210 : chasse aux bugs du 7 décembre 2026 ================= */

// 1) Un chiffre et son unité ne se séparent jamais en fin de ligne : « 23 h 15 », « 2 580 kcal », « 149 bpm », « 2 min ».
//    L'espace entre les deux devient une espace insécable, dans tout texte affiché (et dans la version anglaise :
//    le texte traduit garde sa version française d'origine, rien ne se mélange).
(function oneGlue() {
  const U = '(?:h|min|s|ms|%|kg|g|mg|µg|L|cl|ml|km|m|cm|mm|bpm|kcal|kJ|pts?|séries?|rép\\.?|reps?|jours?|j|soirs?|nuits?|matins?|séances?|sem\\.?|semaines?|mois|ans?|fois|°C|°|×)';
  const NUM_U = new RegExp('(\\d)[ \\u202f](?=' + U + '(?![\\p{L}\\d]))', 'gu');   // 23 h, 2 580 kcal, 63 %
  const H_MIN = /(\d (?:h|min)) (?=\d{2}(?!\d))/g;                         // 23 h 15, 1 min 30
  const THOU = /(\d) (?=\d{3}(?![\d,]))/g;                                          // 2 580 écrit avec une espace normale
  const TIMES = /× (?=\d)/g;                                                        // 3 × 5
  const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'NOSCRIPT', 'INPUT', 'SELECT', 'OPTION']);
  // Même largeur qu'avant (espace insécable normale) : seule la coupure de ligne change.
  const glue = s => s.replace(THOU, '$1 ').replace(NUM_U, '$1 ').replace(H_MIN, '$1 ').replace(TIMES, '× ');
  const doText = n => {
    const v = n.data; if (!v || v.length > 4000 || !/\d[  ]/.test(v)) return;
    const p = n.parentNode; if (!p || SKIP.has(p.nodeName) || p.isContentEditable) return;
    const g = glue(v); if (g === v) return;
    const en = n.__en === v;                       // texte déjà traduit en anglais : il reste « le texte traduit »
    n.data = g; if (en) n.__en = g;
  };
  const walk = root => {
    if (root.nodeType === 3) return doText(root);
    if (root.nodeType !== 1 || SKIP.has(root.nodeName)) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) doText(n);
  };
  new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') doText(m.target); else m.addedNodes.forEach(walk); } })
    .observe(document.body, {childList: true, subtree: true, characterData: true});
  walk(document.body);
})();

// 2) Les chiffres qui montent de 0 : avec un nombre à espaces (« 2 580 »), seul le premier morceau bougeait (« 0 580 »,
//    « 1 580 », « 2 580 ») car l'appli écrit ses milliers avec une espace fine. Les deux espaces sont reconnues, et le
//    nombre est réécrit avec l'espace fine (elle ne coupe jamais la ligne).
oneCount = function (els) {
  const SP = /[   ]/, SPg = /[   ]/g, items = [];
  for (const el of els) { const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n;
    while ((n = tw.nextNode())) { const m = n.nodeValue.match(/^([^\d]*?)(\d{1,3}(?:[   ]\d{3})+|\d+)(,\d+)?([\s\S]*)$/); if (!m) continue;
      const sep = SP.test(m[2]), dec = m[3] ? m[3].length - 1 : 0, v = parseFloat(m[2].replace(SPg, '') + (m[3] ? '.' + m[3].slice(1) : ''));
      if (isFinite(v) && v > 0) items.push({n, pre: m[1], suf: m[4], v, dec, sep}); break; } }
  if (!items.length) return;
  const fmt = (x, d, sep) => { let [a, b] = x.toFixed(d).split('.'); if (sep) a = a.replace(/\B(?=(\d{3})+(?!\d))/g, ' '); return b ? a + ',' + b : a; };
  const t0 = performance.now(), D = 950;
  const step = t => { const k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 3); for (const it of items) if (it.n.isConnected) it.n.nodeValue = it.pre + fmt(it.v * e, it.dec, it.sep) + it.suf; if (k < 1) requestAnimationFrame(step); };
  for (const it of items) it.n.nodeValue = it.pre + fmt(0, it.dec, it.sep) + it.suf;
  requestAnimationFrame(step);
};

// 3) Forme du jour au début d'une séance : malade avec de la fièvre, la poitrine prise ou le ventre, la carte disait
//    « Bonne forme » et proposait +2,5 %. Même règle que Recovery (règle du « cou ») : sous le cou = forme basse,
//    et le premier signe dit de ne pas s'entraîner ; au-dessus du cou seulement = jamais « Bonne forme ».
const formCheck210 = formCheck;
formCheck = function () {
  const r = formCheck210.apply(this, arguments), sk = S.manual?.[TODAY]?.sick || [];
  if (!Array.isArray(sk) || !sk.length || typeof SICK === 'undefined') return r;
  const zone = id => SICK.find(x => x[0] === id)?.[2];
  const red = sk.filter(id => ['fievre', 'poitrine', 'essouf', 'coeur', 'vertige', 'vomi', 'diar'].includes(id));
  const below = sk.some(id => ['poit', 'gen', 'dig'].includes(zone(id)));
  if (red.length) { r.lvl = 'low'; r.sig.unshift({v: -3, t: 'Pas d\'entraînement aujourd\'hui : repos, reprise 24 h après la fin des signes'}); }
  else if (below) { r.lvl = 'low'; r.sig.unshift({v: -3, t: 'Signes sous le cou : repos ou séance très légère'}); }
  else if (r.lvl === 'good') r.lvl = 'mid';
  return r;
};

// 4) Séances : toucher un jour vide ouvrait une page vide (sa phrase d'aide, trop longue, était masquée).
//    Le jour vide montre maintenant les séances à caler (un toucher la pose ce jour-là), ou de quoi en créer une.
const dayPane210 = dayPane;
dayPane = function (k, kind) {
  dayPane210(k, kind);
  const v = P.stack.at(-1); if (!v || v._d210) return; v._d210 = true;
  const r0 = v.render;
  v.render = () => {
    const h = r0(), empty = !planForK(k, kind) && !moreOf(k, kind).length;
    if (!empty) return h;
    const L = [...(kind === 'gym' ? tdvTodo(8) : []), ...myPlans().filter(x => x.kind === kind)];
    const head = `<p class="small muted" data-tip="1" style="margin:16px 4px 10px">${kind === 'gym' ? 'Musculation' : 'Sprint'} · rien de calé ce jour-là.${L.length ? ' Touche une séance pour la caler.' : ''}</p>`;
    const list = L.length ? `<div class="list">${L.map(x => `<button class="rowbtn" data-proputp="${k}|${kind}|${esc(caleRef(x))}"><span><b>${esc(x.name)}</b><span class="meta">${x.title || x.desc ? esc(x.title || x.desc) + ' · ' : ''}${estMin(x)} min</span></span><span class="kc">+</span></button>`).join('')}</div>` : '';
    return head + list + `<div class="stack" style="margin-top:12px"><button class="btn ghost" data-mmcreate="${k}|${kind}">+ Créer une séance</button></div>`;
  };
  paneRender();
};

// 5) Malade : Recovery suivait la récupération seule (« Batteries pleines, tu peux envoyer », effort « Soutenu ») même
//    avec de la fièvre. La règle du « cou » passe avant, comme dans le bilan de la semaine (« Priorité : guérir ») :
//    fièvre, poitrine, tout le corps ou ventre = jour de repos ; au-dessus du cou seulement = modéré au plus.
const sick210 = () => {
  const sk = S.manual?.[TODAY]?.sick; if (!Array.isArray(sk) || !sk.length || typeof SICK === 'undefined') return null;
  if (sk.some(id => ['fievre', 'poitrine', 'essouf', 'coeur', 'vertige', 'vomi', 'diar'].includes(id))) return 'red';
  if (sk.some(id => ['poit', 'gen', 'dig'].includes(SICK.find(x => x[0] === id)?.[2]))) return 'low';
  return 'high';
};
const effortTarget210 = effortTarget;
effortTarget = function (score, high) {
  const t = effortTarget210(score, high), s = sick210(); if (!s) return t;
  if (s !== 'high') return {lvl: EFFORT[0], text: 'Malade : pas d\'entraînement aujourd\'hui. Repos, eau et sommeil.'};
  return t.lvl === EFFORT[2] || t.lvl === EFFORT[3] ? {lvl: EFFORT[1], text: 'Rhume (au-dessus du cou) : séance légère possible, sans intensité maximale.'} : t;
};
const recMsg210 = recMsg;
recMsg = function (rec, kG) {
  const s = sick210(); if (!s) return recMsg210(rec, kG);
  return s === 'high' ? 'Rhume : séance légère au plus, ton corps se défend.' : 'Priorité : guérir. Repos aujourd\'hui.';
};
const vToday210 = vToday;
vToday = function () {
  const h = vToday210.apply(this, arguments), s = sick210(); if (!s) return h;
  return h.replace(/(<p class="small muted" style="width:100%;text-align:center">)[^<]*(<\/p>)/, `$1${s === 'high' ? 'Ton corps se défend contre un rhume' : 'Ton corps lutte contre une maladie'}$2`);
};
