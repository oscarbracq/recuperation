/* ================= v237 · L'appli ne se bloque plus =================
   Mesuré le 23/12/2026 sur un téléphone simulé (processeur ralenti 4 fois) : à l'ouverture, l'appli était bloquée 21 secondes
   en tout, parce que chaque donnée reçue relançait tous les calculs, et que chaque calcul relisait toutes les séances.
   · Pendant qu'UNE page se prépare, chaque résultat n'est calculé qu'une fois (inPass / passMemo, dans sprint-lab.html).
     La mémoire est vidée dès que la page est prête : rien d'ancien ne peut s'afficher.
   Ce fichier est chargé en dernier : il entoure les fonctions dans leur version finale. */
(() => {
  const W = window, memo = (n, copy) => { if (typeof W[n] === 'function') W[n] = passMemo(n, W[n], copy); };
  ['recovery', 'bodyRec', 'feelScore', 'dayForm', 'formNow', 'efDay', 'en3Day', 'efUse', 'efOth', 'loadDay', 'fuelGoal', 'dayTotals', 'fuelOk', 'fuelGap', 'fday', 'waterOf', 'tdvLast', 'tdvNumFor', 'energyWeek', 'needDay', 'planForK', 'sesInfo', 'maxPain', 'wkStats', 'repDay', 'gymAct', 'trackAct', 'bedGoal', 'effortDay', 'planItems', 'homeGreeting', 'wkFriday', 'btSes', 'btDay', 'btNight', 'btUse', 'btHabit', 'actsOwn', 'manActs', 'clsDue'].forEach(n => memo(n));
  ['base', 'avgN', 'sumN'].forEach(n => memo(n));
  // Charge des muscles et séance de récup du jour : recalculées à chaque case du tableau de la semaine (100 ms sur un téléphone).
  const by = (n, id) => { const f = W[n]; if (typeof f !== 'function') return; W[n] = function (...a) { if (!PASS.d) return f.apply(this, a); const k = n + '|' + id(...a); if (!PASS.m.has(k)) PASS.m.set(k, f.apply(this, a)); return PASS.m.get(k).slice(); }; };
  by('musState', end => (end ?? TODAY) + '|' + (S.msrc || 'all')); by('recSteps', k => k);
  // Chaque page a son nom : ses graphiques gardent les mêmes numéros d'un dessin à l'autre (chPre, dans sprint-lab.html).
  const P1 = {vHome: () => 'h', vTests: () => 'x', vT: () => 'T' + S.ttab, vF: () => 'N' + S.ftab, vToday: () => 'Rt', vTrends: () => 'Rr', vRSess: () => 'Rs', vRLib: () => 'Rl', vReports: () => 'Rb', vProfile: () => 'Rp', detailBody: () => 'd', footer: () => 'f', paneRender: () => 'p' + P.stack.length,
    // Le résumé pour les coachs et le bilan de la semaine se recalculent tout seuls (15 s après l'ouverture, puis régulièrement) : ils gelaient l'écran une demi-seconde sur un téléphone.
    aiContext: () => 'ai', aiStep: () => 'ai', wkSig: () => 'ws'};
  // Avant, des résultats restaient en mémoire d'une page à l'autre. Le besoin d'énergie calculé AVANT que le profil soit chargé
  // restait affiché : l'objectif du jour passait de 2 890 à 2 720 kcal selon l'ordre d'arrivée des données. Chaque page repart à neuf.
  PASS.start = () => { chId = duId = 0; EW.c = {}; REST = null; SLOTC.t = 0; JRG = {}; for (const k in INT_C) delete INT_C[k]; };
  for (const n in P1) if (typeof W[n] === 'function') W[n] = inPass(W[n], P1[n]);
})();
