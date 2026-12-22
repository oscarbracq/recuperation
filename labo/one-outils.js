/* ================= Les outils du téléphone (bêta, décembre 2026) =================
   Ce que mesurent les capteurs d'un téléphone, sans rien acheter : souplesse (inclinomètre), équilibre, fraîcheur (temps
   de vol à l'accéléromètre), métronome, jeux de réaction, eau perdue. La cellule photo et la position dans les blocs
   (caméra) sont dans labo/one-cellule.js.
   · Tout se fait les mains libres : une voix guide, un bip valide, l'écran montre un seul grand chiffre.
   · Chaque outil a une démonstration : sur un ordinateur (pas de capteur), une fausse main fait le test. Elle passe par
     le même calcul que le vrai test, mais n'enregistre jamais rien.
   · Les résultats vont dans settings/training.tests ({type: 'mob' | 'equi' | 'frais' | 'jeu' | 'sueur' | 'fly'}). */
const OT = {demo: false, lock: null};
const oPhone = () => /Android|iPhone|iPad/i.test(navigator.userAgent) && navigator.maxTouchPoints > 0;
// Écran allumé pendant un test. Si l'outil se ferme avant la réponse du téléphone, on relâche tout de suite.
async function oWake(on) { OT.want = on; try { if (on) { const l = await navigator.wakeLock?.request('screen'); if (OT.want) OT.lock = l; else l?.release(); } else { const l = OT.lock; OT.lock = null; await l?.release(); } } catch (e) {} }
function oBeep(f = 880, d = .12, vol = .5, at = 0) { try { const c = rcAudio(), o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .005); g.gain.setValueAtTime(vol, t + d - .02); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g).connect(c.destination); o.start(t); o.stop(t + d + .02); } catch (e) {} }
// La voix est coupée d'office (demande d'Oscar) : des bips suffisent. Un bouton la rallume, sur ce téléphone seulement.
const oVoix = () => { try { return localStorage.getItem('tnr-voix') === '1'; } catch (e) { return false; } };
function oSay(t) { if (!oVoix()) { if (/^(Terminé|Test terminé)/.test(t)) { oBeep(660, .12); oBeep(880, .12, .5, .16); oBeep(1180, .2, .5, .32); } else if (/Change de/.test(t)) { oBeep(520, .14); oBeep(520, .14, .5, .22); } return; } try { const u = new SpeechSynthesisUtterance(t), v = sayVoice(); u.lang = v?.lang || 'fr-FR'; if (v) u.voice = v; u.rate = 1.02; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {} }
const oHush = () => { try { speechSynthesis.cancel(); } catch (e) {} };
const oVib = p => { try { if (PREFS.haptic !== false) navigator.vibrate?.(p); } catch (e) {} };
const oMean = L => L.reduce((a, x) => a + x, 0) / (L.length || 1), oSd = L => { const m = oMean(L); return Math.sqrt(oMean(L.map(x => (x - m) ** 2))); }, oMed = L => { const s = [...L].sort((a, b) => a - b), n = s.length; return n ? (n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2) : null; };
const oSaveT = async (t, msg) => { if (OT.demo) { toast('Démonstration : rien n\'est enregistré'); return false; } if (!S.tsetReady) { toast('Tes données ne sont pas encore chargées : réessaie'); return false; } await saveTset({tests: [...tests(), {date: TODAY, ...t}]}); toast(msg || 'Enregistré'); oVib(12); return true; };
// Effacer une mesure ratée : le × de chaque historique. Sa place dans la liste, vérifiée avec son type et sa date.
const oX = h => `<button type="button" class="chip" data-otdel="${tests().indexOf(h)}|${h.type}|${h.date}" aria-label="Supprimer la mesure du ${esc(fmtShort(h.date))}">×</button>`;
async function oDel(v) { const [i, t, d] = v.split('|'), L = tests(), h = L[+i]; if (!h || h.type !== t || h.date !== d) return; await saveTset({tests: L.filter(x => x !== h)}); toast('Mesure supprimée'); }
// Une grande bague avec un chiffre au milieu. p : de 0 à 1.
const oRing = (id, txt, sub, p = 0) => `<div class="otring" id="${id}"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="90"/><circle cx="100" cy="100" r="90" class="p" pathLength="100" style="stroke-dasharray:${(p * 100).toFixed(1)} 100"/></svg><div><b>${txt}</b><span>${sub || ''}</span></div></div>`;
function oRingSet(id, txt, sub, p) { const e = document.getElementById(id); if (!e) return; const b = e.querySelector('b'), s = e.querySelector('span'); if (txt != null && b.textContent !== txt) b.textContent = txt; if (sub != null && s.textContent !== sub) s.textContent = sub; if (p != null) e.querySelector('.p').style.strokeDasharray = `${(Math.max(0, Math.min(1, p)) * 100).toFixed(1)} 100`; }
const oDemoTag = () => OT.demo ? '<p class="otdemo">Démonstration · rien n\'est enregistré</p>' : '';
// Les deux boutons du départ : pour de vrai, ou la démonstration quand il n'y a pas de capteur.
const oGo = (act, label, cant) => (act === 'mobgo' && oPhone() && !cant ? `<button type="button" class="btn otgo" data-mobgo="go">${label}</button>` : oGo0(act, label, cant)) + `<button type="button" class="chip ovx" data-ovoix aria-pressed="${oVoix()}">${oVoix() ? 'Voix allumée' : 'Voix coupée, bips seuls'}</button>`;
document.addEventListener('click', e => { if (!e.target.closest?.('[data-ovoix]')) return; try { localStorage.setItem('tnr-voix', oVoix() ? '0' : '1'); } catch (er) {} oHush(); paneRender(); });
const oGo0 = (act, label, cant) => cant || !oPhone() ? `<p class="xnote">Cet outil se sert des capteurs de ton téléphone.</p><button type="button" class="btn" data-${act}="demo">Voir la démonstration</button>${cant ? '' : `<button type="button" class="btn ghost" style="margin-top:8px" data-${act}="go">${label}</button>`}` : `<button type="button" class="btn otgo" data-${act}="go">${label}</button><button type="button" class="btn ghost" style="margin-top:8px" data-${act}="demo">Voir la démonstration</button>`;

/* ---------- le capteur de mouvement : 60 mesures par seconde, avec la gravité ---------- */
const MO = {on: false, n: 0, h: null, demo: null, sg: /iPhone|iPad/i.test(navigator.userAgent) ? -1 : 1};   // sg : un iPhone compte la gravité à l'envers
function moStop() { MO.on = false; clearInterval(MO.demo); MO.demo = null; if (MO.h) removeEventListener('devicemotion', MO.h); MO.h = null; }
// fn(t en ms, x, y, z en m/s²). Rend 'ok', 'none' (pas de capteur) ou 'no' (refusé). Avec sig, une fausse main rejoue le geste.
async function moStart(fn, sig) {
  moStop(); MO.on = true; MO.n = 0;
  if (sig) { const t0 = performance.now(); let k = 0; MO.demo = setInterval(() => { const t = (performance.now() - t0) / 1000; if (t - k / 60 > 1) k = Math.floor(t * 60) - 2; while (MO.on && k / 60 <= t) { fn(t0 + k * 1000 / 60, ...sig(k / 60)); k++; } }, 15); return 'ok'; }
  try { const R = window.DeviceMotionEvent?.requestPermission; if (R && (await R.call(DeviceMotionEvent)) !== 'granted') { moStop(); return 'no'; } } catch (e) { moStop(); return 'no'; }
  MO.h = e => { const a = e.accelerationIncludingGravity; if (!MO.on || !a || a.x == null) return; MO.n++; fn(e.timeStamp, a.x * MO.sg, a.y * MO.sg, a.z * MO.sg); };
  addEventListener('devicemotion', MO.h);
  await new Promise(r => setTimeout(r, 800)); if (!MO.on) return 'off';
  if (!MO.n) { moStop(); return 'none'; } return 'ok';
}
const moFail = r => toast(r === 'no' ? 'Capteur refusé : autorise le mouvement pour ce site' : 'Pas de capteur ici : ouvre la bêta sur ton téléphone', 4200);

/* ================= SOUPLESSE : le téléphone posé sur l'os devient un inclinomètre =================
   Cheville, genou vers le mur : très fiable avec un inclinomètre (accord 0,96 à 0,97 ; un changement compte à partir de 4° ;
   moyenne 39° : Konor 2012, 20 personnes). Ischios, jambe tendue levée, et rotation de hanche : repères usuels, on regarde
   surtout l'écart gauche / droite. Hanche, test de Thomas : la cuisse descend au moins à l'horizontale (0°) ; peu fiable si
   le bas du dos se creuse, d'où « dos plaqué ». Le 10° de la zone verte est une marge choisie par nous, pas une norme. */
const oDeg = r => r * 180 / Math.PI;
const MOB_T = {
  chev: {n: 'Cheville', h: 'Genou vers le mur', z: 15, ok: 38, lo: 33, max: 55, gap: 5, min: 15, tries: 3, ang: (x, y) => oDeg(Math.acos(Math.min(1, Math.abs(y)))), inv: a => [0, Math.cos(a), Math.sin(a)], do: 'Avance le genou, talon collé au sol.', L: ['Téléphone à plat sur le tibia, dans l\'axe.', 'Avance le genou le plus loin possible.', 'Talon au sol. Tiens 2 secondes.'], ex: 'genou vers le mur, 3 × 45 s par jour', what: 'la cheville'},
  isch: {n: 'Ischios', h: 'Jambe tendue levée', z: 40, ok: 80, lo: 70, max: 110, gap: 8, min: 30, tries: 3, ang: (x, y, z) => oDeg(Math.atan2(Math.abs(y), Math.sign(z || 1) * Math.hypot(x, z))), inv: a => [0, Math.sin(a), Math.cos(a)], do: 'Lève la jambe tendue, l\'autre reste au sol.', L: ['Allongé sur le dos, téléphone sur le tibia.', 'Lève la jambe, genou bien tendu.', 'L\'autre jambe reste au sol. Tiens 2 secondes.'], ex: 'jambe tendue levée, 3 × 30 s', what: 'l\'arrière de la cuisse'},
  hanche: {n: 'Avant de la hanche', h: 'La cuisse qui pend', z: -20, ok: 10, lo: 0, max: 30, gap: 5, min: -45, tries: 1, wait: 7, ang: (x, y) => oDeg(Math.asin(Math.max(-1, Math.min(1, -y)))), inv: a => [0, -Math.sin(a), Math.cos(a)], do: 'Laisse pendre la cuisse, relâche tout.', L: ['Allongé au bord d\'une table, dos plaqué, un genou serré contre toi.', 'L\'autre cuisse pend. Téléphone dessus, haut vers le genou.', 'Relâche tout. Tiens 2 secondes.'], ex: 'fente basse, bassin rentré, 3 × 45 s', what: 'l\'avant de la hanche'},
  rot: {n: 'Rotation de hanche', h: 'Assis, le pied part dehors', z: 10, ok: 35, lo: 28, max: 60, gap: 8, min: 10, tries: 3, ang: (x, y) => oDeg(Math.acos(Math.min(1, Math.abs(y)))), inv: a => [Math.sin(a), Math.cos(a), 0], do: 'Écarte le pied vers l\'extérieur, le genou ne bouge pas.', L: ['Assis, jambes pendantes, téléphone sur le tibia.', 'Le pied part vers l\'extérieur.', 'La cuisse ne bouge pas. Tiens 2 secondes.'], ex: 'assis en 90-90, 3 × 45 s', what: 'la rotation de hanche'},
  epl: {n: 'Épaule levée', h: 'Allongé, bras derrière la tête', z: 120, ok: 170, lo: 155, max: 185, gap: 8, min: 90, tries: 3, ang: (x, y, z) => oDeg(Math.atan2(Math.abs(y), Math.sign(z || 1) * Math.hypot(x, z))), inv: a => [0, Math.sin(a), Math.cos(a)], do: 'Bras tendu, monte-le derrière la tête.', L: ['Allongé sur le dos, genoux pliés, bas du dos au sol.', 'Téléphone à plat sur le dessus du bras, écran vers toi.', 'Monte le bras tendu derrière la tête. Tiens 2 secondes.'], ex: 'à genoux, mains sur un banc, 3 × 45 s', what: 'l\'épaule'},
  epi: {n: 'Rotation d\'épaule', h: 'Allongé, la main descend', z: 20, ok: 60, lo: 45, max: 95, gap: 10, min: 10, tries: 3, ang: (x, y) => oDeg(Math.acos(Math.min(1, Math.abs(y)))), inv: a => [Math.sin(a), Math.cos(a), 0], do: 'Descends la main vers les pieds, l\'épaule reste au sol.', L: ['Allongé sur le dos, bras écarté, coude plié, main vers le plafond.', 'Téléphone à plat le long de l\'avant-bras.', 'La main descend vers les pieds, épaule au sol. Tiens 2 secondes.'], ex: 'étirement du dormeur, 3 × 30 s', what: 'l\'épaule'}
};
function mobName(k) { return MOB_T[k]?.n || ''; }
const MOB_SVG = {
  chev: '<path d="M138 12v88M14 100h132" class="g"/><circle cx="84" cy="18" r="8"/><path d="M85 27 88 56M88 56l38 6M126 62 104 97M104 97h20M88 56 64 76 44 97M44 97H28"/><path d="M104 97V58" class="a"/><path d="M104 72a25 25 0 0 1 13 4" class="a"/><rect x="108.500" y="69" width="9" height="19" rx="2.500" transform="rotate(32 113 78.500)" class="ph"/>',
  isch: '<path d="M10 98h140" class="g"/><circle cx="24" cy="86" r="8"/><path d="M33 88h42M75 88h66M75 88l14-34 13-34M102 20l9 3"/><path d="M75 88h30" class="a"/><path d="M103 88a28 28 0 0 0-17-26" class="a"/><rect x="91" y="26" width="9" height="19" rx="2.500" transform="rotate(21 95.500 35.500)" class="ph"/>',
  hanche: '<path d="M12 64h76M22 64v36M80 64v36" class="g"/><circle cx="24" cy="50" r="8"/><path d="M33 53h50M83 53 66 26 86 36M83 53l36 14 4 32M123 99h12"/><path d="M83 53h38" class="a"/><path d="M111 53a28 28 0 0 1-2 10" class="a"/><rect x="96.500" y="46.500" width="9" height="19" rx="2.500" transform="rotate(-69 101 56)" class="ph"/>',
  rot: '<path d="M34 40h92" class="g"/><path d="M62 16h36M66 16v26M94 16v26M66 42v50M66 92H56M94 42l26 46M120 88l10-3"/><path d="M94 42v44" class="a"/><path d="M94 76a34 34 0 0 0 17-5" class="a"/><rect x="102" y="55" width="9" height="19" rx="2.500" transform="rotate(-29 106.500 64.500)" class="ph"/>',
  epl: '<path d="M10 98h140" class="g"/><circle cx="58" cy="86" r="8"/><path d="M68 90h42M110 90l16-26 14 32M70 86 46 64 24 52"/><path d="M70 86h34" class="a"/><path d="M98 84a30 30 0 0 0-46-18" class="a"/><rect x="42" y="50" width="9" height="19" rx="2.500" transform="rotate(-55 46.500 59.500)" class="ph"/>',
  epi: '<path d="M10 98h140" class="g"/><circle cx="30" cy="86" r="8"/><path d="M40 90h62M102 90l16-26 14 32M50 88 62 88M62 88l26-32"/><path d="M62 88V44" class="a"/><path d="M62 54a34 34 0 0 1 20 8" class="a"/><rect x="75" y="58" width="9" height="19" rx="2.500" transform="rotate(39 79.500 67.500)" class="ph"/>'
};
const MOB = {k: null, phase: 'list', side: 'G', res: {G: [], D: []}, a: null, g: null, s0: 0, ref: null, t: 0};
const mobAvg = s => MOB.res[s].length ? Math.round(oMean(MOB.res[s])) : null;
function mobAsk(T, G, D) {
  const d = Math.abs(G - D), w = G < D ? 'gauche' : 'droit', m = Math.min(G, D);
  return m < T.lo && d < T.gap ? `Des deux côtés, c'est raide. À faire : ${T.ex}.` : d >= T.gap ? `${d}° d'écart : le côté ${w} est plus raide. À faire de ce côté : ${T.ex}.` : m < T.ok ? `Correct et équilibré. Pour gagner encore : ${T.ex}.` : 'Souple et équilibré. Rien à corriger.';
}
// Une barre graduée : la bonne zone en vert, G et D posés dessus.
function mobGauge(T, G, D) { const lo = Math.min(0, T.lo - 10), X = v => (Math.max(lo, Math.min(T.max, v)) - lo) / (T.max - lo) * 100;
  return `<div class="otgauge"><i style="left:${X(T.ok)}%;right:0"></i>${[['G', G], ['D', D]].filter(x => x[1] != null).map(([s, v]) => `<b class="${s}" style="left:${X(v)}%">${s}</b>`).join('')}<small style="left:${X(T.ok)}%">${T.ok}°</small></div>`; }
function mobPane() {
  Object.assign(MOB, {k: null, phase: 'list'}); OT.demo = false;
  openPane({title: 'Souplesse', onClose: () => { moStop(); oHush(); oWake(false); }, render: mobHtml});
}
function mobHtml() {
  const T = MOB_T[MOB.k];
  if (!T) return `<div class="mobl">${Object.entries(MOB_T).map(([k, t]) => { const l = xLastT('mob', x => x.k === k); return `<button type="button" class="card" data-mob="${k}"><svg viewBox="0 0 160 110" class="otfig" aria-hidden="true">${MOB_SVG[k]}</svg><span><b>${esc(t.n)}</b><small>${l ? `G ${fx(l.G)}° · D ${fx(l.D)}° · ${esc(xAgo(l.date))}` : esc(t.h)}</small></span></button>`; }).join('')}</div>`;
  if (MOB.phase === 'ready') { const H = tests().filter(t => t.type === 'mob' && t.k === MOB.k).sort((a, b) => b.date.localeCompare(a.date));
    return `${mobClip(MOB.k)}
      ${oGo('mobgo', 'Commencer', MOB.cant)}
      ${H.length ? `<div class="sec-label">Mes mesures</div><div class="list">${H.slice(0, 8).map(h => `<div class="row xhist"><span class="l">${esc(cap(fmtShort(h.date)))}</span><b class="num">G ${fx(h.G)}° · D ${fx(h.D)}°</b>${oX(h)}</div>`).join('')}</div>` : ''}`; }
  if (MOB.phase === 'done') { const G = mobAvg('G'), D = mobAvg('D');
    return `<div class="card otcard">${oDemoTag()}<div class="xtwo"><div><b>${G}°</b><span>gauche</span></div><div><b>${D}°</b><span>droite</span></div></div>${mobGauge(T, G, D)}<p class="otsay">${esc(mobAsk(T, G, D))}</p></div>
      ${MBF.on ? `<button type="button" class="btn" data-mbnext>${MBF.i + 1 < MOB_ALL.length ? 'Mouvement suivant' : 'Voir mon résultat'}</button>` : `<button type="button" class="btn" data-mobsave ${OT.demo ? 'disabled' : ''}>Enregistrer</button>`}<button type="button" class="btn ghost" style="margin-top:8px" data-mob="${MOB.k}">Refaire</button>`; }
  const n = MOB.res[MOB.side].length;
  return `<div class="card otcard run">${oDemoTag()}<p class="otside">${MOB.side === 'G' ? 'Gauche' : 'Droite'}</p>${oRing('mobr', '–', esc(T.n.toLowerCase()))}<p class="otmsg" id="mobm">${esc(MOB.msg || '')}</p><div class="otdots">${[...Array(T.tries)].map((_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div></div>
    <button type="button" class="btn ghost" data-mobstop>Arrêter</button>`;
}
const mobMsg = (m, say) => { MOB.msg = m; const e = document.getElementById('mobm'); if (e) e.textContent = m; if (say) oSay(say); };
async function mobStart(demo) {
  const T = MOB_T[MOB.k]; OT.demo = demo; rcAudio(); Object.assign(MOB, {phase: 'wait', side: 'G', res: {G: [], D: []}, a: null, g: null, s0: 0, ref: null, cant: false, t0: performance.now(), until: performance.now() + (demo ? 1200 : (T.wait || 4) * 1000)});
  paneRender(); $('#pane-scroll').scrollTop = 0; mobMsg('Installe-toi…', `Côté gauche. ${T.do}`); oWake(true);
  // La fausse main : elle va jusqu'à l'angle, tient, relâche ; le côté droit est un peu plus raide.
  let q = 4; const aim = {chev: [42, 36], isch: [84, 78], hanche: [12, 5], rot: [38, 33], epl: [168, 158], epi: [55, 46]}[MOB.k];
  const sig = demo ? () => { const go = MOB.phase === 'go', to = go ? aim[MOB.side === 'G' ? 0 : 1] + (MOB.res[MOB.side].length - 1) : 4; q += (to - q) * .045; const v = T.inv((q + (Math.random() - .5) * .5) * Math.PI / 180); return v.map(c => c * 9.81); } : null;
  const r = await moStart(mobFeed, sig); if (r !== 'ok' && r !== 'off') { MOB.phase = 'ready'; MOB.cant = true; oWake(false); moFail(r); paneRender(); }
}
function mobFeed(t, x, y, z) {
  const M = MOB, T = MOB_T[M.k]; if (!T) return;
  // La gravité, lissée (les tremblements de la main s'effacent), puis l'angle de l'os.
  M.g = M.g ? M.g.map((v, i) => v + ([x, y, z][i] - v) * .2) : [x, y, z]; const n = Math.hypot(...M.g) || 9.81, a = T.ang(M.g[0] / n, M.g[1] / n, M.g[2] / n); M.a = a;
  if (M.phase === 'wait') { oRingSet('mobr', Math.round(a) + '°', null, 0); if (performance.now() >= M.until) { M.phase = 'go'; M.s0 = t; M.ref = a; mobMsg('Va au plus loin, puis tiens'); oBeep(660, .1); } return; }
  if (M.phase === 'rel') { oRingSet('mobr', Math.round(a) + '°', null, 0); if (Math.abs(a - M.last) > 8) { M.phase = 'go'; M.s0 = t; M.ref = a; mobMsg('Encore', 'Encore.'); } return; }
  if (M.phase !== 'go') return;
  if (Math.abs(a - M.ref) > 1.6 || a < T.min) { M.ref = a; M.s0 = t; M.sum = []; }
  (M.sum ||= []).push(a); const p = (t - M.s0) / 1600; oRingSet('mobr', Math.round(a) + '°', null, p);
  if (p < 1) return;
  const v = oMean(M.sum.slice(-70)); M.res[M.side].push(v); M.last = v; M.sum = []; oBeep(1180, .16); oVib([30, 40, 30]);
  const done = M.res[M.side].length >= T.tries, txt = Math.round(v) + ' degrés.';
  if (!done) { M.phase = 'rel'; paneRender(); mobMsg('Relâche', txt + ' Relâche.'); return; }
  if (M.side === 'G') { M.phase = 'swap'; paneRender(); mobMsg('Change de côté', txt + ' Change de côté.'); setTimeout(() => { if (M.phase !== 'swap') return; M.side = 'D'; M.phase = 'wait'; M.until = performance.now() + (OT.demo ? 900 : (T.wait || 5) * 1000); paneRender(); mobMsg('Installe-toi…', 'Côté droit.'); }, OT.demo ? 1200 : 2600); return; }
  M.phase = 'done'; moStop(); oWake(false); paneRender(); oSay(`Terminé. Gauche ${mobAvg('G')}, droite ${mobAvg('D')}.`);
}

/* ================= ÉQUILIBRE : une jambe, 20 secondes, téléphone contre la poitrine =================
   Le téléphone sent de combien le buste penche : mesure valable sur une jambe, moins fine qu'une plateforme. On compare
   surtout la gauche et la droite, et soi-même d'un mois à l'autre. */
const EQ = {phase: 'idle', side: 'G', eyes: 'o', res: {}, P: {G: [], D: []}, g: null, t0: 0}, EQ_S = 20;
const eqTrace = (L, on) => { const K = 15, c = 60, pts = L.filter((_, i) => i % 3 === 0).map(([a, b]) => { const r = Math.min(1, Math.hypot(a, b) / K * 3.2), k = r ? r / (Math.hypot(a, b) / K * 3.2) : 0; return `${(c + a / K * 3.2 * k * 52).toFixed(1)},${(c + b / K * 3.2 * k * 52).toFixed(1)}`; }); return `<svg viewBox="0 0 120 120" class="eqt"><circle cx="60" cy="60" r="54"/><circle cx="60" cy="60" r="27"/><path d="M60 6v108M6 60h108"/><polyline points="${pts.join(' ')}"/>${on && pts.length ? `<circle class="dot" cx="${pts.at(-1).split(',')[0]}" cy="${pts.at(-1).split(',')[1]}" r="4.500"/>` : ''}</svg>`; };
function eqPane() { Object.assign(EQ, {phase: 'idle', res: {}, P: {G: [], D: []}, cant: false}); OT.demo = false; openPane({title: 'Équilibre', onClose: () => { EQ.phase = 'idle'; moStop(); oHush(); oWake(false); }, render: eqHtml}); }
function eqHtml() {
  if (EQ.phase === 'idle') { const H = tests().filter(t => t.type === 'equi').sort((a, b) => b.date.localeCompare(a.date));
    return `<div class="card otcard"><svg viewBox="0 0 160 110" class="otfig big" role="img" aria-label="Sur une jambe, téléphone contre la poitrine"><path d="M40 102h80" class="g"/><circle cx="80" cy="14" r="8"/><path d="M80 23v36M80 59v42M80 101h10M80 59l16 18-10 16M80 30 66 40l12 4M80 30l14 10-12 4"/><rect x="75.500" y="33" width="9" height="15" rx="2.500" class="ph"/></svg><b class="ott">Sur une jambe</b><ol class="otl"><li>Téléphone tenu contre la poitrine.</li><li>20 secondes sur la jambe gauche, puis la droite.</li><li>La voix te guide : ne regarde pas l'écran.</li></ol></div>
      <div class="seg" style="margin:12px 0">${[['o', 'Yeux ouverts'], ['f', 'Yeux fermés']].map(([v, n]) => `<button type="button" data-eqeyes="${v}" aria-pressed="${EQ.eyes === v}">${n}</button>`).join('')}</div>
      ${oGo('eqgo', 'Commencer', EQ.cant)}
      ${H.length ? `<div class="sec-label">Mes mesures</div><div class="list">${H.slice(0, 8).map(h => `<div class="row xhist"><span class="l">${esc(cap(fmtShort(h.date)))}<span class="xsub">${h.eyes === 'f' ? 'yeux fermés' : 'yeux ouverts'}</span></span><b class="num">G ${fx(h.G, 1)}° · D ${fx(h.D, 1)}°</b>${oX(h)}</div>`).join('')}</div>` : ''}`; }
  if (EQ.phase === 'done') { const {G, D} = EQ.res, gap = Math.abs(G - D) / Math.max(.1, Math.min(G, D)) * 100, w = G > D ? 'gauche' : 'droite';
    return `<div class="card otcard">${oDemoTag()}<div class="xtwo"><div>${eqTrace(EQ.P.G)}<b>${fx(G, 1)}°</b><span>gauche</span></div><div>${eqTrace(EQ.P.D)}<b>${fx(D, 1)}°</b><span>droite</span></div></div><p class="otsay">${gap > 30 ? `Sur la jambe ${w}, ton buste bouge ${fx(gap)} % de plus. Ajoute 2 × 30 s de ce côté à l'échauffement.` : 'Les deux jambes tiennent pareil. C\'est équilibré.'}</p></div>
      <button type="button" class="btn" data-eqsave ${OT.demo ? 'disabled' : ''}>Enregistrer</button><button type="button" class="btn ghost" style="margin-top:8px" data-eqgo="${OT.demo ? 'demo' : 'go'}">Refaire</button>`; }
  return `<div class="card otcard run">${oDemoTag()}<p class="otside">${EQ.side === 'G' ? 'Jambe gauche' : 'Jambe droite'}</p>${oRing('eqr', String(EQ_S), 'secondes', 0)}<div id="eqt" class="eqlive">${eqTrace([])}</div></div><button type="button" class="btn ghost" data-eqstop>Arrêter</button>`;
}
async function eqStart(demo) {
  OT.demo = demo; rcAudio(); Object.assign(EQ, {phase: 'wait', side: 'G', res: {}, P: {G: [], D: []}, g: null, cant: false}); paneRender(); $('#pane-scroll').scrollTop = 0; oWake(true); eqSide('G');
  const amp = {G: .75, D: 1.25}, w = [.31, .73, 1.37, 2.1], ph = w.map(() => Math.random() * 6), ph2 = w.map(() => Math.random() * 6);
  const sig = demo ? t => { const A = amp[EQ.side] || 1, s = (p, k) => w.reduce((a, f, i) => a + Math.sin(2 * Math.PI * f * t + p[i]) / (i + 1), 0) * A * k, a = s(ph, 1) * Math.PI / 180, b = s(ph2, .8) * Math.PI / 180; return [9.81 * Math.sin(a), 9.81 * Math.cos(a) * Math.cos(b), 9.81 * Math.sin(b)]; } : null;
  const r = await moStart(eqFeed, sig); if (r !== 'ok' && r !== 'off') { EQ.phase = 'idle'; EQ.cant = true; oWake(false); moFail(r); paneRender(); }
}
function eqSide(s) { EQ.side = s; EQ.phase = 'wait'; EQ.t0 = 0; EQ.g = null; EQ.until = performance.now() + (OT.demo ? 1000 : 5000); paneRender(); oSay(s === 'G' ? `Jambe gauche.${EQ.eyes === 'f' ? ' Ferme les yeux.' : ''}` : 'Change de jambe. Jambe droite.'); }
function eqFeed(t, x, y, z) {
  if (EQ.phase === 'wait') { if (performance.now() >= EQ.until) { EQ.phase = 'run'; EQ.t0 = t; EQ.g = null; EQ.B = []; oBeep(880, .15); } return; }
  if (EQ.phase !== 'run') return;
  EQ.g = EQ.g ? EQ.g.map((v, i) => v + ([x, y, z][i] - v) * .4) : [x, y, z]; const [a, b, c] = EQ.g, n = Math.hypot(a, b, c) || 9.81;
  // Le buste : de combien il penche sur le côté, et d'avant en arrière, quelle que soit la façon de tenir le téléphone.
  EQ.B.push([a / n, b / n, c / n]); const s = (t - EQ.t0) / 1000, L = eqAng(EQ.B);
  if (EQ.B.length % 6 === 0) { oRingSet('eqr', String(Math.max(0, Math.ceil(EQ_S - s))), null, s / EQ_S); const e = document.getElementById('eqt'); if (e) e.innerHTML = eqTrace(L.slice(-420), true); }
  if (s < EQ_S) return;
  const q = L.slice(30); EQ.P[EQ.side] = q; EQ.res[EQ.side] = +Math.hypot(oSd(q.map(p => p[0])), oSd(q.map(p => p[1]))).toFixed(2); oBeep(1180, .2); oVib(40);
  if (EQ.side === 'G') eqSide('D'); else { EQ.phase = 'done'; moStop(); oWake(false); paneRender(); oSay('Terminé.'); }
}
// Les écarts d'angle autour de la position moyenne : deux axes perpendiculaires à la gravité moyenne, en degrés.
function eqAng(B) {
  const m = [0, 1, 2].map(i => oMean(B.map(v => v[i]))), n = Math.hypot(...m) || 1, u = m.map(v => v / n), h = Math.abs(u[0]) < .8 ? [1, 0, 0] : [0, 1, 0], d = h[0] * u[0] + h[1] * u[1] + h[2] * u[2], e = h.map((v, i) => v - d * u[i]), k = Math.hypot(...e), a = e.map(v => v / k), b = [u[1] * a[2] - u[2] * a[1], u[2] * a[0] - u[0] * a[2], u[0] * a[1] - u[1] * a[0]];
  return B.map(v => [oDeg(Math.asin(Math.max(-1, Math.min(1, v[0] * a[0] + v[1] * a[1] + v[2] * a[2])))), oDeg(Math.asin(Math.max(-1, Math.min(1, v[0] * b[0] + v[1] * b[1] + v[2] * b[2]))))]);
}

/* ================= FRAÎCHEUR : 3 sauts, téléphone contre la poitrine =================
   En l'air, l'accéléromètre lit presque zéro : la durée de ce creux est le temps de vol, d'où la hauteur (g·t²/8).
   À 60 mesures par seconde, un saut est juste à 1 ou 2 cm près : assez pour se comparer à soi-même (moyenne de 3 sauts),
   pas pour un record. C'est pour cela que ce chiffre n'entre jamais dans la toile. */
const FRA = {phase: 'idle', J: [], B: [], st: 'sol'};
const fraRef = (d, h0) => { const L = tests().filter(t => t.type === 'frais' && t.date < d && t.date >= addDays(d, -42)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8); return L.length >= 3 ? {m: oMean(L.map(t => +t.h)), n: L.length} : {m: null, n: L.length}; };
const fraD = t => { const r = fraRef(t.date); return r.m ? (t.h - r.m) / r.m * 100 : null; };
function fraWord(t) { const d = fraD(t); return d == null ? `Repère ${fraRef(t.date).n + 1}/3` : d >= 4 ? 'Très frais' : d > -4 ? 'Frais' : d > -8 ? 'Un peu fatigué' : 'Fatigué'; }
const fraTxt = t => { const d = fraD(t); return d == null ? 'Fais ce test 3 matins : l\'appli connaîtra ta normale.' : d > -4 ? 'Tu peux pousser aujourd\'hui.' : d > -8 ? 'Garde l\'intensité, enlève une série ou une course.' : 'Baisse le volume d\'un tiers, garde la vitesse.'; };
function fraPane() { Object.assign(FRA, {phase: 'idle', J: [], cant: false}); OT.demo = false; openPane({title: 'Fraîcheur', onClose: () => { FRA.phase = 'idle'; moStop(); oHush(); oWake(false); }, render: fraHtml}); }
function fraHtml() {
  if (FRA.phase === 'idle') { const H = tests().filter(t => t.type === 'frais').sort((a, b) => b.date.localeCompare(a.date));
    return `<div class="card otcard"><svg viewBox="0 0 160 110" class="otfig big" role="img" aria-label="Un saut, téléphone contre la poitrine"><path d="M40 104h80" class="g"/><circle cx="80" cy="12" r="8"/><path d="M80 21v32M80 53l-6 20 2 18M80 53l6 20-2 18M76 91l-5 3M84 91l5 3M80 28 67 37l11 4M80 28l13 9-11 4"/><rect x="75.500" y="30" width="9" height="15" rx="2.500" class="ph"/><path d="M52 98V70M47 75l5-5 5 5M108 98V70M103 75l5-5 5 5" class="a"/></svg><b class="ott">3 sauts, à fond</b><ol class="otl"><li>Téléphone serré à deux mains contre la poitrine.</li><li>3 sauts le plus haut possible, 10 s entre chaque.</li><li>Jambes tendues à l'atterrissage.</li></ol></div>
      ${oGo('frago', 'Commencer', FRA.cant)}
      ${H.length ? `<div class="sec-label">Mes matins</div><div class="card">${xCurve([...H].reverse().slice(-14).map(h => ({d: h.date, v: +h.h, ok: true})), v => fx(v, 1) + ' cm') || ''}<div class="list" style="margin-top:6px">${H.slice(0, 6).map(h => `<div class="row xhist"><span class="l">${esc(cap(fmtShort(h.date)))}</span><span class="small">${fx(h.h, 1)} cm</span><b class="num">${esc(fraWord(h))}</b>${oX(h)}</div>`).join('')}</div></div>` : ''}`; }
  if (FRA.phase === 'done') { const t = {type: 'frais', date: TODAY, h: +oMean(FRA.J.map(j => j.h)).toFixed(1)}, d = OT.demo ? -2.1 : fraD(t), W = OT.demo ? 'Frais' : fraWord(t);
    return `<div class="card otcard">${oDemoTag()}<b class="xbigv" style="font-size:2.200rem">${esc(W)}</b><p class="otsay">${esc(OT.demo ? 'Tu peux pousser aujourd\'hui.' : fraTxt(t))}</p><div class="stats"><div><b>${fx(t.h, 1)}</b><span>cm, moyenne</span></div><div><b>${d == null ? '–' : (d > 0 ? '+' : '−') + fx(Math.abs(d), 1) + ' %'}</b><span>face à ta normale</span></div></div><div class="otbars">${FRA.J.map(j => `<span><i style="height:${Math.round(j.h / Math.max(...FRA.J.map(x => x.h)) * 58)}px"></i>${fx(j.h, 1)}</span>`).join('')}</div></div>
      <button type="button" class="btn" data-frasave ${OT.demo ? 'disabled' : ''}>Enregistrer</button><button type="button" class="btn ghost" style="margin-top:8px" data-frago="${OT.demo ? 'demo' : 'go'}">Refaire</button>`; }
  return `<div class="card otcard run">${oDemoTag()}<p class="otside" id="fram">${FRA.phase === 'wait' ? 'Ne bouge plus' : 'Saute !'}</p>${oRing('frar', FRA.J.length ? fx(FRA.J.at(-1).h, 1) : '–', FRA.J.length ? 'cm' : 'prêt', FRA.J.length / 3)}<div class="otdots">${[0, 1, 2].map(i => `<i class="${i < FRA.J.length ? 'on' : ''}"></i>`).join('')}</div></div><button type="button" class="btn ghost" data-frastop>Arrêter</button>`;
}
// Le geste d'un saut vu par le capteur (en g), pour la démonstration et les contrôles : élan, poussée, vol, choc.
function fraFake(t, T, tf) { const e = [[0, 1], [.28, .55], [.45, 1.1], [.62, 2.1], [.8, 2.25], [.88, 1.5], [.905, .5], [.93, .06], [.905 + tf - .012, .06], [.905 + tf, .5], [.905 + tf + .03, 3.6], [.905 + tf + .12, 1.7], [.905 + tf + .4, 1]], u = t - T; if (u <= 0 || u >= e.at(-1)[0]) return 1; const i = e.findIndex(p => p[0] > u), [a, x] = e[i - 1], [b, y] = e[i]; return x + (y - x) * (u - a) / (b - a); }
async function fraStart(demo) {
  OT.demo = demo; rcAudio(); Object.assign(FRA, {phase: 'wait', J: [], B: [], st: 'sol', cant: false, until: performance.now() + (demo ? 900 : 4500), ready: 0}); paneRender(); $('#pane-scroll').scrollTop = 0; oSay('Ne bouge plus.'); oWake(true);
  const TF = [.585, .592, .58], T0 = [2, 5, 8]; const sig = demo ? t => { const i = T0.findIndex(x => t >= x && t < x + 2.600), a = (i < 0 ? 1 : fraFake(t, T0[i], TF[i])) + (Math.random() - .5) * .03; return [0, 9.81 * a, 0]; } : null;
  const r = await moStart(fraFeed, sig); if (r !== 'ok' && r !== 'off') { FRA.phase = 'idle'; FRA.cant = true; oWake(false); moFail(r); paneRender(); }
}
function fraFeed(t, x, y, z) {
  const a = Math.hypot(x, y, z) / 9.81, B = FRA.B; B.push({t, a}); if (B.length > 400) B.splice(0, 200);
  if (FRA.phase === 'wait') { if (performance.now() >= FRA.until) { FRA.phase = 'run'; FRA.st = 'sol'; paneRender(); oBeep(880, .12); oSay('Saute quand tu veux.'); } return; }
  if (FRA.phase !== 'run' || t < FRA.ready) return;
  const h = fraJump(FRA, t, a); if (h == null) return;
  FRA.J.push({h, tf: FRA.tf}); FRA.ready = t + 1500; oBeep(1180, .16); oVib(40);
  if (FRA.J.length < 3) { paneRender(); oSay(`${fx(h)}. ${FRA.J.length === 1 ? 'Encore.' : 'Le dernier.'}`); return; }
  FRA.phase = 'done'; moStop(); oWake(false); paneRender(); oSay('Terminé.');
}
// Un pas du calcul : au sol, on attend le vide (moins de 0,5 g pendant 50 ms, juste après une poussée) ; en l'air, le choc.
function fraJump(o, t, a) {
  const B = o.B, n = B.length, cross = i => { const p = B[i - 1], q = B[i]; return p.t + (.5 - p.a) / (q.a - p.a) * (q.t - p.t); };
  if (o.st === 'sol') { if (n > 24 && [1, 2, 3].every(k => B[n - k].a < .45)) { let i = n - 3; while (i > 1 && B[i - 1].a < .5) i--; if (Math.max(...B.slice(Math.max(0, i - 26), i).map(b => b.a)) > 1.35) { o.st = 'air'; o.t1 = cross(i); } } return null; }
  if (t - o.t1 > 1000) { o.st = 'sol'; return null; }
  if (a > 1.3) { let i = n - 1; while (i > 1 && B[i - 1].a > .5) i--; const tf = (cross(i) - o.t1) / 1000; o.st = 'sol'; if (tf < .25 || tf > .85) return null; o.tf = tf; return +(9.81 * tf * tf / 8 * 100).toFixed(1); }
  return null;
}

/* ================= MÉTRONOME : un bip par appui =================
   Pour travailler sa fréquence sans la forcer : on part de la sienne (mesurée sur ses vidéos) et on monte de 3 à 5 %.
   L'étude faite sur 40 m va de −10 à +10 % : l'appli s'arrête là. Un bip = un pied qui touche. */
const MTR = {f: 0, kind: 'course', one: false, run: null, t: null};
function mtrBase() { const L = TV.list().filter(v => v.kind !== 'lift' && +v.an?.key?.fq > 3 && +v.an.key.fq < 5.6).map(v => +v.an.key.fq); return L.length ? {f: +Math.max(...L).toFixed(2), mine: true} : {f: 4.3, mine: false}; }
function mtrPane() { MTR.f ||= mtrBase().f; openPane({title: 'Métronome', onClose: mtrStop, render: mtrHtml}); }
// Le grand chiffre : le temps entre deux appuis. Il baisse quand on va plus vite ; la fréquence, elle, monte.
const mtrSub = () => `entre deux appuis · ${fx(MTR.f, 2)} appuis par seconde`;
function mtrHtml() {
  const b = mtrBase(), on = !!MTR.run, p = (MTR.f / b.f - 1) * 100;
  return `<div class="card otcard run mtr"><div class="mtrp"><i id="mtrG">G</i><i id="mtrD">D</i></div><b class="mtrv">${Math.round(1000 / MTR.f)}<small> ms</small></b><p class="otmsg" id="mtrm">${mtrSub()}</p>
      <div class="mtrb"><button type="button" class="chip" data-mtr="-1" aria-label="Plus lent">−</button><button type="button" class="chip" data-mtr="1" aria-label="Plus vite">+</button></div></div>
    <div class="chipsx mtrc">${[[1, b.mine ? 'Mon rythme' : 'Repère 233 ms'], [1.03, '3 % plus vite'], [1.05, '5 % plus vite'], [1.1, '10 % plus vite']].map(([k, n]) => `<button type="button" class="chip" data-mtrk="${k}" aria-pressed="${Math.abs(MTR.f - Math.round(b.f * k * 100) / 100) < .006}">${n}</button>`).join('')}</div>
    <div class="seg" style="margin:12px 0">${[['course', 'Course'], ['gammes', 'Gammes']].map(([v, n]) => `<button type="button" data-mtrm="${v}" aria-pressed="${MTR.kind === v}">${n}</button>`).join('')}</div>
    <button type="button" class="btn ${on ? 'ghost' : ''}" data-mtrgo>${on ? 'Arrêter' : MTR.kind === 'course' ? 'Lancer : 3, 2, 1, puis 10 s' : 'Lancer'}</button>
    <p class="xnote">${p > 6 ? 'Au-delà de 5 % plus vite, garde des pas aussi longs.' : b.mine ? `Ton meilleur rythme filmé : ${Math.round(1000 / b.f)} ms entre deux appuis.` : 'Filme un sprint : l\'appli partira de ta vraie fréquence.'}</p>
    <div class="list" style="margin-top:12px"><div class="row"><span class="l">Un bip sur deux<span class="xsub">seulement le pied gauche</span></span><button type="button" class="chip" data-mtr1 aria-pressed="${MTR.one}">${MTR.one ? 'Oui' : 'Non'}</button></div></div>`;
}
function mtrStop() { clearInterval(MTR.t); cancelAnimationFrame(MTR.raf); MTR.run = null; oWake(false); }
function mtrStart() {
  const c = rcAudio(), course = MTR.kind === 'course', t0 = c.currentTime + .15 + (course ? 3 : 0), Q = []; MTR.run = {t0, k: 0, Q}; oWake(true);
  if (course) for (let i = 0; i < 3; i++) oBeep(520, .12, .5, .15 + i);
  const click = (t, l) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = l ? 1500 : 1150; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.7, t + .002); g.gain.exponentialRampToValueAtTime(.001, t + .05); o.connect(g).connect(c.destination); o.start(t); o.stop(t + .06); };
  // Les bips sont posés à l'avance sur l'horloge du son : le rythme ne tremble jamais, même si l'écran ralentit.
  const fill = () => { const R = MTR.run; if (!R) return; while (R.t0 + R.n0(R.k) < c.currentTime + .25) { const t = R.t0 + R.n0(R.k), l = R.k % 2 === 0; if (course && R.n0(R.k) > 10) { if (!R.end) { R.end = true; oBeep(880, .3, .5, Math.max(0, t - c.currentTime)); setTimeout(() => { if (MTR.run === R) { mtrStop(); paneRender(); } }, Math.max(0, t - c.currentTime) * 1000 + 350); } return; } if (l || !MTR.one) click(t, l); Q.push([t, l]); R.k++; } };
  let f = MTR.f, acc = 0, kk = 0; MTR.run.n0 = k => { if (f !== MTR.f) { acc += (k - kk) / f; kk = k; f = MTR.f; } return acc + (k - kk) / f; };
  fill(); MTR.t = setInterval(fill, 60);
  const view = () => { const R = MTR.run; if (!R) return; const now = c.currentTime - (c.outputLatency || 0), m = document.getElementById('mtrm'); if (course && now < t0) { if (m) m.textContent = String(Math.max(1, Math.ceil(t0 - now))); } else if (m && m.textContent !== mtrSub()) m.textContent = mtrSub();
    while (Q.length > 1 && Q[1][0] <= now) Q.shift(); const q = Q[0], on = q && q[0] <= now && now - q[0] < .11; document.getElementById('mtrG')?.classList.toggle('on', !!on && q[1]); document.getElementById('mtrD')?.classList.toggle('on', !!on && !q[1]); MTR.raf = requestAnimationFrame(view); };
  view();
}

/* ================= JEUX DE RÉACTION : réagir juste, puis vite =================
   Des applications en proposent des dizaines ; aucune étude ne montre qu'elles rendent plus rapide au départ. On garde
   ceux qui ressemblent au sprint : le son d'abord, la feinte (ne partir qu'au pistolet, contre le faux départ), et le vrai départ,
   téléphone à la ceinture. L'écran ajoute environ 50 ms : on se compare à soi-même, d'où la médiane de 10 essais. */
const REA_M = [['son', 'Son', 'Touche au coup de pistolet'], ['coul', 'Couleur', 'Touche quand l\'écran devient vert'], ['vib', 'Vibration', 'Touche quand le téléphone vibre'], ['cote', 'Côté', 'Touche le côté qui s\'allume'], ['feinte', 'Feinte', 'Pistolet : touche. Autre bruit : ne bouge pas'], ['dep', 'Vrai départ', 'Téléphone serré à la ceinture, 3 départs']];
function reaName(m) { return (REA_M.find(x => x[0] === m)?.[1] || 'Son').toLowerCase(); }
const REA = {mode: 'son', phase: 'idle', T: [], N: 10, tok: 0};
function reaPane() { Object.assign(REA, {phase: 'idle', T: [], cant: false}); OT.demo = false; openPane({title: 'Jeux de réaction', onClose: reaStop, render: reaHtml}); }
function reaStop() { REA.tok++; REA.phase = 'idle'; clearTimeout(REA.to); if (REA.run) { REA.run.on = false; try { REA.run.src?.stop(); } catch (e) {} REA.run = null; } moStop(); oHush(); oWake(false); }
const reaStat = () => { const ok = REA.T.filter(x => x.ms != null && !x.err).map(x => x.ms); return {med: oMed(ok), best: ok.length ? Math.min(...ok) : null, err: REA.T.filter(x => x.err).length, sd: ok.length > 2 ? oSd(ok) : null, n: ok.length}; };
function reaHtml() {
  const M = REA_M.find(x => x[0] === REA.mode), s = reaStat();
  if (REA.phase === 'idle') { const H = tests().filter(t => t.type === 'jeu' && t.mode === REA.mode).sort((a, b) => a.date.localeCompare(b.date));
    return `<div class="reag">${REA_M.map(([k, n]) => `<button type="button" class="chip" data-ream="${k}" aria-pressed="${REA.mode === k}">${n}</button>`).join('')}</div>
      <div class="card otcard"><b class="ott">${esc(M[1])}</b><p class="otsay">${esc(M[2])}.</p></div>
      ${REA.mode === 'dep' ? oGo('reago', 'Commencer', REA.cant) : `<button type="button" class="btn" data-reago="go">Commencer : ${REA.N} essais</button>`}
      ${H.length ? `<div class="sec-label">Ma progression</div><div class="card">${xCurve(H.slice(-12).map(h => ({d: h.date, v: +h.med, ok: true})), v => Math.round(v) + ' ms') || ''}<div class="list">${[...H].reverse().slice(0, 6).map(h => `<div class="row xhist"><span class="l">${esc(cap(fmtShort(h.date)))}</span><b class="num">${rcMs(h.med)}</b>${oX(h)}</div>`).join('')}</div></div>` : ''}`; }
  if (REA.phase === 'done') return `<div class="card otcard">${oDemoTag()}<b class="xbigv" style="font-size:2.600rem">${s.med == null ? '–' : Math.round(s.med) + ' ms'}</b><p class="otsay">${esc(s.med == null ? 'Aucun essai bon : prends ton temps.' : s.err > 2 ? 'Vite, mais trop d\'erreurs. Sois juste d\'abord.' : 'Le milieu de tes essais : c\'est lui qu\'il faut baisser.')}</p>
      <div class="stats"><div><b>${s.best == null ? '–' : Math.round(s.best)}</b><span>meilleur, ms</span></div><div><b>${s.sd == null ? '–' : '± ' + Math.round(s.sd)}</b><span>régularité, ms</span></div><div><b>${s.err}</b><span>erreur${s.err > 1 ? 's' : ''}</span></div></div>
      <div class="otbars rea">${REA.T.map(x => `<span class="${x.err ? 'no' : ''}"><i style="height:${x.ms == null || x.err ? 6 : Math.max(8, Math.min(58, x.ms / 8))}px"></i></span>`).join('')}</div></div>
      <button type="button" class="btn" data-reasave ${OT.demo || s.med == null ? 'disabled' : ''}>Enregistrer</button><button type="button" class="btn ghost" style="margin-top:8px" data-reago="${OT.demo ? 'demo' : 'go'}">Refaire</button>`;
  if (REA.mode === 'dep') return `<div class="card otcard run">${oDemoTag()}<p class="otside" id="reas">Mets-toi en place</p>${oRing('rear', REA.T.length ? (REA.T.at(-1).err ? 'Faux' : Math.round(REA.T.at(-1).ms)) + '' : '–', REA.T.length && !REA.T.at(-1).err ? 'ms' : REA.T.length ? 'départ' : '3 départs', REA.T.length / 3)}<div class="otdots">${[0, 1, 2].map(i => `<i class="${i < REA.T.length ? 'on' : ''}"></i>`).join('')}</div></div><button type="button" class="btn ghost" data-reastop>Arrêter</button>`;
  return `<div class="reapad ${REA.mode}" id="reapad" role="button" aria-label="Zone de réaction">${REA.mode === 'cote' ? '<i class="g"></i><i class="d"></i>' : ''}<b id="reab">Prépare-toi</b><small id="rean">0 / ${REA.N}</small></div><button type="button" class="btn ghost" style="margin-top:10px" data-reastop>Arrêter</button>`;
}
const reaTxt = (t, n) => { const b = document.getElementById('reab'), s = document.getElementById('rean'); if (b) b.textContent = t; if (s && n != null) s.textContent = `${n} / ${REA.N}`; };
function reaStart(demo) {
  reaStop(); OT.demo = demo; Object.assign(REA, {phase: 'run', T: [], cur: null}); const tok = ++REA.tok; rcAudio(); oWake(true); paneRender(); $('#pane-scroll').scrollTop = 0;
  if (REA.mode === 'dep') { reaDep(tok, demo); return; }
  REA.to = setTimeout(() => reaNext(tok), 900);
}
// Un essai : une attente au hasard (jamais la même), puis le signal. Trop tôt = une erreur, et l'essai recommence.
function reaNext(tok) {
  if (tok !== REA.tok) return; if (REA.T.length >= REA.N) { REA.phase = 'done'; oWake(false); paneRender(); return; }
  const pad = document.getElementById('reapad'); pad?.classList.remove('go', 'no', 'l', 'r'); reaTxt('Attends…', REA.T.length); REA.cur = {at: null, no: false};
  const d = 1100 + Math.random() * 2300, m = REA.mode, c = rcAudio();
  if (m === 'son' || m === 'feinte') { const no = m === 'feinte' && Math.random() < .35, T = c.currentTime + d / 1000; REA.cur.no = no;
    if (no) { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(420, T); o.frequency.exponentialRampToValueAtTime(900, T + .22); g.gain.setValueAtTime(.5, T); g.gain.linearRampToValueAtTime(0, T + .25); o.connect(g).connect(c.destination); o.start(T); o.stop(T + .27); }
    else { const s = c.createBufferSource(); s.buffer = rcGunBuf(c); s.connect(c.destination); s.start(T); }
    REA.to = setTimeout(() => { if (tok !== REA.tok || !REA.cur) return; REA.cur.at = rcPerf(T); REA.to = setTimeout(() => reaEnd(tok, null), no ? 900 : 1500); }, d); return; }
  REA.to = setTimeout(() => { if (tok !== REA.tok || !REA.cur) return;
    if (m === 'vib') { REA.cur.at = performance.now() + 25; if (!navigator.vibrate?.(120)) reaTxt('Vibration indisponible ici'); }
    else requestAnimationFrame(ts => { if (!REA.cur) return; if (m === 'cote') { REA.cur.side = Math.random() < .5 ? 'l' : 'r'; pad?.classList.add(REA.cur.side); } else pad?.classList.add('go'); reaTxt(m === 'cote' ? '' : 'Touche !'); REA.cur.at = ts + 16; });
    REA.to = setTimeout(() => reaEnd(tok, null), 1500); }, d);
}
function reaEnd(tok, hit) {   // hit : {t, side} ou null (pas touché)
  if (tok !== REA.tok || !REA.cur) return; clearTimeout(REA.to); const c = REA.cur, pad = document.getElementById('reapad'); REA.cur = null; let r, msg;
  if (hit && c.at != null && hit.t < c.at) c.at = null;
  if (hit && c.at == null) { REA.early = (REA.early || 0) + 1; r = {err: true}; msg = 'Trop tôt'; }
  else if (c.no) { r = hit ? {err: true} : {ok: true, ms: null}; msg = hit ? 'Feinte !' : 'Bien, pas bougé'; }
  else if (!hit) { r = {err: true}; msg = 'Raté'; }
  else if (c.side && hit.side !== c.side) { r = {err: true}; msg = 'Mauvais côté'; }
  else { r = {ms: hit.t - c.at}; if (r.ms < 80) { r = {err: true}; msg = 'Trop tôt'; } else msg = Math.round(r.ms) + ' ms'; }
  REA.T.push(r); pad?.classList.remove('go', 'l', 'r'); pad?.classList.toggle('no', !!r.err); reaTxt(msg, REA.T.length); oVib(r.err ? [20, 40, 20] : 10); REA.to = setTimeout(() => reaNext(tok), 850);
}
document.addEventListener('pointerdown', e => { const p = e.target.closest?.('#reapad'); if (!p || REA.phase !== 'run' || !REA.cur) return; e.preventDefault(); const r = p.getBoundingClientRect(); reaEnd(REA.tok, {t: e.timeStamp, side: e.clientX < r.left + r.width / 2 ? 'l' : 'r'}); }, true);
// Le vrai départ : le starter parle, le capteur à la ceinture sent la première poussée. Juste à 20 ms près.
async function reaDep(tok, demo) {
  const F = []; let on0 = null; const say = t => { const e = document.getElementById('reas'); if (e) e.textContent = t; };
  const sig = demo ? () => { const now = performance.now(), n = () => (Math.random() - .5) * .16, k = on0 && now > on0 ? Math.min(1, (now - on0) / 90) * (now < on0 + 700 ? 1 : 0) : 0; return [n() + 5 * k, 9.81 + n(), n() + 7 * k]; } : null;
  const r = await moStart((t, x, y, z) => { F.push({t, x, y, z}); if (F.length > 2400) F.splice(0, 800); }, sig);
  if (r !== 'ok') { if (r !== 'off') { REA.phase = 'idle'; REA.cant = true; oWake(false); moFail(r); paneRender(); } return; }
  for (let i = 0; i < 3 && tok === REA.tok; i++) {
    say('Mets-toi en place'); await rcWait(demo ? .8 : i ? 14 : 10); if (tok !== REA.tok) return;
    const k = REA.run = {on: true}; on0 = null; await oStarter(k, say, demo);
    if (tok !== REA.tok) return; if (demo) on0 = k.bp + [152, 141, 163][i];
    while (tok === REA.tok && performance.now() < k.bp + 1300) await rcWait(.08); if (tok !== REA.tok) return; k.on = false;
    const o = reaOnset(F, k.bp), ms = o == null ? null : o - k.bp; REA.T.push(ms == null ? {err: true, none: true} : ms < 100 ? {err: true, ms} : {ms}); paneRender(); oSay(ms == null ? 'Pas de départ vu.' : ms < 100 ? 'Faux départ.' : `${Math.round(ms)}.`); await rcWait(demo ? .6 : 2.500);
  }
  if (tok === REA.tok) { REA.phase = 'done'; moStop(); oWake(false); paneRender(); }
}
// Le premier instant où la secousse dépasse nettement le calme du « prêt », deux mesures de suite.
function reaOnset(F, tb) {
  const B = F.filter(f => f.t > tb - 900 && f.t < tb - 10); if (B.length < 15) return null; const m = ['x', 'y', 'z'].map(k => oMean(B.map(f => f[k]))), d = f => Math.hypot(f.x - m[0], f.y - m[1], f.z - m[2]), sd = Math.sqrt(oMean(B.map(f => d(f) ** 2))), th = Math.max(5 * sd, .7), L = F.filter(f => f.t > tb - 300 && f.t < tb + 1300);
  for (let i = 1; i < L.length - 1; i++) if (d(L[i]) > th && d(L[i + 1]) > th) { const a = d(L[i - 1]), b = d(L[i]); return L[i - 1].t + Math.max(0, Math.min(1, (th - a) / (b - a || 1))) * (L[i].t - L[i - 1].t); }
  return null;
}

/* ================= EAU PERDUE : se peser avant et après =================
   Sueur = poids perdu + boisson − urine. Boire à peu près 70 % de ce qu'on perd pendant l'effort suffit ; après, 1,25 à 1,5 fois
   ce qui manque encore (Thomas 2016). Peu juste sous une heure : l'appli le dit. */
let SUE = null;
function suePane() { const g = logsOn(TODAY).at(-1); SUE = {av: '', ap: '', bu: '', pi: '', mn: g?.min || ''}; openPane({title: 'Eau perdue', render: sueHtml}); }
const sueN = k => +String(SUE[k] ?? '').replace(',', '.') || 0;
function sueCalc() { const a = sueN('av'), b = sueN('ap'), m = sueN('mn'); if (!(a > 30 && b > 30 && m >= 10) || Math.abs(a - b) > 6) return null; const L = a - b + sueN('bu') / 1000 - sueN('pi') / 1000; if (L < 0) return null; const miss = Math.max(0, a - b); return {L, rate: L / m * 60, pct: miss / a * 100, miss, m}; }
function sueRes() { const r = sueCalc(); if (!r) return '<p class="xnote">Pèse-toi sans vêtements mouillés, avant et juste après.</p>'; const d = Math.min(900, Math.round(r.rate * .7 * 1000 / 4 / 10) * 10);
  return `<div class="card otcard"><b class="xbigv">${fx(r.rate, 1)} L/h</b><p class="otsay">${r.pct > 2 ? 'Tu as perdu plus de 2 % de ton poids : ça ralentit. Bois plus la prochaine fois.' : r.pct > 1 ? 'Correct. Bois un peu plus la prochaine fois.' : 'Bien : tu as assez bu pendant la séance.'}</p>
    <div class="vares"><div><span>Pendant, toutes les 15 min</span><b>${fx(d)} mL</b></div><div><span>Après, dans les 4 heures</span><b>${fx(r.miss * 1.4, 1)} L</b></div><div><span>Poids perdu</span><b>${fx(r.pct, 1)} %</b></div></div>${r.m < 60 ? '<p class="xwhy">Moins d\'une heure : chiffre à prendre avec prudence.</p>' : ''}</div><button type="button" class="btn" data-suesave>Enregistrer</button>`; }
function sueHtml() {
  const f = (k, l, u, h) => `<div class="row"><label for="sue-${k}">${l}${h ? `<span class="xsub">${h}</span>` : ''}</label><span><input class="mini-in" id="sue-${k}" inputmode="decimal" style="width:84px" data-sue="${k}" value="${esc(SUE[k])}"> ${u}</span></div>`, H = tests().filter(t => t.type === 'sueur').sort((a, b) => b.date.localeCompare(a.date));
  return `<div class="list" style="margin-top:14px">${f('av', 'Poids avant', 'kg')}${f('ap', 'Poids après', 'kg')}${f('bu', 'Bu pendant', 'mL')}${f('pi', 'Passage aux toilettes', 'mL', 'environ 300 si tu y es allé')}${f('mn', 'Durée', 'min')}</div><div id="sue-r">${sueRes()}</div>
    ${H.length ? `<div class="sec-label">Mes mesures</div><div class="list">${H.slice(0, 8).map(h => `<div class="row xhist"><span class="l">${esc(cap(fmtShort(h.date)))}<span class="xsub">${fx(h.min)} min · ${fx(h.pct, 1)} % de poids perdu</span></span><b class="num">${fx(h.rate, 1)} L/h</b>${oX(h)}</div>`).join('')}</div>` : ''}`;
}
document.addEventListener('input', e => { const i = e.target.closest?.('[data-sue]'); if (!i || !SUE) return; SUE[i.dataset.sue] = i.value; const r = document.getElementById('sue-r'); if (r) r.innerHTML = sueRes(); });

/* ---------- les boutons ---------- */
document.addEventListener('click', async e => {
  const at = q => e.target.closest?.(q); let b;
  if ((b = at('[data-otdel]'))) { oDel(b.dataset.otdel); return; }
  if ((b = at('[data-mob]'))) { MOB.k = b.dataset.mob; MOB.phase = 'ready'; MOB.cant = false; if (!MBF.on) OT.demo = false; paneRender(); $('#pane-scroll').scrollTop = 0; return; }
  if ((b = at('[data-mobgo]'))) { mobStart(b.dataset.mobgo === 'demo'); return; }
  if (at('[data-mobstop]')) { moStop(); oHush(); oWake(false); MOB.phase = 'ready'; paneRender(); return; }
  if (at('[data-mobsave]')) { if (await oSaveT({type: 'mob', k: MOB.k, G: mobAvg('G'), D: mobAvg('D')})) { MOB.k = null; MOB.phase = 'list'; paneRender(); } return; }
  if ((b = at('[data-eqeyes]'))) { EQ.eyes = b.dataset.eqeyes; paneRender(); return; }
  if ((b = at('[data-eqgo]'))) { eqStart(b.dataset.eqgo === 'demo'); return; }
  if (at('[data-eqstop]')) { moStop(); oHush(); oWake(false); EQ.phase = 'idle'; paneRender(); return; }
  if (at('[data-eqsave]')) { if (await oSaveT({type: 'equi', G: EQ.res.G, D: EQ.res.D, eyes: EQ.eyes})) { EQ.phase = 'idle'; paneRender(); } return; }
  if ((b = at('[data-frago]'))) { fraStart(b.dataset.frago === 'demo'); return; }
  if (at('[data-frastop]')) { moStop(); oHush(); oWake(false); FRA.phase = 'idle'; paneRender(); return; }
  if (at('[data-frasave]')) { if (await oSaveT({type: 'frais', h: +oMean(FRA.J.map(j => j.h)).toFixed(1), L: FRA.J.map(j => j.h)})) { FRA.phase = 'idle'; paneRender(); } return; }
  if ((b = at('[data-mtr]'))) { const m = mtrBase().f; MTR.f = +Math.max(2, Math.min(Math.max(m * 1.1, 4.8), MTR.f + b.dataset.mtr * .05)).toFixed(2); paneRender(); return; }
  if ((b = at('[data-mtrk]'))) { MTR.f = Math.round(mtrBase().f * b.dataset.mtrk * 100) / 100; paneRender(); return; }
  if ((b = at('[data-mtrm]'))) { mtrStop(); MTR.kind = b.dataset.mtrm; paneRender(); return; }
  if (at('[data-mtr1]')) { MTR.one = !MTR.one; paneRender(); return; }
  if (at('[data-mtrgo]')) { if (MTR.run) mtrStop(); else mtrStart(); paneRender(); return; }
  if ((b = at('[data-ream]'))) { REA.mode = b.dataset.ream; REA.cant = false; paneRender(); return; }
  if ((b = at('[data-reago]'))) { reaStart(b.dataset.reago === 'demo'); return; }
  if (at('[data-reastop]')) { reaStop(); paneRender(); return; }
  if (at('[data-reasave]')) { const s = reaStat(); if (await oSaveT({type: 'jeu', mode: REA.mode, med: Math.round(s.med), best: Math.round(s.best), sd: s.sd == null ? null : Math.round(s.sd), err: s.err, n: s.n})) { REA.phase = 'idle'; paneRender(); } return; }
  if (at('[data-suesave]')) { const r = sueCalc(); OT.demo = false; if (r && await oSaveT({type: 'sueur', rate: +r.rate.toFixed(2), pct: +r.pct.toFixed(2), min: r.m, L: +r.L.toFixed(2)})) { SUE = {av: '', ap: '', bu: '', pi: '', mn: ''}; paneRender(); } }
});
