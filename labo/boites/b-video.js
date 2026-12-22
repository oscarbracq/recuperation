'use strict';
/* TNR Boîtes · Terrain › Vidéo. L'analyse refaite pour progresser : chaque vidéo dit 2 points forts, 2 points faibles,
   UNE consigne et les exercices de la prochaine séance. Les moteurs (b-veng.js) sont ceux de TNR Athletics v222, chargés
   seulement ici. Mêmes vidéos que TNR Athletics : la liste settings/app.videos et la base du téléphone 'tnr-videos'.
   Jamais de point faible avec un chiffre « à confirmer » ; une vidéo pas assez fiable le dit et dit comment refilmer. */

let VEP = null;
function veLoad() {
  if (typeof VE !== 'undefined') return Promise.resolve(VE);
  return VEP ||= new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'b-veng.js?v=1'; s.onload = () => ok(VE); s.onerror = () => { VEP = null; ko(new Error('Le moteur vidéo ne se charge pas (connexion ?)')); }; document.head.appendChild(s); });
}
const vlist = () => (D.app?.videos || []).filter(v => v && v.id).slice().sort((a, b) => (b.taken || b.at || 0) - (a.taken || a.at || 0));
const vById = id => VP.cur?.id === id ? VP.cur : (D.app?.videos || []).find(v => v.id === id);
const LIFTS = [['squat', 'Squat'], ['frontsquat', 'Squat avant'], ['halfsquat', 'Demi-squat'], ['deadlift', 'Soulevé de terre'], ['snatch', 'Arraché'], ['clean', 'Épaulé'], ['jerk', 'Jeté'], ['pull', 'Tirage'], ['hipthrust', 'Hip thrust'], ['lunge', 'Fente'], ['jump', 'Saut']];
const liftName = ex => (LIFTS.find(x => x[0] === ex) || [])[1] || 'Muscu';
const PHASES = [['auto', 'Je ne sais pas'], ['depart', 'Départ'], ['acc', 'Accélération'], ['vmax', 'Vitesse max']];
const CAPS = [30, 60, 120, 240];
const vCap = v => Math.round((+v.fps || 30) * (+v.slow || 1));
const vTitle = v => v.kind === 'lift' ? liftName(v.ex) + (+v.kg ? ' · ' + kgTxt(+v.kg) + ' kg' : '') : (v.an?.sled ? 'Traîneau' : 'Sprint');
async function vidSave(v) {
  const L = (D.app?.videos || []).filter(x => x.id !== v.id);
  await dbSet('settings/app', {...D.app, videos: [v, ...L].slice(0, 120)});
}

/* ---------- la page ---------- */
function terVideo() {
  const L = vlist(), runs = L.filter(v => v.kind !== 'lift' && vSpeed(v) && spdSure(v)), lifts = L.filter(v => v.kind === 'lift' && barSt(v));
  const byPh = {}; for (const v of runs) (byPh[vPh(v)] ||= []).push(v);
  return `<h1 class="title">Vidéo</h1>
    <div class="st2">
      <button type="button" class="card prs vnew" data-act="vidNew" data-arg="run" style="text-align:left;margin:0"><span class="accc">${ic('bolt').replace('<svg', '<svg style="width:28px;height:28px"')}</span><b class="mid" style="display:block;margin-top:8px">Sprint</b><span class="small muted">de côté · fixe · ralenti</span></button>
      <button type="button" class="card prs vnew" data-act="vidNew" data-arg="lift" style="text-align:left;margin:0"><span class="accc">${ic('gauge').replace('<svg', '<svg style="width:28px;height:28px"')}</span><b class="mid" style="display:block;margin-top:8px">Muscu</b><span class="small muted">de côté · disque entier</span></button>
    </div>
    <div class="gap"></div>
    ${card('Comment filmer', `<table class="tbl"><tr><th></th><th>Sprint</th><th>Muscu</th></tr>
      <tr><td>Téléphone</td><td>fixe, hanche, à 8–12 m</td><td>fixe, de côté, à 3–4 m</td></tr>
      <tr><td>Images/s</td><td>240 (Ralenti)</td><td>30 ou 60</td></tr>
      <tr><td>Dans l'image</td><td>2 plots à 10 m</td><td>le disque entier</td></tr></table>`, {more: ''})}
    ${Object.values(byPh).some(x => new Set(x.map(v => v.d)).size >= 2) || lifts.length >= 2 ? card('Tes progrès', progHtml(runs, lifts)) : ''}
    ${card('Mes vidéos', L.length ? `<div class="list" style="margin:0">${L.slice(0, 40).map(vRow).join('')}</div>` : empty('Pas encore de vidéo analysée.'))}`;
}
// La phase d'une vidéo de course : on ne compare jamais un départ, un lancé et un traîneau entre eux.
const vPh = v => v.an?.sled || v.an?.ph === 'sled' ? 'sled' : ['depart', 'acc', 'vmax'].includes(v.an?.ph) ? v.an.ph : ['depart', 'acc', 'vmax'].includes(v.phase) ? v.phase : 'run';
const PH_N = {depart: 'Départ', acc: 'Accélération', vmax: 'Vitesse max', sled: 'Traîneau', run: 'Course'};
// Vitesse sûre : mesurée avec 2 plots, ou filmée bien de côté (de biais, elle paraît plus faible qu'elle n'est).
const spdSure = v => !!v.an?.chrono?.cal || v.an?.view?.q !== 'biais';
function vSpeed(v) { const C = v.an?.chrono; return C && !C.err ? (C.top?.v || C.avg?.v || null) : v.an?.key?.spd || null; }
function vRow(v) {
  const C = v.an?.chrono, s = barSt(v), bad = v.an?.rel && !v.an.rel.ok;
  const val = v.kind === 'lift' ? (s ? fx(s.oly ? s.vmax : (s.vbest || s.vmax), 2) + ' m/s' : '') : vSpeed(v) ? (spdSure(v) ? '' : '≈ ') + fx(vSpeed(v), 2) + ' m/s' : v.an?.key?.ct && (+v.an.prec || 33) <= 10 ? Math.round(v.an.key.ct * 1000) + ' ms' : '';
  const sub = [fmtShort(v.d || kDate(new Date(v.taken || v.at)))].concat(v.an ? [] : ['pas encore analysée']).concat(barOld(v) ? ['ancienne analyse'] : bad ? ['peu fiable'] : []).join(' · ');
  return `<button type="button" class="row" data-act="vidOpen" data-arg="${esc(v.id)}"><span class="ic">${ic(v.kind === 'lift' ? 'gauge' : 'bolt')}</span><span class="tx"><b>${esc(vTitle(v))}</b><span>${esc(sub)}</span></span>${val ? `<span class="val">${val}</span>` : ''}<span class="chev">${ic('chev')}</span></button>`;
}
const bestByDay = (L, f) => { const m = {}; for (const v of L) { const x = f(v); if (x && (!m[v.d] || x > m[v.d])) m[v.d] = x; } return Object.keys(m).sort().map(k => ({k, v: m[k]})); };
function progHtml(runs, lifts) {
  let h = '';
  const byPh = {}; for (const v of runs) (byPh[vPh(v)] ||= []).push(v);
  for (const [ph, R] of Object.entries(byPh)) { const pts = bestByDay(R, vSpeed); if (pts.length < 2) continue; h += `<p class="small muted" style="margin:${h ? 12 : 0}px 0 4px">${PH_N[ph]} : vitesse sur tes vidéos (m/s)</p>` + lineChart(pts, {h: 110, c: 'var(--T)', fmt: x => fx(x, 2), label: PH_N[ph]}); }
  const by = {}; for (const v of lifts) (by[v.ex] ||= []).push(v);
  for (const [ex, L] of Object.entries(by)) { const pts = bestByDay(L, v => v.bar.st.oly ? v.bar.st.vmax : v.bar.st.vbest || v.bar.st.vmax); if (pts.length < 2) continue; h += `<p class="small muted" style="margin:12px 0 4px">${esc(liftName(ex))} : vitesse de barre (m/s)</p>` + lineChart(pts, {h: 100, c: 'var(--T)', fmt: x => fx(x, 2), label: liftName(ex)}); }
  return h || empty('Il faut 2 vidéos du même type, sur 2 jours différents.');
}
// Pour le Bilan : les derniers chiffres sûrs des vidéos.
function vidResults() {
  return vlist().map(v => v.kind === 'lift' ? (barSt(v) ? {kind: 'bar', d: v.d, v: v.bar.st.oly ? v.bar.st.vmax : v.bar.st.vbest || v.bar.st.vmax, ex: v.ex, kg: +v.kg || null} : null)
    : vPh(v) === 'sled' ? null : {kind: 'run', d: v.d, v: spdSure(v) ? vSpeed(v) : null, ct: v.an?.key?.ct || null, ctSure: (v.an?.prec || 99) <= 10}).filter(x => x && (x.v || x.ct));
}

/* ---------- importer ---------- */
const VP = {id: null, cur: null, el: null, box: null, url: null, st: 'view', prog: 0, msg: '', cancel: false, mark: false, cal: null, P: null, pts: null, K: null, tab: 'sum', S: null};
ACT.vidNew = el => {
  const kind = el.dataset.arg, inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'video/*';
  inp.onchange = () => { const f = inp.files?.[0]; if (f) vidImport(f, kind); };
  inp.click();
};
// L'exercice et la charge : ceux de la séance du jour où la vidéo a été filmée (jamais ceux d'un autre jour).
function liftGuess(d) {
  const day = [...logsOn(d), ...(d === TODAY && typeof LIVE !== 'undefined' && LIVE ? [LIVE] : [])];
  for (const l of day) for (const it of l.items || []) { const id = it.ex || ''; const m = LIFTS.find(([k]) => id === k || (k === 'squat' && /^(squat|backsquat)$/.test(id)) || (k === 'snatch' && /snatch/.test(id)) || (k === 'clean' && /clean/.test(id)) || (k === 'deadlift' && /deadlift|hbdl/.test(id)) || (k === 'hipthrust' && /hipthrust/.test(id)));
    if (m) { const kg = (it.sets || []).map(s => +s.kg || +s.ph || 0).reduce((a, b) => Math.max(a, b), 0); return {ex: m[0], kg: kg || ''}; } }
  return {ex: 'squat', kg: ''};
}
async function vidImport(f, kind) {
  toast('Lecture de la vidéo…', {ms: 1400});
  let E; try { E = await veLoad(); } catch (e) { toast(e.message); return; }
  const M = await E.vidMeta(f), ms = M.taken || f.lastModified || Date.now(), id = 'v' + uid();
  const v = {id, d: E.vidDayOf(ms), taken: ms, at: Date.now(), kind, axes: [], slow: M.slow || 1, fps: M.fps || 30, cam: 'side', m: {},
    meta: {fps: M.fps || null, capFps: M.capFps || null, date: M.taken ? 'video' : 'fichier'}, title: (kind === 'lift' ? 'Muscu' : 'Course') + ' du ' + fmtShort(E.vidDayOf(ms)), ...(kind === 'lift' ? liftGuess(E.vidDayOf(ms)) : {phase: 'auto'})};
  try { await E.vdbPut(id, f); } catch (e) { toast('Pas assez de place sur le téléphone pour garder la vidéo'); return; }
  VP.cur = v; E.IO.cur = v; VP.st = 'setup';
  vidSheet(id);
}
ACT.vidOpen = el => { const v = vById(el.dataset.arg); if (!v) return; VP.cur = {...v}; VP.st = v.an || v.bar ? 'done' : 'setup'; vidSheet(v.id); };

/* ---------- la feuille de la vidéo ---------- */
function vidSheet(id) {
  vidStop();
  VP.id = id; VP.P = null; VP.pts = null; VP.K = null; VP.mark = false; VP.cal = null; VP.tab = 'sum';
  VP.S = openSheet({title: vTitle(VP.cur), full: true, noAuto: true, render: () => vidView(), after: (S, sb) => vidAttach(sb), onClose: vidStop});
  vidLoad(id);
}
const vidRe = () => { if (VP.S && SH.includes(VP.S)) { VP.S.title = vTitle(VP.cur); sheetRender(VP.S); } };
function vidStop() { const el = VP.el; if (el) { el.pause(); el.removeAttribute('src'); el.load?.(); } if (VP.url) URL.revokeObjectURL(VP.url); VP.el = VP.box = VP.url = null; VP.cancel = true; VP.S = null; }
async function vidLoad(id) {
  let E; try { E = await veLoad(); } catch (e) { VP.msg = e.message; vidRe(); return; }
  E.IO.cur = VP.cur;
  const blob = await E.vdbGet(id);
  if (VP.id !== id) return;
  const box = document.createElement('div'); box.className = 'vwrap'; box.dataset.noswipe = '';
  if (!blob) { box.innerHTML = '<p class="small muted" style="padding:16px;margin:0;color:#ccc">La vidéo n\'est pas sur ce téléphone : les résultats restent.</p>'; VP.box = box; vidRe(); return; }
  const el = document.createElement('video'); el.playsInline = true; el.muted = true; el.controls = true; el.preload = 'auto';
  VP.url = URL.createObjectURL(blob); el.src = VP.url;
  const cv = document.createElement('canvas'); box.append(el, cv); VP.el = el; VP.box = box;
  el.addEventListener('loadedmetadata', () => vidDraw());
  ['seeked', 'timeupdate', 'pause'].forEach(e => el.addEventListener(e, vidDraw));
  el.addEventListener('play', () => { const loop = () => { if (VP.el !== el || el.paused) return; vidDraw(); el.requestVideoFrameCallback ? el.requestVideoFrameCallback(loop) : requestAnimationFrame(loop); }; loop(); });
  new ResizeObserver(() => vidDraw()).observe(box);
  vidRe();
  if (VP.st === 'done') vidData();
}
function vidAttach(sb) { const slot = sb.querySelector('[data-vslot]'); if (slot && VP.box && VP.box.parentNode !== slot) slot.appendChild(VP.box); if (slot && VP.mark) markOn(); }
// Les points du corps et le trajet de la barre restent sur le téléphone : on les relit pour le dessin et la courbe.
async function vidData() {
  const E = await veLoad(), v = VP.cur; if (!v) return;
  VP.P = await E.vdbGet('p:' + v.id); VP.pts = v.bar ? await E.vdbGet('b:' + v.id) : null;
  if (VP.pts && v.bar) VP.K = E.barKin(v.bar, VP.pts);
  try { await barUpgrade(E, v); } catch (e) { /* l'ancienne analyse reste affichée */ }
  vidRe(); vidDraw();
}

/* ---------- le dessin sur la vidéo : bonhomme, plots, trajet de la barre ---------- */
function vRect(el) { const a = el.videoWidth / el.videoHeight, ew = el.clientWidth, eh = el.clientHeight, w = ew / eh > a ? eh * a : ew, h = ew / eh > a ? eh : ew / a; return {ox: (ew - w) / 2, oy: (eh - h) / 2, w, h}; }
const SEG = [[11, 12], [11, 23], [12, 24], [23, 24], [11, 13], [13, 15], [12, 14], [14, 16], [23, 25], [25, 27], [27, 29], [29, 31], [27, 31], [24, 26], [26, 28], [28, 30], [30, 32], [28, 32]];
const SEGC = j => [11, 13, 15, 23, 25, 27, 29, 31].includes(j) ? '#64D2FF' : '#FF9F0A';
function vidDraw() {
  const el = VP.el, cv = VP.box?.querySelector('canvas'); if (!el || !cv || !el.videoWidth) return;
  const dpr = Math.min(2, devicePixelRatio || 1), W = el.clientWidth, H = el.clientHeight; if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  const r = vRect(el), k = r.w / el.videoWidth, X = x => r.ox + x * k, Y = y => r.oy + y * k, t = el.currentTime, v = VP.cur;
  // Le bonhomme à cet instant.
  if (VP.P && typeof VE !== 'undefined') { const p = VE.anaFrameAt(VP.P, t); if (p) { g.lineWidth = 3; g.lineCap = 'round';
    for (const [a, b] of SEG) { if (p[a][2] < .3 || p[b][2] < .3) continue; g.strokeStyle = SEGC(b); g.globalAlpha = .9; g.beginPath(); g.moveTo(X(p[a][0]), Y(p[a][1])); g.lineTo(X(p[b][0]), Y(p[b][1])); g.stroke(); }
    g.globalAlpha = 1; } }
  // Les plots.
  const cal = VP.cal?.pts?.length ? {a: VP.cal.pts[0], b: VP.cal.pts[1]} : v?.cal;
  for (const q of [cal?.a, cal?.b].filter(Boolean)) { g.fillStyle = '#ef7b53'; g.beginPath(); g.arc(X(q[0] * el.videoWidth), Y(q[1] * el.videoHeight), 7, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); }
  // Le trajet de la barre jusqu'à cet instant (en rouge : les images douteuses), et le disque.
  if (VP.pts?.length) { const pts = VP.pts, big = VP.K?.cam, upto = pts.filter(p => p[0] <= t + 1e-3);
    g.lineWidth = 3; g.lineJoin = 'round';
    for (let i = 1; i < upto.length; i++) { const a = upto[i - 1], b = upto[i]; g.strokeStyle = b[4] ? '#ffd60a' : '#ff453a'; g.beginPath(); g.moveTo(X(a[1] - (big ? a[6] : 0)), Y(a[2] - (big ? a[7] : 0))); g.lineTo(X(b[1] - (big ? b[6] : 0)), Y(b[2] - (big ? b[7] : 0))); g.stroke(); }
    const c = upto.at(-1); if (c && v?.bar) { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2; g.beginPath(); g.ellipse(X(c[1]), Y(c[2]), v.bar.r * (c[5] || 1) * (c[8] || 1) * k, v.bar.r * (c[5] || 1) * k, 0, 0, 7); g.stroke(); } }
}

/* ---------- ce que montre la feuille ---------- */
function vidView() {
  const v = VP.cur; if (!v) return '';
  const head = `<div data-vslot style="margin:0 0 12px">${VP.box ? '' : '<div class="vwrap" style="height:220px;display:grid;place-items:center"><span class="small" style="color:#bbb">Chargement de la vidéo…</span></div>'}</div>
    ${VP.el ? `<div class="hstack" style="margin:0 0 12px;flex-wrap:wrap"><button type="button" class="btn ghost sm" data-act="vStep" data-arg="-1" aria-label="Image précédente">−1 image</button><button type="button" class="btn ghost sm" data-act="vStep" data-arg="1" aria-label="Image suivante">+1 image</button><span class="grow"></span><div class="seg" style="width:auto" role="group" aria-label="Vitesse de lecture">${[[.25, '¼'], [1, '1×']].map(([r, l]) => `<button type="button" data-act="vRate" data-arg="${r}" aria-pressed="${(VP.el.playbackRate || 1) === r}" style="min-width:48px">${l}</button>`).join('')}</div></div>` : ''}`;
  if (VP.msg && !VP.box) return head + `<div class="card alert"><p class="t" style="margin:0">${esc(VP.msg)}</p></div>`;
  if (VP.st === 'run') return head + runView();
  if (VP.st === 'setup' || VP.st === 'mark') return head + setupView(v);
  return head + doneView(v);
}
ACT.vStep = el => { const e = VP.el; if (!e) return; e.pause(); e.currentTime = clamp(e.currentTime + +el.dataset.arg / (+VP.cur?.fps || 30), 0, e.duration || 0); };
ACT.vRate = el => { if (!VP.el) return; VP.el.playbackRate = +el.dataset.arg; vidRe(); };
function setupView(v) {
  const lift = v.kind === 'lift', cap = vCap(v), auto = v.meta?.capFps || v.meta?.fps;
  return `${card('Réglages', `
    ${lift ? `<p class="lbl" style="margin-top:0">Exercice</p><div class="chips">${LIFTS.map(([k, n]) => `<button type="button" class="chip" data-act="vEx" data-arg="${k}" aria-pressed="${v.ex === k}">${n}</button>`).join('')}</div>
      <p class="lbl">Charge</p><div class="hstack"><input class="field" style="max-width:120px" inputmode="decimal" data-vkg value="${esc(v.kg ?? '')}" placeholder="kg" aria-label="Charge en kg"><span class="muted">kg sur la barre</span></div>` : `<p class="lbl" style="margin-top:0">Phase</p><div class="chips">${PHASES.map(([k, n]) => `<button type="button" class="chip" data-act="vPh" data-arg="${k}" aria-pressed="${(v.phase || 'auto') === k}">${n}</button>`).join('')}</div>`}
    <p class="lbl">Filmé à</p><div class="chips">${CAPS.map(c => `<button type="button" class="chip" data-act="vCap" data-arg="${c}" aria-pressed="${cap === c}">${c} i/s</button>`).join('')}</div>
    <p class="tiny dim" style="margin:6px 0 0">${auto ? 'Lu dans le fichier : ' + auto + ' i/s' + (v.slow > 1 ? ', ralenti × ' + v.slow : '') + '.' : 'Pas lu dans le fichier : choisis-le.'}${!lift && cap < 100 ? ' À ' + cap + ' i/s, le contact au sol reste « à confirmer ».' : ''}</p>
    ${lift ? '' : `<p class="lbl">Plots</p><div class="hstack">${v.cal ? `<span class="grow">2 plots à ${fx(v.cal.d, 1)} m</span><button type="button" class="btn ghost sm" data-act="vCal">Changer</button><button type="button" class="btn ghost sm" data-act="vCalX">Enlever</button>` : `<span class="grow muted">Sans plots : échelle par ta taille (± 5 %)</span><button type="button" class="btn ghost sm" data-act="vCal">Poser</button>`}</div>${calRow()}`}`)}
    ${VP.mark ? `<div class="card acc"><p class="t" style="margin:0">Doigt au centre du disque, glisse jusqu'à son bord.</p><div class="btns"><button type="button" class="btn ghost" data-act="vMarkX">Annuler</button></div></div>`
      : `<div class="btns"><button type="button" class="btn" data-act="${lift && v.ex !== 'jump' ? 'vMark' : 'vRun'}" ${VP.el ? '' : 'disabled'}>${ic('play')}${lift && v.ex !== 'jump' ? 'Poser le disque et analyser' : 'Analyser la course'}</button></div>
        ${lift && v.ex !== 'jump' ? '<p class="small muted center" style="margin:8px 0 0">Mets d\'abord la vidéo sur une image où le disque est net.</p>' : ''}`}`;
}
function calRow() {
  if (!VP.cal) return '';
  const n = VP.cal.pts.length;
  return `<div class="card flat" style="margin:10px 0 0"><p class="t" style="margin:0">${n === 0 ? 'Touche le 1er plot sur la vidéo.' : n === 1 ? 'Touche le 2e plot.' : 'Distance entre les plots :'}</p>
    ${n === 2 ? `<div class="hstack" style="margin-top:8px"><input class="field" style="max-width:110px" inputmode="decimal" data-vcald value="${esc(VP.cal.d ?? 10)}" aria-label="Distance en mètres"><span class="muted grow">m</span><button type="button" class="btn sm" data-act="vCalOk">Valider</button></div>` : ''}
    <div class="btns"><button type="button" class="btn ghost sm" data-act="vCalCancel">Annuler</button></div></div>`;
}
const vUp = patch => { VP.cur = {...VP.cur, ...patch}; if (typeof VE !== 'undefined') VE.IO.cur = VP.cur; };
ACT.vEx = el => { vUp({ex: el.dataset.arg}); hap('tick'); vidRe(); };
ACT.vPh = el => { vUp({phase: el.dataset.arg}); hap('tick'); vidRe(); };
ACT.vCap = el => { const c = +el.dataset.arg, f = +VP.cur.fps || 30; vUp(f >= c * .8 ? {slow: 1} : {slow: Math.max(1, Math.round(c / f))}); hap('tick'); vidRe(); };
document.addEventListener('input', e => { if (e.target.matches?.('[data-vkg]')) vUp({kg: e.target.value.replace(',', '.')}); if (e.target.matches?.('[data-vcald]') && VP.cal) VP.cal.d = +e.target.value.replace(',', '.') || null; });
// Les plots : 2 touchers sur la vidéo, puis la distance (le plus juste pour la vitesse et les temps de passage).
ACT.vCal = () => { if (!VP.el) return; VP.el.pause(); VP.cal = {pts: [], d: VP.cur.cal?.d || 10}; vidRe(); calOn(); };
ACT.vCalCancel = () => { VP.cal = null; calOff(); vidRe(); vidDraw(); };
ACT.vCalX = async () => { const c = VP.cur.cal; vUp({cal: null}); vidRe(); vidDraw(); if (VP.st === 'done') await recompute(); toast('Plots enlevés', {undo: async () => { vUp({cal: c}); vidRe(); vidDraw(); if (VP.st === 'done') await recompute(); }}); };
ACT.vCalOk = async () => {
  const c = VP.cal; if (!c || c.pts.length < 2 || !(c.d > 0 && c.d <= 100)) { toast('Une distance entre 1 et 100 m'); return; }
  vUp({cal: {a: c.pts[0], b: c.pts[1], d: c.d}}); VP.cal = null; calOff(); hap('ok'); vidRe(); vidDraw();
  if (VP.st === 'done') await recompute();
};
function calOn() {
  const box = VP.box; if (!box || box.querySelector('.vtap')) return;
  const ov = document.createElement('div'); ov.className = 'vtap'; box.appendChild(ov);
  ov.addEventListener('pointerdown', e => { e.preventDefault(); const el = VP.el, b = box.getBoundingClientRect(), r = vRect(el), x = (e.clientX - b.left - r.ox) / r.w, y = (e.clientY - b.top - r.oy) / r.h;
    if (!VP.cal || x < 0 || x > 1 || y < 0 || y > 1) return; VP.cal.pts.push([+x.toFixed(4), +y.toFixed(4)]); hap('tick'); if (VP.cal.pts.length >= 2) calOff(); vidRe(); vidDraw(); });
}
function calOff() { VP.box?.querySelector('.vtap')?.remove(); }

/* ---------- poser le disque (muscu) : doigt au centre, glisser jusqu'au bord ---------- */
ACT.vMark = () => { if (!VP.el) return; VP.el.pause(); VP.mark = true; vidRe(); };
ACT.vMarkX = () => { VP.mark = false; markOff(); vidRe(); };
function markOn() {
  const box = VP.box; if (!box || box.querySelector('.vmark')) return;
  const ov = document.createElement('div'); ov.className = 'vmark'; ov.innerHTML = '<b></b>'; box.appendChild(ov);
  const ring = ov.querySelector('b'); let c = null;
  const pos = e => { const b = box.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  ov.onpointerdown = e => { e.preventDefault(); ov.setPointerCapture(e.pointerId); c = pos(e); ring.style.cssText = `left:${c[0]}px;top:${c[1]}px;width:0;height:0;display:block`; };
  ov.onpointermove = e => { if (!c) return; const p = pos(e), r = Math.hypot(p[0] - c[0], p[1] - c[1]); ring.style.left = c[0] - r + 'px'; ring.style.top = c[1] - r + 'px'; ring.style.width = ring.style.height = 2 * r + 'px'; };
  ov.onpointerup = e => { if (!c) return; const el = VP.el, p = pos(e), g = vRect(el), k = el.videoWidth / g.w, r = Math.hypot(p[0] - c[0], p[1] - c[1]) * k, cx = (c[0] - g.ox) * k, cy = (c[1] - g.oy) * k; c = null;
    if (r < 8) { toast('Glisse du centre jusqu\'au bord du disque'); ring.style.display = 'none'; return; }
    hap('ok'); VP.mark = false; markOff(); runLift({t: el.currentTime, x: cx, y: cy, r}); };
}
function markOff() { VP.box?.querySelector('.vmark')?.remove(); }

/* ---------- l'analyse ---------- */
function runView() {
  return card('Analyse en cours', `<div class="prog" style="height:10px"><i data-vprog style="width:${Math.round(VP.prog * 100)}%"></i></div>
    <p class="small muted" style="margin:10px 0 0" data-anaprog>${esc(VP.msg || 'Préparation…')}</p>
    <p class="tiny dim" style="margin:6px 0 0">Tout se calcule sur le téléphone. Garde l'appli ouverte.</p>
    <div class="btns"><button type="button" class="btn ghost" data-act="vCancel">Annuler</button></div>`);
}
const vProg = (f, msg) => { if (VP.cancel) throw new Error('cancel'); VP.prog = clamp(f, 0, 1); if (msg) VP.msg = msg; const b = $('[data-vprog]'); if (b) b.style.width = Math.round(VP.prog * 100) + '%'; const m = $('[data-anaprog]'); if (m && msg) m.textContent = msg; };
ACT.vCancel = () => { VP.cancel = true; };
async function vBegin() { const E = await veLoad(); VP.cancel = false; VP.st = 'run'; VP.prog = 0; VP.msg = 'Chargement du bonhomme (la 1re fois : environ 30 Mo, mieux en wifi)…'; E.IO.cur = VP.cur; wakeOn(); vidRe(); return E; }
function vFail(e) {
  wakeOff(); VP.st = 'setup';
  if (e?.message !== 'cancel') { VP.msg = ''; toast('L\'analyse a échoué : ' + (e?.message || e)); } else toast('Analyse annulée');
  vidRe();
}
ACT.vRun = async () => {
  let E; try { E = await vBegin(); } catch (e) { vFail(e); return; }
  try {
    const v = VP.cur, P = await E.anaPose(v.id, p => vProg(p * .9, 'Le bonhomme, image par image… ' + Math.round(p * 100) + ' %'));
    vProg(.93, 'Les appuis et le chrono…');
    const A = E.anaCompute({...v, phase: v.phase === 'auto' ? undefined : v.phase}, P);
    VP.P = P; await vDone({...v, an: slimAn(A)});
  } catch (e) { vFail(e); }
};
async function runLift(init) {
  let E; try { E = await vBegin(); } catch (e) { vFail(e); return; }
  const v = VP.cur, blob = await E.vdbGet(v.id);
  if (!blob) { vFail(new Error('La vidéo n\'est pas sur ce téléphone')); return; }
  let el = null;
  try {
    // 1) le corps (profondeur, tronc, genoux), 2) le disque suivi image par image.
    const P = await E.anaPose(v.id, p => vProg(p * .45, 'Le corps, image par image… ' + Math.round(p * 100) + ' %'));
    const A = E.anaCompute(v, P);
    el = E.anVidEl(blob); await new Promise(ok => { el.onloadeddata = ok; setTimeout(ok, 6000); });
    const Du = el.duration || 0, fps = +v.fps || 30, n = Math.min(1800, Math.floor(Du * fps)), vw = el.videoWidth, vh = el.videoHeight, i0 = clamp(Math.floor(init.t * fps), 0, n - 1);
    const getFrame = i => E.anSeek(el, Math.min(Du - .001, (i + .5) / fps));
    await getFrame(i0); const it = E.barSettle(el, vw, vh, init);
    let done = 0;
    const pts = await E.barTrack({src: el, vw, vh, n, i0, fps, init: it, getFrame, onp: () => { done++; if (done % 4 === 0) vProg(.45 + .5 * done / n, 'Le disque, image par image… ' + Math.round(done / n * 100) + ' %'); }});
    if (VP.cancel) throw new Error('cancel');
    await E.vdbPut('b:' + v.id, pts);
    const B = {r: +it.r.toFixed(2), q: +(it.q || 1).toFixed(3), dcm: 45, slow: +v.slow || 1, t0: init.t, n: pts.length, at: Date.now(), sel: 0, ver: BAR_VER};
    const K = E.barKin(B, pts); if (K) B.st = E.barStats(K, v.ex, E.barFacing(P), 0);
    const A2 = barAlign(E, v, P, B); if (A2) Object.assign(A, A2);
    const sure = pts.filter(p => p[4]).length / Math.max(1, pts.length);
    B.sure = +sure.toFixed(2);
    VP.P = P; VP.pts = pts; VP.K = K;
    const v2 = {...v, bar: B}; await vDone({...v2, an: slimAn({...A, rows: E.barRows({...v2, an: A}, B)})});
  } catch (e) { vFail(e); }
  finally { if (el) { URL.revokeObjectURL(el.src); el.remove(); } }
}
// Muscu : le bonhomme se cale sur les répétitions de la barre (le bas, la descente, la montée), plus sûres que la hanche seule.
const BAR_VER = 5;
// Une vidéo de muscu analysée avec la version d'essai (calcul de barre d'avant) et pas encore relue : ses chiffres étaient faux
// (sortie du rack comptée, vitesse sur quelques images, arraché lu comme un squat). On ne les montre pas, on ne les compare pas.
const barOld = v => v.kind === 'lift' && !!v.bar && (v.bar.ver || 0) < BAR_VER;
const barSt = v => v.bar?.st && !barOld(v) ? v.bar.st : null;
function barAlign(E, v, P, B) {
  const s = B?.st; if (!s || s.oly || !s.reps?.length || s.reps[0].tl == null || !P) return null;
  const A = E.anaCompute({...v, bot: s.reps}, P); return A && !A.err ? A : null;
}
// Une vidéo de muscu analysée avec l'ancien calcul : on relit la barre et le bonhomme gardés sur le téléphone, sans refaire l'analyse.
async function barUpgrade(E, v) {
  if (v.kind !== 'lift' || !v.bar || (v.bar.ver || 0) >= BAR_VER || !VP.K || !VP.P) return;
  E.IO.cur = v;
  const pts = VP.pts || [], B = {...v.bar, ver: BAR_VER, st: E.barStats(VP.K, v.ex, E.barFacing(VP.P), v.bar.sel || 0), ...(pts.length ? {sure: +(pts.filter(p => p[4]).length / pts.length).toFixed(2)} : {})};
  const A0 = barAlign(E, v, VP.P, B) || E.anaCompute(v, VP.P), A = A0 && !A0.err ? A0 : v.an;
  const v2 = {...v, bar: B, an: slimAn({...A, rows: E.barRows({...v, an: A}, B)})};
  if (VP.cur?.id !== v.id) return;
  VP.cur = v2; await vidSave(v2);
}
// Ce qui va dans la fiche partagée : les résultats, pas les courbes longues (elles restent sur le téléphone).
function slimAn(A) {
  const C = A.chrono ? {...A.chrono, curve: (A.chrono.curve || []).filter((_, i, L) => L.length <= 80 || i % Math.ceil(L.length / 80) === 0)} : undefined;
  return JSON.parse(JSON.stringify({...A, ...(C ? {chrono: C} : {})}));
}
async function vDone(v) {
  wakeOff(); VP.cur = v; VP.st = 'done'; VP.tab = 'sum'; VE.IO.cur = v; hap('done');
  await vidSave(v); vidRe(); vidDraw();
  toast(v.an?.rel && !v.an.rel.ok ? 'Analyse faite : vidéo peu fiable' : 'Analyse faite');
}
async function recompute() {
  const E = await veLoad(), v = VP.cur, P = VP.P || await E.vdbGet('p:' + v.id); if (!P) { toast('Les points du corps ne sont pas sur ce téléphone : relance l\'analyse'); return; }
  E.IO.cur = v; const A = E.anaCompute({...v, phase: v.phase === 'auto' ? undefined : v.phase}, P);
  const an = slimAn(v.kind === 'lift' && v.bar ? {...A, rows: E.barRows({...v, an: A}, v.bar)} : A);
  VP.cur = {...v, an}; await vidSave(VP.cur); vidRe(); toast('Chiffres recalculés');
}
ACT.vRedo = () => { VP.st = 'setup'; vidRe(); };

/* ---------- les résultats : 2 forts, 2 faibles, 1 consigne, les exercices ---------- */
// Un chiffre est « à confirmer » si la vidéo ne permet pas de le mesurer juste : contact et vol sous 100 i/s, angles filmés
// de biais, cheville et jambe cachée (moins bien vues par le bonhomme). Jamais de point faible avec un tel chiffre.
const TIME_K = new Set(['ct', 'sym', 'air', 'fly']), SOFT_K = new Set(['ank', 'rk']);
function rowSure(v, r) {
  const A = v.an || {}, prec = +A.prec || +A.chrono?.prec || 33;
  if (r.u) return false;
  if (/très variable|à vérifier/.test(r.txt || '')) return false;
  if (v.kind !== 'lift' && prec > 20 && (['knee', 'shin', 'sep', 'hipx'].includes(r.k) || (r.k === 'td' && r.lvl !== 'bad'))) return false;
  if (TIME_K.has(r.k) && prec > 10) return false;
  if (SOFT_K.has(r.k)) return false;
  if (A.view?.q === 'biais' && !['vbar', 'hbar', 'bdrop', 'bardev', 'barfwd', 'bloop', 'vloss'].includes(r.k)) return false;
  if (['vbar', 'hbar', 'bdrop', 'bardev', 'barfwd', 'bloop', 'vloss'].includes(r.k) && (v.bar?.sure ?? 1) < .8) return false;
  return true;
}
// Les exercices de la prochaine séance, pour chaque point faible (skills coach-sprint et prepa-physique).
const EXO = {
  ct: ['Pogos (sauts chevilles raides)', 'A-skips rapides'], td: ['Pied sous la hanche : A-skips', 'Sprints lancés courts, 20 m'], shin: ['Départs en côte', 'Traîneau léger (10 % du poids)'],
  fq: ['Montées de genoux rapides', 'Lattes rapprochées'], rk: ['B-skips', 'Talons-fesses actifs'], thigh: ['Montées de genoux', 'Wall drill'], sep: ['Wall drill', 'Fentes sautées'],
  hipx: ['Départs en côte', 'Bounds (foulées bondissantes)'], rise: ['Départs 3 appuis', 'Traîneau léger'], trunk1: ['Départs en côte', 'Wall drill incliné'], trunk: ['Gainage anti-extension', 'Sprints relâchés'],
  head: ['Regarde le sol à 3 m sur chaque départ'], arm: ['Bras assis, au rythme', 'Sprints relâchés'], elb: ['Bras assis, coudes à 90°'], heel: ['Talons-fesses actifs'], set: ['Départs 3 appuis, épaules sur les mains'],
  vloss: ['Arrête la série à 20 % de perte de vitesse'], depth: ['Squat pause en bas, 2 s', 'Mobilité de cheville'], bardev: ['Tempo squat 3 s en descente', 'Squat pause'], barfwd: ['Tirage avec pause aux genoux'], bloop: ['Tirage d\'arraché'],
  bdrop: ['Arraché en suspension', 'Sots press'], vbar: ['Épaulé en suspension', 'Sauts sur box'], valgus: ['Genoux dehors : élastique aux genoux', 'Fentes lentes'], hipfirst: ['Squat tempo, poitrine haute'], ext: ['Tirage explosif jusqu\'aux orteils'], exth: ['Extension de hanche : hip thrust'], catch: ['Réception en squat avant'], align: ['Traîneau : corps en ligne, pousse derrière']};
function sw(v) {
  const rows = (v.an?.rows || []).filter(Boolean), imp = r => (typeof VE !== 'undefined' ? VE.anImp(r) : 4);
  // Une mesure d'information (tempo, hauteur de barre, hauteur de saut, tronc selon la souplesse) n'est jamais un « point fort ».
  const info = r => ['tempo', 'hbar', 'fly'].includes(r.k) || (v.kind === 'lift' && r.k === 'trunk');
  const sure = rows.filter(r => rowSure(v, r)), good = sure.filter(r => r.lvl === 'good' && !info(r)).sort((a, b) => imp(b) - imp(a));
  const bad = sure.filter(r => r.lvl === 'bad').sort((a, b) => imp(b) - imp(a)), warn = sure.filter(r => r.lvl === 'warn').sort((a, b) => imp(b) - imp(a));
  const weak = [...bad, ...warn].slice(0, 2);
  const cue = typeof VE !== 'undefined' ? VE.anaIntent(v.kind === 'lift' ? 'lift' : 'run', weak, v.an?.coach) : '';
  const exo = [...new Set(weak.flatMap(r => EXO[r.k] || []))].slice(0, 3);
  return {good: good.slice(0, 2), weak, cue, exo, unsure: rows.filter(r => !rowSure(v, r))};
}
function doneView(v) {
  const A = v.an || {}, R = A.rel, run = v.kind !== 'lift';
  if (!A || (!A.rows && !A.chrono && !v.bar)) return `${card('', `<p class="t" style="margin:0">Pas encore analysée.</p><div class="btns"><button type="button" class="btn" data-act="vRedo">Analyser</button></div>`)}`;
  if (barOld(v)) return card('Ancienne analyse', `<p class="t" style="margin:0">Faite avec la version d'essai, qui comptait mal les répétitions et la vitesse de la barre. Ses chiffres ne sont pas montrés : ils seraient faux.</p>
    <p class="small muted" style="margin:8px 0 0">${VP.el ? 'La vidéo est sur ce téléphone : refais l\'analyse (2 à 4 min).' : 'Ouvre cette vidéo sur le téléphone qui l\'a filmée : elle y sera relue toute seule avec le nouveau calcul. Sinon, importe-la de nouveau.'}</p>`, {cls: 'warnc'})
    + `<div class="btns">${VP.el ? '<button type="button" class="btn" data-act="vRedo">Refaire l\'analyse</button>' : ''}<button type="button" class="btn danger" data-act="vDel">Supprimer</button></div>`;
  const tabs = `<div class="seg" role="tablist" style="margin:0 0 12px"><span class="thumb" style="width:calc((100% - 6px)/3);transform:translateX(${['sum', 'detail', 'more'].indexOf(VP.tab) * 100}%)"></span>${[['sum', 'Résumé'], ['detail', run ? 'Appuis' : v.bar?.st?.oly ? 'Phases' : 'Répétitions'], ['more', 'Tout']].map(([k, l]) => `<button type="button" role="tab" data-act="vTab" data-arg="${k}" aria-pressed="${VP.tab === k}" aria-selected="${VP.tab === k}">${l}</button>`).join('')}</div>`;
  let body = '';
  if (VP.tab === 'sum') {
    if (R && !R.ok) body += card('Vidéo pas assez fiable', `<p class="t" style="margin:0">Aucun point fort ni faible n'est tiré de cette vidéo.</p>
      <p class="lbl">Pourquoi</p><ul class="pts">${R.why.map(x => `<li class="bad">${esc(cap(x))}.</li>`).join('')}</ul>${R.tips.length ? `<p class="lbl">La prochaine fois</p><ul class="pts">${R.tips.map(x => `<li>${esc(cap(x))}.</li>`).join('')}</ul>` : ''}`, {cls: 'alert'});
    body += run ? runHero(v) : liftHero(v);
    const s0 = !R || R.ok ? sw(v) : null;
    if (s0 && !s0.good.length && !s0.weak.length) {
      // Rien de sûr : on ne dit rien de faux, on dit comment refilmer.
      const tips = run ? [vCap(v) < 120 ? 'Filme en ralenti, 240 images/s : un appui dure 0,1 s.' : '', v.an?.view?.q === 'biais' ? 'Mets-toi bien de côté, face au couloir, à 8–12 m : de biais, les angles sont faux.' : '', 'Téléphone posé, pas tenu à la main, et 2 plots à 10 m d\'écart dans l\'image.']
        : ['Filme de côté, à 3–4 m, téléphone posé à hauteur de hanche.', 'Le disque entier dans l\'image, du début à la fin de la série.'];
      body += card('Rien de sûr sur cette vidéo', `<p class="t" style="margin:0">Les mesures sont trop imprécises pour juger ce qui est fort ou faible : l'appli ne te dit rien de faux.</p><p class="lbl">Pour la prochaine vidéo</p><ul class="pts">${tips.filter(Boolean).map(x => `<li>${esc(x)}</li>`).join('')}</ul>`, {cls: 'warnc'});
    } else if (s0) {
      const s = s0;
      body += `<div class="two">${card('Points forts', s.good.length ? `<ul class="pts">${s.good.map(r => `<li class="ok"><b>${esc(r.n)}</b> · ${esc(r.txt.split(' · ')[0])}<br><span class="small muted">repère : ${esc(r.ref)}</span></li>`).join('')}</ul>` : '<p class="small muted" style="margin:0">Pas de point fort sûr sur cette vidéo.</p>')}
        ${card('Points faibles', s.weak.length ? `<ul class="pts">${s.weak.map(r => `<li class="${r.lvl === 'bad' ? 'bad' : 'fix'}"><b>${esc(r.n)}</b> · ${esc(r.txt.split(' · ')[0])}<br><span class="small muted">repère : ${esc(r.ref)}</span></li>`).join('')}</ul>` : '<p class="small muted" style="margin:0">Pas de point faible sûr : garde ça.</p>')}</div>`;
      body += card('La consigne', `<p class="big" style="margin:0">« ${esc(s.cue || 'Garde ça')} »</p><p class="small muted" style="margin:6px 0 0">Une seule, pour ta prochaine séance${run ? ' de piste' : ''}.</p>
        ${s.exo.length ? `<p class="lbl">À mettre dans ta prochaine séance</p><ul class="pts">${s.exo.map(x => `<li>${esc(x)}</li>`).join('')}</ul>${run ? `<p class="tiny dim" style="margin:4px 0 0">Sans dépasser ton budget vitesse (${fx(weekPlan(monday(addDays(TODAY, 1))).b)} m).</p>` : ''}` : ''}`, {cls: 'acc'});
      if (s.unsure.length) body += `<p class="tiny dim" style="margin:0 4px 12px">À confirmer (pas assez précis sur cette vidéo, donc ni fort ni faible) : ${esc(s.unsure.map(r => r.n.toLowerCase()).join(', '))}.</p>`;
    }
    body += cmpCard(v);
    if (run) body += refCard(v);
  } else if (VP.tab === 'detail') body += run ? stepsView(v) : v.bar?.st?.oly ? olyView(v) : repsView(v);
  else body += allView(v);
  return tabs + body + `<div class="btns"><button type="button" class="btn ghost" data-act="vRedo">Refaire l'analyse</button><button type="button" class="btn danger" data-act="vDel">Supprimer</button></div>`;
}
ACT.vTab = el => { VP.tab = el.dataset.arg; vidRe(); };
const msTxt = x => Number.isFinite(x) ? Math.round(x * 1000) + ' ms' : '–';
function runHero(v) {
  const C = v.an?.chrono, K = v.an?.key || {}, prec = +v.an?.prec || C?.prec || 33, ctSure = prec <= 10, biais = v.an?.view?.q === 'biais';
  if (C && !C.err) {
    const spSure = !!C.cal || !biais;
    const top = C.top, avg = C.avg, cal = C.cal, last = C.splits?.length >= 2 ? C.splits.at(-1) : null;
    return card('', `<div class="hstack" style="align-items:flex-end"><div class="grow"><p class="small muted" style="margin:0">${top ? 'Vitesse max' : v.an?.sled ? 'Vitesse de poussée' : 'Vitesse sur le passage'}</p>
        <p class="huge" style="margin:2px 0 0">${fx((top || avg).v, 2)}<span class="mid muted"> m/s</span></p><p class="small muted" style="margin:2px 0 0">${fx((top || avg).v * 3.6, 1)} km/h${top ? (cal && top.at >= 0 ? ' · à ' + fx(top.at, 1) + ' m du 1er plot' : '') : avg ? ' · ' + fx(avg.over, 1) + ' m en ' + fx(avg.t, 2) + ' s' : ''}</p></div>
        ${last && cal ? `<div class="right"><p class="small muted" style="margin:0">${fx(last.d, 0)} m</p><p class="big" style="margin:0">${fx(last.t, 2)} s</p></div>` : ''}</div>
      <div class="st3" style="margin-top:12px">${C.rate ? stat(fx(C.rate, 2), 'pas/s', 'fréquence') : K.fq ? stat(fx(K.fq, 2), 'pas/s', 'fréquence') : ''}${C.ct ? stat(Math.round(C.ct.m * 1000), 'ms', 'contact ± ' + Math.max(Math.round((C.ct.sd || 0) * 1000), prec)) : ''}${C.len ? stat(fx(C.len.m, 2), 'm', 'longueur de pas') : ''}</div>
      <p class="tiny dim" style="margin:8px 0 0">vitesse et pas ${rel(spSure)}${cal ? ' (plots)' : biais ? ' (filmé de biais : la vitesse paraît plus faible qu\'elle n\'est)' : ' (échelle : ta taille, ± 5 %)'} · contact ${rel(ctSure)}${ctSure ? '' : ' (filmé à ' + Math.round(1000 / prec) + ' i/s : ± ' + prec + ' ms)'}</p>`);
  }
  return card('', `<div class="st3">${stat(K.spd ? fx(K.spd, 2) : '–', 'm/s', 'vitesse')}${stat(K.fq ? fx(K.fq, 2) : '–', 'pas/s', 'fréquence')}${stat(K.ct ? Math.round(K.ct * 1000) : '–', 'ms', 'contact')}</div>
    <p class="tiny dim" style="margin:8px 0 0">contact ${rel(ctSure)}${C?.err ? ' · ' + esc(C.err) : ''}</p>`);
}
function liftHero(v) {
  const s = v.bar?.st; if (!s) return card('', `<p class="t" style="margin:0">${v.ex === 'jump' ? 'Saut : le corps seulement.' : 'La barre n\'a pas été suivie.'}</p>`);
  const cm = x => Math.round(x * 100), rm = rmOf(v.ex === 'frontsquat' ? 'fsquat' : v.ex), pc = rm && +v.kg ? Math.round(+v.kg / rm.kg * 100) : null;
  if (s.oly) return card('', `<div class="st3">${stat(fx(s.vmax, 2), 'm/s', 'vitesse max')}${stat(cm(s.h), 'cm', 'hauteur')}${s.drop ? stat(cm(s.drop), 'cm', 'chute sous la barre') : stat(cm(s.loop || 0), 'cm', 'courbe')}</div>
    <p class="tiny dim" style="margin:8px 0 0">${+v.kg ? kgTxt(+v.kg) + ' kg' + (pc ? ' · ' + pc + ' % de ton max' : '') + ' · ' : ''}disque suivi ${rel((v.bar.sure ?? 1) >= .8)} · ${Math.round((v.bar.sure ?? 1) * 100)} % des images</p>`);
  const hard = stick(v);
  return card('', `<div class="st3">${stat(s.reps.length, '', plural(s.reps.length, 'répétition'))}${stat(fx(s.vbest || s.vmax, 2), 'm/s', 'vitesse moyenne (meilleure)')}${s.loss != null ? stat(Math.round(s.loss * 100), '%', 'perte de vitesse') : stat(cm(s.range), 'cm', 'écart avant-arrière')}</div>
    ${hard ? `<p class="small" style="margin:10px 0 0">Point dur : ${hard.cm} cm au-dessus du bas (${hard.pct} % de la montée), la barre tombe à ${hard.v} m/s.</p>` : ''}
    ${s.loss != null && s.loss >= .2 ? `<p class="small bad" style="margin:6px 0 0">Plus de 20 % de perte : la série aurait pu s'arrêter avant.</p>` : ''}
    <p class="tiny dim" style="margin:8px 0 0">${+v.kg ? kgTxt(+v.kg) + ' kg' + (pc ? ' · ' + pc + ' % de ton max' : '') + ' · ' : ''}disque suivi ${rel((v.bar.sure ?? 1) >= .8)} · ${Math.round((v.bar.sure ?? 1) * 100)} % des images</p>`);
}
// Le point dur : après la 1re poussée (1re vitesse max), le creux de vitesse avant que la barre reparte (courbe lissée, sur la répétition la plus lente).
function stick(v) {
  const K = VP.K, s = v.bar?.st; if (!K || !s?.reps?.length || s.oly) return null;
  const V = K.vs || K.vy, r = s.reps.reduce((a, b) => b.vm < a.vm ? b : a), a = r.a, b = r.b; if (b - a < 8) return null;
  let p1 = -1, m = -1, again = false;
  for (let i = a + 1; i < b; i++) {
    if (p1 < 0) { if (V[i] > .05 && V[i] >= V[i - 1] && V[i] >= V[i + 1]) p1 = i; continue; }
    if (m < 0 || V[i] < V[m]) m = i;
    if (V[i] > V[m] + .05) { again = true; break; }
  }
  if (p1 < 0 || m < 0 || !again || V[p1] - V[m] < .04) return null;
  const pct = Math.round((K.Y[m] - K.Y[a]) / Math.max(.01, K.Y[b] - K.Y[a]) * 100);
  return pct > 5 && pct < 90 ? {pct, cm: Math.round((K.Y[m] - K.Y[a]) * 100), v: fx(Math.max(0, V[m]), 2)} : null;
}
function stepsView(v) {
  const C = v.an?.chrono, S2 = C?.steps || v.an?.steps || [];
  if (!S2.length) return card('', '<p class="t" style="margin:0">Aucun appui trouvé : filme plus près, ou au ralenti.</p>');
  return card('Les appuis', `<div class="frz" aria-hidden="true">${S2.map(x => `<i class="g" style="flex:${Math.max(.6, (x.ct || .1) * 10)};background:${x.s === 'G' ? '#64D2FF' : '#FF9F0A'}"></i><i style="flex:${Math.max(.3, (x.air ?? x.fl ?? .1) * 10)}"></i>`).join('')}</div>
    <table class="tbl" style="margin-top:10px"><tr><th>#</th><th>Pied</th><th class="n">Contact</th><th class="n">Vol</th><th class="n">Pas</th></tr>
    ${S2.map((x, i) => `<tr data-act="vSeek" data-arg="${x.t}" style="cursor:pointer"><td>${i + 1}</td><td>${x.s === 'G' ? 'gauche' : 'droit'}</td><td class="n">${msTxt(x.ct)}</td><td class="n">${msTxt(x.air ?? x.fl)}</td><td class="n">${Number.isFinite(x.len) ? fx(x.len, 2) + ' m' : '–'}</td></tr>`).join('')}</table>
    <p class="tiny dim" style="margin:8px 0 0">Touche une ligne pour voir l'appui sur la vidéo.</p>`);
}
ACT.vSeek = el => { const e = VP.el; if (!e) return; e.pause(); e.currentTime = +el.dataset.arg * (+VP.cur.slow || 1); };
// Haltérophilie : un essai = un mouvement, lu phase par phase (pas des « répétitions » : se relever après la réception n'en est pas une).
function olyView(v) {
  const s = v.bar.st, K = VP.K, cm = x => Math.round(x * 100), sn = v.ex === 'snatch', jk = v.ex === 'jerk', hb = (D.profile?.height || 0) / 100;
  const at = i => K && Number.isFinite(i) && K.t[i] != null ? K.t[i] * (+v.bar.slow || 1) : null, cat = (v.an?.rows || []).find(r => r && r.k === 'catch');
  const L = [
    ['Tirage', `${fx(s.tv, 2)} s du décollage à la vitesse max`, at(s.off)],
    ['Vitesse max', `${fx(s.vmax, 2)} m/s (repère : ${sn ? '1,8 à 2,1' : jk ? '1,5 à 1,9' : '1,45 à 1,8'})`, null],
    ['Vitesse moyenne', `${fx(s.vmean, 2)} m/s du décollage au plus haut`, null],
    ['Hauteur max', `${cm(s.h)} cm${hb > 1.2 ? ` · ${Math.round(s.h / hb * 100)} % de ta taille` : ''}`, at(s.top)],
    ...(jk ? [] : [['Passage sous la barre', s.drop ? `${cm(s.drop)} cm de chute (repère : ${sn ? '15' : '18'} cm ou moins)` : 'la barre ne redescend pas avant la réception', at(s.ct)]]),
    ...(cat ? [['Réception', cat.txt + (rowSure(v, cat) ? '' : ' (à confirmer)'), at(s.ct)]] : []),
    ...(s.facing ? [['Trajet de la barre', `${cm(s.back)} cm de recul vers toi · ${cm(s.fwd)} cm devant la ligne de départ`, null]] : [['Trajet de la barre', `courbe de ${cm(s.loop || 0)} cm d'avant en arrière`, null]])];
  const curve = K ? (() => { const pad = Math.round(.6 / K.dt), a = Math.max(s.s, s.off - pad), b = Math.min(s.e, s.ct + pad), V = K.vs || K.vy, pts = [];
    for (let i = a; i <= b; i += Math.max(1, Math.round((b - a) / 90))) pts.push({k: K.t[i] * (+v.bar.slow || 1), v: V[i]});
    return `<p class="small muted" style="margin:12px 0 4px">Vitesse de la barre (m/s) : sous le 0, elle descend ; au-dessus, elle monte</p>` + lineChart(pts, {h: 110, c: 'var(--T)', fmt: x => fx(x, 2), xfmt: x => fx(x, 1) + ' s', label: 'Vitesse de la barre', zero: true}); })() : '';
  return card('Les phases', `<table class="tbl">${L.map(([n, t, sk]) => `<tr${sk != null ? ` data-act="vSeek" data-arg="${sk}" style="cursor:pointer"` : ''}><td><b>${n}</b></td><td>${esc(t)}</td></tr>`).join('')}</table>${curve}
    <p class="tiny dim" style="margin:8px 0 0">Disque suivi ${rel((v.bar.sure ?? 1) >= .8)}. Touche une phase pour la voir sur la vidéo.${s.segs?.length > 1 ? ` ${s.segs.length} essais sur la vidéo : celui-ci est le n° ${s.sel + 1}.` : ''}</p>`);
}
function repsView(v) {
  const s = v.bar?.st; if (!s?.reps?.length) return card('', '<p class="t" style="margin:0">Pas de répétition trouvée.</p>');
  const best = Math.max(...s.reps.map(r => r.vm));
  const curve = VP.K ? (() => { const K = VP.K, pad = Math.round(.5 / K.dt), R0 = s.reps[0], R1 = s.reps.at(-1), a = Math.max(s.s, (R0.d ?? R0.a) - pad), b = Math.min(s.e, R1.b + pad), pts = [];
    // Pour l'œil seulement : une moyenne glissante de plus (± 0,1 s), les chiffres du tableau ne changent pas.
    const V = K.vs || K.vy, hw = Math.max(1, Math.round(.1 / K.dt)), mv = i => { let t = 0, c = 0; for (let j = Math.max(0, i - hw); j <= Math.min(V.length - 1, i + hw); j++) { t += V[j]; c++; } return t / c; };
    for (let i = a; i <= b; i += Math.max(1, Math.round((b - a) / 90))) pts.push({k: K.t[i] * (+v.bar.slow || 1), v: mv(i)});
    return `<p class="small muted" style="margin:12px 0 4px">Vitesse de la barre (m/s) : sous le 0, elle descend ; au-dessus, elle monte</p>` + lineChart(pts, {h: 110, c: 'var(--T)', fmt: x => fx(x, 2), xfmt: x => fx(x, 1) + ' s', label: 'Vitesse de la barre', zero: true}); })() : '';
  const str = !s.oly && s.reps[0].as != null;
  return card('Répétitions', `<table class="tbl"><tr><th>#</th><th class="n">Moyenne</th><th class="n">${str ? 'Durée' : 'Max'}</th><th class="n">Montée</th><th class="n">Perte</th></tr>
    ${s.reps.map((r, i) => `<tr${str ? ` data-act="vSeek" data-arg="${r.t0}" style="cursor:pointer"` : ''}><td>${i + 1}</td><td class="n">${fx(r.vm, 2)} m/s</td><td class="n">${str ? fx(r.as, 1) + ' s' : fx(r.vp, 2)}</td><td class="n">${Math.round(r.h * 100)} cm</td><td class="n ${best > 0 && (best - r.vm) / best >= .2 ? 'bad' : ''}">${best > 0 && s.reps.length > 1 ? Math.round((best - r.vm) / best * 100) + ' %' : '–'}</td></tr>`).join('')}</table>${curve}
    <p class="tiny dim" style="margin:8px 0 0">${s.oly ? 'Vitesse moyenne de la montée utile' : 'Vitesse moyenne de toute la montée, du bas jusqu\'en haut'}, comme un capteur de barre ${rel((v.bar.sure ?? 1) >= .8)}.${str ? ' Touche une ligne pour la revoir.' : ''} Arrêt conseillé à 20 % de perte (Pareja-Blanco 2017).</p>`);
}
function allView(v) {
  const rows = (v.an?.rows || []).filter(Boolean), dot = l => `<span class="vdot ${l === 'good' ? '' : l === 'warn' ? 'light' : 'flash'}" style="margin-top:6px"></span>`;
  return card('Tout le détail', rows.length ? `<div class="pf">${rows.map(r => `<div class="pt">${dot(r.lvl)}<div class="grow"><b>${esc(r.n)}</b> ${rel(rowSure(v, r))}<p class="small" style="margin:2px 0 0">${esc(r.txt)}</p><p class="tiny dim" style="margin:2px 0 0">Repère : ${esc(r.ref)}</p></div></div>`).join('')}</div>` : empty('Pas de mesure.'));
}
// Comparé à ta vidéo d'avant du même type : tu vois si ça progresse.
function cmpCard(v) {
  const prev = vlist().filter(x => x.id !== v.id && x.kind === v.kind && (v.kind !== 'lift' ? vPh(x) === vPh(v) : x.ex === v.ex && !barOld(x)) && (x.taken || 0) < (v.taken || Infinity) && (x.an || x.bar)).sort((a, b) => (b.taken || 0) - (a.taken || 0))[0];
  if (!prev) return '';
  const L = [];
  const add = (n, a, b, u, d, hi = true, sure = true) => { if (!Number.isFinite(a) || !Number.isFinite(b)) return; const df = a - b, good = hi ? df > 0 : df < 0; L.push(`<tr><td>${n}${sure ? '' : ' ' + rel(false)}</td><td class="n">${fx(b, d)}${u}</td><td class="n">${fx(a, d)}${u}</td><td class="n ${Math.abs(df) < Math.pow(10, -d) ? '' : good ? 'ok' : 'bad'}">${df > 0 ? '+' : ''}${fx(df, d)}</td></tr>`); };
  if (v.kind === 'lift') { const s = v.bar?.st, p = prev.bar?.st; if (s && p) { add('Vitesse', s.oly ? s.vmax : s.vbest, p.oly ? p.vmax : p.vbest, '', 2); if (+v.kg && +prev.kg) add('Charge', +v.kg, +prev.kg, ' kg', 1); } }
  else { add('Vitesse', vSpeed(v), vSpeed(prev), '', 2); const a = v.an?.key || {}, b = prev.an?.key || {}; add('Fréquence', a.fq, b.fq, '', 2); add('Contact', a.ct * 1000, b.ct * 1000, ' ms', 0, false, (+v.an?.prec || 33) <= 10 && (+prev.an?.prec || 33) <= 10); }
  return L.length ? card('Par rapport à ta vidéo du ' + fmtDM(prev.d), `<table class="tbl"><tr><th></th><th class="n">avant</th><th class="n">là</th><th class="n">écart</th></tr>${L.join('')}</table>`) : '';
}
// Les repères de la phase filmée (skill coach-sprint, biomecanique.md) : départ, accélération ou vitesse max.
function refCard(v) {
  const A = v.an || {}, ph = A.ph, K = A.key || {}, C = A.chrono, row = k => (A.rows || []).find(r => r?.k === k);
  const me = k => { const r = row(k); return r ? esc(r.txt.split(' · ')[0]) + (rowSure(v, r) ? '' : ' ' + rel(false)) : '–'; };
  const T = (head, L, src) => `<table class="tbl"><tr>${head.map((h, i) => `<th${i ? ' class="n"' : ''}>${h}</th>`).join('')}</tr>${L.map(r => `<tr>${r.map((c, i) => `<td${i ? ' class="n"' : ''}>${c}</td>`).join('')}</tr>`).join('')}</table><p class="tiny dim" style="margin:8px 0 0">${src}</p>`;
  const sure = (+A.prec || 33) <= 10, ct1 = A.steps?.[0]?.ct, tr4 = A.steps?.[3]?.trunk;
  if (ph === 'depart') return card('Les repères, au départ', T(['', 'repère', 'toi'], [
    ['Contact au 1er appui', '0,17–0,20 s (meilleurs)<br>0,19–0,23 s (national)', Number.isFinite(ct1) ? fx(ct1, 2) + ' s' + (sure ? '' : ' ' + rel(false)) : '–'],
    ['Tronc au 1er appui', '40 à 50°', me('trunk1')],
    ['Tronc au 4e appui', '30 à 40°', Number.isFinite(tr4) ? fx(tr4) + '°' + (A.view?.q === 'biais' ? ' ' + rel(false) : '') : '–'],
    ['Pied au 1er appui', 'sous ou derrière la hanche', me('td')]], 'Bissas 2021 · Nagahara 2014 · Bezodis 2017'));
  if (ph === 'acc') return card('Les repères, en accélération', T(['', 'repère', 'toi'], [
    ['Contact', 'de 0,20 s au 1er appui à 0,12 s vers 20 m', me('ct')],
    ['Tronc', 'se redresse de 2 à 4° par appui, pas d\'un coup', me('rise')],
    ['Pied', 'sous la hanche, puis juste devant vers les appuis 6 à 10', me('td')],
    ['Fréquence', 'monte jusqu\'au 7e–10e appui, puis stable', me('fq')]], 'Nagahara 2014 et 2018 · von Lieres und Wilkau 2020'));
  if (ph !== 'vmax') return '';
  const f = C?.rate || K.fq, l = C?.len?.m || K.len, td = row('td');
  return card('Les repères, à vitesse max', T(['', 'meilleurs', 'national', 'toi'], [
    ['Contact', '0,08–0,10 s', '0,10–0,11 s', K.ct ? fx(K.ct, 2) + ' s' + (sure ? '' : ' ' + rel(false)) : '–'],
    ['Fréquence', '4,5–5,0 /s', '4,3–4,7 /s', f ? fx(f, 2) : '–'],
    ['Pas', '2,4–2,7 m', '2,2–2,4 m', l ? fx(l, 2) + ' m' : '–'],
    ['Pied devant la hanche', '0,25–0,35 m', '0,30–0,38 m', td && Number.isFinite(+td.v) ? fx(td.v * .49 * (D.profile?.height || 177) / 100, 2) + ' m' + (rowSure(v, td) ? '' : ' ' + rel(false)) : td ? me('td') : '–']], 'Haugen 2019 · Mann 2011 · Hunter 2004 · ta jambe ≈ 49 % de ta taille'));
}
ACT.vDel = async () => {
  const v = VP.cur; if (!v) return;
  const keep = (D.app?.videos || []).find(x => x.id === v.id);
  closeSheet({force: true});
  if (!keep) return;
  await dbSet('settings/app', {...D.app, videos: (D.app.videos || []).filter(x => x.id !== v.id)});
  const back = {...(D.bx?.trash || {})}; back['vid:' + v.id] = {kind: 'video', at: nowISO(), item: keep};
  await dbSet('settings/boites', {...D.bx, trash: back});
  toast('Vidéo mise à la corbeille', {undo: async () => { await vidSave(keep); const t = {...(D.bx?.trash || {})}; delete t['vid:' + v.id]; await dbSet('settings/boites', {...D.bx, trash: t}); }});
};
