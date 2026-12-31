/* ================= Test de mobilité complet (v234, décembre 2026) =================
   10 positions faciles (labo/one-outils.js), sans rien poser sur soi : on regarde la vidéo, on prend la position, on touche
   ce qu'on voit. Une note par zone, par côté, et une note globale ; puis les 3 zones à travailler. Le même test chaque mois
   donne la tendance (Training › Tendances). L'échelle en % est la nôtre : elle sert à se comparer à soi-même. */
const MOB_ALL = ['chevc', 'squat', 'sol', 'jambe', 'cuisse', 'rote', 'roti', 'thor', 'epm', 'epd'];
const MBF = {on: false, i: 0, R: {}};
const mobPct = (k, v, c) => { const T = MOB_T[k]; return v == null || !T ? null : c != null && T.C ? mobCm(k, c) : T.cm ? Math.max(0, Math.min(100, Math.round((v - T.z) / (T.ok - T.z) * 100))) : T.O[v]?.[2] ?? null; };
// L'état à la date D : la dernière mesure de chaque mouvement (6 mois au plus), chaque côté en %, et la note globale.
function mobState(D = TODAY, R) {
  const Z = MOB_ALL.map(k => { const l = R ? (R[k] ? {...R[k], date: TODAY} : null) : tests().filter(t => t.type === 'mob' && t.k === k && t.date <= D && t.date > addDays(D, -182)).sort((a, b) => b.date.localeCompare(a.date))[0]; return l ? {k, n: MOB_T[k].n, ...mobPut(l), pG: mobPct(k, l.G, l.cG), pD: mobPct(k, l.D, l.cD), date: l.date} : null; }).filter(Boolean);
  return Z.length ? {Z, n: Z.length, s: Math.round(oMean(Z.flatMap(z => [z.pG, z.pD]))), date: Z.map(z => z.date).sort().at(-1)} : null;
}
const mobCol = p => p >= 85 ? 'var(--good)' : p >= 60 ? 'var(--warn)' : 'var(--bad)';
const mobBars = Z => `<div class="mbz">${Z.map(z => `<div><b>${esc(z.n)}</b>${(MOB_T[z.k].uni ? [['', z.pG]] : [['G', z.pG], ['D', z.pD]]).map(([s, p]) => `<span>${s ? `<i>${s}</i>` : ''}<em><u style="width:${p}%;background:${mobCol(p)}"></u></em><small>${p} %</small></span>`).join('')}</div>`).join('')}</div>`;
const mobTodo = Z => [...Z].sort((a, b) => Math.min(a.pG, a.pD) - Math.min(b.pG, b.pD)).filter(z => Math.min(z.pG, z.pD) < 95 || Math.abs(z.pG - z.pD) >= 12).slice(0, 3);
function mobPlan(Z) { const L = mobTodo(Z); return `<div class="sec-label">À travailler en premier</div>${L.length ? `<div class="list">${L.map(z => { const d = z.pG - z.pD, s = MOB_T[z.k].uni ? '' : Math.abs(d) >= 12 ? (d < 0 ? ', surtout à gauche' : ', surtout à droite') : ', des deux côtés'; return `<div class="row"><span class="l"><b>${esc(z.n)}</b><span class="xsub">${esc(MOB_T[z.k].ex)}${s}</span></span></div>`; }).join('')}</div>` : '<div class="card"><p style="margin:0">Tout est souple et équilibré. Entretiens, c\'est tout.</p></div>'}`; }
const mobHist = () => { const days = [...new Set(tests().filter(t => t.type === 'mob' && MOB_T[t.k]).map(t => t.date))].sort(); return days.map(d => ({d, v: mobState(d).s, ok: true})); };
function mobFull() {
  Object.assign(MBF, {on: false, i: 0, R: {}}); mobPick(null); OT.demo = false;
  openPane({title: 'Test de mobilité', inf: 'mob', onClose: () => { MBF.on = false; }, render: mbfHtml});
}
function mbfHtml() {
  if (MBF.on && MOB.k) {
    const top = `<div class="mbtop"><span>${MBF.i + 1} sur ${MOB_ALL.length}</span><div class="otdots">${MOB_ALL.map((k, i) => `<i class="${i < MBF.i ? 'on' : i === MBF.i ? 'cur' : ''}"></i>`).join('')}</div></div>`;
    return `${top}${mobClip(MOB.k)}${mobAsk()}<button type="button" class="btn" style="margin-top:12px" data-mbnext ${mobOk() ? '' : 'disabled'}>${MBF.i + 1 < MOB_ALL.length ? 'Suivant' : 'Voir mon résultat'}</button>
      <div class="mbnav">${MBF.i ? '<button type="button" class="btn ghost" data-mbback>Retour</button>' : ''}<button type="button" class="btn ghost" data-mbskip>Passer</button></div>`;
  }
  if (MBF.on) { const st = mobState(TODAY, MBF.R); if (!st) return '<div class="card" style="margin-top:14px"><p style="margin:0">Aucun mouvement mesuré.</p></div>';
    return `<div class="card xlast"><b class="xbigv">${st.s} %</b><p>${st.n === MOB_ALL.length ? 'Ta mobilité' : `Ta mobilité sur ${st.n} mouvement${st.n > 1 ? 's' : ''}`}</p>${mobBars(st.Z)}</div>
      <button type="button" class="btn" data-mbsave style="margin-top:12px">Enregistrer</button>${mobPlan(st.Z)}`; }
  const st = mobState(), H = mobHist();
  return `<div class="card xlast">${st ? `<b class="xbigv">${st.s} %</b><p>${esc(cap(xAgo(st.date)))}${st.n < MOB_ALL.length ? ` · ${st.n} mouvements sur ${MOB_ALL.length}` : ''}</p>${H.length > 1 ? xCurve(H.slice(-12), v => Math.round(v) + ' %') : ''}${mobBars(st.Z)}` : `<b class="xbigv no">Pas encore testé</b><p>10 positions faciles.</p>`}</div>
    <div class="xacts two"><button type="button" data-mbgo="go">${xIc('mob')}<b>Test complet</b><small>10 min</small></button><button type="button" data-xo="mob">${xIc('list')}<b>Un seul</b><small>1 min</small></button></div>
    ${st ? mobPlan(st.Z) : ''}
    <div class="sec-label">Comprendre</div><div class="card xfilm"><table><tr><td>À quoi ça sert</td><td>voir ce qui te bloque, et le côté le plus raide</td></tr><tr><td>Quand</td><td>chaque mois, à la maison, à froid, à la même heure</td></tr><tr><td>100 %</td><td>le repère de souplesse du mouvement, pas un record</td></tr><tr><td>Vrai progrès</td><td>2 cm à la cheville, 3 cm ou un cran ailleurs</td></tr><tr><td>Matériel</td><td>un mur, une chaise, un lit, une règle</td></tr></table></div>`;
}
function mbfNext(k0) { MBF.i = k0; const k = MOB_ALL[k0]; mobPick(k || null); if (k && MBF.R[k]) Object.assign(MOB, MBF.R[k]); if (!k) { oBeep(660, .12); oBeep(880, .12, .5, .16); oBeep(1180, .2, .5, .32); } paneRender(); $('#pane-scroll').scrollTop = 0; }
/* La tendance, pour Training › Tendances : un point par période où un test a été fait. */
function mobTrend(B) {
  try {
    const at = b => { const L = tests().filter(t => t.type === 'mob' && t.date >= b.a && t.date <= b.b); return L.length ? mobState(b.b) : null; }, pts = B.map(b => ({k: b.a, v: at(b)?.s ?? null, lab: b.lab, tip: b.tip})), on = pts.filter(p => p.v != null), st = mobState(), H = mobHist(), pv = H.length > 1 ? H.at(-1).v - H.at(-2).v : null;
    return `<div class="card pc6 mobt"><div class="chead"><span class="eyebrow">Mobilité${iB('mob')}</span>${st ? `<b class="num">${st.s} %${pv ? ` <small style="color:${pv > 0 ? 'var(--good)' : 'var(--warn)'}">${pv > 0 ? '+' : '−'}${Math.abs(pv)}</small>` : ''}</b>` : ''}</div>
      ${st ? `${on.length ? chart(pts, {color: 'var(--accent)', dec: 0, unit: '%'}) : '<p class="xnote">Pas de test sur cette période.</p>'}${mobBars(st.Z)}` : '<p style="margin:8px 0 0">Fais ton premier test : la courbe commence là.</p>'}
      <button type="button" class="btn ghost" style="margin-top:12px" data-xo="mbf">${st ? 'Ouvrir le test' : 'Faire le test'}</button></div>`;
  } catch (e) { return ''; }
}
document.addEventListener('click', async e => {
  const at = q => e.target.closest?.(q); let b;
  if ((b = at('[data-mbgo]'))) { rcAudio(); MBF.on = true; MBF.R = {}; mbfNext(0); return; }
  if (at('[data-mbback]')) { mbfNext(MBF.i - 1); return; }
  if (at('[data-mbskip]')) { delete MBF.R[MOB.k]; mbfNext(MBF.i + 1); return; }
  if (at('[data-mbnext]')) { if (!mobOk()) return; MBF.R[MOB.k] = mobPut(MOB); mbfNext(MBF.i + 1); return; }
  if (at('[data-mbsave]')) { if (!S.tsetReady) { toast('Tes données ne sont pas encore chargées : réessaie'); return; }
    const R = Object.entries(MBF.R).map(([k, v]) => ({date: TODAY, type: 'mob', k, ...v, full: true})), ks = new Set(Object.keys(MBF.R)); await saveTset({tests: [...tests().filter(t => !(t.type === 'mob' && t.date === TODAY && ks.has(t.k))), ...R]}); toast('Test enregistré'); MBF.on = false; paneRender(); }
});
