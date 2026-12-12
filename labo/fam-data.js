/* ================= TNR Famille · la bibliothèque (exercices, repas, mobilité, messages) =================
   Aucune IA : tout ce que l'appli propose vient de ces listes et des règles de fam-core.js.
   Exercice : [id, nom, groupe, schéma, matériel, lieu, niveau, zones sensibles, consigne, étapes, unité, remplaçants]
   · schéma : squat, hinge (charnière de hanche), lunge (une jambe), hpush / vpush (pousser devant / au-dessus),
     hpull / vpull (tirer vers soi / du haut), core (gainage), carry (porter), calf (mollets), arms, delts, glute,
     neck, power (puissance), cardio
   · matériel : barre, halteres, kb (kettlebell), machine, poulie, elastique, banc, traction (barre de traction),
     box, mb (médecine-ball), velo, corde, pdc (poids du corps : rien)
   · lieu : salle, maison, tous · niveau 1 (facile) à 3 · zones : genou, dos, epaule, poignet, hanche, cou
   · unité : kg (charge), pdc (poids du corps : on compte les répétitions), s (secondes) */
const FAM_EX = [
  // Squat
  ['squat', 'Squat à la barre', 'Cuisses, fessiers', 'squat', ['barre'], 'salle', 2, ['genou', 'dos'], 'Pieds largeur d\'épaules, descends en gardant le dos droit, remonte en poussant le sol.', ['Barre sur le haut du dos, pas sur la nuque.', 'Descends les fesses en arrière et en bas, genoux dans l\'axe des pieds.', 'Remonte en soufflant, le buste reste fier.'], 'kg', ['gobelet', 'presse', 'squatbox']],
  ['gobelet', 'Squat gobelet', 'Cuisses, fessiers', 'squat', ['halteres', 'kb'], 'tous', 1, ['genou'], 'Un haltère tenu contre la poitrine, descends entre tes jambes, coudes vers le bas.', ['Tiens l\'haltère contre ta poitrine.', 'Descends comme pour t\'asseoir, talons au sol.', 'Remonte en poussant le sol.'], 'kg', ['squatbox', 'presse', 'squatpdc']],
  ['presse', 'Presse à cuisses', 'Cuisses, fessiers', 'squat', ['machine'], 'salle', 1, ['genou'], 'Pieds au milieu du plateau, descends sans décoller le bas du dos.', ['Pieds largeur de hanches au milieu du plateau.', 'Descends lentement jusqu\'à 90° aux genoux.', 'Pousse sans verrouiller les genoux en haut.'], 'kg', ['gobelet', 'squatbox']],
  ['squatbox', 'Squat assis-debout (sur une chaise)', 'Cuisses, fessiers', 'squat', ['pdc', 'halteres'], 'tous', 1, [], 'Assieds-toi doucement sur la chaise, relève-toi sans t\'aider des mains.', ['Chaise derrière toi, pieds un peu écartés.', 'Touche la chaise des fesses sans t\'affaler.', 'Relève-toi en poussant les talons.'], 'kg', ['squatpdc', 'pont']],
  ['squatpdc', 'Squat au poids du corps', 'Cuisses, fessiers', 'squat', ['pdc'], 'tous', 1, ['genou'], 'Bras devant pour l\'équilibre, descends aussi bas que tu restes droit.', ['Pieds largeur d\'épaules.', 'Descends les fesses en arrière, bras tendus devant.', 'Remonte en soufflant.'], 'pdc', ['squatbox', 'pont']],
  // Charnière de hanche
  ['rdl', 'Soulevé de terre jambes tendues', 'Arrière des cuisses, fessiers', 'hinge', ['barre', 'halteres'], 'tous', 2, ['dos'], 'Genoux un peu fléchis, pousse les fesses en arrière, la charge glisse le long des cuisses.', ['Charge contre les cuisses, dos plat.', 'Pousse les fesses en arrière jusqu\'à sentir l\'arrière des cuisses.', 'Reviens en serrant les fessiers.'], 'kg', ['thrust', 'pont', 'legcurl']],
  ['sdt', 'Soulevé de terre', 'Dos, cuisses, fessiers', 'hinge', ['barre'], 'salle', 3, ['dos'], 'Barre contre les tibias, dos plat, pousse le sol pour te relever.', ['Pieds sous la barre, mains juste en dehors des jambes.', 'Dos plat, poitrine sortie, barre collée aux jambes.', 'Pousse le sol, hanches et épaules montent ensemble.'], 'kg', ['rdl', 'thrust']],
  ['thrust', 'Hip thrust (poussée de hanches)', 'Fessiers', 'glute', ['barre', 'halteres', 'banc'], 'tous', 1, [], 'Haut du dos sur le banc, pousse les hanches vers le plafond et serre les fessiers 1 s.', ['Omoplates sur le bord du banc, charge sur les hanches.', 'Pousse avec les talons jusqu\'à l\'alignement genoux-hanches-épaules.', 'Tiens 1 s en haut, redescends lentement.'], 'kg', ['pont', 'rdl']],
  ['pont', 'Pont fessier au sol', 'Fessiers', 'glute', ['pdc', 'halteres'], 'tous', 1, [], 'Allongé, pieds au sol, monte les hanches et serre les fessiers.', ['Allongé sur le dos, genoux pliés.', 'Monte les hanches en poussant les talons.', 'Tiens 2 s, redescends doucement.'], 'pdc', ['thrust']],
  ['swing', 'Swing kettlebell', 'Fessiers, arrière des cuisses', 'power', ['kb'], 'tous', 2, ['dos'], 'Le mouvement vient des hanches, pas des bras : un coup de hanches sec.', ['Kettlebell entre les pieds, dos plat.', 'Passe-la entre les jambes puis claque les hanches vers l\'avant.', 'Les bras suivent, la cloche monte à hauteur de poitrine.'], 'kg', ['thrust', 'lancer']],
  ['legcurl', 'Leg curl (machine arrière des cuisses)', 'Arrière des cuisses', 'hinge', ['machine'], 'salle', 1, [], 'Plie les genoux en contrôlant, reviens lentement en 3 s.', ['Règle le coussin juste au-dessus des talons.', 'Plie les genoux à fond.', 'Reviens en 3 s.'], 'kg', ['rdl', 'pont']],
  ['lombaire', 'Extension du dos (banc à 45°)', 'Bas du dos, fessiers', 'hinge', ['machine'], 'salle', 1, [], 'Descends le buste lentement, remonte jusqu\'à l\'alignement, pas plus haut.', ['Hanches sur le coussin, pieds calés.', 'Descends le buste dos plat.', 'Remonte en serrant les fessiers, sans te cambrer.'], 'pdc', ['birddog', 'pont']],
  // Une jambe
  ['fente', 'Fente arrière', 'Cuisses, fessiers', 'lunge', ['pdc', 'halteres'], 'tous', 1, ['genou'], 'Grand pas en arrière, le genou arrière frôle le sol, pousse sur le pied avant.', ['Debout, un grand pas en arrière.', 'Descends droit, genou avant au-dessus du pied.', 'Reviens en poussant sur le talon avant.'], 'kg', ['stepup', 'squatbox']],
  ['fentemarche', 'Fentes marchées', 'Cuisses, fessiers', 'lunge', ['halteres', 'pdc'], 'tous', 2, ['genou'], 'Avance en fentes, buste droit, un pas après l\'autre.', ['Haltères le long du corps.', 'Grand pas en avant, descends.', 'Ramène le pied arrière devant pour le pas suivant.'], 'kg', ['fente', 'stepup']],
  ['bulgare', 'Squat bulgare', 'Cuisses, fessiers', 'lunge', ['halteres', 'banc'], 'tous', 2, ['genou'], 'Pied arrière sur le banc, descends droit sur la jambe avant.', ['Dos à un banc, un pied posé derrière.', 'Descends jusqu\'à ce que la cuisse avant soit à plat.', 'Remonte en poussant sur la jambe avant.'], 'kg', ['fente', 'stepup']],
  ['stepup', 'Montée sur banc (step-up)', 'Cuisses, fessiers', 'lunge', ['banc', 'pdc', 'halteres'], 'tous', 1, [], 'Monte sur le banc en poussant sur la jambe du haut, redescends lentement.', ['Un pied entier sur le banc ou une marche.', 'Pousse sur ce pied pour monter.', 'Redescends en 2 s, change de jambe à la fin de la série.'], 'kg', ['fente', 'squatbox']],
  // Pousser devant
  ['dcbarre', 'Développé couché à la barre', 'Pectoraux, triceps', 'hpush', ['barre', 'banc'], 'salle', 2, ['epaule'], 'Omoplates serrées sur le banc, descends la barre au bas des pectoraux.', ['Allongé, yeux sous la barre, pieds au sol.', 'Descends la barre en contrôle jusqu\'à la poitrine.', 'Pousse en soufflant.'], 'kg', ['dchalt', 'pompes', 'chestpress']],
  ['dchalt', 'Développé couché aux haltères', 'Pectoraux, triceps', 'hpush', ['halteres'], 'tous', 1, ['epaule'], 'Coudes à 45° du corps, descends jusqu\'à étirer les pectoraux.', ['Allongé, un haltère dans chaque main.', 'Descends les coudes un peu sous le banc.', 'Pousse vers le haut, les haltères se rapprochent.'], 'kg', ['pompes', 'chestpress']],
  ['pompes', 'Pompes', 'Pectoraux, triceps', 'hpush', ['pdc'], 'tous', 2, ['poignet', 'epaule'], 'Corps gainé comme une planche, la poitrine descend près du sol.', ['Mains un peu plus larges que les épaules.', 'Descends la poitrine, coudes vers l\'arrière.', 'Pousse le sol, le corps reste droit.'], 'pdc', ['pompesinc', 'dchalt']],
  ['pompesinc', 'Pompes mains sur un banc', 'Pectoraux, triceps', 'hpush', ['pdc', 'banc'], 'tous', 1, ['poignet'], 'Plus les mains sont hautes, plus c\'est facile.', ['Mains sur un banc ou une table solide.', 'Descends la poitrine vers le bord.', 'Pousse, corps bien droit.'], 'pdc', ['pompes', 'chestpress']],
  ['chestpress', 'Presse pectoraux (machine)', 'Pectoraux, triceps', 'hpush', ['machine'], 'salle', 1, [], 'Poignées à hauteur de poitrine, pousse sans décoller le dos.', ['Règle le siège : poignées à hauteur de poitrine.', 'Pousse en soufflant.', 'Reviens en 2 s.'], 'kg', ['dchalt', 'pompesinc']],
  // Pousser au-dessus
  ['dmhalt', 'Développé épaules aux haltères', 'Épaules, triceps', 'vpush', ['halteres'], 'tous', 1, ['epaule'], 'Assis dos calé, pousse les haltères au-dessus de la tête sans te cambrer.', ['Assis, haltères à hauteur d\'oreilles.', 'Pousse vers le haut.', 'Redescends en contrôle.'], 'kg', ['landmine', 'elevlat']],
  ['dmbarre', 'Développé militaire à la barre', 'Épaules, triceps', 'vpush', ['barre'], 'salle', 2, ['epaule', 'dos'], 'Debout, fessiers serrés, la barre passe près du visage.', ['Barre sur le haut de la poitrine.', 'Pousse au-dessus de la tête, la tête passe sous la barre.', 'Redescends en contrôle.'], 'kg', ['dmhalt', 'landmine']],
  ['landmine', 'Développé landmine (barre en angle)', 'Épaules, pectoraux', 'vpush', ['barre'], 'salle', 2, [], 'Un bout de barre calé au sol, pousse l\'autre bout vers l\'avant et le haut.', ['Tiens le bout de la barre à hauteur d\'épaule.', 'Pousse en diagonale vers le haut.', 'Reviens en contrôle.'], 'kg', ['dmhalt', 'pompesinc']],
  ['elevlat', 'Élévations latérales', 'Épaules', 'delts', ['halteres', 'poulie', 'elastique'], 'tous', 1, [], 'Monte les bras sur les côtés jusqu\'aux épaules, coudes un peu fléchis.', ['Haltères légers le long du corps.', 'Monte sur les côtés jusqu\'à l\'horizontale.', 'Redescends en 2 s.'], 'kg', ['facepull']],
  // Tirer vers soi
  ['rowhalt', 'Rowing haltère un bras', 'Dos, biceps', 'hpull', ['halteres'], 'tous', 1, [], 'Une main et un genou sur le banc, tire l\'haltère vers la hanche.', ['Dos plat, un appui sur le banc.', 'Tire le coude vers le plafond.', 'Redescends en étirant le dos.'], 'kg', ['tirhoriz', 'rowelast']],
  ['rowbarre', 'Rowing barre', 'Dos, biceps', 'hpull', ['barre'], 'salle', 2, ['dos'], 'Buste penché dos plat, tire la barre vers le nombril.', ['Penché en avant, genoux fléchis, dos plat.', 'Tire la barre vers le nombril.', 'Redescends en contrôle.'], 'kg', ['rowhalt', 'tirhoriz']],
  ['tirhoriz', 'Tirage horizontal (poulie)', 'Dos, biceps', 'hpull', ['poulie', 'machine'], 'salle', 1, [], 'Assis, tire la poignée vers le ventre en serrant les omoplates.', ['Assis, pieds calés, dos droit.', 'Tire vers le ventre, coudes le long du corps.', 'Reviens en étirant les bras.'], 'kg', ['rowhalt', 'rowelast']],
  ['rowelast', 'Rowing à l\'élastique', 'Dos, biceps', 'hpull', ['elastique'], 'maison', 1, [], 'Élastique accroché devant toi, tire les coudes vers l\'arrière.', ['Élastique accroché à une porte ou un poteau.', 'Tire les coudes vers l\'arrière.', 'Reviens lentement.'], 'pdc', ['rowhalt']],
  ['facepull', 'Face pull (tirage vers le visage)', 'Arrière des épaules', 'delts', ['poulie', 'elastique'], 'tous', 1, [], 'Tire la corde vers ton front, coudes hauts : bon pour la posture.', ['Corde à hauteur de visage.', 'Tire vers le front, coudes hauts et écartés.', 'Reviens en contrôle.'], 'kg', ['elevlat', 'rotext']],
  // Tirer du haut
  ['tractions', 'Tractions', 'Dos, biceps', 'vpull', ['traction'], 'tous', 3, ['epaule'], 'Pars bras tendus, monte le menton au-dessus de la barre.', ['Mains un peu plus larges que les épaules.', 'Tire les coudes vers les côtes.', 'Redescends bras tendus.'], 'pdc', ['tracassist', 'tirvert']],
  ['tracassist', 'Tractions assistées', 'Dos, biceps', 'vpull', ['machine', 'traction'], 'tous', 2, [], 'Un élastique sous les pieds ou la machine t\'aide : même mouvement que les tractions.', ['Élastique ou machine pour t\'alléger.', 'Monte le menton au-dessus de la barre.', 'Redescends lentement.'], 'pdc', ['tirvert', 'tirelast']],
  ['tirvert', 'Tirage vertical (poulie haute)', 'Dos, biceps', 'vpull', ['poulie', 'machine'], 'salle', 1, [], 'Tire la barre vers le haut de la poitrine, buste un peu en arrière.', ['Assis, cuisses calées.', 'Tire la barre vers le haut de la poitrine.', 'Remonte bras tendus en contrôle.'], 'kg', ['tracassist', 'tirelast']],
  ['tirelast', 'Tirage vers le bas à l\'élastique', 'Dos, biceps', 'vpull', ['elastique'], 'maison', 1, [], 'Élastique accroché en haut, tire vers ta poitrine.', ['Élastique accroché en haut d\'une porte.', 'Tire les coudes vers les côtes.', 'Remonte lentement.'], 'pdc', ['rowelast']],
  // Gainage
  ['planche', 'Gainage (planche)', 'Abdos, tout le tronc', 'core', ['pdc'], 'tous', 1, [], 'Sur les avant-bras, corps droit de la tête aux talons, respire.', ['Coudes sous les épaules.', 'Serre les fessiers et le ventre.', 'Tiens sans creuser le dos.'], 's', ['deadbug', 'birddog']],
  ['planchelat', 'Gainage sur le côté', 'Abdos (côtés)', 'core', ['pdc'], 'tous', 1, [], 'Sur un avant-bras, hanches hautes, corps bien aligné.', ['Coude sous l\'épaule, pieds l\'un sur l\'autre.', 'Monte les hanches.', 'Tiens, puis change de côté.'], 's', ['pallof']],
  ['deadbug', 'Dead bug (bras et jambe opposés)', 'Abdos', 'core', ['pdc'], 'tous', 1, [], 'Sur le dos, le bas du dos reste collé au sol pendant que bras et jambe opposés s\'allongent.', ['Sur le dos, bras au plafond, genoux à 90°.', 'Allonge un bras et la jambe opposée.', 'Reviens, change de côté.'], 'pdc', ['planche', 'birddog']],
  ['pallof', 'Pallof press (anti-rotation)', 'Abdos (côtés)', 'core', ['poulie', 'elastique'], 'tous', 1, [], 'De profil à la poulie, pousse les mains devant toi sans tourner.', ['De côté, poignée contre la poitrine.', 'Pousse les bras devant, résiste à la rotation.', 'Reviens, puis change de côté.'], 'kg', ['planchelat', 'deadbug']],
  ['releve', 'Relevés de genoux suspendu', 'Abdos', 'core', ['traction'], 'tous', 2, ['epaule'], 'Suspendu à la barre, monte les genoux vers la poitrine sans balancer.', ['Suspendu, bras tendus.', 'Monte les genoux vers la poitrine.', 'Redescends lentement.'], 'pdc', ['deadbug', 'planche']],
  ['birddog', 'Bird dog (bras et jambe à quatre pattes)', 'Dos, abdos', 'core', ['pdc'], 'tous', 1, [], 'À quatre pattes, allonge un bras et la jambe opposée sans bouger le dos.', ['Mains sous les épaules, genoux sous les hanches.', 'Allonge bras et jambe opposés.', 'Tiens 2 s, change de côté.'], 'pdc', ['deadbug']],
  // Porter, mollets
  ['fermier', 'Marche du fermier', 'Prise, tronc, épaules', 'carry', ['halteres', 'kb'], 'tous', 1, [], 'Une charge lourde dans chaque main, marche droit, épaules basses.', ['Une charge dans chaque main.', 'Marche à petits pas, buste droit.', 'Pose doucement à la fin.'], 's', ['planche']],
  ['mollets', 'Mollets debout', 'Mollets', 'calf', ['pdc', 'halteres', 'machine'], 'tous', 1, [], 'Sur une marche, monte sur la pointe des pieds, redescends lentement le talon.', ['Avant des pieds sur une marche.', 'Monte haut sur la pointe.', 'Redescends en 2 s sous la marche.'], 'kg', []],
  // Bras
  ['curl', 'Curl biceps aux haltères', 'Biceps', 'arms', ['halteres'], 'tous', 1, [], 'Coudes collés au corps, monte les haltères sans balancer.', ['Debout, haltères le long du corps.', 'Plie les coudes, paumes vers le haut.', 'Redescends en 2 s.'], 'kg', ['curlmarteau']],
  ['curlmarteau', 'Curl marteau', 'Biceps, avant-bras', 'arms', ['halteres'], 'tous', 1, [], 'Paumes face à face, monte les haltères comme un marteau.', ['Paumes tournées vers les cuisses.', 'Plie les coudes.', 'Redescends lentement.'], 'kg', ['curl']],
  ['tripoulie', 'Extension triceps à la poulie', 'Triceps', 'arms', ['poulie'], 'salle', 1, [], 'Coudes collés au corps, tends les bras vers le bas.', ['Corde ou barre en haut de la poulie.', 'Tends les bras vers le bas.', 'Remonte jusqu\'à 90°.'], 'kg', ['dipsbanc']],
  ['dipsbanc', 'Dips sur un banc', 'Triceps', 'arms', ['banc', 'pdc'], 'tous', 1, ['epaule'], 'Mains sur le bord du banc, descends les fesses en pliant les coudes.', ['Mains derrière toi sur le banc.', 'Plie les coudes vers l\'arrière.', 'Pousse pour remonter.'], 'pdc', ['tripoulie']],
  // Hanches, cuisses (machines)
  ['abduction', 'Écartés de hanches (machine ou élastique)', 'Fessiers (côtés)', 'glute', ['machine', 'elastique'], 'tous', 1, [], 'Écarte les genoux contre la résistance, reviens lentement.', ['Assis ou élastique au-dessus des genoux.', 'Écarte les genoux.', 'Reviens en 2 s.'], 'kg', ['pont']],
  ['legext', 'Leg extension (machine avant des cuisses)', 'Avant des cuisses', 'squat', ['machine'], 'salle', 1, ['genou'], 'Tends les jambes, tiens 1 s, reviens en contrôle.', ['Dos calé, coussin sur le bas des tibias.', 'Tends les jambes.', 'Reviens en 2 s.'], 'kg', ['squatbox', 'stepup']],
  // Cou et épaules (sports de combat)
  ['couiso', 'Cou en isométrie (main contre la tête)', 'Cou', 'neck', ['pdc'], 'tous', 1, ['cou'], 'Pousse la tête contre ta main sans bouger : devant, derrière, chaque côté.', ['Main sur le front, pousse sans bouger 10 s.', 'Puis derrière la tête, puis chaque côté.', 'Force moyenne, jamais de douleur.'], 's', []],
  ['rotext', 'Rotation externe d\'épaule (élastique)', 'Épaules (coiffe)', 'delts', ['elastique', 'poulie'], 'tous', 1, [], 'Coude collé au corps, tourne l\'avant-bras vers l\'extérieur.', ['Coude contre les côtes, plié à 90°.', 'Tourne l\'avant-bras vers l\'extérieur.', 'Reviens lentement.'], 'pdc', ['facepull']],
  // Puissance (os et nerfs)
  ['sautbox', 'Saut sur une box (on redescend en marchant)', 'Jambes (puissance)', 'power', ['box'], 'tous', 2, ['genou'], 'Saute sur la box, atterris doucement, redescends en marchant.', ['Box basse pour commencer.', 'Balance les bras et saute.', 'Atterris en douceur, redescends à pied.'], 'pdc', ['lancer', 'stepup']],
  ['sautsquat', 'Petits sauts sur place', 'Jambes, os', 'power', ['pdc'], 'tous', 1, ['genou'], 'Petits sauts toniques sur l\'avant du pied : bon pour les os.', ['Debout, genoux souples.', 'Saute sur place, petits rebonds.', 'Atterris sur l\'avant du pied, sans bruit.'], 'pdc', ['stepup']],
  ['talons', 'Retombées sur les talons', 'Os des hanches', 'power', ['pdc'], 'tous', 1, [], 'Monte sur la pointe des pieds, puis laisse-toi retomber sur les talons : un petit choc bon pour les os, sans sauter.', ['Debout, pieds largeur de hanches, une main au mur.', 'Monte haut sur la pointe des pieds.', 'Laisse-toi retomber d\'un coup sur les talons, genoux souples. 1 s de pause.'], 'pdc', ['mollets']],
  ['lancer', 'Lancer de médecine-ball contre un mur', 'Tout le corps (puissance)', 'power', ['mb'], 'tous', 1, [], 'Lance le ballon fort contre le mur depuis la poitrine, rattrape-le.', ['Face au mur, ballon contre la poitrine.', 'Lance fort et droit.', 'Rattrape et recommence.'], 'pdc', ['swing']],
  // Cardio
  ['veloint', 'Vélo : 30 s vite, 60 s tranquille', 'Cœur, endurance', 'cardio', ['velo'], 'salle', 1, [], 'Alterne 30 s à fond et 60 s tranquille.', ['Échauffe-toi 3 min tranquille.', '30 s vite, 60 s tranquille, 6 fois.', 'Termine 2 min tranquille.'], 's', ['corde']],
  ['corde', 'Corde à sauter', 'Cœur, mollets, os', 'cardio', ['corde'], 'tous', 1, ['genou'], 'Petits sauts réguliers, poignets qui tournent, épaules basses.', ['Corde à la bonne taille.', 'Petits sauts sur l\'avant des pieds.', 'Respire régulièrement.'], 's', ['veloint']]
];
const EXF = Object.fromEntries(FAM_EX.map(([id, n, g, pat, eq, place, lvl, zones, cue, steps, unit, alt]) => [id, {id, n, g, pat, eq, place, lvl, zones, cue, steps, unit, alt}]));

// Les activités (vélo, marche, natation, foot…) : on les ajoute au planning avec une durée (secondes, minutes ou heures).
// Elles ne sont jamais mises d'office dans un programme (le moteur ne lit que FAM_EX).
// [id, nom, mots pour la recherche, dépense en MET (1 = au repos), consigne, famille] · rangées des plus pratiquées aux moins pratiquées.
// Familles (les bulles du bouton +) : cardio, renfo (renforcement), coll (sport collectif), doux (détente), autre (tout le reste).
const FAM_ACT = [
  ['a_marche', 'Marche', 'marche promenade balade pied', 3.5, 'Marche d\'un bon pas, les bras bougent avec toi.', 'cardio'],
  ['a_course', 'Course à pied', 'course footing jogging courir running', 8, 'Un rythme où tu peux encore dire une phrase.', 'cardio'],
  ['a_velo', 'Vélo extérieur', 'velo exterieur bicyclette cyclisme route balade dehors', 6, 'Selle à hauteur de hanche, une jambe presque tendue en bas.', 'cardio'],
  ['a_natation', 'Natation', 'natation nage piscine nager', 6, 'Souffle dans l\'eau, inspire quand la bouche sort.', 'cardio'],
  ['a_rando', 'Randonnée', 'randonnee rando montagne chemin', 6, 'Petits pas dans les montées, et bois souvent.', 'cardio'],
  ['a_veloapp', 'Vélo intérieur', 'velo interieur appartement home trainer biking spinning salle', 5.5, 'Règle la selle : la jambe est presque tendue en bas du coup de pédale.', 'cardio'],
  ['a_yoga', 'Yoga', 'yoga souplesse respiration', 2.5, 'Respire lentement, ne force jamais dans une posture.', 'doux'],
  ['a_foot', 'Football', 'football foot futsal ballon soccer', 7, 'Échauffe bien les cuisses et les adducteurs avant de frapper fort.', 'coll'],
  ['a_tennis', 'Tennis', 'tennis raquette', 7, 'Échauffe bien les épaules avant de taper fort.', 'autre'],
  ['a_nordique', 'Marche nordique', 'marche nordique batons', 5, 'Plante le bâton à côté du pied arrière et pousse derrière toi : les bras travaillent aussi.', 'cardio'],
  ['a_danse', 'Danse', 'danse zumba salsa bal hip hop', 5, 'Amuse-toi : tout mouvement compte.', 'autre'],
  ['a_pilates', 'Pilates', 'pilates gainage tapis', 3, 'Ventre rentré, mouvements lents et précis.', 'renfo'],
  ['a_crosstrain', 'Cross-training', 'cross training crossfit hiit fonctionnel', 8, 'La technique avant la vitesse : ralentis dès que le geste se dégrade.', 'renfo'],
  ['a_circuit', 'Circuit training', 'circuit training renforcement cours collectif bodypump', 7, 'Garde un rythme régulier d\'un atelier à l\'autre.', 'renfo'],
  ['a_basket', 'Basket-ball', 'basket basketball ballon panier', 6.5, 'Atterris genoux souples après chaque saut.', 'coll'],
  ['a_padel', 'Padel', 'padel raquette', 6, 'Échauffe les épaules et les mollets avant le match.', 'autre'],
  ['a_badminton', 'Badminton', 'badminton volant raquette', 5.5, 'Petits pas rapides, genoux souples.', 'autre'],
  ['a_ski', 'Ski', 'ski alpin descente piste', 5.3, 'Échauffe les cuisses avant la première descente.', 'autre'],
  ['a_hand', 'Handball', 'handball hand ballon', 8, 'Échauffe bien les épaules avant de tirer.', 'coll'],
  ['a_volley', 'Volley-ball', 'volley volleyball beach ballon', 4, 'Atterris genoux souples après chaque saut.', 'coll'],
  ['a_rugby', 'Rugby', 'rugby ballon ovale', 8.3, 'Échauffe le cou et les épaules avant les contacts.', 'coll'],
  ['a_boxe', 'Boxe', 'boxe combat sac frappe kick thai', 8, 'Garde les mains hautes et souffle à chaque coup.', 'autre'],
  ['a_judo', 'Judo, lutte', 'judo lutte jujitsu grappling', 10, 'Échauffe bien le cou et les épaules avant les chutes.', 'autre'],
  ['a_karate', 'Karaté, arts martiaux', 'karate taekwondo kung fu mma arts martiaux aikido', 10, 'Échauffe les hanches avant les coups de pied.', 'autre'],
  ['a_equit', 'Équitation', 'equitation cheval poney', 5.5, 'Dos droit, talons bas, regard devant.', 'autre'],
  ['a_golf', 'Golf', 'golf parcours', 4.5, 'Marche entre les trous, échauffe le dos avant.', 'autre'],
  ['a_escalade', 'Escalade', 'escalade bloc grimpe mur', 8, 'Pousse avec les jambes, les bras servent surtout à tenir.', 'autre'],
  ['a_petanque', 'Pétanque', 'petanque boules', 2.5, 'Plie les jambes pour ramasser les boules.', 'autre'],
  ['a_tapis', 'Tapis de course', 'tapis course marche salle', 6, 'Tiens-toi droit, sans t\'accrocher aux poignées.', 'cardio'],
  ['a_ellip', 'Vélo elliptique', 'elliptique velo salle cardio', 5, 'Pousse avec les talons, tiens-toi droit.', 'cardio'],
  ['a_rameur', 'Rameur', 'rameur aviron rowing', 7, 'Pousse d\'abord avec les jambes, puis tire avec les bras.', 'cardio'],
  ['a_vtt', 'VTT', 'vtt velo tout terrain montagne', 8.5, 'Debout sur les pédales dans les descentes, genoux souples.', 'cardio'],
  ['a_aquagym', 'Aquagym', 'aquagym aquabike piscine eau', 4, 'L\'eau porte le corps : bouge grand, sans à-coups.', 'cardio'],
  ['a_trail', 'Trail', 'trail course nature montagne', 9, 'Raccourcis tes pas dans les montées et dans les descentes.', 'cardio'],
  ['a_corde', 'Corde à sauter', 'corde sauter', 11, 'Petits sauts sur l\'avant des pieds, poignets qui tournent.', 'cardio'],
  ['a_stretch', 'Étirements', 'etirements stretching souplesse', 2.3, 'Respire lentement, ne force jamais.', 'doux'],
  ['a_taichi', 'Tai-chi, qi gong', 'tai chi qi gong qigong', 3, 'Des gestes lents, la respiration guide le mouvement.', 'doux'],
  ['a_pingpong', 'Tennis de table', 'tennis de table ping pong', 4, 'Genoux souples, petits pas.', 'autre'],
  ['a_squash', 'Squash', 'squash raquette', 7.3, 'Échauffe-toi bien : les changements de direction sont brusques.', 'autre'],
  ['a_hockey', 'Hockey', 'hockey glace gazon crosse', 8, 'Échauffe le dos et les hanches avant le match.', 'coll'],
  ['a_waterpolo', 'Water-polo', 'water polo piscine ballon', 10, 'Bois souvent : on transpire aussi dans l\'eau.', 'coll'],
  ['a_ultimate', 'Ultimate (frisbee)', 'ultimate frisbee disque', 8, 'Échauffe les cuisses avant les sprints.', 'coll'],
  ['a_roller', 'Roller', 'roller patins rollers', 7, 'Genoux fléchis, poids du corps vers l\'avant.', 'cardio'],
  ['a_skifond', 'Ski de fond', 'ski de fond nordique', 9, 'Pousse sur les bâtons, glisse sur une jambe.', 'cardio'],
  ['a_stepper', 'Escaliers ou stepper', 'escaliers stepper marches', 8, 'Tout le pied sur la marche, le dos droit.', 'cardio'],
  ['a_snow', 'Snowboard', 'snowboard surf des neiges', 5.3, 'Genoux fléchis, regard dans la direction où tu vas.', 'autre'],
  ['a_surf', 'Surf, bodyboard', 'surf bodyboard vagues', 3, 'Échauffe bien les épaules avant de ramer.', 'autre'],
  ['a_kayak', 'Kayak, canoë', 'kayak canoe pagaie', 5, 'La force vient du buste qui tourne, pas seulement des bras.', 'autre'],
  ['a_paddle', 'Paddle', 'paddle stand up planche', 4, 'Genoux souples, regard au loin pour l\'équilibre.', 'autre'],
  ['a_voile', 'Voile', 'voile bateau planche a voile', 3, 'Plie les jambes pour tirer sur les cordes.', 'autre'],
  ['a_patin', 'Patinage', 'patinage patin glace', 7, 'Genoux fléchis, petits pas au début.', 'autre'],
  ['a_skate', 'Skateboard, trottinette', 'skate skateboard trottinette', 5, 'Genoux fléchis, et un casque.', 'autre'],
  ['a_escrime', 'Escrime', 'escrime epee fleuret sabre', 6, 'Échauffe bien les cuisses avant les fentes.', 'autre'],
  ['a_athle', 'Athlétisme', 'athletisme piste sprint saut lancer', 8, 'Échauffe-toi longtemps avant de courir vite.', 'autre'],
  ['a_gym', 'Gymnastique', 'gymnastique gym agres trampoline', 4, 'Échauffe les poignets et les épaules avant les appuis.', 'autre'],
  ['a_jardin', 'Jardinage', 'jardinage jardin tonte', 4, 'Plie les jambes pour soulever, pas le dos.', 'autre'],
  ['a_bricolage', 'Ménage, bricolage', 'menage bricolage travaux maison', 3.5, 'Plie les jambes pour soulever, pas le dos.', 'autre'],
  // Anciennes activités et intensités de la marche : gardées pour les séances déjà notées, pas dans la liste.
  ['a_marchelente', 'Marche tranquille', 'marche lente promenade', 2.8, 'Un pas tranquille, les épaules relâchées.', 'cardio', 1],
  ['a_marcherap', 'Marche rapide', 'marche rapide sportive pied', 4.5, 'Le pas est rapide : tu peux parler, mais pas chanter.', 'cardio', 1]
];
// Les bulles du bouton + (Favoris d'abord, toujours à gauche) ; les 5 favoris de départ : les activités les plus pratiquées.
const FAM_CATS = [['fav', 'Favoris'], ['all', 'Tout'], ['cardio', 'Cardio'], ['renfo', 'Renforcement'], ['coll', 'Sport collectif'], ['doux', 'Détente'], ['autre', 'Autre activité']];
const FAM_FAV0 = ['muscu', 'a_marche', 'a_course', 'a_velo', 'a_natation'];
// La marche : l'intensité se choisit si on veut (elle change seulement la dépense en calories).
const FAM_WALK = [['a_marchelente', 'Tranquille'], ['a_marche', 'Normale'], ['a_marcherap', 'Rapide']];
for (const [id, n, kw, met, cue, cat, hide] of FAM_ACT) EXF[id] = {id, n, g: 'Cœur, endurance', pat: 'cardio', eq: ['pdc'], place: 'tous', lvl: 1, zones: [], cue, steps: [], unit: 's', alt: [], act: true, kw, met, cat, hide: !!hide};
// Une durée lisible : 45 s, 20 min, 1 h 30.
const famDur = s => { s = Math.round(Number(s) || 0); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, r = s % 60; return h ? h + NB + 'h' + (m ? NB + String(m).padStart(2, '0') : '') : m ? m + NB + 'min' + (r ? NB + r + NB + 's' : '') : r + NB + 's'; };

// La fiche de chaque exercice, en 4 lignes courtes : se placer, faire le mouvement, respirer, rester en sécurité.
// Et un petit extrait vidéo (10 s au plus, le mouvement seul, sans son, sans pub) quand on en a un de bonne qualité.
const FAM_SHEET = {
  squat: ['Barre sur le haut du dos, pieds largeur d\'épaules, pointes un peu ouvertes.', 'Descends fesses en arrière jusqu\'aux cuisses parallèles, remonte en poussant le sol.', 'Inspire et gaine le ventre en haut, souffle en remontant.', 'Dos plat, genoux dans l\'axe des pieds. Mets les sécurités du rack.'],
  gobelet: ['Haltère ou kettlebell contre la poitrine, pieds un peu plus larges que les hanches.', 'Descends entre tes jambes, coudes vers le bas, puis remonte.', 'Inspire en descendant, souffle en remontant.', 'Talons au sol, buste droit, genoux qui suivent les pieds.'],
  presse: ['Dos et fesses collés au dossier, pieds au milieu du plateau.', 'Plie jusqu\'à 90° aux genoux, pousse sans verrouiller les genoux en haut.', 'Inspire en descendant, souffle en poussant.', 'Le bas du dos ne décolle pas. Remets les cales avant de sortir.'],
  squatbox: ['Chaise derrière toi, pieds largeur de hanches.', 'Assieds-toi doucement sans t\'affaler, relève-toi sans les mains.', 'Inspire en t\'asseyant, souffle en te levant.', 'Chaise calée contre un mur. Genoux dans l\'axe des pieds.'],
  squatpdc: ['Debout, pieds largeur d\'épaules, bras devant toi.', 'Descends comme pour t\'asseoir, remonte en poussant dans les talons.', 'Inspire en descendant, souffle en remontant.', 'Talons au sol, dos droit. Descends seulement là où c\'est confortable.'],
  rdl: ['Debout, barre ou haltères contre les cuisses, genoux un peu fléchis.', 'Pousse les fesses en arrière, la charge glisse le long des jambes jusqu\'aux genoux, puis remonte.', 'Inspire en descendant, souffle en remontant.', 'Dos plat tout le temps. Arrête la descente quand le dos veut s\'arrondir.'],
  sdt: ['Pieds sous la barre, mains juste à l\'extérieur des jambes, dos plat.', 'Pousse le sol avec les jambes, la barre colle aux jambes, finis debout bien droit.', 'Grande inspiration et ventre gainé avant de tirer, souffle en haut.', 'Jamais le dos rond. Pose la barre en contrôle.'],
  thrust: ['Haut du dos sur un banc, barre (avec mousse) sur le pli des hanches, pieds à plat.', 'Monte les hanches jusqu\'à l\'alignement genoux-hanches-épaules, serre les fesses 1 s.', 'Souffle en montant, inspire en descendant.', 'Menton rentré, côtes basses : c\'est la hanche qui monte, pas le bas du dos.'],
  pont: ['Sur le dos, genoux pliés, pieds à plat largeur de hanches.', 'Monte les fesses jusqu\'à l\'alignement genoux-épaules, tiens 1 s, redescends.', 'Souffle en montant, inspire en descendant.', 'Ne creuse pas le bas du dos en haut : serre les fesses.'],
  swing: ['Kettlebell devant toi, pieds un peu plus larges que les hanches.', 'Lance-la entre les jambes, puis pousse les hanches vers l\'avant : elle monte à hauteur de poitrine.', 'Souffle fort quand les hanches poussent.', 'Ce sont les hanches qui travaillent, pas les bras. Dos plat, jamais rond.'],
  legcurl: ['Allongé ou assis, le rouleau juste au-dessus des talons, genoux dans l\'axe de la machine.', 'Plie les genoux en ramenant les talons, redescends lentement.', 'Souffle en pliant, inspire en revenant.', 'Bassin collé au banc. Pas d\'à-coups.'],
  lombaire: ['Hanches sur le coussin, pieds calés, bras croisés sur la poitrine.', 'Descends le buste, puis remonte jusqu\'à l\'alignement du corps, pas plus.', 'Inspire en descendant, souffle en remontant.', 'Ne cambre pas en haut. Mouvement lent.'],
  fente: ['Debout, pieds largeur de hanches, haltères le long du corps si besoin.', 'Recule une jambe, descends le genou arrière près du sol, reviens.', 'Inspire en descendant, souffle en remontant.', 'Genou avant au-dessus du pied, buste droit.'],
  fentemarche: ['Debout, haltères le long du corps, de la place devant toi.', 'Un grand pas, genou arrière près du sol, puis avance l\'autre jambe.', 'Inspire en descendant, souffle en remontant.', 'Genou avant dans l\'axe du pied. Pas trop court.'],
  bulgare: ['Dos à un banc, pied arrière posé dessus, pied avant un grand pas devant.', 'Descends droit, genou arrière vers le sol, remonte en poussant le talon avant.', 'Inspire en descendant, souffle en remontant.', 'Genou avant au-dessus du pied. Commence sans charge.'],
  stepup: ['Face à un banc ou une marche stable, un pied posé entier dessus.', 'Monte en poussant sur le pied du haut, redescends lentement.', 'Souffle en montant, inspire en descendant.', 'Support stable. Ne pousse pas avec le pied du bas.'],
  dcbarre: ['Allongé, yeux sous la barre, pieds au sol, omoplates serrées.', 'Descends la barre au milieu de la poitrine, pousse jusqu\'aux bras tendus.', 'Inspire en descendant, souffle en poussant.', 'Mets les sécurités ou demande une parade. Fesses sur le banc.'],
  dchalt: ['Allongé, un haltère dans chaque main au-dessus de la poitrine, pieds au sol.', 'Descends les coudes à 45° du corps, pousse les haltères vers le haut.', 'Inspire en descendant, souffle en poussant.', 'Pose les haltères sur les cuisses avant de te relever.'],
  pompes: ['Mains un peu plus larges que les épaules, corps droit de la tête aux pieds.', 'Descends la poitrine près du sol, repousse.', 'Inspire en descendant, souffle en poussant.', 'Ventre et fesses serrés : le bassin ne tombe pas.'],
  pompesinc: ['Mains sur un banc ou un plan de travail, corps droit.', 'Descends la poitrine vers le bord, repousse.', 'Inspire en descendant, souffle en poussant.', 'Support stable qui ne glisse pas. Plus c\'est haut, plus c\'est facile.'],
  chestpress: ['Assis, dos collé, poignées à hauteur de poitrine.', 'Pousse devant toi sans verrouiller les coudes, reviens lentement.', 'Souffle en poussant, inspire en revenant.', 'Épaules basses, loin des oreilles.'],
  dmhalt: ['Assis dos droit (ou debout), haltères à hauteur des épaules.', 'Pousse au-dessus de la tête, redescends aux épaules.', 'Souffle en poussant, inspire en descendant.', 'Ventre gainé, ne cambre pas le bas du dos.'],
  dmbarre: ['Debout, barre sur le haut de la poitrine, mains largeur d\'épaules.', 'Pousse la barre au-dessus de la tête, la tête passe sous la barre, redescends.', 'Inspire et gaine avant, souffle en poussant.', 'Fesses serrées, pas de cambrure.'],
  landmine: ['Barre coincée dans un coin, l\'autre bout tenu à l\'épaule.', 'Pousse la barre devant et en haut, redescends à l\'épaule.', 'Souffle en poussant, inspire en descendant.', 'Buste gainé, sans pencher.'],
  elevlat: ['Debout, haltères légers le long du corps, coudes un peu pliés.', 'Monte les bras sur les côtés jusqu\'aux épaules, redescends lentement.', 'Souffle en montant, inspire en descendant.', 'Léger et contrôlé. Épaules basses.'],
  rowhalt: ['Une main et un genou sur un banc, dos plat, haltère dans l\'autre main.', 'Tire l\'haltère vers la hanche, coude près du corps, redescends.', 'Souffle en tirant, inspire en descendant.', 'Dos plat, sans tourner le buste.'],
  rowbarre: ['Penché en avant, dos plat, genoux un peu fléchis, barre bras tendus.', 'Tire la barre vers le nombril, redescends.', 'Souffle en tirant, inspire en descendant.', 'Dos plat tout le temps. Charge légère pour commencer.'],
  tirhoriz: ['Assis, pieds calés, dos droit, poignée bras tendus.', 'Tire la poignée vers le ventre, serre les omoplates, reviens.', 'Souffle en tirant, inspire en revenant.', 'Le buste reste fixe : ne te balance pas.'],
  rowelast: ['Élastique accroché devant toi (ou autour des pieds), bras tendus.', 'Tire les mains vers le ventre, serre les omoplates, reviens.', 'Souffle en tirant, inspire en revenant.', 'Élastique bien fixé. Dos droit.'],
  facepull: ['Corde à la poulie à hauteur du visage, bras tendus.', 'Tire la corde vers le front, coudes hauts et écartés.', 'Souffle en tirant, inspire en revenant.', 'Léger. Épaules basses.'],
  tractions: ['Suspendu à la barre, mains un peu plus larges que les épaules.', 'Tire jusqu\'au menton au-dessus de la barre, redescends bras tendus.', 'Souffle en montant, inspire en descendant.', 'Pas d\'élan. Descends en contrôle.'],
  tracassist: ['Élastique ou machine qui t\'aide, mains sur la barre.', 'Tire jusqu\'au menton au-dessus de la barre, redescends doucement.', 'Souffle en montant, inspire en descendant.', 'Élastique bien attaché. Pas d\'élan.'],
  tirvert: ['Assis, cuisses calées, barre prise un peu plus large que les épaules.', 'Tire la barre devant toi jusqu\'au haut de la poitrine, remonte lentement.', 'Souffle en tirant, inspire en remontant.', 'Toujours devant la tête, jamais derrière la nuque.'],
  tirelast: ['Élastique accroché en hauteur, bras tendus vers le haut.', 'Tire les coudes vers les côtes, reviens lentement.', 'Souffle en tirant, inspire en revenant.', 'Élastique bien fixé. Épaules basses.'],
  planche: ['Avant-bras au sol, coudes sous les épaules, corps droit sur les pointes de pieds.', 'Tiens la position, ventre et fesses serrés.', 'Respire calmement, sans bloquer.', 'Le bassin ne tombe pas et ne monte pas. Genoux au sol pour commencer.'],
  planchelat: ['Sur le côté, coude sous l\'épaule, jambes tendues l\'une sur l\'autre.', 'Monte le bassin : corps droit de la tête aux pieds. Tiens.', 'Respire calmement, sans bloquer.', 'Genoux pliés au sol pour commencer.'],
  deadbug: ['Sur le dos, bras vers le plafond, genoux pliés au-dessus des hanches.', 'Allonge un bras et la jambe opposée, reviens, change de côté.', 'Souffle en allongeant, inspire en revenant.', 'Le bas du dos reste collé au sol.'],
  pallof: ['De profil à la poulie ou à l\'élastique, poignée contre la poitrine.', 'Pousse les bras devant toi, tiens 2 s sans tourner, reviens.', 'Souffle en poussant.', 'Le buste ne tourne pas. Pieds largeur de hanches.'],
  releve: ['Suspendu à la barre ou appuyé sur la chaise romaine, jambes pendantes.', 'Monte les genoux vers la poitrine, redescends lentement.', 'Souffle en montant, inspire en descendant.', 'Pas de balancement.'],
  birddog: ['À quatre pattes, mains sous les épaules, genoux sous les hanches.', 'Allonge un bras et la jambe opposée, tiens 2 s, change.', 'Souffle en allongeant.', 'Dos plat : ne cambre pas.'],
  fermier: ['Debout, une charge lourde dans chaque main, bras le long du corps.', 'Marche à petits pas, buste droit.', 'Respire calmement en marchant.', 'Épaules basses, sans pencher. Pose les charges en pliant les jambes.'],
  mollets: ['Debout, l\'avant des pieds sur une marche, une main au mur.', 'Monte haut sur la pointe des pieds, redescends sous la marche.', 'Souffle en montant, inspire en descendant.', 'Lent et complet, sans rebond.'],
  curl: ['Debout, haltères le long du corps, paumes vers l\'avant.', 'Plie les coudes, monte les haltères aux épaules, redescends lentement.', 'Souffle en montant, inspire en descendant.', 'Coudes collés au corps, pas d\'élan.'],
  curlmarteau: ['Debout, haltères le long du corps, paumes face à face.', 'Plie les coudes, monte les haltères, redescends lentement.', 'Souffle en montant, inspire en descendant.', 'Coudes collés au corps, pas d\'élan.'],
  tripoulie: ['Face à la poulie haute, coudes collés au corps.', 'Tends les bras vers le bas, reviens jusqu\'à 90°.', 'Souffle en poussant, inspire en revenant.', 'Seuls les avant-bras bougent.'],
  dipsbanc: ['Mains sur le bord d\'un banc derrière toi, jambes devant.', 'Plie les coudes jusqu\'à 90°, repousse.', 'Inspire en descendant, souffle en poussant.', 'Pas plus bas que 90° : protège les épaules. Banc stable.'],
  abduction: ['Assis à la machine (ou élastique autour des genoux), dos droit.', 'Écarte les genoux, reviens lentement.', 'Souffle en écartant, inspire en revenant.', 'Mouvement contrôlé, sans à-coups.'],
  legext: ['Assis, dos collé, rouleau sur le bas des tibias.', 'Tends les jambes, tiens 1 s, redescends lentement.', 'Souffle en tendant, inspire en revenant.', 'Charge légère à moyenne. Sans à-coups.'],
  couiso: ['Assis ou debout, dos droit, une main contre le front (ou le côté de la tête).', 'Pousse la tête contre la main sans bouger, tiens.', 'Respire calmement, sans bloquer.', 'Pousse doucement au début. Jamais de douleur.'],
  rotext: ['Coude collé au corps, plié à 90°, élastique ou poulie en main.', 'Tourne l\'avant-bras vers l\'extérieur, reviens lentement.', 'Souffle en tournant, inspire en revenant.', 'Très léger. Le coude ne quitte pas le corps.'],
  sautbox: ['Debout face à une box basse et stable, pieds largeur de hanches.', 'Saute sur la box, atterris doux genoux fléchis, redescends en marchant.', 'Souffle en sautant.', 'Box basse au début. Jamais de saut pour redescendre.'],
  sautsquat: ['Debout, pieds largeur de hanches, genoux souples.', 'Petits sauts sur place, rebonds sur l\'avant du pied.', 'Respire régulièrement.', 'Atterris sans bruit. Arrête si les genoux font mal.'],
  talons: ['Debout, pieds largeur de hanches, une main au mur.', 'Monte haut sur la pointe des pieds, laisse-toi retomber sur les talons.', 'Respire calmement.', 'Un petit choc, pas un saut. Genoux souples.'],
  lancer: ['Face à un mur, à 2-3 m, ballon contre la poitrine.', 'Lance fort et droit contre le mur, rattrape.', 'Souffle fort en lançant.', 'Ballon qui rebondit (pas trop lourd). Personne derrière le mur.'],
  veloint: ['Selle à hauteur de hanche : jambe presque tendue en bas.', '30 s vite, 60 s tranquille, 6 fois.', 'Respire fort pendant les 30 s, puis récupère.', 'Échauffe-toi 3 min avant. Arrête si tu as mal à la poitrine.'],
  corde: ['Corde à ta taille : les poignées arrivent aux aisselles.', 'Petits sauts sur l\'avant des pieds, poignets qui tournent.', 'Respire régulièrement.', 'Sol souple, bonnes chaussures. Petits sauts.']
};
const FAM_CLIP = new Set('squat sdt presse squatpdc pont fente fentemarche stepup pompes pompesinc dmhalt rowelast tractions planche planchelat releve mollets curl dipsbanc legext corde veloint'.split(' '));

// Mobilité et récupération : 10 minutes, sans matériel.
const FAM_MOB = [
  {id: 'reveil', n: 'Réveil du corps', min: 8, moves: [['Respiration ventre', '1 min', 'Main sur le ventre, inspire 4 s, expire 6 s.'], ['Chat-vache', '10 fois', 'À quatre pattes, arrondis puis creuse doucement le dos.'], ['Rotation du buste assis', '8 par côté', 'Tourne les épaules, le bassin ne bouge pas.'], ['Fente avec bras en l\'air', '5 par côté', 'Grand pas devant, bras au ciel, respire.'], ['Squat tenu', '30 s', 'Descends bas, coudes entre les genoux.'], ['Cercles d\'épaules', '10 par sens', 'Grands cercles lents.']]},
  {id: 'dos', n: 'Dos et hanches', min: 10, moves: [['Genoux à la poitrine', '45 s', 'Sur le dos, serre doucement les genoux.'], ['Pont fessier lent', '10 fois', 'Monte vertèbre par vertèbre.'], ['Torsion couchée', '45 s par côté', 'Genoux sur le côté, épaules au sol.'], ['Pigeon', '45 s par côté', 'Une jambe pliée devant, l\'autre allongée derrière.'], ['Étirement du psoas', '45 s par côté', 'Un genou au sol, avance le bassin.'], ['Posture de l\'enfant', '1 min', 'Fesses sur les talons, bras devant, respire.']]},
  {id: 'combat', n: 'Après la boxe', min: 10, moves: [['Cou : oreille vers l\'épaule', '30 s par côté', 'Sans forcer, l\'épaule reste basse.'], ['Pectoraux contre un mur', '45 s par côté', 'Avant-bras contre le mur, tourne le buste.'], ['Épaules : bras croisé', '30 s par côté', 'Tire le coude vers l\'autre épaule.'], ['Poignets', '30 s', 'Paumes jointes, descends doucement les mains.'], ['Hanches : fente basse', '45 s par côté', 'Genou arrière au sol, bassin vers l\'avant.'], ['Respiration lente', '2 min', 'Expire plus longtemps que tu inspires.']]},
  {id: 'soir', n: 'Détente du soir', min: 8, moves: [['Respiration 4-6', '2 min', 'Inspire 4 s, expire 6 s : le cœur ralentit.'], ['Arrière des cuisses', '45 s par jambe', 'Allongé, jambe tendue vers le plafond avec une serviette.'], ['Papillon', '45 s', 'Plantes de pieds collées, genoux qui tombent.'], ['Torsion couchée', '45 s par côté', 'Genoux d\'un côté, regard de l\'autre.'], ['Jambes au mur', '2 min', 'Fesses contre le mur, jambes en l\'air.']]}
];

// Idées de repas : protéines (g) estimées pour une portion d'adulte. Pas de marque.
// [id, nom, moment, protéines g, étiquettes, calories (kcal) estimées]
const FAM_MEALS = [
  ['pd1', 'Fromage blanc, flocons d\'avoine, fruits rouges', 'matin', 25, ['rapide'], 380, 50, 8],
  ['pd2', 'Omelette de 3 œufs et pain complet', 'matin', 21, [], 420, 34, 22],
  ['pd3', 'Skyr, muesli et une banane', 'matin', 20, ['rapide'], 400, 62, 7],
  ['pd4', 'Tartines complètes, jambon et fromage', 'matin', 22, ['rapide'], 430, 45, 17],
  ['pd5', 'Porridge au lait et beurre de cacahuète', 'matin', 18, [], 450, 52, 18],
  ['pd6', 'Yaourt grec, noix et miel', 'matin', 15, ['rapide', 'vege'], 330, 25, 19],
  ['pd7', 'Pain complet, 2 œufs durs et un fruit', 'matin', 16, ['vege'], 380, 45, 14],
  ['r1', 'Poulet, riz et haricots verts', 'repas', 35, [], 600, 80, 15],
  ['r2', 'Saumon, pommes de terre et brocolis', 'repas', 30, [], 580, 55, 25],
  ['r3', 'Pâtes complètes à la bolognaise (bœuf 5 %)', 'repas', 35, [], 650, 80, 20],
  ['r4', 'Lentilles corail au curry et riz', 'repas', 22, ['vege'], 560, 85, 13],
  ['r5', 'Omelette aux légumes, salade et pain', 'repas', 20, ['vege', 'rapide'], 480, 40, 26],
  ['r6', 'Wrap au thon et crudités', 'repas', 28, ['rapide'], 520, 55, 20],
  ['r7', 'Steak, purée maison et salade', 'repas', 32, [], 620, 50, 32],
  ['r8', 'Chili con carne et riz', 'repas', 30, [], 620, 80, 20],
  ['r9', 'Dinde, quinoa et courgettes', 'repas', 32, [], 560, 65, 19],
  ['r10', 'Tofu sauté, nouilles et légumes', 'repas', 22, ['vege'], 580, 75, 20],
  ['r11', 'Cabillaud, riz et épinards', 'repas', 28, [], 500, 70, 11],
  ['r12', 'Salade : œufs, pois chiches, feta, crudités', 'repas', 25, ['vege', 'rapide'], 540, 40, 30],
  ['r13', 'Soupe de légumes et tartines au fromage', 'repas', 18, ['vege'], 450, 55, 17],
  ['r14', 'Poulet rôti, pommes de terre et carottes', 'repas', 34, [], 640, 60, 28],
  ['r15', 'Pizza maison : jambon, champignons, mozzarella', 'repas', 28, [], 700, 80, 28],
  ['r16', 'Gratin de pâtes au thon', 'repas', 30, [], 620, 70, 24],
  ['c1', 'Fromage blanc et un fruit', 'collation', 15, ['rapide', 'vege'], 180, 25, 2],
  ['c2', 'Une poignée d\'amandes et une pomme', 'collation', 6, ['rapide', 'vege'], 250, 22, 15],
  ['c3', 'Shaker de protéines', 'collation', 25, ['rapide'], 130, 4, 2],
  ['c4', 'Yaourt et une barre de céréales', 'collation', 8, ['rapide', 'vege'], 220, 32, 7],
  ['c5', 'Deux œufs durs', 'collation', 12, ['vege'], 160, 1, 11],
  ['c6', 'Houmous et bâtonnets de carotte', 'collation', 6, ['vege'], 200, 18, 11],
  ['c7', 'Tartine de pain complet et fromage', 'collation', 10, ['rapide', 'vege'], 230, 22, 11],
  ['c8', 'Skyr nature', 'collation', 15, ['rapide', 'vege'], 130, 8, 3]
];
const MEALF = Object.fromEntries(FAM_MEALS.map(([id, n, when, p, tags, kcal, c, f]) => [id, {id, n, when, p, tags, kcal, c, f}]));
// Les aliments de base, pour 100 g (valeurs moyennes de la table Ciqual de l'Anses) : [id, nom, kcal, protéines, glucides, lipides, portion en g, la portion en mots].
const FAM_BASE = [
  ['pomme', 'Pomme', 54, 0.3, 11.6, 0.3, 150, '1 pomme'], ['banane', 'Banane', 90, 1.1, 20, 0.3, 120, '1 banane'], ['orange', 'Orange', 45, 0.9, 9, 0.2, 150, '1 orange'],
  ['poire', 'Poire', 55, 0.4, 12, 0.1, 150, '1 poire'], ['kiwi', 'Kiwi', 60, 1, 11, 0.6, 75, '1 kiwi'], ['fraises', 'Fraises', 30, 0.7, 6, 0.3, 150, '1 bol'],
  ['oeuf', 'Œuf', 140, 12.5, 0.5, 9.6, 60, '1 œuf'], ['poulet', 'Blanc de poulet cuit', 155, 30, 0, 3.5, 120, '1 filet'], ['dinde', 'Escalope de dinde cuite', 135, 29, 0, 2, 120, '1 escalope'],
  ['steak5', 'Steak haché 5 % cuit', 150, 26, 0, 5.5, 100, '1 steak'], ['jambon', 'Jambon blanc', 115, 20, 1, 3.5, 40, '1 tranche'], ['thon', 'Thon au naturel', 115, 26, 0, 1, 100, '1 petite boîte'],
  ['saumon', 'Saumon cuit', 200, 23, 0, 12, 120, '1 pavé'], ['cabillaud', 'Cabillaud cuit', 105, 23, 0, 1, 130, '1 filet'], ['tofu', 'Tofu nature', 120, 13, 1.5, 7, 100, '1/2 bloc'],
  ['riz', 'Riz blanc cuit', 130, 2.7, 28, 0.3, 150, '1 assiette'], ['pates', 'Pâtes cuites', 155, 5.8, 31, 0.9, 180, '1 assiette'], ['patesc', 'Pâtes complètes cuites', 140, 5.5, 26, 1.1, 180, '1 assiette'],
  ['pdt', 'Pommes de terre cuites', 80, 2, 17, 0.1, 200, '2 moyennes'], ['quinoa', 'Quinoa cuit', 120, 4.4, 21, 1.9, 150, '1 assiette'], ['lentilles', 'Lentilles cuites', 120, 9.6, 16, 0.6, 150, '1 assiette'],
  ['poischiches', 'Pois chiches cuits', 140, 8, 19, 2.6, 150, '1 assiette'], ['baguette', 'Pain (baguette)', 270, 9, 55, 1.3, 50, '1/5 de baguette'], ['paincomplet', 'Pain complet', 245, 9, 42, 3.5, 40, '1 tranche'],
  ['avoine', "Flocons d'avoine", 370, 13, 58, 7, 40, '4 c. à soupe'], ['muesli', 'Muesli', 370, 9, 62, 7, 50, '1 bol'], ['lait', 'Lait demi-écrémé', 46, 3.3, 4.8, 1.6, 250, '1 bol'],
  ['yaourt', 'Yaourt nature', 56, 4, 5, 2, 125, '1 pot'], ['skyr', 'Skyr nature', 63, 11, 4, 0.2, 150, '1 pot'], ['fblanc', 'Fromage blanc 3 %', 75, 7, 4, 3.2, 100, '1 pot'],
  ['emmental', 'Emmental', 380, 28, 0, 30, 30, '1 portion'], ['camembert', 'Camembert', 290, 20, 0.5, 23, 30, '1 portion'], ['amandes', 'Amandes', 600, 21, 9, 53, 30, '1 poignée'],
  ['cacahuete', 'Beurre de cacahuète', 600, 25, 15, 50, 15, '1 c. à soupe'], ['huile', "Huile d'olive", 900, 0, 0, 100, 10, '1 c. à soupe'], ['beurre', 'Beurre', 740, 0.7, 0.6, 82, 10, '1 noisette'],
  ['brocoli', 'Brocoli cuit', 30, 2.5, 3, 0.5, 150, '1 poing'], ['haricots', 'Haricots verts cuits', 30, 2, 4, 0.2, 150, '1 poing'], ['carottes', 'Carottes', 35, 0.8, 7, 0.3, 120, '1 poing'],
  ['salade', 'Salade verte', 15, 1.3, 1.7, 0.2, 50, '1 bol'], ['tomate', 'Tomate', 20, 0.8, 3, 0.3, 120, '1 tomate'], ['courgette', 'Courgette cuite', 20, 1, 2.5, 0.3, 150, '1 poing'],
  ['avocat', 'Avocat', 160, 2, 1.5, 15, 100, '1/2 avocat'], ['houmous', 'Houmous', 300, 7, 14, 24, 30, '2 c. à soupe'], ['chocolat', 'Chocolat noir 70 %', 570, 8, 33, 42, 20, '2 carrés'],
  ['whey', 'Protéine en poudre (whey)', 380, 75, 8, 6, 30, '1 dose'], ['jusorange', "Jus d'orange", 45, 0.7, 10, 0.1, 200, '1 verre'], ['miel', 'Miel', 320, 0.4, 80, 0, 10, '1 c. à café'],
  ['confiture', 'Confiture', 250, 0.5, 60, 0.2, 20, '1 c. à soupe'], ['frites', 'Frites', 300, 3.5, 36, 15, 150, '1 portion'], ['pizza', 'Pizza (moyenne)', 250, 11, 30, 9, 300, '1/2 pizza']
].map(([id, n, k, p, c, f, sv, svn]) => ({id: 'b_' + id, base: true, n, k100: k, p100: p, c100: c, f100: f, sv, svn}));
// Les sports du questionnaire : leur dépense (MET, Compendium des activités physiques).
const FAM_SPORT_MET = {boxe: 7.8, course: 9.8, foot: 7, velo: 7.5, natation: 6, judo: 10, danse: 5, autre: 6};

// Messages d'encouragement : choisis au hasard du jour, jamais culpabilisants.
const FAM_MSG = {
  first: ['Première séance faite. Le plus dur, c\'était de commencer : bravo !', 'Et de un ! Ton corps vient de comprendre que ça change.'],
  done: ['Séance faite. Chaque séance compte, celle-ci aussi.', 'Bien joué ! Tu viens de faire quelque chose pour toi.', 'C\'est dans la boîte. Ton futur toi te remercie.', 'Encore une de faite : la régularité, c\'est ça qui paie.', 'Bravo. Tu es plus fort(e) qu\'hier.'],
  light: ['Version allégée faite : c\'est exactement ce qu\'il fallait aujourd\'hui.', 'Une petite séance vaut mieux que pas de séance. Bravo !'],
  comeback: ['Content de te revoir ! On reprend en douceur, sans rien rattraper.', 'Retour gagnant : le plus important, c\'est de revenir.'],
  record: ['Nouveau record ! Tes muscles ont progressé.', 'Record battu. Le travail paie !'],
  week: ['Objectif de la semaine atteint. Profite de ton repos !', 'Semaine réussie : tu tiens le cap.'],
  missed: ['Pas grave pour hier. On la fait aujourd\'hui en version plus courte ?', 'Une séance ratée, ce n\'est rien. La suivante est prête, version douce.'],
  rest: ['Jour de repos : c\'est là que les muscles se reconstruisent.', 'Repos aujourd\'hui. Une petite marche fera du bien.'],
  morning: ['Bonjour', 'Salut', 'Hello'],
  milestone: {5: '5 séances ! L\'habitude s\'installe.', 10: '10 séances : tu es lancé(e) pour de bon.', 25: '25 séances. Respect.', 50: '50 séances. Tu es une machine !', 100: '100 séances. Légende.'}
};

// Les objectifs proposés au questionnaire.
const FAM_GOALS = [
  ['sante', 'Être en forme et en bonne santé', 'Un peu de tout, sans se faire mal'],
  ['force', 'Devenir plus fort(e)', 'Soulever plus lourd, se sentir solide'],
  ['muscle', 'Prendre du muscle', 'Des muscles plus gros et plus dessinés'],
  ['gras', 'Perdre du gras', 'Garder le muscle, perdre le reste'],
  ['sport', 'Être meilleur(e) dans mon sport', 'Plus de puissance, moins de blessures'],
  ['os', 'Protéger mes os et mes articulations', 'Bouger longtemps, sans douleur']
];
const FAM_ZONES = [['genou', 'Genoux'], ['dos', 'Bas du dos'], ['epaule', 'Épaules'], ['hanche', 'Hanches'], ['poignet', 'Poignets'], ['cou', 'Cou']];
const FAM_EQUIP = [['halteres', 'Haltères'], ['elastique', 'Élastiques'], ['kb', 'Kettlebell'], ['traction', 'Barre de traction'], ['banc', 'Banc ou marche'], ['mb', 'Médecine-ball'], ['corde', 'Corde à sauter']];
