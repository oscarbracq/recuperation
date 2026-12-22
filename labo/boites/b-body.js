/* Données du corps et des signes de maladie, reprises telles quelles de TNR Athletics (mêmes noms de douleur, mêmes zones). */
const BODY = {
  front: [
    ['tete', 'Tête et mâchoire', 0, 36, 19, 20, ['Masséter', 'Temporal'], ['Mâchoire (ATM)']],
    ['cou-av', 'Cou (avant)', 0, 61, 10, 8, ['Sterno-cléido-mastoïdien', 'Scalènes', 'Muscles profonds du cou'], ['Rachis cervical']],
    ['thorax', 'Poitrine', 19, 100, 19, 15, ['Grand pectoral', 'Petit pectoral', 'Dentelé antérieur', 'Intercostaux'], ['Sternum', 'Côtes', 'Sterno-claviculaire']],
    ['abdo', 'Abdomen', 0, 150, 24, 24, ['Grand droit', 'Obliques', 'Transverse'], ['Côtes basses']],
    ['epaule', 'Épaule', 41, 84, 12, 12, ['Deltoïde antérieur', 'Deltoïde moyen', 'Sus-épineux', 'Long biceps (tendon)', 'Sous-scapulaire'], ['Gléno-humérale', 'Acromio-claviculaire', 'Clavicule']],
    ['bras', 'Bras', 45, 120, 10, 20, ['Biceps', 'Brachial', 'Coraco-brachial'], ['Humérus']],
    ['coude', 'Coude', 48, 150, 9, 9, ['Épicondyliens (latéral)', 'Épitrochléens (médial)', 'Biceps (tendon distal)'], ['Coude', 'Tête radiale']],
    ['avbras', 'Avant-bras', 50, 178, 8, 18, ['Fléchisseurs du poignet', 'Extenseurs du poignet', 'Brachio-radial'], ['Radius', 'Ulna']],
    ['main', 'Poignet et main', 53, 212, 9, 12, ['Tendons des fléchisseurs', 'Thénar (pouce)', 'Muscles de la main'], ['Poignet', 'Scaphoïde', 'Doigts', 'Pouce']],
    ['hanche', 'Hanche (avant)', 24, 197, 13, 11, ['Psoas-iliaque', 'Droit fémoral (insertion)', 'Tenseur du fascia lata', 'Sartorius'], ['Coxo-fémorale', 'Labrum']],
    ['aine', 'Aine et pubis', 0, 214, 9, 9, ['Adducteurs (insertion)', 'Grand droit (insertion)'], ['Symphyse pubienne']],
    ['cuisse-av', 'Cuisse (avant)', 21, 242, 13, 25, ['Droit fémoral', 'Vaste latéral', 'Vaste médial', 'Vaste intermédiaire', 'Adducteurs', 'Bandelette ilio-tibiale'], ['Fémur']],
    ['genou', 'Genou (avant)', 21, 285, 11, 11, ['Tendon rotulien', 'Tendon quadricipital', 'Patte d\'oie'], ['Rotule', 'Ménisque médial', 'Ménisque latéral', 'LCA', 'LCM', 'LCL']],
    ['tibia', 'Jambe (avant)', 21, 322, 9, 23, ['Jambier antérieur', 'Extenseurs des orteils', 'Fibulaires'], ['Tibia (périoste)', 'Fibula']],
    ['cheville', 'Cheville', 21, 358, 9, 8, ['Tendons fibulaires', 'Tendon du jambier antérieur'], ['Tibio-talienne', 'Ligament latéral externe', 'Malléole médiale', 'Malléole latérale']],
    ['pied', 'Dessus du pied', 22, 377, 12, 7, ['Extenseurs des orteils', 'Pédieux'], ['Métatarses', 'Naviculaire', 'Hallux', 'Orteils']]
  ],
  back: [
    ['trapeze', 'Trapèzes', 16, 70, 12, 7, ['Trapèze supérieur', 'Élévateur de la scapula'], ['Acromio-claviculaire']],
    ['colonne', 'Colonne vertébrale', 0, 128, 5, 34, ['Érecteurs du rachis', 'Multifides'], ['Rachis thoracique', 'Rachis lombaire', 'Disque intervertébral']],
    ['nuque', 'Nuque', 0, 60, 11, 9, ['Trapèze supérieur', 'Élévateur de la scapula', 'Sous-occipitaux', 'Splénius'], ['Rachis cervical (C1-C7)', 'Facettes cervicales']],
    ['omoplate', 'Haut du dos', 21, 100, 19, 17, ['Trapèze moyen', 'Rhomboïdes', 'Infra-épineux', 'Petit rond', 'Grand rond'], ['Omoplate', 'Rachis thoracique', 'Côtes (arrière)']],
    ['dorsal', 'Grand dorsal', 27, 136, 11, 15, ['Grand dorsal', 'Dentelé postérieur'], ['Côtes (arrière)']],
    ['lombaire', 'Bas du dos', 10, 170, 13, 16, ['Érecteurs du rachis', 'Carré des lombes', 'Multifides', 'Fascia thoraco-lombaire'], ['Rachis lombaire (L1-L5)', 'Isthme (pars)', 'Disque intervertébral', 'Facettes lombaires']],
    ['epaule-ar', 'Épaule (arrière)', 41, 86, 12, 12, ['Deltoïde postérieur', 'Infra-épineux', 'Petit rond'], ['Gléno-humérale']],
    ['triceps', 'Bras (arrière)', 45, 122, 10, 20, ['Triceps', 'Tendon du triceps'], ['Humérus']],
    ['coude-ar', 'Coude (arrière)', 48, 150, 9, 9, ['Tendon du triceps', 'Anconé'], ['Olécrane', 'Coude']],
    ['sacrum', 'Sacrum', 0, 196, 9, 9, ['Fascia thoraco-lombaire'], ['Sacrum', 'Coccyx']],
    ['fessier', 'Fessier', 18, 208, 14, 13, ['Grand fessier', 'Moyen fessier', 'Petit fessier', 'Piriforme'], ['Sacro-iliaque', 'Ischion', 'Grand trochanter']],
    ['ischio', 'Cuisse (arrière)', 21, 248, 13, 25, ['Biceps fémoral', 'Semi-tendineux', 'Semi-membraneux', 'Ischios (insertion haute)', 'Grand adducteur'], ['Fémur']],
    ['poplite', 'Arrière du genou', 21, 285, 10, 10, ['Poplité', 'Tendons des ischios', 'Gastrocnémien (insertion)'], ['Ménisques (corne postérieure)', 'LCP']],
    ['mollet', 'Mollet', 21, 316, 11, 21, ['Gastrocnémien médial', 'Gastrocnémien latéral', 'Soléaire', 'Tibial postérieur'], ['Tibia', 'Fibula']],
    ['achille', 'Tendon d\'Achille', 21, 350, 7, 10, ['Tendon d\'Achille (corps)', 'Tendon d\'Achille (insertion)', 'Bourse rétro-calcanéenne'], ['Calcanéum (arrière)']],
    ['plante', 'Dessous du pied', 22, 377, 12, 7, ['Fascia plantaire', 'Muscles de la voûte', 'Court fléchisseur des orteils', 'Abducteur de l\'hallux'], ['Talon (calcanéum)', 'Têtes des métatarses', 'Sésamoïdes']]
  ]
};
const SIL_R = [[100, 6], [109, 8], [115, 17], [116, 30], [114, 41], [109, 50], [107, 57], [109, 63], [120, 67], [134, 71], [144, 77], [149, 89], [151, 106], [152, 124], [153, 142], [156, 162], [158, 182], [159, 197],
  [162, 206], [163, 218], [160, 228], [155, 231], [151, 223], [150, 211], [149, 200], [146, 179], [143, 159], [141, 146], [139, 127], [136, 109], [132, 99], [131, 114], [128, 138], [127, 154], [131, 172], [134, 192],
  [134, 214], [131, 240], [128, 262], [126, 280], [127, 293], [129, 308], [128, 327], [124, 346], [121, 361], [124, 372], [122, 381], [110, 383], [106, 378], [107, 362], [107, 341], [108, 320], [106, 300], [105, 283], [105, 262], [103, 236], [101, 214], [100, 211]];
function silPath() {
  const R = SIL_R, L = R.slice(1, -1).reverse().map(([x, y]) => [200 - x, y]), P = [...R, ...L];
  const n = P.length, at = i => P[(i + n) % n];
  let d = `M${P[0][0]},${P[0][1]}`;
  for (let i = 0; i < n; i++) { const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2); d += `C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)},${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)},${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0]},${p2[1]}`; }
  return d + 'Z';
}
const SIL = silPath();
const SICK = [['gorge', 'Mal de gorge', 'haut'], ['nez', 'Nez qui coule', 'haut'], ['toux', 'Toux sèche', 'poit'], ['fievre', 'Fièvre ou frissons', 'gen'], ['ventre', 'Ventre, digestion', 'dig'], ['tete', 'Mal de tête', 'haut'],
  ['nezb', 'Nez bouché', 'haut'], ['eternu', 'Éternuements', 'haut'], ['sinus', 'Sinus, pression au visage', 'haut'], ['yeux', 'Yeux qui piquent ou pleurent', 'haut'], ['oreille', "Mal d'oreille", 'haut'], ['voix', 'Voix enrouée', 'haut'], ['aphte', 'Aphtes', 'haut'], ['herpes', 'Bouton de fièvre (herpès)', 'haut'], ['gout', "Perte du goût ou de l'odorat", 'haut'],
  ['touxg', 'Toux grasse', 'poit'], ['poitrine', 'Poitrine serrée ou douloureuse', 'poit'], ['essouf', 'Essoufflé sans raison', 'poit'], ['siffle', 'Respiration sifflante', 'poit'],
  ['courb', 'Courbatures sans avoir forcé', 'gen'], ['fatg', 'Grande fatigue inhabituelle', 'gen'], ['sueurs', 'Sueurs la nuit', 'gen'], ['ggl', 'Ganglions gonflés (cou)', 'gen'], ['vertige', 'Vertiges, malaise', 'gen'], ['coeur', "Cœur qui s'emballe au repos", 'gen'],
  ['nausee', 'Nausées', 'dig'], ['vomi', 'Vomissements', 'dig'], ['diar', 'Diarrhée', 'dig'], ['appetit', "Plus d'appétit", 'dig'],
  ['urine', 'Brûlures en urinant', 'autre'], ['peau', 'Plaie ou peau infectée', 'autre'], ['allergie', 'Allergie (yeux, nez, peau)', 'autre']];
// v220 : plus de signes, et les 10 plus courants en premier (bulles du haut).
SICK.push(['gratte', 'Gorge qui gratte', 'haut'], ['dent', 'Mal de dents', 'haut'], ['saign', 'Saignement de nez', 'haut'], ['toussn', 'Toux la nuit', 'poit'],
  ['frisson', 'Frissons sans fièvre', 'gen'], ['nuque', 'Nuque raide', 'gen'], ['symnuit', 'Réveillé par les symptômes', 'gen'], ['soif', 'Soif inhabituelle', 'gen'],
  ['brulest', "Brûlures d'estomac", 'dig'], ['crampv', 'Crampes au ventre', 'dig'], ['constip', 'Constipation', 'dig'], ['ballon', 'Ventre gonflé', 'dig'],
  ['eruption', 'Plaques ou boutons sur la peau', 'autre'], ['oeil', 'Œil rouge ou collé', 'autre'], ['articul', 'Articulations gonflées sans choc', 'autre']);
const SICK_TOP = ['nez', 'nezb', 'gorge', 'toux', 'tete', 'eternu', 'fatg', 'courb', 'fievre', 'ventre'];
SICK.sort((a, b) => { const ia = SICK_TOP.indexOf(a[0]), ib = SICK_TOP.indexOf(b[0]); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });
const SICK_Z = [['haut', 'Au-dessus du cou'], ['poit', 'Poitrine'], ['gen', 'Tout le corps'], ['dig', 'Ventre'], ['autre', 'Autres']];
const PAIN_MUS = [[/ischio|biceps fémoral|semi-|cuisse \(arrière\)|grand adducteur|poplit/i, ['hams']], [/fessier|piriforme|sacro|ischion|trochanter/i, ['glutes', 'gmed', 'piri']],
  [/quadric|droit fémoral|vaste|cuisse \(avant\)|rotul|genou|bandelette/i, ['quads']], [/adducteur|aine|pubi/i, ['adduct']], [/psoas|hanche|sartorius|fascia lata/i, ['psoas']],
  [/mollet|gastroc|soléaire|achille|calcan/i, ['calves', 'soleus']], [/jambier|tibia|jambe \(avant\)/i, ['tib']], [/fibulaire|cheville|malléole/i, ['pero', 'calves']],
  [/pied|plantaire|voûte|hallux|métatars|orteil|talon|sésamo/i, ['foot', 'calves']], [/lombaire|érecteur|multifide|rachis|colonne|isthme|disque|carré des lombes|sacrum|bas du dos|dos$/i, ['erect', 'ql']],
  [/abdo|grand droit|oblique|transverse|côtes basses/i, ['abs', 'obl', 'transv']], [/pectoral|poitrine|sternum|côtes\b/i, ['pecs']], [/épaule|deltoïde|sus-épineux|infra-épineux|sous-scap|petit rond|gléno|acromio|clavicule/i, ['shoul', 'rotat']],
  [/trapèze|nuque|élévateur|cervical|splénius|occipit/i, ['traps']], [/rhomboïde|haut du dos|omoplate|grand rond|trapèze moyen/i, ['rhomb']], [/grand dorsal/i, ['lats']], [/dentelé/i, ['serr']],
  [/^biceps(?! fémoral)|bras\b|brachial/i, ['bi']], [/triceps|olécrane|anconé/i, ['tri']], [/avant-bras|poignet|coude|épicondy|épitrochl|main|doigt|pouce|radi|ulna/i, ['forearm']]];
