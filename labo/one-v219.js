// v219 (14 décembre 2026, demandes d'Oscar)
// 1) Le questionnaire du matin et du soir : une question (ou une partie) à la fois, comme TNR Famille.
//    Des points en haut à droite (combien il y en a, où on en est, on touche un point pour y aller), « Suivant »,
//    et une réponse touchée passe toute seule à la suivante. « Enregistrer » arrive à la dernière.
// 2) Le bilan de la semaine s'écrit petit à petit (l'appli « réfléchit ») : à l'ouverture et quand il change.

/* ---------- 1) Questionnaire page par page ---------- */
const QPG = {sheet: null, mode: '', i: 0, n: 0};
// Ces parties vont avec la précédente (même écran).
const QPG_JOIN = /^(Autres activités|Reçu de ta montre)/;
function qpgBuild() {
  const body = document.getElementById('sheet-body');
  if (!body || S.sheet?.kind !== 'note' || body.querySelector('.recap') || body.dataset.qpg === '1') return;
  const kids = [...body.children], start = kids.findIndex(x => x.matches?.('h2.qh')); if (start < 0) return;
  body.dataset.qpg = '1';
  const steps = []; let cur = null;
  const open = (title) => { cur = document.createElement('div'); cur.className = 'qstep'; cur.dataset.t = title || ''; steps.push(cur); return cur; };
  for (const el of kids.slice(start)) {
    if (el.matches('h2.qh')) { el.classList.add('qpg-h'); el.remove(); continue; }
    if (el.matches('.sec-label')) {
      const t = (el.firstChild?.textContent || el.textContent || '').trim();
      if (cur && QPG_JOIN.test(t)) { cur.appendChild(el); continue; }
      // L'information pour l'appli va avec la note.
      if (/^Information pour l'appli/.test(t)) { const nt = steps.find(s => /^Note/.test(s.dataset.t)); if (nt) { cur = nt; nt.appendChild(el); continue; } }
      // Le matin : chaque ressenti devient sa propre question.
      if (/^Comment tu te sens/.test(t)) { cur = null; el.remove(); continue; }
      open(t).appendChild(el); continue;
    }
    if (el.id === 'e-well') {
      for (const r of [...el.querySelectorAll('.wq')]) { const s = open(r.querySelector('label')?.textContent || ''); const L = document.createElement('div'); L.className = 'list'; L.appendChild(r); s.appendChild(L); s.classList.add('qone'); }
      el.remove(); cur = null; continue;
    }
    (cur || open('')).appendChild(el);
  }
  if (!steps.length) return;
  // Le stress de la journée juste après l'alimentation, la note à la fin.
  const iS = steps.findIndex(s => /^Stress/.test(s.dataset.t)), iA = steps.findIndex(s => /^Alimentation/.test(s.dataset.t));
  if (iS > -1 && iA > -1 && iS !== iA + 1) { const [s] = steps.splice(iS, 1); steps.splice(steps.findIndex(x => /^Alimentation/.test(x.dataset.t)) + 1, 0, s); }
  // Même écran qu'avant si on revient sur le même questionnaire (une mise à jour de l'écran ne fait pas repartir au début).
  if (QPG.sheet !== S.sheet || QPG.mode !== S.qm) { QPG.sheet = S.sheet; QPG.mode = S.qm; QPG.i = 0; }
  QPG.n = steps.length; QPG.i = Math.min(QPG.i, steps.length - 1);
  const bar = document.createElement('div'); bar.className = 'qpg';
  bar.innerHTML = `<span class="qpg-n"></span><div class="qpg-dots" role="tablist" aria-label="Questions">${steps.map((s, i) => `<button type="button" role="tab" data-qgo="${i}" aria-label="${esc(s.dataset.t || 'Question ' + (i + 1))}"></button>`).join('')}</div>`;
  const nav = document.createElement('div'); nav.className = 'qpg-nav';
  nav.innerHTML = '<button type="button" class="btn ghost" data-qprev>Précédent</button><button type="button" class="btn" data-qnext>Suivant</button>';
  body.append(bar, ...steps, nav);
  qpgShow(QPG.i, 0);
}
function qpgShow(i, dir) {
  const body = document.getElementById('sheet-body'), steps = body ? [...body.querySelectorAll('.qstep')] : []; if (!steps.length) return;
  i = Math.max(0, Math.min(steps.length - 1, i)); QPG.i = i;
  steps.forEach((s, k) => { s.hidden = k !== i; s.classList.remove('qin-r', 'qin-l'); });
  if (dir && !matchMedia('(prefers-reduced-motion: reduce)').matches) { void steps[i].offsetWidth; steps[i].classList.add(dir > 0 ? 'qin-r' : 'qin-l'); }
  body.querySelectorAll('[data-qgo]').forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.classList.toggle('done', k < i); });
  const n = body.querySelector('.qpg-n'); if (n) n.textContent = `${i + 1} sur ${steps.length}`;
  const last = i === steps.length - 1, pv = body.querySelector('[data-qprev]'), nx = body.querySelector('[data-qnext]');
  if (pv) pv.style.visibility = i ? '' : 'hidden'; if (nx) nx.hidden = last;
  document.body.classList.toggle('qpg-mid', !last);
  if (dir) { const sc = document.getElementById('sheet-scroll'); if (sc) sc.scrollTop = 0; }
}
// Quand le contenu du questionnaire est (re)dessiné, on le remet en pages.
(() => { const t = setInterval(() => { const body = document.getElementById('sheet-body'); if (!body) return; clearInterval(t);
  new MutationObserver(() => { if (body.dataset.qpg === '1' && body.querySelector('.qstep')) return; body.dataset.qpg = ''; document.body.classList.remove('qpg-mid'); qpgBuild(); }).observe(body, {childList: true});
  qpgBuild(); }, 300); })();
document.addEventListener('click', e => {
  if (S.sheet?.kind !== 'note' || !document.querySelector('#sheet-body .qstep')) return; let b;
  if ((b = e.target.closest('[data-qgo]'))) { const k = +b.dataset.qgo; qpgShow(k, k > QPG.i ? 1 : -1); return; }
  if (e.target.closest('[data-qnext]')) { qpgShow(QPG.i + 1, 1); return; }
  if (e.target.closest('[data-qprev]')) { qpgShow(QPG.i - 1, -1); return; }
  // Une réponse à choix unique touchée : la question suivante arrive toute seule.
  if ((b = e.target.closest('[data-well], [data-qeve], [data-nut]'))) {
    const st = b.closest('.qstep'); if (!st || st.hidden) return; const at = QPG.i;
    setTimeout(() => { if (QPG.i === at && b.getAttribute('aria-pressed') === 'true' && QPG.i < QPG.n - 1) qpgShow(QPG.i + 1, 1); }, 380);
  }
});
// La feuille fermée : le bouton « Enregistrer » redevient normal.
setInterval(() => { if (!S.sheet || S.sheet.kind !== 'note' || !document.querySelector('#sheet-body .qstep')) document.body.classList.remove('qpg-mid'); }, 1000);

/* ---------- 2) Le bilan de la semaine s'écrit ---------- */
const WKT = {sig: '', n: 0, total: 0, raf: 0, t0: 0, think: 0, opened: false};
const wkParts = el => [...el.querySelectorAll('.wk-t, .wk-p, .wk-n')];
function wkNodes(el) {
  const out = []; for (const p of wkParts(el)) { const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { if (n._full == null) n._full = n.data; out.push(n); } }
  return out;
}
function wkReveal(el, k) {
  let left = k; for (const n of wkNodes(el)) { const f = n._full; if (left >= f.length) { if (n.data !== f) n.data = f; left -= f.length; } else { const v = f.slice(0, Math.max(0, left)); if (n.data !== v) n.data = v; left = 0; } }
  el.classList.toggle('wk-typing', k < WKT.total);
}
function wkTick() {
  const el = document.querySelector('#hm .wkb'); if (!el) { WKT.raf = 0; return; }
  const now = performance.now();
  if (now < WKT.think) { el.classList.add('wk-think'); wkReveal(el, 0); WKT.raf = requestAnimationFrame(wkTick); return; }
  el.classList.remove('wk-think');
  // Environ 2 secondes pour tout écrire, jamais plus de 2,6 s, même pour un long bilan.
  const speed = Math.max(140, WKT.total / 2.2), k = Math.min(WKT.total, Math.floor((now - WKT.think) / 1000 * speed));
  WKT.n = k; wkReveal(el, k);
  WKT.raf = k < WKT.total ? requestAnimationFrame(wkTick) : 0;
}
function wkWatch() {
  const el = document.querySelector('#hm .wkb'); if (!el || el.dataset.wkt === '1') return; el.dataset.wkt = '1';
  if (document.getElementById('splash') || window.TNR_SPLASH_ON) { el.dataset.wkt = ''; return; }
  const sig = wkParts(el).map(p => p.textContent).join('|');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { WKT.sig = sig; return; }
  if (sig === WKT.sig) { if (WKT.raf || WKT.n < WKT.total) { wkReveal(el, WKT.n); if (!WKT.raf) WKT.raf = requestAnimationFrame(wkTick); } return; }
  // Nouveau texte (ouverture de l'appli, ou nouvelles données) : 0,7 s de « réflexion », puis l'écriture.
  WKT.sig = sig; WKT.total = sig.replace(/\|/g, '').length; WKT.n = 0; WKT.think = performance.now() + 700; wkReveal(el, 0);
  if (!WKT.raf) WKT.raf = requestAnimationFrame(wkTick);
}
new MutationObserver(() => wkWatch()).observe(document.body, {childList: true, subtree: true});

/* ---------- 3) Temps d'écran du téléphone : l'alerte en haut de l'accueil (v219.1) ----------
   Automate (« TNR écran ») s'arrête parfois : redémarrage du téléphone, mise à jour, économie de batterie, coupure
   de réseau. Avant, l'alerte était cachée dans le bloc écran. Maintenant : une carte en haut de l'accueil, avec un
   bouton qui ouvre Automate, dès 3 h sans envoi (sauf la nuit, de 0 h à 9 h). */
function phLate() {
  const L = Object.values(S.screenph || {}).map(x => +x.at > 0 ? +x.at * (+x.at < 1e12 ? 1000 : 1) : 0).filter(Boolean); if (!L.length) return null;
  const last = Math.max(...L), h = (Date.now() - last) / 36e5; if (h < 3 || new Date().getHours() < 9) return null;
  return last;
}
const AUTOMATE = 'intent:#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;package=com.llamalab.automate;end';
function phWarnPut() {
  const hm = document.getElementById('hm'); if (!hm) return;
  const last = phLate(), old = hm.querySelector('.phwarn');
  if (!last) { old?.remove(); return; }
  const d = new Date(last), when = d.toLocaleDateString('fr-FR', {weekday: 'long', day: 'numeric', month: 'long'}) + ' à ' + d.toTimeString().slice(0, 5).replace(':', ' h ');
  const html = `<div class="phwarn-t"><b>Temps d'écran du téléphone arrêté</b><span>Dernier envoi : ${esc(when)}</span></div>
    <p>Ouvre Automate, touche « TNR écran », puis « Démarrer ».</p>
    <a class="btn" href="${AUTOMATE}">Ouvrir Automate</a>`;
  if (old) { if (old.dataset.at !== String(last)) { old.innerHTML = html; old.dataset.at = String(last); } return; }
  const s = document.createElement('section'); s.className = 'phwarn'; s.dataset.at = String(last); s.setAttribute('role', 'alert'); s.innerHTML = html;
  const first = hm.querySelector('.wkb') || hm.firstElementChild?.nextElementSibling; (first?.parentNode || hm).insertBefore(s, first || null);
}
new MutationObserver(() => phWarnPut()).observe(document.body, {childList: true, subtree: true});
setInterval(phWarnPut, 60000);
