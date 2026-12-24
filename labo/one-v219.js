// v219 (14 décembre 2026), refait en v237 (23 décembre)
// 1) Le questionnaire du matin et du soir : une question (ou une partie) à la fois, comme TNR Famille.
//    Des points en haut à droite (combien il y en a, où on en est, on touche un point pour y aller). On passe d'une page à l'autre
//    en glissant, et la dernière réponse d'une page amène la suivante toute seule. « Enregistrer » arrive avec la dernière page.
// 2) Le bilan de la semaine s'écrit petit à petit (l'appli « réfléchit ») : à l'ouverture et quand il change.

/* ---------- 1) Questionnaire page par page ----------
   Tout tient à l'écran, sans défiler. Le matin : 3 échelles par page, puis la douleur, puis la maladie. Le soir : une vraie page
   à part, sans la synthèse du matin ; ce qui se note tout seul (séances, temps d'écran, montre, planning) est enregistré sans être
   affiché. Aucun texte d'aide. Sur ordinateur, « Précédent » et « Suivant » restent en bas, et les flèches du clavier marchent aussi. */
const QPG = {sheet: null, mode: '', i: 0, n: 0, st: 0};
const QPG_JOIN = /^(Reçu de ta montre)/;
// Le soir, ces parties se remplissent toutes seules : gardées (pour l'enregistrement), mais pas affichées.
const QPG_HIDE = /^(Ton planning|Séances du jour|Tes séances|Temps d'écran|Autres activités|Reçu de ta montre|Ta journée en chiffres)/;
const QPG_PER = 3;
function qpgBuild() {
  const body = document.getElementById('sheet-body');
  if (!body || S.sheet?.kind !== 'note' || body.querySelector('.recap') || body.dataset.qpg === '1') return;
  const kids = [...body.children], start = kids.findIndex(x => x.matches?.('h2.qh')); if (start < 0) return;
  body.dataset.qpg = '1';
  const hold = document.createElement('div'); hold.className = 'qhide'; hold.hidden = true;
  kids.slice(0, start).forEach(x => hold.appendChild(x));   // la date (gardée pour l'enregistrement), la synthèse du matin, les aides
  const steps = []; let cur = null, hide = false;
  const open = (title) => { cur = document.createElement('div'); cur.className = 'qstep'; cur.dataset.t = title || ''; steps.push(cur); return cur; };
  for (const el of kids.slice(start)) {
    if (el.matches('h2.qh')) { el.remove(); continue; }
    if (el.matches('.sec-label')) {
      const t = (el.firstChild?.textContent || el.textContent || '').trim();
      if (QPG_HIDE.test(t)) { hide = true; hold.appendChild(el); continue; }
      hide = false;
      if (cur && QPG_JOIN.test(t)) { cur.appendChild(el); continue; }
      if (/^Information pour l'appli/.test(t)) { const nt = steps.find(s => /^Note/.test(s.dataset.t)); if (nt) { cur = nt; nt.appendChild(el); continue; } }
      if (/^Comment tu te sens/.test(t)) { cur = null; el.remove(); continue; }
      open(t).appendChild(el); continue;
    }
    if (hide) { hold.appendChild(el); continue; }
    if (el.id === 'e-well') {
      const R = [...el.querySelectorAll('.wq')];
      for (let k = 0; k < R.length; k += QPG_PER) { const g = R.slice(k, k + QPG_PER), s = open(g.map(r => r.querySelector('label')?.textContent || '').join(', '));
        const L = document.createElement('div'); L.className = 'list'; g.forEach(r => L.appendChild(r)); s.appendChild(L); s.classList.add('qone'); }
      el.remove(); cur = null; continue;
    }
    (cur || open('')).appendChild(el);
  }
  if (!steps.length) return;
  const iS = steps.findIndex(s => /^Stress/.test(s.dataset.t)), iA = steps.findIndex(s => /^Alimentation/.test(s.dataset.t));
  if (iS > -1 && iA > -1 && iS !== iA + 1) { const [s] = steps.splice(iS, 1); steps.splice(steps.findIndex(x => /^Alimentation/.test(x.dataset.t)) + 1, 0, s); }
  const same = QPG.sheet === S.sheet && QPG.mode === S.qm;
  if (!same) { QPG.sheet = S.sheet; QPG.mode = S.qm; QPG.i = 0; QPG.st = 0; }
  QPG.n = steps.length; QPG.i = Math.min(QPG.i, steps.length - 1);
  const bar = document.createElement('div'); bar.className = 'qpg';
  bar.innerHTML = `<span class="qpg-n"></span><div class="qpg-dots" role="tablist" aria-label="Questions">${steps.map((s, i) => `<button type="button" role="tab" data-qgo="${i}" aria-label="${esc(s.dataset.t || 'Question ' + (i + 1))}"></button>`).join('')}</div>`;
  const pages = document.createElement('div'); pages.className = 'qpages'; pages.append(...steps);
  body.append(hold, bar, pages);
  const foot = document.getElementById('sh-foot'), sv = document.getElementById('sh-save'), pc = isPC();
  if (sv) { sv.dataset.lab ||= sv.textContent; sv.textContent = 'Enregistrer'; }
  if (foot) { foot.querySelector('.qpg-nav')?.remove(); foot.classList.add('qpgf'); foot.classList.toggle('qpgs', !pc);
    // Sur ordinateur, les boutons sont dans le pied de la feuille, collé en bas de l'écran : toujours au même endroit.
    if (pc) { const nav = document.createElement('div'); nav.className = 'qpg-nav';
      nav.innerHTML = '<button type="button" class="btn ghost" data-qprev>Précédent</button><button type="button" class="btn" data-qnext>Suivant</button>'; foot.prepend(nav); }
    // Déjà enregistré : dit en bas, centré, sur toute la largeur, sous le bouton. Le soir, si le matin n'a pas été rempli : de quoi le remplir.
    foot.querySelector('.qpg-saved')?.remove(); const dk0 = document.getElementById('e-date')?.value || S.sheet?.arg, hh = iso => new Date(iso).toTimeString().slice(0, 5).replace(':', ' h ');
    const said = S.qm === 'matin' ? (M(dk0, 'mornAt') ? 'Enregistré ' + (dk0 === TODAY ? 'ce matin' : 'le matin') + ' à ' + hh(M(dk0, 'mornAt')) : '')
      : (M(dk0, 'closed') ? (M(dk0, 'closedAuto') ? 'Enregistré tout seul à 23 h 59' : 'Journée enregistrée') : '');
    if (said) foot.insertAdjacentHTML('beforeend', `<p class="qpg-saved">${esc(said)}</p>`);
    else if (S.qm === 'soir' && !M(dk0, 'mornAt') && noteEditable(dk0)) foot.insertAdjacentHTML('beforeend', '<button type="button" class="qpg-saved" data-qm="matin">Remplir le matin</button>'); }
  document.body.classList.add('qpg-on');
  // Les points restent en haut, à la même place, même quand une page défile.
  const at = Math.round(bar.getBoundingClientRect().top - document.querySelector('#sheet .sheet-card').getBoundingClientRect().top) + 'px'; bar.style.top = at; bar.style.setProperty('--qt', at);
  // Le jour à côté du titre (la date complète est enlevée ; les réponses restent à la bonne date).
  const tt = document.getElementById('sheet-title'), dk = document.getElementById('e-date')?.value || S.sheet?.arg;
  if (tt && dk && !/·/.test(tt.textContent)) tt.textContent += ' · ' + new Date(dk + 'T12:00').toLocaleDateString('fr-FR', {weekday: 'long'});
  qpgShow(QPG.i, 0);
  if (same && QPG.st) { const sc = document.getElementById('sheet-scroll'); if (sc) sc.scrollTop = QPG.st; }
}
const qpgEls = () => [...document.querySelectorAll('#sheet-body .qstep')];
// Les points, le compte et les boutons de l'ordinateur : tout de suite, avant la fin du glissement.
function qpgBar() {
  const body = document.getElementById('sheet-body'), i = QPG.i, last = i === QPG.n - 1;
  body.querySelectorAll('[data-qgo]').forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.classList.toggle('done', k < i); });
  const n = body.querySelector('.qpg-n'), t = `${i + 1} sur ${QPG.n}`; if (n && n.textContent !== t) n.textContent = t;
  const pv = document.querySelector('#sh-foot [data-qprev]'), nx = document.querySelector('#sh-foot [data-qnext]');
  if (pv) pv.style.visibility = i ? '' : 'hidden'; if (nx) nx.hidden = last;
  bkSoon();   // chaque question vaut une étape pour le bouton retour
}
// La page affichée, posée à sa place. dir : on vient d'en changer (elle commence en haut).
function qpgShow(i, dir) {
  const L = qpgEls(); if (!L.length) return;
  QPG.n = L.length; QPG.i = i = Math.max(0, Math.min(L.length - 1, i));
  L.forEach((s, k) => { s.hidden = k !== i; s.classList.remove('qnb', 'qfade'); s.style.transform = s.style.top = ''; });
  const sv = document.getElementById('sh-save'); if (sv) sv.style.transform = '';
  document.body.classList.toggle('qpg-mid', i !== L.length - 1); document.body.classList.remove('qdrag'); qpgBar();
  if (!dir) return;
  const sc = document.getElementById('sheet-scroll'); if (sc) sc.scrollTop = 0; QPG.st = 0;
  if (oneCalm()) { void L[i].offsetWidth; L[i].classList.add('qfade'); }
}

/* Glisser d'une page à l'autre (v237). La page suit le doigt, la voisine arrive avec elle ; lâchée, elle garde la vitesse du doigt et
   se pose sans rebond. On peut la reprendre en route. Au premier et au dernier écran, elle ne cède qu'un peu. */
const QSW = {run: null};
const qswRub = (o, w) => o * w * .55 / (w + .55 * Math.abs(o));
const qswAt = x => `translate3d(${x.toFixed(2)}px,0,0)`;
function qswScene() { return {L: qpgEls(), s: document.querySelector('#sheet .sheet-card').clientWidth, y: document.getElementById('sheet-scroll').scrollTop, sv: document.getElementById('sh-save')}; }
function qswPlace(C, d) {
  const i = QPG.i, n = C.L.length;
  C.L.forEach((el, k) => { const off = d + (k - i) * C.s, see = k === i || Math.abs(k - i) === 1 && Math.abs(off) < C.s;
    if (k !== i && el.hidden === see) { el.hidden = !see; el.classList.toggle('qnb', see); el.style.top = see ? C.y + 'px' : ''; }
    el.style.transform = see ? qswAt(off) : ''; });
  // « Enregistrer » fait partie de la dernière page : il arrive et repart avec elle.
  const off = d + (n - 1 - i) * C.s, see = Math.abs(off) < C.s; document.body.classList.toggle('qpg-mid', !see); if (C.sv) C.sv.style.transform = see ? qswAt(off) : '';
}
// Un ressort sans rebond, calculé d'avance : le téléphone le joue seul, même s'il est occupé. x0 : où est la page ; v : sa vitesse (px/s).
function qswSpring(x0, v, resp) {
  const w = 2 * Math.PI / resp, X = []; if (x0 * v < 0) v = Math.sign(v) * Math.min(Math.abs(v), w * Math.abs(x0));   // jamais plus loin que sa place
  const b = v + w * x0; for (let t = 0; t < .9; t += 1 / 60) { const x = (x0 + b * t) * Math.exp(-w * t); X.push(x); if (t > .1 && Math.abs(x) < .5) break; }
  X.push(0); return X;
}
// La page QPG.i va de x0 à sa place ; from : l'autre page visible ; ch : on a changé de page.
function qswRun(C, x0, v, from, ch, resp) {
  const i = QPG.i, n = C.L.length, X = qswSpring(x0, v, resp), o = {duration: (X.length - 1) * 1000 / 60, fill: 'forwards'}, an = [], side = from < i ? -C.s : C.s;
  const go = (el, off) => { if (el) an.push(el.animate(X.map(x => ({transform: qswAt(x + off)})), o)); };
  go(C.L[i], 0); if (C.L[from]) go(C.L[from], side);
  if (i === n - 1) go(C.sv, 0); else if (from === n - 1) go(C.sv, side);
  const r = QSW.run = {i, el: C.L[i], an, ch}; an[0].onfinish = () => { if (QSW.run === r) qswEnd(r); };
}
function qswEnd(r) { QSW.run = null; r.an.forEach(a => a.cancel()); qpgShow(r.i, r.ch); }
// Reprise en route : la page reste exactement où elle est à cet instant.
function qswGrab() { const r = QSW.run; if (!r) return 0; const x = new DOMMatrixReadOnly(getComputedStyle(r.el).transform).m41; qswEnd(r); return x; }
// Sans le doigt : dernière réponse donnée, point touché, bouton ou clavier de l'ordinateur, retour du téléphone.
function qpgMove(k) {
  const L = qpgEls(); k = Math.max(0, Math.min(L.length - 1, k)); if (!L.length || k === QPG.i) return; const dir = k > QPG.i ? 1 : -1;
  if (oneCalm()) { qpgShow(k, dir); return; }
  const x = qswGrab(), C = qswScene(), from = QPG.i, el = C.L[k];
  el.hidden = false; el.classList.add('qnb'); el.style.top = C.y + 'px'; if (k === L.length - 1) document.body.classList.remove('qpg-mid');
  document.body.classList.add('qdrag'); QPG.i = k; qpgBar(); qswRun(C, x + dir * C.s, 0, from, dir, .4);
}
// Le geste « retour » du téléphone : la page d'avant ; sur la première, le questionnaire se ferme.
function qpgBack() {
  if (!document.body.classList.contains('qpg-on') || QPG.i < 1) return false;
  qpgMove(QPG.i - 1); return true;
}
// Une rangée qui défile déjà de côté (les signes de maladie) garde son geste tant qu'elle n'est pas au bout.
const qswOwn = (el, dx) => { for (; el && el.id !== 'sheet-scroll'; el = el.parentElement) if (el.scrollWidth > el.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return dx < 0 ? el.scrollLeft + el.clientWidth < el.scrollWidth - 2 : el.scrollLeft > 2; return false; };
document.getElementById('sheet').addEventListener('touchstart', e => {
  if (e.touches.length !== 1 || S.sheet?.kind !== 'note' || !document.body.classList.contains('qpg-on')) return;
  const tg = e.target, p = e.touches[0], D = {x: p.clientX, y: p.clientY, on: false, base: 0, d: 0, H: []};
  if (tg.closest('input, select, .bottles4, .rbtl, [data-jq]') || (tg.tagName === 'TEXTAREA' && tg === document.activeElement)) return;
  const off = () => { tg.removeEventListener('touchmove', mv); tg.removeEventListener('touchend', up); tg.removeEventListener('touchcancel', up); };
  const mv = ev => {
    const t = ev.touches[0], dx = t.clientX - D.x, dy = t.clientY - D.y;
    if (!D.on) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.2 || qswOwn(tg, dx) || !document.body.classList.contains('qpg-on')) { off(); return; }   // vers le haut ou le bas : la page défile
      D.on = true; D.x = t.clientX; D.base = qswGrab(); D.C = qswScene(); document.body.classList.add('qdrag');
      if (/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) document.activeElement.blur();
    }
    ev.preventDefault();
    const now = performance.now(), s = D.C.s, i = QPG.i; D.H.push([now, t.clientX]); while (D.H.length > 2 && now - D.H[0][0] > 90) D.H.shift();
    let d = D.base + t.clientX - D.x; if (d > 0 ? !i : i === D.C.L.length - 1) d = qswRub(d, s); D.d = Math.max(-s, Math.min(s, d));
    qswPlace(D.C, D.d);
  };
  const up = ev => {
    off(); if (!D.on || !document.body.classList.contains('qpg-on')) return;
    const a = D.H[0], b = D.H.at(-1), n = D.C.L.length, i = QPG.i, s = D.C.s, held = performance.now() - b[0] > 70;
    const v = ev.type === 'touchcancel' || held || b[0] === a[0] ? 0 : (b[1] - a[1]) / (b[0] - a[0]);
    // Où la page irait toute seule avec cet élan : c'est ce qui décide, pas seulement la distance parcourue.
    const to = D.d + v * 200, dir = ev.type === 'touchcancel' ? 0 : D.d < 0 && to < -s * .25 && i < n - 1 ? 1 : D.d > 0 && to > s * .25 && i > 0 ? -1 : 0;
    const other = i + (D.d < 0 ? 1 : -1); QPG.i = i + dir; qpgBar(); if (dir) oneHap(6);
    if (oneCalm()) { qpgShow(QPG.i, dir); return; }
    qswRun(D.C, D.d + dir * s, v * 1000, dir ? i : other, dir, .32);
  };
  tg.addEventListener('touchmove', mv, {passive: false}); tg.addEventListener('touchend', up, {passive: true}); tg.addEventListener('touchcancel', up, {passive: true});
}, {passive: true});

function qpgOff() {
  if (QSW.run) { QSW.run.an.forEach(a => a.cancel()); QSW.run = null; }
  document.querySelector('#sh-foot .qpg-saved')?.remove(); const sv = document.getElementById('sh-save'); if (sv?.dataset.lab) { sv.textContent = sv.dataset.lab; delete sv.dataset.lab; } if (sv) sv.style.transform = '';
  document.body.classList.remove('qpg-mid', 'qpg-on', 'qdrag'); const f = document.getElementById('sh-foot'); f?.querySelector('.qpg-nav')?.remove(); f?.classList.remove('qpgf', 'qpgs');
}
(() => { const t = setInterval(() => { const body = document.getElementById('sheet-body'); if (!body) return; clearInterval(t);
  new MutationObserver(() => { if (body.dataset.qpg === '1' && body.querySelector('.qstep')) return; body.dataset.qpg = ''; qpgOff(); qpgBuild(); }).observe(body, {childList: true});
  document.getElementById('sheet-scroll')?.addEventListener('scroll', e => { if (document.body.classList.contains('qpg-on')) QPG.st = e.target.scrollTop; }, {passive: true});
  qpgBuild(); }, 300); })();
document.addEventListener('click', e => {
  if (S.sheet?.kind !== 'note' || !document.querySelector('#sheet-body .qstep')) return; let b;
  if ((b = e.target.closest('[data-qgo]'))) { qpgMove(+b.dataset.qgo); return; }
  if (e.target.closest('[data-qnext]')) { qpgMove(QPG.i + 1); return; }
  if (e.target.closest('[data-qprev]')) { qpgMove(QPG.i - 1); return; }
  // Une page de réponses à choix unique toutes remplies : la suivante arrive toute seule.
  if ((b = e.target.closest('[data-well], [data-qeve], [data-nut]'))) {
    const st = b.closest('.qstep'); if (!st || st !== qpgEls()[QPG.i]) return; clearTimeout(QPG.t);
    QPG.t = setTimeout(() => { if (st !== qpgEls()[QPG.i] || QPG.i >= QPG.n - 1 || QSW.run || document.body.classList.contains('qdrag')) return;
      const groups = [...st.querySelectorAll('.seg')].filter(g => g.querySelector('[data-well], [data-qeve], [data-nut]'));
      if (groups.every(g => g.querySelector('[aria-pressed="true"]'))) qpgMove(QPG.i + 1); }, 320);
  }
});
document.addEventListener('keydown', e => {
  if (!/^Arrow(Left|Right)$/.test(e.key) || S.sheet?.kind !== 'note' || !document.body.classList.contains('qpg-on') || e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  e.preventDefault(); qpgMove(QPG.i + (e.key === 'ArrowRight' ? 1 : -1));
});
setInterval(() => { if (!S.sheet || S.sheet.kind !== 'note' || !document.querySelector('#sheet-body .qstep')) qpgOff(); }, 700);

/* ---------- 2) Le bilan de la semaine s'écrit (v220) ----------
   La bulle part petite (juste l'en-tête), à sa largeur, et grandit en douceur ligne par ligne pendant que le texte
   s'écrit. La place finale est réservée dessous dès le départ : rien d'autre ne bouge. À la fin : le haut-parleur
   dans le coin (lecture à voix haute), et sous la bulle ce qui est déconnecté (Garmin, Withings, Automate). */
const WKT = {sig: '', n: 0, total: 0, raf: 0, think: 0, first: false, done: false, el: null, L: [], H: [], h: 0, turn: false};
addEventListener('resize', () => { WKT.turn = !!WKT.raf; });   // téléphone tourné pendant l'écriture : les lignes se remesurent
const wkParts = el => [...el.querySelectorAll('.wk-t, .wk-p, .wk-n')];
function wkNodes(el) {
  const out = []; for (const p of wkParts(el)) { const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) { if (n._full == null) n._full = window.tnrNode ? tnrNode(n) : n.data; n._blk = n.parentElement.closest('li') || (p.matches('.wk-n') ? p.querySelector('.eyebrow') || p : p); out.push(n); } }
  return out;
}
function wkReveal(el, k) {
  let left = k; const seen = new Map();
  for (const n of WKT.el === el ? WKT.L : wkNodes(el)) { const f = n._full, v = left >= f.length ? f : f.slice(0, Math.max(0, left)); left = Math.max(0, left - f.length); if (n.data !== v) { if (n.__en != null) n.__en = v; n.data = v; } seen.set(n._blk, (seen.get(n._blk) || 0) + v.trim().length); }
  for (const [b, c] of seen) b.classList.toggle('wk-e', !c);
  const nb = el.querySelector('.wk-n'); if (nb) nb.classList.toggle('wk-e', !(seen.get(nb.querySelector('.eyebrow') || nb) > 0));
  el.classList.toggle('wk-typing', k < WKT.total);
}
// La hauteur de la bulle à chaque ligne : mesurée une seule fois, au départ, quand le texte est encore là en entier. Pendant
// l'écriture, le téléphone n'a plus rien à mesurer (avant : toute la page remesurée à chaque image, juste après l'ouverture).
function wkSteps(el) {
  const R = document.createRange(), T = []; let k = 0, y = -1e9;
  for (const n of WKT.L) {
    for (const m of n._full.matchAll(/\S+/g)) { R.setStart(n, m.index); R.setEnd(n, m.index + m[0].length); const b = R.getBoundingClientRect().bottom; if (b > y + 4) { y = b; T.push([k + m.index, k + m.index + m[0].length]); } }
    k += n._full.length;
  }
  return T.map(([a, b]) => { wkReveal(el, b); return [a, el.scrollHeight]; });
}
// La bulle suit son contenu : sa hauteur monte en douceur (transition), la place réservée dessous diminue d'autant.
function wkGrow(el, k) {
  let h = 0; for (const [a, y] of WKT.H) { if (a > k) break; h = y; }
  if (h <= WKT.h) return; WKT.h = h; el.style.height = h + 'px';
  const sp = el.nextElementSibling; if (sp?.classList.contains('wk-sp')) sp.style.height = Math.max(0, WKT.full - h) + 'px';
}
function wkEnd(el) {
  WKT.done = true; el.classList.remove('wk-typing', 'wk-think');
  const sp = el.nextElementSibling?.classList.contains('wk-sp') ? el.nextElementSibling : null;
  el.style.height = el.scrollHeight + 'px';
  setTimeout(() => { el.style.height = ''; el.classList.remove('wk-grow'); sp?.remove(); }, 320);
  el.classList.add('wk-fin');
}
function wkTick() {
  const el = document.querySelector('#hm .wkb'); if (!el) { WKT.raf = 0; return; }
  const now = performance.now();
  if (now < WKT.think) { el.classList.add('wk-think'); WKT.raf = requestAnimationFrame(wkTick); return; }
  el.classList.remove('wk-think');
  // Environ 2,5 secondes pour tout écrire, même pour un long bilan.
  const speed = Math.max(150, WKT.total / 2.5), k = Math.min(WKT.total, Math.floor((now - WKT.think) / 1000 * speed));
  if (WKT.turn) { WKT.turn = false; wkStart(el, true); }
  WKT.n = k; wkReveal(el, k); wkGrow(el, k);
  if (k < WKT.total) WKT.raf = requestAnimationFrame(wkTick); else { WKT.raf = 0; wkEnd(el); }
}
function wkWatch() {
  const el = document.querySelector('#hm .wkb'); if (!el || el.dataset.wkt === '1') return; el.dataset.wkt = '1';
  if (document.getElementById('splash') || window.TNR_SPLASH_ON) { el.dataset.wkt = ''; return; }
  wkAddons(el); wkNodes(el);
  const sig = wkParts(el).map(p => p.textContent).join('|');
  el.classList.add('wk-go');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || (sig === WKT.sig && WKT.done)) { WKT.sig = sig; WKT.done = true; el.classList.add('wk-fin'); return; }
  if (sig === WKT.sig && WKT.raf) { wkStart(el, true); return; }
  // Nouveau texte (ouverture de l'appli, ou nouvelles données) : une courte « réflexion », puis l'écriture.
  WKT.sig = sig; WKT.total = sig.replace(/\|/g, '').length; WKT.n = 0; WKT.done = false;
  WKT.think = performance.now() + (WKT.first ? 650 : 420); WKT.first = true;
  wkStart(el, false);
  if (!WKT.raf) WKT.raf = requestAnimationFrame(wkTick);
}
function wkStart(el, resume) {
  el.classList.remove('wk-grow'); el.style.height = ''; document.querySelectorAll('#hm .wk-sp').forEach(x => x.remove());
  WKT.el = null; WKT.L = wkNodes(el); WKT.el = el; WKT.h = 0;
  if (resume) wkReveal(el, WKT.total);
  WKT.full = el.offsetHeight;   // tout le texte est là : c'est la taille finale
  WKT.H = wkSteps(el); wkReveal(el, resume ? WKT.n : 0); const h0 = el.scrollHeight;
  const sp = document.createElement('div'); sp.className = 'wk-sp'; sp.setAttribute('aria-hidden', 'true'); sp.style.height = Math.max(0, WKT.full - h0) + 'px';
  el.after(sp); el.style.height = h0 + 'px'; WKT.h = h0; void el.offsetHeight; el.classList.add('wk-grow');
}

/* ---------- Le haut-parleur : lire le bilan à voix haute ----------
   Phrase par phrase, avec de vraies pauses (plus longues après le titre et entre les conseils), un débit un peu
   plus lent, et un ton qui appuie sur ce qui compte (le titre, la première phrase, le premier conseil). Voix :
   la meilleure voix française de l'appareil (sur PC « Natural » / « Online », sur Android les voix Google). */
const SAY = {on: false, q: [], t: 0};
const SAY_IC = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.6a7.6 7.6 0 0 1 0 10.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
const SAY_STOP = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><rect x="6.5" y="6.5" width="11" height="11" rx="2.5" fill="currentColor"/></svg>';
function sayVoice() {
  const V = (window.speechSynthesis?.getVoices() || []).filter(v => /^fr(-|_)?(FR)?/i.test(v.lang));
  const score = v => (/natural|neural|online/i.test(v.name) ? 40 : 0) + (/google/i.test(v.name) ? 30 : 0) + (/fr-FR|fr_FR/i.test(v.lang) ? 10 : 0) + (/denise|vivienne|eloise|henri|remy/i.test(v.name) ? 5 : 0) - (v.localService === false ? 0 : 1);
  return V.sort((a, b) => score(b) - score(a))[0] || null;
}
// Le texte pour l'oreille : abréviations dites en entier, chiffres lisibles.
const sayClean = s => ' ' + s.replace(/\s+/g, ' ')
  .replace(/(\d+) ?h ?(\d\d)\b/g, '$1 heures $2').replace(/(\d+) ?h\b/g, '$1 heures').replace(/(\d+) ?min\b/g, '$1 minutes')
  .replace(/(\d+(?:,\d+)?) ?\/ ?(\d+)/g, '$1 sur $2').replace(/(\d+(?:,\d+)?) ?kcal/g, '$1 kilocalories').replace(/g\/kg/g, 'grammes par kilo')
  .replace(/(\d+(?:,\d+)?) ?kg\b/g, '$1 kilos').replace(/(\d+(?:,\d+)?) ?g\b/g, '$1 grammes').replace(/(\d+) ?m\b/g, '$1 mètres')
  .replace(/\bVFC\b/g, 'V F C').replace(/\bFC\b/g, 'fréquence cardiaque').replace(/\bRPE\b/g, 'R P E').replace(/\bRIR\b/g, 'R I R')
  .replace(/ ?[›→] ?/g, ', ').replace(/[«»"]/g, '').replace(/\s*;\s*/g, '. ').trim();
const saySplit = s => sayClean(s).split(/(?<=[.!?])\s+(?=[A-ZÀ-ÖØ-Ý0-9])/).map(x => x.trim()).filter(Boolean);
function sayPlan(el) {
  const T = q => el.querySelector(q)?.textContent?.trim() || '', P = [];
  const t = T('.wk-t'); if (t) P.push({s: sayClean(t) + '.', rate: .9, pitch: 1.06, gap: 650});
  saySplit(T('.wk-p')).forEach((s, i) => P.push({s, rate: i === 0 ? .93 : .97, pitch: i === 0 ? 1.03 : 1, gap: 380}));
  const L = [...el.querySelectorAll('.wk-n li')].map(li => li.textContent.trim()).filter(Boolean);
  if (L.length) { P.push({s: 'Pour les sept jours qui viennent.', rate: .92, pitch: 1.02, gap: 520});
    const ord = L.length === 1 ? ['À faire'] : L.length === 2 ? ['D\'abord', 'Ensuite'] : ['D\'abord', 'Ensuite', 'Et enfin', 'Et aussi', 'Et aussi'];
    L.forEach((s, i) => saySplit(s).forEach((x, j) => P.push({s: (j ? '' : ord[i] + ', ') + x.replace(/^./, c => j ? c : c.toLowerCase()), rate: i === 0 ? .93 : .96, pitch: i === 0 ? 1.03 : 1, gap: j ? 300 : 480}))); }
  return P;
}
function sayStop() { SAY.on = false; clearTimeout(SAY.t); try { speechSynthesis.cancel(); } catch (e) {} document.querySelectorAll('.wk-say').forEach(b => { b.classList.remove('on'); b.innerHTML = SAY_IC; b.setAttribute('aria-label', 'Écouter le bilan'); }); }
function sayGo(el, b) {
  if (!('speechSynthesis' in window)) { toast('La lecture à voix haute n\'est pas disponible ici'); return; }
  if (SAY.on) { sayStop(); return; }
  const P = sayPlan(el), v = sayVoice(); if (!P.length) return;
  SAY.on = true; b.classList.add('on'); b.innerHTML = SAY_STOP; b.setAttribute('aria-label', 'Arrêter la lecture');
  speechSynthesis.cancel(); let i = 0;
  const next = () => { if (!SAY.on) return; if (i >= P.length) { sayStop(); return; }
    const p = P[i++], u = new SpeechSynthesisUtterance(p.s); u.lang = v?.lang || 'fr-FR'; if (v) u.voice = v; u.rate = p.rate; u.pitch = p.pitch;
    u.onend = () => { SAY.t = setTimeout(next, p.gap); }; u.onerror = () => { SAY.t = setTimeout(next, 120); };
    speechSynthesis.speak(u); };
  // Chrome charge les voix un peu après : on attend qu'elles soient là la première fois.
  if (!speechSynthesis.getVoices().length) { speechSynthesis.onvoiceschanged = () => { speechSynthesis.onvoiceschanged = null; }; setTimeout(next, 250); } else next();
}
document.addEventListener('click', e => { const b = e.target.closest('.wk-say'); if (!b) return; e.preventDefault(); e.stopPropagation(); sayGo(b.closest('.wkb'), b); }, true);
document.addEventListener('visibilitychange', () => { if (document.hidden && SAY.on) sayStop(); });
try { speechSynthesis?.getVoices(); } catch (e) {}

/* ---------- Ce qui est déconnecté, sous la bulle ---------- */
const AUTOMATE = 'intent:#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;package=com.llamalab.automate;end';
const offWhen = ms => { const d = new Date(ms), k = key(d); return (k === TODAY ? 'aujourd\'hui' : k === addDays(TODAY, -1) ? 'hier' : d.toLocaleDateString('fr-FR', {weekday: 'long'})) + ' à ' + d.toTimeString().slice(0, 5).replace(':', ' h '); };
function offList() {
  const out = [], last = c => [S.checked?.[c], S.sync?.[c]].filter(Boolean).sort().pop();
  for (const [n, c, u] of [['Garmin', 'garmin', 'https://connect.garmin.com/app/settings/personalApiToken'], ['Withings', 'withings', 'https://account.withings.com/']]) {
    const l = last(c); if (!S.sync && !S.checked) continue;
    if (!l) { out.push({n, txt: 'jamais synchronisé', u}); continue; }
    if ((Date.now() - new Date(l)) / 36e5 > 36) out.push({n, txt: 'dernier contact ' + offWhen(+new Date(l)), u});
  }
  const L = Object.values(S.screenph || {}).map(x => +x.at > 0 ? +x.at * (+x.at < 1e12 ? 1000 : 1) : 0).filter(Boolean);
  if (L.length) { const m = Math.max(...L); if ((Date.now() - m) / 36e5 > 3 && new Date().getHours() >= 9) out.push({n: 'Automate', txt: 'temps d\'écran arrêté ' + offWhen(m), u: AUTOMATE, app: true}); }
  return out;
}
let OFFSIG = '';
const sayBtn = () => `<button type="button" class="wk-say" aria-label="Écouter le bilan">${SAY_IC}</button>`;
const offHtml = L => `<div class="wk-off" role="status">${L.map(o => `<a class="wk-off-i" href="${esc(o.u)}"${o.app ? '' : ' target="_blank" rel="noopener"'}><i aria-hidden="true"></i><b>${esc(o.n)}</b><span>${esc(o.txt)}</span><em aria-hidden="true">›</em></a>`).join('')}</div>`;
// La copie de l'accueil qui glisse à côté : la bulle y est déjà telle qu'on va la trouver (avant : repliée sur son titre, puis ouverte d'un coup à l'arrivée).
function homeCopy() {
  const d = document.createElement('div'); d.innerHTML = vHome(); const el = d.querySelector('.wkb'); if (!el) return d.innerHTML;
  const u = s => s.replace(/\s+/g, ' ');   // les espaces insécables sont posés après coup
  wkNodes(el); if (!WKT.done || u(wkParts(el).map(p => p.textContent).join('|')) !== u(WKT.sig)) return d.innerHTML;   // un texte nouveau : il s'écrira à l'arrivée
  el.classList.add('wk-go', 'wk-fin'); el.insertAdjacentHTML('beforeend', sayBtn()); const L = offList(); if (L.length) el.insertAdjacentHTML('afterend', offHtml(L));
  return d.innerHTML;
}
function wkAddons(el, keep) {
  if (!el.querySelector('.wk-say')) el.insertAdjacentHTML('beforeend', sayBtn());
  const L = offList(), sig = JSON.stringify(L), cur = document.querySelector('#hm .wk-off');
  if (keep && sig === OFFSIG && (cur || !L.length)) return;
  OFFSIG = sig; document.querySelectorAll('#hm .wk-off').forEach(x => x.remove());
  if (!L.length) return;
  (el.nextElementSibling?.classList.contains('wk-sp') ? el.nextElementSibling : el).insertAdjacentHTML('afterend', offHtml(L));
}
// L'écran d'accueil se redessine souvent (nouvelles données) : on remet le haut-parleur et la liste s'ils ont sauté.
new MutationObserver(() => { wkWatch(); const el = document.querySelector('#hm .wkb.wk-go'); if (el) wkAddons(el, true); }).observe(document.body, {childList: true, subtree: true});
setInterval(() => { const el = document.querySelector('#hm .wkb.wk-go'); if (el) wkAddons(el, true); }, 60000);

/* ================= v220 · 3. Training ================= */
// « Adapter la séance » et le rééquilibrage : retirés pour l'instant (demande d'Oscar, 19/12).
try { adWrap = (kd, html) => html; } catch (e) {}
try { balEx = () => []; } catch (e) {}
// Équilibres sur 7 jours : ouverts par défaut, « Masquer » les ferme et le choix est gardé.
(() => { const K = 'tnr-fold-v220';
  let st = {}; try { st = JSON.parse(localStorage.getItem(K) || '{}'); } catch (e) {}
  for (const k of ['bal', 'chain']) FOLD[k] = st[k] !== false;
  document.addEventListener('click', e => { const b = e.target.closest?.('[data-fold]'); if (!b || !['bal', 'chain'].includes(b.dataset.fold)) return;
    setTimeout(() => { st[b.dataset.fold] = !!FOLD[b.dataset.fold]; try { localStorage.setItem(K, JSON.stringify(st)); } catch (e) {} }, 0); });
})();
// Charge de pliométrie : les appuis du sprint comptent aussi (environ 1 appui tous les 2 m).
// Repères : 360 appuis de sauts par semaine (Chu et Myer 2013, NSCA) + 600 appuis de sprint (environ 1 200 m de sprint).
const SPR_STEP = .5, SPR_WEEK = 600;
const sprMOf = k => M(k, 'sprintM') || logsOn(k).reduce((s, l) => s + (+l.sprintM || 0), 0);
plyoCard = function () {
  const L = logs(), g = S.mgran || 'week', first = L.at(-1)?.date || TODAY;
  const days = g === 'all' ? Math.max(7, daysBetween(first, TODAY) + 1) : {day: 1, week: 7, month: 30, year: 365}[g] || 7, from = addDays(TODAY, -(days - 1));
  const J = {}, R = {};
  for (const l of L) if (l.date >= from && l.date <= TODAY) { const c = plyoContacts(l); if (c) J[l.date] = (J[l.date] || 0) + c; }
  for (let i = 0; i < days && i < 400; i++) { const k = addDays(TODAY, -i); const m = sprMOf(k); if (m) R[k] = Math.round(m * SPR_STEP); }
  const nJ = Object.values(J).reduce((a, x) => a + x, 0), nR = Object.values(R).reduce((a, x) => a + x, 0);
  if (!nJ && !nR) return '';
  const limJ = g === 'day' ? PLYO_DAY : Math.round(PLYO_WEEK * days / 7), limR = g === 'day' ? Math.round(SPR_WEEK / 2) : Math.round(SPR_WEEK * days / 7), lim = limJ + limR;
  const pct = (nJ + nR) / lim * 100, col = musCol(pct);
  const ds = [...new Set([...Object.keys(J), ...Object.keys(R)])].sort(), close = ds.some((d, i) => i && daysBetween(ds[i - 1], d) < 2);
  const over = Object.entries(J).filter(([, c]) => c > PLYO_DAY);
  const w = x => (x / lim * 100).toFixed(1);
  return `<div class="card"><span class="eyebrow">Charge de pliométrie · sauts et sprint · ${GRAN_TXT[g]}</span>
    <div class="musrow"><span>Appuis au sol</span><span class="bar plyo2"><i style="width:${Math.min(100, +w(nJ))}%;background:${col}"></i><i style="width:${Math.min(100 - Math.min(100, +w(nJ)), +w(nR))}%;background:${col};opacity:.55"></i></span><b>${Math.round(pct)} %</b></div>
    <p class="small" style="margin:4px 0 0">${fx(nJ + nR)} appuis sur ${fx(lim)} · sauts ${fx(nJ)} · sprint ${fx(nR)}</p>
    ${over.length ? `<p class="small" style="margin:4px 0 0;color:var(--bad)">Plus de ${PLYO_DAY} sauts en une journée : ${over.map(([d, c]) => esc(fmtShort(d)) + ' (' + c + ')').join(', ')}.</p>` : ''}
    ${close ? `<p class="small" style="margin:4px 0 0;color:var(--warn)">Deux jours d'impacts d'affilée : garde 48 h entre deux.</p>` : ''}</div>`;
};
