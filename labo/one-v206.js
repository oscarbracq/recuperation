/* ================= v206 : Ton cap et bilan mental retirés de l'Accueil pour de bon, gourdes au toucher, verres des compléments ================= */

// 1) Les deux carrés de l'Accueil (bilan mental, Ton cap « J-92 ») sont retirés de la page, pas seulement cachés.
//    Le bilan mental du mois s'ouvre depuis le questionnaire (carré « Santé mentale » en haut à gauche).
document.querySelectorAll('.one-hmen, .one-hcap').forEach(b => b.remove());

// 2) Pastille du carré « Santé mentale » : seulement si le bilan du mois n'est pas fait, et seulement quand les réglages
//    sont chargés (avant, rien ne disait « pas fait » à tort). Recalculée à chaque ouverture du questionnaire.
const shMen206 = () => { const b = document.querySelector('[data-sh-mental]'); if (!b) return;
  b.classList.toggle('due', !!S.app?.updatedAt && typeof mnDone === 'function' && !mnDone()); };
const openSheet206 = openSheet; openSheet = function () { const r = openSheet206.apply(this, arguments); shMen206(); return r; };

// 3) L'eau du questionnaire : on touche, on ne glisse plus (glisser gênait le défilement de la page).
//    Gourdes 1 et 2 (1 L) : remplies d'office ; un appui = vide, puis moitié, puis pleine.
//    Gourdes d'entraînement (0,8 L) : chaque appui ajoute un quart (20 cl) ; après la gourde pleine, elle se vide.
//    Verres des compléments (10 cl, 10 cl, 20 cl le soir) : comptés d'office, un appui les retire.
const WQ_CL = [.1, .1, .2], WQ_FROM = '2026-12-05';
const wq206Comp = (wb, k) => Array.isArray(wb?.c) ? wb.c : k >= WQ_FROM ? [1, 1, 1] : [0, 0, 0];
const wL206 = (wb, k) => wnum(wb.b1) + wnum(wb.b2) + (+wb.t || 0) * TB_L + wq206Comp(wb, k).reduce((a, v, i) => a + (v ? WQ_CL[i] : 0), 0);
const waterOf206 = waterOf;
waterOf = function (k) { const w = waterOf206(k); if (k < WQ_FROM) return w; const wb = w.wb || {b1: 0, b2: 0, t: 0}; return {...w, wb, L: wL206(wb, k)}; };
setWater = function (k, patch) {
  const d = structuredClone(fday(k)); d.items ||= []; const w = waterOf(k);
  d.wb = {...(w.wb || {b1: 0, b2: 0, t: 0}), ...patch}; delete d.bottles;
  if (k >= WQ_FROM && !Array.isArray(d.wb.c)) d.wb.c = wq206Comp(d.wb, k);
  if (patch.tr) d.wb.t = patch.tr.reduce((a, b) => a + b, 0);
  d.water = Math.round(wL206(d.wb, k) * 4); saveDay(k, d);
};
const WQ_GLASS = (on, h) => `<svg class="bsvg" viewBox="0 0 30 40" width="26" height="${h}" aria-hidden="true"><path d="M5 6h20l-2.5 30a3 3 0 0 1-3 2.7h-9a3 3 0 0 1-3-2.7z" fill="none" stroke="currentColor" stroke-width="2" opacity=".6"/>${on ? '<path d="M7.2 14h15.6l-2 22a2 2 0 0 1-2 1.8h-7.6a2 2 0 0 1-2-1.8z" fill="#3E9BFF"/>' : ''}</svg>`;
const wq206B1 = v => v === 1 ? '1 L' : v ? '50 cl' : 'vide';
waterRow = function (k) {
  const w = waterOf(k), wb = w.wb || {b1: 0, b2: 0, t: 0}, g = fuelGoal(k), tr = wtr(wb), c = wq206Comp(wb, k);
  let hid = true; try { hid = localStorage.getItem('wt-open') !== '1'; } catch (e) {}
  return `<div class="list"><div class="row col"><div class="wtop"><b class="num">${fx(w.L, 1)} L</b><span class="small muted">sur ${fx(g.waterL, 1)} L</span><button type="button" class="wtog" data-wtog aria-expanded="${!hid}">${hid ? 'Afficher les gourdes' : 'Masquer'}</button></div>
    <div class="wbody"${hid ? ' hidden' : ''}><div class="bottles4">${[['b1', 'Gourde 1'], ['b2', 'Gourde 2']].map(([x, l]) => { const v = wnum(wb[x]); return `<button type="button" class="btl2 wtap${v ? ' on' : ''}" data-wq="${x}" aria-label="${l} : ${wq206B1(v)}. Touche pour changer.">${BOTTLE(v)}<b>${l}</b><small>${wq206B1(v)}</small></button>`; }).join('')}</div>
    <div class="rbtl">${tr.map((v, i) => `<button type="button" class="rq wtap${v ? ' on' : ''}" data-wq="tr${i}" aria-label="Gourde d'entraînement ${i + 1} : ${trTxt(v)}. Touche pour ajouter 20 cl.">${BOTTLE2(v)}<span>Entraînement ${i + 1}</span><small>${trTxt(v)}</small></button>`).join('')}</div>
    <div class="rbtl wglass">${c.map((v, i) => `<button type="button" class="rq wtap${v ? ' on' : ''}" data-wq="c${i}" aria-pressed="${!!v}" aria-label="Verre des compléments ${i + 1}, ${Math.round(WQ_CL[i] * 100)} cl : ${v ? 'bu' : 'pas bu'}">${WQ_GLASS(v, 34)}<span>${i === 2 ? 'Compléments soir' : 'Compléments ' + (i + 1)}</span><small>${v ? Math.round(WQ_CL[i] * 100) + ' cl' : 'pas bu'}</small></button>`).join('')}</div>
    <span class="hint">Touche une gourde pour la remplir. Gourdes 1 et 2 : pleines d'office, puis vide, moitié, pleine. Gourdes d'entraînement : 20 cl de plus à chaque appui. Verres des compléments (10, 10 et 20 cl) : comptés d'office, touche si tu ne les as pas bus.</span></div></div></div>`;
};
document.addEventListener('click', e => {
  const el = e.target.closest?.('[data-wq]'); if (!el) return; e.preventDefault();
  const k = $('#e-date')?.value || TODAY, q = el.dataset.wq, wb = waterOf(k).wb || {b1: 0, b2: 0, t: 0};
  if (/^tr/.test(q)) { const tr = wtr(wb).slice(), i = +q.slice(2); tr[i] = tr[i] >= 1 ? 0 : Math.min(1, Math.round((tr[i] + .25) * 4) / 4); setWater(k, {tr}); }
  else if (/^c/.test(q)) { const c = wq206Comp(wb, k).slice(), i = +q.slice(1); c[i] = c[i] ? 0 : 1; setWater(k, {c}); }
  else { const v = wnum(wb[q]); setWater(k, {[q]: v >= 1 ? 0 : v > 0 ? 1 : .5}); }
  if (PREFS.haptic) navigator.vibrate?.(6);
  const box = $('#e-water'); if (box) box.innerHTML = waterRow(k);
  $('#e-water [data-wq="' + q + '"]')?.focus({preventScroll: true});
});

// 4) Nouvelle version : quand l'appli revient au premier plan, elle vérifie la version en ligne et se recharge seule
//    (avant, une appli restée ouverte en arrière-plan gardait l'ancienne version, d'où « rien n'a changé »).
(function () {
  if (window.TNR_COPIE || !/github\.io$/.test(location.hostname) || location.pathname.includes('/labo/')) return;
  // v208 : la version n'est plus écrite en dur (v207 rechargeait en boucle : « v206 » ≠ « v207 » à chaque ouverture).
  // La version de référence est celle en ligne au chargement de la page ; on ne recharge que si elle change ensuite,
  // et une seule fois par version (garde dans sessionStorage).
  let V = null, last = 0;
  const live = async () => { const t = await (await fetch('sw.js', {cache: 'no-store'})).text(), m = t.match(/recup-v\d+/); return m ? m[0] : null; };
  const check = async () => {
    if (document.visibilityState !== 'visible' || Date.now() - last < 60000) return; last = Date.now();
    try { const m = await live(); if (!m) return; if (!V) { V = m; return; }
      if (m === V) return; if (USE_T > IN_T || S.sheet || S.live || (typeof P !== 'undefined' && P.stack?.length)) { last = 0; return; }
      if (sessionStorage.getItem('tnr-upd') === m) return; sessionStorage.setItem('tnr-upd', m); location.reload(); } catch (e) {}
  };
  live().then(m => { V = V || m; }).catch(() => {});
  document.addEventListener('visibilitychange', check);
})();
