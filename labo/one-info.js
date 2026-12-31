

/* ================= Le petit « i » : le calcul d'une donnée, et sa fiabilité (v263, 31 décembre 2026) =================
   « Quand on clique sur ce i, on a le calcul. Et la fiabilité en pourcentage. »
   Une donnée qui se touche : son « i » est dans la page derrière. Une donnée qui ne se touche pas : il est à côté d'elle.
   Fiabilité = outil × calcul, la méthode du bilan des calculs :
   · outil : est-ce que l'instrument mesure juste (montre, balance, vidéo, carnet, ses réponses) ?
   · calcul : est-ce que la formule dit bien ce qu'on lui fait dire ?
   Une entrée = [nom, outil %, calcul %, le calcul (une ligne par |), la marge]. Une fonction quand la fiabilité dépend
   de ce qui a servi (240 images par seconde ou pas, plots ou pas, ceinture ou montre).
   Tout est en var et function : l'accueil s'affiche avant la fin du chargement. */
var INF = {
  /* ---------- récupération ---------- */
  forme: k => dayForm(k || SCK || TODAY)?.jump ? ['Forme du jour', 89, 88, 'Ressenti : 45 %. Récupération : 30 %. Sauts du matin : 25 %.', '± 6 points']
    : ['Forme du jour', 89, 82, 'Ressenti : 60 %. Récupération : 40 %.|Avec tes 3 sauts du matin, elle est plus juste.', '± 6 points'],
  recovery: ['Récupération', 88, 80, 'VFC : 45 %. Sommeil : 35 %. Cœur au repos : 20 %.|VFC et cœur : face à tes 60 dernières nuits. Sommeil : face à ton besoin.|Moins 15 points si ta respiration monte. 33 au plus avec une douleur de 3 sur 10.', '± 5 points'],
  feel: ['Ressenti', 90, 94, 'La moyenne de tes réponses du matin. Chacune compte pareil.'],
  hrv: ['VFC, plusieurs nuits', 87, 92, 'La moyenne de tes nuits.|La zone verte : ta normale des 60 derniers jours.'],
  hrv1: ['VFC, une seule nuit', 87, 80, 'La moyenne de la nuit, envoyée par ta montre.|D\'une nuit à l\'autre, elle bouge par hasard. Regarde plutôt 7 nuits.', '± 7 ms'],
  rhr: ['Cœur au repos', 97, 92, 'La moyenne des valeurs envoyées chaque matin par ta montre.'],
  resp: ['Respiration la nuit', 86, 84, 'Les respirations par minute, comptées par ta montre pendant la nuit.'],
  sleepH: ['Heures dormies', 80, 94, 'De l\'endormissement au réveil, moins les réveils vus par ta montre.|Elle rate 7 minutes d\'éveil sur 10 : elle compte donc un peu trop.|Profond et paradoxal : fiables à 36 % seulement.'],
  reg: ['Régularité', 80, 88, 'Sur 7 nuits : de combien de minutes bougent ton coucher et ton lever.|100 %, moins 1,2 point par minute d\'écart.'],
  eff: ['Efficacité', 40, 80, 'Le temps endormi, divisé par le temps au lit.|Ta montre rate 7 minutes d\'éveil sur 10 : ce chiffre ne compte dans aucun calcul.'],
  score: ['Performance du sommeil', 80, 88, 'Tes heures face à ton besoin : 2 tiers. Ta régularité : 1 tiers.'],
  hrs: ['Heures par rapport au besoin', 80, 94, 'Tes heures dormies, divisées par ton besoin.'],
  dette: ['Dette de sommeil', 80, 88, 'Ton besoin moins tes heures, nuit après nuit, sur 7 nuits.'],
  pain: ['Douleur', 95, 90, 'La note que tu donnes, sur 10.'],
  effort: ['Effort, sur 21', 85, 88, 'Ta note de difficulté × les minutes. Sans note : ton cœur.|Puis une échelle de 0 à 21 : deux fois plus de travail = 2 à 3 points de plus.'],
  raw: ['Effort × minutes', 85, 88, 'Ta note de difficulté × les minutes. Sans note : ton cœur.'],
  lo: ['Activité modérée', 75, 92, 'Les minutes où ton cœur est sous 80 % de son maximum.|Au poignet, la montre lit mal les efforts courts.'],
  hi: ['Activité intense', 75, 92, 'Les minutes où ton cœur dépasse 80 % de son maximum.|Au poignet, la montre lit mal les efforts courts.'],
  gym: ['Durée de musculation', 95, 95, 'La durée de tes séances, notée ou chronométrée.'],
  hrmax: () => S.profile?.hrMaxT ? ['Cœur maximum', 90, 92, 'Ton test, mesuré avec une ceinture.'] : ['Cœur maximum', 75, 92, 'Le plus haut battement vu par ta montre.|Au poignet, un sprint se lit mal. Avec une ceinture : 83 % fiable.'],
  charge: ['Charge de la semaine', 85, 80, 'Effort × minutes, additionnés depuis lundi, face à tes 4 semaines d\'avant.|Alerte : 30 % au-dessus de leur moyenne, et plus que la plus grosse.'],
  habitudes: ['Impact des habitudes', 80, 75, 'Ta récupération du lendemain : la moyenne avec, moins la moyenne sans.|Il faut 10 jours avec et 10 jours sans. C\'est un lien, pas une preuve.'],
  vo2: ['VO2max', 90, 67, '15 × cœur maximum ÷ (cœur au repos + 4).|Le + 4 : la nuit, ton cœur bat un peu moins vite que le matin.', '± 5'],
  gvo2: ['VO2max de ta montre', 80, 75, 'Calculé par Garmin, pas par l\'appli.'],
  pwv: ['Souplesse des artères', 65, 92, 'La moyenne de tes pesées sur 30 jours.|Une seule pesée bouge trop pour être lue.'],
  ecran: ['Temps d\'écran', 90, 95, 'Les minutes comptées par ton téléphone et par ton ordinateur.'],
  /* ---------- séances ---------- */
  tonnage: ['Tonnage', 97, 98, 'Séries × répétitions × kilos.'],
  rmt: ['Max testé', 97, 98, 'La barre que tu as vraiment levée.|De 2 à 5 répétitions : le milieu de deux formules, Epley et Brzycki.'],
  rme: ['Max estimé', 92, 92, 'Ta meilleure série dure, avec le milieu de deux formules, Epley et Brzycki.|Dure : 3 répétitions en réserve au plus. Une série facile ne compte pas.'],
  chargeP: ['Charge proposée', 90, 90, 'Ton max × le pourcentage prévu, arrondi à ce que la barre permet.'],
  sp: ['Mètres de sprint', 95, 97, 'Distances × répétitions. Sans les gammes ni l\'échauffement.'],
  sprint: ['Mètres de sprint', 95, 97, 'Distances × répétitions. Sans les gammes ni l\'échauffement.'],
  bikeKm: ['Vélo', 94, 92, 'Les kilomètres du GPS, additionnés.', '± 3 à 6 %'],
  runKm: ['Kilomètres', 94, 92, 'Les kilomètres du GPS, additionnés.', '± 3 à 6 %'],
  km: ['Kilomètres', 94, 92, 'Les sorties faites avec, additionnées d\'après ton GPS.', '± 3 à 6 %'],
  vi: ['Volume et intensité', 92, 92, 'Volume : tes kilos et tes mètres. Intensité : le pourcentage de ton maximum.|Comparés à la période d\'avant, à nombre de jours égal.'],
  chronos: ['Meilleurs chronos', 82, 98, 'Ton temps le plus court sur chaque distance.|À la main : 1 à 2 dixièmes d\'erreur. À la cellule : 1 à 2 centièmes.'],
  vise: d => typeof sprTau === 'function' && sprTau() !== SPR_TAU ? ['Temps visé', 95, 84, 'Ta vitesse maximale, avec ton accélération lue sur ton 30 m filmé.|Si tu as déjà fait mieux, c\'est ton temps qui compte.'] : ['Temps visé', 95, 75, 'Ta vitesse maximale, avec l\'accélération moyenne des sprinteurs.|Si tu as déjà fait mieux, c\'est ton temps qui compte.|Un 30 m filmé donne ton accélération à toi.'],
  vmax: ['Vitesse maximale', 95, 89, 'Ton record du 60 m, moins 0,15 s de réaction, et une courbe d\'accélération.'],
  ratio: ['Endurance de vitesse', 97, 78, 'Ton record du 100 m, divisé par celui du 60 m.'],
  qual: ['Qualité sur 100', 85, 65, 'Chaque test sûr est placé entre un repère bas et un repère haut.|La note est leur moyenne : les tests les plus solides comptent plus.'],
  fil: ['Filières', 88, 68, 'Ta séance recalculée seconde par seconde : tes efforts, tes repos, ton poids.|Vérifié sur 41 mesures de laboratoire : 35 retrouvées.'],
  btn: ['Fraîcheur', 85, 70, 'Ce que tes séances enlèvent, puis ce que tes heures et ton sommeil rendent.|Tes 3 sauts du matin la recalent.'],
  bta: ['Alactique', 88, 75, 'Ce que tes efforts vident, et ce que tes repos remplissent.'],
  btl: ['Lactique', 85, 70, 'Le sucre brûlé par tes séances, puis remis par tes repas.'],
  bto: ['Aérobie', 75, 78, 'Le sucre brûlé par tes séances, puis remis par tes repas.'],
  muscle: ['Charge par muscle', 88, 68, 'Répétitions × intensité × part du muscle, puis comparé à sa limite.|L\'ordre des muscles est sûr. La limite est un repère choisi.'],
  reeq: ['Équilibres', 90, 67, 'Les séries d\'un côté, divisées par celles de l\'autre.'],
  chaines: ['Équilibre des chaînes', 88, 68, 'La charge d\'une chaîne de muscles, divisée par celle d\'en face.'],
  contacts: ['Appuis de saut', 90, 78, 'Séries × répétitions de tes sauts.|La limite, 140 par jour et 360 par semaine, est un repère d\'entraîneurs.'],
  limites: ['Limites par muscle', 90, 70, 'Une semaine type de sprint et de musculation. C\'est un repère choisi.'],
  durM: ['Durée prévue', 90, 67, 'Échauffement + séries + repos.', '± 15 minutes'],
  durP: ['Durée prévue', 90, 38, 'Échauffement + courses + repos.|Sur la piste, tu attends souvent plus longtemps que prévu.', '± 25 minutes'],
  version: ['Version conseillée', 89, 84, 'Ta forme du jour, ta récupération et tes douleurs.'],
  trajets: ['Trajets', 88, 80, 'Le temps de Google Maps, corrigé par ta vitesse à vélo ou par les bouchons.'],
  ffa: ['Niveau', 99, 97, 'Ton chrono, dans le tableau officiel de la FFA.'],
  prepa: ['Ta préparation', 85, 75, 'Séances, repas, récupération : un tiers chacun, sur 7 jours.|Elle dit si c\'est fait. Elle ne dit pas si tu es plus fort.'],
  kcalM: ['Calories de la montre', 45, 90, 'Le chiffre envoyé par ta montre, sans correction.|Elle se trompe de plus de 30 %.'],
  depense: ['Dépense de la séance', 65, 78, 'Tes efforts, tes repos et ton poids, d\'après ton carnet.|Pas la montre : elle se trompe de plus de 30 %.'],
  /* ---------- vidéo et tests ---------- */
  ct: ['Temps de contact', 96, 89, 'Les images où ton pied touche le sol, comptées au ralenti.', '± 4 ms'],
  ct30: ['Temps de contact', 70, 50, 'À 30 ou 60 images par seconde, l\'erreur dépasse ce qu\'on cherche.|Filmé en 240 : 85 % fiable.'],
  freq: ['Fréquence de pas', 95, 92, 'Le nombre d\'appuis, divisé par le temps.'],
  vit: ['Vitesse et longueur de pas', 90, 68, 'L\'échelle vient de ta taille.|Avec 2 plots posés à une distance connue : 85 % fiable.', '± 5 à 7 %'],
  vitP: ['Vitesse et longueur de pas', 90, 94, 'La distance entre tes 2 plots, divisée par le temps.', '± 1 %'],
  angles: ['Angles du corps', 85, 88, 'Des points posés sur ton corps, image par image.|L\'angle retenu : le milieu de toutes tes foulées.', '± 3 à 6 degrés'],
  barre: ['Vitesse de barre', 92, 77, 'Le disque est suivi image par image. Son diamètre donne l\'échelle.|Téléphone bien de côté : 80 % fiable.'],
  reps: ['Angles en musculation', 85, 77, 'Des points posés sur ton corps, image par image.|Téléphone bien de côté : 75 % fiable.'],
  saut: ['Hauteur de saut', 96, 95, 'Le temps en l\'air donne la hauteur : 9,81 × temps² ÷ 8.', '± 1 cm en 240'],
  long: ['Distance de saut', 95, 95, 'La distance, mesurée au mètre.'],
  rebond: ['Rebond', 95, 85, 'La hauteur, divisée par le temps au sol.'],
  frais: ['Fraîcheur, 3 sauts', 78, 90, 'La hauteur moyenne de tes 3 sauts, face à ta normale.', '± 1 à 2 cm'],
  fvs: ['Profil force-vitesse, sauts', 95, 55, 'Tes sauts, avec et sans charge, donnent ta force et ta vitesse.|L\'idéal est calculé avec ta distance de poussée (Samozino 2012).'],
  hfv: ['Profil du 30 m', 85, 88, 'Tes temps de passage donnent ta courbe de vitesse.|Le vrai départ est cherché par le calcul.'],
  cell: ['Cellule photo', 85, 70, 'L\'image change quand tu coupes la ligne.|Téléphone bien aligné, passage lancé : 80 % fiable.', '± 1 à 2 centièmes'],
  reac: ['Réaction', 78, 90, 'Le milieu de tes 3 essais, moins le retard de ton téléphone.'],
  jeux: ['Jeu de réaction', 78, 90, 'Le milieu de tes réponses justes.'],
  equi: ['Équilibre', 78, 90, 'De combien ton téléphone bouge. Le milieu de 3 essais par jambe.'],
  gd: ['Gauche et droite', 92, 82, 'L\'écart entre tes deux côtés, divisé par le plus fort.|En dessous de 15 %, rien à corriger.'],
  mob: ['Mobilité', 85, 82, 'L\'angle lu par ton téléphone, ou les centimètres à la règle.'],
  sueur: ['Eau perdue', 95, 85, 'Ton poids avant, moins ton poids après, plus ce que tu as bu.'],
  mental: ['Bilan mental', 90, 89, 'Tes réponses, additionnées. Les seuils viennent des études.'],
  gagner: ['Temps à gagner sur 60 m', 85, 35, 'Un appui plus court = plus de pas par seconde. Seule la moitié est gardée, sur 30 m.|Pas encore vérifié sur toi : il faut 2 vidéos et 2 courses.'],
  /* ---------- corps et repas ---------- */
  weight: ['Poids', 99, 97, 'La moyenne de tes pesées.'],
  weight1: ['Poids, un seul jour', 99, 90, 'La pesée du matin.|D\'un jour à l\'autre, l\'eau et les repas la font bouger.', '± 0,5 à 1 kg'],
  fat: ['Masse grasse', 72, 97, 'La moyenne de tes pesées.', '± un demi-point'],
  fat1: ['Masse grasse, un seul jour', 45, 90, 'Une seule pesée. Regarde plutôt la moyenne.', '± 1 point'],
  muscle28: ['Masse musculaire', 65, 92, 'Chaque point : la moyenne de tes pesées sur 28 jours.|La balance donne environ 4 kg de plus qu\'un scanner. Le sens de la courbe, lui, est bon.'],
  ffmi: ['Indice de masse maigre', 65, 92, 'Ta masse maigre, divisée par ta taille au carré. Sur 28 jours.'],
  eauc: ['Eau du corps', 62, 88, 'Chaque point : la moyenne de tes pesées sur 28 jours.|Vérifiée seulement par la marque de la balance.'],
  pesee: ['Une seule pesée', 45, 90, 'Le chiffre du matin. À côté : l\'écart avec ta moyenne.|Le poids est sûr. Le gras et le muscle bougent par hasard d\'un jour à l\'autre.'],
  seg: ['Bras et jambes', 65, 92, 'La balance fait passer un petit courant dans chaque membre.|Sous 3 % d\'écart entre les deux côtés, elle ne sait pas voir.'],
  kcal: ['Calories mangées', 72, 97, 'Les grammes × la table des aliments. Seuls les jours confirmés comptent.|En moyenne, les sportifs oublient 19 % de ce qu\'ils mangent.'],
  menu: ['Mon menu', 90, 97, 'Les grammes × la table officielle des aliments, Ciqual.'],
  photo: ['Assiette en photo', 45, 90, 'L\'image donne les aliments et leur volume, puis la table donne les calories.|Riz et viande pesés : 69 % fiable.'],
  besoin: ['Objectif du jour', 82, 86, 'Ton corps au repos + ta journée + tes séances.|Puis ta balance corrige, avec tes 6 dernières semaines.'],
  p: ['Protéines', 97, 88, 'Des grammes par kilo de ton poids. 49 études : 1,6 g par kilo suffit.'],
  c: ['Glucides', 82, 86, 'Ce qui reste de ton objectif, une fois protéines et lipides posés.|Tes séances en ajoutent.'],
  f: ['Lipides', 82, 86, 'Une part de ton objectif du jour.'],
  eau: ['Eau bue', 72, 97, 'Les gourdes et les verres que tu as touchés.'],
  sang: ['Prise de sang', 97, 97, 'Le résultat du laboratoire, face à sa norme.'],
  testo: ['Testostérone', 97, 97, 'Le résultat du laboratoire, face à sa norme.'],
  carences: ['Carences possibles', 85, 82, 'Ta prise de sang d\'abord. Sans mesure : tes repas des 4 dernières semaines.'],
  vitd: ['Vitamine D', 60, 85, 'Pas mesurée : estimée avec le soleil et tes gouttes, 0,7 ng/mL pour 100 UI par jour.|Une prise de sang la donne à 95 %.']};
var INFP = {el: null, by: null};
function infDef(id, o) { try { const x = INF[id]; return typeof x === 'function' ? x(o) : x; } catch (e) { return null; } }
// Le bouton. o : ce qu'il faut pour choisir (un jour, par exemple).
function infB(id, o) {
  if (!INF[id]) return '';
  return `<button type="button" class="infb" data-inf="${id}"${o ? ` data-info="${esc(String(o))}"` : ''} aria-label="Le calcul et la fiabilité" aria-haspopup="dialog" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.200"/><path d="M12 11.300v5.200M12 7.600v.01"/></svg></button>`;
}
// La même note que dans le bilan : 8 et plus en vert, 5 à 7,5 en orange, moins de 5 en rouge.
function infTone(o, c) { const n = Math.round(o * c / 1000 * 2) / 2; return n >= 8 ? 'good' : n >= 5 ? 'warn' : 'bad'; }
function infOpen(b) {
  const x = infDef(b.dataset.inf, b.dataset.info); if (!x) return; infClose(true);
  const [n, o, c, t, m] = x, d = document.createElement('div'); d.className = 'infp'; d.tabIndex = -1; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', n);
  d.innerHTML = `<div class="infh"><b>${esc(n)}</b><span style="color:var(--${infTone(o, c)})"><b class="num">${Math.round(o * c / 100)} %</b><small>fiable</small></span></div>${t.split('|').map(s => `<p>${esc(s)}</p>`).join('')}${m ? `<p class="infm">${esc(m)}</p>` : ''}<p class="inff">Outil ${o} % × calcul ${c} %</p>`;
  document.body.appendChild(d);
  // Elle sort du « i », dessous s'il y a la place, sinon au-dessus.
  const r = b.getBoundingClientRect(), W = document.documentElement.clientWidth, H = window.innerHeight, w = Math.min(340, W - 32); d.style.width = w + 'px';
  const x0 = r.left + r.width / 2, h = d.offsetHeight, l = Math.max(16, Math.min(W - 16 - w, x0 - w / 2)), up = r.bottom + 12 + h > H - 16 && r.top - 12 - h >= 12;
  d.style.left = l + 'px'; d.style.top = Math.max(12, up ? r.top - 12 - h : Math.min(r.bottom + 12, H - 16 - h)) + 'px'; d.style.transformOrigin = `${x0 - l}px ${up ? h + 12 : -12}px`;
  void d.offsetWidth; d.classList.add('on'); b.setAttribute('aria-expanded', 'true'); INFP = {el: d, by: b}; d.focus({preventScroll: true});
}
function infClose(now) {
  const {el, by} = INFP; if (!el) return; INFP = {el: null, by: null}; by?.setAttribute('aria-expanded', 'false');
  if (el.contains(document.activeElement) && by?.isConnected) by.focus({preventScroll: true});
  el.classList.remove('on'); if (now) el.remove(); else setTimeout(() => el.remove(), 200);
}
// Le toucher du « i » n'ouvre jamais la carte qui est derrière. Ouvert, un toucher n'importe où le ferme, et ne fait rien d'autre.
addEventListener('click', e => {
  const b = e.composedPath().find(z => z.classList?.contains('infb')); if (!b && !INFP.el) return;
  const was = INFP.by; e.preventDefault(); e.stopPropagation(); infClose(); if (b && b !== was) infOpen(b);
}, true);
addEventListener('scroll', () => { if (INFP.el) infClose(); }, {capture: true, passive: true});
addEventListener('resize', () => infClose(true));
addEventListener('keydown', e => { if (e.key === 'Escape' && INFP.el) { e.preventDefault(); e.stopPropagation(); infClose(); } }, true);
