'use strict';
/* TNR Boîtes · les questionnaires : Mon matin (2 min), Mon soir (3 min), Note pour le coach, Bilan mental du mois.
   Une question par carte, qui glisse ; un toucher répond et passe à la suivante. Mêmes champs que TNR Athletics
   (manual/<jour> : well, pains, painTypes, painAt, sick, mornAt, eve, nutrition, acts, notes, closed). */

const Q = {on: null};
const qKey = (kind, k) => `q-${kind}-${k}`;
const qDrop = (kind, k) => { try { localStorage.removeItem('bx-' + qKey(kind, k)); } catch (e) {} };
const NUTRITION = [['Au plan', 'tout comme prévu'], ['Minime', 'un seul petit produit : sucré moins de 25 g, salé moins de 50 g'], ['Petit écart', '150 à 500 kcal en plus (dessert, snack)'], ['Repas libre', 'plus de 500 kcal en plus']];
const MAN_ACT = [['class', 'Cours collectif'], ['bike', 'Vélo'], ['walk', 'Marche'], ['mob', 'Mobilité'], ['run', 'Course'], ['swim', 'Natation'], ['team', 'Sport collectif'], ['gym', 'Musculation'], ['track', 'Athlétisme'], ['other', 'Autre']];
const DSTR = [[1, 'Calme', 'c5'], [2, 'Normal', 'c4'], [3, 'Chargé', 'c2'], [4, 'Très stressant', 'c1']];
const DURS = [30, 45, 60, 75, 90, 105, 120, 150];
const nowHM = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const minTxt = m => m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + String(m % 60).padStart(2, '0') : '') : m + ' min';
const pvCol = v => v >= 5 ? 'var(--bad)' : v >= 3 ? 'var(--fix)' : 'var(--ok)';

function qDraft(kind, k) {
  const sv = store.get(qKey(kind, k), null); if (sv && sv.v === 2) return sv;
  const m = D.manual[k] || {};
  return {v: 2, well: {...(m.well || {})}, pains: {...pains(k)}, painTypes: {...(m.painTypes || {})}, painAt: {...(m.painAt || {})}, sick: [...(m.sick || [])],
    eve: {...(m.eve || {})}, nutrition: m.nutrition ?? null, acts: (m.acts || []).map(a => ({...a})), notes: m.notes || '', noClass: !!m.noClass,
    ses: {gym: {done: m.gymRpe ? true : null, rpe: m.gymRpe || null, min: m.gymMin || null}, track: {done: m.trackRpe ? true : null, rpe: m.trackRpe || null, min: m.trackMin || null, m: m.fromTraining ? null : m.sprintM ?? null}},
    view: 'back', region: null, precise: false, add: null, sickMore: false, _i: null};
}
function qSteps(kind) {
  if (kind === 'matin') return [...WELL.map(w => ({t: 'well', w})), {t: 'pain'}, {t: 'sick'}, {t: 'mrecap'}];
  return [{t: 'dstr'}, {t: 'ses'}, {t: 'acts'}, {t: 'nut'}, {t: 'water'}, {t: 'pain'}, {t: 'note'}, {t: 'erecap'}];
}
function qOpen(kind) {
  if (SH.some(s => s.q)) return;
  const k = TODAY, m = D.manual[k] || {}, steps = qSteps(kind), had = !!store.get(qKey(kind, k), null), d = qDraft(kind, k);
  if (kind === 'soir' && !d.noClass && !d.acts.some(a => a.t === 'class')) {
    const cls = planDay(k).find(x => x.c === 'cours' && /circuit|renfo/i.test(x.n || ''));
    if (cls && (new Date().getHours() * 60 + new Date().getMinutes() >= (tmin(cls.b) ?? 1440))) d.acts.push({t: 'class', min: 120, rpe: 5, auto: true});
  }
  const done = kind === 'matin' ? !!m.mornAt : !!m.closed;
  const i = had && d._i != null ? clamp(d._i, 0, steps.length - 1) : done ? steps.length - 1 : 0;
  Q.on = {kind, k, i, last: -1, dir: 1, steps, d, done, changed: had};
  openSheet({title: kind === 'matin' ? 'Mon matin' : 'Mon soir', full: true, render: qRender, q: true,
    onClose: () => { const S = Q.on; Q.on = null; if (S && S.changed && !S.saved) toast('Gardé : tu reprendras où tu en étais'); }});
}
ACT.qMatin = () => qOpen('matin');
ACT.qSoir = () => qOpen('soir');
const qSheet = () => SH.find(s => s.q);
function qKeep() { const S = Q.on; if (!S) return; S.changed = true; S.d._i = S.i; store.set(qKey(S.kind, S.k), S.d); }
function qUpd() { qKeep(); const s = qSheet(); if (s) sheetRender(s); }
function qGo(dir) {
  const S = Q.on; if (!S) return;
  const i = clamp(S.i + dir, 0, S.steps.length - 1); if (i === S.i) return;
  S.i = i; S.dir = dir; S.d._i = i; if (S.changed) store.set(qKey(S.kind, S.k), S.d);
  const s = qSheet(); if (s) { sheetRender(s); s.wrap.querySelector('.sb').scrollTop = 0; }
}
ACT.qNext = () => { const S = Q.on; if (!S) return; if (S.i === S.steps.length - 1) qSave(); else qGo(1); };
ACT.qPrev = () => qGo(-1);
ACT.qEdit = () => { const S = Q.on; if (!S) return; S.done = false; S.i = 0; S.last = -1; S.dir = -1; const s = qSheet(); if (s) { sheetRender(s); s.wrap.querySelector('.sb').scrollTop = 0; } };
// Une réponse d'un toucher, puis la carte suivante glisse toute seule.
function qAuto(st) { const S = Q.on; setTimeout(() => { if (Q.on === S && S.steps[S.i] === st) qGo(1); }, 190); }

function qRender() {
  const S = Q.on; if (!S) return '';
  const st = S.steps[S.i], anim = S.i !== S.last ? (S.dir < 0 ? ' qcard back' : ' qcard') : ''; S.last = S.i;
  return `<div class="q"><div class="qprog" aria-hidden="true">${S.steps.slice(0, -1).map((_, j) => `<i class="${j <= S.i ? 'on' : ''}"></i>`).join('')}</div>
    <div class="qtrack"><div class="qc${anim}">${st.t.endsWith('recap') ? '' : `<p class="tiny dim" style="margin:0">Étape ${S.i + 1} sur ${S.steps.length - 1}${S.i === 0 && st.t === 'well' ? ' · ton ressenti compte autant que ta montre' : ''}</p>`}${QST[st.t](st, S)}</div></div><div class="qnav">${qNav(st, S)}</div></div>`;
}
function qNav(st, S) {
  const back = S.i && !(st.t.endsWith('recap') && S.done) ? `<button type="button" class="btn ghost" data-act="qPrev" aria-label="Question d'avant" style="flex:0 0 56px;width:56px;padding:0">${ic('back')}</button>` : '';
  const d = S.d, has = {well: d.well[st.w?.[0]] != null, dstr: d.eve.dstr != null, nut: d.nutrition != null, pain: Object.keys(d.pains).length > 0, sick: d.sick.length > 0}[st.t];
  if (st.t === 'mrecap' || st.t === 'erecap') {
    if (S.done) return `<button type="button" class="btn ghost" data-act="qEdit">Modifier mes réponses</button><button type="button" class="btn" data-act="sheetClose">Fermer</button>`;
    return back + `<button type="button" class="btn" data-act="qNext">${st.t === 'mrecap' ? 'Enregistrer mon matin' : 'Enregistrer ma journée'}</button>`;
  }
  const lbl = st.t === 'pain' || st.t === 'sick' ? (has ? 'Suivant' : 'Rien à signaler') : has === false ? 'Passer' : 'Suivant';
  return back + `<button type="button" class="btn${has === false && st.t !== 'pain' && st.t !== 'sick' ? ' ghost' : ''}" data-act="qNext">${lbl}</button>`;
}

const QST = {
  well: (st, S) => { const [id, n, lo, hi] = st.w, v = S.d.well[id], j = WELL.indexOf(st.w);
    return `<p class="qtitle">${esc(n)}</p><p class="qhint">Ce matin, de 1 à 5.</p>
      <div class="scale5" role="group" aria-label="${esc(n)} : 1 = ${esc(lo)}, 5 = ${esc(hi)}">${[1, 2, 3, 4, 5].map(x => `<button type="button" class="c${x}" data-act="qWell" data-arg="${id}|${x}" aria-pressed="${v === x}">${x}</button>`).join('')}</div>
      <div class="ends"><span>1 · ${esc(lo)}</span><span>5 · ${esc(hi)}</span></div>`; },
  pain: (st, S) => qPainStep(S),
  sick: (st, S) => {
    const on = S.d.sick, ch = ([id, l]) => `<button type="button" class="chip" data-act="qSick" data-arg="${id}" aria-pressed="${on.includes(id)}">${esc(l)}</button>`, more = SICK.slice(10), nOn = more.filter(x => on.includes(x[0])).length;
    return `<p class="qtitle">Des signes de maladie ?</p><p class="qhint">Au-dessus du cou (nez, gorge) : séance allégée possible. En dessous (fièvre, poitrine, tout le corps) : repos.</p>
      <div class="chips">${SICK.slice(0, 10).map(ch).join('')}</div>
      <button type="button" class="lnk" data-act="qSickMore" style="margin-top:8px">${S.d.sickMore ? 'Moins de signes' : `Plus de signes${nOn ? ' · ' + nOn + ' coché' + (nOn > 1 ? 's' : '') : ''}`}</button>
      ${S.d.sickMore ? SICK_Z.map(([z, zl]) => { const L = more.filter(x => x[2] === z); return L.length ? `<p class="lbl">${esc(zl)}</p><div class="chips">${L.map(ch).join('')}</div>` : ''; }).join('') : ''}`;
  },
  mrecap: (st, S) => qMornSyn(S),
  dstr: (st, S) => `<p class="qtitle">Ta journée, côté stress ?</p><p class="qhint">Études, travail, déplacements, tout compte.</p>
    <div class="scale4" role="group" aria-label="Stress de la journée">${DSTR.map(([v, l, c]) => `<button type="button" class="${c}" data-act="qDstr" data-arg="${v}" aria-pressed="${S.d.eve.dstr === v}">${l}</button>`).join('')}</div>`,
  ses: (st, S) => qSesStep(S),
  acts: (st, S) => qActsStep(S),
  nut: (st, S) => `<p class="qtitle">Tes repas d'aujourd'hui ?</p><p class="qhint">Par rapport à ton menu prévu.</p>
    <div class="scale4" role="group" aria-label="Alimentation">${NUTRITION.map(([l, h], i) => `<button type="button" class="${['c5', 'c4', 'c2', 'c1'][i]}" data-act="qNut" data-arg="${i}" aria-pressed="${S.d.nutrition === i}">${l}<small>${esc(h)}</small></button>`).join('')}</div>`,
  water: (st, S) => `<p class="qtitle">Ton eau</p><p class="qhint">Les 2 gourdes de 1 L sont pleines d'office. Touche pour corriger.</p>${typeof waterUI === 'function' ? waterUI(S.k) : ''}`,
  note: (st, S) => `<p class="qtitle">Un mot sur ta journée ?</p><p class="qhint">Sensations, digestion, consignes du kiné. Facultatif.</p>
    <textarea class="field" data-qin="notes" rows="4" placeholder="Ex. Ischio gauche un peu tendu après les 120 m.">${esc(S.d.notes)}</textarea>
    <div class="list" style="margin-top:12px">${rowBtn('qNote', 'note', 'Note pour le coach', 'Un changement de programme, un voyage, une gêne')}</div>`,
  erecap: (st, S) => qEveSyn(S)
};

/* ---------- les douleurs : la zone, puis le muscle ou l'articulation si tu le sens ---------- */
function qBody(view, S) {
  const d = S.d, inPain = (r, side) => Object.keys(d.pains).some(l => l === r[1] + side || [...r[6], ...r[7]].some(x => l === x + side));
  let s = '', z = '';
  for (const r of BODY[view]) {
    const [id, title, dx, cy, rx, ry] = r;
    for (const [sx, side] of dx === 0 ? [[0, '']] : [[-1, ' D'], [1, ' G']]) {
      const cx = 100 + (view === 'front' ? sx : -sx) * dx, k2 = id + side, on = d.region === k2, hurt = inPain(r, side);
      if (hurt || on) z += `<ellipse cx="${cx}" cy="${cy}" rx="${rx + 3}" ry="${ry + 3}" fill="${on ? 'var(--acc)' : '#ff6b5e'}" opacity="${on ? .75 : .85}" filter="url(#qsoft)"/>`;
      s += `<ellipse class="rg" data-act="qRegion" data-arg="${k2}" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" role="button" tabindex="0" aria-label="${esc(title + (side === ' D' ? ' droite' : side === ' G' ? ' gauche' : ''))}"/>`;
    }
  }
  return `<svg class="body" viewBox="0 0 200 392" role="group" aria-label="Silhouette ${view === 'front' ? 'de face' : 'de dos'}"><defs><linearGradient id="qsil" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1d2433"/><stop offset=".5" stop-color="#36405a"/><stop offset="1" stop-color="#1d2433"/></linearGradient>
    <filter id="qsoft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4"/></filter><clipPath id="qclip"><path d="${SIL}"/></clipPath></defs>
    <path d="${SIL}" fill="url(#qsil)" stroke="rgba(255,255,255,.12)"/><g clip-path="url(#qclip)" pointer-events="none">${z}</g>${s}
    <text x="12" y="20" style="font:700 12px var(--font);fill:var(--ink3)">${view === 'front' ? 'D' : 'G'}</text><text x="188" y="20" text-anchor="end" style="font:700 12px var(--font);fill:var(--ink3)">${view === 'front' ? 'G' : 'D'}</text></svg>`;
}
function qPainStep(S) {
  const d = S.d, view = d.view, [rid, side = ''] = (d.region || '').split(/(?= [DG]$)/), r = rid ? BODY[view].find(x => x[0] === rid) : null;
  const yest = Object.entries(pains(addDays(S.k, -1))).filter(([l, v]) => +v > 0 && !(l in d.pains));
  const chip = (st, type) => { const l = st + side; return `<button type="button" class="chip" data-act="qPart" data-arg="${esc(l)}|${type}" aria-pressed="${l in d.pains}">${esc(st)}</button>`; };
  const sideW = side === ' D' ? ' droite' : side === ' G' ? ' gauche' : '';
  return `<p class="qtitle">${S.kind === 'soir' ? 'Une douleur ce soir ?' : 'Une douleur ou une gêne ?'}</p><p class="qhint">Touche l'endroit. 3 sur 10 ou plus : la séance s'adapte.</p>
    ${yest.length ? `<p class="lbl" style="margin-top:0">Hier</p><div class="chips">${yest.map(([l, v]) => `<button type="button" class="chip" data-act="qYest" data-arg="${esc(l)}">${esc(l)} · ${v}/10</button>`).join('')}</div>` : ''}
    ${Object.entries(d.pains).map(([l, v]) => `<div class="prow"><div class="hstack"><b class="grow">${esc(l)}</b><label class="tiny dim" style="display:flex;align-items:center;gap:6px">à<input type="time" class="field tm" data-qin="painAt|${esc(l)}" value="${esc(d.painAt[l] || '')}"></label><button type="button" class="lnk" data-act="qPainDel" data-arg="${esc(l)}" style="padding:4px 0 4px 8px">Retirer</button></div>
      <div class="p10" role="group" aria-label="Douleur ${esc(l)} sur 10">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(x => `<button type="button" data-act="qPv" data-arg="${esc(l)}|${x}" aria-pressed="${+v === x}"${+v === x ? ` style="background:${pvCol(x)}"` : ''}>${x}</button>`).join('')}</div></div>`).join('')}
    <div class="seg" role="group" aria-label="Vue" style="margin:12px auto 8px;max-width:260px">${[['front', 'Face'], ['back', 'Dos']].map(([v, l]) => `<button type="button" data-act="qView" data-arg="${v}" aria-pressed="${view === v}"${view === v ? ' style="background:var(--acc);color:#12161d"' : ''}>${l}</button>`).join('')}</div>
    <div class="bodies one" data-noswipe>${qBody(view, S)}</div>
    ${r ? `<div class="pz"><div class="hstack"><b class="grow">${esc(r[1])}${sideW}</b><button type="button" class="chip" data-act="qPart" data-arg="${esc(r[1] + side)}|zone" aria-pressed="${(r[1] + side) in d.pains}">${(r[1] + side) in d.pains ? 'Zone notée' : 'Noter la zone'}</button></div>
      ${d.precise ? `<p class="lbl">Muscles et tendons</p><div class="chips">${r[6].map(x => chip(x, 'muscle')).join('')}</div><p class="lbl">Articulations et os</p><div class="chips">${r[7].map(x => chip(x, 'joint')).join('')}</div>`
        : `<button type="button" class="lnk" data-act="qPrecise">Préciser le muscle ou l'articulation</button>`}</div>` : '<p class="tiny dim center" style="margin:6px 0 0">D = droite, G = gauche.</p>'}`;
}
ACT.qWell = el => { const S = Q.on; if (!S) return; const [id, v] = el.dataset.arg.split('|'); S.d.well[id] = +v; hap('tick'); qUpd(); qAuto(S.steps[S.i]); };
ACT.qView = el => { const S = Q.on; if (!S) return; S.d.view = el.dataset.arg; S.d.region = null; S.d.precise = false; qUpd(); };
ACT.qRegion = el => { const S = Q.on; if (!S) return; const k2 = el.dataset.arg; S.d.region = S.d.region === k2 ? null : k2; S.d.precise = false; hap('tick'); qUpd(); };
ACT.qPrecise = () => { const S = Q.on; if (!S) return; S.d.precise = true; qUpd(); };
function qPainSet(l, v, type) { const d = Q.on.d; d.pains[l] = v; if (type) d.painTypes[l] = type; if (!d.painAt[l] && Q.on.k === TODAY) d.painAt[l] = nowHM(); }
ACT.qPart = el => { const S = Q.on; if (!S) return; const i = el.dataset.arg.lastIndexOf('|'), l = el.dataset.arg.slice(0, i), type = el.dataset.arg.slice(i + 1);
  if (l in S.d.pains) { delete S.d.pains[l]; delete S.d.painTypes[l]; delete S.d.painAt[l]; } else { qPainSet(l, 2, type); hap('tick'); } qUpd(); };
ACT.qYest = el => { const S = Q.on; if (!S) return; const l = el.dataset.arg, y = addDays(S.k, -1); qPainSet(l, +pains(y)[l] || 2, D.manual[y]?.painTypes?.[l] || 'zone'); hap('tick'); qUpd(); };
ACT.qPv = el => { const S = Q.on; if (!S) return; const i = el.dataset.arg.lastIndexOf('|'), l = el.dataset.arg.slice(0, i); S.d.pains[l] = +el.dataset.arg.slice(i + 1); hap('tick'); qUpd(); };
ACT.qPainDel = el => { const S = Q.on; if (!S) return; const l = el.dataset.arg; delete S.d.pains[l]; delete S.d.painTypes[l]; delete S.d.painAt[l]; qUpd(); };
ACT.qSick = el => { const S = Q.on; if (!S) return; const id = el.dataset.arg, L = new Set(S.d.sick); L.has(id) ? L.delete(id) : L.add(id); S.d.sick = [...L]; hap('tick'); qUpd(); };
ACT.qSickMore = () => { const S = Q.on; if (!S) return; S.d.sickMore = !S.d.sickMore; qUpd(); };
ACT.qDstr = el => { const S = Q.on; if (!S) return; S.d.eve = {...S.d.eve, dstr: +el.dataset.arg}; hap('tick'); qUpd(); qAuto(S.steps[S.i]); };
ACT.qNut = el => { const S = Q.on; if (!S) return; S.d.nutrition = +el.dataset.arg; hap('tick'); qUpd(); qAuto(S.steps[S.i]); };
document.addEventListener('input', e => {
  const t = e.target.closest?.('[data-qin]'); if (!t || !Q.on) return;
  const [f, a] = t.dataset.qin.split(/\|(.*)/s), d = Q.on.d;
  if (f === 'notes') d.notes = t.value;
  else if (f === 'painAt') d.painAt[a] = t.value;
  else if (f === 'sesMin') { d.ses[a].min = +t.value || null; }
  else if (f === 'sesM') { d.ses[a].m = t.value === '' ? null : +t.value; }
  else if (f === 'addMin') { if (d.add) d.add.min = +t.value || null; }
  Q.on.changed = true; d._i = Q.on.i; store.set(qKey(Q.on.kind, Q.on.k), d);
});

/* ---------- la synthèse du matin, et ce qu'elle change à la séance ---------- */
function qTmp(S, fn) {
  const k = S.k, keep = D.manual[k];
  D.manual[k] = {...(keep || {}), ...qDoc(S, true)};
  try { return fn(); } finally { if (keep === undefined) delete D.manual[k]; else D.manual[k] = keep; }
}
function qMornSyn(S) {
  const w = S.d.well, vals = WELL.map(([id]) => w[id]).filter(Boolean), pct = vals.length ? Math.round(mean(vals.map(v => (v - 1) / 4)) * 100) : null;
  const low = WELL.filter(([id]) => w[id] && w[id] <= 2).map(([, n]) => n.toLowerCase()), P = Object.entries(S.d.pains).filter(([, v]) => +v > 0).sort((a, b) => b[1] - a[1]);
  const sick = S.d.sick.map(id => SICK.find(x => x[0] === id)?.[1]).filter(Boolean), k = S.k;
  const dec = qTmp(S, () => decide(k)), v = dec.v === 'none' || dec.v === 'done' ? null : dec.v;
  const night = [G(k, 'sleepS') ? durH(G(k, 'sleepS') / 3600) + ' de sommeil' : '', G(k, 'hrv') ? 'VFC ' + Math.round(G(k, 'hrv')) + ' ms' : '', G(k, 'rhr') ? 'FC repos ' + Math.round(G(k, 'rhr')) : ''].filter(Boolean).join(' · ');
  return `<p class="qtitle">${S.done ? 'Ton matin' : 'Ta synthèse'}</p>${S.done && D.manual[k]?.mornAt ? `<p class="qhint">Enregistré à ${hfr(tmin(new Date(D.manual[k].mornAt).toTimeString()))}.</p>` : '<p class="qhint">Vérifie, puis enregistre.</p>'}
    ${pct != null ? `<div class="hstack" style="margin:4px 0 12px">${ring(pct, 100, {txt: pct, sub: '%', size: 82, c: pct >= 70 ? 'var(--ok)' : pct >= 45 ? 'var(--fix)' : 'var(--bad)'})}<div class="grow"><b class="mid">${pct >= 70 ? 'En forme' : pct >= 45 ? 'Correct' : 'Fatigué'}</b><p class="small muted" style="margin:2px 0 0">Ton état du matin ${rel(true)}</p></div></div>` : ''}
    <div class="list">${[['Nuit (montre)', night || 'pas encore reçue'], ['Points faibles', low.join(', ') || 'aucun'], ['Douleurs', P.length ? P.map(([l, x]) => l + ' ' + x + '/10').join(', ') : 'aucune'], ['Maladie', sick.join(', ') || 'rien']]
      .map(([a, b]) => `<div class="row" style="min-height:48px"><span class="tx"><span style="margin:0">${esc(a)}</span><b style="font-size:15.5px">${esc(b)}</b></span></div>`).join('')}</div>
    ${v ? `<div class="card acc" style="margin-top:4px"><div class="hstack">${vdot(v)}<b class="mid">${v === 'rest' ? 'Repos aujourd\'hui' : 'Séance ' + VNAME[v].toLowerCase()}</b></div><p class="small muted" style="margin:6px 0 0">Pourquoi : ${esc(dec.why.join(' · '))}.</p></div>`
      : `<div class="card flat" style="margin-top:4px"><p class="t" style="margin:0">${dec.v === 'done' ? 'Ta séance du jour est déjà faite.' : 'Pas de séance prévue aujourd\'hui : marche, mobilité, récupération.'}</p></div>`}`;
}

/* ---------- le soir : séances, activités, repas, eau, douleurs ---------- */
function qSesStep(S) {
  const k = S.k, L = logsOn(k).filter(l => l.kind !== 'extra'), plan = daySessions(k), d = S.d;
  const kinds = [...new Set([...plan.map(s => s.kind), ...L.map(l => l.kind), ...['gym', 'track'].filter(x => d.ses[x].done)])];
  const block = kind => {
    const lg = L.find(l => l.kind === kind), p = plan.find(s => s.kind === kind), s = d.ses[kind], nm = kind === 'track' ? 'Piste' : 'Muscu';
    if (lg) return `<div class="card flat"><div class="hstack">${vdot('done')}<b class="grow">${nm} · ${esc(lg.name || p?.p.name || '')}</b><span class="ok small">${ic('check').replace('<svg', '<svg style="width:18px;height:18px"')}</span></div>
      <p class="small muted" style="margin:6px 0 0">Enregistrée dans Terrain : RPE ${lg.rpe ?? '–'} · ${lg.min ? minTxt(+lg.min) : '–'}${lg.sprintM ? ' · ' + fx(lg.sprintM) + ' m rapides' : ''}</p></div>`;
    const fast = kind === 'track' && p ? planFast(sessVer(p.p, verFor(k, 'track'), k)) : null;
    return `<div class="card flat"><b>${nm}${p ? ' · ' + esc(p.p.name || '') : ''}</b>
      <div class="seg" role="group" style="margin-top:10px">${[[true, 'Faite'], [false, 'Pas faite']].map(([v, l]) => `<button type="button" data-act="qSes" data-arg="${kind}|${v ? 1 : 0}" aria-pressed="${s.done === v}"${s.done === v ? ' style="background:var(--acc);color:#12161d"' : ''}>${l}</button>`).join('')}</div>
      ${s.done ? `<p class="lbl">Effort ressenti (RPE)</p><div class="p10 r10" role="group" aria-label="RPE">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(x => `<button type="button" data-act="qSesRpe" data-arg="${kind}|${x}" aria-pressed="${s.rpe === x}"${s.rpe === x ? ' style="background:var(--acc)"' : ''}>${x}</button>`).join('')}</div>
        <div class="ends"><span>1 · très facile</span><span>10 · maximal</span></div>
        <p class="lbl">Durée</p><div class="chips">${DURS.map(m => `<button type="button" class="chip" data-act="qSesMin" data-arg="${kind}|${m}" aria-pressed="${s.min === m}">${minTxt(m)}</button>`).join('')}</div>
        ${kind === 'track' ? `<p class="lbl">Mètres rapides (90 % et plus)</p><input class="field" type="number" inputmode="numeric" min="0" step="10" data-qin="sesM|track" value="${s.m ?? fast ?? ''}" placeholder="${fast ?? 0}">` : ''}` : ''}</div>`;
  };
  return `<p class="qtitle">Tes séances</p><p class="qhint">${kinds.length ? 'Ton effort ressenti × la durée : c\'est la charge la plus fiable.' : 'Rien de prévu aujourd\'hui.'}</p>
    ${kinds.map(block).join('')}
    ${['gym', 'track'].filter(x => !kinds.includes(x)).map(x => `<button type="button" class="btn ghost sm" data-act="qSes" data-arg="${x}|1" style="margin:0 8px 8px 0">${ic('plus')}${x === 'track' ? 'Piste faite' : 'Muscu faite'}</button>`).join('')}`;
}
ACT.qSes = el => { const S = Q.on; if (!S) return; const [kind, v] = el.dataset.arg.split('|'); S.d.ses[kind].done = v === '1'; if (v === '1' && kind === 'track' && S.d.ses.track.m == null) { const p = daySessions(S.k).find(s => s.kind === 'track'); if (p) S.d.ses.track.m = planFast(sessVer(p.p, verFor(S.k, 'track'), S.k)); } hap('tick'); qUpd(); };
ACT.qSesRpe = el => { const S = Q.on; if (!S) return; const [kind, v] = el.dataset.arg.split('|'); S.d.ses[kind].rpe = +v; hap('tick'); qUpd(); };
ACT.qSesMin = el => { const S = Q.on; if (!S) return; const [kind, v] = el.dataset.arg.split('|'); S.d.ses[kind].min = +v; hap('tick'); qUpd(); };
function qActsStep(S) {
  const d = S.d, a = d.add, w = (G(S.k, 'acts') || []).slice().sort((x, y) => (x.start || '').localeCompare(y.start || ''));
  return `<p class="qtitle">Autres activités</p><p class="qhint">Cours, vélo, marche… elles comptent dans ta charge.</p>
    ${d.acts.length ? `<div class="list">${d.acts.map((x, i) => `<div class="row"><span class="tx"><b>${esc(MAN_ACT.find(m => m[0] === x.t)?.[1] || x.t)}</b><span>${minTxt(x.min)} · RPE ${x.rpe}${x.auto ? ' · d\'après ton planning' : ''}</span></span><button type="button" class="lnk" data-act="qActDel" data-arg="${i}">Retirer</button></div>`).join('')}</div>` : ''}
    ${a ? `<div class="card flat"><p class="lbl" style="margin-top:0">Quoi</p><div class="chips">${MAN_ACT.map(([v, l]) => `<button type="button" class="chip" data-act="qActT" data-arg="${v}" aria-pressed="${a.t === v}">${l}</button>`).join('')}</div>
        <p class="lbl">Durée</p><div class="chips">${DURS.map(m => `<button type="button" class="chip" data-act="qActMin" data-arg="${m}" aria-pressed="${a.min === m}">${minTxt(m)}</button>`).join('')}</div>
        <p class="lbl">Effort ressenti (RPE)</p><div class="p10 r10" role="group" aria-label="RPE">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(x => `<button type="button" data-act="qActRpe" data-arg="${x}" aria-pressed="${a.rpe === x}"${a.rpe === x ? ' style="background:var(--acc)"' : ''}>${x}</button>`).join('')}</div>
        <div class="btns"><button type="button" class="btn ghost" data-act="qActNo">Annuler</button><button type="button" class="btn" data-act="qActOk"${a.min ? '' : ' disabled'}>Ajouter</button></div></div>`
      : `<button type="button" class="btn soft" data-act="qActAdd">${ic('plus')}Ajouter une activité</button>`}
    ${w.length ? `<p class="lbl">Reçu de ta montre</p><div class="list">${w.map(x => `<div class="row" style="min-height:48px"><span class="tx"><b>${esc(x.name || x.type || 'Activité')}</b><span>${x.min ? minTxt(Math.round(x.min)) : ''}${x.km ? ' · ' + fx(x.km, 1) + ' km' : ''}${x.avgHr ? ' · ' + Math.round(x.avgHr) + ' bpm' : ''}</span></span></div>`).join('')}</div>` : ''}`;
}
ACT.qActAdd = () => { const S = Q.on; if (!S) return; S.d.add = {t: wdOf(S.k) === 2 ? 'class' : 'bike', min: null, rpe: 5}; qUpd(); };
ACT.qActNo = () => { const S = Q.on; if (!S) return; S.d.add = null; qUpd(); };
ACT.qActT = el => { const S = Q.on; if (!S?.d.add) return; S.d.add.t = el.dataset.arg; qUpd(); };
ACT.qActMin = el => { const S = Q.on; if (!S?.d.add) return; S.d.add.min = +el.dataset.arg; qUpd(); };
ACT.qActRpe = el => { const S = Q.on; if (!S?.d.add) return; S.d.add.rpe = +el.dataset.arg; qUpd(); };
ACT.qActOk = () => { const S = Q.on; if (!S?.d.add?.min) return; const a = S.d.add; S.d.acts.push({t: a.t, min: a.min, rpe: a.rpe}); if (a.t === 'class') S.d.noClass = false; S.d.add = null; hap('ok'); qUpd(); };
ACT.qActDel = el => { const S = Q.on; if (!S) return; const i = +el.dataset.arg; if (S.d.acts[i]?.t === 'class') S.d.noClass = true; S.d.acts.splice(i, 1); qUpd(); };
function qEveSyn(S) {
  const k = S.k, d = S.d, L = qTmp(S, () => sLoad(k)), ef = toEffort(L.total), w = waterOf(k), bt = bedTarget(k);
  return `<p class="qtitle">${S.done ? 'Ta journée' : 'Ta journée en bref'}</p><p class="qhint">${S.done ? 'Journée enregistrée.' : 'Vérifie, puis enregistre.'}</p>
    <div class="hstack" style="margin:4px 0 12px">${ring(ef, 21, {txt: fx(ef, 1), sub: '/21', size: 82, c: 'var(--T)'})}<div class="grow"><b class="mid">Effort ${effortLevel(ef).toLowerCase()}</b><p class="small muted" style="margin:2px 0 0">${fx(L.total)} RPE × min ${rel(L.parts.every(p => p.sure))}</p></div></div>
    <div class="list">${[...L.parts.map(p => [p.t, (p.rpe ? 'RPE ' + fx(p.rpe) + ' · ' : '') + (p.min ? minTxt(Math.round(p.min)) : '') + (p.sure ? '' : ' · d\'après ton cœur')]),
      ['Stress', DSTR.find(x => x[0] === d.eve.dstr)?.[1] || '–'], ['Repas', d.nutrition != null ? NUTRITION[d.nutrition][0] : '–'], ['Eau', fx(w.L, 1) + ' L sur ' + fx(waterGoal(k), 1) + ' L'],
      ['Douleurs', Object.entries(d.pains).filter(([, v]) => +v > 0).map(([l, v]) => l + ' ' + v + '/10').join(', ') || 'aucune']]
      .map(([a, b]) => `<div class="row" style="min-height:48px"><span class="tx"><span style="margin:0">${esc(a)}</span><b style="font-size:15.5px">${esc(b)}</b></span></div>`).join('')}</div>
    <div class="card acc"><div class="hstack"><span class="accc">${ic('bed').replace('<svg', '<svg style="width:22px;height:22px"')}</span><b class="mid grow">Au lit à ${hfr(bt.t)}</b></div><p class="small muted" style="margin:6px 0 0">${bt.shift ? `Tes derniers couchers étaient tard : on recale d'1 h, puis ${hfr(bt.ideal)} les soirs suivants. Lever à ${hfr(bt.wake)}.` : `Pour ${durH(sleepGoal())} de sommeil avant ton lever de ${hfr(bt.wake)}.`}</p></div>`;
}

/* ---------- enregistrer : le document du jour en entier (comme TNR Athletics) ---------- */
function qDoc(S, tmp) {
  const d = S.d, m = D.manual[S.k] || {}, doc = {...m, date: S.k};
  if (S.kind === 'matin') { if (Object.keys(d.well).length) doc.well = {...d.well}; if (!tmp) doc.mornAt = nowISO(); }
  doc.pains = Object.fromEntries(Object.entries(d.pains).map(([l, v]) => [l, +v]));
  doc.painTypes = Object.fromEntries(Object.entries(d.painTypes).filter(([l]) => l in doc.pains));
  const pa = Object.fromEntries(Object.entries(d.painAt).filter(([l, t]) => t && l in doc.pains)); if (Object.keys(pa).length) doc.painAt = pa; else delete doc.painAt;
  delete doc.pain;
  if (d.sick.length) doc.sick = [...d.sick]; else delete doc.sick;
  if (S.kind === 'soir') {
    if (d.eve.dstr != null) doc.eve = {...(m.eve || {}), ...d.eve};
    if (d.nutrition != null) doc.nutrition = d.nutrition;
    if (d.acts.length) doc.acts = d.acts.map(a => ({...a})); else delete doc.acts;
    if (d.noClass) doc.noClass = true; else delete doc.noClass;
    const t = d.notes.trim(); if (t) doc.notes = t; else delete doc.notes;
    const hasLog = kind => logsOn(S.k).some(l => l.kind === kind);
    for (const [kind, R, Mi] of [['gym', 'gymRpe', 'gymMin'], ['track', 'trackRpe', 'trackMin']]) {
      if (hasLog(kind)) continue;
      const s = d.ses[kind];
      if (s.done && s.rpe) { doc[R] = s.rpe; doc[Mi] = s.min || (kind === 'track' ? 75 : 90); } else if (s.done === false) { delete doc[R]; delete doc[Mi]; }
    }
    if (!hasLog('track')) { if (d.ses.track.done && d.ses.track.m != null) doc.sprintM = d.ses.track.m; else if (d.ses.track.done === false) delete doc.sprintM; }
    if (!tmp) { doc.closed = true; delete doc.closedAuto; }
  }
  return doc;
}
async function qSave() {
  const S = Q.on; if (!S) return;
  if (S.kind === 'soir') { for (const kind of ['gym', 'track']) { const s = S.d.ses[kind]; if (s.done && !s.rpe && !logsOn(S.k).some(l => l.kind === kind)) { toast(`Indique ton effort (RPE) pour ${kind === 'track' ? 'la piste' : 'la muscu'}`); S.i = S.steps.findIndex(x => x.t === 'ses'); S.last = -1; sheetRender(qSheet()); return; } } }
  const doc = qDoc(S);
  S.saved = true; qDrop(S.kind, S.k);
  hap('done');
  closeSheet({force: true});
  await dbSet('manual/' + S.k, doc);
  toast(S.kind === 'matin' ? 'Matin enregistré' : 'Journée enregistrée. Bonne nuit');
  if (S.kind === 'matin') go('B', 'jour', {top: true});
}

/* ---------- glisser la carte : vers la droite = question d'avant, vers la gauche = suivante ---------- */
(() => {
  let s = null, swallow = 0;
  addEventListener('pointerdown', e => {
    if (!Q.on || e.button > 0) return; const t = e.target.closest?.('.qtrack'); if (!t || e.target.closest('input,textarea,[data-noswipe]')) return;
    s = {x0: e.clientX, y0: e.clientY, id: e.pointerId, on: false, el: t.querySelector('.qc'), hist: [{p: e.clientX, t: e.timeStamp}]};
  }, {passive: true});
  addEventListener('pointermove', e => {
    if (!s || e.pointerId !== s.id) return;
    const dx = e.clientX - s.x0, dy = e.clientY - s.y0;
    if (!s.on) { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { s = null; return; } if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.3) s.on = true; else return; }
    s.hist.push({p: e.clientX, t: e.timeStamp}); if (s.hist.length > 8) s.hist.shift();
    const S = Q.on, can = dx > 0 ? S.i > 0 : S.i < S.steps.length - 1 && !S.steps[S.i].t.endsWith('recap');
    const x = can ? dx : rubber(dx, innerWidth * .5);
    if (s.el) { s.el.style.transform = `translate3d(${x}px,0,0)`; s.el.style.opacity = String(1 - Math.min(.5, Math.abs(x) / innerWidth)); }
  }, {passive: true});
  const up = e => {
    if (!s || e.pointerId !== s.id) return; const was = s.on, el = s.el, v = velo(s.hist), dx = e.clientX - s.x0; s = null; if (!was) return;
    swallow = Date.now();
    const S = Q.on, dir = dx + project(v, .99) * .25 > 70 ? -1 : dx + project(v, .99) * .25 < -70 ? 1 : 0;
    const can = dir < 0 ? S.i > 0 : dir > 0 ? S.i < S.steps.length - 1 && !S.steps[S.i].t.endsWith('recap') : false;
    if (can) { qGo(dir); return; }
    if (el) { const x0 = parseFloat((el.style.transform.match(/-?[\d.]+/) || [0])[0]) || 0; spring({from: x0, to: 0, v, response: .3, damping: 1, onUpdate: x => { el.style.transform = `translate3d(${x}px,0,0)`; el.style.opacity = String(1 - Math.min(.5, Math.abs(x) / innerWidth)); }, onDone: () => { el.style.transform = ''; el.style.opacity = ''; }}); }
  };
  addEventListener('pointerup', up, {passive: true}); addEventListener('pointercancel', up, {passive: true});
  addEventListener('click', e => { if (Date.now() - swallow < 350 && e.target.closest?.('.qtrack')) { e.stopPropagation(); e.preventDefault(); } }, true);
})();

/* ---------- note pour le coach (settings/app.notes, comme TNR Athletics) ---------- */
const NOTE_SPAN = [['day', 'Aujourd\'hui'], ['week', 'Cette semaine'], ['month', 'Ce mois'], ['date', 'Jusqu\'au…']];
const NOTE_AREAS = [['T', 'Terrain'], ['N', 'Assiette'], ['R', 'Récup']];
const noteTo = (sp, d) => sp === 'day' ? TODAY : sp === 'week' ? addDays(TODAY, (7 - wdOf(TODAY)) % 7) : sp === 'month' ? (() => { const [y, m] = TODAY.split('-').map(Number), L = new Date(y, m, 0).getDate(); return `${y}-${String(m).padStart(2, '0')}-${L}`; })() : (d || TODAY);
const noteWhen = n => n.from === n.to ? (n.to === TODAY ? 'aujourd\'hui' : 'le ' + fmtShort(n.to)) : 'jusqu\'au ' + fmtShort(n.to);
const activeNotes = (m, k = TODAY) => (D.app?.notes || []).filter(n => n.from <= k && k <= n.to && (!m || !n.areas?.length || n.areas.includes(m)));
let NT = null;
ACT.qNote = () => {
  NT = {text: '', span: 'week', to: addDays(TODAY, 7), areas: []};
  openSheet({title: 'Note pour le coach', render: () => {
    const L = (D.app?.notes || []).filter(n => n.to >= TODAY).sort((a, b) => a.from.localeCompare(b.from));
    return `<p class="small muted" style="margin:0 2px 10px">Une séance déplacée, un voyage, une gêne : tes conseils et le rapport de la semaine en tiennent compte.</p>
      <textarea class="field" data-nt="text" rows="4" placeholder="Ex. Cette semaine j'ai inversé : sprint mardi, muscu mercredi.">${esc(NT.text)}</textarea>
      <p class="lbl">Pour quand</p><div class="chips">${NOTE_SPAN.map(([v, l]) => `<button type="button" class="chip" data-act="ntSpan" data-arg="${v}" aria-pressed="${NT.span === v}">${l}</button>`).join('')}</div>
      ${NT.span === 'date' ? `<input type="date" class="field" data-nt="to" min="${TODAY}" value="${NT.to}" style="margin-top:8px">` : ''}
      <p class="lbl">Pour quoi</p><div class="chips"><button type="button" class="chip" data-act="ntArea" data-arg="" aria-pressed="${!NT.areas.length}">Tout</button>${NOTE_AREAS.map(([v, l]) => `<button type="button" class="chip" data-act="ntArea" data-arg="${v}" aria-pressed="${NT.areas.includes(v)}">${l}</button>`).join('')}</div>
      <div class="btns"><button type="button" class="btn" data-act="ntSave">Enregistrer la note</button></div>
      ${L.length ? `<p class="lbl" style="margin-top:20px">Tes notes en cours</p><div class="list">${L.map(n => `<div class="row"><span class="tx"><b style="font-weight:600">${esc(n.text)}</b><span>${esc(noteWhen(n))}${n.areas?.length ? ' · ' + n.areas.map(a => NOTE_AREAS.find(x => x[0] === a)?.[1]).join(', ') : ''}</span></span><button type="button" class="lnk" data-act="ntDel" data-arg="${esc(n.id)}">Retirer</button></div>`).join('')}</div>` : ''}`;
  }});
};
document.addEventListener('input', e => { const t = e.target.closest?.('[data-nt]'); if (!t || !NT) return; NT[t.dataset.nt] = t.value; });
ACT.ntSpan = el => { NT.span = el.dataset.arg; sheetRender(SH.at(-1)); };
ACT.ntArea = el => { const a = el.dataset.arg; NT.areas = !a ? [] : NT.areas.includes(a) ? NT.areas.filter(x => x !== a) : [...NT.areas, a]; sheetRender(SH.at(-1)); };
ACT.ntSave = async () => {
  const text = (NT.text || '').trim(); if (!text) { toast('Écris ta note d\'abord'); return; }
  const n = {id: uid(), text, from: TODAY, to: noteTo(NT.span, NT.to), areas: [...NT.areas], at: nowISO()};
  NT.text = ''; hap('ok'); document.activeElement?.blur?.(); closeSheet({force: true});
  await dbSet('settings/app', {...D.app, notes: [...(D.app?.notes || []), n]});
  toast('Note enregistrée', {undo: () => dbSet('settings/app', {...D.app, notes: (D.app?.notes || []).filter(x => x.id !== n.id)})});
};
ACT.ntDel = async el => {
  const id = el.dataset.arg, old = D.app?.notes || [], n = old.find(x => x.id === id); if (!n) return;
  await dbSet('settings/app', {...D.app, notes: old.filter(x => x.id !== id)});
  toast('Note retirée', {undo: () => dbSet('settings/app', {...D.app, notes: [...(D.app?.notes || []), n]})});
};

/* ---------- bilan mental du mois (repris de TNR Athletics : APSQ du CIO, PHQ-2, GAD-2, ABQ) ---------- */
const MN_F = ['Jamais', 'Rarement', 'Parfois', 'Souvent', 'Tout le temps'];
const MN_F4 = ['Jamais', 'Plusieurs jours', 'Plus d\'un jour sur deux', 'Presque tous les jours'];
const MN_A = ['Pas du tout', 'Un peu', 'Moyennement', 'Plutôt', 'Tout à fait'];
const MN_SEC = [
  ['tens', 'Tension mentale', 'Le mois passé, à quelle fréquence…', MN_F, [
    ['t1', 'J\'ai eu du mal à être avec mon groupe d\'entraînement'], ['t2', 'J\'ai eu du mal à faire ce que j\'avais à faire'],
    ['t3', 'J\'ai été moins motivé'], ['t4', 'J\'ai été irritable, en colère ou agressif'],
    ['t5', 'Je n\'arrivais pas à arrêter de m\'inquiéter pour une blessure ou mes performances'], ['t6', 'L\'entraînement m\'a paru plus stressant'],
    ['t7', 'J\'ai eu du mal à gérer la pression des sélections et des chronos à faire'], ['t8', 'Je me suis inquiété pour ma vie après le sport'],
    ['t9', 'J\'ai eu besoin d\'alcool ou d\'autre chose pour me détendre'], ['t10', 'J\'ai pris des risques inhabituels en dehors du sport']]],
  ['mood', 'Humeur', 'Les 2 dernières semaines, à quelle fréquence…', MN_F4, [
    ['m1', 'Peu d\'intérêt ou de plaisir à faire les choses'], ['m2', 'Triste, déprimé ou sans espoir'],
    ['m3', 'Nerveux, anxieux ou à bout'], ['m4', 'Incapable d\'arrêter de m\'inquiéter ou de contrôler mes inquiétudes']]],
  ['burn', 'Épuisement', 'Le mois passé, à quelle fréquence…', MN_F, [
    ['b1', 'Je me suis senti très fatigué par l\'athlé', 'pee'], ['b2', 'Je me suis senti vidé par l\'entraînement et la compétition', 'pee'],
    ['b3', 'Je me suis senti à plat', 'pee'], ['b4', 'J\'ai été épuisé par ce que l\'athlé me demande, au corps et à la tête', 'pee'],
    ['b5', 'J\'étais si fatigué par l\'entraînement qu\'il me restait peu d\'énergie pour le reste', 'pee'],
    ['b6', 'J\'ai réussi des choses qui comptent en athlé', 'ra', 1], ['b7', 'Je me suis senti efficace dans mon sport', 'ra', 1],
    ['b8', 'J\'ai eu l\'impression de ne pas progresser', 'ra'], ['b9', 'Je n\'ai pas couru à la hauteur de mes capacités', 'ra'],
    ['b10', 'Quoi que je fasse, je ne performe pas comme je le devrais', 'ra'],
    ['b11', 'Je me suis demandé si l\'athlé vaut tout le temps que j\'y mets', 'sd'], ['b12', 'J\'ai eu moins envie qu\'avant de m\'entraîner', 'sd'],
    ['b13', 'Mes performances m\'ont moins importé qu\'avant', 'sd'], ['b14', 'J\'ai eu des sentiments négatifs envers l\'athlé', 'sd'],
    ['b15', 'L\'énergie que je mets dans l\'athlé serait mieux ailleurs', 'sd']]],
  ['comp', 'Mental de compétition', 'Aujourd\'hui, c\'est vrai pour toi ?', MN_A, [
    ['c1', 'J\'ai confiance en ma capacité à atteindre mon objectif de la saison'], ['c2', 'Après un mauvais essai, je sais me remettre dedans'],
    ['c3', 'Avant une course, je sais me mettre dans l\'état qui me fait courir vite'], ['c4', 'Je visualise mes courses (imagerie) au moins une fois par semaine'],
    ['c5', 'J\'ai une routine d\'avant-course qui m\'aide']]],
  ['life', 'Équilibre de vie', 'Le mois passé, c\'était vrai pour toi ?', MN_A, [
    ['l1', 'J\'ai eu du plaisir à m\'entraîner'], ['l2', 'Je me suis senti soutenu (famille, amis, coach)'],
    ['l3', 'J\'ai eu du temps pour moi en dehors du sport'], ['l4', 'Les études ou le travail m\'ont mis la pression', 1]]]
];
const MN_W = {tens: 25, burn: 25, mood: 20, comp: 15, life: 15};
const MN_TXT = {tens: 'Tension mentale', mood: 'Humeur', burn: 'Énergie', comp: 'Mental de compétition', life: 'Équilibre de vie'};
const mnMonth = (k = TODAY) => k.slice(0, 7);
const mnAll = () => D.app?.mental || {};
const mnDone = () => !!mnAll()[mnMonth()]?.at;
function mnScore(a) {
  const v = (id, inv, max) => { const x = a[id]; return x == null ? null : inv ? max - x : x; };
  const sc = {}, raw = {};
  const ts = MN_SEC[0][4].map(q => v(q[0], 0, 4)); raw.apsq = ts.reduce((s, x) => s + (x ?? 0) + 1, 0); sc.tens = Math.round((50 - raw.apsq) / 40 * 100);
  raw.phq = (a.m1 ?? 0) + (a.m2 ?? 0); raw.gad = (a.m3 ?? 0) + (a.m4 ?? 0); sc.mood = Math.round((12 - raw.phq - raw.gad) / 12 * 100);
  const sub = k => { const L = MN_SEC[2][4].filter(q => q[2] === k).map(q => (v(q[0], q[3], 4) ?? 0) + 1); return L.reduce((s, x) => s + x, 0) / L.length; };
  raw.pee = sub('pee'); raw.ra = sub('ra'); raw.sd = sub('sd'); sc.burn = Math.round((5 - (raw.pee + raw.ra + raw.sd) / 3) / 4 * 100);
  const mn = i => { const L = MN_SEC[i][4].map(q => v(q[0], q[2] === 1, 4) ?? 0); return L.reduce((s, x) => s + x, 0) / L.length; };
  sc.comp = Math.round(mn(3) / 4 * 100); sc.life = Math.round(mn(4) / 4 * 100);
  const note = Math.round(Object.keys(MN_W).reduce((s, k) => s + sc[k] * MN_W[k], 0) / 100);
  return {sc, raw, note};
}
const mnLvl = n => n >= 80 ? ['Solide', 'good'] : n >= 65 ? ['Bien, à surveiller', 'ok'] : n >= 50 ? ['Fragile', 'mid'] : ['À prendre au sérieux', 'bad'];
// Une partie au-dessus d'un seuil validé (APSQ, PHQ-2, GAD-2, ABQ) n'est jamais un point fort, même avec une bonne note.
const mnFlag = raw => new Set([raw.apsq >= 17 && 'tens', (raw.phq >= 3 || raw.gad >= 3) && 'mood', (raw.pee >= 3 || raw.sd >= 3) && 'burn'].filter(Boolean));
function mnConc(r, prev) {
  const {sc, raw, note} = r, al = [];
  if (raw.phq >= 3 || raw.gad >= 3) al.push(`${raw.phq >= 3 ? 'Humeur basse' : 'Anxiété'} au-dessus du seuil (${raw.phq >= 3 ? 'PHQ-2 ' + raw.phq : 'GAD-2 ' + raw.gad} sur 6, seuil 3) : prends rendez-vous avec ton médecin pour en parler. Ce n'est pas une faiblesse, c'est un réglage comme un autre.`);
  if (raw.apsq >= 17) al.push(`Tension mentale à ${raw.apsq} sur 50 : au-dessus du seuil du CIO (17). Le CIO conseille d'en parler à un professionnel (médecin, psychologue du sport).`);
  if (raw.pee >= 3) al.push(`Épuisement physique et émotionnel à ${fx(raw.pee, 1)} sur 5 (« souvent ») : vois avec ton coach pour alléger une semaine.`);
  if (raw.sd >= 3) al.push(`L'envie baisse (${fx(raw.sd, 1)} sur 5) : c'est le signe d'épuisement à surveiller en premier (Raedeke 2001). Parles-en avec ton coach.`);
  const F = mnFlag(raw), K = Object.keys(MN_W).sort((x, y) => sc[y] - sc[x]), best = K.find(k => !F.has(k)) || null, low = K.at(-1);
  const A = {
    tens: ['Écris le soir, en 2 minutes, ce qui t\'inquiète et ce qui dépend de toi.', 'Parle d\'une inquiétude à ton coach cette semaine.'],
    mood: ['Garde une activité qui te fait plaisir hors du sport chaque semaine.', 'Si ça dure plus de 2 semaines : médecin.'],
    burn: ['Une semaine allégée (volume −40 %) avec ton coach.', 'Protège tes nuits : couché avant minuit les veilles de jour haut.'],
    comp: ['5 min d\'imagerie de ton départ, 3 fois par semaine.', 'Écris ta routine d\'avant-course et répète-la à chaque séance de piste.'],
    life: ['Bloque un moment à toi dans ta semaine, comme une séance.', 'Note un plaisir de la séance dans ton questionnaire du soir.']
  };
  const d = prev ? note - prev.note : null;
  return {al, best, low, act: A[low], d,
    head: `${mnLvl(note)[0]}${d != null ? ` · ${d >= 0 ? '+' : '−'}${Math.abs(d)} depuis le mois dernier` : ''}`,
    txt: `${best && best !== low ? `Ton point fort ce mois-ci : ${MN_TXT[best].toLowerCase()} (${sc[best]}/100). ` : ''}Ce qui te coûte le plus : ${MN_TXT[low].toLowerCase()} (${sc[low]}/100).`};
}
let MN = {i: 0, a: {}, res: null, on: 0, last: -1};
ACT.mental = () => { MN = {i: 0, a: store.get('mn-' + mnMonth(), {}), res: mnDone() ? {...mnAll()[mnMonth()], m: mnMonth()} : null, on: 0, last: -1}; openSheet({title: 'Bilan mental du mois', full: true, render: mnRender, onClose: () => { MN.res = null; }}); };
function mnRender() {
  if (MN.res) return mnResult(MN.res);
  if (!MN.on) {
    const L = Object.keys(mnAll()).sort().reverse(), n = Object.keys(MN.a).length;
    return `<p class="mid" style="margin:4px 0 6px">5 minutes pour faire le point sur ta tête.</p>
      <p class="small muted" style="margin:0">38 questions en 5 parties. À la fin : une note sur 100 et ce qu'il faut travailler. La première réponse est souvent la bonne.</p>
      <div class="btns"><button type="button" class="btn" data-act="mnStart">${n ? `Reprendre (${n}/38)` : 'Commencer'}</button></div>
      ${L.length ? `<p class="lbl" style="margin-top:22px">Tes bilans</p><div class="list">${L.map(m => { const r = mnAll()[m]; return rowBtn('mnSee', 'wave', cap(kDate(m + '-15').toLocaleDateString('fr-FR', {month: 'long', year: 'numeric'})), esc(mnLvl(r.note)[0]), `<span class="num">${r.note}</span>`, m); }).join('')}</div>` : ''}`;
  }
  const [, t, how, ch, Qs] = MN_SEC[MN.i], n = Qs.filter(q => MN.a[q[0]] != null).length, all = n === Qs.length;
  const anim = MN.i !== MN.last ? ' qcard' : ''; MN.last = MN.i;
  return `<div class="qprog" aria-hidden="true">${MN_SEC.map((_, i) => `<i class="${i <= MN.i ? 'on' : ''}"></i>`).join('')}</div>
    <div class="${anim.trim()}"><p class="tiny dim" style="margin:0">${MN.i + 1} sur ${MN_SEC.length}</p><p class="qtitle">${esc(t)}</p><p class="qhint">${esc(how)}</p>
    ${Qs.map(([q, txt]) => `<div class="mnq${MN.a[q] != null ? ' done' : ''}" data-mnq="${q}"><p>${esc(txt)}</p><div class="chips">${ch.map((c, v) => `<button type="button" class="chip" data-act="mnA" data-arg="${q}.${v}" aria-pressed="${MN.a[q] === v}">${esc(c)}</button>`).join('')}</div></div>`).join('')}</div>
    <div class="qnav">${MN.i ? `<button type="button" class="btn ghost" data-act="mnGo" data-arg="-1" aria-label="Partie d'avant" style="flex:0 0 56px;width:56px;padding:0">${ic('back')}</button>` : ''}<button type="button" class="btn" data-act="mnGo" data-arg="1"${all ? '' : ' disabled'}>${MN.i === MN_SEC.length - 1 ? 'Voir ma conclusion' : `Suivant · ${n}/${Qs.length}`}</button></div>`;
}
function mnResult(r) {
  const months = Object.keys(mnAll()).sort(), m = r.m || mnMonth(), prev = mnAll()[months[months.indexOf(m) - 1]], c = mnConc(r, prev), cl = mnLvl(r.note)[1];
  const col = {good: 'var(--ok)', ok: 'var(--ok)', mid: 'var(--fix)', bad: 'var(--bad)'};
  return `<div class="hstack" style="margin:4px 0 10px">${ring(r.note, 100, {txt: r.note, sub: '/100', size: 96, c: col[cl]})}<div class="grow"><p class="mid" style="margin:0">${esc(c.head)}</p><p class="small muted" style="margin:4px 0 0">${esc(cap(kDate(m + '-15').toLocaleDateString('fr-FR', {month: 'long', year: 'numeric'})))}</p></div></div>
    ${c.al.length ? `<div class="card alert"><ul class="pts">${c.al.map(x => `<li class="bad">${esc(x)}</li>`).join('')}</ul></div>` : ''}
    <p class="t">${esc(c.txt)}</p>
    <div class="card">${Object.keys(MN_W).map(k => { const fl = mnFlag(r.raw).has(k), lv = mnLvl(r.sc[k])[1]; return `<div style="margin:6px 0 10px"><div class="barl" style="margin:0 0 4px"><span>${esc(MN_TXT[k])}${fl ? ' · au-dessus du seuil' : ''}</span><b class="num">${r.sc[k]}</b></div>${barLine(r.sc[k], 100, {c: col[fl && (lv === 'good' || lv === 'ok') ? 'mid' : lv]})}</div>`; }).join('')}</div>
    <p class="lbl">À essayer ce mois-ci</p><div class="list">${c.act.map(x => `<div class="row" style="min-height:48px"><span class="tx"><b style="font-weight:600">${esc(x)}</b></span></div>`).join('')}</div>
    <p class="tiny dim">Tension : APSQ du CIO (Rice 2020) · ${r.raw.apsq}/50. Humeur : PHQ-2 ${r.raw.phq}/6 et GAD-2 ${r.raw.gad}/6. Épuisement : ABQ (Raedeke 2001) · fatigue ${fx(r.raw.pee, 1)}, accomplissement ${fx(r.raw.ra, 1)}, envie ${fx(r.raw.sd, 1)} sur 5. Ce bilan n'est pas un diagnostic.</p>
    <p class="tiny dim">Idées noires, besoin de parler tout de suite : <b>3114</b>, gratuit, jour et nuit.</p>
    ${m === mnMonth() ? '<div class="btns"><button type="button" class="btn ghost" data-act="mnRedo">Refaire le bilan de ce mois</button></div>' : '<div class="btns"><button type="button" class="btn ghost" data-act="mnBack">Retour</button></div>'}`;
}
const mnSheet = () => SH.at(-1);
ACT.mnStart = () => { MN.on = 1; MN.i = 0; MN.last = -1; sheetRender(mnSheet()); mnSheet().wrap.querySelector('.sb').scrollTop = 0; };
ACT.mnSee = el => { MN.on = 0; MN.res = {...mnAll()[el.dataset.arg], m: el.dataset.arg}; sheetRender(mnSheet()); mnSheet().wrap.querySelector('.sb').scrollTop = 0; };
ACT.mnBack = () => { MN.res = null; MN.on = 0; sheetRender(mnSheet()); };
ACT.mnRedo = () => { MN = {i: 0, a: {}, res: null, on: 1, last: -1}; sheetRender(mnSheet()); mnSheet().wrap.querySelector('.sb').scrollTop = 0; };
ACT.mnA = el => {
  const [q, v] = el.dataset.arg.split('.'); MN.a[q] = +v; store.set('mn-' + mnMonth(), MN.a); hap('tick');
  const s = mnSheet(); sheetRender(s);
  const nx = s.wrap.querySelector('.mnq:not(.done)'); if (nx) setTimeout(() => scrollToEl(nx), 140);
};
ACT.mnGo = async el => {
  const d = +el.dataset.arg, s = mnSheet();
  if (d > 0 && MN.i === MN_SEC.length - 1) {
    const r = {...mnScore(MN.a), a: {...MN.a}, at: nowISO()}, mo = mnMonth();
    MN.res = {...r, m: mo}; MN.on = 0; sheetRender(s); s.wrap.querySelector('.sb').scrollTop = 0; hap('done');
    try { localStorage.removeItem('bx-mn-' + mo); } catch (e) {}
    await dbSet('settings/app', {...D.app, mental: {...mnAll(), [mo]: r}}); toast('Bilan enregistré'); return;
  }
  MN.i = clamp(MN.i + d, 0, MN_SEC.length - 1); sheetRender(s); s.wrap.querySelector('.sb').scrollTo({top: 0, behavior: RM.matches ? 'auto' : 'smooth'});
};
