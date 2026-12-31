/* ================= Ta course de 0 à 100 m, et les deux côtés de la vidéo (v265) =================
   Oscar : « ma manière de sprinter au global […] du bloc jusqu'à 10 mètres, de 10 à 20 […] jusqu'à 100 mètres », « les images dans l'espace qui sont
   superposées », « en dessous tu vois une ligne qui est verte ou rouge », « juste au-dessus » des points forts et des points faibles.
   · Une case = 10 m. Chaque case prend sa meilleure vidéo : celle filmée à cet endroit, sinon celle de la même partie de course, dessinée pâle et dite
     comme telle. Rien ne se devine : sans vidéo de cette partie, la case reste vide.
   · Le corps a la même taille partout (la jambe sert de mesure), le même sol, et les jambes alternent d'une vidéo à l'autre : pas de saut entre deux cases.
   · La ligne : les repères de cette partie de course, pesés par ce qu'ils font gagner (VS_GAIN). Vert, orange, rouge ; gris sans vidéo.
   · settings/app.chr = 'im' (découpé dans la vidéo) ou 'bon' (bonhomme). Les découpes sont gardées dans la réserve du téléphone, une fois pour toutes. */
var CRO = {i: null, job: 0, sig: '', D: null, X: null, busy: false, sc: 0, no: new Set()}, SDV = {k: 'run', all: false};
var CRO_PH = ['depart', 'acc', 'acc', 'vmax', 'vmax', 'vmax', 'fin', 'fin', 'fin', 'fin'], CRO_N = {depart: 'Départ', acc: 'Accélération', vmax: 'Vitesse max', fin: 'Fin de course'}, CRO_AT = {depart: [0, 10], acc: [10, 20], vmax: [40, 50]};
var CRO_GO = '#30D158', CRO_MID = '#FF9F0A', CRO_NO = '#FF453A';
function chrMeter(s) { const m = /^([\d.,]+) m$/.exec(s || ''); return m ? +m[1].replace(',', '.') : null; }
// Les mètres filmés : dits par le bloc de la séance (ou choisis au moment de filmer) ; sinon seulement la partie de course.
function chrZone(v) {
  const ph = flmPh(v); if (ph === 'depart') return {z: [0, 10], sure: true}; if (ph === 'sled' || !CRO_AT[ph]) return null;
  const Z = s => { if (!s) return null; if (s.fin) return s.dist >= 80 ? [s.dist - 15, s.dist - 5] : null; const a = chrMeter(s.a), b = chrMeter(s.b); return a != null && b != null && b > a && !/^Lancé/.test(s.lb) && s.ph === ph ? [a, b] : null; };
  if (Array.isArray(v.zn) && v.zn[1] > v.zn[0]) return {z: v.zn, sure: true};
  if (v.ses?.id) { const l = vsSes(v.ses.id), it = l?.items?.[v.ses.i], s = it ? flmSpec(it) : l ? flmBlocks(l.items, l.id).find(x => x.lb === v.ses.n) : null, D = +(it?.tg?.dist || it?.reps?.[0]?.dist || (/(\d+) m/.exec(s?.lb || '') || [])[1]) || 0, z = Z(s && {...s, dist: D}); if (z) return {z, sure: true}; }
  return {z: CRO_AT[ph], sure: false};
}
// Un écart plus petit que la précision de la mesure n'est ni un défaut ni une qualité (4,39 pas/s pour 4,40).
function chrNear(v, r) { return r.k === 'fq' && r.lvl !== 'good' && +r.v > .98 * (v.an.ph === 'vmax' ? 4.4 : 4); }
function chrRows(v) { return TV.rows(v).filter(r => !chrNear(v, r) && r.lvl !== 'none' && !['tempo', 'fly', 'set'].includes(r.k) && TV.sure(v, r)); }
function chrScore(v) { let a = 0, b = 0; for (const r of chrRows(v)) { const g = VS_GAIN[r.k] || 1; b += g; a += g * (r.lvl === 'good' ? 1 : r.lvl === 'warn' ? .5 : 0); } return b ? a / b : null; }
function chrOk(v) { return v.kind !== 'lift' && v.an?.rows?.length && !TV.old(v) && !(v.an.rel && !v.an.rel.ok) && !v.an.sled; }
// Les 10 cases. q : 2 filmé là, 1 même partie de course ; null : rien.
function chrBoxes() {
  const V = TV.list().filter(chrOk).map(v => ({v, z: chrZone(v), f: (vsFiab(v)?.f || .3) * Math.exp(-Math.max(0, daysBetween(v.d, TODAY)) / 45) * (CRO.no.has(v.id) ? .05 : 1)})).filter(x => x.z), best = L => L.reduce((a, b) => !a || b.f > a.f ? b : a, null);
  return CRO_PH.map((ph, i) => { const c = 10 * i + 5, on = V.filter(x => x.z.z[0] < c + 1 && x.z.z[1] > c - 1), e = best(on.filter(x => x.z.sure)) || best(on), n = e || ph === 'fin' ? null : best(V.filter(x => flmPh(x.v) === ph)), x = e || n; return {i, ph, v: x?.v || null, q: e ? 2 : n ? 1 : 0, sure: !!e?.z.sure, s: x ? chrScore(x.v) : null}; });
}
function chrCol(s) { const h = (a, b, t) => { const p = c => [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16)), A = p(a), B = p(b); return `rgb(${A.map((x, k) => Math.round(x + (B[k] - x) * t)).join(',')})`; }; return s >= .85 ? CRO_GO : s >= .6 ? h(CRO_MID, CRO_GO, (s - .6) / .25) : s >= .35 ? h(CRO_NO, CRO_MID, (s - .35) / .25) : CRO_NO; }
function chrWord(s) { return s >= .8 ? 'bien' : s >= .5 ? 'à travailler' : 'à corriger'; }

/* ---------- la page ---------- */
function chrHtml() {
  const B = chrBoxes(), on = B.filter(b => b.v); if (!on.length) return ''; clearTimeout(CRO.tm); CRO.tm = setTimeout(chrFill, 40);
  if (CRO.i == null || !B[CRO.i]) { const w = on.slice().sort((a, b) => (a.s ?? 1) - (b.s ?? 1))[0]; CRO.i = w.i; } const b = B[CRO.i], im = S.app?.chr !== 'bon';
  const R = b.v ? chrRows(b.v) : [], w = r => (VS_GAIN[r.k] || 1) * (r.lvl === 'bad' ? 1 : .6), bad = R.filter(r => r.lvl !== 'good').sort((x, y) => w(y) - w(x)).slice(0, 3), good = R.filter(r => r.lvl === 'good').sort((x, y) => w(y) - w(x)).slice(0, bad.length ? 1 : 3), it = r => { const s = TV.say(b.v, r); return `<button type="button" class="chd ${r.lvl === 'good' ? 'ok' : 'no'}" data-vdf="${esc(b.v.id)}|${r.k}"><span><b>${esc(s.t)}</b><small>${esc(s.me)}</small></span>${ICON.chev}</button>`; };
  const st = B.map((x, i) => { const c = x.s == null ? 'var(--chg)' : chrCol(x.s), p = B[i - 1], n = B[i + 1], g = y => y && y.s != null && x.s != null ? `color-mix(in srgb,${c},${chrCol(y.s)})` : c; return `<button type="button" data-chi="${i}" aria-pressed="${i === CRO.i}" class="${x.q === 1 ? 'pal' : ''}" aria-label="${10 * i} à ${10 * i + 10} m, ${x.s == null ? 'pas filmé' : chrWord(x.s)}"><i style="background:linear-gradient(90deg,${g(p)},${c} 50%,${g(n)})"></i></button>`; }).join('');
  return `<div class="card chr"><div class="cht"><h3>Ta course, 0 à 100 m</h3><div class="seg chs" role="group" aria-label="Images ou bonhomme"><button type="button" data-chm="im" aria-pressed="${im}">Images</button><button type="button" data-chm="bon" aria-pressed="${!im}">Bonhomme</button></div></div>
    <div class="chw" data-noswipe><canvas data-chr></canvas></div>
    <div class="chl">${st}</div><div class="chx" aria-hidden="true">${[0, 20, 40, 60, 80, 100].map(x => `<span>${x}</span>`).join('')}</div>
    <div class="chb"><p><b>${10 * b.i} à ${10 * b.i + 10} m</b><span>${CRO_N[b.ph]}</span>${b.s != null ? `<em style="color:${chrCol(b.s)}">${cap(chrWord(b.s))}</em>` : ''}</p>${b.v ? `${b.q === 1 ? `<small>Pas filmé ici : repris de ta vidéo la plus proche.</small>` : !b.sure ? '<small>Placé d\'après ta posture, pas au mètre près.</small>' : ''}${bad.map(it).join('')}${good.map(it).join('')}` : `<small>${b.ph === 'fin' ? 'Filme la fin d\'un 80, 100 ou 120 m.' : 'Pas encore filmé.'}</small>`}</div></div>`;
}
// Les poses de chaque case : 4 par case, les jambes alternent d'une case à l'autre ; deux cases de la même vidéo ne montrent pas les mêmes images.
async function chrData(B) {
  const ids = [...new Set(B.filter(b => b.v).map(b => b.v.id))], C = {}; for (const id of ids) C[id] = await TV.cuts(TV.list().find(v => v.id === id)); const used = {}; let last = null;
  return B.map(b => { const L = b.v && C[b.v.id]?.L; if (!L?.length) return {...b, P: []}; const run = L.filter(x => x.k === 'td' || x.k === 'off'), head = b.i === 0 ? L.filter(x => x.k === 'set' || x.k === 'exit') : [], n = Math.min(run.length, 4); let o = b.i === 0 ? 0 : (used[b.v.id] || 0) % Math.max(1, run.length - n + 1);
    if (last && b.i) for (let k = 0; k < 4 && o + k + n <= run.length; k++) { const x = run[o + k]; if (last.k === 'off' ? x.k === 'td' && x.s !== last.s : x.k === 'off' && x.s === last.s) { o += k; break; } }
    const P = [...head, ...run.slice(o, o + n)]; used[b.v.id] = o + n; last = P.at(-1); return {...b, P}; });
}
var CRO_LEG = 50, CRO_H = 172, CRO_GY = 146;
function chrDraw() {
  const cv = document.querySelector('canvas[data-chr]'), D = CRO.D; if (!cv || !D) return; const im = S.app?.chr !== 'bon', dpr = Math.min(2, devicePixelRatio || 1), L = CRO_LEG, X = []; let x = 0;
  for (const b of D) { const w = b.P.length ? b.P.reduce((a, p) => a + (p.k === 'set' ? 2.1 : p.k === 'exit' ? 1.9 : 1.22), 0) * L + 6 : 104; X.push([x, w]); x += w; } CRO.X = X;
  cv.width = Math.round(x * dpr); cv.height = CRO_H * dpr; cv.style.width = x + 'px'; cv.style.height = CRO_H + 'px'; const g = cv.getContext('2d'); g.scale(dpr, dpr); const cs = getComputedStyle(cv), fg = cs.color, f2 = cs.getPropertyValue('--fg2') || '#999';
  D.forEach((b, i) => { const [a, w] = X[i]; if (i === CRO.i) { g.fillStyle = fg; g.globalAlpha = .06; g.fillRect(a, 0, w, CRO_H); g.globalAlpha = 1; }
    g.strokeStyle = b.s != null ? chrCol(b.s) : f2; g.globalAlpha = b.q === 2 ? 1 : .4; g.lineWidth = 3; g.setLineDash(b.P.length ? [] : [4, 6]); g.beginPath(); g.moveTo(a, CRO_GY + 3); g.lineTo(a + w, CRO_GY + 3); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    g.fillStyle = f2; g.font = '600 12px system-ui,-apple-system,Roboto,sans-serif'; g.textAlign = 'center'; g.fillText(`${10 * i} à ${10 * i + 10} m`, a + w / 2, CRO_GY + 20); if (!b.P.length) g.fillText(b.v ? 'Image absente' : 'Pas filmé', a + w / 2, CRO_GY - 44); });
  D.forEach((b, i) => { let q = X[i][0] + 3; for (const p of b.P) { const w = (p.k === 'set' ? 2.1 : p.k === 'exit' ? 1.9 : 1.22) * L, hx = q + w * (p.k === 'set' ? .42 : p.k === 'exit' ? .45 : .5); q += w; g.globalAlpha = b.q === 2 ? 1 : .5; const I = im && p.im && CRO.img?.get(p.im);
      if (I) { g.save(); g.translate(hx, CRO_GY); g.drawImage(I, p.x0 * L, p.y0 * L, p.w * L, p.w * L); g.restore(); } else chrMan(g, p, hx, CRO_GY, L, fg); } g.globalAlpha = 1; });
}
// Le bonhomme : gauche et droite gardent leurs couleurs, comme sur la vidéo.
function chrMan(g, p, hx, gy, L, fg) {
  const q = j => [hx + p.p[j][0] * L, gy + p.p[j][1] * L], m = (a, b) => { const A = q(a), B = q(b); return [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; }, ln = (P, c, w) => { g.beginPath(); P.forEach((z, i) => i ? g.lineTo(...z) : g.moveTo(...z)); g.strokeStyle = c; g.lineWidth = w; g.stroke(); }; g.lineCap = g.lineJoin = 'round'; const h = m(23, 24), s = m(11, 12), hd = m(7, 8), A = g.globalAlpha;
  const side = o => { const c = o ? '#FF9F0A' : '#5AC8FA'; ln([h, q(25 + o), q(27 + o), q(31 + o)], c, 3.6); g.globalAlpha = A * .75; ln([s, q(13 + o), q(15 + o)], c, 2.4); g.globalAlpha = A; }; side(1); side(0); ln([h, s], fg, 4); g.beginPath(); g.arc(hd[0], hd[1], .165 * L, 0, 7); g.strokeStyle = fg; g.lineWidth = 2.6; g.stroke();
}
async function chrFill() {
  const cv = document.querySelector('canvas[data-chr]'); if (!cv) return; const wr = cv.parentElement; if (!cv._on) { cv._on = 1; wr.addEventListener('scroll', () => { CRO.sc = wr.scrollLeft; }, {passive: true});
  cv.addEventListener('click', e => { const x = e.offsetX, i = CRO.X?.findIndex(([a, w]) => x >= a && x < a + w); if (i >= 0) chrGo(i, true); }); }
  let B = chrBoxes(); const sig = B.map(b => b.v ? b.v.id + (b.v.an?.at || '') : '-').join(); if (CRO.D && CRO.sig === sig) { CRO.D.forEach((b, i) => Object.assign(b, {s: B[i].s})); chrDraw(); wr.scrollLeft = CRO.sc; } else if (CRO.D) chrDraw(); if (CRO.sig === sig && CRO.busy) return; if (CRO.D && CRO.sig === sig && CRO.full) return;
  const job = ++CRO.job; CRO.sig = sig; CRO.busy = true; CRO.full = false; CRO.img = CRO.img || new Map();
  try { let D = await chrData(B); if (job !== CRO.job) return;
    // Une vidéo sans ses images sur ce téléphone passe après les autres.
    for (let k = 0; k < 6; k++) { const no = D.filter(b => b.v && !b.P.length && !CRO.no.has(b.v.id)); if (!no.length) break; no.forEach(b => CRO.no.add(b.v.id)); B = chrBoxes(); CRO.sig = B.map(b => b.v ? b.v.id + (b.v.an?.at || '') : '-').join(); D = await chrData(B); if (job !== CRO.job) return; if (!D.some(b => b.v && !b.P.length && !CRO.no.has(b.v.id))) { CRO.D = D; CRO.i = null; chrTop(); break; } }
    CRO.D = D; chrDraw(); chrSee();
    // Les découpes, une par une : le bonhomme est déjà là pendant ce temps. Rien n'est lancé pendant une analyse.
    const need = {}; for (const b of D) for (const p of b.P) (need[b.v.id] ||= {v: b.v, L: []}).L.push(p); for (const {v, L} of Object.values(need)) { if (VS.on) break; await TV.cut(v, [...new Set(L)], async (p, bl) => { p.im = bl; try { CRO.img.set(bl, await createImageBitmap(bl)); } catch (e) { p.im = null; } if (job === CRO.job) chrDraw(); return job === CRO.job && !VS.on; }); if (job !== CRO.job) return; } CRO.full = !VS.on;
  } catch (e) { console.error(e); } finally { if (job === CRO.job) CRO.busy = false; }
}
function chrSee(soft) { const w = document.querySelector('.chw'), X = CRO.X?.[CRO.i]; if (!w || !X) return; const l = Math.max(0, X[0] + X[1] / 2 - w.clientWidth / 2); if (soft && !matchMedia('(prefers-reduced-motion:reduce)').matches) w.scrollTo({left: l, behavior: 'smooth'}); else w.scrollLeft = l; CRO.sc = l; }
function chrGo(i, stay) { if (CRO.i === i) return; oneHap(8); CRO.i = i; chrTop(); chrDraw(); clearTimeout(CRO.tm); if (!stay) chrSee(true); }
function chrTop() { const c = document.querySelector('.card.chr'); if (!c) return; const t = document.createElement('template'); t.innerHTML = chrHtml(); const n = t.content.firstElementChild; c.querySelector('.chl').replaceWith(n.querySelector('.chl')); c.querySelector('.chb').replaceWith(n.querySelector('.chb')); }

/* ---------- Sprint d'un côté, musculation de l'autre ---------- */
function sideN(k) { return TV.list().filter(v => (v.kind === 'lift') === (k === 'lift')); }
function sidePane(kind) {
  SDV.k = kind === 'lift' ? 'lift' : 'run'; SDV.all = false; CRO.i = null; if (!VS.on) VS.err = '';
  openPane({title: 'Mes vidéos', key: 'side', render: () => { const k = SDV.k, run = k === 'run', L = sideN(k), seen = SDV.all ? L : L.slice(0, 6), pr = TV.progress(k);
    const p = run ? null : TV.points('lift'), pl = (A, c) => A.slice(0, 4).map(o => `<button type="button" class="xpt ${c}" data-vidplay="${esc(o.id)}"><b>${esc(o.n)}</b><small>${esc(o.txt)} · vu ${o.cnt} fois</small></button>`).join('');
    return `<div class="seg flmsg" role="group" aria-label="Sprint ou musculation">${[['run', 'Sprint'], ['lift', 'Musculation']].map(([a, n]) => `<button type="button" data-sdk="${a}" aria-pressed="${k === a}">${n}</button>`).join('')}</div>
      <div class="btnrow two sdb"><button type="button" class="btn" data-sdgo="1">Filmer</button><button type="button" class="btn ghost" data-sdgo="0">Importer</button></div><button type="button" class="linkbtn flmhow" data-sdhow>Où poser le téléphone</button>
      ${run ? vsBusyHtml() + chrHtml() + vsPts(vsPoint(null, chrRecent()), true) : p.good.length || p.bad.length ? `<div class="card xpts">${p.good.length ? `<p class="xh">Points forts</p>${pl(p.good, 'ok')}` : ''}${p.bad.length ? `<p class="xh">Points faibles</p>${pl(p.bad, 'no')}` : ''}</div>` : ''}
      ${L.length ? `<div class="sec-label">${run ? 'Mes vidéos de sprint' : 'Mes vidéos de musculation'}</div><div class="vgrid xvids">${seen.map(v => vidCard(v, cap(fmtShort(v.d)) + ' · ' + TV.line(v))).join('')}</div>${L.length > 6 ? `<button type="button" class="btn ghost" data-sdall style="margin-top:10px;width:100%">${SDV.all ? 'Voir moins' : 'Voir les ' + L.length + ' vidéos'}</button>` : ''}` : `<div class="card empty" style="margin-top:14px"><b>Aucune vidéo ${run ? 'de sprint' : 'de musculation'}</b></div>`}
      ${pr ? `<div class="sec-label">Mes progrès</div><div class="card xprog">${pr}</div>` : ''}`; }});
}
// Les points forts et faibles d'aujourd'hui : ses vidéos des 60 derniers jours, sinon ses 8 dernières.
function chrRecent() { const V = TV.list().filter(chrOk), R = V.filter(v => v.d >= addDays(TODAY, -60)); return R.length >= 3 ? R : V.slice(0, 8); }
document.addEventListener('click', e => {
  const at = q => e.target.closest?.(q); let b;
  if ((b = at('[data-side]'))) { sidePane(b.dataset.side); return; }
  if ((b = at('[data-sdk]'))) { if (SDV.k !== b.dataset.sdk) { oneHap(8); SDV.k = b.dataset.sdk; SDV.all = false; paneRender(); } return; }
  if (at('[data-sdall]')) { SDV.all = !SDV.all; paneRender(); return; }
  if (at('[data-sdhow]')) { flmPane(SDV.k, null, null, true); return; }
  if ((b = at('[data-sdgo]'))) { FLM.k = SDV.k; FLM.L = []; FLM.i = 0; flmPick(b.dataset.sdgo === '1'); return; }
  if ((b = at('[data-chi]'))) { chrGo(+b.dataset.chi); return; }
  if ((b = at('[data-chm]'))) { oneHap(8); S.app = {...(S.app || {}), chr: b.dataset.chm}; document.querySelectorAll('[data-chm]').forEach(x => x.setAttribute('aria-pressed', x === b)); chrDraw(); dbSet('settings/app', {...S.app, updatedAt: new Date().toISOString()}); return; }
  if ((b = at('[data-vdf]'))) { const [id, k] = b.dataset.vdf.split('|'); TV.open(id, k); }
});
