/* ================= Les outils du téléphone (bêta, décembre 2026) =================
   Ce que mesurent les capteurs d'un téléphone, sans rien acheter : équilibre, fraîcheur (temps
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
// La voix française la plus naturelle de l'appareil.
function sayVoice() {
  const V = (window.speechSynthesis?.getVoices() || []).filter(v => /^fr(-|_)?(FR)?/i.test(v.lang));
  const score = v => (/natural|neural|online/i.test(v.name) ? 40 : 0) + (/google/i.test(v.name) ? 30 : 0) + (/fr-FR|fr_FR/i.test(v.lang) ? 10 : 0) + (/denise|vivienne|eloise|henri|remy/i.test(v.name) ? 5 : 0) - (v.localService === false ? 0 : 1);
  return V.sort((a, b) => score(b) - score(a))[0] || null;
}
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
const oGo = (act, label, cant) => oGo0(act, label, cant) + `<button type="button" class="chip ovx" data-ovoix aria-pressed="${oVoix()}">${oVoix() ? 'Voix allumée' : 'Voix coupée, bips seuls'}</button>`;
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

const oDeg = r => r * 180 / Math.PI;
/* ================= SOUPLESSE : 10 positions faciles, sans rien poser sur soi (v234) =================
   Même principe que les tests guidés des applis de mobilité : une vidéo, une position, puis on touche ce qu'on voit.
   Le téléphone reste posé à côté. Le repère est toujours simple : le sol, un mur, un poing, une main, ou des centimètres.
   Cheville : distance orteil-mur, très fiable (Konor 2012). Doigts vers le sol : accord 0,89 (Ayala 2012).
   Les % de chaque palier sont notre choix : ils servent à se comparer à soi-même. uni : pas de côté gauche / droit. */
const MOB_T = {
  chevc: {n: 'Cheville', h: 'Genou au mur', cm: 1, z: 2, ok: 12, max: 22, q: 'Distance entre l\'orteil et le mur', L: ['Pieds nus, face à un mur. Une règle au sol.', 'Le genou touche le mur, talon collé au sol.', 'Recule le pied tant que ça marche, puis lis.'], ex: 'genou vers le mur, 3 × 45 s'},
  squat: {n: 'Squat profond', h: 'Le plus bas possible', uni: 1, q: 'Où t\'arrêtes-tu ?', L: ['Pieds largeur d\'épaules, bras devant.', 'Descends le plus bas possible.', 'Talons au sol. Tiens 2 secondes.'], O: [['Mes talons se lèvent', .7, 15, 1], ['Cuisses à l\'horizontale', .78, 50], ['Hanches sous les genoux', .89, 85], ['Tout en bas', 1, 100]], ex: 'squat profond tenu, 3 × 45 s'},
  sol: {n: 'Chaîne arrière', h: 'Doigts vers le sol', uni: 1, q: 'Tes doigts touchent', L: ['Debout, pieds joints, jambes tendues.', 'Descends les mains vers le sol, sans à-coup.', 'Genoux tendus. Tiens 2 secondes.'], O: [['Le haut des tibias', .62, 10], ['Le milieu des tibias', .72, 35], ['Les chevilles', .82, 60], ['Le sol, bout des doigts', .9, 90], ['Le sol, paumes à plat', 1, 100]], C: [[35, 10], [22, 35], [10, 60], [0, 90]], ex: 'jambes tendues, buste penché, 3 × 45 s'},
  jambe: {n: 'Ischios', h: 'Jambe tendue levée', q: 'Ton talon est à la hauteur de', L: ['Allongé sur le dos, jambes tendues.', 'Monte une jambe, genou bien tendu.', 'L\'autre jambe reste collée au sol.'], O: [['Sous le genou', .41, 15], ['Entre genou et mi-cuisse', .64, 50], ['Entre mi-cuisse et hanche', .78, 85], ['Au-dessus de la hanche', .9, 100]], ex: 'jambe tendue levée, 3 × 30 s'},
  cuisse: {n: 'Avant de la hanche', h: 'La cuisse qui pend', q: 'La cuisse qui pend est', L: ['Allongé, fesses au bord du lit.', 'Serre un genou contre toi, bas du dos à plat.', 'Laisse pendre l\'autre cuisse, relâchée.'], O: [['Bien au-dessus du lit', .2, 15], ['Un peu au-dessus', .52, 50], ['À la hauteur du lit', .74, 85], ['Plus bas que le lit', 1, 100]], ex: 'fente basse, bassin rentré, 3 × 45 s'},
  rote: {n: 'Hanche vers l\'extérieur', h: 'Cheville sur le genou', q: 'Le genou plié est', L: ['Assis sur une chaise, dos droit.', 'Pose une cheville sur l\'autre genou.', 'Laisse descendre le genou, sans appuyer.'], O: [['Très haut', .1, 15], ['À mi-hauteur', .48, 50], ['À la hauteur de la cheville', .86, 85], ['Plus bas que la cheville', 1.05, 100]], ex: 'cheville sur le genou, penché devant, 3 × 45 s'},
  roti: {n: 'Hanche vers l\'intérieur', h: 'Le genou tombe dedans', q: 'Entre le genou et le sol', L: ['Assis au sol, mains derrière, pieds écartés.', 'Laisse tomber un genou vers l\'intérieur.', 'Les deux fesses restent au sol.'], O: [['Plus de 2 poings', .5, 15], ['2 poings', .76, 50], ['1 poing', .89, 85], ['Il touche le sol', 1, 100]], C: [[25, 15], [18, 50], [9, 85], [0, 100]], ex: 'assis en 90-90, 3 × 45 s'},
  thor: {n: 'Haut du dos', h: 'Le livre ouvert', q: 'De ce côté, la main est', L: ['Allongé sur le côté, genoux pliés et serrés.', 'Ouvre le bras du dessus derrière toi.', 'Les genoux restent collés au sol.'], O: [['À plus de 2 poings du sol', .8, 15], ['À 1 ou 2 poings du sol', .93, 50], ['Au sol, épaule en l\'air', 1, 85], ['Au sol, épaule aussi', 1.15, 100]], C: [[25, 15], [14, 50], [0, 85]], ex: 'livre ouvert, 8 par côté'},
  epm: {n: 'Épaules levées', h: 'Dos au mur, bras en haut', q: 'Entre le pouce et le mur', L: ['Dos au mur : fesses, dos et tête touchent.', 'Monte un bras tendu, pouce vers le mur.', 'Le bas du dos ne se creuse pas.'], O: [['Plus de 2 poings', .55, 15], ['1 ou 2 poings', .83, 50], ['Le pouce touche', 1, 85], ['Tout le bras touche', 1.06, 100]], C: [[25, 15], [14, 50], [0, 85]], ex: 'à genoux, mains sur un banc, 3 × 45 s'},
  epd: {n: 'Rotation d\'épaule', h: 'Les mains dans le dos', q: 'Côté = le bras du haut', L: ['Une main passe par-dessus l\'épaule.', 'L\'autre remonte dans le bas du dos.', 'Rapproche les doigts, sans tirer.'], O: [['Plus d\'une main d\'écart', .3, 15], ['Moins d\'une main d\'écart', .65, 50], ['Les doigts se touchent', 1, 85], ['Les doigts se chevauchent', 1.35, 100]], C: [[22, 15], [9, 50], [0, 85], [-6, 100]], ex: 'serviette dans le dos, 3 × 30 s'}
};
// Les noms des anciennes mesures (en degrés, avant la v234), encore visibles dans l'historique.
const MOB_OLD = {chev: 'Cheville', isch: 'Ischios', hanche: 'Avant de la hanche', rot: 'Rotation de hanche', epl: 'Épaule levée', epi: 'Rotation d\'épaule'};
function mobName(k) { return MOB_T[k]?.n || MOB_OLD[k] || ''; }
// Ce qu'on lit : « 9 cm », ou le nom du palier.
function mobVal(k, v, c) { const T = MOB_T[k]; return c != null ? fx(c) + ' cm' : v == null ? '–' : !T ? fx(v) + '°' : T.cm ? fx(v) + ' cm' : T.O[v]?.[0] || '–'; }
function mobTxt(t) { const T = MOB_T[t.k]; return T?.uni || (T && t.G === t.D && t.cG === t.cD) ? mobVal(t.k, t.G, t.cG) + (T.uni ? '' : ' · G et D') : `G ${mobVal(t.k, t.G, t.cG)} · D ${mobVal(t.k, t.D, t.cD)}`; }
// v259 : la même position, au centimètre (T.C : cm → note). Sans règle, le palier touché suffit.
function mobCm(k, c) { const C = MOB_T[k].C; if (c >= C[0][0]) return C[0][1]; for (let i = 1; i < C.length; i++) if (c >= C[i][0]) { const [a, x] = C[i - 1], [b, y] = C[i]; return Math.round(x + (y - x) * (a - c) / (a - b)); } return C.at(-1)[1]; }
function mobLv(k, c) { const p = mobCm(k, c), O = MOB_T[k].O; return O.reduce((m, x, i) => Math.abs(x[2] - p) < Math.abs(O[m][2] - p) ? i : m, 0); }
const mobPut = o => ({G: o.G, D: o.D, ...(o.cG != null ? {cG: o.cG} : {}), ...(o.cD != null ? {cD: o.cD} : {})});
const MOB = {k: null, phase: 'list', G: null, D: null, cG: null, cD: null};
const mobMini = (k, m, i) => `<svg viewBox="0 0 320 196" class="mbm" aria-hidden="true">${MV_K[k].d(m, 0, i)}</svg>`;
function mobPick(k) { Object.assign(MOB, {k, phase: k ? 'ready' : 'list', G: null, D: null, cG: null, cD: null}); }
function mobPane() {
  mobPick(null); OT.demo = false;
  openPane({title: 'Souplesse', inf: 'mob', render: mobHtml});
}
function mobAsk() {
  const T = MOB_T[MOB.k];
  if (T.cm) return `<div class="card mbq"><b>${esc(T.q)}</b><div class="mbcm">${[['G', 'Gauche'], ['D', 'Droite']].map(([s, n]) => `<div><span>${n}</span><div><button type="button" data-mbcm="${s}|-1" aria-label="${n} : 1 cm de moins">−</button><b>${MOB[s] ?? '–'}<small>cm</small></b><button type="button" data-mbcm="${s}|1" aria-label="${n} : 1 cm de plus">+</button></div></div>`).join('')}</div></div>`;
  return `<div class="card mbq"><b>${esc(T.q)}</b>${T.O.map(([t, m, , v], i) => T.uni ? `<button type="button" class="mbo" data-mbo="U|${i}" aria-pressed="${MOB.G === i}">${mobMini(MOB.k, m, v)}<span>${esc(t)}</span></button>`
    : `<div class="mbo">${mobMini(MOB.k, m, v)}<span>${esc(t)}</span>${[['G', 'gauche'], ['D', 'droite']].map(([s, n]) => `<button type="button" data-mbo="${s}|${i}" aria-pressed="${MOB[s] === i}" aria-label="${esc(t)}, ${n}">${s}</button>`).join('')}</div>`).join('')}${T.C ? `<div class="mbrg"><small>Au centimètre, avec une règle</small><div class="mbcm">${(T.uni ? [['U', '']] : [['G', 'Gauche'], ['D', 'Droite']]).map(([s, n]) => { const c = s === 'D' ? MOB.cD : MOB.cG; return `<div>${n ? `<span>${n}</span>` : ''}<div><button type="button" data-mbrg="${s}|-1" aria-label="${n || 'Mesure'} : 1 cm de moins">−</button><b>${c ?? '–'}<small>cm</small></b><button type="button" data-mbrg="${s}|1" aria-label="${n || 'Mesure'} : 1 cm de plus">+</button></div></div>`; }).join('')}</div></div>` : ''}</div>`;
}
const mobOk = () => MOB.G != null && MOB.D != null;
function mobHtml() {
  const T = MOB_T[MOB.k];
  if (!T) return `<div class="mobl">${Object.entries(MOB_T).map(([k, t]) => { const l = xLastT('mob', x => x.k === k); return `<button type="button" class="card" data-mob="${k}">${mobMini(k, 1)}<span><b>${esc(t.n)}</b><small>${l ? `${esc(mobTxt(l))} · ${esc(xAgo(l.date))}` : esc(t.h)}</small></span></button>`; }).join('')}</div>`;
  const H = tests().filter(t => t.type === 'mob' && t.k === MOB.k).sort((a, b) => b.date.localeCompare(a.date));
  return `${mobClip(MOB.k)}${mobAsk()}<button type="button" class="btn" style="margin-top:12px" data-mobsave ${mobOk() ? '' : 'disabled'}>Enregistrer</button>
    ${H.length ? `<div class="sec-label">Mes mesures</div><div class="list">${H.slice(0, 8).map(h => `<div class="row xhist"><span class="l">${esc(cap(fmtShort(h.date)))}<span class="xsub">${esc(mobTxt(h))}</span></span>${oX(h)}</div>`).join('')}</div>` : ''}`;
}
// Redessine sans bouger la page : la vidéo garde sa place et sa lecture.
function mobSet(s, v, c) { if (s === 'U') { MOB.G = MOB.D = v; MOB.cG = MOB.cD = c ?? null; } else { MOB[s] = v; MOB['c' + s] = c ?? null; } oVib(8); const q = document.querySelector('.mbq'); if (q) q.outerHTML = mobAsk(); const b = document.querySelector('[data-mobsave],[data-mbnext]'); if (b) b.disabled = !mobOk(); }

/* ================= ÉQUILIBRE : une jambe, 20 secondes, téléphone contre la poitrine =================
   Le téléphone sent de combien le buste penche : mesure valable sur une jambe, moins fine qu'une plateforme. On compare
   surtout la gauche et la droite, et soi-même d'un mois à l'autre. */
// v259 : 3 essais par jambe, une jambe après l'autre, et leur moyenne. Un seul essai laissait trop de place au hasard.
const EQ = {phase: 'idle', side: 'G', eyes: 'o', res: {}, R: {G: [], D: []}, N: 3, P: {G: [], D: []}, g: null, t0: 0}, EQ_S = 20;
const eqSure = () => { const {G, D} = EQ.res, e = L => L.length > 1 ? oSd(L) / Math.sqrt(L.length - 1) : 0; return Math.abs(G - D) > 1.6 * Math.hypot(e(EQ.R.G), e(EQ.R.D)); };
const eqTrace = (L, on) => { const K = 15, c = 60, pts = L.filter((_, i) => i % 3 === 0).map(([a, b]) => { const r = Math.min(1, Math.hypot(a, b) / K * 3.2), k = r ? r / (Math.hypot(a, b) / K * 3.2) : 0; return `${(c + a / K * 3.2 * k * 52).toFixed(1)},${(c + b / K * 3.2 * k * 52).toFixed(1)}`; }); return `<svg viewBox="0 0 120 120" class="eqt"><circle cx="60" cy="60" r="54"/><circle cx="60" cy="60" r="27"/><path d="M60 6v108M6 60h108"/><polyline points="${pts.join(' ')}"/>${on && pts.length ? `<circle class="dot" cx="${pts.at(-1).split(',')[0]}" cy="${pts.at(-1).split(',')[1]}" r="4.500"/>` : ''}</svg>`; };
function eqPane() { Object.assign(EQ, {phase: 'idle', res: {}, P: {G: [], D: []}, cant: false}); OT.demo = false; openPane({title: 'Équilibre', inf: 'equi', onClose: () => { EQ.phase = 'idle'; moStop(); oHush(); oWake(false); }, render: eqHtml}); }
function eqHtml() {
  if (EQ.phase === 'idle') { const H = tests().filter(t => t.type === 'equi').sort((a, b) => b.date.localeCompare(a.date));
    return `<div class="card otcard"><svg viewBox="0 0 160 110" class="otfig big" role="img" aria-label="Sur une jambe, téléphone contre la poitrine"><path d="M40 102h80" class="g"/><circle cx="80" cy="14" r="8"/><path d="M80 23v36M80 59v42M80 101h10M80 59l16 18-10 16M80 30 66 40l12 4M80 30l14 10-12 4"/><rect x="75.500" y="33" width="9" height="15" rx="2.500" class="ph"/></svg><b class="ott">Sur une jambe</b><ol class="otl"><li>Téléphone tenu contre la poitrine.</li><li>20 secondes à gauche, puis à droite. 3 fois.</li><li>La voix te guide : ne regarde pas l'écran.</li></ol></div>
      <div class="seg" style="margin:12px 0">${[['o', 'Yeux ouverts'], ['f', 'Yeux fermés']].map(([v, n]) => `<button type="button" data-eqeyes="${v}" aria-pressed="${EQ.eyes === v}">${n}</button>`).join('')}</div>
      ${oGo('eqgo', 'Commencer', EQ.cant)}
      ${H.length ? `<div class="sec-label">Mes mesures</div><div class="list">${H.slice(0, 8).map(h => `<div class="row xhist"><span class="l">${esc(cap(fmtShort(h.date)))}<span class="xsub">${h.eyes === 'f' ? 'yeux fermés' : 'yeux ouverts'}</span></span><b class="num">G ${fx(h.G, 1)}° · D ${fx(h.D, 1)}°</b>${oX(h)}</div>`).join('')}</div>` : ''}`; }
  if (EQ.phase === 'done') { const {G, D} = EQ.res, gap = Math.abs(G - D) / Math.max(.1, Math.min(G, D)) * 100, w = G > D ? 'gauche' : 'droite';
    return `<div class="card otcard">${oDemoTag()}<div class="xtwo"><div>${eqTrace(EQ.P.G)}<b>${fx(G, 1)}°</b><span>gauche</span></div><div>${eqTrace(EQ.P.D)}<b>${fx(D, 1)}°</b><span>droite</span></div></div><p class="otsay">${gap > 30 && eqSure() ? `Sur la jambe ${w}, ton buste bouge ${fx(gap)} % de plus. Ajoute 2 × 30 s de ce côté à l'échauffement.` : 'Les deux jambes tiennent pareil. C\'est équilibré.'}</p></div>
      <button type="button" class="btn" data-eqsave ${OT.demo ? 'disabled' : ''}>Enregistrer</button><button type="button" class="btn ghost" style="margin-top:8px" data-eqgo="${OT.demo ? 'demo' : 'go'}">Refaire</button>`; }
  return `<div class="card otcard run">${oDemoTag()}<p class="otside">${EQ.side === 'G' ? 'Jambe gauche' : 'Jambe droite'}${EQ.N > 1 ? ` · ${EQ.R[EQ.side].length + 1} sur ${EQ.N}` : ''}</p>${oRing('eqr', String(EQ_S), 'secondes', 0)}<div id="eqt" class="eqlive">${eqTrace([])}</div></div><button type="button" class="btn ghost" data-eqstop>Arrêter</button>`;
}
async function eqStart(demo) {
  OT.demo = demo; rcAudio(); Object.assign(EQ, {phase: 'wait', side: 'G', res: {}, R: {G: [], D: []}, N: demo ? 1 : 3, P: {G: [], D: []}, g: null, cant: false}); paneRender(); $('#pane-scroll').scrollTop = 0; oWake(true); eqSide('G');
  const amp = {G: .75, D: 1.25}, w = [.31, .73, 1.37, 2.1], ph = w.map(() => Math.random() * 6), ph2 = w.map(() => Math.random() * 6);
  const sig = demo ? t => { const A = amp[EQ.side] || 1, s = (p, k) => w.reduce((a, f, i) => a + Math.sin(2 * Math.PI * f * t + p[i]) / (i + 1), 0) * A * k, a = s(ph, 1) * Math.PI / 180, b = s(ph2, .8) * Math.PI / 180; return [9.81 * Math.sin(a), 9.81 * Math.cos(a) * Math.cos(b), 9.81 * Math.sin(b)]; } : null;
  const r = await moStart(eqFeed, sig); if (r !== 'ok' && r !== 'off') { EQ.phase = 'idle'; EQ.cant = true; oWake(false); moFail(r); paneRender(); }
}
function eqSide(s) { EQ.side = s; EQ.phase = 'wait'; EQ.t0 = 0; EQ.g = null; EQ.until = performance.now() + (OT.demo ? 1000 : 5000); paneRender(); oSay(s === 'G' ? `${EQ.R.G.length ? 'Change de jambe. ' : ''}Jambe gauche.${EQ.eyes === 'f' ? ' Ferme les yeux.' : ''}` : 'Change de jambe. Jambe droite.'); }
function eqFeed(t, x, y, z) {
  if (EQ.phase === 'wait') { if (performance.now() >= EQ.until) { EQ.phase = 'run'; EQ.t0 = t; EQ.g = null; EQ.B = []; oBeep(880, .15); } return; }
  if (EQ.phase !== 'run') return;
  EQ.g = EQ.g ? EQ.g.map((v, i) => v + ([x, y, z][i] - v) * .4) : [x, y, z]; const [a, b, c] = EQ.g, n = Math.hypot(a, b, c) || 9.81;
  // Le buste : de combien il penche sur le côté, et d'avant en arrière, quelle que soit la façon de tenir le téléphone.
  EQ.B.push([a / n, b / n, c / n]); const s = (t - EQ.t0) / 1000, L = eqAng(EQ.B);
  if (EQ.B.length % 6 === 0) { oRingSet('eqr', String(Math.max(0, Math.ceil(EQ_S - s))), null, s / EQ_S); const e = document.getElementById('eqt'); if (e) e.innerHTML = eqTrace(L.slice(-420), true); }
  if (s < EQ_S) return;
  const q = L.slice(30); EQ.P[EQ.side] = q; EQ.R[EQ.side].push(+Math.hypot(oSd(q.map(p => p[0])), oSd(q.map(p => p[1]))).toFixed(2)); EQ.res[EQ.side] = +oMean(EQ.R[EQ.side]).toFixed(2); oBeep(1180, .2); oVib(40);
  if (EQ.side === 'G') eqSide('D'); else if (EQ.R.D.length < EQ.N) eqSide('G'); else { EQ.phase = 'done'; moStop(); oWake(false); paneRender(); oSay('Terminé.'); }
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
const FRA = {phase: 'idle', J: [], B: [], end: 0, N: 3};
const fraRef = (d, h0) => { const L = tests().filter(t => t.type === 'frais' && t.date < d && t.date >= addDays(d, -42)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8); return L.length >= 3 ? {m: oMean(L.map(t => +t.h)), n: L.length} : {m: null, n: L.length}; };
// v259 : la première fois, 6 sauts : ils donnent sa marge à lui (l'écart d'un saut à l'autre). Ensuite 3, et leur moyenne. En dessous de cette marge,
// une baisse est du hasard. S'y ajoutent 2 %, la hauteur qui change toute seule d'un jour à l'autre (Claudino 2017).
const fraN = () => tests().some(t => t.type === 'frais' && (t.L || []).length >= 5) ? 3 : 6;
const fraSd = () => { const L = tests().filter(t => t.type === 'frais' && (t.L || []).length >= 3).slice(-8).map(t => (oSd(t.L) / oMean(t.L) * 100) ** 2 * t.L.length / (t.L.length - 1)); return L.length ? Math.sqrt(oMean(L)) : 4; };
const fraLim = (n = 6) => clamp(1.64 * Math.hypot(fraSd() * Math.sqrt((1 + 1 / Math.max(3, n)) / 3), 2), 4, 8);
const fraD = t => { const r = fraRef(t.date); return r.m ? (t.h - r.m) / r.m * 100 : null; };
function fraWord(t) { const d = fraD(t); return d == null ? `Repère ${fraRef(t.date).n + 1}/3` : (m => d >= m ? 'Très frais' : d > -m ? 'Frais' : d > -2 * m ? 'Un peu fatigué' : 'Fatigué')(fraLim(fraRef(t.date).n)); }
const fraTxt = t => { const d = fraD(t), m = fraLim(fraRef(t.date).n); return d == null ? 'Fais ce test 3 matins : l\'appli connaîtra ta normale.' : d > -m ? 'Tu peux pousser aujourd\'hui.' : d > -2 * m ? 'Garde l\'intensité, enlève une série ou une course.' : 'Baisse le volume d\'un tiers, garde la vitesse.'; };
function fraPane() { Object.assign(FRA, {phase: 'idle', J: [], cant: false}); OT.demo = false; openPane({title: 'Fraîcheur', inf: 'frais', onClose: () => { FRA.phase = 'idle'; moStop(); oHush(); oWake(false); }, render: fraHtml}); }
function fraHtml() {
  if (FRA.phase === 'idle') { const H = tests().filter(t => t.type === 'frais').sort((a, b) => b.date.localeCompare(a.date));
    return `<div class="card otcard"><svg viewBox="0 0 160 110" class="otfig big" role="img" aria-label="Un saut, téléphone contre la poitrine"><path d="M40 104h80" class="g"/><circle cx="80" cy="12" r="8"/><path d="M80 21v32M80 53l-6 20 2 18M80 53l6 20-2 18M76 91l-5 3M84 91l5 3M80 28 67 37l11 4M80 28l13 9-11 4"/><rect x="75.500" y="30" width="9" height="15" rx="2.500" class="ph"/><path d="M52 98V70M47 75l5-5 5 5M108 98V70M103 75l5-5 5 5" class="a"/></svg><b class="ott">${fraN()} sauts, à fond</b><ol class="otl"><li>Téléphone serré à deux mains contre la poitrine.</li><li>${fraN()} sauts le plus haut possible, 10 s entre chaque.</li><li>Jambes tendues à l'atterrissage.</li></ol></div>
      ${oGo('frago', 'Commencer', FRA.cant)}
      <div class="list" style="margin-top:12px"><button type="button" class="rowbtn" data-vatest="cmj"><span><b>Mesurer ma vraie détente</b><span class="meta">Avec une vidéo au ralenti, le plus précis.</span></span>${ICON.chev}</button></div>
      ${H.length ? `<div class="sec-label">Mes matins</div><div class="card">${xCurve([...H].reverse().slice(-14).map(h => ({d: h.date, v: +h.h, ok: true})), v => fx(v, 1) + ' cm') || ''}<div class="list" style="margin-top:6px">${H.slice(0, 6).map(h => `<div class="row xhist"><span class="l">${esc(cap(fmtShort(h.date)))}</span><span class="small">${fx(h.h, 1)} cm</span><b class="num">${esc(fraWord(h))}</b>${oX(h)}</div>`).join('')}</div></div>` : ''}`; }
  if (FRA.phase === 'done') { const t = {type: 'frais', date: TODAY, h: +oMean(FRA.J.map(j => j.h)).toFixed(1)}, d = OT.demo ? -2.1 : fraD(t), W = OT.demo ? 'Frais' : fraWord(t);
    return `<div class="card otcard">${oDemoTag()}<b class="xbigv" style="font-size:2.200rem">${esc(W)}</b><p class="otsay">${esc(OT.demo ? 'Tu peux pousser aujourd\'hui.' : fraTxt(t))}</p><div class="stats"><div><b>${fx(t.h, 1)}</b><span>cm, moyenne</span></div><div><b>${d == null ? '–' : (d > 0 ? '+' : '−') + fx(Math.abs(d), 1) + ' %'}</b><span>face à ta normale</span></div><div><b>± ${fx(fraLim(fraRef(TODAY).n), 0)} %</b><span>ta marge</span></div></div><div class="otbars">${FRA.J.map(j => `<span><i style="height:${Math.round(j.h / Math.max(...FRA.J.map(x => x.h)) * 58)}px"></i>${fx(j.h, 1)}</span>`).join('')}</div></div>
      <button type="button" class="btn" data-frasave ${OT.demo ? 'disabled' : ''}>Enregistrer</button><button type="button" class="btn ghost" style="margin-top:8px" data-frago="${OT.demo ? 'demo' : 'go'}">Refaire</button>`; }
  return `<div class="card otcard run">${oDemoTag()}<p class="otside" id="fram">${FRA.phase === 'wait' ? 'Ne bouge plus' : 'Saute !'}</p>${oRing('frar', FRA.J.length ? fx(FRA.J.at(-1).h, 1) : '–', FRA.J.length ? 'cm' : 'prêt', FRA.J.length / FRA.N)}<div class="otdots">${Array.from({length: FRA.N}, (_, i) => `<i class="${i < FRA.J.length ? 'on' : ''}"></i>`).join('')}</div></div>${FRA.J.length === FRA.N - 1 ? `<button type="button" class="btn" data-frakeep style="margin-bottom:8px">Garder ces ${FRA.J.length} sauts</button>` : ''}<button type="button" class="btn ghost" data-frastop>Arrêter</button>`;
}
// Le geste d'un saut vu par le capteur (en g), pour la démonstration et les contrôles : élan, poussée, vol, choc.
function fraFake(t, T, tf) { const e = [[0, 1], [.28, .55], [.45, 1.1], [.62, 2.1], [.8, 2.25], [.88, 1.5], [.905, .5], [.93, .06], [.905 + tf - .012, .06], [.905 + tf, .5], [.905 + tf + .03, 3.6], [.905 + tf + .12, 1.7], [.905 + tf + .4, 1]], u = t - T; if (u <= 0 || u >= e.at(-1)[0]) return 1; const i = e.findIndex(p => p[0] > u), [a, x] = e[i - 1], [b, y] = e[i]; return x + (y - x) * (u - a) / (b - a); }
async function fraStart(demo) {
  OT.demo = demo; rcAudio(); Object.assign(FRA, {phase: 'wait', J: [], B: [], end: 0, N: demo ? 3 : fraN(), cant: false, until: performance.now() + (demo ? 900 : 4500), ready: 0}); paneRender(); $('#pane-scroll').scrollTop = 0; oSay('Ne bouge plus.'); oWake(true);
  const TF = [.585, .592, .58], T0 = [2, 5, 8]; const sig = demo ? t => { const i = T0.findIndex(x => t >= x && t < x + 2.600), a = (i < 0 ? 1 : fraFake(t, T0[i], TF[i])) + (Math.random() - .5) * .03; return [0, 9.81 * a, 0]; } : null;
  const r = await moStart(fraFeed, sig); if (r !== 'ok' && r !== 'off') { FRA.phase = 'idle'; FRA.cant = true; oWake(false); moFail(r); paneRender(); }
}
function fraFeed(t, x, y, z) {
  const a = Math.hypot(x, y, z) / 9.81, B = FRA.B; B.push({t, a}); if (B.length > 400) B.splice(0, 200);
  if (FRA.phase === 'wait' && performance.now() >= FRA.until) { FRA.phase = 'run'; FRA.end = 0; paneRender(); oBeep(880, .12); oSay('Saute quand tu veux.'); return; }
  if ((FRA.phase !== 'run' && FRA.phase !== 'wait') || t < FRA.ready) return;
  const h = fraJump(FRA, t, a); if (h == null) return; FRA.phase = 'run';   // un saut parti pendant « Ne bouge plus » compte aussi
  FRA.J.push({h, tf: FRA.tf}); FRA.ready = t + 400; oBeep(1180, .16); oVib(40);
  if (FRA.J.length < FRA.N) { paneRender(); oSay(`${fx(h)}. ${FRA.J.length < FRA.N - 1 ? 'Encore.' : 'Le dernier.'}`); return; }
  FRA.phase = 'done'; moStop(); oWake(false); paneRender(); oSay('Terminé.');
}
// Au choc, on relit la seconde d'avant (v261). Le saut est un creux entre une poussée et un choc. Avant, une seule mesure bruitée dans le creux, un téléphone un peu
// lâche, ou l'élan juste avant (lui aussi un petit creux) pouvaient faire manquer le saut.
const FRL = .72;
function fraJump(o, t, a) {
  const B = o.B, n = B.length; if (n < 30 || a < 1.3) return null;
  const m = i => { const p = B[i - 1]?.a ?? B[i].a, q = B[i].a, r = B[i + 1]?.a ?? q; return Math.max(Math.min(p, q), Math.min(Math.max(p, q), r)); };
  let e = n - 1; while (e > 1 && m(e - 1) > FRL && t - B[e - 1].t < 120) e--; if (m(e - 1) > FRL) return null;
  let i = e - 1; while (i > 2 && m(i - 1) <= FRL) i--;
  // Un passage de 2 mesures au plus au-dessus de la limite, en plein vol, ne coupe pas le vol.
  for (let k = 0; k < 3; k++) { let j = i - 1; while (j > 2 && i - j <= 2 && m(j) > FRL) j--; if (m(j) <= FRL && Math.max(...B.slice(j + 1, i).map(b => b.a)) < 1.2) { i = j; while (i > 2 && m(i - 1) <= FRL) i--; } else break; }
  if (B[i].t <= (o.end || 0)) return null; const cross = (p, q) => q.a === p.a ? q.t : p.t + clamp((.5 - p.a) / (q.a - p.a), 0, 1) * (q.t - p.t), t1 = cross(B[i - 1], B[i]), tf = (cross(B[e - 1], B[e]) - t1) / 1000;
  if (tf < .25 || tf > .85 || oMean(B.slice(i + 1, e - 1).map(b => b.a)) > .56 || Math.max(...B.filter(b => b.t < t1 && b.t > t1 - 260).map(b => b.a)) < 1.35) return null;
  o.end = t; o.tf = tf; return +(9.81 * tf * tf / 8 * 100).toFixed(1);
}

/* ================= MÉTRONOME : un bip par appui =================
   Pour travailler sa fréquence sans la forcer : on part de la sienne (mesurée sur ses vidéos) et on monte de 3 à 5 %.
   L'étude faite sur 40 m va de −10 à +10 % : l'appli s'arrête là. Un bip = un pied qui touche. */
const MTR = {f: 0, kind: 'course', one: false, run: null, t: null};
// Seulement ses vidéos fiables : une vidéo floue donnait 5,45 appuis par seconde au lieu de 4,1 (corrigé en v241).
function mtrBase() { const L = TV.list().filter(v => v.kind !== 'lift' && !TV.old(v) && v.an?.rel?.ok !== false && +v.an?.key?.fq > 3 && +v.an.key.fq < 5.6).map(v => +v.an.key.fq); return L.length ? {f: +Math.max(...L).toFixed(2), mine: true} : {f: 4.3, mine: false}; }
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
function reaPane() { Object.assign(REA, {phase: 'idle', T: [], cant: false}); OT.demo = false; openPane({title: 'Jeux de réaction', inf: 'jeux', onClose: reaStop, render: reaHtml}); }
function reaStop() { REA.tok++; REA.phase = 'idle'; clearTimeout(REA.to); if (REA.run) { REA.run.on = false; try { REA.run.src?.stop(); } catch (e) {} REA.run = null; } moStop(); oHush(); oWake(false); }
// v259 : son niveau = le milieu de ses 3 dernières fois. Une seule partie dépend trop du hasard. Le retard ajouté à la main (écouteurs) compte ici aussi.
function reaLvl(m) { const L = tests().filter(t => t.type === 'jeu' && t.mode === m && t.med > 0).sort((a, b) => a.date.localeCompare(b.date)).slice(-3); return L.length === 3 ? {v: oMed(L.map(t => +t.med)), n: 3} : null; }
const reaStat = () => { const ok = REA.T.filter(x => x.ms != null && !x.err).map(x => x.ms); return {med: oMed(ok), best: ok.length ? Math.min(...ok) : null, err: REA.T.filter(x => x.err).length, sd: ok.length > 2 ? oSd(ok) : null, n: ok.length}; };
function reaHtml() {
  const M = REA_M.find(x => x[0] === REA.mode), s = reaStat();
  if (REA.phase === 'idle') { const H = tests().filter(t => t.type === 'jeu' && t.mode === REA.mode).sort((a, b) => a.date.localeCompare(b.date));
    return `<div class="reag">${REA_M.map(([k, n]) => `<button type="button" class="chip" data-ream="${k}" aria-pressed="${REA.mode === k}">${n}</button>`).join('')}</div>
      <div class="card otcard"><b class="ott">${esc(M[1])}</b><p class="otsay">${esc(M[2])}.</p></div>
      ${REA.mode === 'dep' ? oGo('reago', 'Commencer', REA.cant) : `<button type="button" class="btn" data-reago="go">Commencer : ${REA.N} essais</button>`}
      ${H.length ? `<div class="sec-label">Ma progression</div><div class="card">${reaLvl(REA.mode) ? `<div class="chead"><span class="eyebrow">Le milieu de tes 3 dernières fois</span><b class="num">${rcMs(reaLvl(REA.mode).v)}</b></div>` : `<p class="xnote" style="margin:0 0 6px">Encore ${3 - Math.min(2, H.length)} fois pour connaître ton niveau.</p>`}${xCurve(H.slice(-12).map(h => ({d: h.date, v: +h.med, ok: true})), v => Math.round(v) + ' ms') || ''}<div class="list">${[...H].reverse().slice(0, 6).map(h => `<div class="row xhist"><span class="l">${esc(cap(fmtShort(h.date)))}</span><b class="num">${rcMs(h.med)}</b>${oX(h)}</div>`).join('')}</div></div>` : ''}`; }
  if (REA.phase === 'done') return `<div class="card otcard">${oDemoTag()}<b class="xbigv" style="font-size:2.600rem">${s.med == null ? '–' : Math.round(s.med) + ' ms'}</b><p class="otsay">${esc(s.med == null ? 'Aucun essai bon : prends ton temps.' : s.err > 2 ? 'Vite, mais trop d\'erreurs. Sois juste d\'abord.' : 'Le milieu de tes essais : c\'est lui qu\'il faut baisser.')}</p>
      <div class="stats"><div><b>${s.best == null ? '–' : Math.round(s.best)}</b><span>meilleur, ms</span></div><div><b>${s.sd == null ? '–' : '± ' + Math.round(s.sd)}</b><span>régularité, ms</span></div><div><b>${s.err}</b><span>erreur${s.err > 1 ? 's' : ''}</span></div></div>
      <div class="otbars rea">${REA.T.map(x => `<span class="${x.err ? 'no' : ''}"><i style="height:${x.ms == null || x.err ? 6 : Math.max(8, Math.min(58, x.ms / 8))}px"></i></span>`).join('')}</div></div>
      <button type="button" class="btn" data-reasave ${OT.demo || s.med == null ? 'disabled' : ''}>Enregistrer</button><button type="button" class="btn ghost" style="margin-top:8px" data-reago="${OT.demo ? 'demo' : 'go'}">Refaire</button>`;
  if (REA.mode === 'dep') return `<div class="card otcard run">${oDemoTag()}<p class="otside" id="reas">Mets-toi en place</p>${oRing('rear', REA.T.length ? (REA.T.at(-1).err ? 'Faux' : Math.round(REA.T.at(-1).ms)) + '' : '–', REA.T.length && !REA.T.at(-1).err ? 'ms' : REA.T.length ? 'départ' : '3 départs', REA.T.length / 3)}<div class="otdots">${[0, 1, 2].map(i => `<i class="${i < REA.T.length ? 'on' : ''}"></i>`).join('')}</div></div><button type="button" class="btn ghost" data-reastop>Arrêter</button>`;
  return `<div class="reapad ${REA.mode}" id="reapad" data-nodrag role="button" aria-label="Zone de réaction">${REA.mode === 'cote' ? '<i class="g"></i><i class="d"></i>' : ''}<b id="reab">Prépare-toi</b><small id="rean">0 / ${REA.N}</small></div><button type="button" class="btn ghost" style="margin-top:10px" data-reastop>Arrêter</button>`;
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
    REA.to = setTimeout(() => { if (tok !== REA.tok || !REA.cur) return; REA.cur.at = rcPerf(T) + (+rcCfg().lat || 0); REA.to = setTimeout(() => reaEnd(tok, null), no ? 900 : 1500); }, d); return; }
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
function suePane() { const g = logsOn(TODAY).at(-1); SUE = {av: '', ap: '', bu: '', pi: '', mn: g?.min || ''}; openPane({title: 'Eau perdue', inf: 'sueur', render: sueHtml}); }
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
  if ((b = at('[data-mob]'))) { mobPick(b.dataset.mob); paneRender(); $('#pane-scroll').scrollTop = 0; return; }
  if ((b = at('[data-mbo]'))) { const [s, i] = b.dataset.mbo.split('|'); mobSet(s, +i); return; }
  if ((b = at('[data-mbcm]'))) { const [s, d] = b.dataset.mbcm.split('|'), v = MOB[s]; mobSet(s, v == null ? 8 : Math.max(0, Math.min(MOB_T[MOB.k].max, v + +d))); return; }
  if ((b = at('[data-mbrg]'))) { const [s, d] = b.dataset.mbrg.split('|'), C = MOB_T[MOB.k].C, i = s === 'D' ? 'D' : 'G', c0 = MOB['c' + i], v = MOB[i], near = v == null ? C[1] : C.reduce((m, x) => Math.abs(x[1] - MOB_T[MOB.k].O[v][2]) < Math.abs(m[1] - MOB_T[MOB.k].O[v][2]) ? x : m), c = c0 == null ? near[0] : Math.max(C.at(-1)[0] - 15, Math.min(60, c0 + +d)); mobSet(s, mobLv(MOB.k, c), c); return; }
  if (at('[data-mobsave]')) { if (mobOk() && await oSaveT({type: 'mob', k: MOB.k, ...mobPut(MOB)})) { mobPick(null); paneRender(); } return; }
  if ((b = at('[data-eqeyes]'))) { EQ.eyes = b.dataset.eqeyes; paneRender(); return; }
  if ((b = at('[data-eqgo]'))) { eqStart(b.dataset.eqgo === 'demo'); return; }
  if (at('[data-eqstop]')) { moStop(); oHush(); oWake(false); EQ.phase = 'idle'; paneRender(); return; }
  if (at('[data-eqsave]')) { if (await oSaveT({type: 'equi', G: EQ.res.G, D: EQ.res.D, eyes: EQ.eyes, LG: EQ.R.G, LD: EQ.R.D})) { EQ.phase = 'idle'; paneRender(); } return; }
  if ((b = at('[data-frago]'))) { fraStart(b.dataset.frago === 'demo'); return; }
  if (at('[data-frakeep]')) { FRA.phase = 'done'; moStop(); oWake(false); paneRender(); return; }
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
