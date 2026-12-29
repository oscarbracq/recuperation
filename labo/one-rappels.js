/* ================= « À ne pas oublier » (v241, décembre 2026) =================
   Oscar, le 25 décembre : « une sorte de bulle de message, en dessous du bilan, avec les choses […] qu'il faut que je sache dans la
   journée, comme ça quand j'ouvre l'appli, je vois directement […] par exemple que les SP4 il faut que je les mette dans mon sac […]
   s'il y a automate qui s'est déconnecté ».
   · Seulement ce qu'il pourrait oublier aujourd'hui, ou une page à aller voir (26 décembre : « des choses à ne pas oublier ou à faire […]
     parce que des fois je vais pas aller dans tous les onglets […] pour être plus calé pour la course »). Rien à dire : pas de bulle. Trois lignes au plus sur l'accueil, le reste à un toucher.
   · Toucher une ligne ouvre le bon endroit. Toucher le rond : c'est fait, la ligne s'en va (settings/app.rapok[id] = jusqu'à quel jour).
   · Jamais ce que son planning ou son questionnaire montre déjà (« tu as une séance à 18 h », « dors bien »).
   Tout est en « function » et en « var » : l'accueil s'affiche avant la fin du chargement de ce fichier. */
var RAP = {sig: ''};
var RAP_IC = {
  shoe: '<path d="M3 15.500V9.500c2 1.500 4 1.500 5.500-.500l2 1.500c1.500 2.500 4 3.800 7.500 4.200 2 .200 3 1.300 3 3H4.500A1.500 1.500 0 0 1 3 16.200zM6 18v2M10 18v2M14 18v2"/>',
  bike: '<circle cx="6" cy="15.500" r="3.700"/><circle cx="18" cy="15.500" r="3.700"/><path d="M6 15.500 9.500 8.500h5.500l3 7M9.500 8.500l3 7H6M8 6h3M15 8.500 14 6h2.500"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="2.500"/><path d="M11 17.500h2"/>',
  watch: '<rect x="6.500" y="6.500" width="11" height="11" rx="3"/><path d="M9 6.500 9.600 3h4.800l.600 3.500M9 17.500l.600 3.500h4.800l.600-3.500M12 10v2.300l1.500 1"/>',
  scale: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.500 9.500a5 5 0 0 1 7 0L13.700 12h-3.400z"/>',
  ask: '<path d="M20 12a7.500 7.500 0 0 1-11 6.600L4.500 20l1.300-4A7.500 7.500 0 1 1 20 12z"/><path d="M10.300 10.200a1.900 1.900 0 1 1 2.600 1.900c-.600.300-.900.700-.900 1.300M12 15.600v.100"/>',
  film: '<rect x="3" y="6.500" width="12.500" height="11" rx="2.500"/><path d="m15.500 11 5-3v8l-5-3z"/>',
  flag: '<path d="M6 21V4M6 5c4-2 7 2 12 0v8c-5 2-8-2-12 0"/>',
  cal: '<rect x="4" y="5.500" width="16" height="14.500" rx="3"/><path d="M4 10h16M8.500 3.500v4M15.500 3.500v4"/>',
  time: '<circle cx="12" cy="13.500" r="7"/><path d="M12 10v3.500l2.300 1.500M10 3h4"/>',
  test: '<path d="M4.500 17a8 8 0 1 1 15 0M12 14l3.500-4.500"/><circle cx="12" cy="14" r="1.400"/>',
  food: '<path d="M4.500 11.500h15a7.500 7.500 0 0 1-4.500 6.900V20H9v-1.600a7.500 7.500 0 0 1-4.500-6.900zM9 8.500c0-1.500 1.200-1.500 1.200-3M13 8.500c0-1.500 1.200-1.500 1.200-3"/>',
  mind: '<path d="M12 20s-7.500-4.300-7.500-10A4.300 4.300 0 0 1 12 7.300 4.300 4.300 0 0 1 19.500 10c0 5.700-7.500 10-7.500 10z"/>'};
function rapSvg(n) { return `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${RAP_IC?.[n] || ''}</svg>`; }

/* ---------- ce qu'il ne faut pas oublier ---------- */
// L'heure d'une séance d'aujourd'hui, en mots : « ce soir », « à 14 h ».
function rapAt(kd) { const b = bsTry(() => dayPlan(TODAY).find(x => x.c === (kd === 'gym' ? 'muscu' : 'athle')), null), m = b ? tmin(b.a) : kd === 'gym' ? 600 : 1095; return m >= 17 * 60 ? 'ce soir' : m < 12 * 60 ? 'ce matin' : 'à ' + Math.floor(m / 60) + ' h'; }
function rapSes(kd) { const p = planForK(TODAY, kd); return p && !kindDone(TODAY, kd) && !kindSkip(TODAY, kd) && ['before', 'now'].includes(sessWhen(TODAY, kd).st) ? p : null; }
// Les jours fériés français : la salle ferme ou change d'horaires.
function rapFerie(k) {
  const y = +k.slice(0, 4), a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114, P = `${y}-${String(Math.floor(n / 31)).padStart(2, '0')}-${String(n % 31 + 1).padStart(2, '0')}`;
  const F = {'01-01': 'Jour de l\'An', '05-01': '1er mai', '05-08': '8 mai', '07-14': '14 juillet', '08-15': '15 août', '11-01': 'Toussaint', '11-11': '11 novembre', '12-25': 'Noël'}; return F[k.slice(5)] || {[addDays(P, 1)]: 'Lundi de Pâques', [addDays(P, 39)]: 'Ascension', [addDays(P, 50)]: 'Lundi de Pentecôte'}[k] || '';
}
function rapList() {
  const out = [], add = (id, w, ic, t, s, o) => out.push({id, w, ic, t, s, days: 1, ...o}), h = new Date().getHours(), H = bsTry, dt = k => fmtMemo('bs', k, {day: 'numeric', month: 'short'});
  const trk = H(() => rapSes('track'), null), gym = H(() => rapSes('gym'), null);
  // 1. Une séance commencée et jamais terminée.
  H(() => { const L = S.live; if (!L || L.fill) return; const min = (Date.now() - new Date(L.start)) / 6e4; if (L.date < TODAY || min > 300) add('live', 12, 'time', 'Termine ta séance', `${L.name}, commencée ${L.date < TODAY ? bsDay(L.date) : 'à ' + new Date(L.start).toTimeString().slice(0, 5).replace(':', ' h ')}`, {go: 'live'}); });
  // 2. La paire de course dans le sac, le jour où elle sert.
  H(() => { if (!trk || !sp4Of(sesOf(trk, verOf('track')), TODAY).on) return; add('sac', 11, 'shoe', `${typeof raceShoe === 'function' ? raceShoe() : 'SP4'} dans ton sac`, `${sp4Nm(trk.name)}, ${rapAt('track')}`, {go: 'plan:' + trk.id}); });
  // 3. Ce qui ne se remplit plus tout seul.
  H(() => { for (const o of offList()) { const pc = o.app && isPC(); add('off-' + o.n, 10, o.app ? 'phone' : o.n === 'Withings' ? 'scale' : 'watch', o.app ? 'Relance Automate' : 'Reconnecte ' + o.n, cap(o.txt.replace(/^temps d'écran arrêté/, 'arrêté').replace(/arrêté aujourd'hui à/, 'arrêté depuis').replace(/arrêté hier à/, 'arrêté depuis hier,').replace(/^arrêté (\p{L}+) à/u, 'arrêté depuis $1,').replace(/\b0(\d) h/, '$1 h')) + (pc ? ' · sur ton téléphone' : ''), {u: pc ? '' : o.u, ext: !o.app}); } });
  // 4. Une question à poser à son coach : écrite dans la note de la séance du jour.
  H(() => { const n = (trk?.items || []).map(it => it.note || '').find(x => /demande[- ](?:lui|à|au)/i.test(x)); if (!n) return; const m = n.match(/([^.:!?]{4,60}?)\s*(?:pas écrite?s?|manque|à préciser)?(?:\s+par (?:le|ton) coach)?\s*:\s*demande/i); add('coach', 8, 'ask', 'Une question pour ton coach', `${m ? m[1].trim() : 'Dans la note de ta séance'}, ${rapAt('track')}`, {go: 'plan:' + trk.id}); });
  // 5. Un jour férié : la salle.
  H(() => { for (const [k, w] of h >= 12 ? [[TODAY, ''], [addDays(TODAY, 1), 'demain']] : [[TODAY, 'aujourd\'hui']]) { const f = rapFerie(k), p = f && planForK(k, 'gym'); if (!p || kindDone(k, 'gym') || k === TODAY && !gym || /maison/i.test(p.name)) continue; add('ferie', 7, 'cal', 'Vérifie les horaires de ta salle', `${f}, ${w || 'aujourd\'hui'}`, {go: 'plan:' + p.id}); break; } });
  // 6. Une course écrite par son coach, pas encore dans l'appli.
  H(() => { const x = crsHint().find(x => x.d && daysBetween(TODAY, x.d) <= 21 && daysBetween(TODAY, x.d) >= 0); if (x) add('crs-' + x.key, 6, 'flag', `${x.n}, le ${new Date(x.d + 'T12:00').toLocaleDateString('fr-FR', {day: 'numeric', month: 'long'})} ?`, 'Dis si tu la cours', {go: 'courses', days: 3}); });
  // 6 bis. Sa course : le jour même l'étape qui vient, la veille le sac et le souper, avant une seule chose à préparer (labo/one-prepa.js).
  H(() => { const r = crsNext(); if (!r) return; const j = daysBetween(TODAY, r.d), g = crsGet(r.d), go = {go: 'crs:' + r.d}, n = crsBag().filter(y => g.ok?.[y]).length, N = crsBag().length;
    if (j === 0) { const p = crsPos(r.d); if (!p) add('crs-h', 13, 'time', 'Écris l\'heure de ta série', 'Ta journée se remplit toute seule', go); else if (p.nx && !p.over) add('crs-s' + p.i, 13, 'flag', `${crsH(p.nx.t)} : ${p.nx.n.toLowerCase()}`, p.nx.s || r.n, go); return; }
    if (j === 1) { if (n < N) add('crs-sac', 13, 'flag', 'Prépare ton sac', `${n} sur ${N} prêts · ${r.n} demain`, go); const B = crsShop(r.d).filter(x => !x.ok).length; if (B) add('crs-buy', 12.7, 'food', 'Tes courses pour demain', `${B} chose${B > 1 ? 's' : ''} à acheter`, {go: 'prp:' + r.d + '|buy'}); if (!g.h) add('crs-h', 12.5, 'time', 'Écris l\'heure de ta série', 'Tes repas et ton trajet se placent tout seuls', go); const s = S.fset?.menuDated?.[TODAY] === 'crsV' && bsTry(() => cmEat(TODAY, 'dinner'), ''); if (s) add('crs-rep', 12, 'food', 'Ce soir, ton souper de veille', s, {go: 'cmenu:' + r.d}); return; }
    const R0 = prpRace(); if (!R0) return; const to = x => 'prp:' + r.d + '|' + x;
    if (j <= 9 && [0, 6].includes(dow(TODAY))) { const L = crsShop(r.d), m = L.filter(x => !x.ok && !x.eve).length; if (m) add('crs-buy', 11, 'food', 'Ta liste d\'avant-course', `${m} chose${m > 1 ? 's' : ''} à acheter`, {go: to('buy')}); }
    if (trk && ritTrk(TODAY)) { const n = ritDays().length; if (!S.app?.mprep?.rit?.days?.[TODAY]) add('rit', 8.5, 'mind', 'Ton rituel, avant la piste', `1 min 30, ${rapAt('track')}`, {go: n ? 'rit' : to('rit')}); }
    const x = prpNow(R0); if (!x || x.id === 'sp4' && out.some(y => y.id === 'sac')) return; add('prp-' + x.id, 6, 'flag', x.t, x.h || x.s, {go: to(x.id), days: x.id === 'insc' ? 7 : 2, ...(x.man ? {pr: `${r.d}|${x.id}`} : {})}); });
  // Le lendemain d'une course sans chrono noté.
  H(() => { const r = crsAll().filter(r => r.d < TODAY && r.d >= addDays(TODAY, -3)).at(-1); if (r && !crsRes(r.d)) add('crs-t', 12, 'flag', 'Note ton chrono', r.n, {go: 'crs:' + r.d}); });
  // 7. Une étape de sa reprise ou un rendez-vous daté d'aujourd'hui.
  H(() => { for (const m of S.profile?.milestones || []) if (!m.done && m.date === TODAY) add('ms-' + m.date, 6.5, 'cal', m.label, m.detail || 'Prévu aujourd\'hui', {go: 'profil'}); });
  // 8. Un test prévu dans la séance du jour, ou un départ à filmer (dernière vidéo de plus de 13 jours).
  H(() => { const P = xPlan(); if (P.race) return; const t = trk && P.trk?.k === TODAY && !P.trk.inPlan ? P.trk : gym && P.gym?.k === TODAY && !P.gym.inPlan ? P.gym : null; if (t) add('test-' + t.id, 5, 'test', t.n, `Test ${t.env === 'trk' ? 'dans' : 'au début de'} ta séance, ${rapAt(t.env === 'trk' ? 'track' : 'gym')}`, {attr: t.attr}); });
  H(() => { if (!trk || out.some(x => /film/i.test(x.t))) return; const b = flmBest(flmDay(TODAY), TODAY); if (!b) return; const v = TV.list().find(v => vKind(v) === 'run' && flmPh(v) === b.ph); if (v && daysBetween(v.d, TODAY) < 14) return; add('film', 4, 'film', 'À filmer : ' + b.lb.toLowerCase(), `${b.t}, ${rapAt('track')}`, {attr: `data-flblk="|${TODAY}|${esc(b.lb)}"`}); });
  // 9. Une paire au bout (l'usure : one-gear.js).
  H(() => { if (typeof gearWorn !== 'function') return; for (const g of gearWorn()) add('gear-' + g.id, 3.5, g.bike ? 'bike' : 'shoe', `${g.n} : ${g.bike ? 'révision à faire' : 'bientôt à changer'}`, g.s, {go: 'gear', days: 21}); });
  // 9 bis. Une sortie à vélo : lequel ? Cocher dit oui à celui que l'appli a choisi, toucher la ligne permet d'en changer (labo/one-gear.js).
  H(() => { if (typeof bikeAsk !== 'function') return; const r = bikeAsk()[0]; if (r) add('velo-' + r.id, 5.5, 'bike', `${eqpS(r.g)}, ${bsDay(r.k)} ?`, `${fx(r.km, 1)} km · coche si c'est lui`, {attr: `data-ride="${r.k}|${esc(r.id)}"`, bk: `${r.id}|${r.g.id}`}); });
  // 10. La balance, s'il se pèse d'habitude.
  H(() => { const L = [...Array(28)].map((_, i) => addDays(TODAY, -i)).filter(k => W(k, 'weight') != null); if (L.length < 4) return; const j = daysBetween(L[0], TODAY); if (j >= 4) add('poids', 3, 'scale', h < 10 ? 'Pèse-toi ce matin' : 'Pèse-toi demain matin', `Dernière pesée ${bsDay(L[0])}`, {go: 'met:weight'}); });
  // 11. Le bilan mental du mois, à la fin du mois.
  H(() => { if (+TODAY.slice(8) >= 25 && typeof mnDone === 'function' && !mnDone()) add('mental', 2, 'mind', 'Ton bilan mental du mois', 'Deux minutes', {go: 'mental', days: 7}); });
  const ok = S.app?.rapok || {}; return out.filter(x => !(ok[x.id] >= TODAY)).sort((a, b) => b.w - a.w);
}

/* ---------- à l'écran ---------- */
function rapRow(x) {
  const in_ = `<i class="rap-i">${rapSvg(x.ic)}</i><span><b>${esc(x.t)}</b><small>${esc(x.s)}</small></span>`;
  return `<li>${x.u ? `<a class="rap-m" href="${esc(x.u)}"${x.ext ? ' target="_blank" rel="noopener"' : ''}>${in_}</a>` : `<button type="button" class="rap-m"${x.attr ? ' ' + x.attr : x.go ? ` data-bsgo="${esc(x.go)}"` : ''}>${in_}</button>`}<button type="button" class="rap-o" data-rapok="${esc(x.id)}" data-rapd="${x.days}"${x.pr ? ` data-rappr="${esc(x.pr)}"` : ''}${x.bk ? ` data-rapbk="${esc(x.bk)}"` : ''} aria-label="C'est fait : ${esc(x.t)}">${TICK}</button></li>`;
}
function rapHome() {
  const L = bsTry(rapList, []); if (!L.length) return ''; const n = L.length > 3 ? 3 : L.length;
  return `<section class="rap" aria-label="À ne pas oublier"><div class="rap-h"><span class="eyebrow">À ne pas oublier</span>${L.length > n ? `<button type="button" data-rapall>+ ${L.length - n} ›</button>` : ''}</div><ul>${L.slice(0, n).map(rapRow).join('')}</ul></section>`;
}
function rapPane() { openPane({title: 'À ne pas oublier', render: () => { const L = bsTry(rapList, []); return L.length ? `<div class="rap in"><ul>${L.map(rapRow).join('')}</ul></div>` : '<p class="small muted" data-tip="1" style="margin-top:20px;text-align:center">Tout est fait.</p>'; }}); }
document.addEventListener('click', e => {
  if (e.target.closest?.('[data-rapall]')) { e.preventDefault(); e.stopPropagation(); rapPane(); return; }
  const b = e.target.closest?.('[data-rapok]'); if (!b) return; e.preventDefault(); e.stopPropagation(); if (b.classList.contains('ok')) return; try { oneHap(8); } catch (er) {}
  const li = b.closest('li'); b.classList.add('ok'); li.classList.add('ok'); const L = {}, old = S.app?.rapok || {}; for (const k in old) if (old[k] >= TODAY) L[k] = old[k]; L[b.dataset.rapok] = addDays(TODAY, (+b.dataset.rapd || 1) - 1);
  const [rd, ri] = (b.dataset.rappr || '').split('|'), cr = S.app?.course || {}; // Une étape de sa préparation cochée ici l'est aussi dans « Préparer ma course ».
  if (b.dataset.rapbk) { const j = b.dataset.rapbk.lastIndexOf('|'); bikeSet(b.dataset.rapbk.slice(0, j), b.dataset.rapbk.slice(j + 1)); }
  S.app = {...(S.app || {}), rapok: L, ...(ri ? {course: {...cr, [rd]: {...(cr[rd] || {}), pr: {...(cr[rd]?.pr || {}), [ri]: TODAY}}}} : {})}; dbSet('settings/app', {...S.app, updatedAt: new Date().toISOString()}).catch(() => {});
  setTimeout(() => { li.style.height = li.offsetHeight + 'px'; void li.offsetHeight; li.classList.add('bye'); setTimeout(() => { if (P.stack.length) paneRender(); renderMod(); hmFitNew(true); }, 260); }, 420);
}, true);
// L'heure tourne, Automate s'arrête : la bulle se met à jour toute seule, sans toucher au reste.
setInterval(() => { if (S.mod !== 'home' || document.hidden || P?.stack?.length || S.sheet) return; const s = bsTry(() => JSON.stringify(rapList().map(x => [x.id, x.t, x.s])), ''); if (RAP.sig && s !== RAP.sig) renderMod(); RAP.sig = s; }, 60000);
