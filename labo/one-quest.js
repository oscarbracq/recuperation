/* ================= Le « + » : tous les questionnaires sur une page, et la douleur à toute heure (v244, 28 décembre 2026) =================
   Oscar : « j'ai tout en haut collé questionnaire du matin […] juste à côté, questionnaire du soir […] ils font la même taille ». Dessous,
   dans l'ordre où il s'en sert : le point du dimanche, puis santé mentale et douleur.
   · Un questionnaire déjà rempli garde sa place : son bloc montre l'essentiel, et s'ouvre sur sa synthèse.
   · Douleur : le bonhomme du matin, à toute heure (S.qm = 'douleur', dans la même feuille que le questionnaire). Rangé au même endroit :
     manual/<jour>.pains, .painTypes et .painAt (l'heure).
   · Plus de 3/10 (ici ou le matin) : juste en dessous, « Adapter mes séances ». C'est le point du dimanche, pour cette douleur (labo/one-point.js).
     Pas redemandé tant que la douleur n'a pas pris 2 points depuis la dernière adaptation : chaque point garde les douleurs du jour. */
var PAIN_ASK = 3, PAIN_UP = 2, PAIN_DAYS = 28;
/* ---------- quand proposer d'adapter ---------- */
// Les douleurs qu'un point a prises en compte. Les points d'avant la v244 ne les gardaient pas : on relit ce qu'il avait noté ces jours-là.
function painOfPoint(p) {
  if (p.pains) return p.pains; var o = {};
  for (var i = 2; i >= 0; i--) for (var [z, v] of Object.entries(pains(addDays(p.date, -i)) || {})) if (+v > 0) o[z] = +v;
  return o;
}
// La même zone, même s'il a précisé le muscle entre-temps (« Tibia G » puis « Tibial antérieur G ») : la région du bonhomme.
function painZone(l) {
  var side = (/ [DG]$/.exec(l) || [''])[0], st = l.slice(0, l.length - side.length);
  for (var v of ['front', 'back']) for (var r of BODY[v]) if (r[1] === st || r[6].includes(st) || r[7].includes(st)) return r[1] + side;
  return l;
}
// Déjà adaptée à combien ? null : jamais, ou il y a plus de 4 semaines.
function painCov(z) {
  var id = painZone(z);
  for (var p of pdList()) { if (p.off || p.date > TODAY || daysBetween(p.date, TODAY) > PAIN_DAYS) continue; var V = Object.entries(painOfPoint(p)).filter(([l]) => l === z || painZone(l) === id).map(x => +x[1]); if (V.length) return {v: Math.max(...V), d: p.date}; }
  return null;
}
function painAsk(P) {
  return Object.entries(P || {}).filter(([, v]) => +v > PAIN_ASK).map(([z, v]) => ({z, v: +v, c: painCov(z)})).filter(x => !x.c || x.v >= x.c.v + PAIN_UP).sort((a, b) => b.v - a.v);
}
// Les douleurs du moment, gardées avec chaque point : aujourd'hui, sinon les 2 derniers jours.
function dolNow() { var o = {}; for (var i = 2; i >= 0; i--) for (var [z, v] of Object.entries(pains(addDays(TODAY, -i)) || {})) { if (+v > 0) o[z] = +v; else delete o[z]; } return o; }
function painAskHtml(P) {
  if (!S.tsetReady) return ''; var L = painAsk(P); if (!L.length) return '';
  var x = L[0], n = cap(painTxt(x.z)), up = x.c, hi = x.v > 5 || !!up;
  return `<div class="padp${hi ? ' hi' : ''}"><b>${esc(n)} à ${x.v}/10</b><p>${up ? `Tes séances étaient adaptées pour ${up.v}/10. Elle a monté : elles ne le sont plus assez.` : 'La douleur est un peu haute : ça peut gêner tes prochaines séances.'}${hi ? ' Montre-la aussi à ton kiné ou à ton médecin.' : ''}</p><button type="button" class="btn" data-padapt>${up ? 'Adapter encore mes séances' : 'Adapter mes séances'}</button></div>`;
}
const painSection244 = painSection;
painSection = function () { requestAnimationFrame(padSee); return painSection244() + ((S.sheet?.arg || TODAY) === TODAY ? painAskHtml(draft.pains) : ''); };

// Le bloc vient d'apparaître : il se montre en entier, au-dessus du bouton « Enregistrer ».
var PAD_ON = '';
function padSee() {
  var b = document.querySelector('#e-pains .padp'), t = b ? b.querySelector('b').textContent : '', s = $('#sheet-scroll'); if (t === PAD_ON) return; PAD_ON = t; if (!b || !s) return;
  var bas = ($('#sh-foot')?.getBoundingClientRect().top || innerHeight) - 12, d = b.getBoundingClientRect().bottom - bas; if (d > 0) s.scrollBy({top: d, behavior: oneCalm() ? 'auto' : 'smooth'});
}

/* ---------- la page « Douleur » ---------- */
const noteBody244 = noteBody;
noteBody = function (k) {
  if (S.qm !== 'douleur') return noteBody244(k);
  draft.pains = {...pains(k)}; draft.painTypes = {...(M(k, 'painTypes') || {})};
  return `<div class="list" id="e-pains" style="margin-top:14px">${painSection()}</div>`;
};
const openSheet244 = openSheet;
openSheet = function (kind, ...a) {
  var r = openSheet244(kind, ...a), d = kind === 'note' && S.qm === 'douleur' && !$('#sheet-body .recap'); sheetEl.classList.toggle('qdol', !!d);
  if (d) { $('#sheet-title').textContent = 'Douleur'; $('#sh-save').textContent = 'Enregistrer'; var m = document.querySelector('[data-sh-mental]'); if (m) m.hidden = true; } return r;
};
function dolOpen() { if (S.sheet) closeSheet(); draft = {}; S.qmForce = 'douleur'; S.noteEdit = true; openSheet('note', TODAY); }
document.addEventListener('click', e => {
  if (S.sheet?.kind !== 'note') return; const at = q => e.target.closest?.(q); let b;
  // Dans la journée, l'heure est celle de la dernière note.
  if (S.qm === 'douleur' && (b = at('[data-painset]'))) { const i = b.dataset.painset.lastIndexOf('|'), z = b.dataset.painset.slice(0, i); if (+draft.pains[z] !== +b.dataset.painset.slice(i + 1) && draft.painAt) delete draft.painAt[z]; return; }
  if (S.qm === 'douleur' && at('#sh-save')) { e.preventDefault(); e.stopImmediatePropagation(); dolSave(); return; }
  if (at('[data-padapt]')) { e.preventDefault(); e.stopImmediatePropagation(); padOpen(); }
}, true);
async function dolSave() { await noteFlush(); closeSheet(); paneRender(); try { renderMod(true); } catch (e) { /* rien */ } const L = Object.entries(pains(TODAY)).filter(x => +x[1] > 0).sort((a, b) => b[1] - a[1]); toast(L.length ? `${cap(painTxt(L[0][0]))} ${L[0][1]}/10 : noté` : 'Aucune douleur : noté'); }
// « Adapter mes séances » : ce qu'il vient de noter est gardé, puis la page s'ouvre. Le matin déjà répondu en entier est enregistré avec.
async function padOpen() {
  const Z = painAsk(draft.pains), mat = S.qm === 'matin', full = mat && WELL.every(([id]) => draft.well?.[id]); if (!Z.length) return;
  if (full) await saveMorning(); else await noteFlush(); if (S.sheet) closeSheet();
  const back = mat && !full; pointPain(Z, back ? () => { if (!S.sheet && !P.stack.length && !M(TODAY, 'mornAt')) { draft = {}; S.qmForce = 'matin'; openSheet('note', TODAY); } } : null);
}

/* ---------- la page du « + » ---------- */
var QH_IC = {
  matin: '<path d="M12 5.500V3M5.600 8.600 3.900 6.900M18.400 8.600l1.700-1.700M3 16h2.500M18.500 16H21M7.500 16a4.500 4.500 0 0 1 9 0M4 20h16"/>',
  soir: '<path d="M19.500 14.200A7.800 7.800 0 0 1 9.800 4.500a7.800 7.800 0 1 0 9.700 9.700z"/>',
  point: '<rect x="3.500" y="5" width="17" height="15.500" rx="3"/><path d="M8 3v4M16 3v4M3.500 10h17M9 15.200l2.200 2.100 4-4.100"/>',
  tete: '<path d="M8 21v-3.200A7 7 0 1 1 18.600 12l1.400 3h-2v2.500a1.500 1.500 0 0 1-1.500 1.500H14v2"/>',
  mal: '<circle cx="12" cy="4.800" r="2.300"/><path d="M12 8.500v6M6.500 10.500l5.500-1.500 5.500 1.500M12 14.500 9 21M12 14.500l3 6.500"/>'};
function qhB(id, ic, nom, val, sub, on, cls) { return `<button type="button" class="qhb${on ? ' due' : ''}${cls ? ' ' + cls : ''}" data-qh="${id}"><span class="qhh"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${QH_IC[ic]}</svg><b>${nom}</b></span><strong>${val}</strong><small>${sub}</small></button>`; }
function qhHtml() {
  const k = TODAY, h = new Date().getHours(), hh = t => esc(tfr(new Date(t).toTimeString().slice(0, 5))), mat = M(k, 'mornAt'), clo = !!M(k, 'closed'), pct = mat ? feelScore(k).c : null;
  const P = Object.entries(pains(k)).filter(([, v]) => +v > 0).sort((a, b) => b[1] - a[1]), eff = bsTry(() => effortDay(k), null), L = pdList().find(x => !x.off && !x.dol) || null;
  const mk = Object.keys(mnAll()).sort().at(-1), mr = mk ? mnAll()[mk] : null, mois = mk ? new Date(mk + '-15T12:00').toLocaleDateString('fr-FR', {month: 'long'}) : '', ask = P.length ? painAsk(pains(k)) : [];
  return `<div class="qhp">
    ${qhB('matin', 'matin', 'Matin', mat ? pct != null ? pct + ' %' : 'Fait' : 'À remplir', mat ? `${pct != null ? 'Ressenti · ' : ''}${hh(mat)}` : 'Questionnaire du matin', !mat && !clo && h >= 5 && h < 18)}
    ${qhB('soir', 'soir', 'Soir', clo ? 'Fait' : 'À remplir', clo ? eff != null ? `Effort ${fx(eff, 1)} sur 21` : 'Journée enregistrée' : 'Questionnaire du soir', !clo && h >= 18)}
    ${qhB('point', 'point', 'Point du dimanche', L ? cap(L.date === k ? 'aujourd\'hui' : fmtShort(L.date)) : 'À faire', L ? cap(pdSum(L)) : 'Réadapter tes séances', bsTry(() => pdDue(), false), 'w2')}
    ${qhB('mental', 'tete', 'Santé mentale', mr ? mr.note + ' %' : 'À remplir', mr ? `${cap(mois)} · ${mnLvl(mr.note)[0].toLowerCase()}` : '5 minutes, une fois par mois', !!S.app?.updatedAt && !mnDone())}
    ${qhB('douleur', 'mal', 'Douleur', P.length ? `${P[0][1]}/10` : 'Rien noté', P.length ? esc(cap(painTxt(P[0][0]))) + (P.length > 1 ? ` + ${P.length - 1}` : M(k, 'painAt')?.[P[0][0]] ? ' · ' + esc(tfr(M(k, 'painAt')[P[0][0]])) : '') : 'À toute heure', ask.length > 0)}
  </div>`;
}
function qhPane() { homeReset(); openPane({title: 'Questionnaires', key: 'qh', live: true, render: qhHtml}); }
// Le matin déjà rempli : sa synthèse, et de quoi le modifier.
function qhMorn() { openPane({title: 'Questionnaire du matin', key: 'qhm', render: () => mornSyn(TODAY) + '<button type="button" class="btn ghost" style="width:100%;margin-top:12px" data-qh="matin!">Modifier</button>'}); }
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-qh]'); if (!b) return; const w = b.dataset.qh; try { oneHap(6); } catch (er) { /* rien */ }
  if (w === 'matin' && M(TODAY, 'mornAt')) { qhMorn(); return; }
  if (w === 'point') { pointOpen('', pdSide()); return; } if (w === 'mental') { mnOpen(); return; } if (w === 'douleur') { dolOpen(); return; }
  draft = {}; if (w === 'soir') { S.qmForce = 'soir'; openSheet('note', TODAY); return; }
  S.qmForce = 'matin'; S.noteEdit = true; openSheet('note', TODAY);
});
