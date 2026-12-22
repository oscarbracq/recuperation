/* ================= Un repas = une page : ses jauges, ses aliments, ses assiettes (bêta v225, décembre 2026) =================
   · Jauges : Min, Opti et Max pour la journée ; Opti seul pour un repas. Elles ne viennent pas de ce
     qu'il mange d'habitude, mais de la science, de son poids et de sa journée :
     protéines 1,6 / 2 / 2,4 g/kg (Morton 2018, Jäger 2017), en 4 prises de 0,3 à 0,6 g/kg (Schoenfeld et Aragon 2018) ;
     lipides 20 / 28 / 35 % des kcal (Thomas 2016) ; glucides : le reste des kcal, avec 4 à 6 g/kg un jour d'entraînement
     et 3 à 5 g/kg sinon (Burke 2019). Plus de glucides avant et après les séances, moins de gras juste avant.
     La répartition entre les repas (poids de chaque repas) est notre choix, pas une norme.
   · Une assiette : la photo est lue par Claude dans une page privée (abonnement, aucune API payante), puis revient ici. */
const RP_URL = 'https://claude.ai/artifact/EtcK6Ap7C7QZsBrvcXDbZZ';
const RPS = {m: null, L: []};
const RPC = {p: ['Protéines', '#E0352B'], c: ['Glucides', '#2F7BF5'], f: ['Lipides', '#E8900A']};
function repDay(k) {
  const E = energyWeek(k), tr = trainDay(k), goal = S.fset.goal || 'maintain', w = E.w, real = k <= TODAY ? activeKcal(k, w, E.age, E.bmr) : 0, act = Math.max(tr ? E.aT : E.aR, real || 0);
  const kcal = E.rest + act + ({cut: -400, maintain: 0, gain: 250}[goal] || 0), p = [1.6 * w, (goal === 'cut' ? 2.2 : 2) * w, 2.4 * w], f = [kcal * .2 / 9, kcal * .28 / 9, kcal * .35 / 9], lo = (tr ? 4 : 3) * w;
  const c = Math.max(lo * 1.05, (kcal - p[1] * 4 - f[1] * 9) / 4); return {kcal, w, tr, p, f, c: [lo, c, Math.max(c * 1.15, (tr ? 6 : 5) * w)]};
}
// Les séances du jour, en minutes : celles du planning.
const repSes = k => dayPlan(k).filter(x => x.c === 'muscu' || x.c === 'athle').map(x => ({a: tmin(x.a), b: tmin(x.b), n: x.c === 'muscu' ? 'muscu' : 'piste', at: x.a}));
function repMoment(k, m) { const a = mealBlk(m, k)?.a, t = a ? tmin(a) : null; if (t == null) return {}; const Z = repSes(k), pre = Z.find(s => s.a - t >= 20 && s.a - t <= 270), post = Z.find(s => t - s.b >= -5 && t - s.b <= 150); return {pre, gap: pre ? pre.a - t : null, post}; }
function repGoal(k, m) {
  const D = repDay(k), B = {breakfast: [1, 1], lunch: [1.1, 1.1], snack: [.8, .8], dinner: [1.1, 1.1]}, W = MEALS.map(([x]) => { const o = repMoment(k, x), [c, f] = B[x]; return {x, c: c * (1 + (o.pre ? .25 : 0) + (o.post ? .25 : 0)), f: f * (o.pre ? (o.gap < 150 ? .55 : .8) : 1)}; });
  const sc = W.reduce((a, x) => a + x.c, 0), sf = W.reduce((a, x) => a + x.f, 0), me = W.find(x => x.x === m), o = repMoment(k, m);
  const r = {p: [.3 * D.w, D.p[1] / 4, .6 * D.w], c: D.c.map(v => v * me.c / sc), f: D.f.map(v => v * me.f / sf)};
  r.why = o.pre && o.post ? 'Entre deux séances : des glucides, peu de gras.' : o.pre ? `Avant ta ${o.pre.n} de ${tfr(o.pre.at)} : des glucides, peu de gras.` : o.post ? `Après ta ${o.post.n} : glucides et protéines pour récupérer.` : D.tr ? 'Loin de tes séances : un repas équilibré.' : 'Jour sans séance : un peu moins de glucides.'; return r;
}
// Une jauge, comme Oscar l'a demandée : au-dessus, un petit trait et les grammes où il en est ; dans la barre, des traits discrets ;
// dessous, en petit et en gris, Min / Opti / Max pour la journée, ou Opti seul pour un repas (one). Rien d'autre, pas même « g ».
// La partie claire = ce qui s'ajouterait (assiette) ou ce qui est prévu.
function repBar(k, v, G, add = 0, plan = false, one = false) {
  const t = v + add, L = one ? [['Opti', G[1]]] : [['Min', G[0]], ['Opti', G[1]], ['Max', G[2]]], mx = Math.max(L.at(-1)[1] * (one ? 1.3 : 1.12), t * 1.06), X = x => Math.min(100, x / mx * 100).toFixed(1);
  return `<div class="rpb" style="--mc:${RPC[k][1]}" role="img" aria-label="${RPC[k][0]} : ${fx(t)} g. ${L.map(([n, x]) => ({Min: 'Minimum', Opti: 'Optimal', Max: 'Maximum'})[n] + ' ' + fx(x)).join(', ')}."><b>${RPC[k][0]}</b>
    <div class="n"><i style="left:${X(t)}%"></i><span style="left:clamp(8px,${X(t)}%,calc(100% - 12px))">${fx(t)}</span></div>
    <div class="t">${add || plan ? `<u class="a" style="width:${X(t)}%"></u>` : ''}${plan ? '' : `<u class="v" style="width:${X(v)}%"></u>`}${L.map(([, x]) => `<em style="left:${X(x)}%"></em>`).join('')}</div>
    <div class="l">${L.map(([n, x]) => `<span style="left:${X(x)}%">${n}<br>${fx(x)}</span>`).join('')}</div></div>`;
}
const repSum = L => L.reduce((t, x) => ({kcal: t.kcal + +x.kcal, p: t.p + +x.p, c: t.c + +x.c, f: t.f + +x.f}), {kcal: 0, p: 0, c: 0, f: 0});
const repBars = (t, G, add, plan, one) => `<div class="rpbs">${['p', 'c', 'f'].map(x => repBar(x, t[x], G[x], add ? add[x] : 0, plan, one)).join('')}</div>`;
function repDayBars(k, t) { try { return repBars(t, repDay(k)); } catch (e) { console.error(e); return ''; } }
const repItems = (k, m) => (fday(k).items || []).map((it, i) => ({...it, i})).filter(it => it.meal === m);
const repLater = (k, m) => { const a = mealBlk(m, k)?.a; return k === TODAY && a && tmin(a) > new Date().getHours() * 60 + new Date().getMinutes(); };
const RPCROSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg>';
const repList = L => `<div class="list rpl">${L.map(it => `<div class="rprow"><button type="button" class="rowbtn" data-fitem="${it.i}"><span><b>${esc(it.n)}</b><span class="meta">${fx(it.g)} g · P ${fx(it.p)} · G ${fx(it.c)} · L ${fx(it.f)}</span></span><span class="kc">${fx(it.kcal)}</span></button><button type="button" class="rpx" data-rpdel="${it.i}" aria-label="Retirer ${esc(it.n)}">${RPCROSS}</button></div>`).join('')}</div>`;
const repOff = (L, m) => L.length > 1 ? `<button type="button" class="rpall" data-rpall="${m}">Tout retirer</button>` : '';

function repPane(m) {
  openPane({title: mealLab(m, S.fday), rep: m, render: () => {
    const k = S.fday, L = repItems(k, m), t = repSum(L), G = repGoal(k, m), D = repDay(k), a = mealBlk(m, k)?.a, later = repLater(k, m) && L.length > 0, lab = mealLab(m, k).toLowerCase(), y = (fday(addDays(k, -1)).items || []).some(it => it.meal === m), pl = k >= FUEL_PLAN_FROM && menuFor(k).some(it => it.meal === m);
    return `<div class="card rpcard"><div class="rph"><b>${fx(t.kcal)}<small> / ${fx(fuelGoal(k).kcal)} kcal</small></b><span>${a ? tfr(a) : ''}${later ? ' · prévu' : ''}${k === TODAY ? '' : ' · ' + esc(fmtShort(k))}</span></div>${repBars(t, G, null, later, true)}</div>
      <div class="rph2"><span class="sec-label">Dans ce repas</span>${repOff(L, m)}</div>
      ${L.length ? repList(L) : `<div class="list"><p class="rpnone">Rien pour l'instant.</p>${pl ? `<button type="button" class="addbtn" data-fplanmeal="${m}">Remettre le ${esc(lab)} du plan</button>` : ''}${y ? `<button type="button" class="addbtn" data-fcopy="${m}">Reprendre celui de la veille</button>` : ''}</div>`}
      <div class="btnrow two rpbtn"><button type="button" class="btn ghost" data-fadd="${m}">Ajouter un aliment</button><button type="button" class="btn" data-rpplate="${m}">Ajouter une assiette</button></div>
      <details class="card xfilm" style="margin-top:14px"><summary>D'où viennent ces repères</summary><table><tr><td>Ce repas</td><td>${esc(G.why)}</td></tr><tr><td>Protéines</td><td>1,6 à 2,4 g par kilo et par jour, en 4 prises</td></tr><tr><td>Glucides</td><td>${D.tr ? 'dès 4' : 'dès 3'} g par kilo aujourd'hui, plus autour des séances</td></tr><tr><td>Lipides</td><td>20 à 35 % des calories, moins juste avant une séance</td></tr><tr><td>Ta journée</td><td>${fx(D.kcal)} kcal, pour ${fx(D.w, 1)} kg</td></tr></table></details>`; }});
}

/* ---------- ajouter une assiette ---------- */
const RP_KEY = 'tnr-assiette';
const rpSaved = () => { try { const o = JSON.parse(localStorage.getItem(RP_KEY) || 'null'); return o && Date.now() - o.t < 36e5 * 6 ? o : null; } catch (e) { return null; } };
const rpKeep = () => { try { localStorage.setItem(RP_KEY, JSON.stringify({m: RPS.m, k: S.fday, L: RPS.L, t: Date.now()})); } catch (e) {} };
const rpNum = (v, max) => Math.max(0, Math.min(max, +v || 0));
// Le texte rendu par Claude devient des assiettes propres : seulement des noms courts et des nombres entrent dans l'appli.
function rpParse(txt) {
  let s = String(txt || '').trim(); const h = s.match(/assiette=([\w-]+)/);
  if (h) try { s = new TextDecoder().decode(Uint8Array.from(atob(h[1].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))); } catch (e) { return null; }
  s = s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1); let j; try { j = JSON.parse(s); } catch (e) { return null; }
  if (j?.tnr !== 'assiette' || !Array.isArray(j.plates)) return null;
  const L = j.plates.slice(0, 8).map(p => ({n: String(p?.n || 'Assiette').slice(0, 60), pm: rpNum(p?.pm, 60), items: (Array.isArray(p?.items) ? p.items : []).slice(0, 30).map(i => ({n: String(i?.n || '').slice(0, 70), g: Math.round(rpNum(i?.g, 2000)), kcal: Math.round(rpNum(i?.kcal, 5000)), p: +rpNum(i?.p, 400).toFixed(1), c: +rpNum(i?.c, 600).toFixed(1), f: +rpNum(i?.f, 400).toFixed(1)})).filter(i => i.n && i.g > 0)})).filter(p => p.items.length);
  return L.length ? L : null;
}
function rpIn(txt) { const L = rpParse(txt); if (!L) { toast('Je ne trouve pas d\'assiette dans ce texte'); return false; } RPS.L.push(...L); rpKeep(); toast(L.length > 1 ? L.length + ' assiettes reçues' : 'Assiette reçue'); return true; }
function platePane(m) {
  const o = rpSaved(); RPS.m = m; RPS.L = o && o.m === m && o.k === S.fday ? o.L || [] : []; rpKeep();
  openPane({title: 'Ajouter une assiette', rep: m, plate: true, render: () => {
    const k = S.fday, L = repItems(k, m), t = repSum(L), add = repSum(RPS.L.flatMap(p => p.items)), G = repGoal(k, m), n = RPS.L.length, pm = n ? Math.max(...RPS.L.map(p => p.pm || 0)) : 0;
    return `<div class="card rpcard"><div class="rph"><b>${fx(t.kcal + add.kcal)}<small> / ${fx(fuelGoal(k).kcal)} kcal</small></b><span>${esc(mealLab(m, k))}${n ? `<br>dont ${fx(add.kcal)} en photo` : ''}</span></div>${repBars(t, G, n ? add : null, false, true)}${pm ? `<p class="rpwhy">Lu sur photo : vrai à ${fx(pm)} % près environ.</p>` : ''}</div>
      ${n ? `<button type="button" class="btn" style="margin-top:12px" data-rpadd>${n > 1 ? `Ajouter les ${n} assiettes` : 'Ajouter l\'assiette'}</button>` : ''}
      ${RPS.L.map((p, i) => `<div class="rph2"><span class="sec-label">${esc(p.n)}</span><button type="button" class="rpall" data-rppx="${i}">Retirer</button></div><div class="list rpl">${p.items.map((it, j) => `<div class="rprow"><div class="rowbtn"><span><b>${esc(it.n)}</b><span class="meta">P ${fx(it.p)} · G ${fx(it.c)} · L ${fx(it.f)} · ${fx(it.kcal)} kcal</span></span><label class="rpg"><input inputmode="numeric" value="${it.g}" data-rpg="${i}.${j}" aria-label="Grammes de ${esc(it.n)}">g</label></div><button type="button" class="rpx" data-rpix="${i}.${j}" aria-label="Retirer ${esc(it.n)}">${RPCROSS}</button></div>`).join('')}</div>`).join('')}
      <div class="sec-label">${n ? 'Une autre assiette' : 'Ton assiette en photo'}</div>
      <div class="xacts" style="grid-template-columns:1fr 1fr"><button type="button" data-rpgo>${xIc('vid')}<b>Photo</b><small>prendre ou importer</small></button><button type="button" data-rppaste>${xIc('imp')}<b>Coller</b><small>l'assiette copiée</small></button></div>
      ${n ? '' : '<ol class="otl rphow"><li>« Photo » ouvre ta page Claude : une ou plusieurs assiettes.</li><li>Claude estime chaque ingrédient, sauces comprises.</li><li>« Envoyer dans l\'appli » te ramène ici, avec les jauges.</li></ol>'}
      ${L.length ? `<div class="rph2"><span class="sec-label">Déjà dans ce repas</span>${repOff(L, m)}</div>${repList(L)}` : ''}`; }});
}
async function rpAdd() {
  const k = S.fday, m = RPS.m, d = structuredClone(fday(k)), n = RPS.L.length; if (!n) return; d.items ||= [];
  for (const p of RPS.L) for (const it of p.items) d.items.push({n: it.n, g: it.g, kcal: it.kcal, p: it.p, c: it.c, f: it.f, meal: m, food: null, photo: true});
  RPS.L = []; try { localStorage.removeItem(RP_KEY); } catch (e) {}
  const w = saveDay(k, d); if (P.stack.at(-1)?.plate) { closePane(); if (!P.stack.length) repPane(m); } if (P.stack.at(-1)?.rep) paneRender(); await w; toast(n > 1 ? n + ' assiettes ajoutées' : 'Assiette ajoutée');
}
function rpOpen() {
  rpKeep(); if (/Android/i.test(navigator.userAgent)) location.href = 'intent://' + RP_URL.replace(/^https:\/\//, '') + '#Intent;scheme=https;package=com.anthropic.claude;S.browser_fallback_url=' + encodeURIComponent(RP_URL) + ';end'; else window.open(RP_URL, '_blank', 'noopener');
}
// Après une quantité modifiée ou un aliment ajouté : on revient à la page du repas, pas à l'écran d'avant.
function repBack() { if (!P.stack.some(v => v.rep)) return false; while (P.stack.length && !P.stack.at(-1).rep) closePane(); return true; }
// Une assiette qui arrive par le lien de la page Claude, ou par « Partager » : elle attend que les données soient là.
async function rpArrive(txt) {
  for (let i = 0; i < 240 && !(S.status === 'ready' && S.tsetReady); i++) await new Promise(r => setTimeout(r, 250));
  if (S.status !== 'ready') return;
  const o = rpSaved(), h = new Date().getHours(), m = o?.m || (h < 11 ? 'breakfast' : h < 15 ? 'lunch' : h < 19 ? 'snack' : 'dinner'), k = o && o.k <= TODAY ? o.k : TODAY;
  closeAllPanes(); go('N'); setTab('today'); S.fday = k; renderMod(true); repPane(m); platePane(m); if (rpIn(txt)) paneRender();
}
function rpHash() { if (!/^#assiette=/.test(location.hash)) return; const x = location.hash; history.replaceState(null, '', location.pathname + location.search); rpArrive(x); }
addEventListener('hashchange', rpHash); setTimeout(rpHash, 0);
document.addEventListener('click', async e => {
  const at = q => e.target.closest?.(q); let b;
  if ((b = at('[data-repm]'))) { repPane(b.dataset.repm); return; }
  if ((b = at('[data-rpplate]'))) { platePane(b.dataset.rpplate); return; }
  if ((b = at('[data-rpdel]'))) { const d = structuredClone(fday(S.fday)), x = d.items[+b.dataset.rpdel]; d.items.splice(+b.dataset.rpdel, 1); saveDay(S.fday, d); toast(`${x?.n || 'Aliment'} retiré`); return; }
  if ((b = at('[data-rpall]'))) { const d = structuredClone(fday(S.fday)); d.items = (d.items || []).filter(it => it.meal !== b.dataset.rpall); saveDay(S.fday, d); toast('Repas vidé'); return; }
  if ((b = at('[data-rppx]'))) { RPS.L.splice(+b.dataset.rppx, 1); rpKeep(); paneRender(); return; }
  if ((b = at('[data-rpix]'))) { const [i, j] = b.dataset.rpix.split('.').map(Number); RPS.L[i].items.splice(j, 1); if (!RPS.L[i].items.length) RPS.L.splice(i, 1); rpKeep(); paneRender(); return; }
  if (at('[data-rpadd]')) { rpAdd(); return; }
  if (at('[data-rpgo]')) { rpOpen(); return; }
  if (at('[data-rppaste]')) { let t = ''; try { t = await navigator.clipboard.readText(); } catch (err) { t = prompt('Colle ici l\'assiette copiée') || ''; } if (t && rpIn(t)) paneRender(); }
});
document.addEventListener('change', e => {
  const v = e.target.dataset?.rpg; if (!v) return; const [i, j] = v.split('.').map(Number), it = RPS.L[i]?.items[j], g = Math.round(+String(e.target.value).replace(',', '.')); if (!it || !(g > 0 && g <= 2000)) { paneRender(); return; }
  const r = g / it.g; for (const x of ['kcal', 'p', 'c', 'f']) it[x] = +(it[x] * r).toFixed(1); it.kcal = Math.round(it.kcal); it.g = g; rpKeep(); paneRender();
});
