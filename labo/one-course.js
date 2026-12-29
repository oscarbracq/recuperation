/* ================= Jour de course (v241, décembre 2026) =================
   Tout est compté à l'envers depuis l'heure de la série : repas, départ, échauffement, chambre d'appel, puis la course.
   · Les courses viennent de ses jalons (Ton cap), de son grand objectif et des deux dates de sa saison : une par date.
   · Les durées viennent de ses notes de préparation (sprint, nutrition, mental) : vrai repas 3 h 30 avant, échauffement de
     45 min (le sien, à l'entraînement) fini 15 min avant la chambre d'appel, arrivée une demi-heure avant de s'échauffer.
   · Ce qu'il règle (heure, trajet, appel, finale, mot, sac) : settings/app.course["AAAA-MM-JJ"]. Le résultat va dans ses chronos.
   · Rien ne remplace une page de l'appli (Oscar, 26 décembre : « la page, j'aimerais la garder comme ça […] ça doit s'inscrire dans le
     planning ») : la journée s'écrit dans le planning, les repas dans deux menus (labo/one-crsmenu.js), le J-… en haut de l'accueil.
   · Ses courses se changent dans « Ma saison », au même endroit que ses blocs : un seul bouton, « Planification ».
   Tout est en « function » et en « var » : la première page s'affiche avant la fin du chargement de ce fichier. */
var CRSC, CRST, CRSA, CRSE, CRSTXT, CRSQ;
var CRS_SAC = ['Pointes, clé, pointes de 6 mm', 'Dossard et épingles', 'Maillot et short du club', 'Eau, 1 L', 'Compotes et galettes de riz', 'Tenue chaude'];

/* ---------- quelles courses ? ---------- */
// Un chrono écrit dans un texte : « 7.45 », « 7"45 », « sous 7,52 ».
function crsSec(t) { const m = String(t || '').match(/(?:^|[^\d])(\d{1,2})\s*["″.,]\s*(\d{2})(?!\d)/), v = m ? +m[1] + +m[2] / 100 : 0; return v >= 5.5 && v < 60 ? v : null; }
function crsIs(s) {
  if (!s || !/^\d{4}-\d\d-\d\d$/.test(s.d || '')) return false; if (s.race != null) return !!s.race;
  const t = String(s.t || ''); if (/profil|test|squat|soulev|saut|\d\s*kg\b|barre/i.test(t)) return false;
  return crsSec(t) != null || /\b(60|100|200)\s?m\b|comp[ée]t|meeting|\bopen\b|champ|r[ée]gion|interclub|france|li[ée]vin|course/i.test(t);
}
function crsNm(t) { return String(t || '').replace(/(?:sous\s*)?\d{1,2}\s*["″.,]\s*\d{2}(?!\d)/gi, '').replace(/\b(60|100|200)\s?m\b/gi, '').split(':')[0].replace(/^[\s·,–-]+|[\s·,–-]+$/g, '').trim(); }
function crsAll() {
  const a = S.app, b = S.tset; if (CRSC && CRSC.a === a && CRSC.b === b) return CRSC.L;
  const c = a?.cap || {}, se = b?.season || {}, m = {};
  const add = (d, o) => { if (!/^\d{4}-\d\d-\d\d$/.test(d || '')) return; const x = m[d] ||= {d}; for (const k in o) if (o[k] != null && o[k] !== '') x[k] = o[k]; };
  add(se.comp, {n: 'Dernières compétitions', ev: '60 m', c1: 1}); add(se.comp2, {n: 'Dernières compétitions', ev: '100 m', c2: 1});
  (c.steps || []).forEach((s, i) => { if (crsIs(s)) { const e = String(s.t).match(/\b(60|100|200)\s?m\b/i); add(s.d, {n: crsNm(s.t) || 'Course', ev: s.ev || (e ? e[1] + ' m' : '60 m'), to: +s.to || crsSec(s.t), i}); } });
  add(c.date, {n: c.res, ev: c.ev, to: +c.to || null, but: true});
  const L = Object.values(m).map(x => ({...x, n: x.n || 'Course', ev: x.ev || '60 m'})).sort((p, q) => p.d.localeCompare(q.d));
  CRSC = {a, b, L}; return L;
}
function crsOn(k) { return crsAll().find(r => r.d === k) || null; }
function crsNext(k = TODAY) { return crsAll().find(r => r.d >= k && !crsFin(r.d)) || null; }
// La course qui vient, en mots, pour les coachs (point du dimanche, coach sprint, coach muscu).
function crsLine() { const L = crsAll().filter(r => r.d >= TODAY); return L.length ? `Courses à venir : ${L.map(r => `${r.d} ${r.n} (${r.ev}${r.to ? ', objectif ' + chr(r.to) : ''}${r.but ? ', son grand objectif' : ''})`).join(' ; ')}.` : ''; }
// Ce que son coach écrit dans ses séances : « l'Open est dans 2 jours ». Une date écrite se propose ; sans date, on la lui demande.
function crsHint(from = 0) {
  const no = S.app?.crsno || {}, out = [], seen = {};
  for (let i = from; i < 60; i++) {
    const k = addDays(TODAY, i); let p = null; try { p = planForK(k, 'track'); } catch (e) {} const t = p ? [p.title, p.desc].filter(Boolean).join(' ') : ''; if (!t) continue;
    let m = t.match(/((?:open|meeting|championnats?|r[ée]gionaux|interclubs?|comp[ée]tition)\b[^.,;:!?«»"]{0,40}?)\s+(?:est|sont|c'est)?\s*dans\s+(\d{1,2})\s+jours?/i);
    if (m) { const d = addDays(k, +m[2]), key = d; if (!crsOn(d) && !no[key] && !seen[key]) { seen[key] = 1; out.push({key, d, n: cap(m[1].trim()), k}); } continue; }
    m = t.match(/(r[ée]gionaux|interclubs|championnats?)[^.,;:!?«»"]{0,30}?\s+(?:arrivent|arrive|approchent?)/i);
    if (m) { const key = fnorm(m[1]); if (!no[key] && !seen[key] && !crsAll().some(r => r.d >= k && !r.but && fnorm(r.n).includes(key.slice(0, 6)))) { seen[key] = 1; out.push({key, d: '', n: cap(m[1].trim()), k}); } }
  }
  return out;
}

/* ---------- ce qu'il règle pour cette date ---------- */
function crsGet(d) { return {tr: 45, ca: 20, ...(S.app?.course?.[d] || {})}; }
function crsPut(fn, keep) {
  const a = {...(S.app || {})}; fn(a); S.app = a; clearTimeout(CRST); if (typeof cmSync === 'function') setTimeout(cmSync, 80); // l'heure ou la date change : ses repas suivent
  const go = () => dbSet('settings/app', {...S.app, updatedAt: new Date().toISOString()}).catch(() => {}); if (keep) CRST = setTimeout(go, 700); else go();
}
function crsSet(d, patch, keep) { crsPut(a => { a.course = {...(a.course || {}), [d]: {...(a.course?.[d] || {}), ...patch}}; }, keep); if (!keep) crsDraw(); }
function crsDraw() { if (P.stack.length) { const y = $('#pane-scroll')?.scrollTop; paneRender(); if (y != null) $('#pane-scroll').scrollTop = y; } renderMod(true); if (typeof PLFS !== 'undefined' && PLFS.on) plfsRender(); }
// Son mot du jour J rassure, il ne corrige rien (Oscar, 29 décembre : « ça me met dans le doute […] un mot qui rassure, et qui mette en confiance »).
function crsWord(d) { const g = crsGet(d); if (g.w != null) return g.w; return S.app?.mprep?.rit?.mot || 'Je suis prêt'; }

/* ---------- la journée, à l'envers depuis l'heure de la série ---------- */
function crsPlan(d) {
  const r = crsOn(d), g = crsGet(d); if (!r || !/^\d\d:\d\d$/.test(g.h || '')) return null;
  const f = x => Math.round(x / 5) * 5, H = tmin(g.h), ap = H - g.ca, ech = f(ap - 60), arr = ech - 30, dep = f(arr - g.tr), meal = f(Math.min(H - 210, dep - 45));
  const base = tmin(basePlan(d).find(x => x.c === 'sommeil' && x.a < '06:00')?.b || '08:30'), lev = Math.max(0, f(Math.min(base, meal - 45))), two = meal > lev + 120, L = [], put = (t, n, s, o) => L.push({t, n, s, ...o});
  // ml : le repas de son menu qui se mange à ce moment-là. Le matin, le vrai repas est le déjeuner ; pour une course du soir, c'est la collation.
  const eat = (m, o) => bsTry(() => cmEat(d, m), '') || o, ml = two ? (meal >= 900 ? 'snack' : 'lunch') : 'breakfast';
  put(lev, 'Réveil', 'Respiration lente, 5 min.', {br: 'coh'});
  if (two) put(lev + 30, 'Déjeuner léger', eat('breakfast', 'Skyr, pain blanc, miel.'), {c: 'alim', u: 20, ml: 'breakfast'});
  if (meal >= 900) put(750, 'Dîner', eat('lunch', 'Riz blanc ou pâtes, poulet. Peu de fibres.'), {c: 'alim', u: 30, ml: 'lunch'});
  put(meal, two ? 'Dernier vrai repas' : 'Déjeuner, ton vrai repas', eat(ml, two ? 'Riz blanc 250 g, poulet 120 g, compote.' : 'Pain blanc, miel, skyr 200 g, compote.'), {c: 'alim', u: 30, ml});
  put(dep, 'Tu pars', durTxt(g.tr) + ' de trajet.', {sac: 1, c: 'dep', u: g.tr, pn: 'Déplacement'});
  put(arr, 'Arrivée sur place', 'Dossard, toilettes. Faim ? Une compote.', {u: ech - arr, pn: 'Arrivée, dossard'});
  put(ech, 'Échauffement', '45 min, le même qu\'à l\'entraînement. Puis 2 départs.', {fr: 1, u: 45});
  put(ap, 'Chambre d\'appel', `${crsShoe(d)} aux pieds, au chaud, dans ta bulle.`, {rit: 1, u: g.ca});
  put(H, 'Course · ' + r.ev, '', {go: 1, u: 15});
  let end = H;
  if (/^\d\d:\d\d$/.test(g.h2 || '') && tmin(g.h2) > H + 20) {
    const H2 = tmin(g.h2), ap2 = H2 - g.ca; end = H2;
    put(H + 10, 'Entre les deux tours', H2 - H >= 120 ? 'Eau, pain blanc et jambon, une compote. Assis, au chaud.' : 'Eau et 2 compotes. Assis, au chaud.', {tour: 1, u: 600});
    if (ap2 - 25 > H + 15) put(f(ap2 - 25), 'Rappel d\'échauffement', '20 min : mobilité, 2 accélérations, 1 départ.', {u: 20});
    if (ap2 > H + 12) put(ap2, 'Chambre d\'appel', 'La même routine que tout à l\'heure.', {rit: 1, u: g.ca});
    put(H2, 'Finale · ' + r.ev, '', {go: 1, u: 15});
  }
  L.sort((p, q) => p.t - q.t); return {L, H, end, dep, arr, meal, lev, tr: g.tr, two};
}
function crsNow() { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); }
// Où il en est : l'étape en cours et la suivante (seulement le jour même).
function crsPos(d) { const p = crsPlan(d); if (!p) return null; const now = d === TODAY ? crsNow() : -1; let i = -1; p.L.forEach((x, j) => { if (x.t <= now) i = j; }); return {...p, now, i, cur: p.L[i] || null, nx: p.L[i + 1] || null, over: d < TODAY || (d === TODAY && now >= p.end + 8)}; }
function crsIn(m) { return m <= 0 ? 'maintenant' : 'dans ' + durTxt(m).replace(/ h 00$/, ' h'); }
// Son meilleur chrono de ce jour ; avec un tour (« s » série, « f » finale), celui de ce tour.
function crsRes(d, rd) { const L = (S.app?.cap?.chronos || []).filter(x => x.d === d && (!rd || (x.rd || 's') === rd)); return L.length ? L.reduce((a, b) => +b.t < +a.t ? b : a) : null; }
// Le tour dont on note le chrono maintenant.
function crsRd(d) { const p = crsPlan(d); return p && p.end > p.H && (d < TODAY || (d === TODAY && crsNow() >= p.end)) ? 'f' : 's'; }
function crsFin(d) { if (d !== TODAY) return d < TODAY; const p = crsPos(d); return !!crsRes(d, p ? crsRd(d) : null) && (!p || p.over); }
function crsH(m) { return tfr(tstr(((m % 1440) + 1440) % 1440)).replace(/^0(?=\d)/, ''); }
// Le coucher de la veille : 8 h 45 avant le réveil, sans dépasser 1 h 30 d'avance sur son heure habituelle (plus tôt, on ne s'endort pas).
function crsBedAt(d, u) { const p = crsPlan(d); return p ? Math.min(u, Math.max(u - 90, f5(p.lev + 1440 - 525))) : u; }
// Le planning de la veille est déjà avancé (crsEveDay) : son heure de coucher est la bonne.
function crsBed(d) { return tmin(bedGoal(addDays(d, -1))); }
function crsSoup(k) { return dayPlan(k).find(y => y.c === 'alim' && plMeal(y) === 'dinner')?.a || dayPlan(k).filter(y => y.c === 'alim').at(-1)?.a; }
function f5(x) { return Math.round(x / 5) * 5; }

/* ---------- la page de la course ---------- */
function crsBtns(x, d) {
  const B = []; if (x.rit) B.push('<button type="button" class="chip" data-rit>Mon rituel</button>'); if (x.br) B.push(`<button type="button" class="chip" data-crsbr="${x.br}">Respirer</button>`);
  if (x.im) B.push(`<button type="button" class="chip" data-crsim="${x.im}">${x.im === 'course' ? 'Revoir ma course' : 'Revoir mon départ'}</button>`);
  if (x.fr && fraRef(TODAY).n >= 3) B.push('<button type="button" class="chip" data-xo="frais">Fraîcheur, 3 sauts</button>');
  if (x.tour && d === TODAY) { if (!crsRes(d, 's')) B.push('<button type="button" class="chip" data-crsed="res">Noter ma série</button>'); B.push('<button type="button" class="chip" data-crsnof>Pas de finale</button>'); }
  if (x.sac) { const g = crsGet(d), L = crsBag(), n = L.filter(y => g.ok?.[y]).length; B.push(`<button type="button" class="chip${n === L.length ? ' on' : ''}" data-crssac>Sac ${n}/${L.length}</button>`); }
  return B.length ? `<span class="crsb">${B.join('')}</span>` : '';
}
// La première ligne suit la paire de course du moment (labo/one-gear.js).
// Ses pointes pour CETTE course : la paire de course, sauf s'il préfère ses normales (« si tu sais pas trop les gérer, garde les Nike »).
function crsShoe(d) { return d && crsGet(d).sh === 'spikes' ? shoeNm('spikes', d) : raceShoe(); }
function crsBag(d) { const n = d || crsNext()?.d; return (S.app?.crsbag || CRS_SAC).map(x => x.replace(/^(SP4|Pointes)(?=, clé)/, crsShoe(n))); }
function crsTl(d, o = {}) {
  const p = crsPos(d); if (!p) return ''; let L = p.L.map((x, j) => ({...x, j}));
  if (o.n) L = L.filter(x => x.j >= Math.max(p.i, 0)).slice(0, o.n);
  // Le jour même, la liste commence à l'étape en cours ; le début reste à un toucher.
  const hid = !o.n && (p.over || (d === TODAY && p.i > 0)) && CRSE !== 'all'; if (hid) L = p.over ? [] : L.filter(x => x.j >= p.i);
  const w = crsWord(d);
  return (hid ? `<button type="button" class="crsall" data-crsed="all">${p.over ? 'Revoir ma journée' : `Voir le début (${p.i})`}</button>` : '') + (!L.length ? '' : `<ol class="crsl${o.n ? ' mini' : ''}">${L.map(x => `<li class="${x.j < p.i ? 'off' : x.j === p.i && !p.over ? 'on' : x.j === p.i ? 'off' : ''}${x.go ? ' go' : ''}"><time>${crsH(x.t)}</time><div><b class="crslt">${esc(x.n)}${d === TODAY && x.j === p.i + 1 ? `<em>${crsIn(x.t - p.now)}</em>` : ''}</b>${x.go ? (w ? `<p class="crsw">« ${esc(w)} »</p>` : '') : o.n ? '' : `<p>${esc(x.s)}</p>`}${o.n ? '' : crsBtns(x, d)}</div></li>`).join('')}</ol>`);
}
function crsEve(d) {
  const e = addDays(d, -1), g = crsGet(d), n = crsBag().filter(y => g.ok?.[y]).length, R = (t, s, b) => `<li><div><b>${t}</b><p>${s}</p>${b || ''}</div></li>`;
  return `<div class="sec-label">La veille <small>${esc(fmtDay(e))}</small></div><ul class="crsl vl">
    ${R('Activation, si ton coach en veut une', '30 min : échauffement, gammes, 2 départs de 20 m, 2 × 30 m à 90 %.')}
    ${R('Souper' + (crsBed(d) < 1395 && crsSoup(e) ? ' à ' + tfr(crsSoup(e)) : ''), bsTry(() => cmEat(e, 'dinner'), '') || 'Riz blanc, pâtes ou pain blanc. Peu de fibres, peu de gras.', typeof cmPane === 'function' ? `<span class="crsb"><button type="button" class="chip" data-cmenu="${d}">Mes repas de course</button></span>` : '')}
    ${R('Ton sac', `${n} sur ${crsBag().length} prêts.`, '<span class="crsb"><button type="button" class="chip" data-crssac>Ouvrir la liste</button></span>')}
    ${R('Au lit à ' + crsH(crsBed(d)), 'Revois ta course, 2 min.', '<span class="crsb"><button type="button" class="chip" data-crsim="course">Mon 60 m parfait</button></span>')}</ul>`;
}
function crsSacH(d) {
  const g = crsGet(d), L = crsBag(), ed = CRSE === 'sac';
  return `<div class="cap-sec" id="crs-sac"><span class="sec-label">Ton sac</span><button type="button" class="cap-mod" data-crsed="sac">${ed ? 'OK' : 'Modifier'}</button></div>
    <div class="list crss">${L.map((x, i) => ed ? `<div class="row"><span style="flex:1">${esc(x)}</span><button type="button" class="cap-x" data-crsbagx="${i}" aria-label="Retirer ${esc(x)}">×</button></div>`
      : `<button type="button" class="row cap-row" data-crsok="${i}" aria-pressed="${!!g.ok?.[x]}"><span class="cap-ck${g.ok?.[x] ? ' on' : ''}">${g.ok?.[x] ? '✓' : ''}</span><span style="flex:1">${esc(x)}</span></button>`).join('')}
      ${ed ? '<div class="row"><input class="mini-in" data-crsbagn style="text-align:left;flex:1" placeholder="Ajouter dans ton sac"><button type="button" class="chip" data-crsbaga>Ajouter</button></div>' : ''}</div>`;
}
// Après la course : le chrono, ce qui a marché, ce qu'il change. Les débriefs sont les mêmes que dans le préparateur mental.
function crsAfter(d) {
  const r = crsOn(d), rd = crsRd(d), x = crsRes(d, rd), best = crsRes(d), se = crsRes(d, 's'), fi = crsRes(d, 'f'), c = S.app?.cap || {}, pb = r.ev === (c.ev || '60 m') ? +c.pb || null : hxNum(S.profile?.sprinter?.['pb' + parseInt(r.ev)]);
  const db = mpGet().deb.filter(y => y.d === d).at(-1) || {}, fin = d === TODAY && rd === 's' && !fi && !(crsPlan(d)?.end > crsPlan(d)?.H) ? '<label class="crs1 crsfin"><span>Tu as une finale ?<small>Écris son heure</small></span><input type="time" class="mini-in" data-crsh="h2" value=""></label>' : '';
  if (x && CRSE !== 'res') { const t = +best.t, dl = v => fx(Math.abs(Math.round((t - v) * 100) / 100), 2) + ' s';
    return `<div class="card crsr"><span class="eyebrow">${se && fi ? 'Ton meilleur chrono' : 'Ton chrono'}</span><b class="crsbig num">${chr(t)}</b>${se && fi ? `<p>Série ${chr(+se.t)} · finale ${chr(+fi.t)}</p>` : ''}${pb ? `<p>${t < pb ? `${dl(pb)} de mieux que ton record.` : t === pb ? 'Ton record, égalé.' : `À ${dl(pb)} de ton record, ${chr(pb)}.`}${r.to ? ` ${t <= r.to ? 'Objectif atteint.' : `Objectif ${chr(r.to)}.`}` : ''}</p>` : ''}
      ${db.ok ? `<p><small>Ce qui a marché</small>${esc(db.ok)}</p>` : ''}${db.ch ? `<p><small>Ce que je change</small>${esc(db.ch)}</p>` : ''}${fin}
      ${pb && t < pb ? `<button type="button" class="btn" data-crspb="${t}" style="width:100%;margin-top:14px">En faire mon record</button>` : ''}<div class="btnrow" style="margin-top:12px"><button type="button" class="btn ghost" data-crsed="res">Corriger</button><button type="button" class="btn ghost" data-xvid>Ma vidéo</button></div></div>`; }
  return `<div class="card crsr" id="crs-res"><span class="eyebrow">${rd === 'f' ? 'Ton chrono en finale' : 'Ton chrono'}</span><input class="mini-in crst num" inputmode="decimal" data-crsr="t" placeholder="7,45" value="${x ? String(x.t).replace('.', ',') : ''}" aria-label="Ton chrono en secondes">
    <label class="cap-f">Ce qui a marché<textarea class="mini-in" rows="1" data-crsr="ok">${esc(db.ok || '')}</textarea></label><label class="cap-f">Ce que je change<textarea class="mini-in" rows="1" data-crsr="ch">${esc(db.ch || '')}</textarea></label>
    <label class="cap-f">Mon mot pour la prochaine<input class="mini-in" data-crsr="mot" value="${esc(db.mot || '')}"></label><button type="button" class="btn" data-crssave style="width:100%;margin-top:12px">Garder</button></div>`;
}
function crsForm(r) {
  const v = CRSA || {}; return `<div class="cap-ed crsf"><label>Nom<input class="mini-in cap-in" data-crsa="n" value="${esc(v.n ?? r?.n ?? '')}" placeholder="Ex. Championnats régionaux"></label>
    <div class="cap-g2"><label>Date<input class="mini-in cap-in" type="date" data-crsa="d" value="${esc(v.d ?? r?.d ?? '')}"></label><label>Épreuve<select class="mini-in cap-in" data-crsa="ev">${['60 m', '100 m', '200 m'].map(e => `<option${(v.ev ?? r?.ev ?? '60 m') === e ? ' selected' : ''}>${e}</option>`).join('')}</select></label></div>
    <label>Objectif, en secondes<input class="mini-in cap-in" inputmode="decimal" data-crsa="to" value="${esc(String(v.to ?? r?.to ?? '').replace('.', ','))}" placeholder="7,45"></label>
    <div class="btnrow" style="margin-top:12px"><button type="button" class="btn" data-crsok1="${r ? r.d : ''}">${r ? 'Enregistrer' : 'Ajouter'}</button></div></div>`;
}
function crsHtml(d) {
  const r = crsOn(d); if (!r) return '<div class="empty" style="margin-top:14px">Cette course a été retirée.</div>';
  const g = crsGet(d), p = crsPos(d), j = daysBetween(TODAY, d), after = p ? p.over : d < TODAY, w = crsWord(d);
  const head = `<div class="crsh"><span class="eyebrow">${esc(cap(fmtDay(d)))}${j > 1 ? ` · dans ${j} jours` : j === 1 ? ' · demain' : j === 0 ? ' · aujourd\'hui' : ''}</span><h2>${esc(r.n)}</h2><p>${esc(r.ev)}${r.to ? ' · objectif ' + chr(r.to) : ''}</p><button type="button" class="cap-mod" data-crsone="${d}">Modifier</button></div>`;
  const set = `<div class="card crsset"><label class="crs1"><span>Heure de ta série<small>Elle bouge ? Change-la, ta journée suit</small></span><input type="time" class="mini-in" data-crsh="h" value="${esc(g.h || '')}"></label>
    <div class="crs3"><label><span>Trajet</span><span class="crsn"><button type="button" data-crsst="tr.-5" aria-label="5 minutes de moins">−</button><b class="num">${durTxt(g.tr)}</b><button type="button" data-crsst="tr.5" aria-label="5 minutes de plus">+</button></span></label>
      <label><span>Appel avant</span><span class="crsn"><button type="button" data-crsst="ca.-5" aria-label="5 minutes de moins">−</button><b class="num">${g.ca} min</b><button type="button" data-crsst="ca.5" aria-label="5 minutes de plus">+</button></span></label></div>
    <label class="crs1"><span>Finale <small>si tu la connais</small></span><input type="time" class="mini-in" data-crsh="h2" value="${esc(g.h2 || '')}"></label>${eqpOf('carbon', d) && eqpOf('spikes', d) ? `<div class="crs1"><span>Tes pointes</span><span class="crsp">${[['', raceShoe(d)], ['spikes', shoeNm('spikes', d)]].map(([v, n]) => `<button type="button" class="chip" data-crssh="${d}|${v}" aria-pressed="${(g.sh || '') === v}">${esc(n)}</button>`).join('')}</span></div>` : ''}</div>`;
  const late = p && d === TODAY && !p.over ? `<div class="crslate"><span>L'horaire bouge ?</span><button type="button" class="chip" data-crslate="-10">− 10 min</button><button type="button" class="chip" data-crslate="10">+ 10 min</button><button type="button" class="chip" data-crslate="30">+ 30 min</button></div>` : '';
  const word = `<div class="sec-label">Ton mot, à la ligne de départ</div><input class="mini-in crsword" data-crsw value="${esc(w)}" placeholder="Un ou deux mots" aria-label="Ton mot de course">`;
  const tl = p ? (after && CRSE !== 'all' ? '' : '<div class="sec-label">Ta journée</div>') + late + crsTl(d) : '';
  const none = p ? '' : `<p class="crsask">Écris l'heure de ta série : ta journée se remplit toute seule.</p>`;
  return `<div class="crs">${head}${after ? crsAfter(d) + tl : CRSE === 'res' ? crsAfter(d) + tl : d === TODAY ? (p ? tl + word + crsSacH(d) + '<div class="sec-label">Réglages</div>' + set : none + set + word + crsSacH(d)) : j === 1 ? set + none + crsEve(d) + tl + word + crsSacH(d) : set + none + tl + word + crsEve(d) + crsSacH(d)}
    ${after ? '' : `<p class="small muted" data-tip="1" style="margin:16px 4px 0">Rien de nouveau ce jour-là : ni aliment, ni café, ni pointes que tu n'as pas déjà testés à l'entraînement.</p>`}</div>`;
}
function crsPane(d) { CRSE = CRSA = null; openPane({title: 'Jour de course', full: true, crs: d, render: () => crsHtml(d), onClose: () => { CRSE = CRSA = null; }}); }

/* ---------- toutes ses courses ---------- */
function crsList() {
  CRSE = CRSA = null;
  openPane({title: 'Mes courses', full: true, onClose: () => { CRSE = CRSA = null; }, render: () => {
    const L = crsAll(), nx = L.filter(r => !crsFin(r.d)), old = L.filter(r => crsFin(r.d)).reverse(), H = crsHint();
    const row = r => { const j = daysBetween(TODAY, r.d), x = crsRes(r.d), g = crsGet(r.d); return `<button type="button" class="rowbtn crsi" data-course="${r.d}"><span class="crsj num">${j > 0 ? 'J-' + j : x ? chr(+x.t) : j === 0 ? 'Jour J' : '–'}</span><span><b>${esc(r.n)}</b><span class="meta">${esc(cap(fmtShort(r.d)))} · ${esc(r.ev)}${j >= 0 && g.h && !x ? ' · ' + tfr(g.h) : ''}${r.to ? ' · objectif ' + chr(r.to) : ''}${r.but ? ' · ton grand objectif' : ''}</span></span>${ICON.chev}</button>`; };
    return `<div class="crs">${H.map(h => `<div class="card crshint"><span class="eyebrow">Écrit par ton coach</span><b>${esc(h.n)}</b><p>${h.d ? esc(cap(fmtDay(h.d))) : 'Il n\'a pas écrit la date.'}</p><div class="btnrow" style="margin-top:10px"><button type="button" class="btn ghost" data-crshno="${esc(h.key)}">Non</button><button type="button" class="btn" data-crshok="${esc(h.d)}|${esc(h.n)}">${h.d ? 'Ajouter' : 'Mettre la date'}</button></div></div>`).join('')}
      ${nx.length ? `<div class="sec-label">À venir</div><div class="list">${nx.map(row).join('')}</div>` : '<p class="crsask">Aucune course à venir.</p>'}
      <button type="button" class="btn" data-crsone="" style="width:100%;margin-top:14px">Ajouter une course</button>
      ${old.length ? `<div class="sec-label">Déjà courues</div><div class="list">${old.map(row).join('')}</div>` : ''}
      <button type="button" class="btn ghost" data-capview style="width:100%;margin-top:14px">Ton cap : objectif, défauts, chronos</button></div>`; }});
}

/* ---------- « Ma saison » : ses courses, au même endroit que ses blocs ---------- */
// La bande des courses, au-dessus des semaines : toucher une course ouvre sa fiche (nom, date, épreuve, objectif).
function crsStrip() {
  const L = crsAll().filter(r => r.d >= TODAY);
  return `<div class="spr" role="group" aria-label="Mes courses">${L.map(r => { const j = daysBetween(TODAY, r.d); return `<button type="button" data-crsone="${r.d}"><b class="num">${j ? 'J-' + j : 'Jour J'}</b><span><strong>${esc(r.n)}</strong><small>${esc(new Date(r.d + 'T12:00').toLocaleDateString('fr-FR', {day: 'numeric', month: 'short'}))} · ${esc(r.ev)}</small></span></button>`; }).join('')}<button type="button" class="add" data-crsone="">+ Course</button></div>`;
}
function crsEdPane(d, v) {
  CRSA = v || null; CRSQ = null;
  openPane({title: d ? 'Ma course' : 'Nouvelle course', crsed: d || 'new', render: () => crsEdHtml(P.stack.at(-1)?.crsed), onClose: () => { CRSA = null; CRSQ = null; window.proMapRender?.(); }});
}
function crsEdHtml(d) {
  const r = d && d !== 'new' ? crsOn(d) : null, j = r ? daysBetween(TODAY, r.d) : 0; if (d !== 'new' && !r) return '<div class="empty" style="margin-top:14px">Cette course a été retirée.</div>';
  const go = (a, t, s) => `<button type="button" class="rowbtn" ${a}="${r.d}"><span><b>${t}</b><span class="meta">${s}</span></span>${ICON.chev}</button>`;
  return `<div class="crs crse">${r ? `<div class="crsh"><h2 class="num">${j > 0 ? 'J-' + j : j ? 'Passée' : 'Jour J'}</h2><p>${esc(cap(fmtDay(r.d)))}${r.but ? ' · ton grand objectif' : ''}</p></div>` : ''}${crsFitHtml()}${crsForm(r)}
    ${r ? `<div class="list" style="margin-top:16px">${j >= 2 ? go('data-prp', 'Préparer ma course', 'Ce qu\'il te reste à faire') : ''}${j >= 0 && typeof cmPane === 'function' ? go('data-cmenu', 'Mes repas de course', 'La veille et le jour même') : ''}${go('data-course', 'Ma journée de course', crsGet(r.d).h ? 'Série à ' + tfr(crsGet(r.d).h) : 'Heure de la série, sac')}</div>
      ${r.but ? '' : `<button type="button" class="linkbtn crsdel" data-crsdel="${r.d}">Retirer cette course</button>`}` : ''}</div>`;
}
// Une course qui change de semaine : ses blocs peuvent la suivre. Il voit le changement, puis il décide.
function crsFitHtml() {
  const q = CRSQ; if (!q) return ''; const m = k => new Date(k + 'T12:00').toLocaleDateString('fr-FR', {day: 'numeric', month: 'short'});
  if (q.ok) return `<div class="card crsq"><b>Tes blocs suivent ta course</b><div class="btnrow" style="margin-top:12px"><button type="button" class="btn ghost" data-crsfit="undo">Annuler</button><button type="button" class="btn" data-crsfit="end">C'est bon</button></div></div>`;
  return `<div class="card crsq"><b>Recaler tes blocs sur cette date ?</b><ul>${q.rows.map(x => `<li><span>${esc(seLab(x.n))}</span><em class="num">${m(x.a)} – ${m(x.b)}</em></li>`).join('')}</ul><p>Tes séances ne bougent pas : seuls les blocs changent.</p>
    <div class="btnrow" style="margin-top:12px"><button type="button" class="btn ghost" data-crsfit="no">Laisser</button><button type="button" class="btn" data-crsfit="yes">Recaler</button></div></div>`;
}
function crsTset(p) { S.tset = {...S.tset, ...p}; dbSet('settings/training', {...S.tset, updatedAt: new Date().toISOString()}).catch(() => {}); }
// Une course peut être écrite à trois endroits : ses jalons, son grand objectif, les dates de sa saison. On la change partout.
function crsSave(r, o) {
  const od = r?.d || '', nd = o.d, mv = od && od !== nd, se = S.tset?.season;
  const B = mv && se?.start ? proBlocks(se).filter(b => seType(b.name) === 'comp' && b.from <= od && od <= b.to)[0] : null, out = B && !(B.from <= nd && nd <= B.to);
  capMut(c => {
    const s = {d: nd, t: o.n, ev: o.ev, to: o.to, race: true};
    if (r?.i != null) c.steps = c.steps.map((x, j) => j === r.i ? {...x, ...s} : x); else if (!r?.but) c.steps = [...(c.steps || []), {...s, done: false}];
    if (r?.but) Object.assign(c, {date: nd, res: o.n, ev: o.ev}, o.to ? {to: o.to} : {});
  }, true);
  if (mv && se && (r.c1 || r.c2)) crsTset({season: {...se, ...(r.c1 ? {comp: nd} : {}), ...(r.c2 ? {comp2: nd} : {})}});
  crsPut(a => { if (mv && a.course?.[od]) { const {[od]: x, ...rest} = a.course; a.course = {...rest, [nd]: {...x, ...(rest[nd] || {})}}; } });
  // Les pages déjà ouvertes sur cette course la suivent à sa nouvelle date.
  if (mv) for (const v of P.stack) { if (v.crsed === od) v.crsed = nd; if (v.prp === od) v.prp = nd; if (v.crs === od) { v.crs = nd; v.render = () => crsHtml(nd); } }
  const f = out ? bsTry(() => seFit([], [], nd), null) : null; CRSQ = f?.changed ? {rows: f.rows, se: f.se} : null; return !!CRSQ;
}
function crsDel(r) {
  if (r.i != null) capMut(c => { c.steps = c.steps.filter((_, j) => j !== r.i); }, true);
  const se = S.tset?.season; if (se && (r.c1 || r.c2)) crsTset({season: {...se, ...(r.c1 ? {comp: ''} : {}), ...(r.c2 ? {comp2: ''} : {})}});
  crsPut(a => { a.crsno = {...(a.crsno || {}), [r.d]: 1}; });
}
// Training, un autre jour : la course a la même carte que les séances.
function crsCard(r) {
  const x = crsRes(r.d), g = crsGet(r.d);
  return `<article class="card"><span class="chiptag${x ? ' okt' : ''}">${x ? 'Courue' : 'Prévue'} · Course${g.h ? ' · ' + tfr(g.h) : ''}</span><button type="button" class="linkcard" data-course="${r.d}"><div class="bigname">${esc(r.n)}</div><p class="small muted">${esc(r.ev)}${x ? ' · ' + chr(+x.t) : r.to ? ' · objectif ' + chr(r.to) : ''}</p></button></article>`;
}

// Nutrition : la veille et le jour même, une ligne qui ouvre ses repas de course.
function crsFood(k) {
  const r = crsOn(k), v = r ? null : crsOn(addDays(k, 1)); if (!r && !v) return ''; const q = r || v, p = crsPlan(q.d), C = Math.round(menuTot(menuFor(k)).c);
  const [t, s] = v ? ['Demain, tu cours', `${fx(C)} g de glucides aujourd'hui, peu de fibres ce soir`] : p ? [`Course à ${tfr(crsGet(k).h)}`, `Dernier vrai repas à ${crsH(p.meal)}. Après, eau et compotes`] : ['Jour de course', 'Écris l\'heure de ta série : tes repas se placent tout seuls'];
  return `<button type="button" class="card xdue crsd" ${!r || p ? `data-cmenu="${q.d}"` : `data-course="${q.d}"`}><span><b>${t}</b><small>${s}</small></span>${ICON.chev}</button>`;
}

/* ---------- le planning : la veille et le jour J ----------
   La journée de course s'écrit dans le planning, étape par étape : déjeuner, dernier vrai repas, trajet, arrivée, échauffement, chambre
   d'appel, course, retour. Ce qui la gêne dans la journée type s'efface ; la veille reçoit son sac, et ses courses ou ses repas à préparer
   quand ils tombaient le jour de la course. */
function crsDay(k, L) { return crsEveDay(k, crsRaceDay(k, L)); }
function crsBusy(x) { return ['calme', 'mort'].includes(x.c); }
function crsLog(x, p) { return x.c === 'log' && /repas|courses?\b/i.test(x.n) && tmin(x.a) < p.end + 45 + p.tr; }
// Le premier moment libre après « from », assez long : rien, ou seulement du temps calme.
function crsGap(L, from, len, end = 1440) {
  const X = L.filter(x => !crsBusy(x)).map(x => [tmin(x.a), tmin(x.b) || 1440]).sort((p, q) => p[0] - q[0]); let t = from;
  for (const [a, b] of X) { if (b <= t) continue; if (a - t >= len) break; t = Math.max(t, b); } return t + len <= end ? t : null;
}
function crsEveBed(L, d) {
  const X = [...L].sort((x, y) => x.a.localeCompare(y.a)), S0 = X.find(x => x.c === 'sommeil' && tmin(x.a) >= 1200); if (!S0) return L;
  const u = tmin(S0.a), bed = crsBedAt(d, u), off = u - bed; if (off < 10) return L;
  const sp = X.find(x => x.c === 'alim' && plMeal(x) === 'dinner'), from = sp ? tmin(sp.a) : u;
  const s = Math.max(from - off, ...X.filter(x => tmin(x.a) < from && x.c !== 'sommeil' && !crsBusy(x)).map(x => tmin(x.b))), out = []; let t = s;
  for (const x of X) {
    const a = tmin(x.a), b = tmin(x.b) || 1440;
    if (x === S0) out.push({...x, a: tstr(bed), oa: x.oa || x.a});
    else if (a >= from && x.c !== 'sommeil') { const a2 = Math.max(a - off, t), b2 = Math.min(bed, a2 + b - a); if (b2 > a2) { out.push({...x, a: tstr(a2), b: tstr(b2), oa: x.oa || x.a}); t = b2; } }
    else if (crsBusy(x) && b > s) { if (a < s - 5) out.push({...x, b: tstr(s), oa: x.oa || x.a}); }
    else out.push(x);
  }
  return out;
}
function crsEveDay(k, L) {
  const d = addDays(k, 1), p = crsOn(d) && crsPlan(d); if (!p) return L; let X = crsEveBed(L, d);
  const put = (a, u, n, c) => { if (a != null) X = planCut(X, [{a: tstr(a), b: tstr(a + u), n, c, course: d}]); };
  // Ses courses et ses repas de la semaine, prévus le jour de la course : la veille, à la même heure si elle est libre.
  for (const x of planRaw(d)) if (crsLog(x, p)) { const u = tmin(x.b) - tmin(x.a); put(crsGap(X, tmin(x.a), u, 1290) ?? crsGap(X, 540, u, 1290), u, x.n, 'log'); }
  const sp = X.filter(x => x.c === 'alim' && plMeal(x) === 'dinner').at(-1), bed = X.find(x => x.c === 'sommeil' && tmin(x.a) >= 1200); put(crsGap(X, sp ? tmin(sp.b) : 1080, 15, bed ? tmin(bed.a) : 1440) ?? crsGap(X, 1020, 15, 1440), 15, 'Prépare ton sac', 'course');
  return X;
}
function crsRaceDay(k, L) {
  const r = crsOn(k), p = r && crsPlan(k); if (!p) return L;
  const V = [], add = (a, u, n, c, ml) => { const b = Math.min(1440, a + u); if (b - a >= 5) V.push({a: tstr(a), b: tstr(b), n, c, course: k, ...(ml ? {ml} : {})}); }, T = p.L.filter(x => x.u);
  T.forEach((x, i) => add(x.t, Math.min(x.u, (T[i + 1]?.t ?? 1440) - x.t), x.pn || x.n, x.c || 'course', x.ml));
  const back = Math.min(1435, p.end + 45), hi = Math.min(1440, back + p.tr), hit = (x, a, b) => tmin(x.a) < b && (tmin(x.b) || 1440) > a; add(p.end + 15, 30, 'Retour au calme', 'course'); add(back, p.tr, 'Déplacement', 'dep');
  let out = [];
  for (const x of L) {
    const a = tmin(x.a), b = tmin(x.b) || 1440;
    if (x.c === 'sommeil' && a < 360) { out.push(b > p.lev ? {...x, b: tstr(p.lev), oa: x.oa || x.a} : x); continue; }
    if (x.c === 'alim' ? a < hi : crsBusy(x) || x.c === 'sommeil' && a >= 1200 ? false : crsLog(x, p) || ['muscu', 'athle'].includes(x.c) || hit(x, p.dep, hi) || V.some(v => hit(x, tmin(v.a), tmin(v.b)))) continue;
    out.push(x);
  }
  // Les trajets d'une séance qui n'a pas lieu s'en vont avec elle.
  out = out.filter(x => x.c !== 'dep' || out.some(y => !crsBusy(y) && !['dep', 'sommeil', 'alim'].includes(y.c) && (y.a === x.b || y.b === x.a)));
  // Après la course, ce qu'il n'a pas encore mangé : un vrai dîner s'il courait le matin, une collation si le souper est loin, un souper s'il rentre tard.
  const M = out.filter(x => x.c === 'alim'), has = m => M.some(x => plMeal(x) === m), on = (t, u) => { out = out.filter(x => crsBusy(x) || x.c === 'sommeil' || !hit(x, t, t + u)); return t; };
  if (!p.two && !has('lunch') && hi < 960) { add(on(hi, 30), 30, 'Dîner', 'alim', 'lunch'); const i = out.findIndex(x => x.c === 'alim' && plMeal(x) === 'snack' && tmin(x.a) < hi + 100); if (i >= 0) out.splice(i, 1); }
  else if (p.two && p.meal < 900 && !has('snack') && hi < 1110) add(on(hi, 20), 20, 'Collation', 'alim', 'snack');
  if (!has('dinner')) { const t = on(Math.max(hi, 1170), 30); if (t + 30 < 1440) { add(t, 30, 'Souper', 'alim', 'dinner'); out = out.map(x => x.c === 'sommeil' && tmin(x.a) >= 1200 && tmin(x.a) < t + 60 ? {...x, a: tstr(Math.min(1435, t + 60)), oa: x.oa || x.a} : x); } }
  return planCut(out, V);
}

/* ---------- les gestes ---------- */
document.addEventListener('click', e => {
  let b; const at = q => (b = e.target.closest?.(q)), top = P.stack.at(-1), d = top?.crs;
  if (e.target.closest?.('input,select,textarea,label.crs1')) return;
  if (at('[data-crslist]')) { crsList(); return; }
  if (at('[data-crsbr]')) { mpOpen(); MPV = {k: 'breath', id: b.dataset.crsbr, on: false}; paneRender(); return; }
  if (at('[data-crsim]')) { mpOpen(); MPV = {k: 'img', id: b.dataset.crsim, on: false, i: 0}; paneRender(); return; }
  if (at('[data-crssac]')) { document.getElementById('crs-sac')?.scrollIntoView({behavior: 'smooth', block: 'start'}); return; }
  if (at('[data-crsone]')) { e.preventDefault(); e.stopPropagation(); crsEdPane(b.dataset.crsone); return; }
  if (at('[data-crsfit]')) { const v = b.dataset.crsfit, q = CRSQ; if (!q) return; if (v === 'yes') { q.old = S.tset.season; crsTset({seasonOld: q.old, season: q.se}); q.ok = 1; } else if (v === 'undo') { crsTset({season: q.old}); q.ok = 0; } else CRSQ = null; paneRender(); window.proMapRender?.(); return; }
  if (at('[data-crsnof]')) { crsSet(d, {h2: ''}); return; }
  if (at('[data-crsed]')) { const k = b.dataset.crsed; CRSE = CRSE === k ? null : k; CRSA = null; crsDraw(); return; }
  if (at('[data-crssh]')) { const [k, v] = b.dataset.crssh.split('|'); SP4C = null; EQPC = null; crsSet(k, {sh: v || null}); oneHap?.(8); return; }
  if (at('[data-crsst]')) { const [k, n] = b.dataset.crsst.split('.'), g = crsGet(d); crsSet(d, {[k]: clamp(g[k] + +n, k === 'ca' ? 5 : 0, k === 'ca' ? 60 : 480)}); oneHap?.(8); return; }
  if (at('[data-crslate]')) { const g = crsGet(d), n = +b.dataset.crslate, mv = h => /^\d\d:\d\d$/.test(h || '') ? tstr(clamp(tmin(h) + n, 0, 1435)) : h; crsSet(d, crsPos(d).now < tmin(g.h) ? {h: mv(g.h), h2: mv(g.h2)} : {h2: mv(g.h2)}); oneHap?.(8); return; }
  if (at('[data-crsok]')) { const g = crsGet(d), x = crsBag()[+b.dataset.crsok], ok = {...(g.ok || {})}; if (ok[x]) delete ok[x]; else ok[x] = 1; crsSet(d, {ok}); oneHap?.(8); return; }
  if (at('[data-crsbagx]')) { const i = +b.dataset.crsbagx; crsPut(a => { a.crsbag = crsBag().filter((_, j) => j !== i); }); crsDraw(); return; }
  if (at('[data-crsbaga]')) { const v = $('[data-crsbagn]')?.value.trim(); if (!v) return; crsPut(a => { a.crsbag = [...crsBag(), v]; }); crsDraw(); return; }
  if (at('[data-crshno]')) { const k = b.dataset.crshno; crsPut(a => { a.crsno = {...(a.crsno || {}), [k]: 1}; }); crsDraw(); return; }
  if (at('[data-crshok]')) { const [k, n] = b.dataset.crshok.split('|'); if (!k) { crsEdPane('', {n, d: '', ev: '60 m', to: ''}); return; }
    crsSave(null, {n, d: k, ev: '60 m', to: null}); crsDraw(); toast('Course ajoutée'); return; }
  if (at('[data-crsok1]')) { const od = b.dataset.crsok1, v = q => $(`[data-crsa="${q}"]`)?.value.trim() || '', nd = v('d'); if (!/^\d{4}-\d\d-\d\d$/.test(nd)) { toast('Choisis la date'); return; }
    const ask = crsSave(od ? crsOn(od) : null, {n: v('n') || 'Course', d: nd, ev: v('ev') || '60 m', to: parseFloat(v('to').replace(',', '.')) || null}); CRSA = null; oneHap?.(8); if (ask) { paneRender(); $('#pane-scroll')?.scrollTo({top: 0, behavior: 'smooth'}); } else panePop(); renderMod(true); window.proMapRender?.(); toast(od ? 'Course modifiée' : 'Course ajoutée'); return; }
  if (at('[data-crsdel]')) { const r = crsOn(b.dataset.crsdel); if (!r || !confirm('Retirer cette course ?')) return; crsDel(r); panePop(); renderMod(true); window.proMapRender?.(); toast('Course retirée'); return; }
  if (at('[data-crspb]')) { const t = +b.dataset.crspb, r = crsOn(d), k = 'pb' + parseInt(r.ev), sp = {...(S.profile?.sprinter || {}), [k]: String(t.toFixed(2)), [k + 'Date']: d};
    if (r.ev === (S.app?.cap?.ev || '60 m')) capMut(c => { c.pb = t; }, true); S.profile = {...(S.profile || {}), sprinter: sp}; dbSet('profile/main', S.profile).catch(() => {}); crsDraw(); toast('Nouveau record : ' + chr(t)); return; }
  if (at('[data-crssave]')) { const v = q => $(`[data-crsr="${q}"]`)?.value.trim() || '', t = Math.round(parseFloat(v('t').replace(',', '.')) * 100) / 100, r = crsOn(d), rd = crsRd(d); if (!(t > 5 && t < 60)) { toast('Écris ton chrono, ex. 7,45'); return; }
    capMut(c => { c.chronos = [...(c.chronos || []).filter(x => !(x.d === d && x.crs && (x.rd || 's') === rd)), {d, t, w: r.n + (rd === 'f' ? ', finale' : ''), ev: r.ev, crs: true, ...(rd === 'f' ? {rd} : {})}]; if (r.i != null && c.steps?.[r.i]) c.steps = c.steps.map((s, j) => j === r.i ? {...s, done: true} : s); }, true);
    if (v('ok') || v('ch') || v('mot')) { const m = mpGet(); crsPut(a => { a.mprep = {...m, deb: [...m.deb.filter(x => x.d !== d), {d, ev: `${r.n}, ${r.ev}, ${chr(t)}`, ok: v('ok'), ch: v('ch'), mot: v('mot')}]}; }); }
    CRSE = null; crsDraw(); $('#pane-scroll')?.scrollTo(0, 0); toast('Course gardée'); return; }
  if (at('[data-course]')) { if (at('[data-bilan]')) return; e.preventDefault(); crsPane(e.target.closest('[data-course]').dataset.course); }
});
document.addEventListener('change', e => { const t = e.target, k = t.dataset?.crsh; if (!k) return; const d = t.dataset.crsd || P.stack.at(-1)?.crs; if (d) crsSet(d, {[k]: t.value || ''}); });
document.addEventListener('input', e => { const t = e.target; if (t.matches?.('[data-crsw]')) crsSet(P.stack.at(-1).crs, {w: t.value}, true); else if (t.dataset?.crsa && CRSA) CRSA[t.dataset.crsa] = t.value; });
// Le compte à rebours suit l'horloge (jamais pendant qu'il écrit).
setInterval(() => {
  if (document.hidden || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '')) return; const v = P.stack.at(-1), r = crsOn(TODAY); if (!r) return;
  const p = crsPos(TODAY), s = p ? p.now + '|' + p.i : ''; if (!s || s === CRSTXT) return; CRSTXT = s;
  if (v?.crs === TODAY) { const y = $('#pane-scroll').scrollTop; paneRender(); $('#pane-scroll').scrollTop = y; }
}, 15000);
