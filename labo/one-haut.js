/* ================= Les deux boutons du haut, sur l'accueil seulement (v241, 26 décembre 2026) =================
   Oscar : le point du dimanche « entre la roulette et le plus », « préparer ma course de l'autre côté, entre planning et IA », et « on ne
   les verra que sur l'accueil […] quelque chose de smooth ».
   · À gauche : le point du dimanche. Avant, il était dans l'en-tête du questionnaire, à côté de « Santé mentale ».
   · À droite : la course qui vient, J-… et sa date. Un toucher : sa préparation ; la veille et le jour même, la journée de course.
   Sur les autres pages, la barre T N R s'ouvre : les deux carrés s'écartent vers les bords et s'effacent avant qu'elle passe (one.css). */
var HRC = '';
document.body.insertAdjacentHTML('beforeend', `<button type="button" class="one-sq one-aib one-hpt" data-hpt aria-label="Point du dimanche : réadapter la planification" title="Point du dimanche"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17M9 15.2l2.2 2.1 4-4.1"/></svg><span>Point</span></button><button type="button" class="one-sq one-aib one-hrc" data-hrc></button>`);
function hautSync() {
  const a = document.querySelector('.one-hpt'), b = document.querySelector('.one-hrc'); if (!a || !b || !S.app) return;
  a.classList.toggle('due', !!bsTry(() => pdDue(), false));
  const r = bsTry(() => crsNext(), null), j = r ? daysBetween(TODAY, r.d) : null, h1 = r && j === 0 ? crsGet(r.d).h : '';
  const h = r ? `<b class="num${j > 99 || !j ? ' lg' : ''}">${j ? 'J-' + j : 'Jour J'}</b><small>${esc(h1 ? tfr(h1) : new Date(r.d + 'T12:00').toLocaleDateString('fr-FR', {day: 'numeric', month: 'short'}))}</small>` : `${rapSvg('flag')}<span>Course</span>`;
  if (h !== HRC) { HRC = h; b.innerHTML = h; const l = r ? `Préparer ma course : ${r.n}, ${fmtLong(r.d)}` : 'Ajouter une course'; b.setAttribute('aria-label', l); b.title = l; }
  if (typeof cmSync === 'function') cmSync();
}
document.addEventListener('click', e => {
  const p = e.target.closest?.('[data-hpt]'), c = p ? null : e.target.closest?.('[data-hrc]'); if (!p && !c) return; e.preventDefault(); try { oneHap(6); } catch (er) {}
  if (p) { pointOpen('', pdSide()); return; }
  const r = crsNext(); if (!r) crsEdPane(''); else if (daysBetween(TODAY, r.d) < 2) crsPane(r.d); else prpPane(r.d);
});
setTimeout(hautSync, 0); setInterval(() => { if (!document.hidden) hautSync(); }, 60000);
