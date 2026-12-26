/* ================= La note du coach, sous chaque exercice · le mot de chaque bloc de sprint =================
   Demande d'Oscar (23/12/2026) : « en dessous de chaque exercice, la petite note du coach ».
   · Muscu : la vitesse voulue en UN mot, sur une échelle de 5 (un mot plus fort = il faut aller plus vite), puis une
     consigne courte : le réglage qu'on oublie (hauteur de la box, en chaussettes…) ou une image à garder en tête.
     Une charge plus légère que la dernière fois, exprès pour la vitesse, est dite : sans ça, elle semble « juste trop facile ».
   · Sprint : un mot, deux au plus, par bloc principal. Pas de phrase, et rien sur le bloc technique.
   La note écrite dans la séance passe toujours devant. Sans note (ou trop longue pour être lue à la barre), celle-ci est
   écrite d'après l'exercice, sa charge et la séance ; le texte entier reste à un toucher.
   Pousser le plus vite possible fait plus progresser qu'à demi-vitesse, à charge égale (Pareja-Blanco 2014). */
const CN_SPD = ['', 'Lent', 'Contrôlé', 'Rapide', 'Explosif', 'Éclair'];
const CN_WHAT = ['', 'Tu montes en 2 secondes ou plus : tu sens chaque centimètre.', 'Tu maîtrises tout, sans élan. La vitesse ne compte pas.', 'Tu pousses le plus vite possible. La charge est lourde, elle monte lentement quand même.', 'La charge part d\'un coup. Dès qu\'elle ralentit, tu arrêtes la série.', 'Ta vitesse maximale. La charge est légère exprès : va plus vite, n\'ajoute pas de poids.'];
/* Par exercice : [vitesse de base (0 = on tient, sans mot), consigne, ce que la note doit toujours dire (hauteur, ballon…)].
   {d} : secondes de descente écrites dans la séance ; {b} : pause en bas ; {h} : pause en haut. */
const CN_EX = {
  squat: [0, 'Repousse le sol d\'un coup. Stop si la barre ralentit.'], fsquat: [0, 'Coudes hauts, repousse le sol d\'un coup.'], halfsquat: [0, 'Descends à mi-hauteur, repars tout de suite.'],
  boxsquat: [0, 'Box au niveau du parallèle. Pose-toi sans rebondir, repars.', /box|parall/i], pausesquat: [0, '{b:2} s immobile en bas, puis repars d\'un coup.'], pinsquat: [0, 'Barre arrêtée sur les sécurités, monte d\'un coup.'],
  beltsquat: [0, 'Buste droit, repousse le sol d\'un coup.'], legpress: [0, 'Pieds au milieu, bas du dos collé au dossier.'], legpress1: [0, 'Pied au milieu, bas du dos collé au dossier.'], hacksquat: [0, 'Dos collé au dossier, repousse la plateforme.'], goblet: [0, 'Haltère contre la poitrine, coudes entre les genoux en bas.'],
  bss: [0, 'Banc à hauteur de genou, remonte d\'un coup.', /banc|genou/i], bssmach: [0, 'Pied arrière sur le support, remonte d\'un coup.'], lmdrive: [4, 'Repousse le sol, finis genou haut, grandi.'], lmthruster: [4, 'Squat puis bras tendus, d\'un seul geste.'], lmjerk: [4, 'Petite flexion rapide, fends-toi et lance la barre.'], db_landmine_linear_jammer: [4, 'Pousse le sol, puis lance la barre devant toi.'], landminepress: [0, 'Une main, côtes basses. Finis le bras loin devant.'], splitsquat: [0, 'Descends droit, remonte d\'un coup sur le pied avant.'], lunge: [0, 'Grand pas, le genou arrière frôle le sol.'], revlunge: [0, 'Grand pas en arrière, repousse le sol devant.'],
  stepup: [0, 'Banc à hauteur de genou. Monte sans élan du pied au sol.', /banc|box|hauteur/i], stepuphi: [4, 'Box à hauteur de genou. Finis genou haut, grandi.', /banc|box|hauteur/i], stepdown: [1, 'Descends en {d:3} s, genou au-dessus du pied.'], petersen: [2, 'Petite marche, genou au-dessus des orteils.'],
  legext: [0, '1 s jambes tendues en haut, redescends en {d:2} s.'], legext1: [0, '1 s jambe tendue en haut, redescends en {d:2} s.'], legext_iso1: [0, 'Genou à 60°. Pousse fort sans bouger.'],
  calf: [0, '1 s en haut sur le gros orteil, redescends en {d:2} s.'], slcalf: [0, '1 s en haut sur le gros orteil, redescends en {d:2} s.'], seatcalf: [0, 'Talon tout en bas {b:1} s, puis monte vite.'], legpresscalf: [0, 'Talon tout en bas {b:1} s, puis monte vite.'], db_barbell_seated_calf_raise: [0, 'Coussin sous la barre. Talon tout en bas {b:1} s, puis monte vite.'], soleusbent: [2, 'Avant-pied sur un disque, talon tout en bas {b:1} s.'], isocalf: [0, 'En chaussettes. Talon haut, ne descends pas d\'un cm.', /chaussette|pieds? nus?/i], alfredson: [1, 'Monte à deux pieds, descends sur un en 3 s.'],
  sledpush: [3, 'Penché, bras tendus, pousse loin derrière.'], sleddrag: [2, 'Petits pas en arrière, genoux fléchis, corde tendue.'], wallsit: [0, 'Cuisses à l\'horizontale, dos collé au mur.'], isosquat_rack: [0, 'Monte la force en 1 s, puis pousse sans bouger.'],
  deadlift: [0, 'Barre collée aux jambes, repousse le sol.'], hbdl: [0, 'Repousse le sol, finis grand.'], sumodl: [0, 'Genoux vers l\'extérieur, repousse le sol.'], rdl: [0, 'Semelles plates. Recule les hanches, barre collée.'], dbrdl: [0, 'Semelles plates. Recule les hanches, haltères collés.'], sldl: [2, 'Hanches de face, le dos reste plat.'], isodl_rack: [0, 'Bras longs. Tire fort dès la 1re seconde.'], goodmorning: [2, 'Recule les hanches, dos plat, genoux souples.'],
  hipthrust: [0, 'Talons sous les genoux, {h:1} s serré en haut.'], hipthrust_m: [0, 'Talons sous les genoux, {h:1} s serré en haut.'], slhipthrust: [0, 'Talon sous le genou, bassin qui reste de niveau.'], glutebridge: [0, 'Talons sous les genoux, {h:1} s serré en haut.'],
  legcurl: [0, 'Monte vite, redescends en {d:3} s.'], legcurl1: [0, 'Monte vite, redescends en {d:3} s.'], seatcurl: [0, 'Monte vite, redescends en {d:3} s.'], legcurl_iso1: [0, 'Monte la force en 1 s, puis tiens sans bouger.'], ballcurl: [2, 'Bassin haut du début à la fin.'], slider: [2, 'Bassin haut, glisse en {d:3} s.'], nordic: [1, 'Freine le plus longtemps possible.'], hamiso: [0, 'Talons enfoncés, bassin haut, ne bouge plus.'], glutecable: [2, 'Pousse le talon loin derrière, dos immobile.'],
  kbswing: [4, 'La hanche lance, les bras suivent.'], kbswing1: [4, 'La hanche lance, le bras suit.'], lumbar: [2, 'Arrête-toi aligné, sans cambrer.'], back45sl: [2, 'Arrête-toi aligné, sans cambrer.'],
  tib: [2, 'En chaussettes, talons à 30 cm du mur, pointes hautes.', /chaussette|pieds? nus?|\d ?cm/i], tibkb: [1, 'Chaussures aux pieds. Pointe haute, descends en {d:2} s.'], copen: [0, 'Pied sur le banc, bassin à hauteur des épaules.'], copenshort: [0, 'Genou sur le banc, bassin haut, corps droit.', /bassin|corps/i], adductor: [2, 'Serre vite, rouvre en {d:3} s.'], hipabd: [2, 'Ouvre vite, referme en {d:3} s.'],
  psoasmarch: [4, 'Genou à la hanche d\'un coup, l\'autre jambe tendue.'], hipflex: [4, 'Genou à la hanche d\'un coup, tiens-toi grand.'], psoashold: [0, 'Genou plus haut que la hanche, ne bouge plus.'], g_hp_e_de: [4, 'Genou plus haut que la hanche, tiens-toi grand.'], spanish: [0, 'Tibias verticaux, buste droit, élastique bien tendu.'],
  balance: [0, 'Pieds nus, regarde droit devant.'], shortfoot: [0, 'Pieds nus. Raccourcis le pied sans plier les orteils.'], monster: [2, 'Élastique toujours tendu, petits pas, genoux ouverts.'], facepull: [2, 'Coudes hauts, tire vers le front.'],
  pclean: [4, 'Barre collée aux cuisses, puis saute.'], hclean: [4, 'Pars au-dessus des genoux, saute avec la barre.'], clean: [4, 'Barre collée, accélère après les genoux.'], cj: [4, 'Barre collée, accélère après les genoux.'], blockclean: [4, 'Bras longs, saute avec la barre.'], dbclean: [4, 'Haltères collés aux cuisses, puis saute.'], kbclean: [4, 'La hanche lance, le coude reste près du corps.'],
  psnatch: [4, 'Barre collée aux cuisses, saute, bras tendus.'], hangsnatch: [4, 'Pars au-dessus des genoux, saute, bras tendus.'], snatch: [4, 'Barre collée, accélère après les genoux.'], dbsnatch: [4, 'L\'haltère reste près du corps, puis perce le plafond.'], kbsnatch: [4, 'La hanche lance, le bras se tend en haut.'],
  cleanpull: [4, 'Bras longs, finis grand sur les pointes.'], snatchpull: [4, 'Bras longs, finis grand sur les pointes.'], highpull: [4, 'Finis grand, coudes plus hauts que la barre.'], jumpshrug: [4, 'Bras longs, saute avec la barre.'], pushpress: [4, 'Petite flexion rapide, la barre décolle des épaules.'], pushjerk: [4, 'Petite flexion rapide, passe sous la barre.'], splitjerk: [4, 'Petite flexion rapide, fends-toi sous la barre.'],
  boxjump: [4, 'Box à 70 % de ton max. Saute au plus haut, redescends en marchant.', /box (à|de|:)|\d ?cm|\d ?%/i], seatbox: [4, 'Box à 70 % de ton max. Pars assis, sans élan.', /box (à|de|:)|\d ?cm|\d ?%/i], slbox: [4, 'Box à 50 % de ton max. Redescends en marchant.', /box (à|de|:)|\d ?cm|\d ?%/i],
  jsquat: [4, 'Le plus haut possible, reçois-toi sans bruit.'], trapjump: [4, 'Le plus haut possible, reçois-toi sans bruit.'], cmj: [4, 'Le plus haut possible, mains sur les hanches.'], sqjump: [4, '2 s immobile en bas, puis saute.'], broadjump: [4, 'Saute loin devant, tiens la réception 2 s.'], pogo: [4, 'Sol brûlant : repars tout de suite, genoux presque tendus.'], hurdlehop: [4, 'Sol brûlant : repars tout de suite.'], dropjump: [4, 'Box de 30 cm. Tombe sans sauter, repars tout de suite.', /\d ?cm/i], bounds: [4, 'Pousse loin derrière à chaque appui.'], skips: [4, 'Genou haut, monte le plus haut possible.'],
  mbchest: [4, 'Traverse le mur. Mur à 2 m, ballon de 3 à 5 kg.', /\d ?kg/i], g_lb_mb_po: [4, 'Traverse le mur. Mur à 2 m, ballon de 3 à 5 kg.', /\d ?kg/i], mbkneel: [4, 'Traverse le mur. Mur à 2 m, ballon de 3 à 5 kg.', /\d ?kg/i], mbslam: [4, 'Casse le sol.'], mbrot: [4, 'La hanche tourne avant les bras. Ballon de 3 à 5 kg.', /\d ?kg/i], mbscoop: [4, 'Pousse le sol, bras longs. Ballon de 3 à 5 kg.', /\d ?kg/i], medball: [4, 'Tout le corps lance. Ballon de 3 à 5 kg.', /\d ?kg/i], mbstart: [4, 'Pars comme aux blocs, lance loin devant. Ballon de 3 à 5 kg.', /\d ?kg/i],
  bench: [0, 'Pieds ancrés, descends en {d:2} s, repousse vite.'], dbbench: [0, 'Pieds ancrés, descends en {d:2} s, repousse vite.'], inclinebench: [0, 'Pieds ancrés, descends en {d:2} s, repousse vite.'], machinechest: [0, 'Omoplates serrées, repousse vite.'], ohp: [0, 'Serre les fessiers, passe la tête sous la barre.'],
  pullup: [3, 'Départ bras tendus, monte vite, descends en {d:2} s.'], chinup: [3, 'Départ bras tendus, monte vite, descends en {d:2} s.'], wpullup: [3, 'Départ bras tendus, monte vite, descends en {d:2} s.'], pulldown: [0, 'Tire les coudes vers les poches.'], row: [0, 'Tire les coudes vers les hanches, sans élan.'], chestrow: [0, 'Tire les coudes vers les hanches, poitrine collée.'], dbrow: [0, 'Tire le coude vers la hanche, sans élan.'], hrow: [0, 'Tire les coudes vers les hanches, sans élan.'], pushup: [3, 'Corps droit comme une planche, poitrine au sol.'], plyopush: [4, 'Les mains décollent du sol.'], dips: [3, 'Descends en {d:2} s, épaules basses.'],
  armdrive: [3, 'Mains de la hanche au menton, épaules basses.'],
  deadbug: [1, 'Écrase le sol avec le bas du dos, souffle.'], deadbugkb: [1, 'Écrase le sol avec le bas du dos, souffle.'], plank: [0, 'Corps droit, serre les fessiers, respire.'], rkcplank: [0, 'Serre tout le corps à fond, respire.'], sideplank: [0, 'Corps droit, repousse le sol avec le coude.'], pallof: [2, 'Rien ne tourne : bras tendus, respire.'], pallofiso: [0, 'Rien ne tourne : bras tendus, respire.'], birddog: [1, 'Un verre d\'eau sur le dos : rien ne bouge.'], abwheel: [2, 'Bas du dos plat, va loin sans cambrer.'], hollow: [0, 'Bas du dos écrasé au sol, respire.'], farmer: [2, 'Grand, petits pas, épaules basses.'], suitcase: [2, 'Reste droit, ne penche pas vers la charge.'], legraise: [2, 'Enroule le bassin, sans balancer.'], dbhip: [2, 'Bas du dos au sol, souffle quand tu tends la jambe.']
};
// Un exercice hors de la liste : sa famille, puis les mots de son nom (les milliers d'exercices de la bibliothèque).
const CN_NAME = [
  [/drop jump|saut en contrebas/i, 'dropjump'], [/box jump|saut sur (la )?box/i, 'boxjump'], [/pogo|sauts? de cheville/i, 'pogo'], [/haies/i, 'hurdlehop'], [/bond/i, 'bounds'], [/slam|lancer au sol/i, 'mbslam'], [/lancer rotatif|rotation.*m[ée]decine/i, 'mbrot'], [/m[ée]decine[- ]ball/i, 'medball'], [/squat (jump|saut)/i, 'jsquat'], [/saut/i, 'jsquat'],
  [/tirage (d'épaulé|d'arrach)/i, 'cleanpull'], [/arraché/i, 'snatch'], [/épaulé/i, 'pclean'], [/jeté|développé poussé/i, 'pushpress'], [/swing/i, 'kbswing'],
  [/bulgare/i, 'bss'], [/step[- ]?up|montée sur/i, 'stepup'], [/fente/i, 'revlunge'], [/hip thrust/i, 'hipthrust'], [/pont fessier/i, 'glutebridge'], [/copenhague/i, 'copen'], [/mollets? assis|sol[ée]aire/i, 'seatcalf'], [/mollet/i, 'calf'], [/leg curl|ischio/i, 'legcurl'], [/leg extension/i, 'legext'], [/jambes tendues|roumain/i, 'rdl'], [/soulevé de terre/i, 'deadlift'], [/presse à cuisses/i, 'legpress'], [/squat/i, 'squat'],
  [/pallof/i, 'pallof'], [/dead bug/i, 'deadbug'], [/gainage latéral/i, 'sideplank'], [/gainage|planche/i, 'plank'], [/traction/i, 'pullup'], [/rowing|tirage horizontal/i, 'row'], [/tirage vertical/i, 'pulldown'], [/développé couché/i, 'bench'], [/pompes/i, 'pushup'], [/adducteur/i, 'adductor'], [/genou.*[ée]lastique|psoas/i, 'psoasmarch'], [/traîneau/i, 'sledpush']];
function cnKey(id) {
  if (CN_EX[id]) return id; const e = exOf(id); if (e.t !== 'gym' || /Mobilité|Cardio/.test(e.cat || '')) return null;
  const n = CN_NAME.find(([re]) => re.test(e.n)); if (n) return n[1];
  return (typeof famOf === 'function' && famOf(id) || []).find(x => CN_EX[x]) || null;
}
const cnIso = it => it.ct === 'iso' || unitOf(it) === 's' || /isom[ée]tri/i.test(exOf(it.ex).n);
const CN_WAKE = /[ée]veil|activation|affûtage/i;
/* La vitesse voulue, de 1 (Lent) à 5 (Éclair) ; 0 : rien à dire (on tient, on s'étire). ses : la séance (éveil avant une
   compétition = plus vite). Repère : plus la charge est légère, plus elle doit partir vite. */
function cnLvl(it, ses) {
  const e = exOf(it.ex), cat = e.cat || '', t = it.tempo || [], raw = String(it.note || ''); if (e.t !== 'gym' || /Mobilité|Cardio/.test(cat)) return 0;
  const w = raw.match(/^(Lent|Contrôlé|Rapide|Explosif|Éclair)(?![a-zà-ÿ])/i); if (w) return CN_SPD.findIndex(x => x.toLowerCase() === w[1].toLowerCase());
  const key = cnKey(it.ex), base = key ? CN_EX[key][0] : 0; if (cnIso(it) && !['armdrive', 'deadbug', 'deadbugkb'].includes(key)) return 0;
  const N = raw.replace(/Pourquoi :.*$/s, ''), apx = N.match(/≈ ?(\d+) ?%/), pct = +it.pct || (apx ? +apx[1] : 0), r = +it.reps || 0, wake = CN_WAKE.test(`${ses?.name || ''} ${ses?.title || ''}`);
  if (+t[2] >= 2 || /\blente?s?\b|tempo lent/i.test(N.replace(/descente lente|lente à la descente/gi, '') + ' ' + e.n)) return 1;
  if (/facile/i.test(N)) return 2;
  let v = base, own = false;
  if (/Haltérophilie/.test(cat)) v = pct && pct < 80 ? 5 : 4;
  else if (/Pliométrie/.test(cat)) v = wake || /pour la vitesse/i.test(N) ? 5 : Math.max(4, base);
  else if (!v) v = pct >= 85 ? 3 : pct >= 70 ? 4 : pct ? (r <= 6 ? 5 : 2) : r && r <= 8 ? 3 : 2;
  else own = true;
  if (/explosi|d'un coup/i.test(N)) v = Math.max(v, 4); else if (/\bvite\b|rapide/i.test(N)) v = Math.max(v, 3);
  if (/^sled/.test(it.ex)) v = /l[ée]g[èe]re?|moitié/i.test(N) ? 5 : /même charge|charge de la semaine|plus vite/i.test(N) ? 4 : v;
  else if (/plus vite que|très vite/i.test(N)) v++;
  if (own && wake && v >= 3 && v < 4) v++;
  return Math.min(5, v);
}
// La dernière fois avant ce jour, faite ou prévue, avec le même exercice (28 jours au plus) : sa charge en % du max.
function cnPrev(ex, k) {
  for (let i = 1; i <= 28; i++) {
    const d = addDays(k, -i), L = d < TODAY ? logsOn(d).filter(l => l.kind === 'gym').flatMap(l => (l.items || []).filter(x => x.sets?.some(s => s.done !== false)).map(x => ({...(x.tg || {}), ex: x.ex}))) : (sesOf(planForK(d, 'gym'))?.items || []), it = L.find(x => x.ex === ex);
    if (it) return {k: d, pct: +it.pct || 0};
  }
  return null;
}
const cnDay = d => 'le ' + new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', {day: 'numeric', month: 'long'});
const cnUp = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
/* La note d'un exercice : {lvl, t (la consigne), cond (condition ou douleur), cmp (plus léger exprès), ad (adapté), full (le
   texte entier, s'il dit plus)}. Le texte écrit passe devant dès qu'il est court ; un long texte garde ses chiffres. */
function cnOf(it, ses, k) {
  const e = exOf(it.ex), raw0 = String(it.note || '').trim(), adm = raw0.match(/(?:·\s*)?(Adapté : .*)$/s), raw = adm ? raw0.slice(0, adm.index).trim() : raw0, o = {lvl: 0, t: '', cond: '', cmp: '', ad: adm ? adm[1] : '', full: ''};
  if (it.ex === 'warmup' || e.t !== 'gym') { o.t = raw; return o; }
  const key = cnKey(it.ex), X = key ? CN_EX[key] : null, T = it.tempo || [], tx = X ? X[1].replace(/\{([dbh]):(\d)\}/g, (_, c, d) => { const v = +T[{d: 0, b: 1, h: 3}[c]]; return v > 0 ? v : d; }) : '';
  o.lvl = cnLvl({...it, note: raw}, ses);
  const own = raw.match(/^(?:Lent|Contrôlé|Rapide|Explosif|Éclair)(?![a-zà-ÿ])[\s.:·,!]*/i); // la nouvelle façon d'écrire : le mot, puis la consigne
  if (own) { const s = raw.slice(own[0].length); o.t = cnUp(s.replace(/\s*Pourquoi :.*$/s, '').trim()) || tx; if (/Pourquoi :/.test(s)) o.full = raw; }
  else {
    // Ce que l'appli montre déjà ailleurs (montée en charge, dose, réserve, récup, raison) ne prend pas la place de la consigne.
    let s = raw.replace(/\s*Pourquoi :.*$/s, '').replace(/^Montée(?: rapide jusqu'à[^.]*| ?:[^.]*)\.\s*(?:Puis )?/, '').replace(/^\d+ × \d+(?: à \d+ %)?[.,]?\s*/, '').replace(/^(?:\d+ s )?par (?:jambe|côté|bras)[.,]?\s*|^\d+(?: s)? par (?:jambe|côté|bras)[.,]?\s*/i, '').replace(/,?\s*\d+ (?:répétitions? )?en réserve\.?/gi, '').replace(/,?\s*\d+ (?:s|min) (?:par (?:côté|jambe|bras)|entre les séries)(?=\.|$)/gi, '').replace(/^[\s.,·]+/, '').trim(), nm = e.n.split(/\s+/).slice(0, 2).join(' ').toLowerCase();
    if (s.toLowerCase().startsWith(nm) && /^[^,.]*,\s*/.test(s)) s = s.replace(/^[^,.]*,\s*/, ''); // le nom de l'exercice répété
    const easy = /^facile\b/i.test(s), must = X?.[2], bad = must && !must.test(s);
    if (easy) o.t = 'Facile aujourd\'hui : arrête-toi loin de la fatigue.';
    else if (s.length <= 75 && (s.length >= 28 || !tx) && !bad) o.t = cnUp(s);
    else {
      const V = [], N = raw.replace(/\s*Pourquoi :.*$/s, ''); let b = tx, m;
      if ((m = N.match(/\b(gauche|droite) (?:en premier|d'abord)/i))) V.push(cnUp(m[1].toLowerCase()) + ' d\'abord.');
      if (/^sled/.test(it.ex)) {
        const prev = k && /semaine dernière|dernière fois/i.test(N) ? cnPrev(it.ex, k) : null, tm = N.match(/(\d+) m en (\d+(?:,\d)?) s/);
        if (/moitié/i.test(N)) V.push('La moitié de ta charge.'); else if (/semaine dernière|dernière fois/i.test(N)) V.push(`Même charge que ${prev ? cnDay(prev.k) : 'la dernière fois'}${/plus vite/i.test(N) ? ', plus vite' : ''}.`); else if ((m = N.match(/\+ ?\d+(?:,\d)? kg/))) V.push(m[0].replace(/\+ ?/, '+') + '.');
        b = /comme en course/i.test(N) ? 'Pars comme en course, buste penché.' : tm ? `Penché, bras tendus : ${tm[1]} m en ${tm[2]} s au plus.` : 'Penché, bras tendus.';
      } else if (/^(boxjump|seatbox)$/.test(key)) {
        if ((m = N.match(/(\d+) s après( le squat)?/))) { const I = ses?.items || [], j = I.findIndex(x => x.ex === it.ex && x.link), sq = m[2] || /squat/.test(I[j - 1]?.ex || ''); V.push(`${m[1]} s après ${sq ? 'le squat' : 'l\'exercice d\'avant'}.`); }
        const low = /box (moyenne|basse)/i.test(N); b = V.length ? 'Box à 70 % de ton max, redescends en marchant.' : low ? 'Box à 50 % de ton max, redescends en marchant. Juste pour la vitesse.' : tx;
      } else if ((m = N.match(/ballon de (\d+(?:[-–à ]+\d+)?) ?kg/i))) b = `Traverse le mur. Mur à 2 m, ballon de ${m[1].replace(/\s*[-–]\s*/, ' à ')} kg.`;
      else if ((m = N.match(/kettlebell (?:de )?(\d+) ?kg/i))) V.push(`Kettlebell ${m[1]} kg.`);
      else if ((m = N.match(/\(≈ ?(\d+(?:,\d)?) ?kg\)/))) V.push(`≈ ${m[1]} kg.`);
      if ((m = N.match(/(\d+) % de l'effort/))) V.push(`À ${m[1]} % de ton effort.`);
      o.t = b ? [...V, b].join(' ') : cnUp(s.length > 110 ? s.slice(0, 105).replace(/[\s,;:]+\S*$/, '') + '…' : s);
      if ((m = N.match(/Seulement si ([^.;]+?)(?:, sinon [^.;]*)?[.;]/i))) o.cond = `Seulement si ${m[1].trim()}`;
      if ((m = N.match(/douleur ?(?:≥|supérieure à|à) ?(\d)\/10/i))) o.cond = o.cond ? `${o.cond}, et stop à ${m[1]}/10 de douleur.` : `Stop à ${m[1]}/10 de douleur.`; else if (o.cond) o.cond += '.';
    }
    if (raw.length > 75 || raw.replace(/\s*Pourquoi :.*$/s, '').length < raw.length) o.full = raw;
  }
  // Plus léger que la dernière fois, sur un exercice où la vitesse compte : dit en clair, c'est voulu.
  if (k && o.lvl >= 4 && +it.pct > 0 ) { const p = cnPrev(it.ex, k); if (p && p.pct - it.pct >= 3) o.cmp = `Plus léger que ${cnDay(p.k)}, exprès : va plus vite.`; }
  return o;
}
// Les 5 petites barres et le mot. Un toucher montre l'échelle entière.
const cnBars = l => `<span class="cnb" aria-hidden="true">${[1, 2, 3, 4, 5].map(i => `<i${i <= l ? ' class="on"' : ''}></i>`).join('')}</span>`;
const cnWord = l => l ? `<button type="button" class="cnv" data-cnsc="${l}" aria-label="Vitesse : ${CN_SPD[l]}, ${l} sur 5">${cnBars(l)}<b>${CN_SPD[l]}</b></button>` : '';
function cnHtml(it, ses, k, cls = '') {
  const o = cnOf(it, ses, k); if (!o.lvl && !o.t && !o.cond && !o.ad) return '';
  const h = `${cnWord(o.lvl)}${o.t ? `<span class="cnt">${esc(o.t)}</span>` : ''}${o.full ? '<i class="cnx" aria-hidden="true">›</i>' : ''}${o.cmp ? `<span class="cnc">${esc(o.cmp)}</span>` : ''}${o.cond ? `<span class="cnc">${esc(o.cond)}</span>` : ''}${o.ad ? `<span class="cna">${esc(o.ad)}</span>` : ''}`;
  // Le texte entier écrit dans la séance : un toucher sur la note l'ouvre.
  return o.full ? `<details class="cn${cls}"><summary>${h}</summary><p>${esc(o.full)}</p></details>` : `<div class="cn${cls}">${h}</div>`;
}
document.addEventListener('click', e => { const b = e.target.closest?.('[data-cnsc]'); if (!b) return; e.preventDefault(); const l = +b.dataset.cnsc;
  openPane({title: 'Vitesse du mouvement', render: () => `<div class="card cnsc">${[5, 4, 3, 2, 1].map(i => `<div class="cnsr${i === l ? ' on' : ''}">${cnBars(i)}<span><b>${CN_SPD[i]}</b><small>${esc(CN_WHAT[i])}</small></span></div>`).join('')}</div>`}); });

/* ---------- Sprint : un mot par bloc ---------- */
/* Oscar, le 26 décembre : « Tunnel, pour moi je fais quoi ? » Un mot se comprend tout de suite, ou il ne sert à rien.
   Chez des sportifs entraînés, le mieux est une sensation de tout le corps (Explose, Rebondis, Fluide), puis un but loin de soi
   (Pousse loin) ; penser à une partie du corps (genou, bras, visage) fait moins bien (Peng 2026, 87 études). Au sprint, le gain
   est petit (Li 2022). Ce que veut dire chaque mot, et comment en changer : labo/one-mots.js. */
const AXE_MOT = {contact: 'Frappe', freq: 'Rapide', releve: 'Pousse longtemps', tete: 'Fixe le sol', talons: 'Rase le sol', relache: 'Relâché', ligne: 'Sur la ligne', fv: 'Vite'};
// Une ancienne phrase, réduite à son image.
const MOT_RE = [[/(rapide|vite).*tunnel|tunnel.*(rapide|vite)/i, 'Pousse vite'], [/pousse loin/i, 'Pousse loin'], [/pousse longtemps|tunnel|pench[ée]/i, 'Pousse longtemps'], [/pousse/i, 'Pousse loin'], [/frappe|griffe/i, 'Frappe'], [/br[ûu]lant/i, 'Sol brûlant'], [/rebond/i, 'Rebondis'], [/visage|m[âa]choire|épaules? bas/i, 'Relâché'], [/sans bruit|silenc/i, 'Sans bruit'], [/bras|fréquence/i, 'Rapide'], [/regard/i, 'Fixe le sol'], [/épaules? (sur|au-dessus)|aplomb/i, 'Sur la ligne'], [/ras(e|ant)\b|pas haut|genou|talon/i, 'Rase le sol'], [/sous (la hanche|toi|le bassin)/i, 'Frappe'], [/relâch|détend/i, 'Relâché'], [/fluide/i, 'Fluide'], [/grandi/i, 'Grandis']];
// Deux mots au plus ; un petit mot (le, la, sur…) ne compte pas : « Rase le sol ».
const motTrim = t => { let n = 0; const R = []; for (const w of String(t || '').replace(/[«»"]/g, '').trim().split(/\s+/)) { if (!/^(le|la|les|du|de|des|sur|en|au)$/i.test(w) && ++n > 2) break; R.push(w); } return R.join(' ').slice(0, 18).trim(); };
const MOT_OLD = {'tunnel': 'Pousse longtemps', 'tunnel long': 'Pousse longtemps', 'tunnel rapide': 'Pousse vite'};
const motCut = t => { t = String(t || '').replace(/[«»"]/g, '').trim(); if (!t) return ''; const o = MOT_OLD[t.toLowerCase()]; if (o) return o; if (motTrim(t) === t) return cnUp(t); return MOT_RE.find(([re]) => re.test(t))?.[1] || ''; };
const MOT_TYPE = {res: ['Pousse fort', 'Explose', 'Pousse loin'], hill: ['Pousse loin', 'Grimpe', 'Explose'], s20: ['Explose', 'Pousse loin', 'Rapide'], s30: ['Pousse longtemps', 'Explose', 'Rapide'], s50: ['Grandis', 'Pousse longtemps', 'Rapide'], fly: ['Frappe', 'Rebondis', 'Relâché', 'Sol brûlant'], se: ['Relâché', 'Rebondis', 'Fluide'], easy: ['Sans bruit', 'Relâché', 'Léger'], tech: ['Grand', 'Relâché', 'Rebondis']};
const MOT_AXE = {contact: ['fly', 'se', 'easy', 'tech'], relache: ['fly', 'se', 'easy'], freq: ['s30', 's50', 's20', 'fly', 'se'], releve: ['s30', 's50', 's20', 'hill', 'res'], tete: ['s30', 's20', 's50', 'res'], talons: ['s30', 's20', 's50'], ligne: ['s30', 's20', 's50'], fv: ['s30', 'fly']};
// Les blocs principaux : pas l'échauffement, pas le travail technique, pas un test.
const motMain = it => !!it && it.ex !== 'warmup' && !it.tw && !/^tw_/.test(it.ex) && exOf(it.ex).t === 'track' && exOf(it.ex).u !== 'min' && !it.min;
function motType(it) {
  const d = Math.max(0, ...(it.seq || [+it.dist || 0])), p = +it.pct || 100, x = it.ex;
  if (x === 'hill') return 'hill'; if (it.res || /^(sled|bandres|heavysled)$/.test(x)) return 'res'; if (/^(techplace|techrelax|strides|wickets|askip|bskip|highknees|buttkicks)$/.test(x)) return 'tech';
  if (x === 'tempo' || p < 80) return 'easy'; if (it.start === 'fly' || x === 'fly') return 'fly'; if (d > 70 || x === 'speedend') return 'se'; return d <= 20 ? 's20' : d < 40 ? 's30' : 's50';
}
/* Le mot de chaque bloc : celui écrit dans la séance (mot), sinon l'image de la séance pour le bloc où elle se travaille le
   plus, sinon un mot pour le type de course. Deux blocs différents n'ont jamais le même mot. */
function motsRaw(p) {
  if (p?.all) { const W = motsRaw({...p, items: p.all, all: null}); return p.items.map(it => W[p.all.indexOf(it)] || ''); }
  const I = p?.items || [], R = I.map(() => ''); if (!p || p.kind !== 'track') return R;
  const M = I.map((it, i) => ({it, i})).filter(x => motMain(x.it)); if (!M.length) return R;
  M.forEach(x => { x.t = motType(x.it); x.v = (+x.it.blocks || +x.it.reps || 1) * (x.it.seq || [+x.it.dist || 0]).reduce((a, b) => a + b, 0); const w = motCut(x.it.mot); if (w) R[x.i] = w; });
  const f = M.findIndex(x => x.t !== 'tech'); if (f > 0) M.splice(0, f); // le bloc technique du début, juste après l'échauffement : pas de mot
  const c = typeof sprintCue === 'function' ? sprintCue(p) : null, w = c ? motCut(c.t) || AXE_MOT[c.axe] || '' : '';
  if (w && !M.some(x => R[x.i] === w)) {
    const A = MOT_AXE[c.axe] || [], fit = x => A.includes(x.t) ? 2 : 0, dep = /^(releve|tete|talons|ligne)$/.test(c.axe || ''); // un mot de départ ne va jamais sur une course déjà lancée
    const best = M.filter(x => !R[x.i] && !(dep && /^(fly|se|easy|tech)$/.test(x.t))).sort((a, b) => fit(b) - fit(a) || (a.t === 'res') - (b.t === 'res') || b.v - a.v || a.i - b.i)[0]; if (best) R[best.i] = w;
  }
  for (const x of M) if (!R[x.i]) { const same = M.find(y => y !== x && R[y.i] && y.t === x.t && String(y.it.seq || y.it.dist) === String(x.it.seq || x.it.dist)), rel = /relâché/i.test(x.it.note || '') && x.t === 'fly'; R[x.i] = same ? R[same.i] : rel && !R.includes('Relâché') ? 'Relâché' : MOT_TYPE[x.t].find(m => !R.some(r => r && r.split(' ')[0] === m.split(' ')[0])) || MOT_TYPE[x.t][0]; }
  return R;
}
// Son mot à lui passe devant : S.app.mots = {mot de l'appli: le sien}. Deux blocs différents gardent deux mots différents.
const motMy = w => w && S.app?.mots?.[w] || w;
function motsOf(p) { const R = motsRaw(p); return S.app?.mots ? R.map((w, i) => { const m = motMy(w); return m !== w && R.some((x, j) => j !== i && x && x !== w && motMy(x) === m) ? w : m; }) : R; }
// Le mot du bloc i, à toucher : ce qu'il veut dire, et d'autres au choix.
const motHtml = (w, p, i) => { if (!w) return ''; const k = p ? `${motsRaw(p)[i]}|${motType(p.items[i])}` : '', h = `<span aria-hidden="true">«</span>${esc(w)}<span aria-hidden="true">»</span>`; return k ? `<button type="button" class="cmot" data-mot="${esc(k)}">${h}</button>` : `<div class="cmot">${h}</div>`; };
const motLbl = it => { const s = it.seq || [+it.dist || 0], n = +it.blocks || +it.reps || 1; return `${n} × ${s.length > 1 ? '(' + s.join(' + ') + ')' : s[0]} m${it.start === 'fly' || it.ex === 'fly' ? ' lancés' : it.res || /^(bandres|sled)$/.test(it.ex) ? ' en résistance' : it.ex === 'hill' ? ' en côte' : ''}`; };
// En haut de la séance : un mot par bloc, dans l'ordre où il court. À la place de l'ancienne phrase.
cueCard = function (p) {
  const W = motsOf(p), R = motsRaw(p), o = typeof sp4Of === 'function' ? sp4Of(p) : null, L = (p?.items || []).map((it, i) => [it, W[i], o ? sp4B(o.by[i], sp4N(it)) : '', `data-mot="${esc(R[i] + '|' + motType(it))}"`]).filter(x => x[1]); if (!L.length) return '';
  if (L.length === 1) { const [, w, s, k] = L[0]; return `<button type="button" class="card cuec one" ${k}><span class="eyebrow">Le mot de la séance</span><b class="cuet">${esc(w)}</b>${motSay(w) ? `<small>${esc(motSay(w))}</small>` : ''}${s}</button>`; }
  return `<div class="card cuec"><span class="eyebrow">Un mot par bloc</span><div class="motl">${L.map(([it, w, s, k]) => `<button type="button" ${k}><small>${esc(motLbl(it))}${s}</small><b>${esc(w)}</b></button>`).join('')}</div></div>`;
};

// La séance en cours, comme elle est à l'écran (exercices ajoutés, déplacés ou changés compris).
const liveSes = () => {
  const L = S.live, p = L && planById(L.plan); if (!L) return null; const one = x => ({...(x.tg || {}), ex: x.ex}), items = (L.items || []).map(one), R = L.kind === 'track' ? L.removed || [] : [];
  // Avec les blocs retirés, à leur place : les mots des autres ne bougent pas.
  const all = R.length ? [...items, null].flatMap((it, i) => [...R.filter(r => i === items.length ? r.at >= i : r.at === i).map(r => one(r.item)), ...(it ? [it] : [])]) : null;
  return {...(p || {}), kind: L.kind, items, ...(all ? {all} : {})};
};
function liveNote(it, i) {
  const tg = it.tg || {}, p = liveSes(); if (p?.kind === 'track') return motHtml(motsOf(p)[i], p, i) + (tg.note ? `<p class="cn">${esc(tg.note)}</p>` : '');
  // Un autre exercice choisi en route : la note écrite pour le premier ne vaut plus.
  return cnHtml({...tg, ex: it.ex, ...(it.u ? {u: it.u} : {}), ...(it.ct ? {ct: it.ct} : {}), note: tg.ex && tg.ex !== it.ex ? '' : tg.note}, p, S.live.date || TODAY);
}
// Dans l'éditeur : ce que l'appli dira s'il n'écrit rien, en gris dans la case.
function edNotePh(it) { const o = exOf(it.ex).t === 'gym' ? cnOf({...it, note: ''}, ED) : null; return o?.t ? `${o.lvl ? CN_SPD[o.lvl] + '. ' : ''}${o.t}` : 'Note du coach'; }
const motEdRow = (it, i) => ED?.kind !== 'track' || !motMain(it) ? '' : `<div class="field exnote"><input class="mini-in" data-edmot="${i}" maxlength="18" value="${esc(it.mot || '')}" placeholder="${esc('Le mot : ' + (motsOf({...ED, items: ED.items.map((x, j) => j === i ? {...x, mot: ''} : x)})[i] || 'aucun (bloc technique)'))}" aria-label="Le mot de ce bloc, deux au plus"></div>`;
document.addEventListener('change', e => { const i = e.target.dataset?.edmot; if (i == null || !ED?.items?.[+i]) return; const v = motTrim(e.target.value); if (v) ED.items[+i].mot = v; else delete ED.items[+i].mot; e.target.value = v; });

/* La même règle, écrite une seule fois, pour toutes les demandes copiées vers Claude (coach muscu, coach sprint, tableau
   du club, point du dimanche). */
const CN_RULE = `- "note" : une petite consigne de coach sous presque CHAQUE exercice, 70 signes au plus. Elle commence par la vitesse du mouvement, en un mot : Lent, Contrôlé, Rapide, Explosif ou Éclair (du plus lent au plus vite). Rapide = la charge est lourde, il pousse le plus vite possible ; Explosif = la charge part d'un coup ; Éclair = la charge est légère exprès, vitesse maximale. Sans ce mot, il croit qu'une charge légère est « trop facile ».
- Si le même exercice doit aller plus vite que la dernière fois, prends un mot plus fort que la dernière fois.
- Après ce mot : ce qui manquerait à celui qui fait la séance (hauteur de la box, environ 70 % de son saut max ; poids du ballon ; réglage du banc ; en chaussettes ; distance au mur) ou une image (« repousse le sol »). Isométrie : pas de mot de vitesse.
- Avant d'envoyer, mets-toi à sa place : fais la séance dans ta tête, exercice par exercice, série par série, et ajoute ce que tu as oublié d'écrire (matériel, réglage, côté, hauteur, installation entre deux exercices enchaînés).`;
const MOT_RULE = `un mot par bloc de travail principal (champ "mot" sur la ligne) : UN mot, DEUX au plus, jamais une phrase (Explose, Pousse loin, Pousse longtemps, Pousse vite, Rebondis, Frappe, Sol brûlant, Relâché, Fluide, Grandis, Rapide, Sans bruit, Rase le sol, Fixe le sol…). Le mot se comprend tout de suite, sans explication : une sensation de tout le corps ou un but loin de soi, jamais une partie du corps (pas « genou », « bras », « visage », « buste ») ni une image à deviner (pas « Tunnel »). Un seul bloc principal = un seul mot ; deux blocs différents = deux mots différents ; aucun mot sur le bloc technique qui suit l'échauffement ("tw_course", gammes). Le mot vient du défaut le plus prioritaire qui se travaille dans ce bloc, et tu le gardes 2 à 3 séances avant d'en changer ; "axe" = l'identifiant de ce défaut`;
const motClean = motTrim;
