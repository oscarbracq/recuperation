/* ================= Les vidéos de la séance (v252) =================
   Oscar, le 29 décembre : « quand je clique sur la séance, je puisse cliquer sur ajouter les vidéos de la séance » ; « importer une vidéo longue […]
   couper seulement les passages où je passe […] une analyse pour chaque passage » ; « une vidéo d'introduction, de face et de profil » ;
   « un point à chaque fin de séance, points forts, points faibles » ; « c'est pas changer la séance, c'est changer les mots ».
   · Rangement : v.ses = {id de la séance, n: le bloc, i: l'exercice, r: la série} ; un passage d'une longue vidéo : v.src (le fichier) et v.clip = [entrée, sortie].
   · settings/app.vLook = {jour: les couleurs de sa tenue}, 6 jours gardés.
   · L'ordre des points : la fiabilité de la vidéo, le nombre de fois où ça revient, puis ce que ça peut faire gagner. */
var VS = {id: '', on: false, t: '', p: 0, q: [], oth: [], err: '', op: null};
var vsMid = x => { const L = x.filter(Number.isFinite); return L.length ? L.reduce((a, b) => a + b, 0) / L.length : 0; };
function vsSes(id) { return S.live?.id === id ? S.live : S.logs[id]; }
function vsVids(id) { try { return TV.list().filter(v => v.ses?.id === id).sort((a, b) => (a.taken || 0) - (b.taken || 0)); } catch (e) { return []; } }
// Les exercices de la séance, écrits comme un plan : pour retrouver le mot et la partie de course de chaque bloc.
function vsItems(l) { return (l.items || []).map(it => ({...(it.tg || {}), ex: it.ex, p: it.p, note: it.note || it.tg?.note || '', mot: it.mot || it.tg?.mot || '', dist: +it.tg?.dist || +it.reps?.[0]?.dist || 0, reps: Array.isArray(it.reps) ? it.reps.length : 1, blocks: 0})); }
function vsWords(l) { try { const p = planForK(l.date, 'track'); return motsOf({...(p || {}), kind: 'track', all: null, items: vsItems(l)}); } catch (e) { return []; } }

/* ---------- importer ---------- */
function vsFiles(many, go) { const i = document.createElement('input'); i.type = 'file'; i.accept = 'video/*'; i.multiple = !!many; i.onchange = () => { const F = [...(i.files || [])]; if (F.length) go(F); }; i.click(); }
function vsSay(t, p) { VS.t = t; VS.p = p || 0; const b = document.querySelector('[data-vsp]'); if (!b) return; b.querySelector('b').textContent = t; b.querySelector('i').style.transform = `scaleX(${clamp(VS.p, 0, 1).toFixed(3)})`; }
async function vsRec(E, f, l, x) {
  const M = await E.vidMeta(f), ms = M.taken || f.lastModified || Date.now(), sig = S.app?.vLook?.[l.date];
  return {M, v: {id: 'v' + uid(), d: l.date, taken: ms, at: Date.now(), kind: 'run', axes: [], slow: M.slow || 1, fps: M.fps || 30, cam: 'side', m: {}, meta: {fps: M.fps || null, capFps: M.capFps || null, date: M.taken ? 'video' : 'fichier'}, title: 'Course du ' + fmtShort(l.date), phase: 'auto', ...(sig ? {sig} : {}), ...x}};
}
// v262 : la phase du bloc prévu n'est qu'un indice, la vidéo décide. Le traîneau, lui, est certain.
function vsPh(ph) { return ph === 'sled' ? {phase: ph} : {phase: 'auto', ...(ph ? {phB: ph} : {})}; }
function vsAdd(l, i, r) {
  const it = l.items[i], s = flmSpec(it), w = vsWords(l)[i];
  vsFiles(false, async F => { const E = await TV.engine; try { const {v} = await vsRec(E, F[0], l, {...vsPh(s?.ph), ses: {id: l.id, n: s?.lb || exOf(it.ex).n, i, r}, ...(s?.pl ? {pl: s.pl} : {}), ...(w ? {mot: w} : {})}); await E.vdbPut(v.id, F[0]); await vsThumb(E, v.id, F[0]); await TV.save(v); vsPush([v]); } catch (e) { vsFail(e); } });
}
async function vsThumb(E, id, f, th) { try { th = th || await TV.thumb(f); if (th) { await E.vdbPut('t:' + id, th); TV.setThumb(id, th); } } catch (e) {} }
function vsFail(e) { if (e?.message !== 'cancel') { VS.err = e?.name === 'QuotaExceededError' ? 'Plus assez de place sur le téléphone.' : 'Vidéo pas lue : ' + (e?.message || e); } VS.on = VS.q.length > 0 && VS.on; paneRender(); }
// Une ou plusieurs longues vidéos : seulement tes passages, une analyse par passage.
async function vsLong(l, F) {
  if (VS.on) { toast('Attends la fin de l\'analyse'); return; } const E = await TV.engine; VS.on = true; VS.err = ''; VS.oth = []; VS.id = l.id; E.VDX.stop = false; vsSay('Lecture de la vidéo…', 0); paneRender(); const add = [], W = [...new Set(vsWords(l).filter(Boolean))], ph = [...new Set(flmBlocks(l.items, l.id).map(s => s.ph))]; let n0 = vsVids(l.id).filter(v => v.src).length;
  try {
    for (let k = 0; k < F.length; k++) { const f = F[k], src = 'L' + uid(), nm = F.length > 1 ? `Vidéo ${k + 1} sur ${F.length} : ` : ''; await E.vdbPut(src, f); let kept = 0;
      try { const {M, v} = await vsRec(E, f, l, {}), R = await E.vdScan(src, v.sig || null, M.slow || 1, p => vsSay(nm + 'je cherche tes passages… ' + Math.round(p * 100) + ' %', p));
        for (const o of R.L) { const r = {...v, id: 'v' + uid(), taken: v.taken + Math.round(o.a * 1000), src, clip: [o.a, o.b], sig: v.sig || (o.me ? R.sig : o.sig) || null, ...vsPh(ph.length === 1 ? ph[0] : ''), ses: {id: l.id}, ...(o.pick && !(R.L.length < 2) ? {pick: o.pick} : {}), ...(W.length === 1 ? {mot: W[0]} : {})}; if (!r.sig) delete r.sig; if (o.me) { r.n = 'Passage ' + ++n0; await vsThumb(E, r.id, null, o.th); await TV.save(r); add.push(r); kept++; } else VS.oth.push({r, th: o.th, u: o.th ? URL.createObjectURL(o.th) : ''}); }
      } finally { if (!kept && !VS.oth.some(o => o.r.src === src)) await E.vdbDel(src); }
    }
    if (!add.length) VS.err = VS.oth.length ? 'Je ne t\'ai pas reconnu. Touche-toi plus bas.' : 'Aucun passage rapide trouvé dans cette vidéo.';
  } catch (e) { VS.on = false; vsFail(e); return; }
  VS.on = false; paneRender(); if (add.length) vsPush(add);
}
function vsPush(L) { VS.q.push(...L); VS.id = L[0]?.ses?.id || VS.id; paneRender(); if (!VS.on) vsRun(); }
async function vsRun() {
  VS.on = true; VS.err = ''; let n = 0; let lock = null; try { lock = await navigator.wakeLock?.request('screen'); } catch (e) {} paneRender();
  while (VS.q.length) { const v = VS.q[0], T = n + VS.q.length; vsSay(`Analyse ${n + 1} sur ${T}`, 0); try { await TV.auto({...v}, p => vsSay(`Analyse ${n + 1} sur ${n + VS.q.length} : ${Math.round(p * 100)} %`, p)); } catch (e) { VS.err = `${TV.title(v)} : analyse ratée (${e?.message || e}).`; } VS.q.shift(); n++; paneRender(); }
  VS.on = false; lock?.release?.().catch(() => {}); paneRender(); if (typeof oneHap === 'function') oneHap(12);
}
// Ta tenue du jour : elle sert à toutes les vidéos de ce jour.
function vsLook(k) {
  vsFiles(false, async F => { toast('Je regarde ta tenue…', {ms: 2500}); try { const E = await TV.engine, R = await E.vdLook(F[0]); if (!R) { toast('Je ne te vois pas en entier : recule un peu'); return; }
    const M = {...(S.app?.vLook || {}), [k]: R.sig}; for (const d of Object.keys(M).sort().slice(0, -6)) delete M[d]; await vsThumb(E, 'look' + k, F[0]); S.app = {...(S.app || {}), vLook: M}; await dbSet('settings/app', {...S.app, updatedAt: new Date().toISOString()}); toast('Tenue retenue'); paneRender(); } catch (e) { toast('Vidéo pas lue'); } });
}
// La couleur d'une partie du corps, lue sur la vidéo ([clarté, rouge - vert, jaune - bleu]), pour la montrer.
function vsCol(s) { if (!s) return ''; const [m, a, b] = s, z = m - 2 * b / 3, r = m + b / 3 + a / 2, g = m + b / 3 - a / 2; return `rgb(${[r, g, z].map(x => clamp(Math.round(x), 0, 255)).join(',')})`; }
function vsLookCard(k) {
  const s = S.app?.vLook?.[k], N = ['haut', 'short', 'jambes', 'pointes', 'tête'];
  return `<button type="button" class="card vslk${s ? ' ok' : ''}" data-vslook="${k}">${s ? `<span class="vth" data-vth="look${k}"></span>` : FLM_CAM}<span class="grow"><b>${s ? 'Ta tenue du jour' : 'Montre ta tenue du jour'}</b>${s ? `<span class="vscol">${s.map((c, i) => c ? `<i style="background:${vsCol(c)}" title="${N[i]}"></i>` : '').join('')}</span>` : '<small>5 s, en entier, de face puis de profil</small>'}</span>${s ? '<em>Changer</em>' : ''}</button>`;
}

/* ---------- la fiabilité d'une vidéo ---------- */
function vsFiab(v) {
  const A = v.an; if (!A) return null; const pr = +A.prec || 33, n = (A.steps || []).length, len = v.seg ? (v.seg[1] - v.seg[0]) * (+v.fps || 30) : 0, mx = len > 5 && v.mix ? Math.min(1, v.mix / len) : 0;
  const Q = [[pr <= 5 ? 1 : pr <= 10 ? .95 : pr <= 20 ? .85 : .7, `${Math.round(1000 / pr)} images par seconde`], [A.view?.q === 'biais' ? .6 : 1, A.view?.q === 'biais' ? 'filmé de biais' : 'filmé de côté'], [n >= 5 ? 1 : n >= 3 ? .88 : .5, n + (n > 1 ? ' appuis' : ' appui')], [1 - .6 * Math.max(0, mx - .25), mx > .3 ? 'quelqu\'un passe devant toi' : 'personne devant toi'], [clamp(A.read ?? 1, .3, 1), (A.read ?? 1) < .8 ? 'appuis mal vus' : 'appuis bien vus']];
  let f = Q.reduce((a, q) => a * q[0], 1); if (A.rel && !A.rel.ok) f = Math.min(f, .3); return {f, Q: Q.map(([x, t]) => ({x, t}))};
}

/* ---------- le point de la séance ---------- */
// Ce que chaque défaut coûte : 3 beaucoup, 2 moyen, 1 peu. Et ce qui manque souvent derrière, côté salle.
var VS_GAIN = {ct: 3, fq: 3, td: 3, rise: 2, trunk1: 2, hipx: 2, shin: 2, thigh: 2, sym: 2, ank: 2, knee: 2, sep: 2, rk: 1, arm: 1, elb: 1, heel: 1, trunk: 1, head: 1};
var VS_SALLE = {thigh: ['Psoas, droit fémoral', ['psoasmarch', 'hipflex']], sep: ['Psoas, droit fémoral', ['psoasmarch', 'hipflex']], fq: ['Psoas, mollets', ['psoasmarch', 'pogo']], ct: ['Mollets, tendon d\'Achille', ['isocalf', 'pogo']], ank: ['Mollets', ['isocalf', 'slcalf']], td: ['Ischios, fessiers', ['rdl', 'nordic']], hipx: ['Fessiers, ischios', ['hipthrust', 'rdl']], shin: ['Fessiers, quadriceps', ['sledpush', 'stepup']], rise: ['Fessiers, quadriceps', ['sledpush', 'squat']], trunk1: ['Fessiers, quadriceps', ['sledpush', 'squat']], knee: ['Quadriceps, mollets', ['halfsquat', 'isocalf']], sym: ['Une jambe à la fois', ['bss', 'slhipthrust']], rk: ['Ischios', ['legcurl', 'nordic']]};
// Le temps à gagner sur 60 m, quand ça se calcule : un appui plus court fait plus de pas par seconde. On n'en garde que la moitié, sur les 30 m à pleine vitesse.
function vsTime(k, V) {
  if (k !== 'ct' && k !== 'fq') return null; const G = V.map(v => { const K = v.an?.key || {}, f = +K.fq, c = +K.ct, s = TV.speed(v); if (!(f > 2.5) || !(s > 5) || v.an?.ph !== 'vmax') return NaN; const f2 = k === 'ct' ? (c > .1 ? 1 / (1 / f - (c - .1)) : f) : Math.max(f, 4.5); return 30 / s * (1 - 1 / (1 + .5 * (f2 / f - 1))); }).filter(x => x > 0 && x < .5); return G.length ? vsMid(G) : null;
}
function vsPoint(id) {
  const V = vsVids(id).filter(v => v.kind !== 'lift' && v.an?.rows?.length && !TV.old(v)), X = V.map(v => ({v, f: vsFiab(v)})), OK = X.filter(x => !(x.v.an.rel && !x.v.an.rel.ok)), N = {}; if (!V.length) return null;
  for (const x of OK) for (const r of TV.rows(x.v)) { if (r.lvl === 'none' || !TV.sure(x.v, r) || ['tempo', 'fly', 'set'].includes(r.k)) continue; (N[r.k] ||= []).push({r, x}); }
  const out = {V, X, ok: OK.length, f: vsMid(X.map(x => x.f.f)), good: [], bad: []};
  for (const [k, L] of Object.entries(N)) for (const side of ['good', 'bad']) {
    const M = L.filter(o => side === 'good' ? o.r.lvl === 'good' : o.r.lvl !== 'good'); if (!M.length || M.length < L.length / 2 || (side === 'good' && M.length === L.length / 2)) continue;
    const f = vsMid(M.map(o => o.x.f.f)), rep = M.length / L.length * Math.min(1, .55 + .15 * M.length), sv = vsMid(M.map(o => o.r.lvl === 'bad' ? 1 : side === 'good' ? 1 : .7)), g = VS_GAIN[k] || 1, w = M.slice().sort((a, b) => b.x.f.f - a.x.f.f)[0];
    out[side].push({k, n: w.r.n, txt: String(w.r.txt).split(' · ')[0], ref: w.r.ref, axe: w.r.axe, c: M.length, of: L.length, f, g, s: f * rep * sv * (1 + g), id: w.x.v.id, t: side === 'bad' ? vsTime(k, M.map(o => o.x.v)) : null}); }
  for (const s of ['good', 'bad']) out[s].sort((a, b) => b.s - a.s); return out;
}

/* ---------- le mot : mis en action, ou pas ---------- */
var VS_MOT = {'Frappe': ['ct', 'td'], 'Rebondis': ['ct', 'ank', 'knee'], 'Sol brûlant': ['ct'], 'Rapide': ['fq', 'ct'], 'Vite': ['fq', 'ct'], 'Pousse vite': ['fq', 'ct', 'shin'], 'Grand': ['hipx', 'trunk', 'knee'], 'Grandis': ['rise', 'trunk', 'hipx'], 'Pousse fort': ['hipx', 'shin'], 'Pousse loin': ['hipx', 'shin'], 'Grimpe': ['hipx', 'thigh'], 'Explose': ['shin', 'hipx', 'trunk1'], 'Pousse longtemps': ['rise', 'trunk1', 'shin'], 'Fixe le sol': ['head', 'rise', 'trunk1'], 'Rase le sol': ['heel'], 'Sur la ligne': ['set'], 'Relâché': ['elb', 'arm', 'head'], 'Fluide': ['elb', 'arm', 'head'], 'Léger': ['ct', 'knee'], 'Sans bruit': ['ct', 'knee']};
function vsRaw(w) { const m = S.app?.mots || {}; return Object.keys(m).find(k => m[k] === w) || w; }
function vsScore(v, K) { const R = TV.rows(v).filter(r => K.includes(r.k) && r.lvl !== 'none' && TV.sure(v, r)); return R.length ? vsMid(R.map(r => r.lvl === 'good' ? 1 : r.lvl === 'warn' ? .5 : 0)) : null; }
// ok : les repères de ce mot sont bons ; up : pas encore, mais mieux que sur les vidéos d'avant ; non ; null : pas lisible.
function vsMots(id) {
  const B = {}; for (const v of vsVids(id)) if (v.mot && v.an?.rows) (B[v.mot] ||= []).push(v);
  return Object.entries(B).map(([w, V]) => { const K = VS_MOT[vsRaw(w)]; if (!K) return null; const sc = V.map(v => vsScore(v, K)).filter(x => x != null); if (!sc.length) return {w, st: null, V}; const m = vsMid(sc), P = TV.list().filter(v => v.ses?.id !== id && v.an?.rows && (v.taken || 0) < (V[0].taken || 0) && TV.kinds(v) === TV.kinds(V[0])).slice(0, 4).map(v => vsScore(v, K)).filter(x => x != null); return {w, st: m >= .6 ? 'ok' : P.length && m >= vsMid(P) + .2 ? 'up' : 'non', V}; }).filter(Boolean);
}
var VS_ST = {ok: ['Mis en action', 'ok'], up: ['En progrès', 'ok'], non: ['Pas encore', 'no'], null: ['Pas lisible sur la vidéo', '']};
function vsMotsHtml(id) {
  const L = vsMots(id); if (!L.length) return ''; const win = L.filter(x => x.st === 'ok' || x.st === 'up').length, seen = L.filter(x => x.st).length;
  return `<div class="card vsmt${win ? ' ok' : ''}">${win ? `<b class="vsw">${ICON_OK}Séance réussie</b>` : ''}${L.map(x => `<div class="vsm"><b>« ${esc(x.w)} »</b><span class="${VS_ST[x.st][1]}">${VS_ST[x.st][0]}</span></div>`).join('')}</div>`;
}
var ICON_OK = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.500 4.500 4.500L19 7.500"/></svg>';
// Les mots des prochaines séances : le défaut qui revient le plus sur ses vidéos des 28 derniers jours choisit le mot du bloc où il se travaille.
function vsAxes() {
  try { const N = {}; for (const v of TV.list()) { if (v.kind === 'lift' || v.d < addDays(TODAY, -28) || !v.an?.rows || TV.old(v) || (v.an.rel && !v.an.rel.ok)) continue; const f = vsFiab(v).f; for (const r of TV.rows(v)) if (r.axe && r.k !== 'set' && r.lvl !== 'none' && TV.sure(v, r)) { const o = N[r.axe] ||= {b: 0, n: 0, s: 0}; o.n++; if (r.lvl !== 'good') { o.b++; o.s += f * (r.lvl === 'bad' ? 1 : .6) * (VS_GAIN[r.k] || 1); } } }
    return Object.entries(N).filter(([, o]) => o.b >= 2 && o.b > o.n / 2).sort((a, b) => b[1].s - a[1].s).map(([a]) => a); } catch (e) { return []; }
}

/* ---------- la page ---------- */
function vsPtHtml(id) {
  const P = vsPoint(id); if (!P) return ''; const pc = Math.round(P.f * 100), dot = g => `<span class="vsg" aria-label="${['', 'peu', 'moyen', 'beaucoup'][g]}">${[1, 2, 3].map(i => `<i class="${i <= g ? 'on' : ''}"></i>`).join('')}</span>`;
  const row = (x, bad) => { const sl = VS_SALLE[x.k], ex = bad ? TV.exo(x.k).slice(0, 2).map(e => e[1]) : [];
    return `<details class="vspt ${bad ? 'bad' : 'ok'}"><summary><span class="grow"><b>${esc(x.n)}</b><small>${esc(x.txt)}</small></span>${bad ? dot(x.g) : ''}</summary><dl><dt>Repère</dt><dd>${esc(x.ref || '–')}</dd><dt>Vu sur</dt><dd>${x.c} vidéo${x.c > 1 ? 's' : ''} sur ${x.of}</dd><dt>Fiable à</dt><dd>${Math.round(x.f * 100)} %</dd>${x.t > .005 ? `<dt>À gagner</dt><dd>≈ ${fx(x.t, 2)} s sur 60 m${iB('gagner')}</dd>` : ''}${bad && sl ? `<dt>En salle</dt><dd>${esc(sl[0])}<small>${sl[1].map(i => esc(exOf(i).n)).join(', ')}</small></dd>` : ''}${ex.length ? `<dt>Sur la piste</dt><dd>${ex.map(esc).join('<br>')}</dd>` : ''}</dl><button type="button" class="linkbtn" data-vidplay="${esc(x.id)}">Voir la vidéo</button></details>`; };
  return `${vsMotsHtml(id)}<div class="sec-label">Le point de la séance</div><details class="card vsfi"><summary><span class="grow"><b>Fiable à ${pc} %</b><small>${P.V.length} vidéo${P.V.length > 1 ? 's' : ''} analysée${P.V.length > 1 ? 's' : ''}</small></span><span class="vsbar"><i style="transform:scaleX(${P.f.toFixed(2)})"></i></span></summary>${P.X.map(({v, f}) => `<p><b>${esc(TV.title(v))} · ${Math.round(f.f * 100)} %</b><small>${f.Q.filter(q => q.x < .99).map(q => esc(q.t)).join(', ') || 'tout est bon'}</small></p>`).join('')}</details>
    ${P.good.length ? `<div class="card vspts"><h3>Points forts</h3>${P.good.slice(0, 3).map(x => row(x)).join('')}</div>` : ''}${P.bad.length ? `<div class="card vspts"><h3>Points faibles<small>à gagner</small></h3>${P.bad.slice(0, 3).map(x => row(x, 1)).join('')}</div>` : ''}
    ${!P.good.length && !P.bad.length ? '<div class="card"><p class="t" style="margin:0">Images trop floues pour juger : filme au ralenti, en 240.</p></div>' : ''}`;
}
function vsCard(v) { const wait = VS.q.some(x => x.id === v.id); return `<button type="button" class="vcard" data-vidplay="${esc(v.id)}"><span class="vth" data-vth="${esc(v.id)}"></span><b>${esc(TV.title(v))}</b><small>${wait ? 'en attente' : esc(TV.line(v))}</small></button>`; }
function vsPane(id) {
  VS.err = ''; openPane({title: 'Vidéos de la séance', key: 'vs' + id, render: () => {
    const l = vsSes(id); if (!l) return ''; const V = vsVids(id), free = V.filter(v => v.ses.r == null), W = vsWords(l), own = (i, r) => V.filter(v => v.ses.i === i && v.ses.r === r);
    return `${VS.on ? `<div class="card vspr" data-vsp><b>${esc(VS.t)}</b><span class="vsbar"><i style="transform:scaleX(${VS.p})"></i></span><small>Laisse cette page ouverte.</small></div>` : ''}${VS.err ? `<div class="card alert"><p class="t" style="margin:0">${esc(VS.err)}</p></div>` : ''}
      ${vsPtHtml(id)}<div class="vsad">${vsLookCard(l.date)}<button type="button" class="card vslk" data-vslong="${esc(id)}">${FLM_PLAY}<span class="grow"><b>Une longue vidéo</b><small>Je garde seulement tes passages</small></span></button></div>
      ${VS.id === id && VS.oth.length ? `<div class="sec-label">D'autres passages <small>touche si c'est toi</small></div><div class="vsoth">${VS.oth.map((o, i) => `<button type="button" data-vsme="${i}" style="background-image:url(${o.u})" aria-label="C'est moi, passage à ${Math.round(o.r.clip[0])} s"></button>`).join('')}</div>` : ''}
      ${free.length ? `<div class="sec-label">Tes passages</div><div class="vgrid xvids">${free.map(vsCard).join('')}</div>` : ''}
      ${(l.items || []).map((it, i) => !Array.isArray(it.reps) || exOf(it.ex).t !== 'track' || exOf(it.ex).u === 'min' || it.ex === 'warmup' ? '' : `<div class="sec-label">${esc(exOf(it.ex).n)}${W[i] ? ` <small>« ${esc(W[i])} »</small>` : ''}</div><div class="list vsl">${it.reps.map((r, j) => { const O = own(i, j); return `<div class="vsr"><span class="n">${j + 1}</span><span class="grow"><b>${r.dist ? r.dist + ' m' : 'Course'}</b>${+r.t ? `<small>${fx(+r.t, 2)} s</small>` : ''}</span>${O.map(v => `<button type="button" class="vsth" data-vidplay="${esc(v.id)}" aria-label="Voir la vidéo"><span class="vth" data-vth="${esc(v.id)}"></span></button>`).join('')}<button type="button" class="flb" data-vsadd="${esc(id)}|${i}|${j}" aria-label="Ajouter la vidéo de la série ${j + 1}">${FLM_CAM}${O.length ? '' : '<b>+ Vidéo</b>'}</button></div>`; }).join('')}</div>`).join('')}`;
  }});
}
// Dans la page de la séance : les mots réussis tout en haut, puis l'entrée vers les vidéos.
function vsLink(l) { if (l?.kind !== 'track') return ''; const n = vsVids(l.id).length; return `${vsMotsHtml(l.id)}<button type="button" class="card vslk" data-vsopen="${esc(l.id)}">${FLM_CAM}<span class="grow"><b>${n ? 'Vidéos de la séance' : 'Ajouter les vidéos de la séance'}</b>${n ? `<small>${n} vidéo${n > 1 ? 's' : ''} · points forts, points faibles</small>` : ''}</span>${ICON.chev}</button>`; }
// Pour le point du dimanche : les mots, et ce que la vidéo demande à la salle.
function vsText(from) {
  try { const o = []; for (const l of Object.values(S.logs || {}).filter(l => l.kind === 'track' && l.date >= from && l.date <= TODAY).sort((a, b) => a.date.localeCompare(b.date))) { const M = vsMots(l.id), P = vsPoint(l.id); if (M.length) o.push(`${l.date} · mots : ${M.map(x => `« ${x.w} » ${VS_ST[x.st][0].toLowerCase()}`).join(', ')}`); if (P?.bad.length) o.push(`${l.date} · vidéos de la séance (fiables à ${Math.round(P.f * 100)} %) · faibles : ${P.bad.slice(0, 3).map(x => `${x.n} (${x.txt}, ${x.c}/${x.of} vidéos${VS_SALLE[x.k] ? ', salle : ' + VS_SALLE[x.k][0] : ''})`).join(' ; ')}${P.good.length ? ' · forts : ' + P.good.slice(0, 3).map(x => x.n).join(' ; ') : ''}`); } return o.join('\n'); } catch (e) { return ''; }
}
document.addEventListener('click', function (e) {
  const at = q => e.target.closest?.(q); let b;
  if ((b = at('[data-vsopen]'))) { vsPane(b.dataset.vsopen); return; }
  if ((b = at('[data-vslook]'))) { vsLook(b.dataset.vslook); return; }
  if ((b = at('[data-vslong]'))) { const l = vsSes(b.dataset.vslong); if (l) vsFiles(true, F => vsLong(l, F)); return; }
  if ((b = at('[data-vsadd]'))) { const [id, i, r] = b.dataset.vsadd.split('|'), l = vsSes(id); if (l) vsAdd(l, +i, +r); return; }
  if ((b = at('[data-vsme]'))) { const o = VS.oth.splice(+b.dataset.vsme, 1)[0]; if (o) (async () => { const E = await TV.engine; o.r.n = 'Passage ' + (vsVids(o.r.ses.id).filter(v => v.src).length + 1); await vsThumb(E, o.r.id, null, o.th); await TV.save(o.r); vsPush([o.r]); })(); }
});
