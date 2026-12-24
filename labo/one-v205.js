/* ================= v205 : glissement entre onglets sans à-coups, questionnaire sans horaire, Santé mentale dans le questionnaire ================= */

// 1) Glissement : la page voisine se dessine maintenant au premier mouvement du pouce, en une fraction de seconde (v237) :
//    plus rien à préparer d'avance, donc plus de copie qui pouvait dater.

// 2) Santé mentale : le bilan du mois s'ouvre depuis le questionnaire (« + »), par un petit carré en haut à gauche,
//    en face de la croix. Les deux carrés de l'Accueil (bilan mental, Ton cap) disparaissent : moins d'éléments, plus symétrique.
document.querySelector('#sheet header')?.insertAdjacentHTML('afterbegin', `<button type="button" class="sh-men" data-sh-mental hidden aria-label="Santé mentale : ton bilan du mois" title="Santé mentale"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 21v-3.2A7 7 0 1 1 18.6 12l1.4 3h-2v2.5a1.5 1.5 0 0 1-1.5 1.5H14v2"/><path d="M10.5 9.5a2 2 0 1 1 2.5 1.9V12"/></svg><span>Santé<br>mentale</span></button>`);
const shMen = () => { const b = document.querySelector('[data-sh-mental]'); if (!b) return; b.hidden = S.sheet?.kind !== 'note'; b.classList.toggle('due', typeof mnDone === 'function' && !mnDone()); };
const openSheet205 = openSheet; openSheet = function () { const r = openSheet205.apply(this, arguments); shMen(); return r; };
document.addEventListener('click', e => { if (!e.target.closest?.('[data-sh-mental]')) return; e.preventDefault(); e.stopPropagation();
  (async () => { try { await noteFlush(); } catch (er) {} closeSheet(); setTimeout(() => mnOpen(), 280); })(); }, true);
