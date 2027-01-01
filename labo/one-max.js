/* ================= Le max suit les séances (bêta v225, demande d'Oscar du 22 décembre) =================
   Une série lourde faite en séance peut remplacer un max, dans les deux sens, et les charges en % suivent :
   · plus haut : une série de 5 répétitions ou moins donne au moins 2,5 % de plus que le max (l'erreur courante d'un RM).
     Le max et les charges suivent tout de suite, sans rien lui demander, quel que soit l'écart (Oscar, 24 décembre).
   · plus bas : 2 séances de suite, séries notées RPE 9 ou plus, au moins 5 % sous le max suivi. Une seule mauvaise séance ne suffit pas.
     Là seulement, l'appli demande avant de baisser.
   · sinon, rien ne change. La toile, elle, ne compte que les vrais tests. */
const xmKey = (id, g) => id + (machineEx(id) && g ? '@' + g : '');
function xmReview() {
  const rm = S.tset?.rm || {}, no = S.tset?.rmNo || {}, seen = new Set(), out = [], from = addDays(TODAY, -28);
  for (const l of logs()) if (l.kind === 'gym' && l.date >= from) for (const it of l.items || []) {
    const id = it.ex, g = machineEx(id) ? l.gym : null, k = xmKey(id, g), b = rm[k]; if (seen.has(k) || !b?.kg || exOf(id).u !== 'kg') continue; seen.add(k);
    const after = [b.date || '', no[k] || ''].sort().at(-1), L = xrLog(id, g).filter(x => x.d > after).sort((a, c) => a.d.localeCompare(c.d)); if (!L.length) continue;
    const top = [...L].sort((a, c) => c.v - a.v)[0], grew = top.v > +b.kg, cur = grew ? top.v : +b.kg, two = L.filter(x => x.rpe >= 9 && (!grew || x.d > top.d)).slice(-2);
    if (two.length === 2 && two.every(x => x.v <= cur * .95)) { const m = Math.max(...two.map(x => x.v)); out.push({id, g, k, old: cur, grew, v: m, d: two[1].d, s: two.map(x => x.s).join(' puis '), rpe: 9}); }
  }
  return out;
}
// Combien de séances à venir suivent ce max toutes seules (en %), et combien ont une charge écrite en kilos.
function xmNext(id, g) { let a = 0, b = 0; for (let i = 1; i <= 60; i++) { const q = sesOf(planForK(addDays(TODAY, i), 'gym')), L = !q || g && q.gym && q.gym !== g ? [] : q.items.filter(it => it.ex === id); if (L.some(it => +it.kg > 0)) b++; else if (L.some(it => +it.pct > 0 || +it.rpe > 0)) a++; } return {a, b}; }
function xmCard() {
  try { const L = xmReview(), W = txCards(); if (!L.length) return W;
    return W + `<article class="card xmax"><span class="eyebrow">Tes séances et tes max</span>${L.slice(0, 3).map(x => { const n = xmNext(x.id, x.g); return `<div class="xmr"><h3>${esc(exOf(x.id).n)}</h3><p class="xmv"><s>${xKg(x.old)}</s> → <b>${xKg(x.v)} kg</b> ${xrPill(x.g)}</p><p>${esc(cap(fmtShort(x.d)))} : ${esc(x.s)}${x.rpe ? `, RPE ${fx(x.rpe, x.rpe % 1 ? 1 : 0)} ou plus` : ''}.</p>${n.a || n.b ? `<p>${n.a ? `${n.a} séance${n.a > 1 ? 's' : ''} à venir en suivront les charges.` : ''}${n.b ? ` ${n.b} avec des kilos écrits : à revoir avec ton préparateur.` : ''}</p>` : ''}
      <div class="btnrow two"><button type="button" class="btn ghost" data-xmno="${esc(x.k)}">Garder ${xKg(x.old)}</button><button type="button" class="btn" data-xmok="${esc(x.k)}">Passer à ${xKg(x.v)}</button></div></div>`; }).join('')}</article>`;
  } catch (e) { return ''; }
}
document.addEventListener('click', async e => {
  const b = e.target.closest?.('[data-xmok],[data-xmno]'); if (!b) return; const ok = 'xmok' in b.dataset, k = ok ? b.dataset.xmok : b.dataset.xmno, x = xmReview().find(y => y.k === k); if (!x) return;
  if (!S.tsetReady) { toast('Tes données ne sont pas encore chargées : réessaie'); return; }
  // Garder un max monté tout seul : on l'écrit, sinon il retomberait sur l'ancien test.
  if (!ok && !x.grew) await saveTset({rmNo: {...(S.tset.rmNo || {}), [k]: x.d}});
  else { const o = S.tset.rm[k], T = tests(), had = T.some(t => t.type === '5rm' && t.ex === x.id && t.date === o.date);
    // L'ancien max, s'il n'était écrit que là, devient une ligne de l'historique : rien ne se perd.
    await saveTset({rm: {...S.tset.rm, [k]: {kg: ok ? x.v : x.old, date: x.d, est: true, from: 'séance'}}, ...(o.date && !had && !o.est ? {tests: [...T, {type: '5rm', ex: x.id, kg: +o.kg, reps: 1, date: o.date, ...(x.g ? {gym: x.g} : {})}]} : {})}); }
  toast(ok ? `${exOf(x.id).n} : ${xKg(x.v)} kg, tes charges suivent` : `${exOf(x.id).n} : on garde ${xKg(x.old)} kg`, 3600); if (P.stack.length) paneRender(); renderMod(true);
});
