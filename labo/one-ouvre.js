/* ================= Une notification touchée ouvre toujours sa page (v244, 28 décembre 2026) =================
   Oscar : « des fois, elle marche pas bien […] ça essaye de s'ouvrir […] ça met attendez […] mais au final, ça arrive jamais ».
   Ce qui la perdait : l'appli gardée ouverte depuis la veille se rechargeait au retour (le jour a changé, ou une nouvelle version) et oubliait
   la demande ; une page endormie par le téléphone ne la recevait pas ; et le questionnaire attendait le réseau sans limite.
   · Le gardien (labo/leger/gardien.js) range la demande dans le téléphone (tnr-ouvre), puis demande à la page si elle est réveillée.
   · Ici, un seul endroit pour toutes : lue à l'ouverture, au retour dans l'appli et par message. Elle n'est effacée qu'une fois la page ouverte.
   · Pas de réponse du serveur en 1,5 s : la page s'ouvre avec la copie du téléphone ; ce qu'il écrit est fusionné ensuite (supabase-db.js). */
var OUV = null, OUV_I = 0, OUV_FINI = 0;
function ouvQ(u) { var m = /[?&]q=(matin|soir|mental|bilan|mois|point)\b/.exec(u || ''); return m ? m[1] : /[?&]rpe=1/.test(u || '') ? 'rpe' : ''; }
function ouvUrl() { return new URL('./demande.json', location.href.split(/[?#]/)[0]).href; }
function ouvAttend() { return !!OUV; }
async function ouvGarde(q, t) { try { await (await caches.open('tnr-ouvre')).put(ouvUrl(), new Response(JSON.stringify({u: q === 'rpe' ? './?rpe=1' : './?q=' + q, t: t}))); } catch (e) { /* pas de réserve : tant pis */ } }
async function ouvLire() {
  try {
    if (document.hidden || !('caches' in window)) return; var c = await caches.open('tnr-ouvre'), r = await c.match(ouvUrl()); if (!r) return;
    var x = await r.json(), q = ouvQ(x.u); if (!q || Date.now() - x.t > 6e5 || x.t <= OUV_FINI) { await c.delete(ouvUrl()); return; }
    ouvDemande(q, x.t);
  } catch (e) { /* rien de gardé */ }
}
function ouvDemande(q, t) {
  if (!q || t <= OUV_FINI || (OUV && OUV.q === q)) return;
  OUV = {q: q, t: t, at: Date.now()}; clearInterval(OUV_I); OUV_I = setInterval(ouvTic, 120); ouvTic();
}
function ouvFin() { OUV = null; OUV_FINI = Date.now(); clearInterval(OUV_I); try { caches.open('tnr-ouvre').then(c => c.delete(ouvUrl())).catch(() => {}); } catch (e) { /* rien */ } }
function ouvTic() {
  if (!OUV || document.hidden || window.TNR_SPLASH_ON || document.getElementById('splash')) return;
  // L'appli est restée ouverte depuis la veille : elle repart sur aujourd'hui, et la demande l'attend de l'autre côté.
  if (key(new Date()) !== TODAY) {
    var o = OUV; clearInterval(OUV_I); OUV_I = 0; try { if (S.sheet?.kind === 'note') noteKeep(); if (NOTE_T) noteFlush(); } catch (e) { /* rien */ }
    ouvGarde(o.q, o.t).then(() => { if (window.TNR_LEGER) TNR_LEGER.recharge(); else location.reload(); }); return;
  }
  var q = OUV.q, frais = !!S.rd?.manualFresh;
  if (/^(matin|soir|rpe)$/.test(q) ? !S.rd?.manual || !S.rd?.app || (!frais && Date.now() - OUV.at < 1500) : q === 'point' ? !S.app || !S.tsetReady : !S.app) return;
  ouvFin();
  try { ouvOuvre(q); } catch (e) { console.error(e); if (typeof qhPane === 'function') qhPane(); return; }
  if (!frais && /^(matin|soir)$/.test(q)) ouvRevoir(q, Date.now());
}
function ouvOuvre(q) {
  var note = S.sheet?.kind === 'note';
  if (q === 'matin' || q === 'soir') {
    if (note && S.qm === q && !document.querySelector('#sheet-body .recap')) return;   // déjà devant lui
    if (note && NOTE_T) noteFlush();
    try { if (q === 'matin') localStorage.setItem('tnr-qm', TODAY); } catch (e) { /* rien */ }
    if (S.sheet) closeSheet();
    if (q === 'matin' && M(TODAY, 'mornAt')) { qhPane(); return; }                       // déjà rempli : sa synthèse, avec les autres questionnaires
    draft = {}; S.qmForce = q; if (M(TODAY, 'closed')) S.noteEdit = true; openSheet('note', TODAY); return;
  }
  if (q === 'rpe') {
    if (S.sheet) closeSheet(); draft = {}; S.qmForce = 'soir'; if (M(TODAY, 'closed')) S.noteEdit = true; openSheet('note', TODAY);
    var i = SES_K.find(x => sesInfo(TODAY, x[0])), z = $('#e-ses'); if (i && z) { draft._ses = i[0]; z.innerHTML = noteSessions(TODAY); requestAnimationFrame(() => z.scrollIntoView({block: 'center'})); } return;
  }
  if (S.sheet) closeSheet();
  setTimeout(() => { if (q === 'mental') mnOpen(); else if (q === 'point') pointOpen('', 'gym'); else blnOpen(q === 'mois' ? 'mois' : ''); }, 60);
}
// Ouvert avec la copie du téléphone : quand le serveur répond, la feuille se met à jour, sauf s'il a déjà commencé à la remplir.
function ouvRevoir(q, t) {
  var n = 0, i = setInterval(() => {
    if (++n > 400 || S.sheet?.kind !== 'note' || S.qm !== q || USE_T > t) { clearInterval(i); return; }
    if (S.rd?.manualFresh) { clearInterval(i); if (q === 'matin' && M(TODAY, 'mornAt')) { closeSheet(); qhPane(); } else { draft = {}; S.qmForce = q; if (M(TODAY, 'closed')) S.noteEdit = true; openSheet('note', TODAY); } }
  }, 150);
}
navigator.serviceWorker?.addEventListener('message', e => {
  // « Es-tu réveillée ? » : la page ne répond que si elle a bien ses données ; sinon le gardien en ouvre une neuve.
  if (e.data?.toc) { if (S.rd?.manual && e.ports?.[0]) e.ports[0].postMessage(1); return; }
  var q = ouvQ(e.data?.open); if (q) ouvDemande(q, e.data.t || Date.now());
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) ouvLire(); }); addEventListener('pageshow', ouvLire); addEventListener('focus', ouvLire); document.addEventListener('resume', ouvLire);
{ const q = ouvQ(location.search); if (q) { history.replaceState(history.state, '', location.pathname); ouvDemande(q, Date.now()); } else ouvLire(); }
