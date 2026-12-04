/* ================= v203 : séances de piste du coach au format « une ligne par course », chasse aux bugs ================= */

// 1) Les séances de piste créées depuis le planning du coach : « 100 + 100 + 100 + 100 m » en une seule série devient
//    4 courses de 100 m (4 lignes à valider une par une, comme les séries en muscu). Rien d'autre ne change :
//    mêmes distances, même intensité, même récup. Une seule fois (settings/app.mig203).
const seqSplit = it => { if (!it?.seq || it.seq.length < 2 || (+it.blocks || 1) !== 1 || !it.seq.every(x => x === it.seq[0])) return false;
  it.blocks = it.seq.length; it.seq = [it.seq[0]]; it.reps = it.blocks; it.dist = it.seq[0]; return true; };
(function mig203() {
  const t = setInterval(async () => {
    if (!S.app?.updatedAt || !S.plans || !Object.keys(S.plans).length || typeof dbSet !== 'function') return;
    clearInterval(t); if (S.app.mig203) return;
    let n = 0;
    try {
      for (const p of Object.values(S.plans)) {
        if (p.deleted || p.kind !== 'track' || !(p.coach || /^(csp|athle)-/.test(p.id || ''))) continue;
        const q = structuredClone(p); if (!(q.items || []).map(seqSplit).some(Boolean)) continue;
        q.updatedAt = new Date().toISOString(); S.plans = {...S.plans, [q.id]: q}; await dbSet('plans/' + q.id, q); n++;
      }
      S.app = {...S.app, mig203: true}; await dbSet('settings/app', {...S.app, updatedAt: new Date().toISOString()});
      if (n) { toast(`${n} séance${n > 1 ? 's' : ''} de piste du coach : une ligne par course`); try { render(); if (P.stack.length) paneRender(); } catch (e) {} }
    } catch (e) { /* on réessaiera au prochain lancement */ }
  }, 1500);
})();
