/* ================= TNR Famille · la grande bibliothèque d'exercices (plus de 500) =================
   Aucune IA : des familles d'exercices, chacune avec sa consigne et ses 3 étapes, puis ses variantes
   (matériel, prise, position). Ces exercices servent à créer ses séances et à noter un exercice rapide.
   Le programme automatique, lui, garde la liste courte et sûre de fam-data.js (FAM_EX).
   Une variante : 'id|Nom|matériel|lieu|niveau|unité'
   · lieu : s = salle, m = maison, t = partout · unité : k = charge, p = poids du corps, s = secondes
     (si rien : poids du corps quand le matériel est seulement « pdc », sinon charge). */
'use strict';
// Les 4 bulles du choix d'exercice : la partie du corps de chaque schéma.
const FAM_REG = [['bas', 'Bas du corps'], ['centre', 'Centre du corps'], ['haut', 'Haut du corps'], ['cardio', 'Cardio'], ['all', 'Tout']];
const REG_OF = {squat: 'bas', hinge: 'bas', lunge: 'bas', glute: 'bas', calf: 'bas', adduct: 'bas', core: 'centre', neck: 'centre', carry: 'centre',
  hpush: 'haut', vpush: 'haut', hpull: 'haut', vpull: 'haut', delts: 'haut', arms: 'haut', power: 'cardio', cardio: 'cardio', impact: 'cardio'};
const famReg = e => e.reg || REG_OF[e.pat] || 'centre';
const FAM_LIB = [];
function famLib(pat, g, zones, alt, cue, steps, V, reg) {
  const P = {s: 'salle', m: 'maison', t: 'tous'};
  for (const v of V) {
    const [id, n, eq, pl, lv, un] = v.split('|'), E = eq.split(' ');
    const unit = un === 's' ? 's' : un === 'p' ? 'pdc' : un === 'k' ? 'kg' : E.every(q => q === 'pdc') ? 'pdc' : 'kg';
    FAM_LIB.push({id, n, g, pat, eq: E, place: P[pl] || 'tous', lvl: Number(lv) || 1, zones, cue, steps, unit, alt, lib: true, reg});
  }
}

// ===================== BAS DU CORPS =====================
famLib('squat', 'Cuisses, fessiers', ['genou', 'dos'], ['squat', 'gobelet', 'presse'],
  "Dos droit, genoux dans l'axe des pieds, descends en contrôle et remonte en poussant le sol.",
  ['Place la charge, pieds largeur d\'épaules, pointes un peu ouvertes.', 'Descends les fesses en arrière et en bas, le buste reste fier.', 'Remonte en soufflant, en poussant tout le pied dans le sol.'], [
  'x_sqfront|Squat avant (barre devant les épaules)|barre|s|3', 'x_sqbas|Squat barre basse|barre|s|3', 'x_sqpause|Squat avec pause en bas|barre|s|3',
  'x_sqboxb|Box squat (s\'asseoir sur une box)|barre box|s|2', 'x_sqsmith|Squat à la Smith machine|machine|s|1', 'x_sqhack|Hack squat (machine)|machine|s|1',
  'x_sqzercher|Squat Zercher (barre dans les coudes)|barre|s|3', 'x_sqhalt|Squat aux haltères, bras le long du corps|halteres|t|1', 'x_sqkb2|Squat avant avec 2 kettlebells|kb|t|2',
  'x_sqsumo|Squat sumo avec un haltère|halteres|t|1', 'x_sqsumokb|Squat sumo avec une kettlebell|kb|t|1', 'x_sqelast|Squat avec élastique sous les pieds|elastique|m|1',
  'x_sqpend|Pendulum squat (machine)|machine|s|1', 'x_sqbelt|Belt squat (ceinture lestée)|machine|s|1', 'x_sqovh|Squat bras tendus au-dessus de la tête|barre|s|3',
  'x_sqtalon|Squat talons surélevés|halteres|t|2', 'x_sqtempo|Squat lent (3 s pour descendre)|barre|s|2', 'x_sqland|Squat landmine (barre en angle)|barre|s|1',
  'x_sqgobpause|Squat gobelet avec pause en bas|halteres kb|t|1', 'x_sqgobtalon|Squat gobelet talons surélevés|halteres kb|t|2', 'x_sqtrap|Squat à la trap bar|barre|s|2',
  'x_sqmine1|Squat avant à la Smith machine|machine|s|2', 'x_sqsac|Squat avec un sac à dos lesté|pdc|m|1|k']);
famLib('squat', 'Cuisses, fessiers', ['genou'], ['squatpdc', 'squatbox'],
  "Sans charge : on travaille l'amplitude et le contrôle, le dos reste droit.",
  ['Pieds largeur d\'épaules, bras devant pour l\'équilibre.', 'Descends lentement aussi bas que tu restes droit.', 'Remonte en soufflant, sans décoller les talons.'], [
  'x_sqpdcpause|Squat au poids du corps avec pause|pdc|t|1', 'x_sqmur|Chaise contre le mur|pdc|t|1|s', 'x_sqsissy|Sissy squat (genoux vers l\'avant)|pdc|t|3',
  'x_sqpistolbox|Squat une jambe sur une box|pdc box|t|3', 'x_sqpistol|Pistol squat (squat sur une jambe)|pdc|t|3', 'x_sqcosaque|Squat cosaque (de côté)|pdc|t|2',
  'x_sqprison|Squat mains derrière la tête|pdc|t|1', 'x_sqpulse|Squat en petits rebonds en bas|pdc|t|1', 'x_sqmurballon|Squat dos au mur avec un ballon|pdc|m|1',
  'x_sqprofond|Squat profond tenu|pdc|t|1|s', 'x_sqsumopdc|Squat sumo au poids du corps|pdc|t|1', 'x_sqtrx|Squat aux sangles (TRX)|pdc|t|1']);
famLib('squat', 'Cuisses, fessiers', ['genou'], ['presse', 'legext'],
  "Machine : règle le siège, descends en contrôle, ne verrouille pas les genoux en haut.",
  ['Règle la machine à ta taille, le dos bien calé.', 'Descends lentement jusqu\'à 90° aux genoux.', 'Pousse sans claquer les genoux en haut.'], [
  'x_presse1|Presse à cuisses une jambe|machine|s|2', 'x_pressehaut|Presse à cuisses pieds hauts|machine|s|1', 'x_pressebas|Presse à cuisses pieds bas et serrés|machine|s|2',
  'x_pressevert|Presse verticale|machine|s|2', 'x_presselarg|Presse à cuisses pieds écartés|machine|s|1', 'x_legext1|Leg extension une jambe|machine|s|1',
  'x_legextelast|Extension de genou à l\'élastique (assis)|elastique|m|1', 'x_tke|Extension du genou à l\'élastique (debout)|elastique|t|1',
  'x_sqespagnol|Squat espagnol (élastique derrière les genoux)|elastique|t|2', 'x_nordicinv|Nordique inversé (à genoux, buste en arrière)|pdc|t|3']);
famLib('hinge', 'Arrière des cuisses, fessiers, dos', ['dos'], ['rdl', 'sdt', 'thrust'],
  "Dos plat du début à la fin : ce sont les hanches qui bougent, pas le dos.",
  ['Charge près des jambes, genoux un peu fléchis.', 'Pousse les fesses en arrière, le dos reste plat.', 'Remonte en serrant les fessiers, sans te cambrer en haut.'], [
  'x_sdtsumo|Soulevé de terre sumo|barre|s|3', 'x_sdttrap|Soulevé de terre à la trap bar|barre|s|2', 'x_sdtkb|Soulevé de terre avec une kettlebell|kb|t|1',
  'x_sdthalt|Soulevé de terre aux haltères|halteres|t|1', 'x_rdl1|Soulevé de terre une jambe (haltère)|halteres|t|2', 'x_rdl1kb|Soulevé de terre une jambe (kettlebell)|kb|t|2',
  'x_rdl1pdc|Bascule sur une jambe (poids du corps)|pdc|t|1', 'x_goodmorning|Good morning (barre sur le dos)|barre|s|2', 'x_goodelast|Good morning à l\'élastique|elastique|m|1',
  'x_sdtdef|Soulevé de terre en déficit (sur un disque)|barre|s|3', 'x_rackpull|Rack pull (soulevé de terre depuis les genoux)|barre|s|2', 'x_pullthrough|Pull-through à la poulie|poulie|s|1',
  'x_pullthelast|Pull-through à l\'élastique|elastique|m|1', 'x_rdlsmith|Soulevé jambes tendues à la Smith machine|machine|s|1', 'x_rdlkb2|Soulevé jambes tendues avec 2 kettlebells|kb|t|1',
  'x_rdlelast|Soulevé jambes tendues à l\'élastique|elastique|m|1', 'x_sdtroumain|Soulevé de terre roumain avec pause|barre|s|2', 'x_sdtpause|Soulevé de terre avec pause sous les genoux|barre|s|3']);
famLib('hinge', 'Arrière des cuisses', ['genou'], ['legcurl', 'rdl'],
  "Les talons tirent vers les fesses, lentement, sans soulever le bassin.",
  ['Installe-toi, l\'appui juste au-dessus des talons.', 'Plie les genoux en ramenant les talons vers les fesses.', 'Reviens lentement, en 2 à 3 secondes.'], [
  'x_legcurlassis|Leg curl assis (machine)|machine|s|1', 'x_legcurlcouche|Leg curl couché (machine)|machine|s|1', 'x_legcurl1|Leg curl une jambe (machine)|machine|s|1',
  'x_legcurlballon|Leg curl sur un ballon de gym|pdc|t|2', 'x_legcurlglisse|Leg curl glissé au sol (chaussettes ou serviette)|pdc|m|2', 'x_nordic|Nordic curl (descente lente à genoux)|pdc|t|3',
  'x_ghr|Glute-ham raise (machine)|machine|s|3', 'x_legcurlelast|Leg curl à l\'élastique (couché)|elastique|m|1', 'x_legcurlhalt|Leg curl couché avec un haltère entre les pieds|halteres banc|t|2']);
famLib('hinge', 'Bas du dos, fessiers', ['dos'], ['lombaire', 'birddog'],
  "Le bas du dos travaille en douceur : monte jusqu'à l'alignement, jamais en te cambrant fort.",
  ['Installe-toi, hanches calées.', 'Descends le buste en gardant le dos droit.', 'Remonte jusqu\'à l\'alignement du corps, en serrant les fesses.'], [
  'x_hyperlest|Extension du dos lestée (banc à 45°)|machine|s|2', 'x_revhyper|Reverse hyper (jambes qui montent)|machine|s|2', 'x_superman|Superman (allongé sur le ventre)|pdc|t|1',
  'x_supermanalt|Superman alterné (bras et jambe opposés)|pdc|t|1', 'x_lombmach|Extension lombaire à la machine|machine|s|1', 'x_hyperball|Extension du dos sur un ballon|pdc|t|1',
  'x_nageur|Nageur au sol (bras et jambes alternés)|pdc|t|1|s']);
famLib('lunge', 'Cuisses, fessiers (une jambe)', ['genou'], ['fente', 'bulgare', 'stepup'],
  "Une jambe à la fois : genou dans l'axe du pied, buste droit, descends en contrôle.",
  ['Fais un grand pas, le buste reste droit.', 'Descends jusqu\'à ce que le genou arrière frôle le sol.', 'Pousse avec la jambe avant pour revenir.'], [
  'x_fenteavant|Fente avant|pdc halteres|t|1', 'x_fentealt|Fente avant alternée|pdc|t|1', 'x_fentebarre|Fente avant à la barre|barre|s|2', 'x_fentearrbarre|Fente arrière à la barre|barre|s|2',
  'x_fentelat|Fente latérale|pdc halteres|t|1', 'x_fentecroise|Fente croisée (révérence)|pdc halteres|t|2', 'x_fentesmith|Fente à la Smith machine|machine|s|1',
  'x_bulgbarre|Squat bulgare à la barre|barre banc|s|3', 'x_bulgsmith|Squat bulgare à la Smith machine|machine banc|s|2', 'x_bulgpdc|Squat bulgare au poids du corps|pdc banc|t|2',
  'x_bulgkb|Squat bulgare avec kettlebell|kb banc|t|2', 'x_splitsq|Split squat (fente sur place)|pdc halteres|t|1', 'x_splitsqbarre|Split squat à la barre|barre|s|2',
  'x_stepuplat|Step-up latéral|banc pdc halteres|t|1', 'x_stepupbarre|Step-up à la barre|barre banc|s|3', 'x_stepdown|Descente de marche lente|banc pdc|t|2',
  'x_fentemarchebarre|Fentes marchées à la barre|barre|s|3', 'x_fentemarchekb|Fentes marchées avec kettlebells|kb|t|2', 'x_fentedef|Fente arrière en déficit (pied sur une marche)|halteres banc|t|2',
  'x_fenteelast|Fente avec élastique|elastique|m|1', 'x_skater|Squat patineur (genou arrière vers le sol)|pdc|t|3', 'x_fentepoulie|Fente arrière à la poulie basse|poulie|s|1',
  'x_fentelatkb|Fente latérale avec kettlebell|kb|t|2', 'x_stepuphaut|Step-up sur une marche haute|banc pdc|t|2', 'x_fentetrx|Fente arrière aux sangles (TRX)|pdc|t|1']);
famLib('glute', 'Fessiers', ['dos'], ['thrust', 'pont'],
  "Ce sont les fessiers qui montent le bassin : serre fort en haut, sans cambrer le bas du dos.",
  ['Dos ou épaules calés, pieds à plat, genoux à 90° en haut.', 'Monte le bassin en serrant les fessiers.', 'Tiens 1 seconde en haut, redescends lentement.'], [
  'x_thrustmach|Hip thrust à la machine|machine|s|1', 'x_thrustsmith|Hip thrust à la Smith machine|machine banc|s|1', 'x_thrust1|Hip thrust une jambe|pdc banc|t|2',
  'x_thrustelast|Hip thrust avec élastique|elastique banc|t|1', 'x_thrustkb|Hip thrust avec une kettlebell|kb banc|t|1', 'x_pont1|Pont fessier une jambe|pdc|t|1',
  'x_pontbarre|Pont fessier à la barre|barre|s|2', 'x_pontelast|Pont fessier avec élastique aux genoux|elastique|t|1', 'x_pontpieds|Pont fessier pieds surélevés|pdc banc|t|2',
  'x_frog|Pont grenouille (plantes de pieds collées)|pdc|t|1', 'x_pontiso|Pont fessier tenu|pdc|t|1|s', 'x_pontmarche|Pont fessier en marchant (pas alternés)|pdc|t|2']);
famLib('glute', 'Fessiers', ['dos'], ['abduction', 'pont'],
  "Petit mouvement, mais précis : c'est le fessier qui tire la jambe, pas le dos qui bouge.",
  ['Installe-toi, le bassin bien stable.', 'Pousse la jambe en arrière ou sur le côté en serrant le fessier.', 'Reviens lentement, sans relâcher complètement.'], [
  'x_kickpoulie|Kickback fessier à la poulie|poulie|s|1', 'x_kickmach|Kickback fessier à la machine|machine|s|1', 'x_kick4|Extension de hanche à quatre pattes|pdc|t|1',
  'x_kickelast|Kickback à l\'élastique|elastique|m|1', 'x_hydrant|Ouverture de hanche à quatre pattes|pdc|t|1', 'x_clam|Coquillage (clamshell) avec élastique|elastique pdc|t|1',
  'x_abdlat|Abduction couché sur le côté|pdc|t|1', 'x_abdpoulie|Abduction de hanche à la poulie|poulie|s|1', 'x_monster|Marche latérale avec élastique|elastique|t|1',
  'x_abdassis|Abduction assis avec élastique|elastique|t|1', 'x_abdmachpench|Abduction à la machine, buste penché|machine|s|1', 'x_kickbanc|Extension de hanche sur un banc|pdc banc|t|1',
  'x_donkey|Donkey kick (genou plié, talon vers le plafond)|pdc|t|1', 'x_kicklest|Extension de hanche avec chevillère lestée|halteres|t|1']);
famLib('adduct', 'Intérieur des cuisses', ['hanche'], ['abduction'],
  "Les adducteurs ramènent la jambe vers l'intérieur : lentement, sans à-coups.",
  ['Installe-toi, le dos droit.', 'Rapproche les jambes en serrant l\'intérieur des cuisses.', 'Reviens lentement, sans aller au bout de l\'étirement.'], [
  'x_adductmach|Adducteurs à la machine|machine|s|1', 'x_adductpoulie|Adduction à la poulie basse|poulie|s|1', 'x_copen|Planche Copenhague (adducteurs)|pdc banc|t|3|s',
  'x_copengenou|Planche Copenhague genou plié|pdc banc|t|2|s', 'x_adductball|Serrer un ballon entre les genoux|pdc|t|1|s', 'x_adductcouche|Adduction couché sur le côté|pdc|t|1',
  'x_adductelast|Adduction à l\'élastique|elastique|m|1', 'x_sqsumolarge|Squat très large (pieds écartés)|halteres kb|t|1']);
famLib('calf', 'Mollets', [], ['mollets'],
  "Monte haut sur la pointe des pieds, marque une pause, redescends lentement jusqu'en bas.",
  ['Avant des pieds sur l\'appui, talons dans le vide si possible.', 'Monte le plus haut possible, 1 seconde en haut.', 'Redescends lentement, talons bas.'], [
  'x_mollassis|Mollets assis (machine)|machine|s|1', 'x_mollpresse|Mollets à la presse|machine|s|1', 'x_moll1|Mollets debout sur une jambe|pdc halteres|t|2',
  'x_mollsmith|Mollets à la Smith machine|machine|s|1', 'x_mollmarche|Mollets sur une marche|pdc banc|t|1', 'x_mollbarre|Mollets debout à la barre|barre|s|2',
  'x_mollassishalt|Mollets assis avec haltères sur les genoux|halteres|t|1', 'x_mollane|Mollets buste penché (« âne »)|machine|s|2', 'x_mollgenou|Mollets genoux fléchis|pdc halteres|t|1',
  'x_tibia|Relevés de pointes de pieds (tibias)|pdc|t|1', 'x_tibiamur|Relevés de pointes, dos au mur|pdc|t|1', 'x_mollmarchepointe|Marche sur la pointe des pieds|pdc|t|1|s']);

// ===================== CENTRE DU CORPS =====================
famLib('core', 'Abdos', ['dos'], ['deadbug', 'planche'],
  "Enroule le haut du dos en soufflant, le bas du dos reste au sol, la nuque relâchée.",
  ['Allongé sur le dos, genoux pliés.', 'Souffle en enroulant le haut du dos, regard vers les genoux.', 'Redescends lentement sans relâcher le ventre.'], [
  'x_crunch|Crunch|pdc|t|1', 'x_crunchpoulie|Crunch à la poulie (à genoux)|poulie|s|1', 'x_crunchmach|Crunch à la machine|machine|s|1',
  'x_crunchball|Crunch sur un ballon de gym|pdc|t|1', 'x_crunchinv|Crunch inversé (bassin qui monte)|pdc|t|1', 'x_crunchobl|Crunch oblique|pdc|t|1',
  'x_situp|Relevé de buste complet (sit-up)|pdc|t|2', 'x_velo|Crunch vélo (coude vers genou opposé)|pdc|t|1', 'x_vup|Relevé en V (V-up)|pdc|t|3',
  'x_crunchdecl|Crunch sur banc décliné|banc|s|2', 'x_crunchlest|Crunch avec un disque sur la poitrine|halteres|t|2', 'x_toetouch|Touche-pieds, jambes à la verticale|pdc|t|1',
  'x_heeltouch|Touche-talons (obliques)|pdc|t|1', 'x_jackknife|Portefeuille (jackknife)|pdc|t|2', 'x_crunchelast|Crunch à l\'élastique (à genoux)|elastique|m|1']);
famLib('core', 'Gainage', ['dos', 'epaule'], ['planche', 'planchelat'],
  "Corps droit comme une planche : ventre serré, fesses serrées, tu respires calmement.",
  ['Appuis bien sous les épaules.', 'Serre le ventre et les fesses : le corps fait une ligne droite.', 'Respire calmement, sans bloquer.'], [
  'x_hollow|Position banane (hollow)|pdc|t|2|s', 'x_planchegen|Planche sur les genoux|pdc|t|1|s', 'x_planchebras|Planche bras tendus|pdc|t|1|s',
  'x_planchedyn|Planche dynamique (coudes puis mains)|pdc|t|2', 'x_planchelest|Planche lestée|pdc|t|3|s', 'x_planchelatgen|Planche sur le côté, genou au sol|pdc|t|1|s',
  'x_planchelatdyn|Planche sur le côté, hanche qui monte et descend|pdc|t|2', 'x_planchetouch|Planche avec touche d\'épaule|pdc|t|2', 'x_plancheball|Planche sur un ballon de gym|pdc|t|2|s',
  'x_plancheavance|Planche bras loin devant|pdc|t|3|s', 'x_planchejambe|Planche avec une jambe levée|pdc|t|2|s', 'x_bearhold|Position de l\'ours tenue (genoux décollés)|pdc|t|1|s',
  'x_bearcrawl|Marche de l\'ours|pdc|t|2|s', 'x_lsit|L-sit (assis, bras tendus, jambes en l\'air)|pdc|t|3|s', 'x_vacuum|Ventre rentré (vacuum)|pdc|t|1|s',
  'x_planchelatlest|Planche sur le côté avec un haltère|halteres|t|3|s', 'x_planchetrx|Planche pieds dans les sangles (TRX)|pdc|t|3|s', 'x_planchetaps|Planche, pieds qui s\'écartent (jacks)|pdc|t|2|s']);
famLib('core', 'Abdos (bas du ventre)', ['dos'], ['releve', 'deadbug'],
  "Les jambes montent avec le ventre, pas avec l'élan : le bas du dos reste calé.",
  ['Bas du dos calé (au sol ou contre le dossier).', 'Monte les jambes en enroulant le bassin.', 'Redescends lentement, sans toucher le sol si possible.'], [
  'x_releveallonge|Relevés de jambes allongé|pdc|t|1', 'x_relevechaise|Relevés de genoux à la chaise romaine|machine|s|2', 'x_relevetendu|Relevés de jambes tendues, suspendu|traction|t|3',
  'x_essuieglace|Essuie-glace (jambes de côté)|pdc|t|3', 'x_battements|Battements de jambes|pdc|t|1|s', 'x_ciseaux|Ciseaux croisés|pdc|t|1|s',
  'x_relevebanc|Relevés de jambes sur un banc|banc|t|1', 'x_dragonflag|Dragon flag (corps raide sur un banc)|banc|t|3', 'x_deadbughalt|Dead bug avec un haltère|halteres|t|2',
  'x_deadbugelast|Dead bug avec élastique|elastique|t|2', 'x_releveobl|Relevés de genoux sur le côté, suspendu|traction|t|3', 'x_genoupoitrine|Genoux à la poitrine, assis|pdc|t|1']);
famLib('core', 'Abdos, obliques', ['dos'], ['pallof', 'planchelat'],
  "Le buste tourne ou résiste à la rotation : bassin fixe, mouvement contrôlé.",
  ['Installe-toi bien stable, ventre serré.', 'Tourne (ou résiste) avec le buste, pas avec le bassin.', 'Reviens au centre lentement.'], [
  'x_russian|Rotation assise (russian twist)|pdc halteres|t|1', 'x_woodchop|Bûcheron à la poulie|poulie|s|1', 'x_woodchopbas|Bûcheron à la poulie, de bas en haut|poulie|s|1',
  'x_woodelast|Bûcheron à l\'élastique|elastique|m|1', 'x_palloftenu|Pallof tenu (sans bouger)|elastique poulie|t|1|s', 'x_suitcase|Soulevé de terre valise (une main)|halteres kb|t|2',
  'x_flexlat|Flexion latérale avec un haltère|halteres|t|1', 'x_landminerot|Rotation landmine (barre en angle)|barre|s|2', 'x_rotpoulie|Rotation du buste à la poulie|poulie|s|1',
  'x_windmill|Moulin à vent (kettlebell au-dessus de la tête)|kb|t|3', 'x_stirpot|Planche sur ballon, cercles des avant-bras|pdc|t|3|s', 'x_inchworm|Marche des mains (inchworm)|pdc|t|1']);
famLib('core', 'Abdos (tout le ventre)', ['dos', 'epaule'], ['planche'],
  "Le ventre est serré tout le temps : si le bas du dos se creuse, réduis l'amplitude.",
  ['Mets-toi en position, ventre serré.', 'Avance ou bouge lentement, sans creuser le dos.', 'Reviens en contrôle, en soufflant.'], [
  'x_roue|Roue abdominale (debout ou pieds)|pdc|t|3', 'x_rouegenou|Roue abdominale à genoux|pdc|t|2', 'x_rollball|Roulé sur un ballon de gym|pdc|t|2',
  'x_bodysaw|Scie (planche qui avance et recule)|pdc|t|2', 'x_rollout|Roulé avec une barre chargée|barre|s|3', 'x_glissplanche|Planche glissée (pieds sur serviette)|pdc|m|2']);
famLib('neck', 'Cou', ['cou'], ['couiso'],
  "Pousse doucement contre ta main, la tête ne bouge pas : la force monte en 2 secondes.",
  ['Assis ou debout, le dos droit.', 'Pousse doucement la tête contre ta main, sans bouger.', 'Tiens, puis relâche doucement.'], [
  'x_coulat|Cou : poussée sur le côté (isométrie)|pdc|t|1|s', 'x_couext|Cou : poussée vers l\'arrière (isométrie)|pdc|t|1|s', 'x_menton|Rentrer le menton (double menton)|pdc|t|1',
  'x_coufront|Cou : poussée vers l\'avant (isométrie)|pdc|t|1|s']);
famLib('carry', 'Tout le corps (porter)', ['dos'], ['fermier'],
  "Marche droit, épaules basses, ventre serré : le corps ne penche pas.",
  ['Prends les charges en gardant le dos droit.', 'Marche à petits pas réguliers, le regard devant.', 'Pose les charges en pliant les jambes.'], [
  'x_valise|Marche valise (une seule main)|halteres kb|t|2|s', 'x_overhead|Marche bras tendus au-dessus de la tête|kb halteres|t|2|s', 'x_rack|Marche en position rack (kettlebells)|kb|t|2|s',
  'x_serveur|Marche du serveur (un bras en l\'air)|kb|t|2|s', 'x_traineau|Pousser le traîneau|machine|s|2|s', 'x_traineautir|Tirer le traîneau en marchant en arrière|machine|s|2|s',
  'x_fermierbarre|Marche du fermier à la trap bar|barre|s|2|s', 'x_pinces|Pincer des disques (force des mains)|barre|s|1|s', 'x_zerchermarche|Marche avec la charge dans les bras|halteres|t|2|s']);

// ===================== HAUT DU CORPS =====================
famLib('hpush', 'Pectoraux, triceps', ['epaule'], ['dcbarre', 'dchalt', 'pompes'],
  "Omoplates serrées et basses, coudes à 45° du corps, descends en contrôle jusqu'à la poitrine.",
  ['Allongé, pieds au sol, omoplates serrées.', 'Descends la charge lentement vers le bas des pectoraux.', 'Pousse en soufflant, sans décoller les fesses.'], [
  'x_dcinc|Développé incliné à la barre|barre banc|s|2', 'x_dcinchalt|Développé incliné aux haltères|halteres banc|t|1', 'x_dcdecl|Développé décliné à la barre|barre banc|s|2',
  'x_dcdeclhalt|Développé décliné aux haltères|halteres banc|s|2', 'x_dcserre|Développé couché prise serrée|barre banc|s|2', 'x_dcsmith|Développé couché à la Smith machine|machine banc|s|1',
  'x_dcincsmith|Développé incliné à la Smith machine|machine banc|s|1', 'x_floorkb|Développé au sol avec kettlebells|kb|t|1', 'x_floorhalt|Développé au sol aux haltères|halteres|t|1',
  'x_dcneutre|Développé couché haltères, prise neutre|halteres banc|t|1', 'x_dc1bras|Développé couché un bras (haltère)|halteres banc|t|2', 'x_dcpause|Développé couché avec pause sur la poitrine|barre banc|s|2',
  'x_chestinc|Presse pectoraux inclinée (machine)|machine|s|1', 'x_chestdecl|Presse pectoraux déclinée (machine)|machine|s|1', 'x_squeeze|Développé haltères serrés l\'un contre l\'autre|halteres banc|t|1',
  'x_presspoulie|Développé debout à la poulie|poulie|s|1', 'x_presselast|Développé devant à l\'élastique|elastique|m|1', 'x_floorbarre|Développé au sol à la barre|barre|s|2',
  'x_dclarge|Développé couché prise large|barre banc|s|2', 'x_dcinc1|Développé incliné un bras (haltère)|halteres banc|t|2']);
famLib('hpush', 'Pectoraux', ['epaule'], ['dchalt', 'chestpress'],
  "Les bras s'ouvrent en arc de cercle, coudes un peu fléchis et fixes : on sent l'étirement des pectoraux.",
  ['Coudes légèrement pliés, ils ne bougent plus.', 'Ouvre les bras lentement jusqu\'à sentir l\'étirement.', 'Referme en serrant les pectoraux.'], [
  'x_ecarte|Écarté couché aux haltères|halteres banc|t|1', 'x_ecarteinc|Écarté incliné aux haltères|halteres banc|t|1', 'x_peckdeck|Pec deck (machine à écartés)|machine|s|1',
  'x_vispoulie|Écarté à la poulie vis-à-vis|poulie|s|1', 'x_visbas|Écarté à la poulie, de bas en haut|poulie|s|1', 'x_vishaut|Écarté à la poulie, de haut en bas|poulie|s|1',
  'x_ecarteelast|Écarté à l\'élastique|elastique|m|1', 'x_pullover|Pull-over avec un haltère|halteres banc|t|1', 'x_ecartesol|Écarté au sol aux haltères|halteres|t|1']);
famLib('hpush', 'Pectoraux, triceps (poids du corps)', ['epaule', 'poignet'], ['pompes', 'pompesinc'],
  "Corps gainé de la tête aux talons, coudes à 45°, la poitrine descend près du sol.",
  ['Mains un peu plus larges que les épaules, corps droit.', 'Descends la poitrine en gardant le ventre serré.', 'Pousse le sol en soufflant.'], [
  'x_pompesgen|Pompes sur les genoux|pdc|t|1', 'x_pompesmur|Pompes contre un mur|pdc|t|1', 'x_pompesdecl|Pompes pieds surélevés|pdc banc|t|2',
  'x_pompesdiam|Pompes mains serrées (diamant)|pdc|t|2', 'x_pompeslarg|Pompes mains écartées|pdc|t|2', 'x_pompesarch|Pompes archer (un bras qui travaille plus)|pdc|t|3',
  'x_pompeslest|Pompes lestées (sac à dos)|pdc|t|3|k', 'x_pompeselast|Pompes avec élastique dans le dos|elastique|t|2', 'x_pompespoign|Pompes sur poignées ou haltères|halteres|t|1|p',
  'x_pompeslentes|Pompes lentes (3 s pour descendre)|pdc|t|2', 'x_pompesneg|Pompes négatives (descente seule)|pdc|t|1', 'x_pompestrx|Pompes aux sangles (TRX)|pdc|t|2',
  'x_dips|Dips aux barres parallèles|machine|s|3|p', 'x_dipsassist|Dips assistés (machine)|machine|s|1', 'x_dipslest|Dips lestés|machine|s|3|k',
  'x_pompespause|Pompes avec pause en bas|pdc|t|2', 'x_pompesspider|Pompes spiderman (genou vers le coude)|pdc|t|2']);
famLib('vpush', 'Épaules, triceps', ['epaule', 'dos'], ['dmhalt', 'dmbarre', 'landmine'],
  "Pousse au-dessus de la tête, ventre et fesses serrés : le dos ne se cambre pas.",
  ['Charge à hauteur des épaules, ventre serré.', 'Pousse vers le haut, la tête passe sous les bras.', 'Redescends lentement aux épaules.'], [
  'x_dmassis|Développé épaules assis aux haltères|halteres banc|t|1', 'x_arnold|Développé Arnold (paumes qui tournent)|halteres|t|2', 'x_dmmach|Développé épaules à la machine|machine|s|1',
  'x_dmsmith|Développé épaules à la Smith machine|machine|s|1', 'x_pushpress|Push press (avec élan des jambes)|barre|s|3', 'x_dmkb|Développé kettlebell un bras|kb|t|2',
  'x_dmhalt1|Développé épaule un bras (haltère)|halteres|t|2', 'x_dmelast|Développé épaules à l\'élastique|elastique|m|1', 'x_dmassisbarre|Développé militaire assis à la barre|barre banc|s|2',
  'x_pike|Pompes piquées (fesses en l\'air)|pdc|t|2', 'x_pikebanc|Pompes piquées pieds sur un banc|pdc banc|t|3', 'x_hspu|Pompes en équilibre contre un mur|pdc|t|3',
  'x_zpress|Z press (assis au sol, barre)|barre|s|3', 'x_landmine1|Développé landmine un bras|barre|s|2', 'x_bottomup|Développé kettlebell tête en bas|kb|t|3',
  'x_dmgenou|Développé un bras à genoux (haltère)|halteres|t|1', 'x_dmpoulie|Développé épaules à la poulie|poulie|s|1']);
famLib('delts', 'Épaules', ['epaule'], ['elevlat', 'facepull'],
  "Petite charge, geste propre : les coudes mènent le mouvement, les épaules restent basses.",
  ['Debout ou assis, le dos droit, coudes un peu fléchis.', 'Monte les bras jusqu\'à hauteur d\'épaules, pas plus.', 'Redescends lentement, sans élan.'], [
  'x_elevlatpoulie|Élévation latérale à la poulie|poulie|s|1', 'x_elevlatmach|Élévations latérales à la machine|machine|s|1', 'x_elevlatassis|Élévations latérales assis|halteres banc|t|1',
  'x_oiseauhalt|Oiseau aux haltères (buste penché)|halteres|t|1', 'x_elevfront|Élévations frontales aux haltères|halteres|t|1', 'x_elevfrontdisque|Élévation frontale avec un disque|barre|s|1',
  'x_elevfrontelast|Élévations frontales à l\'élastique|elastique|m|1', 'x_oiseaumach|Oiseau à la machine (pec deck inversé)|machine|s|1', 'x_oiseaupoulie|Oiseau à la poulie (câbles croisés)|poulie|s|1',
  'x_tirmenton|Tirage menton, prise large|barre|s|2', 'x_tirmentonpoulie|Tirage menton à la poulie|poulie|s|2', 'x_ytw|Y-T-W allongé sur un banc incliné|halteres banc|t|1',
  'x_rotint|Rotation interne d\'épaule (élastique)|elastique|t|1', 'x_rotexthalt|Rotation externe couché sur le côté|halteres|t|1', 'x_pullapart|Écartement d\'élastique (bras tendus)|elastique|t|1',
  'x_cubain|Développé cubain|halteres|t|2', 'x_elevlatelast|Élévations latérales à l\'élastique|elastique|m|1', 'x_elevlat1|Élévation latérale un bras, penché contre un poteau|halteres|t|1',
  'x_oiseaucouche|Oiseau couché sur un banc incliné|halteres banc|t|1', 'x_facepullelast|Face pull à l\'élastique, bras hauts|elastique|m|1']);
famLib('delts', 'Trapèzes', ['cou'], ['fermier'],
  "Monte les épaules vers les oreilles, tiens 1 seconde, redescends : les bras restent tendus.",
  ['Debout, charge dans les mains, bras tendus.', 'Monte les épaules tout droit vers les oreilles.', 'Tiens 1 seconde, redescends lentement.'], [
  'x_hauss|Haussements d\'épaules aux haltères|halteres|t|1', 'x_haussbarre|Haussements d\'épaules à la barre|barre|s|1', 'x_haussmach|Haussements d\'épaules à la machine|machine|s|1',
  'x_haussetrap|Haussements d\'épaules à la trap bar|barre|s|1', 'x_hausseelast|Haussements d\'épaules à l\'élastique|elastique|m|1']);
famLib('hpull', 'Dos, biceps', ['dos'], ['rowhalt', 'rowbarre', 'tirhoriz'],
  "Tire les coudes vers les hanches, omoplates serrées, le dos reste plat et fixe.",
  ['Dos plat, ventre serré, bras tendus.', 'Tire la charge vers le bas du ventre, coudes près du corps.', 'Serre les omoplates 1 seconde, redescends lentement.'], [
  'x_rowkb|Rowing avec une kettlebell|kb|t|1', 'x_rowhalt2|Rowing buste penché aux haltères|halteres|t|1', 'x_pendlay|Rowing Pendlay (barre reposée au sol)|barre|s|3',
  'x_rowinvbarre|Rowing barre prise inversée|barre|s|2', 'x_tbar|Rowing T-bar (barre en angle)|barre|s|2', 'x_rowmach|Rowing à la machine|machine|s|1',
  'x_rowinc|Rowing appui poitrine sur banc incliné|halteres banc|t|1', 'x_sealrow|Rowing allongé sur un banc haut (seal row)|halteres banc|s|2', 'x_row1poulie|Rowing un bras à la poulie|poulie|s|1',
  'x_rowinv|Rowing inversé (sous une barre ou une table)|pdc|t|2', 'x_rowinvpieds|Rowing inversé pieds surélevés|pdc|t|3', 'x_rowporte|Rowing à la porte avec une serviette|pdc|m|1',
  'x_rowelast1|Rowing un bras à l\'élastique|elastique|m|1', 'x_meadows|Rowing Meadows (barre en angle, un bras)|barre|s|3', 'x_rowsmith|Rowing à la Smith machine|machine|s|1',
  'x_tirhorizlarg|Tirage horizontal prise large|poulie|s|1', 'x_tirhorizserr|Tirage horizontal prise serrée (triangle)|poulie|s|1', 'x_gorilla|Rowing gorille (2 kettlebells au sol)|kb|t|2',
  'x_renegade|Rowing en planche (renegade row)|halteres|t|3', 'x_rowtrx|Rowing aux sangles (TRX)|pdc|t|1', 'x_rowkroc|Rowing lourd un bras (kroc row)|halteres|t|3']);
famLib('vpull', 'Dos, biceps', ['epaule'], ['tractions', 'tracassist', 'tirvert'],
  "Tire les coudes vers les côtes, poitrine vers la barre : les épaules restent loin des oreilles.",
  ['Bras tendus, épaules basses, ventre serré.', 'Tire en amenant les coudes vers les côtes.', 'Redescends lentement jusqu\'à bras tendus.'], [
  'x_tractsupi|Tractions en supination (paumes vers toi)|traction|t|3', 'x_tractneutre|Tractions prise neutre|traction|t|3', 'x_tractlarg|Tractions prise large|traction|t|3',
  'x_tractneg|Tractions négatives (descente lente)|traction|t|2', 'x_tractelast|Tractions avec élastique d\'aide|traction elastique|t|2', 'x_tractlest|Tractions lestées|traction|t|3|k',
  'x_hang|Suspension à la barre|traction|t|1|s', 'x_scappull|Tractions d\'omoplates (sans plier les bras)|traction|t|1', 'x_tirvertserr|Tirage vertical prise serrée|poulie|s|1',
  'x_tirvertsupi|Tirage vertical prise inversée|poulie|s|1', 'x_tirvert1|Tirage vertical un bras|poulie|s|1', 'x_tirvertmach|Tirage vertical à la machine|machine|s|1',
  'x_pullbras|Tirage bras tendus à la poulie|poulie|s|1', 'x_pullbraselast|Tirage bras tendus à l\'élastique|elastique|m|1', 'x_tirvertgen|Tirage vertical à genoux (élastique)|elastique|m|1',
  'x_tractaustr|Tractions australiennes (barre basse)|pdc|t|2', 'x_tracttiens|Traction tenue en haut|traction|t|2|s']);
famLib('arms', 'Biceps', [], ['curl', 'curlmarteau'],
  "Coudes collés au corps et fixes : seuls les avant-bras bougent, sans élan du dos.",
  ['Debout ou assis, coudes près du corps.', 'Monte la charge en pliant les coudes.', 'Redescends lentement jusqu\'à bras presque tendus.'], [
  'x_curlbarre|Curl à la barre|barre|s|1', 'x_curlez|Curl à la barre EZ|barre|s|1', 'x_curlpoulie|Curl à la poulie basse|poulie|s|1',
  'x_curlconc|Curl concentré (assis, coude sur la cuisse)|halteres|t|1', 'x_curlinc|Curl incliné aux haltères|halteres banc|t|2', 'x_curlpupitre|Curl au pupitre (barre EZ)|barre|s|1',
  'x_curlpupmach|Curl pupitre à la machine|machine|s|1', 'x_curlelast|Curl à l\'élastique|elastique|m|1', 'x_curlkb|Curl avec une kettlebell|kb|t|1',
  'x_curlspider|Curl araignée (penché sur un banc)|halteres banc|t|2', 'x_curlinv|Curl prise inversée|barre|s|1', 'x_curlcorde|Curl marteau à la corde (poulie)|poulie|s|1',
  'x_zottman|Curl Zottman (paumes qui tournent en haut)|halteres|t|2', 'x_bayes|Curl à la poulie, bras derrière le corps|poulie|s|2', 'x_curl21|Curl 21 (3 × 7 répétitions)|barre|s|2',
  'x_curlhaut|Curl à la poulie haute (bras en croix)|poulie|s|2', 'x_curlalt|Curl alterné aux haltères|halteres|t|1', 'x_curlserv|Curl avec une serviette et un sac (maison)|pdc|m|1|k']);
famLib('arms', 'Triceps', ['epaule'], ['tripoulie', 'dipsbanc'],
  "Les coudes restent fixes, seuls les avant-bras bougent : tends les bras jusqu'au bout.",
  ['Coudes en place, près de la tête ou du corps.', 'Tends les bras en contractant l\'arrière du bras.', 'Reviens lentement, sans bouger les coudes.'], [
  'x_barrefront|Barre au front (couché)|barre banc|s|2', 'x_trihaltcouche|Extension triceps couché aux haltères|halteres banc|t|1', 'x_tricorde|Extension triceps à la corde|poulie|s|1',
  'x_tripoulhaut|Extension triceps au-dessus de la tête (poulie)|poulie|s|1', 'x_trihalt1|Extension triceps un bras au-dessus de la tête|halteres|t|1', 'x_trihalt2|Extension triceps à deux mains, haltère derrière la tête|halteres|t|1',
  'x_kickback|Kickback triceps (haltère)|halteres|t|1', 'x_trielast|Extension triceps à l\'élastique|elastique|m|1', 'x_trimach|Extension triceps à la machine|machine|s|1',
  'x_tripoulinv|Extension triceps prise inversée (poulie)|poulie|s|1', 'x_jmpress|JM press (barre)|barre banc|s|3', 'x_tate|Tate press (haltères vers la poitrine)|halteres banc|t|2',
  'x_dipschaise|Dips entre deux chaises|pdc|m|2', 'x_trikb|Extension triceps avec une kettlebell|kb|t|1', 'x_tripoulie1|Extension triceps un bras à la poulie|poulie|s|1']);
famLib('arms', 'Avant-bras, mains', ['poignet'], ['fermier'],
  "Petits mouvements du poignet, lents : l'avant-bras reste posé.",
  ['Avant-bras posé sur la cuisse ou un banc.', 'Plie ou tends le poignet lentement.', 'Reviens en contrôle.'], [
  'x_wristcurl|Flexion des poignets (haltère)|halteres|t|1', 'x_wristext|Extension des poignets (haltère)|halteres|t|1', 'x_enrouleur|Enrouleur de poignets (corde et poids)|halteres|t|1',
  'x_pronation|Rotation des poignets avec un marteau|halteres|t|1', 'x_balle|Serrer une balle (force des mains)|pdc|t|1']);

// ===================== CARDIO ET PUISSANCE =====================
famLib('power', 'Jambes (puissance)', ['genou'], ['sautsquat', 'sautbox'],
  "Explosif mais propre : tu sautes vite, tu atterris en douceur, genoux dans l'axe.",
  ['Pieds largeur de hanches, bras prêts.', 'Saute le plus vite possible en t\'aidant des bras.', 'Atterris sans bruit, genoux souples, et stabilise-toi.'], [
  'x_squatsaute|Squat sauté|pdc|t|2', 'x_fentesautee|Fentes sautées|pdc|t|3', 'x_sautlong|Saut en longueur sans élan|pdc|t|2',
  'x_grenouille|Sauts de grenouille enchaînés|pdc|t|2', 'x_pogos|Pogos (petits rebonds sur les chevilles)|pdc|t|1', 'x_sautlat|Sauts latéraux par-dessus une ligne|pdc|t|1',
  'x_tuck|Sauts genoux à la poitrine|pdc|t|3', 'x_sautbox1|Saut sur une box à une jambe|box|t|3', 'x_drop|Drop jump (descendre et rebondir)|box|t|3',
  'x_squatsautebarre|Squat sauté léger à la barre|barre|s|3', 'x_trapjump|Saut à la trap bar|barre|s|3', 'x_sautcloche|Sauts à cloche-pied|pdc|t|2',
  'x_sautvert|Saut vertical maximal|pdc|t|1', 'x_haies|Sauts par-dessus des petites haies|pdc|t|2']);
famLib('power', 'Tout le corps (puissance)', ['dos', 'epaule'], ['lancer', 'swing'],
  "Toute la force part des jambes et des hanches, puis passe dans les bras : vite et précis.",
  ['Pieds largeur d\'épaules, dos plat.', 'Pousse fort avec les jambes et les hanches.', 'Finis le geste avec les bras, puis reprends ta position.'], [
  'x_slam|Slam ball (lancer le ballon au sol)|mb|t|1', 'x_mbpoitrine|Passe de poitrine au médecine-ball|mb|t|1', 'x_mbrot|Lancer en rotation contre un mur|mb|t|2',
  'x_mbarriere|Lancer du médecine-ball vers l\'arrière|mb|t|2', 'x_wallball|Wall ball (squat puis lancer au mur)|mb|t|2', 'x_pompesclap|Pompes claquées|pdc|t|3',
  'x_pompesexpl|Pompes explosives (mains qui décollent)|pdc|t|2', 'x_powerclean|Épaulé (power clean)|barre|s|3', 'x_hangclean|Épaulé depuis les cuisses|barre|s|3',
  'x_snatch|Arraché (snatch)|barre|s|3', 'x_hangsnatch|Arraché depuis les cuisses|barre|s|3', 'x_jerk|Jeté poussé (push jerk)|barre|s|3',
  'x_kbclean|Épaulé kettlebell|kb|t|2', 'x_kbsnatch|Arraché kettlebell|kb|t|3', 'x_dbsnatch|Arraché haltère un bras|halteres|t|2',
  'x_thruster|Thruster (squat puis développé)|halteres barre|t|2', 'x_swing1|Swing kettlebell un bras|kb|t|2', 'x_swing2|Swing à deux kettlebells|kb|t|3',
  'x_highpull|Tirage haut explosif|barre kb|s|2', 'x_mbsquat|Lancer vertical du médecine-ball depuis le squat|mb|t|2']);
famLib('cardio', 'Cœur, endurance', ['genou'], ['corde', 'veloint'],
  "Un rythme que tu tiens : le cœur monte, tu respires fort mais tu restes en contrôle.",
  ['Échauffe-toi 1 à 2 minutes plus doucement.', 'Garde un rythme régulier, en respirant fort.', 'Ralentis progressivement à la fin.'], [
  'x_burpees|Burpees|pdc|t|2|p', 'x_jacks|Jumping jacks|pdc|t|1|s', 'x_climber|Mountain climbers (genoux vers la poitrine en planche)|pdc|t|1|s',
  'x_skipping|Montées de genoux sur place|pdc|t|1|s', 'x_talonsfesses|Talons-fesses sur place|pdc|t|1|s', 'x_shadow|Boxe dans le vide (shadow)|pdc|t|1|s',
  'x_rameurint|Rameur : 30 s vite, 60 s tranquille|machine|s|1|s', 'x_rameurcont|Rameur en continu|machine|s|1|s', 'x_velocont|Vélo en continu|velo|s|1|s',
  'x_velotabata|Vélo : 20 s à fond, 10 s de repos|velo|s|2|s', 'x_airbike|Vélo à bras (air bike)|machine|s|2|s', 'x_skierg|Ski erg (tirage debout)|machine|s|2|s',
  'x_tapisinc|Marche inclinée sur tapis|machine|s|1|s', 'x_tapisint|Tapis : 1 min vite, 1 min lent|machine|s|2|s', 'x_ellipint|Elliptique : 1 min vite, 1 min lent|machine|s|1|s',
  'x_stepmach|Escalier ou stepper|machine|s|1|s', 'x_marchesur|Marche rapide sur place|pdc|m|1|s', 'x_step|Monter-descendre une marche|banc pdc|t|1|s',
  'x_cordedouble|Corde à sauter : double tour|corde|t|3|p', 'x_cordealt|Corde à sauter, pieds alternés|corde|t|2|s', 'x_battle|Cordes ondulatoires (battle rope)|machine|s|2|s',
  'x_sprint|Sprints courts (10 à 20 m)|pdc|t|2|p', 'x_navette|Courses navettes|pdc|t|2|s', 'x_cote|Montées de côte en courant|pdc|t|2|p',
  'x_squatthrust|Squat thrust (burpee sans pompe)|pdc|t|1|p', 'x_patineur|Bonds de patineur|pdc|t|2|s', 'x_jackssquat|Squats jacks (écarts sautés en squat)|pdc|t|2|s',
  'x_pasboxe|Pas chassés et esquives|pdc|t|1|s', 'x_kbcomplex|Circuit kettlebell (swing, squat, développé)|kb|t|2|s', 'x_planchejacks|Planche, sauts pieds écartés-serrés|pdc|t|2|s']);

// ===================== ÉTIREMENTS ET MOBILITÉ (rangés par partie du corps) =====================
famLib('mob', 'Mobilité (bas du corps)', [], [],
  "Doucement, sans douleur : tu respires lentement et tu te relâches un peu plus à chaque expiration.",
  ['Installe-toi confortablement.', 'Va jusqu\'à sentir un étirement léger, jamais de douleur.', 'Respire lentement et tiens la position.'], [
  'x_stischios|Étirement de l\'arrière des cuisses|pdc|t|1|s', 'x_stquad|Étirement de l\'avant des cuisses (debout)|pdc|t|1|s', 'x_stpsoas|Étirement du psoas (fente genou au sol)|pdc|t|1|s',
  'x_stmollet|Étirement des mollets contre un mur|pdc|t|1|s', 'x_stfessier|Étirement des fessiers (couché, cheville sur le genou)|pdc|t|1|s', 'x_stpigeon|Posture du pigeon|pdc|t|2|s',
  'x_stpapillon|Papillon (adducteurs)|pdc|t|1|s', 'x_stgrenouille|Grenouille (adducteurs, à quatre pattes)|pdc|t|2|s', 'x_sttfl|Étirement de l\'extérieur de la cuisse|pdc|t|1|s',
  'x_mobcheville|Mobilité de cheville (genou vers le mur)|pdc|t|1|p', 'x_mobhanche90|Rotations de hanches assis (90-90)|pdc|t|1|p', 'x_mobsquat|Squat profond tenu avec les coudes|pdc|t|1|s',
  'x_rouleaujambe|Rouleau de massage sur les cuisses|pdc|t|1|s', 'x_mobjambe|Balanciers de jambe (avant-arrière)|pdc|t|1|p'], 'bas');
famLib('mob', 'Mobilité (centre du corps)', [], [],
  "Doucement, sans douleur : tu respires lentement et tu te relâches un peu plus à chaque expiration.",
  ['Installe-toi confortablement.', 'Bouge lentement, sans forcer.', 'Respire profondément pendant tout le mouvement.'], [
  'x_chatvache|Dos rond, dos creux (chat-vache)|pdc|t|1|p', 'x_enfant|Posture de l\'enfant|pdc|t|1|s', 'x_cobra|Cobra (étirement du ventre)|pdc|t|1|s',
  'x_torsion|Torsion couchée|pdc|t|1|s', 'x_genouxpoitrine|Genoux à la poitrine (couché)|pdc|t|1|s', 'x_rotthor|Rotations du haut du dos à quatre pattes|pdc|t|1|p',
  'x_flexlatst|Étirement sur le côté (bras au-dessus de la tête)|pdc|t|1|s', 'x_respiration|Respiration lente par le ventre|pdc|t|1|s', 'x_bascule|Bascules du bassin couché|pdc|t|1|p',
  'x_rouleaudos|Rouleau de massage sur le haut du dos|pdc|t|1|s', 'x_worldsgreatest|Le meilleur étirement du monde (fente et rotation)|pdc|t|2|p'], 'centre');
famLib('mob', 'Mobilité (haut du corps)', [], [],
  "Doucement, sans douleur : tu respires lentement et tu te relâches un peu plus à chaque expiration.",
  ['Installe-toi, épaules basses.', 'Va jusqu\'à sentir un étirement léger.', 'Respire lentement et tiens la position.'], [
  'x_stpecs|Étirement des pectoraux contre un mur|pdc|t|1|s', 'x_stepaule|Étirement de l\'épaule (bras croisé)|pdc|t|1|s', 'x_sttriceps|Étirement des triceps (main dans le dos)|pdc|t|1|s',
  'x_stdorsaux|Étirement du dos (suspendu ou mains sur une table)|pdc|t|1|s', 'x_stcou|Étirement du cou (oreille vers l\'épaule)|pdc|t|1|s', 'x_stpoignets|Étirement des poignets|pdc|t|1|s',
  'x_cerclesbras|Grands cercles de bras|pdc|t|1|p', 'x_passebaton|Passer un bâton derrière la tête (épaules)|pdc|t|1|p', 'x_angemur|Ange contre le mur (bras qui glissent)|pdc|t|1|p',
  'x_rouleauepaule|Balle de massage sur l\'épaule|pdc|t|1|s'], 'haut');
// Dans la grande liste : chaque exercice entre dans EXF (sans écraser ceux du programme) ; on garde l'ordre.
for (const e of FAM_LIB) if (!EXF[e.id]) EXF[e.id] = e;
