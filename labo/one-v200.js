/* ================= v200 : menu 9, signes de maladie, bilan des 7 derniers jours qui se met à jour ================= */

// 1) Menu 9 = copie du menu 8, avec 2 changements demandés par Oscar, calé sur la semaine S14 (lundi 30 novembre).
//    · pain de seigle : -75 g (une tranche) le matin et au goûter ;
//    · midi et soir : 182 g de blanc de poulet cuit à la place de la viande hachée.
//    Fait une seule fois (settings/fuel.mig200). Un « Menu 9 » vide, jamais calé, est réutilisé au lieu d'en créer un autre.
(function mig200() {
  const t = setInterval(async () => {
    if (!S.fset?.updatedAt || !Array.isArray(S.fset.menus) || typeof saveFset !== 'function') return;
    clearInterval(t); if (S.fset.mig200 || TODAY > '2026-12-06') return;
    const src = myMenus().find(m => m.short === 'M8' || /^Menu 8\b/.test(m.name || '')); if (!src) return;
    const chick = FOODS.find(f => f.n === 'Blanc de poulet cuit'); if (!chick) return;
    const items = [];
    for (const it of structuredClone(src.items || [])) {
      if ((it.meal === 'breakfast' || it.meal === 'snack') && /seigle|tartine|^pain/i.test(it.n)) { const g = Math.round((+it.g || 0) - 75); if (g > 0) items.push({...itemOf(foodAny(it.food) || foodAny(it.n) || chick, g, it.meal)}); continue; }
      if ((it.meal === 'lunch' || it.meal === 'dinner') && /viande hach|steak hach|boeuf hach|bœuf hach/i.test(it.n)) { items.push(itemOf(chick, 182, it.meal)); continue; }
      items.push(it);
    }
    const placed = id => Object.values(S.fset.menuDated || {}).includes(id) || Object.values(S.fset.menuWeek || {}).includes(id);
    const old9 = myMenus().find(m => /^Menu 9$/.test(m.name || '') && !placed(m.id));
    const m9 = {id: old9?.id || 'm' + Date.now().toString(36), kind: 'week', name: 'Menu 9', short: 'M9', items};
    const menus = old9 ? myMenus().map(m => m.id === old9.id ? m9 : m) : [...myMenus(), m9];
    const md = {...(S.fset.menuDated || {})}; for (let i = 0; i < 7; i++) { const k = addDays('2026-11-30', i); if (k >= TODAY) md[k] = m9.id; }
    try { await saveFset({menus, menuDated: md, mig200: true}); toast('Menu 9 créé et calé sur la semaine S14'); } catch (e) { /* on réessaiera au prochain lancement */ }
  }, 1500);
})();

// 2) Signes de maladie : la recherche dans « Plus de signes », et le compteur des signes cochés.
document.addEventListener('input', e => { const t = e.target; if (!t.matches?.('[data-sicksearch]')) return; const q = t.value.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const box = t.closest('.sickmore'); box.querySelectorAll('[data-qsick]').forEach(b => { b.hidden = !!q && !b.textContent.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(q); });
  box.querySelectorAll('[data-sickz]').forEach(z => { z.hidden = ![...z.querySelectorAll('[data-qsick]')].some(b => !b.hidden); }); });
document.addEventListener('click', e => { const b = e.target.closest?.('.sickmore [data-qsick]'); if (!b) return;
  setTimeout(() => { const box = b.closest('.sickmore'), n = box?.querySelectorAll('[data-qsick][aria-pressed="true"]').length || 0, s = box?.querySelector('[data-sickn]'); if (s) s.textContent = n ? n + ' coché' + (n > 1 ? 's' : '') : SICK.length - 6; }, 0); });

// 3) Le bilan de l'accueil : les 7 DERNIERS jours (aujourd'hui compris), recalculé à chaque passage sur l'accueil.
//    Le texte ne change que si une donnée qui compte a changé (questionnaire, nuit, VFC, pouls, séance, repas,
//    planning) ; quand il change, la carte dit ce qui l'a fait bouger.
//    + la maladie (signes cochés, règle « au-dessus du cou ») et l'alerte précoce de la montre : pouls au repos qui
//    monte et VFC qui baisse 2 jours sur 3, souvent le premier signe d'une infection (Radin 2020 ; Mishra 2020).
const wkCoach200 = wkCoach;
function wkSick(end) {
  const D = wkDays(end), days = D.filter(k => (M(k, 'sick') || []).length), ids = [...new Set(days.flatMap(k => M(k, 'sick')))];
  const z = ids.map(id => SICK.find(x => x[0] === id)).filter(Boolean), low = z.some(x => x[2] !== 'haut' && x[2] !== 'autre'), red = ids.some(id => ['fievre', 'poitrine', 'essouf', 'coeur'].includes(id));
  const recent = D.slice(-2).some(k => (M(k, 'sick') || []).length);
  // L'alerte de la montre : les 3 derniers jours face aux 28 d'avant.
  const base = [...Array(28)].map((_, i) => addDays(end, -3 - i)), mR = wkMean(base.map(k => G(k, 'rhr'))), mH = wkMean(base.map(k => G(k, 'hrv')));
  const last = [0, 1, 2].map(i => addDays(end, -i)), flag = mR && mH ? last.filter(k => G(k, 'rhr') != null && G(k, 'hrv') != null && G(k, 'rhr') >= mR + 4 && G(k, 'hrv') <= mH * .88).length : 0;
  const dR = mR ? wkMean(last.map(k => G(k, 'rhr'))) - mR : null, dH = mH ? (wkMean(last.map(k => G(k, 'hrv'))) / mH - 1) * 100 : null;
  return {n: days.length, names: z.map(x => x[1].toLowerCase()), low, red, recent, early: flag >= 2 && !recent, dR, dH};
}
wkCoach = function (end = wkFriday()) {
  const C = wkCoach200(end), X = wkSafe(() => wkSick(end));
  if (X?.n) { const nm = X.names.slice(0, 3).join(', ');
    C.para = `Tu as noté des signes de maladie ${X.n} jour${X.n > 1 ? 's' : ''} (${nm}). ` + C.para;
    if (X.recent) { C.title = X.red || X.low ? 'Priorité : guérir' : 'Un rhume à surveiller';
      C.todo = [X.red ? 'Pas d\'entraînement tant qu\'il y a fièvre, poitrine ou cœur qui s\'emballe ; reprise 24 h après, et médecin si ça dure plus de 3 jours.'
        : X.low ? 'Signes sous le cou : repos ou marche, pas d\'intensité ; reprise progressive sur 2 à 3 jours quand ils sont partis.'
        : 'Au-dessus du cou seulement : séances légères, pas d\'intensité maximale ; si ça descend sur la poitrine, repos.', ...C.todo].slice(0, 3); } }
  if (X?.early) { C.para = `Ton pouls au repos a pris ${Math.round(X.dR)} battements et ta VFC a baissé de ${Math.round(-X.dH)} % ces 3 derniers jours : c'est souvent le premier signe d'une infection, avant les symptômes. ` + C.para;
    C.todo = ['Les 2 prochains jours : pas d\'intensité maximale, coucher tôt, et coche tes signes dans le questionnaire s\'il y en a.', ...C.todo].slice(0, 3); }
  return C;
};
// Ce qui compte pour le bilan, jour par jour : si rien de tout ça ne bouge, le texte reste le même.
function wkSig() {
  const D = [...Array(8)].map((_, i) => addDays(TODAY, -i)), F = [...Array(7)].map((_, i) => addDays(TODAY, i + 1)), s = f => wkSafe(f) ?? '';
  return {q: D.map(k => [s(() => M(k, 'mornAt')), s(() => M(k, 'closed')), s(() => (M(k, 'sick') || []).join()), s(() => maxPain(k)), s(() => JSON.stringify(M(k, 'well') || ''))].join('|')).join(';'),
    g: D.map(k => [s(() => G(k, 'hrv')), s(() => G(k, 'rhr')), s(() => G(k, 'sleepS'))].join('|')).join(';'),
    t: D.map(k => s(() => logsOn(k).length)).join(';'),
    f: D.map(k => s(() => Math.round((dayTotals(k).kcal || 0) / 150))).join(';'),
    p: F.map(k => [s(() => S.tset?.dated?.[k] || ''), s(() => S.tset?.dated?.[k + '|t'] || '')].join('|')).join(';')};
}
const WK_WHY = {q: 'ton questionnaire', g: 'la montre (nuit, VFC, pouls)', t: 'une séance', f: 'tes repas', p: 'ton planning'};
const wkStore = (v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('wk200') || 'null'); localStorage.setItem('wk200', JSON.stringify(v)); } catch (e) { return null; } };
wkCard = function () {
  const C = wkSafe(() => wkCoach(TODAY)); if (!C) return '';
  WK = {...C, end: wkFriday()};   // la vérification du vendredi 20 h (one-week.js) ne doit pas relancer l'accueil chaque minute
  const txt = JSON.stringify([C.title, C.para, C.todo]), sig = wkSig(), old = wkStore();
  let upd = old?.upd || null;
  if (!old || old.txt !== txt) {   // le bilan a vraiment changé : on dit pourquoi
    const why = old?.sig ? Object.keys(WK_WHY).filter(k => old.sig[k] !== sig[k]).map(k => WK_WHY[k]) : [];
    upd = old ? {at: Date.now(), why} : null; wkStore({txt, sig, upd, fresh: !!old});
  } else if (JSON.stringify(old.sig) !== JSON.stringify(sig)) wkStore({...old, sig});   // données nouvelles, mais rien d'important : le texte ne bouge pas
  const fresh = upd && Date.now() - upd.at < 6 * 3600e3, hh = upd ? new Date(upd.at).toLocaleTimeString('fr-FR', {hour: '2-digit', minute: '2-digit'}) : '';
  const dN = k => +k.slice(8), dM = k => new Date(k + 'T12:00:00').toLocaleDateString('fr-FR', {month: 'short'}), range = `${dN(C.from)}${C.from.slice(0, 7) === TODAY.slice(0, 7) ? '' : ' ' + dM(C.from)} – ${dN(TODAY)} ${dM(TODAY)}`;
  return `<section class="wk wkb${fresh && wkStore()?.fresh ? ' wkupd' : ''}" data-bilan role="button" tabindex="0" aria-label="Bilan de la semaine : ouvrir"><div class="wk-h"><span class="eyebrow">Bilan de la semaine</span><small>${esc(range)} ›</small></div>
    ${fresh ? `<p class="wk-up"><i aria-hidden="true"></i>Mis à jour à ${esc(hh)}${upd.why?.length ? ' · ' + esc(upd.why.join(', ')) : ''}</p>` : ''}
    <h2 class="wk-t">${esc(C.title)}</h2><p class="wk-p">${wkLinks(C.para)}</p>
    <div class="wk-n"><span class="eyebrow">Pour les 7 jours qui viennent</span><ol>${C.todo.map(t => `<li><span>${wkLinks(t)}</span></li>`).join('')}</ol></div></section>`;
};
// La surbrillance « mis à jour » ne joue qu'une fois.
new MutationObserver(() => { const w = document.querySelector('#hm .wkupd:not([data-up])'); if (!w) return; w.dataset.up = '1'; const o = wkStore(); if (o?.fresh) wkStore({...o, fresh: false}); }).observe(document.body, {childList: true, subtree: true});
// Quand des données arrivent pendant que l'accueil est affiché (montre, questionnaire), le bilan se recalcule.
let WKSIG = '';
setInterval(() => { if (S.mod !== 'home' || document.hidden || P?.stack?.length) return; const s = JSON.stringify(wkSafe(wkSig)); if (WKSIG && s !== WKSIG) render(); WKSIG = s; }, 20000);

// 4) v202 · Retour en arrière du décalage v201 (Oscar : 3 jours d'affilée + la piste, c'est trop intense).
//    Les séances reviennent lundi 30/11, mercredi 2/12 et vendredi 4/12 (muscu ET piste). Une seule fois (settings/app.mig202) ;
//    on ne ramène que les séances dont l'identifiant porte la date d'origine, rien d'autre n'est touché.
(function mig202() {
  const t = setInterval(async () => {
    if (!S.app?.updatedAt || !S.tset?.updatedAt || typeof saveTset !== 'function') return;
    clearInterval(t); if (S.app.mig202 || TODAY > '2026-12-05') return;
    const BACK = [['2026-12-03', '2026-11-30'], ['2026-12-04', '2026-12-02'], ['2026-12-05', '2026-12-04']];
    const old = S.tset.dated || {}, dated = {...old}, mv = [];
    for (const [b, a] of BACK) for (const s of ['', '|t']) { const id = old[b + s]; if (id && String(id).includes(a)) { mv.push([a + s, id]); if (dated[b + s] === id) delete dated[b + s]; } }
    for (const [k, id] of mv) dated[k] = id;
    try { if (mv.length) await saveTset({dated}); S.app = {...S.app, mig202: true}; await dbSet('settings/app', {...S.app, updatedAt: new Date().toISOString()});
      if (mv.length) toast('Séances remises à leur place : lundi, mercredi, vendredi'); } catch (e) { /* on réessaiera */ }
  }, 1500);
})();
