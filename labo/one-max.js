/* ================= Le max suit les séances (bêta v225, demande d'Oscar du 22 décembre) =================
   Une série lourde faite en séance peut remplacer un max, dans les deux sens, et les charges en % suivent :
   · plus haut : une série de 5 répétitions ou moins donne au moins 2,5 % de plus que le max (l'erreur courante d'un RM).
     Les charges suivent tout de suite ; au-delà de + 15 %, c'est sans doute une faute de frappe : rien ne bouge sans son accord.
   · plus bas : 2 séances de suite, séries notées RPE 9 ou plus, au moins 5 % sous le max. Une seule mauvaise séance ne suffit pas.
   · sinon, rien ne change. La toile, elle, ne compte que les vrais tests. */
const xmKey = (id, g) => id + (machineEx(id) && g ? '@' + g : '');
function xmReview() {
  const rm = S.tset?.rm || {}, no = S.tset?.rmNo || {}, seen = new Set(), out = [], from = addDays(TODAY, -28);
  for (const l of logs()) if (l.kind === 'gym' && l.date >= from) for (const it of l.items || []) {
    const id = it.ex, g = machineEx(id) ? l.gym : null, k = xmKey(id, g), b = rm[k]; if (seen.has(k) || !b?.kg || exOf(id).u !== 'kg') continue; seen.add(k);
    const after = [b.date || '', no[k] || ''].sort().at(-1), L = xrLog(id, g).filter(x => x.d > after).sort((a, c) => a.d.localeCompare(c.d)); if (!L.length) continue;
    const top = [...L].sort((a, c) => c.v - a.v)[0], two = L.filter(x => x.rpe >= 9).slice(-2);
    if (top.v >= b.kg * 1.025) out.push({id, g, k, old: +b.kg, v: top.v, d: top.d, s: top.s, rpe: top.rpe, up: true, odd: top.v > b.kg * 1.15});
    else if (two.length === 2 && two.every(x => x.v <= b.kg * .95)) { const m = Math.max(...two.map(x => x.v)); out.push({id, g, k, old: +b.kg, v: m, d: two[1].d, s: two.map(x => x.s).join(' puis '), rpe: 9, up: false}); }
  }
  return out;
}
// Combien de séances à venir suivent ce max toutes seules (en %), et combien ont une charge écrite en kilos.
function xmNext(id, g) { let a = 0, b = 0; for (let i = 1; i <= 60; i++) { const q = sesOf(planForK(addDays(TODAY, i), 'gym')), L = !q || g && q.gym && q.gym !== g ? [] : q.items.filter(it => it.ex === id); if (L.some(it => +it.kg > 0)) b++; else if (L.some(it => +it.pct > 0 || +it.rpe > 0)) a++; } return {a, b}; }
function xmCard() {
  try { const L = xmReview(); if (!L.length) return '';
    return `<article class="card xmax"><span class="eyebrow">Tes séances et tes max</span>${L.slice(0, 3).map(x => { const n = xmNext(x.id, x.g); return `<div class="xmr"><h3>${esc(exOf(x.id).n)}</h3><p class="xmv"><s>${xKg(x.old)}</s> → <b>${xKg(x.v)} kg</b> ${xrPill(x.g)}</p><p>${x.odd ? 'Écart énorme : vérifie la charge notée. ' : ''}${esc(cap(fmtShort(x.d)))} : ${esc(x.s)}${x.rpe ? `, RPE ${fx(x.rpe, x.rpe % 1 ? 1 : 0)}${x.up ? '' : ' ou plus'}` : ''}.</p>${n.a || n.b ? `<p>${n.a ? `${n.a} séance${n.a > 1 ? 's' : ''} à venir en suivront les charges.` : ''}${n.b ? ` ${n.b} avec des kilos écrits : à revoir avec ton préparateur.` : ''}</p>` : ''}
      <div class="btnrow two"><button type="button" class="btn ghost" data-xmno="${esc(x.k)}">Garder ${xKg(x.old)}</button>${x.odd ? `<button type="button" class="btn" data-xrm="${esc(x.k)}">Noter un test</button>` : `<button type="button" class="btn" data-xmok="${esc(x.k)}">Passer à ${xKg(x.v)}</button>`}</div></div>`; }).join('')}</article>`;
  } catch (e) { return ''; }
}
document.addEventListener('click', async e => {
  const b = e.target.closest?.('[data-xmok],[data-xmno]'); if (!b) return; const ok = 'xmok' in b.dataset, k = ok ? b.dataset.xmok : b.dataset.xmno, x = xmReview().find(y => y.k === k); if (!x) return;
  if (!S.tsetReady) { toast('Tes données ne sont pas encore chargées : réessaie'); return; }
  if (!ok) await saveTset({rmNo: {...(S.tset.rmNo || {}), [k]: x.d}});
  else { const o = S.tset.rm[k], T = tests(), had = T.some(t => t.type === '5rm' && t.ex === x.id && t.date === o.date);
    // L'ancien max, s'il n'était écrit que là, devient une ligne de l'historique : rien ne se perd.
    await saveTset({rm: {...S.tset.rm, [k]: {kg: x.v, date: x.d, est: true, from: 'séance'}}, ...(o.date && !had && !o.est ? {tests: [...T, {type: '5rm', ex: x.id, kg: +o.kg, reps: 1, date: o.date, ...(x.g ? {gym: x.g} : {})}]} : {})}); }
  toast(ok ? `${exOf(x.id).n} : ${xKg(x.v)} kg, tes charges suivent` : `${exOf(x.id).n} : on garde ${xKg(x.old)} kg`, 3600); if (P.stack.length) paneRender(); renderMod(true);
});
