/* ================= Les vidéos de la séance (v252) =================
   Oscar, le 29 décembre : « quand je clique sur la séance, je puisse cliquer sur ajouter les vidéos de la séance » ; « importer une vidéo longue […]
   couper seulement les passages où je passe […] une analyse pour chaque passage » ; « une vidéo d'introduction, de face et de profil » ;
   « un point à chaque fin de séance, points forts, points faibles » ; « c'est pas changer la séance, c'est changer les mots ».
   · Rangement : v.ses = {id de la séance, n: le bloc, i: l'exercice, r: la série} ; un passage d'une longue vidéo : v.src (le fichier) et v.clip = [entrée, sortie].
   · settings/app.vLook = {jour: les couleurs de sa tenue}, 6 jours gardés.
   · L'ordre des points : la fiabilité de la vidéo, le nombre de fois où ça revient, puis ce que ça peut faire gagner. */
var VS = {id: '', on: false, t: '', p: 0, q: [], oth: [], err: '', op: null, who: null, stop: false, mos: [], cur: null, out: []};
var vsMid = x => { const L = x.filter(Number.isFinite); return L.length ? L.reduce((a, b) => a + b, 0) / L.length : 0; };
function vsSes(id) { return S.live?.id === id ? S.live : S.logs[id]; }
function vsVids(id) { try { return TV.list().filter(v => v.ses?.id === id).sort((a, b) => (a.taken || 0) - (b.taken || 0)); } catch (e) { return []; } }
// Les exercices de la séance, écrits comme un plan : pour retrouver le mot et la partie de course de chaque bloc.
function vsItems(l) { return (l.items || []).map(it => ({...(it.tg || {}), ex: it.ex, p: it.p, note: it.note || it.tg?.note || '', mot: it.mot || it.tg?.mot || '', dist: +it.tg?.dist || +it.reps?.[0]?.dist || 0, reps: Array.isArray(it.reps) ? it.reps.length : 1, blocks: 0})); }
function vsWords(l) { try { const p = planForK(l.date, 'track'); return motsOf({...(p || {}), kind: 'track', all: null, items: vsItems(l)}); } catch (e) { return []; } }

/* ---------- C'est toi ? (v273) ----------
   Oscar, le 1er janvier : une petite mosaïque, un carré par passage trouvé ; « il faut qu'on me repère vraiment bien sur l'image » ; « je commence par la
   première, et quand il l'analyse, j'enlève en fonction de ce qui est pas moi ». Un toucher retire, un autre remet. Retiré = plus dans la liste, donc plus
   dans aucun calcul ; ses fichiers partent quand la mosaïque se ferme (ou à la prochaine ouverture si l'appli a été coupée : VSX). */
var VSX = 'tnr-vretire', VDEL = [];
function vsHid(v) { return !v.an && VS.mos.some(m => m.v.id === v.id) && vsMosOn(); }
function vsMosOn() { return VS.mos.length > 0 && (VS.on || !!VS.who); }
function vsMosHtml(id) {
  if (!vsMosOn()) return ''; const L = VS.mos.map((m, i) => [m, i]).filter(([m]) => id == null || m.v.ses?.id === id); if (!L.length) return '';
  return `<div class="card vsmo"><h3>C'est toi ?</h3><div class="vsmg">${L.map(([m, i]) => `<button type="button" data-vsmo="${i}" class="${m.rm ? 'rm' : VS.cur?.id === m.v.id && !VS.cur.out ? 'now' : ''}" aria-pressed="${!m.rm}" aria-label="${m.rm ? 'Remettre ce passage' : 'Ce n\'est pas moi : retirer ce passage'}"><span class="vth" data-vth="${esc(m.v.id)}"></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${m.rm ? 'M8 5 4.5 8.5 8 12M5 8.5h9a5 5 0 0 1 0 10H9' : 'M7 7l10 10M17 7 7 17'}"/></svg></button>`).join('')}</div></div>`;
}
function vsSet(L) { S.app = {...(S.app || {}), videos: L.slice(0, 120)}; return dbSet('settings/app', {...S.app, updatedAt: new Date().toISOString()}); }
function vsOutL() { try { return JSON.parse(localStorage.getItem(VSX) || '[]'); } catch (e) { return []; } }
function vsOutSet(L) { try { localStorage.setItem(VSX, JSON.stringify(L)); } catch (e) {} }
function vsOutQ(id) { VS.q = VS.q.filter(x => { if (x.id !== id) return true; x.out = 1; return x === VS.cur; }); }
function vsMosTap(i) {
  const m = VS.mos[i]; if (!m) return; const L = S.app?.videos || [], id = m.v.id; oneHap(10);
  if (m.rm) { const {out, ...r} = m.v; m.v = r; m.rm = 0; vsOutSet(vsOutL().filter(x => x.id !== id)); vsSet([m.v, ...L.filter(x => x.id !== id)]); if (!m.v.an) VS.q.push({...m.v}); }
  else { m.v = L.find(x => x.id === id) || m.v; m.rm = 1; vsOutSet([...vsOutL().filter(x => x.id !== id), {id, src: m.v.src}]); vsOutQ(id); vsSet(L.filter(x => x.id !== id)); }
  paneRender(); setTimeout(() => renderMod(true), 0);
}
// La mosaïque se ferme : les passages retirés s'effacent du téléphone. Plus aucun passage gardé ce jour-là : la tenue lue dessus n'était pas la sienne.
async function vsMosEnd() {
  const M = VS.mos; VS.mos = []; for (const d of new Set(M.map(m => m.lk).filter(Boolean))) if (M.filter(m => m.lk === d).every(m => m.rm) && S.app?.vLook?.[d]) { const K = {...S.app.vLook}; delete K[d]; S.app = {...S.app, vLook: K}; await dbSet('settings/app', {...S.app, updatedAt: new Date().toISOString()}); (await TV.engine).vdbDel('t:look' + d); }
  await vsSweep();
}
async function vsSweep() {
  const X = vsOutL(); if (!X.length || VS.mos.length || !Array.isArray(S.app?.videos)) return; vsOutSet(X.filter(x => VDEL.includes(x.id))); const E = await TV.engine, on = q => TV.list().some(q);
  for (const x of X) { if (VDEL.includes(x.id) || on(v => v.id === x.id)) continue; for (const k of ['', 't:', 't2:', 'p:', 'b:', 'c:']) await E.vdbDel(k + x.id); if (x.src && !on(v => v.src === x.src) && !vsPend().some(o => o.src === x.src) && !VS.oth.some(o => o.src === x.src)) await E.vdbDel(x.src); }
}

/* Pas gardées (v273) : retirées toutes seules, avec la raison. « à la fin de l'analyse, tu mets un petit message ». Reste jusqu'à son « OK », même appli fermée. */
var VSN = 'tnr-vpasgarde';
function vsNo(why, n) { const L = vsNoL(), x = L.find(o => o.w === why); if (x) x.n += n || 1; else L.push({w: why, n: n || 1}); try { localStorage.setItem(VSN, JSON.stringify(L)); } catch (e) {} }
function vsNoL() { try { return JSON.parse(localStorage.getItem(VSN) || '[]'); } catch (e) { return []; } }
function vsNoHtml() { const L = VS.on || VS.who ? [] : vsNoL(), n = L.reduce((a, x) => a + x.n, 0); return n ? `<div class="card vsno"><h3>${n > 1 ? `${n} vidéos pas gardées` : '1 vidéo pas gardée'}</h3>${L.map(x => `<p><b>${x.n}</b><span>${esc(x.w)}</span></p>`).join('')}<small>${n > 1 ? 'Les originaux restent' : 'L\'original reste'} dans ta galerie.</small><button type="button" class="btn ghost sm" data-vsnok>OK</button></div>` : ''; }
// Peut-être lui : il retire ceux qui ne sont pas lui, puis « Analyser » ou « Annuler ».
function vsOthHtml(id) {
  if (VS.on || VS.who || !VS.oth.length || id != null && VS.id !== id) return ''; const n = VS.oth.filter(m => !m.rm).length;
  return `<div class="card vsmo"><h3>Peut-être toi</h3><div class="vsmg">${VS.oth.map((m, i) => `<button type="button" data-vsme="${i}" class="${m.rm ? 'rm' : ''}" aria-pressed="${!m.rm}" aria-label="${m.rm ? 'Remettre ce passage' : 'Ce n\'est pas moi : retirer ce passage'}"><span class="vth" style="background-image:url(${m.u})"></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${m.rm ? 'M8 5 4.5 8.5 8 12M5 8.5h9a5 5 0 0 1 0 10H9' : 'M7 7l10 10M17 7 7 17'}"/></svg></button>`).join('')}</div><div class="btnrow two vsmb"><button type="button" class="btn ghost" data-vsothx>Annuler</button><button type="button" class="btn" data-vsothgo ${n ? '' : 'disabled'}>Analyser${n ? ` (${n})` : ''}</button></div></div>`;
}
async function vsOthGo() {
  const E = await TV.engine, K = VS.oth.filter(m => !m.rm), D = VS.oth.filter(m => m.rm); VS.oth = []; D.forEach(m => URL.revokeObjectURL(m.u)); vsOutSet([...vsOutL(), ...D.map(m => ({id: m.r.id, src: m.src}))]); const L = [];
  for (const o of K) { o.r.n = 'Passage ' + ((o.r.ses ? vsVids(o.r.ses.id) : TV.list().filter(v => v.d === o.r.d)).filter(v => v.src).length + 1); o.r.pickU = 1; await vsThumb(E, o.r.id, null, o.th); await TV.save(o.r); L.push(o.r); URL.revokeObjectURL(o.u); }
  if (L.length) vsPush(L); else await vsSweep(); paneRender();
}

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
/* v265 : une vidéo de toute la séance. Oscar : « prendre une seule vidéo de toute la séance […] qu'il puisse prendre que les passages où c'est moi qui passe ».
   1. L'appli relève tous ceux qui sprintent (jamais quelqu'un qui marche ou qui vient couper la caméra) ; 2. il se touche UNE fois ; 3. elle garde ses passages.
   La tenue du jour n'est plus à filmer : elle est lue quand il se touche, et sert à toutes les vidéos du même jour.
   « Annuler » garde la vidéo : « Reprendre » repart de l'endroit où elle s'est arrêtée, même après avoir fermé l'appli. */
var VSP = 'tnr-vlong';
function vsPend() { try { return JSON.parse(localStorage.getItem(VSP) || '[]'); } catch (e) { return []; } }
function vsPendSet(L) { try { localStorage.setItem(VSP, JSON.stringify(L)); } catch (e) {} }
function vsPendUp(o) { vsPendSet([...vsPend().filter(x => x.src !== o.src), o]); }
async function vsPendDel(src, keep) { vsPendSet(vsPend().filter(x => x.src !== src)); const E = await TV.engine; await E.vdbDel('s:' + src); if (!keep) await E.vdbDel(src); }
function vsStopChk() { if (VS.stop) throw new Error('cancel'); }
var VS_ME = .25, VS_MAY = .42;   // l'écart entre deux tenues relues sur 5 images : moi (0,07 au plus sur l'essai), peut-être moi, quelqu'un d'autre
// Une ou plusieurs vidéos de sprint. Plus de 8 s de course réelle : c'est une vidéo longue, on n'y garde que ses sprints. s : le bloc touché.
function vsDur(f) { return new Promise(ok => { const e = document.createElement('video'), u = URL.createObjectURL(f), fin = d => { URL.revokeObjectURL(u); e.removeAttribute('src'); ok(d); }; e.preload = 'metadata'; e.onloadedmetadata = () => fin(e.duration || 0); e.onerror = () => fin(0); setTimeout(() => fin(0), 8000); e.src = u; }); }
async function vsTake(F, s, o) {
  if (o?.cut) return vsCut(F, s, o.sig);
  const mine = !VS.on; if (mine) vsOn(s?.id || '', 'Lecture de la vidéo…'); const E = await TV.engine, long = [], short = []; try { for (const f of F) { const d = await vsDur(f), M = await E.vidMeta(f); (d / (M.slow || 1) > 8 ? long : short).push(f); } } catch (e) { if (mine) vsOff(); vsFail(e); return; }
  if (VS.stop) { VS.stop = false; vsOff(); return; }
  if (o?.sig) for (const f of short) { const M = await E.vidMeta(f).catch(() => ({})); await vsLookPut((s?.id && vsSes(s.id)?.date) || E.vidDayOf(M.taken || f.lastModified || Date.now()), o.sig); }
  if (!long.length && short.length === 1) { if (mine) vsOff(); TV.take(short[0], 'run', s && !s.any ? s.ph : null, s && !s.any ? flmTie(s) : null); return; }
  for (const f of short) { if (await TV.twin(f, 'run')) { vsNo('Déjà dans tes vidéos'); continue; } const M = await E.vidMeta(f), ms = M.taken || f.lastModified || Date.now(), d = E.vidDayOf(ms), id = s?.id || vsDayId(d), v = {id: 'v' + uid(), d, taken: ms, at: Date.now(), kind: 'run', axes: [], slow: M.slow || 1, fps: M.fps || 30, cam: 'side', m: {}, meta: {fps: M.fps || null, capFps: M.capFps || null, date: M.taken ? 'video' : 'fichier'}, title: 'Course du ' + fmtShort(d), ...vsPh(s?.ph), ...(s && !s.any ? flmTie(s) : id ? {ses: {id}} : {}), ...(M.clip ? {clip: M.clip} : {}), ...(S.app?.vLook?.[d] ? {sig: S.app.vLook[d]} : {})};
    try { await E.vdbPut(v.id, f); await vsThumb(E, v.id, f); await TV.save(v); VS.q.push(v); } catch (e) { vsFail(e); break; } }
  if (mine) VS.on = false; if (!long.length) vsRun(); else await vsLong(s?.id ? {id: s.id, date: S.logs?.[s.id]?.date || S.live?.date} : null, long, s, o?.sig);
}
/* v272 : « Importer » pose deux questions. Oscar : « il me demande si j'ai une vidéo de ma tenue […] après il me demande si c'est des vidéos qui sont déjà
   coupées par juste mon passage […] si j'ai envie d'entourer pour qu'il me repère plus facilement, je peux le faire aussi ».
   st : 1 la tenue, 2 les vidéos, 3 les vidéos déjà coupées, prêtes (on peut s'entourer sur chacune). La tenue vaut pour tout ce qu'il envoie ensuite. */
var IMP = {st: 1, s: null, sig: null, k: '', busy: false, err: '', L: []};
function impOpen(s) { Object.assign(IMP, {st: 1, s: s || null, sig: null, k: '', err: '', L: []}); if (!VS.on) VS.err = ''; openPane({title: 'Importer', key: 'imp', render: impHtml}); }
function impHtml() {
  const M = S.app?.vLook || {}, k = Object.keys(M).sort().at(-1), er = IMP.err || VS.err, al = er ? `<div class="card alert"><p class="t" style="margin:0">${esc(er)}</p></div>` : '', big = (a, t, x, c) => `<button type="button" class="card vslk" ${a}>${c}<span class="grow"><b>${esc(t)}</b><small>${esc(x)}</small></span>${ICON.chev}</button>`;
  if (IMP.busy) return `<div class="card vspr"><b>Je regarde ta tenue…</b><span class="vsbar imw"><i></i></span><small>Laisse cette page ouverte.</small></div>`;
  if (IMP.st === 1) return `${al}<h3 class="imh">Ta tenue</h3>${k ? `<div class="card imk"><span class="vth" data-vth="look${k}"></span><span class="grow"><b>Déjà connue</b><small>${esc(cap(fmtShort(k)))}</small></span><button type="button" class="btn sm" data-imkeep="${k}">Garder</button></div>` : ''}
    <div class="vsad">${big('data-imlook', k ? 'Nouvelle tenue' : 'Envoyer ma tenue', '5 secondes, en entier : de face, puis de profil', FLM_CAM)}</div><button type="button" class="btn ghost" data-imno style="margin-top:12px;width:100%">Sans tenue</button>`;
  if (IMP.st === 2) return `${al}${IMP.sig ? `<div class="card imk"><span class="vth" data-vth="look${IMP.k}"></span><span class="grow"><b>Ta tenue</b><small>Je te cherche avec elle.</small></span><button type="button" class="btn ghost sm" data-imback>Changer</button></div>` : ''}<h3 class="imh">Tes vidéos</h3>
    <div class="vsad">${big('data-imgo="1"', 'Déjà coupées', 'On voit juste ton passage', FLM_PLAY)}${big('data-imgo="0"', 'Pas coupées', 'Une longue vidéo : je garde tes sprints', FLM_PLAY)}</div><p class="small muted imt">Envoie l'original, sans l'effet ralenti.</p>`;
  const V = IMP.L.map(id => TV.list().find(v => v.id === id)).filter(v => v && !v.an), n = V.length; if (!n) return '<div class="card empty"><b>Plus de vidéo en attente</b></div>';
  return `${al}<h3 class="imh">${n > 1 ? `Tes ${n} vidéos` : 'Ta vidéo'}</h3><p class="small muted imt">${V.every(v => v.sig) ? 'Ta tenue est connue. Du monde autour ? Touche une vidéo pour t\'entourer.' : 'Touche une vidéo pour t\'entourer.'}</p>
    <div class="vgrid xvids">${V.map(v => `<div class="vcw"><button type="button" class="vcard" data-impick="${esc(v.id)}"><span class="vth" data-vth="${esc(v.id)}"></span><b>${v.pick ? 'Entouré' : 'M\'entourer'}</b><small>${esc(cap(fmtShort(v.d)))}</small></button></div>`).join('')}</div>
    <button type="button" class="btn" data-imrun style="margin-top:14px;width:100%">${n > 1 ? `Analyser les ${n} vidéos` : 'Analyser'}</button>`;
}
async function impLook(f) {
  IMP.busy = true; IMP.err = ''; paneRender(); try { const E = await TV.engine, R = await E.vdLook(f); if (!R) IMP.err = 'Je ne te vois pas en entier. Recule un peu, puis refilme.'; else { const M = await E.vidMeta(f), k = E.vidDayOf(M.taken || f.lastModified || Date.now()); await vsThumb(E, 'look' + k, f); await vsLookPut(k, R.sig); Object.assign(IMP, {sig: R.sig, k, st: 2}); oneHap(12); } } catch (e) { IMP.err = 'Vidéo pas lue : ' + (e?.message || e); }
  IMP.busy = false; paneRender();
}
// Les vidéos sont choisies : les longues se cherchent dans la page des vidéos, les coupées attendent ici son « Analyser ».
async function impGo(F, cut) {
  const s = IMP.s, o = {cut, sig: IMP.sig}; if (cut) { IMP.err = ''; const L = await vsTake(F, s, o); if (L?.length) { IMP.L = L; IMP.st = 3; } if (P.stack.at(-1)?.key === 'imp') paneRender(); return; }
  if (VS.on || VS.who) { toast('Finis d\'abord la vidéo en cours'); return; } closePane(); if (!s?.id) sidePane('run'); await vsTake(F, s, o);
}
function impRun() { const L = IMP.L.map(id => TV.list().find(v => v.id === id)).filter(v => v && !v.an && !VS.q.some(q => q.id === v.id)); closePane(); if (!IMP.s?.id) sidePane('run'); if (L.length) vsPush(L); }
// Déjà coupées : un fichier = un passage, même s'il dure. Rangées tout de suite : rien n'est perdu si la page se ferme.
async function vsCut(F, s, sig) {
  const E = await TV.engine, ids = []; VS.err = ''; toast(F.length > 1 ? `Lecture des ${F.length} vidéos…` : 'Lecture de la vidéo…', {ms: 1800});
  for (const f of F) try { if (await TV.twin(f, 'run')) { vsNo('Déjà dans tes vidéos'); toast('Déjà dans tes vidéos'); continue; } const M = await E.vidMeta(f), ms = M.taken || f.lastModified || Date.now(), d = (s?.id && vsSes(s.id)?.date) || E.vidDayOf(ms), id = s?.id || vsDayId(d); if (sig && S.app?.vLook?.[d] !== sig) await vsLookPut(d, sig);
    const g = sig || S.app?.vLook?.[d], v = {id: 'v' + uid(), d, taken: ms, at: Date.now(), kind: 'run', axes: [], slow: M.slow || 1, fps: M.fps || 30, cam: 'side', m: {}, meta: {fps: M.fps || null, capFps: M.capFps || null, date: M.taken ? 'video' : 'fichier'}, title: 'Course du ' + fmtShort(d), cut: 1, ...vsPh(s && !s.any ? s.ph : null), ...(s && !s.any ? flmTie(s) : id ? {ses: {id}} : {}), ...(M.clip ? {clip: M.clip} : {}), ...(g ? {sig: g} : {})};
    await E.vdbPut(v.id, f); await vsThumb(E, v.id, f); await TV.save(v); ids.push(v.id); } catch (e) { VS.err = e?.name === 'QuotaExceededError' ? 'Plus assez de place sur le téléphone.' : 'Une vidéo n\'a pas pu être lue.'; }
  return ids;
}
async function vsLong(l, F, s, sig) {
  if (VS.on || VS.who) { toast('Finis d\'abord la vidéo en cours'); return; } const E = await TV.engine, k = l?.date || ''; vsOn(l?.id || '', 'Lecture de la vidéo…'); const L = [];
  try { for (const f of F) { const tw = await TV.twin(f, 'run', 1), M = await E.vidMeta(f), src = tw?.src || 'L' + uid(), ms = M.taken || f.lastModified || Date.now(), d = k || E.vidDayOf(ms); if (!tw) await E.vdbPut(src, f); const o = {src, id: l?.id || vsDayId(d), d, taken: ms, slow: M.slow || 1, fps: M.fps || 30, meta: {fps: M.fps || null, capFps: M.capFps || null, date: M.taken ? 'video' : 'fichier'}, at: 0, ...(s && !s.any ? {n: s.lb, ph: s.ph, pl: s.pl} : {})}; vsPendUp(o); L.push(o); } if (sig) for (const d of new Set(L.map(x => x.d))) await vsLookPut(d, sig); } catch (e) { vsOff(); vsFail(e); return; }
  vsOff(); await vsGo(L);
}
function vsDayId(d) { return logsOn(d).find(l => l.kind === 'track')?.id || (S.live?.kind === 'track' && S.live.date === d ? S.live.id : ''); }
function vsOn(id, t) { VS.on = true; VS.stop = false; VS.err = ''; VS.id = id; vsSay(t, 0); paneRender(); }
function vsOff() { VS.on = false; paneRender(); }
// Les vidéos l'une après l'autre. S'il faut se choisir, on s'arrête là : la suite repart après son toucher (vsMe).
async function vsGo(L) {
  if (VS.on) { toast('Finis d\'abord la vidéo en cours'); return; } const E = await TV.engine; let lock = null; try { lock = await navigator.wakeLock?.request('screen'); } catch (e) {}
  try { while (L.length) { const o = L[0], nm = L.length > 1 ? `Encore ${L.length} vidéos · ` : ''; vsOn(o.id, 'Je cherche ceux qui sprintent…'); E.VDX.stop = false; VS.oth = VS.oth.filter(x => x.src !== o.src);
      let Z = await E.vdbGet('s:' + o.src), tm = 0; if (!Z?.end) { let t1 = Z?.at || 0, had = Z?.L || []; try { const R = await E.vdScan(o.src, o.slow, (p, t, A) => { t1 = t; had = A; vsSay(`${nm}Je cherche ceux qui sprintent… ${Math.round(p * 100)} %`, p * .8); if (performance.now() - tm > 15000) { tm = performance.now(); E.vdbPut('s:' + o.src, {at: t, L: A.slice()}); vsPendUp({...o, at: p}); } }, t1, had); Z = {end: 1, L: R.L}; await E.vdbPut('s:' + o.src, Z); vsPendUp({...o, at: 1}); } catch (e) { if (e?.message === 'cancel') { await E.vdbPut('s:' + o.src, {at: t1, L: had.slice()}); } throw e; } }
      if (!Z.L.length) { VS.err = 'Personne ne sprinte sur cette vidéo : je n\'ai rien gardé.'; await vsPendDel(o.src); L.shift(); continue; }
      const ref = S.app?.vLook?.[o.d], G = E.vdWho(Z.L, ref), mine = ref ? G.some(g => g.d != null && g.d < .3) : false;
      if (!mine && (ref || G.length > 1)) {   // tenue connue mais personne ne la porte ici : il se touche
        VS.who = {o, G, L, u: G.map(g => URL.createObjectURL(g.th))}; vsOff(); oneHap(12); return; }
      await vsKeep(o, Z.L, ref || G[0].sig, ref ? null : G[0].L[0]); L.shift(); } } catch (e) { vsOff(); vsFail(e); if (e?.message === 'cancel') toast('Arrêté. Ta vidéo est gardée.'); return; } finally { lock?.release?.().catch(() => {}); }
  vsOff(); if (VS.q.length) vsRun(); else vsMosEnd();
}
// Il s'est touché : sa tenue est relue sur tout son passage, puis comparée à celle des autres coureurs.
async function vsMe(i) {
  const W = VS.who; if (!W || VS.on) return; const g = W.G[i], E = await TV.engine; VS.who = null; W.u.forEach(URL.revokeObjectURL); vsOn(W.o.id, 'Je garde tes passages…');
  try { const Z = await E.vdbGet('s:' + W.o.src); await vsKeep(W.o, Z.L, g.sig, g.L[g.L.length >> 1]); W.L.shift(); } catch (e) { vsOff(); vsFail(e); if (e?.message === 'cancel') toast('Arrêté. Ta vidéo est gardée.'); return; }
  vsOff(); if (W.L.length) await vsGo(W.L); else if (VS.q.length) vsRun();
}
async function vsKeep(o, A, sig, first) {
  const E = await TV.engine, add = [], may = [], l = vsSes(o.id), ph = l ? [...new Set(flmBlocks(l.items, l.id).map(s => s.ph))] : [], mot = l ? [...new Set(vsWords(l).filter(Boolean))] : []; let ref = sig;
  if (first) { const z = await E.vdPass(o.src, o.slow, first); if (z?.sig) ref = z.sig; await vsLookPut(o.d, ref); await vsThumb(E, 'look' + o.d, null, z?.th || first.th); }
  const C = A.filter(x => { const d = E.sigD(ref, x.sig); return d == null || d < .55; }), got = [];
  // v273 : « on court toujours dans une direction ». Le sens de presque tous les sprints de la vidéo ; à contresens, c'est souvent le retour à la ligne de départ.
  const go = A.reduce((s, x) => s + Math.sign(x.vx), 0), way = A.length > 2 && Math.abs(go) >= .4 * A.length ? Math.sign(go) : 0, arm = E.sigArm(ref) ?? 0; let walk = 0;
  for (let i = 0; i < C.length; i++) { vsStopChk(); vsSay(`Je garde tes passages… ${i + 1} sur ${C.length}`, .8 + .2 * i / C.length); const x = C[i], z = await E.vdPass(o.src, o.slow, x, ref); if (!z) continue; let d = z.d ?? 1; if (d > VS_MAY) continue; if (z.gait && z.gait.knee > 125 && z.gait.split < 58) { if (d <= VS_ME) walk++; continue; }
    // Bras nus alors que sa tenue a des manches : ce n'est pas lui. Un doute, ou à contresens : il vérifie lui-même.
    if (!arm && E.sigArm(z.sig, 1)) continue; if (!arm && E.sigArm(z.sig) || way && z.dir && z.dir !== way) d = Math.max(d, VS_ME + .01);
    const dup = got.find(q => Math.min(q.z.b, z.b) - Math.max(q.z.a, z.a) > .6 * (z.b - z.a) && Math.abs((q.x.x + q.x.vx * (x.t - q.x.t)) - x.x) < .2); if (dup) { if (d < dup.d) Object.assign(dup, {x, z, d}); continue; } got.push({x, z, d}); }
  // v274 : la même longue vidéo, renvoyée : ses passages déjà rangés ne reviennent pas en double.
  const had = TV.list().filter(v => v.src === o.src && v.clip), n0 = got.length; for (let i = got.length; i--;) { const z = got[i].z; if (had.some(v => Math.min(v.clip[1], z.b) - Math.max(v.clip[0], z.a) > .6 * Math.min(v.clip[1] - v.clip[0], z.b - z.a))) got.splice(i, 1); } if (n0 > got.length) vsNo('Déjà dans tes vidéos', n0 - got.length);
  let n = l ? vsVids(l.id).filter(v => v.src).length : 0; got.sort((a, b) => a.z.a - b.z.a);
  for (const {x, z, d} of got) { const v = {id: 'v' + uid(), d: o.d, taken: o.taken + Math.round(z.a / o.slow * 1000), at: Date.now(), kind: 'run', axes: [], slow: o.slow, fps: o.fps, cam: 'side', m: {}, meta: o.meta, title: 'Course du ' + fmtShort(o.d), src: o.src, clip: [z.a, z.b], sig: ref, pick: z.pk || {t: x.t, x: x.x, y: x.y}, ...vsPh(o.ph || (ph.length === 1 ? ph[0] : '')), ...(o.pl ? {pl: o.pl} : {}), ...(l ? {ses: {id: l.id, ...(o.n ? {n: o.n} : {})}} : {}), ...(mot.length === 1 ? {mot: mot[0]} : {}), ...(vsCal(o.src) ? {cal: vsCal(o.src)} : {})};
    if (d <= VS_ME) { v.n = 'Passage ' + ++n; await vsThumb(E, v.id, null, z.th); await TV.save(v); add.push(v); VS.mos.push({v: {...v}, lk: first ? o.d : null}); } else may.push({r: v, th: z.th, u: URL.createObjectURL(z.th), src: o.src}); }
  VS.oth.push(...may); if (walk) vsNo('Tu marches, tu ne sprintes pas', walk); await vsPendDel(o.src, add.length + may.length + had.length > 0); if (!add.length && n0 === got.length) VS.err = may.length ? 'Je ne suis pas sûr que ce soit toi : regarde plus bas.' : 'Je n\'ai pas pu suivre tes passages sur cette vidéo.'; VS.q.push(...add);
}
// Les plots posés sur un passage valent pour tous ceux de la même vidéo : le téléphone n'a pas bougé.
function vsCal(src) { return TV.list().find(v => v.src === src && v.cal && !v.cal.est)?.cal || null; }
async function vsLookPut(k, sig) { const M = {...(S.app?.vLook || {}), [k]: sig}; for (const d of Object.keys(M).sort().slice(0, -6)) { delete M[d]; TV.engine.then(E => E.vdbDel('t:look' + d)); } S.app = {...(S.app || {}), vLook: M}; await dbSet('settings/app', {...S.app, updatedAt: new Date().toISOString()}); }
function vsPush(L) { VS.q.push(...L); VS.id = L[0]?.ses?.id || VS.id; paneRender(); if (!VS.on) vsRun(); }
async function vsRun() {
  if (VS.on) return; VS.on = true; VS.stop = false; VS.err = ''; let n = 0; let lock = null; try { lock = await navigator.wakeLock?.request('screen'); } catch (e) {} paneRender();
  while (VS.q.length) { const v = VS.q[0], T = n + VS.q.length; VS.cur = v; paneRender(); vsSay(`Analyse ${n + 1} sur ${T}`, 0); try { vsStopChk(); const r = await TV.auto({...v}, p => { vsStopChk(); if (v.out) throw new Error('out'); vsSay(`Analyse ${n + 1} sur ${n + VS.q.length} : ${Math.round(p * 100)} %`, p); }, () => v.out); if (r?.bad && !v.out) { vsNo(r.bad); vsOutSet([...vsOutL(), {id: v.id, src: v.src}]); VS.mos = VS.mos.filter(m => m.v.id !== v.id); vsSet((S.app?.videos || []).filter(x => x.id !== v.id)); } } catch (e) { if (VS.stop) { VS.q = []; toast('Arrêté. Tes vidéos sont gardées.'); break; } if (!v.out) VS.err = `${TV.title(v)} : analyse ratée (${e?.message || e}).`; } VS.q = VS.q.filter(x => x !== v); if (!v.out) n++; }
  VS.cur = null; VS.on = false; lock?.release?.().catch(() => {}); vsMosEnd(); paneRender(); if (typeof oneHap === 'function') oneHap(12);
}
function vsStop() { VS.stop = true; TV.engine.then(E => { E.VDX.stop = true; }); vsSay('J\'arrête…', VS.p); }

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
// W : une autre liste de vidéos ; chaque partie de course y est alors jugée à part (un même repère n'a pas la même limite au départ et à pleine vitesse).
function vsPoint(id, W) {
  const V = (W || vsVids(id)).filter(v => v.kind !== 'lift' && v.an?.rows?.length && !TV.old(v)), X = V.map(v => ({v, f: vsFiab(v)})), OK = X.filter(x => !(x.v.an.rel && !x.v.an.rel.ok)), N = {}; if (!V.length) return null;
  for (const x of OK) for (const r of TV.rows(x.v)) { if (r.lvl === 'none' || chrNear(x.v, r) || !TV.sure(x.v, r) || ['tempo', 'fly', 'set'].includes(r.k)) continue; (N[r.k + '|' + x.v.an.ph] ||= []).push({r, x}); }
  const out = {V, X, ok: OK.length, f: vsMid(X.map(x => x.f.f)), good: [], bad: []};
  for (const [K, L] of Object.entries(N)) for (const side of ['good', 'bad']) {
    const M = L.filter(o => side === 'good' ? o.r.lvl === 'good' : o.r.lvl !== 'good'); if (!M.length || M.length < L.length / 2 || (side === 'good' && M.length === L.length / 2)) continue;
    const k = K.split('|')[0], f = vsMid(M.map(o => o.x.f.f)), rep = M.length / L.length * Math.min(1, .55 + .15 * M.length), sv = vsMid(M.map(o => o.r.lvl === 'bad' ? 1 : side === 'good' ? 1 : .7)), g = VS_GAIN[k] || 1, w = M.slice().sort((a, b) => b.x.f.f - a.x.f.f)[0];
    out[side].push({k, r: w.r, ph: w.x.v.an.ph, n: w.r.n, txt: String(w.r.txt).split(' · ')[0], ref: w.r.ref, axe: w.r.axe, c: M.length, of: L.length, f, g, s: f * rep * sv * (1 + g), id: w.x.v.id, t: side === 'bad' ? vsTime(k, M.map(o => o.x.v)) : null}); }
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
  const P = vsPoint(id); if (!P) return ''; const pc = Math.round(P.f * 100);
  return `${vsMotsHtml(id)}<div class="sec-label">Le point de la séance</div><details class="card vsfi"><summary><span class="grow"><b>Fiable à ${pc} %</b><small>${P.V.length} vidéo${P.V.length > 1 ? 's' : ''} analysée${P.V.length > 1 ? 's' : ''}</small></span><span class="vsbar"><i style="transform:scaleX(${P.f.toFixed(2)})"></i></span></summary>${P.X.map(({v, f}) => `<p><b>${esc(TV.title(v))} · ${Math.round(f.f * 100)} %</b><small>${f.Q.filter(q => q.x < .99).map(q => esc(q.t)).join(', ') || 'tout est bon'}</small></p>`).join('')}</details>${vsPts(P)}`;
}
// v265 : quelques mots, sa valeur, celle à viser. Un toucher ouvre la vidéo en pause, à l'endroit, entouré.
var VS_MOTG = ['', 'Un peu à gagner', 'À gagner', 'Beaucoup à gagner'], VS_PHN = {depart: 'Départ', acc: 'Accélération', vmax: 'Vitesse max'};
function vsPts(P, all) {
  if (!P) return ''; const v = x => TV.list().find(y => y.id === x.id), row = (x, bad) => { const s = TV.say(v(x), x.r); return `<button type="button" class="vsd ${bad ? 'bad' : 'ok'}" data-vdf="${esc(x.id)}|${x.k}"><span class="grow"><b>${esc(s.t)}</b><small>${esc(s.me)}${bad ? ` · vise ${esc(s.but)}` : ''}</small><small class="vsq">${[all ? VS_PHN[x.ph] : '', x.of > 1 ? `vu ${x.c} fois sur ${x.of}` : ''].filter(Boolean).join(' · ')}</small></span>${bad ? `<em class="g${x.g}">${x.t > .005 ? `≈ ${fx(x.t, 2)} s<small>sur 60 m</small>` : VS_MOTG[x.g]}</em>` : ''}${ICON.chev}</button>`; }, n = all ? 4 : 3; all = new Set(P.V.map(v => v.an.ph)).size > 1;
  return `${P.good.length ? `<div class="card vspts"><h3>Points forts</h3>${P.good.slice(0, n).map(x => row(x)).join('')}</div>` : ''}${P.bad.length ? `<div class="card vspts"><h3>Points faibles</h3>${P.bad.slice(0, n).map(x => row(x, 1)).join('')}</div>` : ''}
    ${!P.good.length && !P.bad.length ? '<div class="card"><p class="t" style="margin:0">Images trop floues pour juger : filme au ralenti, en 240.</p></div>' : ''}`;
}
// Une vidéo dans une liste, avec sa croix en haut à droite (analysée ou pas).
function vidCard(v, sub) { return `<div class="vcw"><button type="button" class="vcard" data-vidplay="${esc(v.id)}"><span class="vth" data-vth="${esc(v.id)}">${vidTick(v)}</span><b>${esc(TV.title(v))}</b><small>${esc([v.n, sub ?? TV.line(v)].filter(Boolean).join(' · '))}</small></button><button type="button" class="vcx" data-vx="${esc(v.id)}" aria-label="Supprimer cette vidéo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg></button></div>`; }
function vsCard(v) { return vidCard(v, VS.q.some(x => x.id === v.id) ? 'en attente' : null); }
// Ce qui se passe en ce moment, et les vidéos à reprendre. id : une séance ; sans id : toutes.
function vsBusyHtml(id) {
  const W = VS.who, P = VS.on || W ? [] : vsPend().filter(o => id == null || o.id === id), N = VS.on || W ? [] : TV.list().filter(v => (v.src || v.cut) && !v.an && (id == null || v.ses?.id === id));
  return `${VS.on ? `<div class="card vspr" data-vsp><b>${esc(VS.t)}</b><span class="vsbar"><i style="transform:scaleX(${VS.p})"></i></span><div class="vsft"><small>Laisse cette page ouverte.</small><button type="button" class="btn ghost sm" data-vsstop>Annuler</button></div></div>` : ''}${vsMosHtml(id)}${W ? `<div class="card vswho"><h3>Touche-toi</h3><p>Une seule fois : je garde tous tes passages.</p><div class="vsgr">${W.G.slice(0, 12).map((g, i) => `<button type="button" data-vsi="${i}" style="background-image:url(${W.u[i]})" aria-label="C'est moi, ${g.L.length} passage${g.L.length > 1 ? 's' : ''}"></button>`).join('')}</div><button type="button" class="btn ghost sm" data-vsnone>Plus tard</button></div>` : ''}${VS.err ? `<div class="card alert"><p class="t" style="margin:0">${esc(VS.err)}</p></div>` : ''}
    ${P.map(o => `<div class="card vsre"><span class="grow"><b>Vidéo à reprendre</b><small>${esc(cap(fmtShort(o.d)))}${o.at > .01 && o.at < 1 ? ` · ${Math.round(o.at * 100)} % déjà lus` : ''}</small></span><button type="button" class="btn sm" data-vsre="${esc(o.src)}">Reprendre</button><button type="button" class="vcx in" data-vspx="${esc(o.src)}" aria-label="Supprimer cette vidéo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg></button></div>`).join('')}
    ${N.length ? `<button type="button" class="card vslk" data-vsan="${esc(id ?? '')}">${FLM_PLAY}<span class="grow"><b>Analyser ${N.length > 1 ? 'les ' + N.length + ' passages' : 'le passage'} en attente</b></span></button>` : ''}
    ${vsOthHtml(id)}${vsNoHtml()}`;
}
function vsPane(id) {
  if (!VS.on) { VS.err = ''; TV.tidy(); } openPane({title: 'Vidéos de la séance', key: 'vs' + id, render: () => {
    const l = vsSes(id); if (!l) return ''; const V = vsVids(id), free = V.filter(v => v.ses.r == null && !vsHid(v)), W = vsWords(l), own = (i, r) => V.filter(v => v.ses.i === i && v.ses.r === r);
    return `${vsBusyHtml(id)}
      ${vsPtHtml(id)}<div class="vsad"><button type="button" class="card vslk" data-vslong="${esc(id)}">${FLM_PLAY}<span class="grow"><b>Une vidéo de toute la séance</b><small>Je garde seulement tes sprints</small></span></button></div>
      ${free.length ? `<div class="sec-label">Tes passages</div><div class="vgrid xvids">${free.map(vsCard).join('')}</div>` : ''}
      ${(l.items || []).map((it, i) => !Array.isArray(it.reps) || exOf(it.ex).t !== 'track' || exOf(it.ex).u === 'min' || it.ex === 'warmup' ? '' : `<div class="sec-label">${esc(exOf(it.ex).n)}${W[i] ? ` <small>« ${esc(W[i])} »</small>` : ''}</div><div class="list vsl">${it.reps.map((r, j) => { const O = own(i, j); return `<div class="vsr"><span class="n">${j + 1}</span><span class="grow"><b>${r.dist ? r.dist + ' m' : 'Course'}</b>${+r.t ? `<small>${fx(+r.t, 2)} s</small>` : ''}</span>${O.map(v => `<button type="button" class="vsth" data-vidplay="${esc(v.id)}" aria-label="Voir la vidéo"><span class="vth" data-vth="${esc(v.id)}">${vidTick(v)}</span></button>`).join('')}<button type="button" class="flb" data-vsadd="${esc(id)}|${i}|${j}" aria-label="Ajouter la vidéo de la série ${j + 1}">${FLM_CAM}${O.length ? '' : '<b>+ Vidéo</b>'}</button></div>`; }).join('')}</div>`).join('')}`;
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
  if (at('[data-vsstop]')) { vsStop(); return; }
  if ((b = at('[data-vsi]'))) { oneHap(10); vsMe(+b.dataset.vsi); return; }
  if (at('[data-vsnone]')) { VS.who?.u.forEach(URL.revokeObjectURL); VS.who = null; paneRender(); return; }
  if ((b = at('[data-vsre]'))) { const o = vsPend().find(x => x.src === b.dataset.vsre); if (o) vsGo([o]); return; }
  if ((b = at('[data-vspx]'))) { const src = b.dataset.vspx; if (!b.dataset.sure) { b.dataset.sure = '1'; b.classList.add('sure'); toast('Touche encore pour la supprimer'); setTimeout(() => { delete b.dataset.sure; b.classList.remove('sure'); }, 4000); return; } vsPendDel(src).then(() => paneRender()); return; }
  if ((b = at('[data-vsan]'))) { const id = b.dataset.vsan, L = TV.list().filter(v => (v.src || v.cut) && !v.an && (!id || v.ses?.id === id) && !VS.q.some(q => q.id === v.id)).reverse(); VS.q.push(...L); VS.mos.push(...VS.q.filter(v => v.src && !VS.mos.some(m => m.v.id === v.id)).map(v => ({v}))); vsRun(); return; }
  if ((b = at('[data-vx]'))) { e.preventDefault(); e.stopPropagation(); TV.del(b.dataset.vx); return; }
  if ((b = at('[data-vsmo]'))) { vsMosTap(+b.dataset.vsmo); return; }
  if ((b = at('[data-vslong]'))) { const l = vsSes(b.dataset.vslong); if (l) impOpen({id: l.id, any: 1}); return; }
  if (at('[data-imlook]')) { vsFiles(false, F => impLook(F[0])); return; }
  if ((b = at('[data-imkeep]'))) { oneHap(8); Object.assign(IMP, {k: b.dataset.imkeep, sig: S.app?.vLook?.[b.dataset.imkeep] || null, st: 2, err: ''}); paneRender(); return; }
  if (at('[data-imno]')) { oneHap(8); Object.assign(IMP, {k: '', sig: null, st: 2, err: ''}); paneRender(); return; }
  if (at('[data-imback]')) { oneHap(8); IMP.st = 1; paneRender(); return; }
  if ((b = at('[data-imgo]'))) { const c = b.dataset.imgo === '1'; vsFiles(true, F => impGo(F, c)); return; }
  if ((b = at('[data-impick]'))) { TV.ring(b.dataset.impick); return; }
  if (at('[data-imrun]')) { oneHap(10); impRun(); return; }
  if ((b = at('[data-vsadd]'))) { const [id, i, r] = b.dataset.vsadd.split('|'), l = vsSes(id); if (l) vsAdd(l, +i, +r); return; }
  if ((b = at('[data-vsme]'))) { const o = VS.oth[+b.dataset.vsme]; if (o) { oneHap(10); o.rm = o.rm ? 0 : 1; paneRender(); } return; }
  if (at('[data-vsothgo]')) { oneHap(10); vsOthGo(); return; }
  if (at('[data-vsothx]')) { oneHap(10); VS.oth.forEach(o => { o.rm = 1; }); vsOthGo(); return; }
  if (at('[data-vsnok]')) { oneHap(8); localStorage.removeItem(VSN); paneRender(); return; }
});
