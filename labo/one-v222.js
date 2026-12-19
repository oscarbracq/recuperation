/* ================= v222 · Style Apple, bilan refait, corbeille, IA (demandes d'Oscar, 19/12/2026) =================
   1) Ressorts : les courbes viennent de la physique d'un ressort (amortissement et réponse, les deux réglages d'Apple),
      pas d'une durée au hasard. Sans rebond pour ce qui apparaît, un petit rebond seulement après un geste.
   2) Toucher : tout ce qui se touche s'enfonce tout de suite (au contact, pas au relâcher) et revient en ressort.
      Si le doigt glisse (défilement), la pression s'annule.
   3) Le bilan : la carte et la page parlent des MÊMES 7 jours (avant : la carte comptait les 7 derniers jours, la page
      la semaine finie vendredi, avec des chiffres différents sous le même titre). Une pastille dit la couleur de la
      semaine. La page s'ouvre depuis la carte, lignes vides cachées, une mini-courbe des 5 dernières semaines par ligne.
   4) La corbeille (plus bas) : tout ce qui a été retiré, en images, rangé par thème, avec « Remettre ».
   5) L'IA (plus bas) : le bouton IA propose des questions prêtes, copiées avant d'ouvrir Claude (projet TNR). */

/* ---------- 1) Les ressorts ---------- */
// Position d'un ressort lancé de 0 vers 1 (masse 1), réglé comme chez Apple : amortissement (1 = sans rebond) et réponse (s).
function apSpringAt(t, damping, response) {
  const w0 = 2 * Math.PI / response, z = damping;
  if (z >= 1) return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
  const wd = w0 * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + z * w0 / wd * Math.sin(wd * t));
}
// La courbe CSS « linear() » du ressort et le temps qu'il met à se poser (quand il ne bouge plus à l'œil).
function apSpring(damping, response) {
  let T = response; while (T < 4 && !(Math.abs(1 - apSpringAt(T, damping, response)) < 0.001 && Math.abs(1 - apSpringAt(T + 0.05, damping, response)) < 0.001)) T += 0.02;
  const n = 44, pts = []; for (let i = 0; i <= n; i++) pts.push(+apSpringAt(T * i / n, damping, response).toFixed(4));
  pts[n] = 1; return {e: `linear(${pts.join(', ')})`, d: Math.round(T * 1000)};
}
const AP = {cur: null, x: 0, y: 0, hold: 0, from: null, rm: matchMedia('(prefers-reduced-motion: reduce)')};
const APS = (() => { try { if (!CSS.supports('transition-timing-function', 'linear(0, 1)')) throw 0;
  return {snap: apSpring(.62, .34), soft: apSpring(1, .42), sheet: apSpring(.86, .44)}; }
  catch (e) { return {snap: {e: 'cubic-bezier(.2,.9,.25,1.08)', d: 420}, soft: {e: 'cubic-bezier(.25,1,.5,1)', d: 480}, sheet: {e: 'cubic-bezier(.32,.72,0,1)', d: 500}}; } })();
(() => { const r = document.documentElement.style;
  for (const [k, v] of Object.entries(APS)) { r.setProperty(`--ap-${k}-e`, v.e); r.setProperty(`--ap-${k}-d`, v.d + 'ms'); } })();

/* ---------- 2) Le toucher ---------- */
// Ce qui s'enfonce : boutons, cartes qui s'ouvrent, lignes, puces. Pas ce qui se fait glisser (barre du bas, plannings,
// graphiques au doigt, curseurs) ni ce qui se tape.
const AP_PRESS = 'button, [role=button], a[href], [data-metric], [data-bilan], .tile, .chip, .ditem, label.switch';
const AP_SKIP = 'input, textarea, select, .tabbar, #one-tabs, .one-tabs, .chartbox, .sboard, .plfs, [data-seblk], [data-nopress], .qpg-dots, video, canvas, .ap-noscale';
function apPress(el, down) {
  if (AP.rm.matches) return;
  const r = el.getBoundingClientRect(), big = r.width * r.height > 36000, k = big ? .985 : r.width < 60 && r.height < 60 ? .9 : .96;
  const now = parseFloat(getComputedStyle(el).scale) || 1;
  el._apA?.cancel();
  el._apA = el.animate(down ? [{scale: now}, {scale: k}] : [{scale: now}, {scale: 1}],
    down ? {duration: 110, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards'} : {duration: APS.snap.d, easing: APS.snap.e, fill: 'none'});
  if (!down) el._apA.onfinish = () => { el._apA = null; };
}
function apUp() { const el = AP.cur; AP.cur = null; clearTimeout(AP.hold); if (el) apPress(el, false); }
document.addEventListener('pointerdown', e => {
  if (e.button > 0 || !e.isPrimary) return;
  const el = e.target.closest?.(AP_PRESS); if (!el || el.disabled || el.closest(AP_SKIP)) return;
  AP.cur = el; AP.x = e.clientX; AP.y = e.clientY; apPress(el, true);
  // Un appui long (déplacer un bloc, menu) : on rend la main à l'appli, la carte se soulève à sa façon.
  clearTimeout(AP.hold); AP.hold = setTimeout(apUp, 420);
}, {passive: true, capture: true});
addEventListener('pointerup', apUp, true); addEventListener('pointercancel', apUp, true);
addEventListener('pointermove', e => { if (AP.cur && Math.hypot(e.clientX - AP.x, e.clientY - AP.y) > 10) apUp(); }, {passive: true, capture: true});
addEventListener('scroll', () => { if (AP.cur) apUp(); }, {passive: true, capture: true});

/* ---------- 3) Le bilan ---------- */
// La couleur de la semaine, d'après le titre que choisit le coach (one-week.js, one-v200.js).
const apTone = t => /guérir|dure pour/i.test(t || '') ? 'r' : /fatigue|rhume/i.test(t || '') ? 'o' : /réglages/i.test(t || '') ? 'y' : /solide|en forme/i.test(t || '') ? 'g' : '';
const AP_TONE_TXT = {g: 'Bonne semaine', y: 'Correcte', o: 'À surveiller', r: 'Priorité au corps', '': 'Pas assez de données'};
const apWkCard200 = wkCard;
wkCard = function () {
  const h = apWkCard200(); if (!h) return h;
  const t = apTone(WK?.title);
  return h.replace('<span class="eyebrow">Bilan de la semaine</span>', `<span class="eyebrow"><i class="ap-tone t-${t}" aria-hidden="true"></i>Bilan de la semaine</span>`);
};
// Les 5 dernières semaines glissantes (la plus ancienne d'abord), la dernière finit aujourd'hui (ou plus tôt avec ‹).
const apWeeks = end => [4, 3, 2, 1, 0].map(i => i ? wkSafe(() => wkStats(addDays(end, -7 * i))) || {} : null);
function apSpark(vals, cls) {
  const P = vals.map((v, i) => [i, v]).filter(([, v]) => v != null && Number.isFinite(v)); if (P.length < 2) return '<svg class="ap-spk" aria-hidden="true"></svg>';
  const lo = Math.min(...P.map(p => p[1])), hi = Math.max(...P.map(p => p[1])), n = vals.length - 1;
  const X = i => 3 + i / n * 62, Y = v => hi - lo < 1e-9 ? 12 : 21 - (v - lo) / (hi - lo) * 18;
  const col = cls === 'up' ? 'var(--ap-green)' : cls === 'dn' ? 'var(--ap-red)' : 'rgba(235,235,245,.55)', last = P.at(-1);
  return `<svg class="ap-spk" viewBox="0 0 68 24" aria-hidden="true"><polyline stroke="${col}" stroke-opacity=".9" points="${P.map(([i, v]) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ')}"/><circle cx="${X(last[0]).toFixed(1)}" cy="${Y(last[1]).toFixed(1)}" r="2.8" fill="${col}"/></svg>`;
}
// Une ligne : le libellé et la normale à gauche, la courbe au milieu, la valeur et l'écart en pastille à droite.
function apRow(o) {
  const {m, l, a, n, f, u = '', d = 0, b = 0, ser, sub, txt} = o;
  if (a == null || Number.isNaN(a) || (o.z && !a && !n)) return '';   // z : une ligne à 0 avec une normale à 0 ne dit rien
  let em = '', cls = '';
  if (n != null && Number.isFinite(n) && o.cmp !== false) {
    const x = (o.dx ? o.dx(a, n) : a - n), half = Math.pow(10, -d) / 2;
    if (Math.abs(x) < half) em = '<em>=</em>';
    else { cls = !b ? '' : (x > 0) === (b > 0) ? 'up' : 'dn'; em = `<em class="${cls}">${x > 0 ? '+' : '−'}${fx(Math.abs(x), d)}${u}</em>`; }
  }
  const small = sub != null ? sub : n != null && Number.isFinite(n) ? `normale ${f(n)}` : '';
  return `<div class="ap-row"${m ? ` data-metric="${m}" role="button"` : ''}><div class="ap-l"><span>${l}</span>${small ? `<small>${esc(small)}</small>` : ''}</div>${apSpark(ser || [], cls)}<div class="ap-v"><b>${txt != null ? txt : f(a)}</b>${em}</div></div>`;
}
function apRows(A, N, W) {
  const S5 = [...W.slice(0, 4), A], ser = g => S5.map(s => { const v = wkSafe(() => g(s || {})); return v == null || Number.isNaN(v) ? null : v; });
  const hh = v => wkH(v), pct = v => fx(v, 0) + ' %';
  const corps = [
    apRow({m: 'recovery', l: 'Récupération', a: A.rec, n: N.rec, f: pct, u: ' pts', b: 1, ser: ser(s => s.rec)}),
    apRow({m: 'hrv', l: 'VFC', a: A.hrv, n: N.hrv, f: v => fx(v, 0) + ' ms', u: ' ms', b: 1, ser: ser(s => s.hrv)}),
    apRow({m: 'rhr', l: 'FC au repos', a: A.rhr, n: N.rhr, f: v => fx(v, 0) + ' bpm', u: ' bpm', b: -1, ser: ser(s => s.rhr)}),
    apRow({m: 'sleepH', l: 'Sommeil', a: A.sleep, n: N.sleep, f: hh, u: ' min', b: 1, dx: (a, n) => (a - n) * 60, ser: ser(s => s.sleep)}),
    apRow({m: 'sleepH', l: 'Coucher', a: A.bed, n: N.bed, f: wkT, u: ' min', b: -1, ser: ser(s => s.bed)})].join('');
  const entr = [
    apRow({m: 'effort', l: 'Charge', a: A.load, n: N.load, f: v => fx(v, 0), b: 0, z: 1, ser: ser(s => s.load)}),
    apRow({m: 'effort', l: 'Jours durs', a: A.hard, n: N.hard, f: v => fx(v, 0), d: 1, b: 0, z: 1, ser: ser(s => s.hard)}),
    apRow({l: 'Séances', a: (A.gym || 0) + (A.track || 0), n: N.gym != null ? (N.gym || 0) + (N.track || 0) : null, f: v => fx(v, Number.isInteger(v) ? 0 : 1), d: 1, b: 0,
      txt: `${A.gym || 0} muscu · ${A.track || 0} piste`, ser: ser(s => (s.gym || 0) + (s.track || 0))}),
    apRow({l: 'Récup active', a: A.recov, n: N.recov, f: v => fx(v, 0) + ' min', u: ' min', b: 1, z: 1, ser: ser(s => s.recov)})].join('');
  const nutri = [
    A.prot != null ? apRow({l: 'Protéines par jour', a: A.prot, n: A.protG, f: v => fx(v, 0) + ' g', u: ' g', b: 1, sub: A.protG ? `visé ${fx(A.protG, 0)} g` : '', ser: ser(s => s.prot)}) : '',
    A.kcal != null ? apRow({l: 'Apports / dépense', a: A.kcal * 100, n: 100, f: pct, u: ' %', b: 0, sub: 'idéal 100 %', ser: ser(s => s.kcal != null ? s.kcal * 100 : null)}) : '',
    A.waterN ? apRow({l: 'Jours à 2 L d\'eau', a: A.water, n: null, f: v => `${v}/${A.waterN}`, ser: ser(s => s.water)}) : '',
    apRow({m: 'weight', l: 'Poids', a: A.weight, n: N.weight, f: v => fx(v, 1) + ' kg', u: ' kg', d: 1, b: 0, ser: ser(s => s.weight)})].join('');
  const dl = apRow({l: 'Douleur', a: A.pain || 0, n: N.pain, f: v => v ? `${fx(v, 0)} j` : 'aucune', u: ' j', b: -1, txt: A.pain ? `${A.pain} j · max ${A.painMax}/10` : 'aucune', sub: A.zones?.length ? A.zones.slice(0, 3).join(', ') : '', ser: ser(s => s.pain || 0)});
  const g = (t, h) => h ? `<div class="apb-gh">${t}</div><div class="apb-g">${h}</div>` : '';
  return g('Ton corps', corps) + g('Entraînement', entr) + g('Nutrition et poids', nutri) + g('Douleur', dl);
}
// L'ancien tableau « Les 4 dernières semaines » (remplacé par les mini-courbes) : dans la corbeille, on peut le remettre.
function apOld4(end, A) {
  const W4 = [0, 1, 2, 3].map(i => ({e: addDays(end, -7 * i), s: i ? wkStats(addDays(end, -7 * i)) : A})).reverse();
  return `<div class="sec-label">Les 4 dernières semaines</div><div class="bln-t bln-4"><div class="bln-r bln-hd"><span></span>${W4.map(w => `<b>${esc(fmtShort(addDays(w.e, -6)).replace(/\.$/, ''))}</b>`).join('')}</div>
    ${[['Récup', w => bf(w.rec, 0, ' %')], ['Sommeil', w => w.sleep != null ? wkH(w.sleep) : '–'], ['Charge', w => bf(w.load, 0)], ['Séances', w => `${w.gym + w.track}`], ['Douleur', w => w.pain ? `${w.pain} j` : '0'], ['Poids', w => bf(w.weight, 1)]].map(([l, f]) => `<div class="bln-r"><span>${l}</span>${W4.map(w => `<b>${f(w.s)}</b>`).join('')}</div>`).join('')}</div>`;
}
blnHtml = function () {
  // Les mêmes 7 jours que la carte de l'accueil : ils finissent aujourd'hui ; « ‹ » recule d'une semaine entière.
  const end = BLN.off ? addDays(TODAY, -7 * BLN.off) : TODAY, C = wkCoach(end), A = C.A, N = C.N, t = apTone(C.title);
  const range = BLN.off ? `${fmtShort(C.from).replace(/\.$/, '')} – ${fmtShort(C.end).replace(/\.$/, '')}` : `${fmtShort(C.from).replace(/\.$/, '')} – aujourd'hui`;
  return `<div class="bln apb">
    <div class="bln-nav"><button type="button" class="chip" data-blnoff="1" aria-label="Semaine d'avant">‹</button><span>${esc(range)}</span><button type="button" class="chip" data-blnoff="-1"${BLN.off ? '' : ' disabled'} aria-label="Semaine d'après">›</button></div>
    <div class="apb-hero"><span class="apb-pill"><i class="ap-tone t-${t}" aria-hidden="true"></i>${AP_TONE_TXT[t]}</span><h2 class="apb-h">${esc(C.title)}</h2><p class="apb-p">${wkLinks(C.para)}</p></div>
    <div class="apb-sec">Pour les 7 jours qui viennent</div><ol class="apb-todo">${C.todo.map(x => `<li><span>${wkLinks(x)}</span></li>`).join('')}</ol>
    <div class="apb-sec">Tes chiffres<small>face à ta normale · courbe sur 5 semaines</small></div>${apRows(A, N, apWeeks(end))}
    ${binBack('bln4') ? apOld4(end, A) : ''}
    ${blnMonthHtml()}</div>`;
};
// La page Bilan naît de la carte touchée (comme une carte de l'app Santé qui s'agrandit), sur téléphone.
document.addEventListener('pointerdown', e => { const c = e.target.closest?.('#hm [data-bilan]'); AP.from = c && !e.target.closest('[data-metric]') ? c.getBoundingClientRect() : null; }, {capture: true, passive: true});
const apBlnOpen0 = blnOpen;
blnOpen = function (part) {
  const r = AP.from; AP.from = null; apBlnOpen0(part);
  const el = $('#pane'), card = el?.querySelector('.sheet-card');
  if (!r || !card || AP.rm.matches || (typeof isPC === 'function' && isPC())) return;
  const vw = innerWidth, vh = innerHeight, ins = `inset(${Math.max(0, r.top).toFixed(0)}px ${Math.max(0, vw - r.right).toFixed(0)}px ${Math.max(0, vh - r.bottom).toFixed(0)}px ${Math.max(0, r.left).toFixed(0)}px round 26px)`;
  el.classList.add('ap-zoom');
  card.animate([{clipPath: ins}, {clipPath: 'inset(0px 0px 0px 0px round 0px)'}], {duration: APS.sheet.d, easing: APS.sheet.e});
  const body = $('#pane-body'); body?.animate([{opacity: 0, transform: `translateY(${Math.round(r.top * .35)}px) scale(.97)`}, {opacity: 1, transform: 'none'}], {duration: APS.soft.d, easing: APS.soft.e});
  $('#scrim')?.animate([{opacity: 0}, {opacity: 1}], {duration: 260, easing: 'ease-out'});
  setTimeout(() => el.classList.remove('ap-zoom'), APS.sheet.d + 30);
};

/* ---------- 4) La corbeille ----------
   Tout ce qui a été retiré de l'appli, rangé par thème. Chaque élément se voit en miniature, dessinée en direct avec
   tes vraies données (aucune image enregistrée). « Remettre » le fait revenir à sa place, sur le téléphone et sur le PC
   (gardé avec tes réglages : S.app.binBack). On l'ouvre depuis Paramètres, ligne « Corbeille ». */
const BIN = [
  {id: 'bln4', th: 'Accueil et bilan', t: 'Tableau des 4 dernières semaines', at: 'Page Bilan', v: '222', why: 'Remplacé par une courbe sur chaque ligne.'},
  {id: 'phwarn', th: 'Accueil et bilan', t: 'Alerte « Temps d\'écran arrêté »', at: 'Haut de l\'Accueil', v: '219.2', why: 'Trop de bruit le matin.'},
  {id: 'cap', th: 'Accueil et bilan', t: 'Carrés « Ton cap » et « Bilan mental »', at: 'Barre du haut', v: '206', why: 'Le bilan mental passe par le questionnaire.'},
  {id: 'scr', th: 'Récupération', t: 'Bloc « Temps d\'écran »', at: 'R · Aujourd\'hui', v: '222', why: 'Il reste compté dans le bilan.'},
  {id: 'impact', th: 'Récupération', t: 'Impact de tes habitudes', at: 'R · Tendances', v: '222', why: 'Rarement utile, doublon du bilan.'},
  {id: 'rcal', th: 'Récupération', t: 'Calendrier des 4 semaines de récup', at: 'R · Séances', v: '222', why: 'Presque toujours vide. La séance du jour reste.'},
  {id: 'calc', th: 'Récupération', t: 'Les calculs', at: 'R · Profil', v: '222', why: 'De longs textes, lus une seule fois.'},
  {id: 'adapt', th: 'Entraînement', t: 'Adapter la séance et rééquilibrage', at: 'T · Aujourd\'hui', v: '220', why: 'Ta demande : séance complète, allégée ou flash.'},
  {id: 'food1', th: 'Nutrition', t: 'Aliment de la semaine', at: 'N · Aujourd\'hui', v: '222', why: 'Un gadget.'},
  {id: 'tips', th: 'Partout', t: 'Les longs textes d\'aide', at: 'Toute l\'appli', v: '220', why: 'On comprend en faisant.'}];
const BIN_K = 'tnr-bin';
let BINL = (() => { try { return JSON.parse(localStorage.getItem(BIN_K) || '{}') || {}; } catch (e) { return {}; } })();
function binBack(id) { const a = S?.app?.binBack; return !!(a && id in a ? a[id] : BINL[id]); }
const binN = () => BIN.filter(b => binBack(b.id)).length;
async function binSet(id, on) {
  BINL = {...BINL, [id]: !!on}; try { localStorage.setItem(BIN_K, JSON.stringify(BINL)); } catch (e) {}
  const it = BIN.find(b => b.id === id); try { oneHap(on ? 12 : 6); } catch (e) {}
  toast(on ? `Remis : ${it?.t || ''}` : `Retiré : ${it?.t || ''}`);
  const p = rsSaveApp({binBack: {...(S.app?.binBack || {}), [id]: !!on}});
  binApply(); try { if (S.mod === 'T' || S.mod === 'N') renderMod(true); } catch (e) {}
  // La carte touchée « respire » une fois (ressort), pour dire que c'est fait.
  requestAnimationFrame(() => { const c = document.querySelector(`[data-binid="${id}"]`); if (c && !AP.rm.matches) c.animate([{scale: .97}, {scale: 1}], {duration: APS.snap.d, easing: APS.snap.e}); });
  try { await p; } catch (e) {}
}
// Les blocs construits par une fonction : rien n'est calculé tant qu'ils sont dans la corbeille.
const binScr0 = scrBlock; scrBlock = function () { return binBack('scr') ? binScr0.apply(this, arguments) : ''; };
const binImp0 = impactCard; impactCard = function () { return binBack('impact') ? binImp0.apply(this, arguments) : ''; };
const BIN_CALC = /<h2>Les calculs<\/h2>\s*<div class="card small muted stack">[\s\S]*?<\/div>/;
const binProf0 = vProfile; vProfile = function () { const h = binProf0.apply(this, arguments); return binBack('calc') ? h : h.replace(BIN_CALC, ''); };
try { adWrap = function (kd, html) { return binBack('adapt') && window.AP_ADWRAP0 ? AP_ADWRAP0(kd, html) : html; }; } catch (e) {}
try { balEx = function () { return binBack('adapt') && window.AP_BALEX0 ? AP_BALEX0.apply(this, arguments) : []; }; } catch (e) {}
// L'alerte du téléphone (v219.1), remise telle quelle si on la sort de la corbeille.
const BIN_AUTOMATE = 'intent:#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;package=com.llamalab.automate;end';
function binPhLate(any) {
  const L = Object.values(S.screenph || {}).map(x => +x.at > 0 ? +x.at * (+x.at < 1e12 ? 1000 : 1) : 0).filter(Boolean); if (!L.length) return null;
  const last = Math.max(...L), h = (Date.now() - last) / 36e5; if (!any && (h < 3 || new Date().getHours() < 9)) return null;
  return last;
}
function binPhHtml(last) {
  const d = new Date(last), when = d.toLocaleDateString('fr-FR', {weekday: 'long', day: 'numeric', month: 'long'}) + ' à ' + d.toTimeString().slice(0, 5).replace(':', ' h ');
  return `<div class="phwarn-t"><b>Temps d'écran du téléphone arrêté</b><span>Dernier envoi : ${esc(when)}</span></div><p>Ouvre Automate, touche « TNR écran », puis « Démarrer ».</p><a class="btn" href="${BIN_AUTOMATE}">Ouvrir Automate</a>`;
}
function binPhPut() {
  const hm = document.getElementById('hm'); if (!hm) return;
  const last = binBack('phwarn') ? binPhLate() : null, old = hm.querySelector('.phwarn');
  if (!last) { old?.remove(); return; }
  if (old) { if (old.dataset.at !== String(last)) { old.innerHTML = binPhHtml(last); old.dataset.at = String(last); } return; }
  const s = document.createElement('section'); s.className = 'phwarn'; s.dataset.at = String(last); s.setAttribute('role', 'alert'); s.innerHTML = binPhHtml(last);
  const first = hm.querySelector('.wkb') || hm.firstElementChild?.nextElementSibling; (first?.parentNode || hm).insertBefore(s, first || null);
}
// Les deux carrés du haut (v192 à v205).
const BIN_MNIC = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 21v-3.2A7 7 0 1 1 18.6 12l1.4 3h-2v2.5a1.5 1.5 0 0 1-1.5 1.5H14v2"/><path d="M10.5 9.5a2 2 0 1 1 2.5 1.9V12"/></svg>';
function binCap() {
  const on = binBack('cap'), have = document.querySelector('.one-hmen');
  document.documentElement.classList.toggle('bin-cap', on);
  if (on && !have) { document.body.insertAdjacentHTML('beforeend', `<button class="one-sq one-aib one-hmen" data-one-mental aria-label="Bilan mental du mois" title="Bilan mental du mois">${BIN_MNIC}</button><button class="one-sq one-aib one-hcap" data-capview aria-label="Ton cap" title="Ton cap"><span class="one-capn">CAP</span></button>`); try { mnDot(); } catch (e) {} }
  if (!on && have) document.querySelectorAll('.one-hmen, .one-hcap').forEach(b => b.remove());
}
// Les textes d'aide (one.js les cache dès 70 signes) : on les rend visibles, ou on les recache.
function binTips() {
  if (binBack('tips')) document.querySelectorAll('.one-tipx[hidden]').forEach(el => { el.hidden = false; el.dataset.bintip = '1'; });
  else document.querySelectorAll('[data-bintip]').forEach(el => { el.hidden = true; delete el.dataset.bintip; });
}
function binApply() {
  const a = S?.app?.binBack; if (a && JSON.stringify(a) !== JSON.stringify(BINL)) { BINL = {...a}; try { localStorage.setItem(BIN_K, JSON.stringify(BINL)); } catch (e) {} }
  const r = document.documentElement; for (const id of ['rcal', 'food1']) r.classList.toggle('binx-' + id, !binBack(id));
  binCap(); binTips(); binPhPut();
}
{ const r0 = render; render = function () { binApply(); return r0.apply(this, arguments); }; }
let BINQ = 0;
new MutationObserver(() => { if (BINQ || !(binBack('tips') || binBack('phwarn') || binBack('cap'))) return; BINQ = requestAnimationFrame(() => { BINQ = 0; binApply(); }); }).observe(document.body, {childList: true, subtree: true});
setInterval(binPhPut, 60000); binApply();
// Les miniatures : chaque bloc dessiné comme dans l'appli, en petit, sans qu'on puisse le toucher.
const BIN_MINI = {
  bln4: () => apOld4(TODAY, wkCoach(TODAY).A),
  phwarn: () => `<section class="phwarn">${binPhHtml(binPhLate(true) || Date.now() - 4 * 36e5)}</section>`,
  cap: () => `<div class="bin-sqs"><span class="one-sq one-aib">${BIN_MNIC}</span><span class="one-sq one-aib"><span class="one-capn">CAP</span></span></div>`,
  scr: () => binScr0(),
  impact: () => binImp0(),
  rcal: () => { const t = document.createElement('template'); t.innerHTML = rsBoard(); const b = t.content.querySelector('.rboard'); if (!b) return ''; [...b.children].forEach(c => { if (!c.matches('.chead, .bgrid')) c.remove(); }); return b.outerHTML; },
  calc: () => (binProf0().match(BIN_CALC) || [''])[0],
  adapt: () => '<div class="adwrap"><div class="adwh"><span class="adwt"><b>Adapter la séance</b><small>2 exercices à adapter · exemple</small></span></div><div class="bin-ex"><span>Squat arrière</span><b>4 × 5 → 3 × 5</b></div><div class="bin-ex"><span>Rééquilibre de tes chaînes</span><b>Remplacer</b></div></div>',
  food1: () => { const f = weekFood(); return `<div class="card wfood"><div><span class="eyebrow">Aliment de la semaine</span><p style="margin:6px 0 0"><b>${esc(f[0])}</b></p><p class="bin-tip">${esc(f[1])}.</p></div></div>`; },
  tips: () => { const T = [...new Set([...document.querySelectorAll('.one-tipx')].map(e => e.textContent.trim()).filter(Boolean))].slice(0, 3);
    return (T.length ? T : ['Touche un jour pour voir le détail, garde le doigt sur une séance pour la déplacer.']).map(t => `<p class="bin-tip">${esc(t)}</p>`).join(''); }};
function binCard(b) {
  const on = binBack(b.id); let mini = ''; try { mini = BIN_MINI[b.id]?.() || ''; } catch (e) { mini = ''; }
  return `<article class="bin-c${on ? ' on' : ''}" data-binid="${b.id}">
    <div class="bin-mini" inert aria-hidden="true"><div class="bin-sc">${mini || '<p class="bin-tip">Pas d\'aperçu pour l\'instant.</p>'}</div></div>
    <div class="bin-b"><div class="bin-t"><b>${esc(b.t)}</b><small>${esc(b.at)} · v${b.v}</small></div>
      <div class="bin-why">${esc(b.why)}</div>
      <div class="bin-act">${on ? '<span class="bin-ok">Remis</span>' : ''}<button type="button" class="bin-btn${on ? ' on' : ''}" data-binx="${b.id}" aria-pressed="${on}">${on ? 'Retirer' : 'Remettre'}</button></div></div></article>`;
}
function binHtml() {
  const n = binN(), th = [...new Set(BIN.map(b => b.th))];
  return `<div class="bin"><div class="bin-hero"><b>${BIN.length}</b><span>éléments retirés${n ? ` · ${n} remis` : ''}</span><div class="bin-sub">Touche « Remettre » : il revient à sa place.</div></div>
    ${th.map(t => `<div class="apb-gh">${t}</div><div class="bin-g">${BIN.filter(b => b.th === t).map(binCard).join('')}</div>`).join('')}</div>`;
}
const binApps0 = appsSection;
appsSection = function () { const n = binN();
  return binApps0.apply(this, arguments) + `<h2>Corbeille</h2><div class="list"><button class="row" data-binopen><span class="l">Ce qui a été retiré<span class="hint">${BIN.length} éléments${n ? ` · ${n} remis` : ''}, en images</span></span><span aria-hidden="true">›</span></button></div>`; };
document.addEventListener('click', e => {
  if (e.target.closest('[data-binopen]')) { try { oneHap(6); } catch (err) {} openPane({title: 'Corbeille', render: binHtml}); return; }
  const x = e.target.closest('[data-binx]'); if (x) { binSet(x.dataset.binx, !binBack(x.dataset.binx)); }
});
/* Liens directs (19/12/2026, demande d'Oscar) : chaque outil a son lien, comme ?q=bilan.
   ?q=corbeille : la corbeille · ?q=sprint : « Ma dynamique de course » (chrono) · ?q=muscu : « Mes mouvements · musculation » (vitesse de barre). */
const V222_Q = {corbeille: () => openPane({title: 'Corbeille', render: binHtml}), sprint: () => vidPane('', 'run'), muscu: () => vidPane('', 'lift')};
function v222Auto(q) { const t = setInterval(() => { if (!S.app || window.TNR_SPLASH_ON || document.getElementById('splash')) return; clearInterval(t); try { V222_Q[q](); } catch (e) {} }, 250); }
navigator.serviceWorker?.addEventListener('message', e => { const m = /[?&]q=(corbeille|sprint|muscu)\b/.exec(e.data?.open || ''); if (m) v222Auto(m[1]); });
{ const q = new URLSearchParams(location.search).get('q'); if (q && Object.hasOwn(V222_Q, q)) { history.replaceState(history.state, '', location.pathname); v222Auto(q); } }

/* ---------- 5) L'IA : des questions prêtes ----------
   Le bouton IA reste à sa place. Il ouvre une petite feuille : 4 questions prêtes. Un toucher copie la question et ouvre
   Claude (projet TNR), où le connecteur « TNR Athletics » lit tes données : il ne reste qu'à coller. */
const AI_Q = [
  {id: 'forme', t: 'Ma forme du jour', s: 'Récup, sommeil, douleurs : que faire ?', q: 'Utilise le connecteur TNR Athletics. Comment est ma forme aujourd\'hui (récupération, VFC, sommeil, douleurs) ? Dis-moi ce que je peux faire à l\'entraînement. Réponds court, en tableau.'},
  {id: 'seance', t: 'Ma séance du jour', s: 'La garder, l\'alléger ou la décaler ?', q: 'Utilise le connecteur TNR Athletics. Regarde ma séance prévue aujourd\'hui et ma forme du jour. Je la garde, je l\'allège ou je la décale ? Donne une seule consigne. Réponds court, en tableau.'},
  {id: 'semaine', t: 'Ma semaine', s: 'Le bilan et 3 priorités', q: 'Utilise le connecteur TNR Athletics. Fais le bilan de mes 7 derniers jours (récupération, sommeil, charge, nutrition, douleurs) et donne-moi 3 priorités pour les 7 prochains jours. Réponds court, en tableau.'},
  {id: 'video', t: 'Ma dernière vidéo', s: 'Ce qui va, ce qui freine, une consigne', on: () => (S.app?.vres || []).length > 0, q: 'Utilise le connecteur TNR Athletics. Lis ma dernière analyse vidéo (vitesse, fréquence, temps de contact, angles, ou répétitions et amplitude). Qu\'est-ce qui va bien, qu\'est-ce qui me freine ? Donne UNE consigne pour ma prochaine séance. Réponds court, en tableau.'},
  {id: 'assiette', t: 'Mon assiette du jour', s: 'Ce qu\'il manque ce soir', on: () => !(S.app?.vres || []).length, q: 'Utilise le connecteur TNR Athletics. Compare ce que j\'ai mangé aujourd\'hui à mes objectifs du jour. Qu\'est-ce que je dois ajouter ou enlever ce soir ? Réponds court, en tableau.'}];
const AI_IC = {forme: '<path d="M3 12h4l2-5 4 10 2-5h6"/>', seance: '<path d="M6.5 6.5v11M17.5 6.5v11M3 9.5v5M21 9.5v5M6.5 12h11"/>', semaine: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="M16 10.5l5-3v9l-5-3z"/>', assiette: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/>'};
function aiAskOpen() {
  let el = document.getElementById('ap-ask');
  if (!el) { document.body.insertAdjacentHTML('beforeend', `<div id="ap-ask" class="ap-ask" hidden><div class="ap-ask-scrim" data-askx></div>
    <div class="ap-ask-card" role="dialog" aria-modal="true" aria-label="Demander à Claude"><div class="ap-ask-g"><div class="ap-ask-h"><b>Demander à Claude</b><span>Projet TNR · il lit tes données</span></div><div class="ap-ask-l"></div></div>
    <div class="ap-ask-g"><button type="button" class="ap-ask-go" data-askgo>Ouvrir Claude sans question</button></div><div class="ap-ask-g"><button type="button" class="ap-ask-x" data-askx>Annuler</button></div></div></div>`); el = document.getElementById('ap-ask'); }
  el.querySelector('.ap-ask-l').innerHTML = AI_Q.filter(q => !q.on || q.on()).slice(0, 4).map(q => `<button type="button" data-askq="${q.id}"><i aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${AI_IC[q.id]}</svg></i><span><b>${q.t}</b><small>${q.s}</small></span></button>`).join('');
  el.hidden = false; const card = el.querySelector('.ap-ask-card'), sc = el.querySelector('.ap-ask-scrim');
  card.getAnimations().forEach(a => a.cancel());
  if (!AP.rm.matches) { card.animate([{transform: 'translateY(110%)'}, {transform: 'none'}], {duration: APS.sheet.d, easing: APS.sheet.e}); sc.animate([{opacity: 0}, {opacity: 1}], {duration: 240, easing: 'ease-out'}); }
}
function aiAskClose() {
  const el = document.getElementById('ap-ask'); if (!el || el.hidden) return;
  const card = el.querySelector('.ap-ask-card'), sc = el.querySelector('.ap-ask-scrim');
  if (AP.rm.matches) { el.hidden = true; return; }
  const now = getComputedStyle(card).transform; card.getAnimations().forEach(a => a.cancel());
  const a = card.animate([{transform: now === 'none' ? 'none' : now}, {transform: 'translateY(110%)'}], {duration: 300, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards'});
  sc.animate([{opacity: 1}, {opacity: 0}], {duration: 260, fill: 'forwards'});
  a.onfinish = () => { el.hidden = true; card.getAnimations().forEach(x => x.cancel()); sc.getAnimations().forEach(x => x.cancel()); };
}
oneAiGo = function () { try { oneHap(6); } catch (e) {} if (!aiOn()) { toast('IA coupée dans les Paramètres'); return; } aiAskOpen(); };
document.addEventListener('click', e => {
  const q = e.target.closest('[data-askq]');
  if (q) { const Q = AI_Q.find(x => x.id === q.dataset.askq); try { navigator.clipboard?.writeText(Q.q).catch(() => {}); } catch (err) {}
    try { oneHap(8); } catch (err) {} toast('Question copiée : colle-la dans Claude', 3600); aiAskClose(); aiOpenClaude(); return; }
  if (e.target.closest('[data-askgo]')) { aiAskClose(); aiOpenClaude(); return; }
  if (e.target.closest('[data-askx]')) aiAskClose();
});
addEventListener('keydown', e => { if (e.key === 'Escape') aiAskClose(); });
// Le connecteur lit aussi tes dernières analyses vidéo (chrono de sprint, muscu) : la question « Ma dernière vidéo » marche.
const aiCtx222 = aiContext;
aiContext = function () {
  const V = (S.app?.vres || []).slice(-6).reverse();
  return aiCtx222() + (V.length ? '\n\n## Dernières analyses vidéo\n' + V.map(v => `${v.date} · ${v.name || v.kind} · ${Object.entries(v.k || {}).map(([a, b]) => a + ' ' + b).join(' · ')}${v.cue ? ' · consigne : ' + v.cue : ''}`).join('\n') : '');
};

/* ---------- v222 · Contrôles segmentés : la pastille glisse de l'ancien choix au nouveau (ressort sans rebond) ---------- */
// L'écran est souvent redessiné au toucher : on note où était la pastille, puis on la fait partir de là sur le nouveau choix.
document.addEventListener('click', e => {
  const b = e.target.closest?.('.seg button'), seg = b?.parentElement; if (!b || !seg?.classList.contains('seg') || AP.rm.matches || seg.closest('#sheet.one-qs')) return;
  const old = seg.querySelector('button[aria-pressed="true"], button.on'); if (!old || old === b) return;
  const r0 = old.getBoundingClientRect(), s0 = seg.getBoundingClientRect(), lab = seg.getAttribute('aria-label'), idx = [...document.querySelectorAll('.seg')].indexOf(seg);
  requestAnimationFrame(() => {
    const seg2 = (lab && document.querySelector(`.seg[aria-label="${CSS.escape(lab)}"]`)) || document.querySelectorAll('.seg')[idx], nb = seg2?.querySelector('button[aria-pressed="true"], button.on');
    if (!nb) return; const s1 = seg2.getBoundingClientRect(), r1 = nb.getBoundingClientRect();
    if (Math.abs(s1.top - s0.top) > 2 || Math.abs(s1.width - s0.width) > 2 || Math.abs(r1.left - r0.left) < 1) return;
    try { nb.animate([{left: `${r0.left - r1.left}px`, right: `${r1.right - r0.right}px`}, {left: '0px', right: '0px'}], {duration: APS.soft.d, easing: APS.soft.e, pseudoElement: '::before'}); } catch (x) {}
  });
}, true);
