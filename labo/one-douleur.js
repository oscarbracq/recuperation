/* ================= « Expliquer » une douleur (v277, janvier 2027 ; « Comprendre » dans la v275) =================
   Oscar : « je vais expliquer quels sont les mouvements qui me font mal, quand, dans quelle position […] et grâce à ça, ça va me donner un résultat
   de ce que ça peut être. Pour approfondir, ça m'enverra avec Claude […]. Le coach muscu pourrait adapter exactement ce qu'il faut adapter ».
   1. Il raconte avec ses mots, ou il touche : chaque mouvement fait mal, ne fait rien, ou fait du bien.
   2. L'appli classe les pistes, avec le pour et le contre, et pose la question qui départage les deux premières.
   3. Claude creuse (skill recup-kine) ; son bilan se colle ici.
   4. L'adaptation suit les mouvements, pas la zone : ce qui ne fait pas mal reste (dlEx, lu par painFor et subFor).
   C'est une piste : l'appli n'examine personne. Signes : Willy 2019 (rotule), Malliaras 2015 et guide néerlandais 2025 (tendon rotulien), Bunt 2018 (genou),
   accord de Doha 2015 (aine), accord de Warwick 2016 (hanche), Grimaldi 2015 (moyen fessier), Goom 2016 (haut des ischios), Martin 2024 (Achille),
   Askling (ischios), Burrus 2015 et Chambers (jambe), Silbernagel 2007 (règle de la douleur). Le détail est dans le skill.
   Rangé dans manual[jour].painX[zone] = {t : ses mots, m : {mouvement : 'm' mal, 'r' rien, 'b' bien}, c : {case : 1 ou 0}, cl : le bilan de Claude}. */
var DL_M = {
  acc: ['S\'accroupir à fond', /(?<!demi[- ])squat(?! partiel)|accroup|pli[\wéè]*(?: (?:le|mon) genou| la jambe)? (?:à|a) fond|descend\w* (?:très |trop )?(?:bas|profond)|flexion compl/i],
  dem: ['S\'accroupir à moitié', /demi[- ]squat|squat partiel|(?:à|a) moiti[ée]|mi[- ]hauteur|presse/i],
  fen: ['Faire une fente', /fente|bulgare/i],
  esc: ['Descendre un escalier', /escalier|les marches|descente|en descendant|(?:quand|si|que) je descends?\b(?! (?:très |trop |plus )?(?:bas|profond|à fond|en squat|en dessous))|descendre une? (?:c[ôo]te|pente)/i],
  mtr: ['Monter un escalier', /escalier|les marches|mont(?:er|e|ant|ée)s? (?:une?|les?|des|la|en) (?:c[ôo]te|marche|pente|banc|step)|step-?up/i],
  ten: ['Tendre le genou', /(?<!demi-)\btend(?:s|re|ant|ue?|u)?\b(?! l'oreille)|leg extension|extension (?:du|de) (?:genou|jambe)/i],
  pli: ['Plier le genou', /\bpli(?:e|es|er|ant|é|ée)\b(?!(?: (?:le|mon) genou| la jambe)? (?:à|a) fond)|leg curl|talon[- ]fesse/i],
  sau: ['Sauter, atterrir', /\bsaut|bond|atterri|r[ée]ception|pogo|corde/i],
  clo: ['Sauter sur une jambe', /cloche|saut\w* sur une jambe/i],
  dep: ['Départ, accélérer', /d[ée]part|acc[ée]l[éèe]r|d[ée]marr|blocs?\b|pouss[ée]e/i],
  vit: ['Courir à fond', /sprint|(?:cour[a-z]*|suis|vais) (?:à|a) fond|\bvite\b|vitesse|lanc(?:é|ée|és|ées)(?![\wéè])|pleine foul/i],
  foo: ['Courir doucement', /footing|trottin|courir (?:longtemps|doucement)|cours (?:longtemps|doucement)|(?<!pas )\bcour(?:s|ir|ant|ais|se)\b(?! (?:vite|à fond|a fond))/i],
  fre: ['Freiner', /frein|d[ée]c[ée]l[éèe]r|ralenti|m'arr[êe]t/i],
  piv: ['Tourner sur la jambe', /pivot|torsion|\btourn[\wéè]*(?![\wéè]| (?:la t[êe]te|le buste|le dos|le bras))|vrill|change\w* de direction/i],
  vir: ['Courir en virage', /virage/i],
  ass: ['Rester assis', /(?<!mollets? )\bassis|assise|m'ass(?:ois|ieds|eoir)|canap[ée]|voiture/i],
  dbt: ['Rester debout', /(?<!mollets? |[ée]paul[ée] )debout|pi[ée]tin/i],
  mar: ['Marcher', /\bmarch(?:e|er|ant|ais)\b|\bmarches\b(?<!(?:les|des) marches)/i],
  uni: ['Tenir sur une jambe', /sur une (?:seule )?jambe|[ée]quilibre/i],
  poi: ['Monter sur la pointe', /pointe|mollets? debout/i],
  rel: ['Relever le pied', /rel[èe]ve\w* (?:le pied|la pointe)|talon au sol/i],
  flc: ['Genou en avant, talon au sol', /flexion (?:de|de la) cheville|genou (?:en|vers l')avant/i],
  eti: ['Étirer la zone', /[ée]tir/i],
  ser: ['Serrer les jambes', /serr\w* (?:les|mes) (?:jambes|cuisses|genoux)|adduct|copenhague/i],
  eca: ['Écarter la jambe', /[ée]cart/i],
  mon: ['Monter le genou', /mont(?:e|er|ant|ée)s? (?:le|les|de|mon|mes) genoux?|l[èe]v\w* (?:le|la|mon|ma) (?:genou|jambe|cuisse)/i],
  pon: ['Pousser la hanche (pont)', /hip thrust|\bpont\b/i],
  pen: ['Se pencher en avant', /pench[\wéè]*(?![\wéè]| en arri)|soulev[ée] de terre|ramass|lac(?:e|er) mes/i],
  cam: ['Se pencher en arrière', /en arri[èe]re|cambr/i],
  rot: ['Tourner le buste', /tourn\w* (?:le buste|le dos|mon buste)|rotation/i],
  por: ['Porter lourd', /port(?:e|er|ant)\b|charge lourde|lourd/i],
  tou: ['Tousser, éternuer', /touss|[ée]ternu/i],
  cou: ['Se coucher dessus', /couch\w*|dor[ts]|dormi/i],
  lev: ['Lever le bras', /l[èe]v\w* (?:le|les|mon|mes) bras|au-dessus de (?:la|ma) t[êe]te|[ée]paul[ée]|arrach[ée]|militaire/i],
  pou: ['Pousser (pompes, développé)', /pompe|d[ée]velopp[ée]|dips|couch[ée] barre/i],
  tir: ['Tirer (tractions, rowing)', /traction|rowing|tirage/i],
  cro: ['Bras vers l\'autre épaule', /autre [ée]paule|bras crois/i],
  exr: ['Tourner le bras dehors', /tourn\w* le bras/i],
  cde: ['Plier ou tendre le coude', /curl|coude/i],
  pre: ['Serrer la main', /serr\w* (?:la|ma) main|poing|prise|attrap/i],
  tet: ['Tourner la tête', /(?:tourn|pench)\w* (?:la|ma) t[êe]te/i],
  vel: ['Faire du vélo', /v[ée]lo|p[ée]dal/i],
  res: ['Respirer à fond', /respir|inspir/i],
  ort: ['Pousser sur les orteils', /orteil/i],
  mas: ['Masser, appuyer dessus', /\bmass|appui\w* dessus|appuy\w* dessus|(?:quand|si) j'appuie|au toucher|rouleau/i],
  iso: ['Pousser sans bouger', /isom[ée]tr|sans bouger|statique/i],
  bou: ['Bouger, s\'échauffer', /[ée]chauff|bouge|une fois chaud|(?:à|a) chaud/i]
};
var DL_Q = {mat: ['Le matin, au réveil', /matin|r[ée]veil/i], deb: ['Au début, puis ça passe', /au d[ée]but|premi[èe]res? (?:foul|r[ée]p|minute)|puis (?:ça|ca) passe|une fois chaud/i], pdt: ['Ça monte pendant l\'effort', /(?:augment|mont|empir|pire)\w* (?:pendant|au fur|petit|peu)|plus je (?:cours|continue|fais)|de plus en plus/i],
  apr: ['Après, ou le lendemain', /apr[èe]s (?:la|ma|une|l')|lendemain|le soir/i], nui: ['La nuit', /\bnuit/i], rep: ['Au repos', /au repos|sans rien faire|en permanence|tout le temps/i], cps: ['D\'un coup, sur un geste', /d'un (?:seul )?coup|soudain|brusque|coup de couteau/i]};
var DL_F = {pts: ['Un point précis', /point pr[ée]cis|un point|pr[ée]cis[ée]ment|au doigt/i], lar: ['Large, pas précis', /diffus|partout|pas pr[ée]cis|vague|large|tout autour/i], rai: ['Raide', /raide|raideur|rouill/i], pin: ['Ça pince', /pinc/i], bru: ['Ça brûle', /br[ûu]l|chauffe/i],
  ele: ['Fourmis, décharge', /fourmi|d[ée]charge|engourdi|[ée]lectri/i], blo: ['Ça bloque', /bloqu|coinc/i], lac: ['Ça lâche', /l[âa]che|se d[ée]robe|instable/i], gon: ['C\'est gonflé', /gonfl|[ée]panch/i], ble: ['Un bleu', /\bbleus?\b|h[ée]matome/i], cla: ['J\'ai senti un claquement', /claqu/i]};
/* Chaque zone : al = quand consulter, o = les endroits, v = les mouvements à demander, L = les pistes [nom, signes, poids, muscles ou os du bonhomme].
   Les poids : o. endroit, m. mouvement qui fait mal, b. mouvement qui fait du bien, q. quand, f. ce qu'il sent. 4 = signe fort, négatif = va contre. */
var DL_Z = {
  'Genou (avant)': {al: 'genou gonflé, qui se bloque ou qui lâche', v: 'acc dem fen esc mtr ten pli sau dep vit ass piv iso bou',
    o: {sou: ['Juste sous la rotule', /sous la rotule|bas de la rotule|en dessous de la rotule/i], sus: ['Juste au-dessus', /au-dessus de la rotule|haut de la rotule/i], aut: ['Autour ou derrière la rotule', /autour de la rotule|derri[èe]re la rotule|dans la rotule|sur la rotule/i], ext: ['Côté extérieur', /ext[ée]rieur|dehors/i], int: ['Côté intérieur', /int[ée]rieur|dedans/i], iba: ['Intérieur, un peu plus bas', /patte d'oie|int[ée]rieur[^.]{0,20}(?:bas|sous)/i]}, L: [
    ['Tendon rotulien', 'Un point sous la rotule. Sauts, départs, freinages.', 'o.sou4 o.aut-2 o.ext-2 o.int-2 m.sau3 m.clo2 m.dep2 m.fre2 m.acc1 m.vit1 m.fen1 m.ten1 q.deb2 q.apr1 q.mat1 f.pts2 f.lar-1 f.blo-1 b.iso3 b.bou2 m.ass0.5 b.ten0.5', ['Tendon rotulien']],
    ['Douleur autour de la rotule', 'Devant, pas précis. Escalier, accroupi, longtemps assis.', 'o.aut4 m.esc3 m.acc3 m.ass3 m.mtr2 m.fen2 m.dem1 m.foo2 m.sau1 f.lar2 f.pts-1 q.pdt1 q.apr1 b.ten2 b.mar1 b.dbt1', ['Rotule']],
    ['Coussinet sous la rotule', 'Ça pince sous la rotule, genou tendu à fond ou debout longtemps.', 'o.sou3 o.sus-2 m.ten4 m.dbt3 m.iso1 f.pin2 f.bru1 f.gon1 b.pli3 b.acc2 b.ass1', []],
    ['Tendon du quadriceps', 'Un point au-dessus de la rotule. Squat profond, sauts.', 'o.sus4 o.sou-2 m.acc3 m.pli1 m.eti2 m.sau2 m.fen2 m.dep1 m.ten1 q.deb2 f.pts1 b.bou2 b.iso2 b.ten1', ['Tendon quadricipital']],
    ['Ménisque', 'Sur le côté, en tournant ou accroupi. Il bloque ou gonfle.', 'o.int2 o.ext2 o.sou-2 o.sus-2 m.piv4 m.acc2 m.pli1 f.blo4 f.gon3 f.pin1 q.cps2 b.iso-1', ['Ménisque médial', 'Ménisque latéral']],
    ['Ligament', 'Après un choc ou une torsion. Il lâche.', 'o.int2 o.ext2 m.piv2 m.fre1 f.lac4 f.cla3 f.gon2 q.cps3', ['LCA', 'LCM', 'LCL']],
    ['Bandelette, côté extérieur', 'Côté extérieur, toujours après les mêmes minutes de course.', 'o.ext4 o.int-3 o.sou-2 m.foo3 m.esc2 m.pli1 q.pdt2 f.bru2 b.mar1 b.ten1', []],
    ['Patte d\'oie', 'Intérieur, un peu sous le genou. Escalier, genou plié.', 'o.iba4 o.int2 o.ext-3 m.pli3 m.mtr2 m.vit1 m.eti1 q.nui1', ['Patte d\'oie']],
    ['Os fatigué', 'Ça monte à chaque appui, puis ça reste au repos ou la nuit.', 'm.clo3 m.mar1 m.foo2 q.nui3 q.rep3 q.pdt2 f.pts1', []]]},
  'Arrière du genou': {al: 'mollet gonflé, chaud ou rouge', v: 'acc pli ten vit foo esc poi eti piv bou',
    o: {mil: ['Au milieu, dans le creux', /milieu|creux/i], ext: ['Bord extérieur', /ext[ée]rieur|dehors/i], int: ['Bord intérieur', /int[ée]rieur|dedans/i], hau: ['Au-dessus du pli', /au-dessus|en haut/i], bas: ['Sous le pli', /sous le pli|en bas/i]}, L: [
    ['Tendon des ischios', 'Sur un bord. Genou qui plie, fin de foulée.', 'o.ext2 o.int2 o.hau2 m.pli3 m.vit2 m.eti2 m.pen1 q.deb1 f.pts1 b.bou1 b.iso2', ['Tendons des ischios']],
    ['Haut du mollet', 'Sous le pli. Sur la pointe, en poussant.', 'o.bas3 o.mil1 m.poi3 m.dep2 m.ten1 m.eti2 q.cps1 b.bou1', ['Gastrocnémien (insertion)']],
    ['Poplité', 'Au fond, côté extérieur. Surtout en descente.', 'o.ext2 o.mil2 m.esc3 m.foo1 m.piv2 m.ten1', ['Poplité']],
    ['Ménisque, à l\'arrière', 'Genou plié à fond, ou en tournant.', 'o.mil1 o.int1 m.acc4 m.piv3 f.blo3 f.gon2 b.ten1', ['Ménisques (corne postérieure)']],
    ['Kyste derrière le genou', 'Une boule, une pression, genou plié ou tendu à fond.', 'o.mil3 m.acc2 m.ten2 f.gon3 f.rai1', []],
    ['Nerf, depuis le dos', 'Fourmis ou décharge. Plus fort assis ou penché.', 'f.ele4 m.ass2 m.pen2 m.tou2 f.lar1', []]]},
  'Jambe (avant)': {al: 'un point précis sur l\'os, la nuit, ou à cloche-pied', v: 'foo vit sau clo mar poi rel esc mas bou',
    o: {int: ['Bord intérieur du tibia', /int[ée]rieur|bord/i], dev: ['Devant, sur l\'os', /devant|sur l'os|sur le tibia/i], ext: ['Côté extérieur, le muscle', /ext[ée]rieur|muscle/i], hau: ['Tout en haut', /en haut/i]}, L: [
    ['Périostite', 'Bord intérieur, sur 5 cm ou plus. Au début, puis ça passe.', 'o.int4 o.ext-2 m.foo2 m.sau2 m.vit1 m.mas1 q.deb3 q.apr1 q.mat1 f.lar2 f.pts-2 q.nui-2 q.rep-2 b.bou2', ['Tibia (périoste)']],
    ['Os fatigué', 'Un seul point. Ça monte, puis ça fait mal au repos.', 'o.dev2 o.int1 m.clo4 m.mar2 m.sau2 m.foo2 f.pts3 q.pdt2 q.nui3 q.rep3 b.bou-2', ['Fibula']],
    ['Loge trop serrée', 'Ça serre toujours après les mêmes minutes. Ça part à l\'arrêt.', 'o.ext3 m.foo3 m.rel1 q.pdt4 q.deb-2 f.ele2 f.rai2 f.lar1', ['Jambier antérieur', 'Extenseurs des orteils', 'Fibulaires']],
    ['Muscle de devant', 'Le muscle, à l\'extérieur. En relevant le pied, en descente.', 'o.ext3 m.rel4 m.esc2 m.mar1 m.mas1 f.rai1 b.bou1', ['Jambier antérieur']],
    ['Nerf sur le côté', 'Fourmis sur le côté ou le dessus du pied.', 'o.ext1 f.ele4 f.bru1 m.pen1', []]]},
  'Mollet': {al: 'mollet gonflé, chaud ou rouge : urgences, le jour même', v: 'poi dep vit foo sau eti pli mar mas bou',
    o: {hin: ['En haut, intérieur', /en haut|int[ée]rieur/i], hex: ['En haut, extérieur', /ext[ée]rieur/i], bas: ['En bas, au fond', /en bas|au fond|profond/i], tou: ['Tout le mollet', /tout le mollet|partout/i]}, L: [
    ['Lésion du jumeau', 'Un coup soudain en poussant, jambe tendue.', 'o.hin3 o.hex2 m.dep3 m.poi2 m.ten1 m.eti2 m.sau1 q.cps4 f.cla2 f.ble3 f.pts2', ['Gastrocnémien médial', 'Gastrocnémien latéral']],
    ['Soléaire', 'Plus profond. Il monte peu à peu, genou plié.', 'o.bas3 m.foo3 m.poi2 m.pli2 m.flc2 q.pdt2 q.apr1 f.rai2 q.cps-2', ['Soléaire', 'Tibial postérieur']],
    ['Courbature', 'Partout, un à trois jours après la séance.', 'o.tou3 f.lar2 f.rai2 q.apr3 m.mas1 m.eti1 b.bou3 b.mar2 q.cps-3 f.pts-2', []],
    ['Loge ou artère serrée', 'Ça serre en courant, toujours au même moment. Ça part à l\'arrêt.', 'o.tou1 m.foo3 q.pdt4 f.ele2 q.deb-2', []],
    ['Nerf, depuis le dos', 'Crampe ou décharge, plus fort assis ou penché.', 'f.ele4 m.ass3 m.pen3 m.tou2', []]]},
  'Tendon d\'Achille': {al: 'un claquement derrière le talon : urgences, le jour même', v: 'poi sau dep vit foo mar eti flc mas iso bou',
    o: {mil: ['2 à 6 cm au-dessus du talon', /au-dessus du talon|milieu/i], ins: ['Sur l\'os du talon', /sur le talon|sur l'os|attache/i], pro: ['Au fond, devant le tendon', /devant le tendon|au fond/i]}, L: [
    ['Milieu du tendon', 'Raide le matin, mieux une fois chaud.', 'o.mil4 o.ins-3 m.sau2 m.dep2 m.poi2 m.foo1 m.mas2 q.mat3 q.deb3 q.apr2 f.rai2 b.bou3 b.iso2', ['Tendon d\'Achille (corps)']],
    ['Attache sur le talon', 'Sur l\'os. Montée, talon bas, chaussure dure.', 'o.ins4 o.mil-3 m.flc3 m.eti3 m.mtr2 m.dep1 q.mat2 q.deb1 b.poi1 b.bou1', ['Tendon d\'Achille (insertion)', 'Bourse rétro-calcanéenne', 'Calcanéum (arrière)']],
    ['Arrière de la cheville qui coince', 'Au fond, pointe tendue à fond.', 'o.pro4 m.poi3 m.dep2 m.esc2 f.pin3 b.flc2 q.mat-1', []],
    ['Os du talon fatigué', 'À chaque appui, et quand tu serres le talon.', 'o.ins2 m.mar3 m.sau3 m.clo3 m.mas2 q.pdt2 q.nui3 q.rep2', []]]},
  'Cuisse (arrière)': {al: 'un coup de couteau en plein sprint, un bleu, ou si tu boites : sous 48 h', v: 'vit dep eti pen pli ass pon foo mar mas bou',
    o: {hau: ['Tout en haut, sous la fesse', /sous la fesse|en haut/i], mil: ['Au milieu', /milieu/i], ext: ['Bord extérieur', /ext[ée]rieur/i], int: ['Bord intérieur', /int[ée]rieur/i], bas: ['En bas, près du genou', /en bas|pr[èe]s du genou/i]}, L: [
    ['Lésion du muscle', 'Un point précis, venu d\'un coup en sprint ou en étirant.', 'o.mil2 o.ext2 o.int1 m.vit3 m.eti3 m.pli2 m.pen1 m.mas2 q.cps4 f.pts2 f.ble3 f.cla2', ['Biceps fémoral', 'Semi-tendineux', 'Semi-membraneux']],
    ['Tendon sous la fesse', 'Assis, penché en avant, ou en côte. Venu peu à peu.', 'o.hau4 m.ass4 m.pen3 m.fen2 m.vit2 m.eti2 m.mtr1 q.deb2 q.apr1 q.cps-3 b.dbt2 b.bou2 b.iso2', ['Ischios (insertion haute)']],
    ['Courbature', 'Partout dans le muscle. Tu marches normalement.', 'f.lar3 f.rai2 q.apr3 m.mas1 m.eti1 b.bou3 b.mar1 q.cps-3 f.pts-2 f.ble-3', []],
    ['Nerf, depuis le dos ou la fesse', 'Tiraillement ou décharge, plus fort assis ou dos penché.', 'f.ele4 m.ass2 m.pen2 m.tou3 m.eti1 f.lar1 f.pts-1 b.cam1', []]]},
  'Cuisse (avant)': {al: 'un bleu, un creux dans le muscle, ou si tu boites', v: 'dep vit mon acc fen ten sau eti mar mas bou',
    o: {hau: ['En haut, près du pli', /en haut|pli/i], mil: ['Au milieu', /milieu/i], ext: ['Côté extérieur', /ext[ée]rieur/i], int: ['Côté intérieur', /int[ée]rieur/i], bas: ['En bas, près du genou', /en bas|genou/i]}, L: [
    ['Lésion du droit fémoral', 'Un point, au départ ou en montant le genou.', 'o.hau2 o.mil3 m.dep3 m.mon3 m.vit2 m.ten2 m.eti3 q.cps4 f.pts2 f.ble3 f.cla2', ['Droit fémoral']],
    ['Courbature', 'Partout, après squat, côtes ou sauts.', 'f.lar3 f.rai2 q.apr3 m.acc1 m.esc2 m.mas1 b.bou3 b.mar1 q.cps-3 f.pts-2', ['Vaste latéral', 'Vaste médial', 'Vaste intermédiaire']],
    ['Os du fémur fatigué', 'Vague, à chaque appui. Cloche-pied douloureux.', 'm.clo4 m.foo2 m.sau2 q.pdt2 q.nui3 q.rep2 f.lar1 m.eti-1', ['Fémur']],
    ['Nerf de la cuisse', 'Brûlure ou fourmis sur la peau, côté extérieur.', 'o.ext3 f.bru3 f.ele4 m.dbt1 m.cam1', []]]},
  'Aine et pubis': {al: 'douleur qui dure plus de deux semaines', v: 'ser vir dep vit mon eca acc tou eti bou',
    o: {int: ['Haut de la cuisse, intérieur', /int[ée]rieur|cuisse/i], pub: ['Sur l\'os, au milieu', /pubis|sur l'os|milieu/i], can: ['Juste au-dessus du pli', /au-dessus|ventre/i], pli: ['Au fond du pli', /fond|pli/i]}, L: [
    ['Adducteurs', 'En serrant les jambes, en virage, au départ.', 'o.int4 o.pub1 m.ser4 m.vir2 m.dep2 m.eca2 m.eti2 q.deb1 b.bou1', ['Adducteurs (insertion)']],
    ['Pubis', 'Sur l\'os, au milieu. Plusieurs mouvements font mal.', 'o.pub4 m.ser2 m.tou1 m.dep1 m.vit1 m.uni1 m.mas2', ['Symphyse pubienne', 'Grand droit (insertion)']],
    ['Paroi du ventre', 'Juste au-dessus du pli. Abdominaux, toux.', 'o.can4 m.tou4 m.vit2 m.dep1 m.ser1', []],
    ['Psoas', 'Devant, en montant le genou ou jambe loin derrière.', 'o.pli2 m.mon4 m.eti3 m.vit1 m.ass1', []],
    ['Hanche', 'Au fond du pli, accroupi ou en tournant.', 'o.pli4 m.acc3 m.ass2 m.piv2 f.pin3 f.blo2', []],
    ['Os fatigué (pubis ou fémur)', 'À chaque appui, puis au repos ou la nuit.', 'm.clo4 m.mar2 m.foo2 q.nui4 q.rep2 q.pdt2', []]]},
  'Hanche (avant)': {al: 'mal la nuit, ou en posant le pied : arrête la course', v: 'mon vit dep acc fen ass eti piv mar bou',
    o: {pli: ['Au fond du pli', /fond|pli/i], dev: ['Devant, sur le muscle', /devant|muscle/i], cot: ['Sur le côté', /c[ôo]t[ée]/i], os: ['Sur l\'os du bassin', /sur l'os|bassin/i]}, L: [
    ['Psoas', 'En montant le genou, ou jambe loin derrière.', 'o.dev2 o.pli2 m.mon4 m.vit2 m.eti3 m.dep1 b.bou1 f.pin-1', ['Psoas-iliaque']],
    ['Hanche qui pince', 'Au fond du pli. Squat profond, longtemps assis, en tournant.', 'o.pli4 m.acc4 m.ass3 m.piv2 m.fen1 f.pin3 f.blo2 b.mar1 b.dbt1', ['Coxo-fémorale', 'Labrum']],
    ['Droit fémoral, en haut', 'Au départ, genou qui monte vite. Talon-fesse tendu.', 'o.dev2 o.os3 m.dep3 m.mon2 m.ten2 m.eti3 q.cps2', ['Droit fémoral (insertion)']],
    ['Tenseur du fascia lata', 'Devant, sur le côté. Genou monté, une jambe.', 'o.cot4 m.mon2 m.uni2 m.foo1 m.eca2', ['Tenseur du fascia lata', 'Sartorius']],
    ['Col du fémur fatigué', 'À chaque appui, puis au repos ou la nuit.', 'o.pli2 m.clo4 m.mar3 m.foo2 q.nui4 q.rep3 q.pdt2 b.bou-2', []]]},
  'Fessier': {al: 'fourmis, ou jambe qui perd sa force', v: 'ass cou uni mtr pen vit pon acc cam eti bou',
    o: {cot: ['Sur le côté, l\'os de la hanche', /c[ôo]t[ée]/i], bas: ['En bas, l\'os où tu t\'assois', /en bas|m'assois|ischion/i], mil: ['Au milieu, profond', /milieu|profond/i], hau: ['En haut, près du dos', /en haut|dos/i]}, L: [
    ['Moyen fessier', 'Sur le côté. Couché dessus, sur une jambe, escalier.', 'o.cot4 m.cou4 m.uni3 m.mtr2 m.eti1 m.foo1 q.nui2', ['Moyen fessier', 'Petit fessier', 'Grand trochanter']],
    ['Haut des ischios', 'Tout en bas. Assis, penché en avant.', 'o.bas4 m.ass3 m.pen3 m.vit2 m.fen2 m.eti1 q.deb2 b.dbt1 b.bou1', ['Ischion']],
    ['Nerf serré dans la fesse', 'Profond, assis. Parfois des fourmis dans la jambe.', 'o.mil4 m.ass4 f.ele3 m.eti1 m.piv1 b.dbt2 b.mar1', ['Piriforme']],
    ['Bassin (sacro-iliaque)', 'En haut, d\'un côté. Se lever, se retourner au lit.', 'o.hau4 m.uni2 m.mtr2 m.cou1 m.pon1 f.pts1', ['Sacro-iliaque']],
    ['Bas du dos', 'Elle change quand tu bouges le dos.', 'o.hau2 m.cam2 m.pen2 m.tou3 f.ele3 f.lar1', []],
    ['Courbature', 'Partout dans le muscle, le lendemain.', 'f.lar3 q.apr3 f.rai1 m.pon1 m.acc1 b.bou3 f.ele-3', ['Grand fessier']]]},
  'Bas du dos': {al: 'douleur qui descend dans la jambe ou fourmis ; si tu ne sens plus l\'entrejambe ou du mal à uriner : le 15, tout de suite', v: 'pen cam rot ass dbt por tou cou vit sau mar bou',
    o: {mil: ['Au milieu', /milieu|colonne/i], cot: ['D\'un seul côté', /(?:un seul|d'un) c[ôo]t[ée]|[àa] gauche|[àa] droite/i], deu: ['Des deux côtés, les muscles', /deux c[ôo]t[ée]s|muscles?/i], bas: ['Tout en bas, près de la fesse', /en bas|fesse|sacrum/i]}, L: [
    ['Muscles du dos', 'Des deux côtés, après une grosse séance. Mieux en bougeant.', 'o.deu4 m.pen1 m.por1 f.rai2 f.lar2 q.apr3 q.deb1 m.mas1 b.bou3 b.mar1 b.eti1 f.ele-3', ['Érecteurs du rachis', 'Carré des lombes', 'Multifides', 'Fascia thoraco-lombaire']],
    ['Isthme (l\'os, à l\'arrière)', 'D\'un côté, penché en arrière. Sauts, course.', 'o.cot3 m.cam4 m.sau2 m.vit2 m.rot1 m.dbt1 q.pdt2 f.pts2 b.ass2 b.pen2 b.cou1', ['Isthme (pars)']],
    ['Disque', 'Penché en avant, assis, en toussant.', 'o.mil2 m.pen4 m.ass3 m.tou3 m.por2 q.mat1 b.cam2 b.mar2 b.dbt1 b.cou1', ['Disque intervertébral']],
    ['Facettes', 'En arrière et en tournant. Mieux penché en avant.', 'o.cot2 m.cam3 m.rot3 m.dbt1 q.mat1 f.rai1 b.pen2 b.ass1 b.bou1', ['Facettes lombaires']],
    ['Bassin (sacro-iliaque)', 'Tout en bas, d\'un côté. Sur une jambe, en se levant.', 'o.bas4 m.uni3 m.mtr2 m.cou1 m.rot1', []],
    ['Nerf', 'Ça descend dans la jambe. Fourmis, décharge.', 'f.ele4 m.tou2 m.ass2 m.pen2', []]]},
  'Cheville': {al: 'quatre pas impossibles, ou mal en appuyant sur l\'os : radio', v: 'mar piv flc poi sau vir vit foo uni bou',
    o: {ext: ['Sous l\'os extérieur', /ext[ée]rieur/i], int: ['Sous l\'os intérieur', /int[ée]rieur/i], dev: ['Devant', /devant/i], der: ['Derrière, au fond', /derri[èe]re/i], hau: ['Au-dessus, entre les deux os', /au-dessus|en haut/i]}, L: [
    ['Entorse, côté extérieur', 'Le pied a tourné vers l\'intérieur.', 'o.ext4 m.piv3 m.mar1 m.uni2 q.cps4 f.gon3 f.ble2 f.cla1 f.lac2', ['Ligament latéral externe', 'Malléole latérale']],
    ['Entorse haute', 'Au-dessus de la cheville. Genou en avant, pied tourné dehors.', 'o.hau4 m.flc3 m.piv3 m.mar2 m.dep2 q.cps3 f.gon1', []],
    ['Tendons fibulaires', 'Derrière l\'os extérieur. Virage, sol en pente.', 'o.ext3 o.der1 m.vir3 m.poi1 m.foo2 q.cps-2 q.deb2 b.bou2', ['Tendons fibulaires']],
    ['Tibial postérieur', 'Côté intérieur. Sur la pointe, voûte qui s\'affaisse.', 'o.int4 m.poi3 m.uni2 m.foo2 m.vir1 q.cps-1', []],
    ['Devant qui coince', 'Devant, genou en avant, squat.', 'o.dev4 m.flc4 m.acc3 m.fre1 f.pin3 b.poi1', ['Tibio-talienne', 'Tendon du jambier antérieur']],
    ['Derrière qui coince', 'Au fond, pointe tendue à fond.', 'o.der4 m.poi4 m.dep2 m.esc2 f.pin3 b.flc1', []]]},
  'Dessus du pied': {al: 'un point précis sur l\'os : arrête la course avant l\'avis du médecin', v: 'mar foo vit sau clo poi rel mas bou',
    o: {ava: ['Sur un os long, vers les orteils', /orteil|os long/i], mil: ['Sur le haut du cou-de-pied', /cou-de-pied|milieu/i], lac: ['Sous les lacets', /lacet/i], ext: ['Bord extérieur', /ext[ée]rieur/i]}, L: [
    ['Métatarse fatigué', 'Un point sur un os long, à chaque appui.', 'o.ava4 o.ext2 m.clo3 m.mar2 m.foo2 m.sau2 m.mas3 f.pts3 f.gon2 q.pdt3 q.rep2 q.nui2', ['Métatarses']],
    ['Naviculaire fatigué', 'Vague, en haut du cou-de-pied. Fréquent chez le sprinteur.', 'o.mil4 m.vit3 m.sau3 m.dep2 m.poi2 m.clo3 m.mas3 f.lar1 q.pdt3 q.apr1', ['Naviculaire']],
    ['Tendons du dessus', 'Sous les lacets, en relevant les orteils.', 'o.lac4 m.rel4 m.foo1 m.esc1 q.deb1 b.bou1', ['Extenseurs des orteils', 'Pédieux']],
    ['Articulation du milieu du pied', 'Après une torsion, pied à plat douloureux.', 'o.mil2 m.poi3 m.piv3 q.cps3 f.gon2 f.ble3', []]]},
  'Dessous du pied': {al: 'un point précis sur l\'os, ou mal au repos', v: 'mar dbt poi vit foo ort sau mas eti bou',
    o: {tal: ['Sous le talon, intérieur', /talon/i], vou: ['Au milieu, la voûte', /vo[ûu]te|milieu/i], gro: ['Sous le gros orteil', /gros orteil/i], ava: ['Sous l\'avant du pied', /avant/i]}, L: [
    ['Fascia plantaire', 'Près du talon, aux premiers pas du matin.', 'o.tal4 o.vou2 m.dbt2 m.mar1 m.poi1 m.mas2 q.mat4 q.deb3 q.apr1 b.bou3', ['Fascia plantaire']],
    ['Os du talon fatigué', 'À chaque appui, talon serré entre les doigts.', 'o.tal3 m.mar3 m.sau3 m.clo3 m.mas2 q.pdt3 q.nui3 q.rep3 b.bou-2 q.deb-1', ['Talon (calcanéum)']],
    ['Sésamoïdes', 'Sous le gros orteil, surtout en pointes.', 'o.gro4 m.ort4 m.poi3 m.vit3 m.dep2 m.mas2', ['Sésamoïdes', 'Court fléchisseur des orteils', 'Abducteur de l\'hallux']],
    ['Avant du pied', 'Sous les têtes des métatarses, à chaque appui.', 'o.ava4 m.mar1 m.poi2 m.vit2 m.sau2 f.bru1', ['Têtes des métatarses']],
    ['Nerf entre les orteils', 'Brûlure ou décharge entre deux orteils, chaussure serrée.', 'o.ava3 f.ele4 f.bru3 m.poi1', []]]},
  'Épaule': {al: 'bras impossible à lever, ou épaule qui sort', v: 'lev pou tir cro exr cou por eti iso bou',
    o: {cot: ['Sur le côté du bras', /c[ôo]t[ée]/i], dev: ['Devant', /devant/i], des: ['Sur le dessus', /dessus/i], der: ['Derrière', /derri[èe]re/i]}, L: [
    ['Tendons de l\'épaule', 'Bras levé sur le côté, ou couché dessus.', 'o.cot4 m.lev4 m.cou3 m.exr2 m.pou1 q.nui1 b.bou1 b.iso1', ['Sus-épineux', 'Deltoïde moyen', 'Sous-scapulaire']],
    ['Tendon du biceps', 'Devant, en tirant ou en portant.', 'o.dev4 m.tir3 m.por2 m.cde2 m.lev1 m.mas1', ['Long biceps (tendon)']],
    ['Articulation du dessus', 'Un point sur le dessus. Bras croisé, dips, développé.', 'o.des4 m.cro4 m.pou3 m.cou1 f.pts2', ['Acromio-claviculaire', 'Clavicule']],
    ['Épaule instable', 'Elle part, bras levé et tourné dehors.', 'm.exr2 m.lev2 f.lac4 f.cla1 q.cps2', ['Gléno-humérale']],
    ['Depuis le cou', 'Elle change quand tu bouges la tête.', 'm.tet4 f.ele4 f.bru1 m.lev-1', []]]},
  'Coude': {al: 'coude gonflé, bloqué, ou fourmis dans la main', v: 'pre tir pou cde por mas bou',
    o: {ext: ['Côté extérieur', /ext[ée]rieur/i], int: ['Côté intérieur', /int[ée]rieur/i], dev: ['Devant, dans le pli', /devant|pli/i], der: ['Derrière, la pointe', /derri[èe]re|pointe/i]}, L: [
    ['Tendons, côté extérieur', 'En serrant, en portant, poignet vers le haut.', 'o.ext4 m.pre4 m.por2 m.tir1 m.mas1 b.bou1', ['Épicondyliens (latéral)']],
    ['Tendons, côté intérieur', 'En tirant, en serrant, poignet vers le bas.', 'o.int4 m.tir3 m.pre2 m.cde1', ['Épitrochléens (médial)']],
    ['Tendon du biceps', 'Devant, en tirant paume vers le haut.', 'o.dev4 m.tir3 m.cde3 m.por1 q.cps1', ['Biceps (tendon distal)']],
    ['Tendon du triceps', 'Derrière, en poussant.', 'o.der4 m.pou4 m.cde2', ['Tendon du triceps', 'Anconé']],
    ['Nerf du coude', 'Fourmis dans les deux derniers doigts.', 'o.int2 f.ele4 m.cde1 q.nui1', []]]},
  'Nuque': {al: 'douleur après un choc, fourmis dans le bras, ou fièvre', v: 'tet lev por ass cou tir mas bou',
    o: {cot: ['D\'un côté', /c[ôo]t[ée]/i], mil: ['Au milieu', /milieu/i], tra: ['Vers l\'épaule', /[ée]paule|trap[èe]ze/i]}, L: [
    ['Muscles du cou', 'Raide, vers l\'épaule. Mieux au chaud et en bougeant.', 'o.tra3 o.cot1 m.tet2 m.por2 m.ass2 f.rai2 f.lar1 b.mas3 b.bou2', []],
    ['Articulation du cou', 'D\'un côté, en tournant la tête. Parfois bloqué au réveil.', 'o.cot3 m.tet4 f.blo2 q.mat2 f.pts1', []],
    ['Nerf du cou', 'Ça descend dans le bras. Fourmis, décharge.', 'f.ele4 m.tet2 m.tou1 b.lev2', []]]},
  'Haut du dos': {al: 'mal en respirant avec essoufflement, ou douleur dans la poitrine : le 15', v: 'rot res tir pou lev ass cam mas bou',
    o: {omo: ['Près de l\'omoplate', /omoplate/i], mil: ['Au milieu, la colonne', /milieu|colonne/i], cot: ['Sur les côtes', /c[ôo]tes?\b/i]}, L: [
    ['Muscles entre les omoplates', 'En tirant, ou longtemps assis.', 'o.omo4 m.tir3 m.ass2 f.lar1 f.rai1 b.mas2 b.bou2', []],
    ['Côte ou articulation', 'Un point, en respirant à fond ou en tournant.', 'o.cot3 o.mil2 m.res4 m.rot3 f.pts2 f.blo1', []],
    ['Depuis le cou', 'Elle change quand tu bouges la tête.', 'm.tet4 f.ele3 f.bru1', []]]}
};
DL_Z['Sacrum'] = DL_Z['Colonne vertébrale'] = DL_Z['Bas du dos']; DL_Z['Épaule (arrière)'] = DL_Z['Épaule']; DL_Z['Coude (arrière)'] = DL_Z['Coude']; DL_Z['Trapèzes'] = DL_Z['Nuque'];
var DL_GEN = {al: 'douleur la nuit, gonflement, fourmis ou perte de force', v: 'por pou tir lev eti mas iso bou', o: {}, L: [
  ['Muscle', 'Une zone large, quand tu contractes ou étires.', 'f.lar3 f.rai2 m.eti2 m.iso2 m.mas1 q.apr2 b.bou2 q.cps1', []],
  ['Tendon', 'Un point près de l\'os. Mieux une fois chaud.', 'f.pts3 q.deb3 q.mat1 m.iso1 b.bou2 m.por1', []],
  ['Articulation ou os', 'Un point précis, au mouvement ou à l\'appui.', 'f.pts2 f.blo3 f.gon3 q.nui2 q.rep2 f.pin2', []],
  ['Nerf', 'Fourmis, brûlure ou décharge.', 'f.ele4 f.bru2', []]]};
// Ce qui demande un avis. Ses cases et ses mots comptent ; « pas gonflé », « rien la nuit » ne comptent pas.
var DL_AL = {cla: 'Un claquement : médecin, sous 48 h.', gon: 'Ça gonfle : médecin, cette semaine.', nui: 'Mal la nuit : médecin, cette semaine.', rep: 'Mal au repos : médecin, cette semaine.', ele: 'Fourmis ou décharge : médecin, vite.', blo: 'Ça se bloque : médecin, cette semaine.', lac: 'Ça lâche : médecin, cette semaine.', ble: 'Un bleu : médecin, sous 48 h.'};
function dlId(l) { return painZone(l).replace(/ [DG]$/, ''); }
function dlZ(l) { return DL_Z[dlId(l)] || DL_GEN; }
function dlHit(t, re) { for (const m of t.matchAll(new RegExp(re.source, 'gi'))) if (!/(^|[^\p{L}])(pas|plus|rien|aucune?|sans|ni|jamais)[^.,;!?\n]{0,14}$/iu.test(t.slice(0, m.index))) return true; return false; }
/* Ses mots : phrase par phrase, puis morceau par morceau. « J'ai mal en squat et en fente, mais quand je marche ça va. » :
   squat et fente = mal, marcher = rien. Un morceau sans avis prend celui du morceau d'à côté. */
function dlPol(s) {
  if (/(?:pas|jamais) (?:du|de) bien|impossible|(?:peux|arrive|sais) (?:plus|pas)|plus mal (?![^.]{0,25}(?:[ée]chauff|chaud))(?:quand|en|si|dans)|encore plus mal/i.test(s)) return 'm';
  if (/du bien|soulag|\bmieux|calm|d[ée]tend(?!s? la)|plus mal[^.]{0,25}(?:[ée]chauff|chaud)|(?:c'est|a) fini|s'arr[êe]te|moins (?:mal|de douleur|douloureu)|(?:[çc]a|qui|douleur) (?:passe(?! (?:cr[èe]me|bien|tout|nickel|sans|tranquille))|part\b|dispara)/i.test(s)) return 'b';
  if (/pas (?:du tout |trop |vraiment )?(?:de |d')?(?:mal|douleur|g[êe]n)|plus (?:mal|de douleur)|aucune? (?:mal|douleur|g[êe]ne|souci)|sans souci|pas de souci|passe (?:cr[èe]me|bien|tranquille|nickel)|\brien\b|sans (?:mal|douleur|g[êe]ne|probl)|[çc]a va\b|aucun probl|pas de probl|nickel|\bok\b/i.test(s)) return 'r';
  return /\bmal\b|doul|piqu|\btire|pinc|br[ûu]l|g[êe]n|lance\b|aigu|craqu|bloqu|sens\b|ressens|r[ée]veill|sensible|horrible|atroce|enfer\b|insupport|d[ée]sagr[ée]able|gal[èe]re/i.test(s) ? 'm' : '';
}
function dlParse(t, zone) {
  const M = {}, C = {}; t = String(t || '').replace(/[’`]/g, '\''); if (!t.trim()) return {M, C}; let last = 'm';
  for (let ph of t.replace(/\b(mais|par contre|alors que|en revanche|sauf|sinon|et (?=(?:quand|si|en|au|pour|d[èe]s)\b))/gi, '. $1').split(/[.;!?\n]+/)) { if (!ph.trim()) continue;
    const S2 = ph.split(/,|\bet\b|\bpuis\b|\bou\b/i), P2 = S2.map(x => dlPol(x) || (/\bnon(?! plus)\s*$/i.test(x) ? last === 'm' ? 'r' : 'm' : '')), first = P2.find(Boolean), flip = /^\s*(?:sauf|sinon)/i.test(ph);
    let cur = first || (flip ? (last === 'm' ? 'r' : 'm') : last);
    S2.forEach((s, i) => { cur = P2[i] || cur; for (const id in DL_M) if (DL_M[id][1].test(s)) { if (id === 'mtr' && /descen/i.test(s) || id === 'esc' && /\bmont/i.test(s) && !/descen/i.test(s)) continue; if (id === 'acc' && M.dem && /demi|partiel/i.test(s)) continue; M[id] = M[id] === 'm' && cur !== 'm' ? 'm' : cur; } }); last = cur;
  }
  for (const [g, L] of [['q', DL_Q], ['f', DL_F], ['o', zone.o || {}]]) for (const id in L) if (dlHit(t, L[id][1])) C[g + '.' + id] = 1;
  if (C['o.iba']) delete C['o.int']; if (C['q.deb'] && /une fois chaud/i.test(t)) M.bou ||= 'b';
  return {M, C};
}
// Les jours où cette zone a fait mal, même s'il a précisé le muscle entre-temps : le plus récent d'abord.
function dlDays(l, n) {
  const id = painZone(l), out = []; for (let i = 0; i < n; i++) { const k = addDays(TODAY, -i), P = pains(k) || {}, D = {...(S.manual?.[k] || {}), pains: P}, G = Object.keys(P).filter(z => z === l || painZone(z) === id).flatMap(z => painLogOf(z, D)).sort((a, b) => (a[0] || '') < (b[0] || '') ? -1 : 1); if (G.some(x => +x[1] > 0)) out.push({k, G, v: Math.max(...G.map(x => +x[1]))}); }
  return out;
}
function dlDay(x, info) { const h = t => esc(tfr(t).replace(/^0(?=\d)/, '')); return `<li><b>${esc(cap(fmtShort(x.k)))}</b>${info ? ' · ' + esc(info) : ''}${x.G.map(([t, n, w]) => `<span class="dlg">${t ? h(t) + ' · ' : ''}<b>${n}/10</b>${w ? `<q>${esc(w)}</q>` : ''}</span>`).join('')}</li>`; }
// Son explication la plus récente pour cette zone (3 semaines), avec ce que l'appli lit dans ses mots. Ce qu'il touche passe avant ce qu'elle lit.
function dlRaw(l) { const id = painZone(l); for (let i = 0; i < 21; i++) { const k = addDays(TODAY, -i), o = S.manual?.[k]?.painX; if (o?.[id]) return {k, x: o[id]}; } return null; }
var DL_C = {};
function dlX(l) {
  const id = painZone(l), T0 = performance.now(); if (DL_C[id] && T0 - DL_C[id].at < 150) return DL_C[id].v;
  // Les notes qu'il écrit sous chaque chiffre comptent aussi (5 jours) ; son explication passe avant elles.
  const r = dlRaw(l), no = dlDays(l, 5).reverse().flatMap(d => d.G.map(g => g[2]).filter(Boolean)).join('. '); if (!r && !no) { DL_C[id] = {key: '', v: null, at: T0}; return null; }
  const x = r?.x || {}, key = no + JSON.stringify(x); if (DL_C[id]?.key === key) { DL_C[id].at = T0; return DL_C[id].v; }
  const Z = dlZ(l), N = dlParse(no, Z), B = dlParse(x.t, Z), A = {M: {...N.M, ...B.M}, C: {...N.C, ...B.C}}, M = {...A.M, ...(x.m || {})}, C = {...A.C, ...(x.c || {})}; for (const k in M) if (!M[k]) delete M[k]; for (const k in C) if (!C[k]) delete C[k];
  // Le bilan de Claude complète ; un mouvement qu'il a noté « mal » le reste.
  const E = {...M}; for (const k of x.cl?.mal || []) E[k] = 'm'; for (const k of x.cl?.ok || []) if (!E[k]) E[k] = 'r';
  const v = {k: r?.k || TODAY, t: x.t || '', M, C, E, cl: x.cl || null, n: Object.keys(M).length + Object.keys(C).length, auto: A}; DL_C[id] = {key, v, at: T0}; return v;
}
async function dlPut(l, f) {
  const id = painZone(l), r = dlRaw(l), x = structuredClone(r?.x || {}); f(x); DL_C = {}; x.at = new Date().toISOString();
  const m = {...(S.manual[TODAY] || {}), date: TODAY}; m.painX = {...(m.painX || {}), [id]: x}; m.updatedAt = new Date().toISOString(); S.manual[TODAY] = m; clearTimeout(DL.to); DL.to = setTimeout(dlSave, 500);
}
async function dlSave() { clearTimeout(DL.to); DL.to = 0; if (S.manual[TODAY]?.painX) await dbSet('manual/' + TODAY, S.manual[TODAY]); }
function dlW(s) { return s.split(' ').map(p => { const m = /^(\w)\.(\w+?)(-?[\d.]+)$/.exec(p); return [m[1], m[2], +m[3]]; }); }
function dlName(g, id, l) { return g === 'o' ? dlZ(l).o?.[id]?.[0] : g === 'q' ? DL_Q[id]?.[0] : g === 'f' ? DL_F[id]?.[0] : DL_M[id]?.[0]; }
function dlRead(l) {
  const D = dlDays(l, 14), side = (/ [DG]$/.exec(l) || [''])[0], st = l.slice(0, l.length - side.length), Z = dlZ(l), X = dlX(l) || {M: {}, C: {}, E: {}, n: 0}, v = D[0]?.G.at(-1)[1] ?? 0;
  const H = Z.L.map(([n, s, w, S2], i) => { let p = 0; const pour = [], contre = [], W = dlW(w), seen = new Set();
    for (const [g, id, k] of W) {
      if (g === 'm' || g === 'b') { const a = X.M[id], nm = DL_M[id][0]; if (!a) continue; if (g === 'm') { if (a === 'm') { p += k; (k > 0 ? pour : contre).push([nm + ' : mal', Math.abs(k)]); } else if (k >= 2) { p -= k * .7; contre.push([nm + (a === 'b' ? ' : fait du bien' : ' : rien'), k]); } } else if (a === 'b') { p += k; (k > 0 ? pour : contre).push([nm + ' : fait du bien', Math.abs(k)]); } else if (a === 'm' && k >= 2) { p -= k * .7; contre.push([nm + ' : mal', k]); } seen.add(id); }
      else if (X.C[g + '.' + id]) { p += k; (k > 0 ? pour : contre).push([dlName(g, id, l), Math.abs(k)]); }
      else if (g === 'o' && k >= 4 && Object.keys(X.C).some(c => c[0] === 'o')) { p -= 1.5; contre.push(['Pas à cet endroit', 1.5]); }
    }
    if (S2.includes(st)) { p += 3; pour.push([st, 3]); }
    const u = L2 => [...new Set(L2.sort((a, b) => b[1] - a[1]).map(x => x[0]))].slice(0, 4); return {n, s, p, pour: u(pour), contre: u(contre), W, i}; }).sort((a, b) => b.p - a.p || a.i - b.i);
  const A = Object.keys(DL_AL).filter(k => X.C['f.' + k] || X.C['q.' + k]).map(k => DL_AL[k]), up = D.length > 2 && D[2].k === addDays(D[0].k, -2) && D[0].v > D[1].v && D[1].v > D[2].v;
  if (X.C['f.ble'] && X.C['f.cla'] || X.C['q.cps'] && X.C['f.cla']) A.splice(0, 0, 'Un coup soudain avec un claquement : arrête la séance, médecin dans les 48 h.');
  if (v > 5) A.push('Plus de 5 sur 10 : arrête ce qui fait mal et montre-la à ton kiné ou à ton médecin.'); if (up) A.push('Elle monte depuis 3 jours : kiné ou médecin.');
  // La question qui départage : ce qui n'a pas de réponse et qui sépare le plus les deux premières pistes.
  let q = null; if (H[1] && H[0].p > 0) { const w = (h, g, id) => h.W.find(x => x[0] === g && x[1] === id)?.[2] || 0, c = [];
    for (const id in DL_M) if (!X.M[id]) { const a = Math.abs(w(H[0], 'm', id) - w(H[1], 'm', id)) + Math.abs(w(H[0], 'b', id) - w(H[1], 'b', id)) * .8; if (a >= 2) c.push([a, 'm', id]); }
    if (!Object.keys(X.C).some(k => k[0] === 'o')) { const a = Math.max(0, ...Object.keys(Z.o).map(id => Math.abs(w(H[0], 'o', id) - w(H[1], 'o', id)))); if (a >= 3) c.push([a + 1, 'o', '']); }
    q = c.sort((a, b) => b[0] - a[0])[0] || null; }
  return {D, H, A, v, X, q, al: Z.al, sure: H[0].p >= 6 && H[0].p - (H[1]?.p || 0) >= 2};
}

/* ---------- la page ---------- */
var DL = {l: '', v: '', txt: '', to: 0, paste: '', err: '', pas: false};
function dlRows() {
  const l = DL.l, X = dlX(l) || {M: {}, C: {}}, Z = dlZ(l), ids = [...new Set([...Z.v.split(' '), ...Object.keys(X.M)])];
  const chips = (g, L) => `<div class="dlc">${Object.keys(L).map(id => `<button type="button" class="chip" data-dlc="${g}.${id}" aria-pressed="${!!X.C[g + '.' + id]}">${esc(L[id][0])}</button>`).join('')}</div>`;
  return `${Object.keys(Z.o).length ? `<section class="card"><h3>Où exactement ?</h3>${chips('o', Z.o)}</section>` : ''}
    <section class="card"><h3>Les mouvements</h3>${ids.map(id => dlRow(id, X.M[id])).join('')}</section>
    <section class="card"><h3>Quand ?</h3>${chips('q', DL_Q)}<h3 style="margin-top:18px">Tu sens quoi ?</h3>${chips('f', DL_F)}</section>`;
}
function dlRow(id, a) { return `<div class="dlm"><span>${esc(DL_M[id][0])}</span><div class="dl3" role="group" aria-label="${esc(DL_M[id][0])}">${[['m', 'Mal'], ['r', 'Rien'], ['b', 'Bien']].map(([v, t]) => `<button type="button" data-dlm="${id}|${v}" aria-pressed="${a === v}">${t}</button>`).join('')}</div></div>`; }
function dlForm() {
  const X = dlX(DL.l);
  return `<div class="stack dlp"><section class="card"><h3>Explique avec tes mots</h3><textarea class="pnta" id="dl-t" rows="5" placeholder="Quel mouvement fait mal ? Quand ? Dans quelle position ? Qu'est-ce qui te fait du bien ?">${esc(X?.t || '')}</textarea></section>
    <div class="stack" id="dl-r">${dlRows()}</div>
    <button type="button" class="btn" data-dlsee style="width:100%">Voir ce que ça peut être</button></div>`;
}
function dlRes() {
  const l = DL.l, R = dlRead(l), T = R.H.filter(h => h.p >= Math.max(3, R.H[0].p * .3)).slice(0, 4), rest = R.H.filter(h => !T.includes(h)), X = R.X, cl = X.cl, E = X.E || {}, nm = a => Object.keys(E).filter(k => a.includes(E[k])).map(k => DL_M[k][0]);
  const faire = R.v > 5 ? '' : R.v >= 3 ? 'Allège seulement les mouvements notés « mal ». Plus forte demain matin : arrête-les.' : 'Tu peux continuer si elle reste à 2 ou moins, et si elle est calmée demain matin.';
  const miss = dlMiss(l).filter(k => k !== R.q?.[2]).slice(0, 6);
  const li = (t, L, c) => L.length ? `<p class="dlpc ${c}"><b>${t}</b><span>${L.map(x => `<i>${esc(x)}</i>`).join('')}</span></p>` : '';
  return `<div class="stack dlp">${R.A.length ? `<section class="card al"><h3>À montrer</h3>${R.A.map(x => `<p>${esc(x)}</p>`).join('')}</section>` : ''}
    ${cl ? `<section class="card"><h3>Le bilan de Claude</h3><p><b>${esc(cl.piste)}</b></p>${cl.cause ? `<p>${esc(cl.cause)}</p>` : ''}${cl.consigne ? `<p>${esc(cl.consigne)}</p>` : ''}</section>` : ''}
    <section class="card"><h3>Ce que ça peut être</h3>${T.length ? T.map((h, i) => `<div class="dli"><em>${i ? 'Possible' : R.sure ? 'Le plus probable' : 'En premier'}</em><b>${esc(h.n)}</b><span>${esc(h.s)}</span>${li('Pour', h.pour, '')}${li('Contre', h.contre, 'no')}</div>`).join('') : '<p>Il manque des réponses pour choisir une piste.</p>'}
      ${rest.length && T.length ? `<details class="dlx"><summary>Moins probable</summary>${rest.map(h => `<p><b>${esc(h.n)}</b>${h.contre.length ? ` · ${esc(h.contre[0])}` : ''}</p>`).join('')}</details>` : ''}</section>
    ${R.q ? `<section class="card"><h3>Pour départager</h3>${R.q[1] === 'm' ? dlRow(R.q[2]) : `<div class="dlc">${Object.keys(dlZ(l).o).map(id => `<button type="button" class="chip" data-dlc="o.${id}" aria-pressed="false">${esc(dlZ(l).o[id][0])}</button>`).join('')}</div>`}</section>` : ''}
    ${miss.length ? `<section class="card"><h3>Dans tes prochaines séances</h3><p>Dis ce que ça fait : seul ce qui fait mal sera changé.</p>${miss.map(k => dlRow(k)).join('')}</section>` : ''}
    <section class="card"><h3>À faire</h3>${faire ? `<p>${faire}</p>` : ''}${li('À éviter', nm('m'), 'no')}${li('Tu gardes', nm('rb'), '')}<p><span>Va consulter si :</span> <span>${esc(R.al)}</span></p>${R.v > 0 ? '<button type="button" class="btn ghost" data-dlad style="width:100%;margin-top:12px">Adapter mes séances</button>' : ''}</section>
    <section class="card"><h3>Trouver la cause</h3><p>Claude lit ton explication et tes séances, puis te pose ses questions.</p><button type="button" class="btn" data-dlgo style="width:100%;margin-top:12px">Approfondir avec Claude</button>
      <button type="button" class="btn ghost" data-dlpaste style="width:100%;margin-top:8px">Coller son bilan</button>${DL.pas ? `<textarea class="pnta" id="dl-p" rows="3" placeholder="Colle ici toute sa réponse" style="margin-top:8px">${esc(DL.paste)}</textarea>` : ''}${DL.err ? `<p class="pdz" role="alert">${esc(DL.err)}</p>` : ''}${DL.txt ? `<textarea class="pnta" rows="8" readonly style="margin-top:12px">${esc(DL.txt)}</textarea>` : ''}</section>
    <section class="card"><h3>Évolution</h3><ul class="pzd" style="margin:0">${R.D.map(d => dlDay(d)).join('')}</ul></section>
    <button type="button" class="btn ghost" data-dlback style="width:100%">Changer mon explication</button>
    <p class="small muted" style="margin:0 4px">Une piste, pas un diagnostic.</p></div>`;
}
function dlHtml() { return DL.v === 'res' ? dlRes() : dlForm(); }
// Ce qu'il a expliqué, en clair, pour les textes envoyés à Claude.
function dlSay(l, pre = '- ') {
  const X = dlX(l); if (!X || !X.n && !X.t) return ''; const by = a => Object.keys(X.M).filter(k => X.M[k] === a).map(k => DL_M[k][0].toLowerCase()).join(', '), c = g => Object.keys(X.C).filter(k => k[0] === g).map(k => dlName(g, k.slice(2), l)?.toLowerCase()).filter(Boolean).join(', ');
  return [X.t && `Ses mots : « ${X.t.replace(/\s+/g, ' ').trim()} »`, c('o') && `Endroit : ${c('o')}`, by('m') && `Fait mal : ${by('m')}`, by('r') && `Ne fait rien : ${by('r')}`, by('b') && `Fait du bien : ${by('b')}`, c('q') && `Quand : ${c('q')}`, c('f') && `Sensation : ${c('f')}`, X.cl && `Bilan déjà fait avec toi le ${X.cl.d} : ${X.cl.piste}. ${X.cl.consigne || ''}`].filter(Boolean).map(x => pre + x).join('\n');
}
var DL_SK = 'S\'il n\'est pas disponible ici (téléphone), ne t\'arrête pas et n\'en parle pas : tout ce qu\'il faut est dans ce texte.';
// La même phrase pour les textes qui demandent plusieurs skills, ou un autre.
var DL_SK2 = 'Si un skill n\'est pas disponible ici (téléphone), ne t\'arrête pas et n\'en parle pas : suis ce texte.';
function dlText(l) {
  const R = dlRead(l), s = (f, d = '') => { try { return f() || d; } catch (e) { return d; } }, D = dlDays(l, 30);
  const L = s(() => logs().filter(x => x.date >= addDays(TODAY, -10)).map(x => `- ${x.date} : ${x.name}, ${x.min} min, RPE ${x.rpe}${x.sprintM ? `, ${x.sprintM} m de sprint` : ''} : ${(x.items || []).slice(0, 9).map(i => exOf(i.ex).n).join(', ')}`).join('\n'), 'rien'), N = [...Array(7)].map((_, i) => addDays(TODAY, i)).map(k => `- ${k} : ${['track', 'gym'].map(q => s(() => { const p = planForK(k, q); return p && `${p.name} (${(p.items || []).slice(0, 9).map(i => exOf(i.ex).n).join(', ')})`; })).filter(Boolean).join(' + ') || 'pas de séance'}`).join('\n');
  const oth = [...new Set([0, 1, 2].flatMap(i => Object.entries(pains(addDays(TODAY, -i)) || {}).filter(([z, v]) => +v > 0 && painZone(z) !== painZone(l)).map(([z, v]) => `${painTxt(z)} ${v}/10`)))].join(', ');
  return `Utilise le skill « recup-kine » (kiné et médecin du sport, fiche « diagnostic »). ${DL_SK}
Je suis sprinteur (60 / 100 m) et coach de musculation. J'ai mal et je veux trouver la cause. Français simple, phrases courtes, tableaux.
Nous sommes le ${TODAY}, il est ${new Date().toTimeString().slice(0, 5)}.

MA DOULEUR : ${painTxt(l)}, ${R.v}/10
${dlSay(l) || '- Pas encore expliquée : commence par me demander quel mouvement fait mal, quand, et ce qui fait du bien.'}

SON ÉVOLUTION
${D.map(d => d.G.map(([t, n, w]) => `- ${d.k}${t ? ' à ' + t : ''} : ${n}/10${w ? ` — « ${w} »` : ''}`).join('\n')).join('\n')}${oth ? `\nAussi ces 3 derniers jours : ${oth}.` : ''}

LES PISTES DE L'APPLI (à vérifier, pas à croire)
${R.H.filter(h => h.p > 0).slice(0, 4).map((h, i) => `${i + 1}. ${h.n}${h.pour.length ? `. Pour : ${h.pour.join(', ')}` : ''}${h.contre.length ? `. Contre : ${h.contre.join(', ')}` : ''}`).join('\n') || 'Aucune pour l\'instant.'}
${S.profile?.injury ? `\nMES ANTÉCÉDENTS\n${S.profile.injury}\n` : ''}
MES SÉANCES DES 10 DERNIERS JOURS
${L}

MES 7 PROCHAINS JOURS
${N}

TA MÉTHODE, DANS CET ORDRE
1. Signes d'alerte d'abord : nuit, repos, gonflement, blocage, fourmis, perte de force, claquement, fièvre. S'il y en a un : qui voir, et quand.
2. Pose-moi tes questions UNE PAR UNE, 6 au plus, celles qui départagent le mieux. Ce qui fait du bien ou ne fait rien compte autant que ce qui fait mal.
3. Propose 1 à 3 gestes simples et sans risque à faire maintenant, avec ce que chaque résultat veut dire. Jamais un geste qui dépasse 3/10.
4. Classe les pistes : pour, contre, et ce qui manque pour être sûr. Pense aussi à une douleur qui vient d'ailleurs (dos, hanche). Donne un niveau de confiance honnête : tu ne m'as pas examiné.
5. Cherche la CAUSE plus haut que la douleur : ce qui a changé dans ma charge, mes chaussures ou mes exercices ces 2 à 4 semaines, un muscle faible ou raide, un geste technique.
6. Ce que je garde, ce que j'allège, ce que j'arrête, mouvement par mouvement. Jamais « pas de jambes » si un seul angle fait mal. Puis le signe qui permet de reprendre, et quand consulter.
7. Quand tu as fini (pas avant mes réponses), termine par ce bloc, que je recolle dans mon appli :
\`\`\`json
{"tnr":"douleur","zone":"${painZone(l)}","piste":"la plus probable, 8 mots au plus","cause":"pourquoi, 20 mots au plus","consigne":"quoi faire, 25 mots au plus","mal":["mouvements à éviter"],"ok":["mouvements permis"]}
\`\`\`
"mal" et "ok" prennent seulement ces codes : ${Object.entries(DL_M).map(([k, v]) => `${k} = ${v[0].toLowerCase()}`).join(' ; ')}.`;
}
function dlTake(t) {
  DL.err = ''; let j = null; for (const m of [...String(t).matchAll(/\{[^{}]*"tnr"\s*:\s*"douleur"[^{}]*\}/g)].reverse()) { try { j = JSON.parse(m[0].replace(/[“”]/g, '"')); break; } catch (e) { /* suivant */ } }
  if (/^\s*Utilise le skill/.test(t)) { DL.err = 'Ça, c\'est ta question, pas sa réponse. Copie la réponse de Claude.'; return false; }
  if (!j || !j.piste) { DL.err = 'Il manque le bloc de la fin. Demande à Claude : « donne-moi le bloc pour l\'appli ».'; return false; }
  if (j.zone && j.zone !== painZone(DL.l)) { DL.err = 'Ce bilan parle d\'une autre zone.'; return false; }
  const s = (x, n) => String(x || '').replace(/\s+/g, ' ').trim().slice(0, n), c = a => (Array.isArray(a) ? a : []).filter(x => Object.hasOwn(DL_M, x));
  dlPut(DL.l, x => { x.cl = {d: TODAY, piste: s(j.piste, 90), cause: s(j.cause, 200), consigne: s(j.consigne, 240), mal: c(j.mal), ok: c(j.ok).filter(x => !c(j.mal).includes(x))}; }); return true;
}

/* ---------- l'adaptation, mouvement par mouvement ----------
   Ce que demande un exercice. Sert à garder ce qui ne fait pas mal, et à remplacer seulement le geste qui fait mal. */
var DL_MV = {};
function dlMv(id) {
  if (DL_MV[id]) return DL_MV[id]; const e = exOf(id), n = (e.n || '').toLowerCase(), c = e.cat || '', T = new Set(), a = (re, ...x) => { if (re.test(n)) x.forEach(y => T.add(y)); };
  const one = /une jambe|un pied|b-stance|pistol/.test(n), bar = /Barre|Smith/.test(e.eq || '');
  if (e.t === 'track') {
    if (c === 'Accélération') T.add('dep'); else if (c === 'Résistance') { T.add('dep'); a(/escalier/, 'mtr'); a(/c[ôo]te/, 'mtr'); } else if (c === 'Vitesse max' || c === 'Endurance de vitesse') { T.add('vit'); a(/virage/, 'vir'); a(/descente/, 'esc'); } else if (c === 'Tempo' || c === 'Technique') { T.add('foo'); a(/virage/, 'vir'); } else if (c === 'Haies') { T.add('vit'); T.add('mon'); T.add('sau'); } else { a(/skip|genoux|hip switch|cycle|fast leg|mur/, 'mon'); a(/skip|ankling|pieds rapides/, 'sau'); a(/lignes droites|lattes|run|dribble|fast leg/, 'foo'); a(/talons-fesses/, 'pli'); a(/fente/, 'fen'); }
  } else if (c === 'Pliométrie') { if (/lancer|passe|wall ball/.test(n)) { a(/rotatif/, 'rot'); a(/arri[èe]re|par-dessus/, 'cam'); a(/wall ball/, 'acc'); a(/cuill[èe]re|vertical/, 'dem'); a(/poitrine/, 'pou'); a(/sol/, 'lev'); } else if (/pompe/.test(n)) T.add('pou'); else { T.add('sau'); if (one || /altern|triple/.test(n)) T.add('clo'); a(/fente/, 'fen'); a(/skip/, 'mon'); } }
  else if (c === 'Haltérophilie') { T.add('pen'); T.add('por'); a(/saut[ée]/, 'sau'); a(/^(?!.*(?:tirage|hauss|muscl)).*(?:[ée]paul|arrach|jet[ée]|snatch)/, 'dem', 'sau'); a(/arrach|jet[ée]|push|pouss|snatch/, 'lev'); a(/fendu/, 'fen'); if (/^(?:[ée]paul[ée]|arrach[ée])(?! debout| suspendu| muscl)/.test(n)) T.add('acc'); }
  else {
    if (/squat|presse|hack/.test(n) && !/mollet|landmine et|pallof/.test(n)) { if (/bulgare/.test(n)) T.add('fen'); else T.add(/partiel|demi|box|mur|espagnol|isom|anderson|contre/.test(n) ? 'dem' : 'acc'); if (bar) T.add('por'); if (one) T.add('uni'); }
    a(/fente|bulgare|patineur|cosaque/, 'fen'); a(/cosaque|lat[ée]rale/, 'eca'); a(/mont[ée]e sur banc|step-up/, 'mtr', 'uni'); a(/step-down|descente de step/, 'esc', 'uni'); a(/chaise contre/, 'dem'); a(/sissy|nordic invers/, 'acc', 'ten');
    a(/leg extension/, 'ten'); a(/leg curl|nordic hamstring|razor|glute-ham|pont ischios/, 'pli'); a(/soulev[ée]|good morning|swing|tirage entre|pneu|tirage isom/, 'pen', 'por'); a(/tra[îi]neau/, 'dep'); a(/swing|hip thrust|pont|kickback|extension de hanche|multi-hanche, extension|ruade|fessier au c/, 'pon'); a(/lombaire|reverse hyper|superman|ghd|glute-ham/, 'cam');
    a(/mollet|sol[ée]aire|pointe des pieds(?<!relev[ée]s? de pointe des pieds)/, 'poi'); a(/relev[ée]s? de pointe|tibial ant|sur les talons/, 'rel'); a(/adducteurs|copenhague|serr[ée]s/, 'ser'); a(/abduct|coquillage|crabe|fire hydrant/, 'eca'); a(/mont[ée]es? de genou|psoas|fl[ée]chisseurs? de hanche|multi-hanche, flexion|relev[ée]s? de (?:jambes|genoux)|marche du soldat|grimpeur/, 'mon'); a(/sur une jambe|[ée]quilibre|proprio|avion/, 'uni');
    a(/rotation(?! externe)|russe|b[ûu]cheron|essuie|diagonal/, 'rot'); a(/crunch|relev[ée]s? (?:de buste|en v)/, 'pen'); a(/roulette|dragon|creux/, 'cam'); a(/fermier|valise/, 'por', 'pre');
    if (c === 'Haut du corps' || /landmine|push|thruster/.test(n)) { a(/militaire|[ée]paules(?! haut)|arnold|[ée]l[ée]vation|z press|menton|au-dessus|pique|landmine|push|thruster|cubain/, 'lev'); a(/d[ée]velopp|pompe|dips|[ée]cart|pec deck|jm press/, 'pou'); a(/traction|tirage|rowing|pull-over|oiseau|face pull/, 'tir'); a(/curl|triceps|barre au front/, 'cde'); a(/poignet|pince|suspension/, 'pre'); }
    if (c === 'Cardio') { a(/tapis/, 'foo'); a(/corde [àa] sauter|burpee|jumping/, 'sau'); a(/escalier/, 'mtr'); a(/tra[îi]neau/, 'dep'); a(/v[ée]lo|elliptique/, 'vel'); a(/rameur/, 'pen', 'tir', 'pli'); a(/thruster|wall ball/, 'acc'); }
  }
  return DL_MV[id] = [...T];
}
// Ce qui n'a pas de réponse prend celle du geste le plus proche : une fente comme un squat profond, une jambe comme deux.
var DL_NEAR = {fen: ['acc', 'dem'], acc: ['dem'], clo: ['sau'], uni: ['fen'], dem: [], vit: [], dep: [], vir: ['vit']};
// Si le plus dur ne fait rien, le plus facile non plus : courir à fond vaut pour courir doucement.
var DL_EASY = {foo: ['vit'], dem: ['acc'], sau: ['clo'], mar: ['foo', 'vit'], mtr: ['acc']};
// Un exercice et une douleur. null : elle n'est pas assez expliquée, la règle générale s'applique. {mv} : ce geste fait mal. {keep} : il reste.
function dlEx(id, pn) { return dlTags(dlMv(id), pn); }
function dlTags(T, pn) {
  if (!T.length || pn.v > 5) return null; const X = dlX(pn.l); if (!X) return null; const E = X.E, P3 = /dos|[ÉEée]paule|Nuque|Sacrum|Colonne|Trap|Coude|bras|main/.test(dlId(pn.l)); T = T.filter(t => t !== 'por' || P3); if (!T.length) return null; const mal = Object.keys(E).filter(k => E[k] === 'm' && !['mas', 'eti', 'ass', 'cou', 'dbt', 'tou', 'res', 'bou', 'iso'].includes(k));
  if (!mal.length || Object.keys(DL_AL).some(k => X.C['f.' + k] || X.C['q.' + k]) && !X.cl) return null;
  for (const t of T) if (E[t] === 'm') return {mv: DL_M[t][0], t};
  for (const t of T) if (!E[t]) { const k = (DL_NEAR[t] || []).find(y => E[y]); if (k && E[k] === 'm') return {mv: DL_M[k][0], t: k}; }
  // Tout ce qu'il demande a une réponse sans douleur : il reste. Une question sans réponse : prudence, et la page la lui pose (dlMiss).
  const ok = t => E[t] || t === 'uni' || (DL_EASY[t] || []).some(y => E[y] === 'r' || E[y] === 'b'); return T.some(t => t !== 'uni' && ok(t)) && T.every(ok) ? {keep: true} : null;
}
// Les mouvements de ses 7 prochains jours qui chargent la zone et dont il n'a rien dit : la réponse évite d'adapter au hasard.
function dlMiss(l) {
  const X = dlX(l), N = new Map(), ks = painNow().filter(p => painZone(p.l) === painZone(l)).flatMap(p => p.ks); if (!X || !ks.length) return [];
  for (let i = 0; i < 7; i++) for (const q of ['track', 'gym']) { let p = null; try { p = planForK(addDays(TODAY, i), q); } catch (e) { /* pas de plan */ } for (const it of p?.items || []) { if (it.ex === 'warmup' || exOf(it.ex).t === 'test') continue; const c = musCoef(it.ex); if (ks.some(k => (c[k] || 0) >= .5)) for (const t of dlMv(it.ex)) if (!X.E[t] && t !== 'por' && t !== 'uni' && !(DL_EASY[t] || []).some(y => X.E[y] && X.E[y] !== 'm')) N.set(t, (N.get(t) || 0) + 1); } }
  return [...N].sort((a, b) => b[1] - a[1]).map(x => x[0]);
}
// Pour le remplaçant : les douleurs expliquées bloquent des gestes, les autres bloquent des muscles.
function dlSplit(ks) { const P2 = painNow(), ex = P2.filter(p => dlTags(['acc', 'sau', 'vit'], p)); return ex.length && ks.every(k => ex.some(p => p.ks.includes(k))) ? {bad: id => id === 'warmup' || id.startsWith('db_') || exOf(id).gen || ex.some(p => { const d = dlEx(id, p), c = musCoef(id); return d ? d.mv : p.ks.some(k => (c[k] || 0) >= .25); }), ks: P2.filter(p => !ex.includes(p)).flatMap(p => p.ks)} : null; }

/* ---------- les gestes ---------- */
async function dlOpen(l) {
  let back = null; if (S.sheet?.kind === 'note') { const m = S.qm, k = S.sheet.arg; draft._pe = null; await noteFlush(); closeSheet(); back = () => { if (S.sheet || P.stack.length) return; draft = {}; S.qmForce = m; S.noteEdit = true; openSheet('note', k); }; }
  const X = dlX(l); Object.assign(DL, {l, v: X?.n ? 'res' : '', txt: '', err: '', paste: '', pas: false}); openPane({title: cap(painTxt(l)), key: 'dl', side: true, render: dlHtml, onClose: () => { if (DL.to) dlSave(); if (back) setTimeout(back, 60); }});
}
function dlTop() { requestAnimationFrame(() => { let e = document.querySelector('.dlp'); while (e && e !== document.body) { if (e.scrollTop) e.scrollTop = 0; e = e.parentElement; } }); }
document.addEventListener('input', e => {
  if (e.target.id === 'dl-p') { DL.paste = e.target.value; if (/"tnr"/.test(DL.paste) && dlTake(DL.paste)) { DL.pas = false; DL.paste = ''; paneRender(); dlTop(); } return; }
  if (e.target.id !== 'dl-t') return; const t = e.target.value; clearTimeout(DL.tt); DL.tt = setTimeout(() => { dlPut(DL.l, x => { x.t = t; }); const r = document.getElementById('dl-r'); if (r) r.innerHTML = dlRows(); }, 350);
});
document.addEventListener('click', async e => {
  const at = q => e.target.closest?.(q); let b; const hap = () => { try { oneHap(6); } catch (er) { /* rien */ } }, show = () => { if (DL.v === 'res') paneRender(); else { const r = document.getElementById('dl-r'); if (r) r.innerHTML = dlRows(); } };
  if ((b = at('[data-dlz]'))) { e.preventDefault(); e.stopImmediatePropagation(); hap(); dlOpen(b.dataset.dlz); return; }
  if ((b = at('[data-dlm]'))) { hap(); const [id, v] = b.dataset.dlm.split('|'), now = dlX(DL.l)?.M[id]; dlPut(DL.l, x => { x.m = {...(x.m || {}), [id]: now === v ? '' : v}; }); show(); return; }
  if ((b = at('[data-dlc]'))) { hap(); const id = b.dataset.dlc, on = dlX(DL.l)?.C[id]; dlPut(DL.l, x => { x.c = {...(x.c || {}), [id]: on ? 0 : 1}; }); show(); return; }
  if (at('[data-dlsee]')) { const t = document.getElementById('dl-t'); clearTimeout(DL.tt); dlPut(DL.l, x => { x.t = t ? t.value : x.t; }); if (!dlX(DL.l)?.n) { toast('Dis au moins un mouvement qui fait mal', 3000); t?.focus(); return; } DL.v = 'res'; paneRender(); dlTop(); return; }
  if (at('[data-dlback]')) { DL.v = ''; paneRender(); dlTop(); return; }
  if (at('[data-dlad]')) { const l = DL.l, v = dlRead(l).v, z = Object.keys(pains(TODAY)).find(x => painZone(x) === painZone(l)) || l; await dlSave(); closePane(); setTimeout(() => pointPain([{z, v, c: painCov(z)}]), 320); return; }
  if (at('[data-dlpaste]')) { let t = ''; try { t = await navigator.clipboard.readText(); } catch (er) { /* collé à la main */ } if (t.trim() && dlTake(t)) { DL.pas = false; toast('Bilan rangé : tes séances en tiennent compte', 3000); paneRender(); dlTop(); } else { DL.pas = true; if (!t.trim()) DL.err = ''; paneRender(); } return; }
  if (at('[data-dlgo]')) { const t = dlText(DL.l); try { await navigator.clipboard.writeText(t); toast('Copié : colle-le dans Claude', 3500); setTimeout(aiOpenClaude, 700); } catch (er) { DL.txt = t; paneRender(); toast('Copie bloquée : sélectionne le texte et copie-le', 3500); } }
}, true);
