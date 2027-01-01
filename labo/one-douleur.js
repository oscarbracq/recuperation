/* ================= « Comprendre » une douleur (v275, 1er janvier 2027) =================
   Oscar : « pouvoir ajouter une note […] comment on a mal, pourquoi, quels sont les mouvements qui font mal, et que après on puisse envoyer ça à
   Claude […] que ça fasse un diagnostic par rapport à nos notes, et qu'on puisse approfondir avec Claude ».
   La page lit la zone, le muscle choisi et les mots de ses notes, et classe ce que ça peut être. C'est une piste : l'appli n'examine personne.
   Signes : Willy 2019 (JOSPT, rotule), Bunt 2018 (AAFP, genou), Martin 2024 (JOSPT, Achille), Askling (ischios), Doha 2015 (aine), Silbernagel 2007 (règle
   de la douleur). Chaque piste : [nom, ses signes, les mots qui y font penser, les muscles ou os du bonhomme]. */
var DL_Z = {
  'Genou (avant)': {al: 'genou gonflé, qui se bloque ou qui lâche', L: [
    ['Douleur autour de la rotule', 'Devant, sans point précis. Escalier, accroupi, longtemps assis.', /escalier|accroupi|squat|assis|descen|fente|autour de la rotule|derri[eè]re la rotule/i, ['Rotule']],
    ['Tendon rotulien', 'Un point précis juste sous la rotule. Sauts, départs, freinages.', /saut|bond|d[ée]part|frein|sous la rotule|impulsion/i, ['Tendon rotulien']],
    ['Tendon du quadriceps', 'Un point juste au-dessus de la rotule. Squat profond.', /au-dessus de la rotule|dessus de la rotule|squat profond/i, ['Tendon quadricipital']],
    ['Ménisque', 'Après une torsion, sur le côté du genou. Il gonfle ou se bloque.', /torsion|tourn|pivot|vrill|bloqu/i, ['Ménisque médial', 'Ménisque latéral']],
    ['Côté extérieur (bandelette)', 'Sur le côté extérieur, quand tu cours longtemps.', /ext[ée]rieur|dehors|footing|longtemps/i, ['LCL']],
    ['Côté intérieur (patte d\'oie)', 'À l\'intérieur, un peu sous le genou, en le pliant.', /int[ée]rieur|dedans/i, ['Patte d\'oie', 'LCM']]]},
  'Arrière du genou': {al: 'mollet gonflé, chaud ou rouge', L: [
    ['Tendons des ischios', 'Sur un bord, en pliant le genou ou en fin de foulée.', /pli|foul[ée]e|sprint|ischio/i, ['Tendons des ischios']],
    ['Attache du mollet ou poplité', 'Au milieu, en poussant ou en descente.', /pouss|descen|pointe/i, ['Poplité', 'Gastrocnémien (insertion)']],
    ['Ménisque (arrière)', 'Genou plié à fond, ou après une torsion.', /accroupi|torsion|fond|tourn/i, ['Ménisques (corne postérieure)']]]},
  'Jambe (avant)': {al: 'un point précis sur l\'os, la nuit, ou à cloche-pied', L: [
    ['Périostite', 'Bord intérieur du tibia, sur 5 cm ou plus. Surtout au début de la séance.', /d[ée]but|bord|[ée]chauff|long du tibia|p[ée]riost/i, ['Tibia (périoste)']],
    ['Os fatigué', 'Un seul point sur l\'os. Cloche-pied douloureux, puis mal au repos.', /point pr[ée]cis|un point|cloche|nuit|repos/i, ['Fibula']],
    ['Muscle de devant', 'À l\'extérieur du tibia, en levant le pied.', /ext[ée]rieur|lev|relev/i, ['Jambier antérieur', 'Extenseurs des orteils', 'Fibulaires']]]},
  'Mollet': {al: 'mollet gonflé, chaud ou rouge : urgences, le jour même', L: [
    ['Lésion du jumeau', 'Un coup soudain en poussant, jambe tendue.', /coup|soudain|d'un coup|pouss|d[ée]part|claqu/i, ['Gastrocnémien médial', 'Gastrocnémien latéral']],
    ['Soléaire', 'Plus profond. Il monte peu à peu, surtout genou plié.', /profond|peu [àa] peu|pli|progress/i, ['Soléaire', 'Tibial postérieur']],
    ['Courbature', 'Partout dans le muscle, un à trois jours après la séance.', /partout|courbat|raide|lendemain/i, []]]},
  'Tendon d\'Achille': {al: 'un claquement derrière le talon : urgences, le jour même', L: [
    ['Milieu du tendon', '2 à 6 cm au-dessus du talon. Raide le matin, mieux une fois chaud.', /matin|raide|chauff|r[ée]veil/i, ['Tendon d\'Achille (corps)']],
    ['Attache sur le talon', 'Sur l\'os du talon. Montée, chaussure dure.', /talon|chaussure|mont[ée]e|c[ôo]te/i, ['Tendon d\'Achille (insertion)', 'Bourse rétro-calcanéenne', 'Calcanéum (arrière)']]]},
  'Cuisse (arrière)': {al: 'un coup de couteau en plein sprint, un bleu, ou si tu boites : sous 48 h', L: [
    ['Lésion du muscle', 'Un point précis, venu d\'un coup pendant un sprint.', /coup|soudain|sprint|point|pince/i, ['Biceps fémoral', 'Semi-tendineux', 'Semi-membraneux']],
    ['Tendon sous la fesse', 'Tout en haut. Assis, ou jambe tendue en avant.', /assis|fesse|en haut|jambe tendue/i, ['Ischios (insertion haute)']],
    ['Courbature', 'Partout dans le muscle. Tu marches normalement.', /partout|courbat|raide|lendemain/i, []]]},
  'Cuisse (avant)': {al: 'un bleu, un creux dans le muscle, ou si tu boites', L: [
    ['Lésion du droit fémoral', 'Un point précis, au départ ou en montant le genou.', /coup|soudain|d[ée]part|mont|point/i, ['Droit fémoral']],
    ['Courbature', 'Partout dans le muscle, après squat, côtes ou sauts.', /partout|courbat|squat|c[ôo]te|lendemain/i, ['Vaste latéral', 'Vaste médial', 'Vaste intermédiaire']]]},
  'Aine et pubis': {al: 'douleur qui dure plus de deux semaines', L: [
    ['Adducteurs', 'En serrant les jambes, au départ ou en virage.', /serr|virage|d[ée]part|[ée]cart/i, ['Adducteurs (insertion)']],
    ['Pubis', 'Sur l\'os, au milieu. Abdominaux, toux.', /abdo|tou(x|ss)|milieu/i, ['Symphyse pubienne', 'Grand droit (insertion)']],
    ['Hanche', 'Au fond du pli, genou ramené vers la poitrine.', /pli|pinc|fond|genou/i, []]]},
  'Hanche (avant)': {al: 'mal la nuit, ou en posant le pied : arrête la course', L: [
    ['Psoas et muscles du pli', 'En montant le genou, ou jambe loin derrière.', /mont|genou|derri[eè]re|foul[ée]e/i, ['Psoas-iliaque', 'Droit fémoral (insertion)', 'Tenseur du fascia lata', 'Sartorius']],
    ['Articulation qui pince', 'Au fond du pli, squat profond ou longtemps assis.', /pinc|squat|assis|profond|craqu/i, ['Coxo-fémorale', 'Labrum']]]},
  'Fessier': {al: 'fourmis, ou jambe qui perd sa force', L: [
    ['Moyen fessier', 'Sur le côté. Couché dessus, ou sur une jambe.', /c[ôo]t[ée]|couch|une jambe/i, ['Moyen fessier', 'Petit fessier', 'Grand trochanter']],
    ['Haut des ischios', 'En bas de la fesse, assis ou penché en avant.', /assis|pench|bas de la fesse/i, ['Ischion']],
    ['Bassin ou bas du dos', 'En haut de la fesse, parfois jusque dans la jambe.', /jambe|dos|en haut|d[ée]charge/i, ['Sacro-iliaque', 'Piriforme']]]},
  'Bas du dos': {al: 'douleur qui descend dans la jambe ou fourmis ; si tu ne sens plus l\'entrejambe ou du mal à uriner : le 15, tout de suite', L: [
    ['Muscles du dos', 'Partout, après une grosse séance. Mieux en bougeant.', /partout|raide|courbat|lendemain|soulev/i, ['Érecteurs du rachis', 'Carré des lombes', 'Multifides', 'Fascia thoraco-lombaire']],
    ['Isthme (l\'os, à l\'arrière)', 'D\'un seul côté, en te penchant en arrière.', /arri[eè]re|cambr|un seul c[ôo]t[ée]|extension/i, ['Isthme (pars)', 'Facettes lombaires']],
    ['Disque', 'Penché en avant, ou longtemps assis.', /en avant|assis|pench/i, ['Disque intervertébral']]]},
  'Cheville': {al: 'quatre pas impossibles, ou mal en appuyant sur l\'os : radio', L: [
    ['Entorse', 'Côté extérieur, après une torsion.', /tord|torsion|tourn|entorse|ext[ée]rieur/i, ['Ligament latéral externe', 'Malléole latérale']],
    ['Tendons du côté', 'Derrière l\'os extérieur, en virage ou sol en pente.', /virage|derri[eè]re|pente/i, ['Tendons fibulaires']],
    ['Articulation', 'Devant, quand le genou avance.', /devant|flexion|squat|avance/i, ['Tibio-talienne', 'Tendon du jambier antérieur']]]},
  'Dessus du pied': {al: 'un point précis sur l\'os : arrête la course avant l\'avis du médecin', L: [
    ['Os fatigué', 'Vague au début, puis un point sur l\'os, à chaque appui.', /point|os|appui|nuit|repos/i, ['Métatarses', 'Naviculaire']],
    ['Tendons du dessus', 'Sous les lacets, en levant les orteils.', /lacet|serr|orteil|chaussure/i, ['Extenseurs des orteils', 'Pédieux']]]},
  'Dessous du pied': {al: 'un point précis sur l\'os, ou mal au repos', L: [
    ['Fascia plantaire', 'Près du talon, aux premiers pas du matin.', /matin|premiers pas|talon|r[ée]veil/i, ['Fascia plantaire', 'Talon (calcanéum)']],
    ['Sous le gros orteil', 'En poussant, surtout en pointes.', /orteil|pointe|pouss/i, ['Sésamoïdes', 'Court fléchisseur des orteils', 'Abducteur de l\'hallux']],
    ['Avant du pied', 'Sous les têtes des métatarses, à chaque appui.', /avant|appui|brûl/i, ['Têtes des métatarses']]]},
  'Épaule': {al: 'bras impossible à lever, ou épaule qui sort', L: [
    ['Tendons de l\'épaule', 'En levant le bras sur le côté, ou couché dessus.', /lev|c[ôo]t[ée]|couch|nuit|dort|dorm/i, ['Sus-épineux', 'Deltoïde moyen', 'Sous-scapulaire']],
    ['Tendon du biceps', 'Devant, en tirant ou en portant.', /devant|tir|port|biceps/i, ['Long biceps (tendon)']],
    ['Dessus de l\'épaule', 'Un point sur le dessus. Dips, développé couché.', /dessus|dips|couch[ée]|d[ée]velopp/i, ['Acromio-claviculaire', 'Clavicule']]]}
};
DL_Z['Sacrum'] = DL_Z['Bas du dos']; DL_Z['Épaule (arrière)'] = DL_Z['Épaule'];
var DL_GEN = {al: 'douleur la nuit, gonflement, fourmis ou perte de force', L: [
  ['Muscle', 'Une zone large, quand tu contractes ou étires.', /contract|[ée]tir|courbat|raide|partout/i, []],
  ['Articulation ou os', 'Un point précis, au mouvement ou à l\'appui.', /point|appui|os\b|craqu/i, []]]};
// Les mots qui demandent un avis, dans sa dernière journée notée. « pas gonflé », « rien la nuit » ne comptent pas.
var DL_AL = [[/coup de couteau|claqu[ée]|claquement|d[ée]chir/i, 'Un coup ou un claquement : médecin, sous 48 h.'], [/gonfl|[ée]panchement/i, 'Ça gonfle : médecin, cette semaine.'], [/\bnuit|au repos/i, 'Mal la nuit ou au repos : médecin, cette semaine.'],
  [/fourmi|engourdi|perte de force|d[ée]charge/i, 'Fourmis ou perte de force : médecin, vite.'], [/bloqu|se d[ée]robe|l[âa]che/i, 'Ça se bloque ou ça lâche : médecin, cette semaine.'], [/\bbleus?\b|h[ée]matome/i, 'Un bleu : médecin, sous 48 h.'], [/\bje boite|boiterie|en boitant/i, 'Tu boites : arrête la course et montre-la vite.']];
function dlHit(t, re) { for (const m of t.matchAll(new RegExp(re.source, 'gi'))) if (!/(^|[^\p{L}])(pas|plus|rien|aucune?|sans|ni|jamais)[^.,;!?\n]{0,14}$/iu.test(t.slice(0, m.index))) return /[\p{L}'’-]*$/u.exec(t.slice(0, m.index))[0] + m[0] + /^[\p{L}-]*/u.exec(t.slice(m.index + m[0].length))[0]; return ''; }
// Les jours où cette zone a fait mal, même s'il a précisé le muscle entre-temps : le plus récent d'abord.
function dlDays(l, n) {
  const id = painZone(l), out = []; for (let i = 0; i < n; i++) { const k = addDays(TODAY, -i), P = pains(k) || {}, D = {...(S.manual?.[k] || {}), pains: P}, G = Object.keys(P).filter(z => z === l || painZone(z) === id).flatMap(z => painLogOf(z, D)).sort((a, b) => (a[0] || '') < (b[0] || '') ? -1 : 1); if (G.some(x => +x[1] > 0)) out.push({k, G, v: Math.max(...G.map(x => +x[1]))}); }
  return out;
}
function dlDay(x, info) { const h = t => esc(tfr(t).replace(/^0(?=\d)/, '')); return `<li><b>${esc(cap(fmtShort(x.k)))}</b>${info ? ' · ' + esc(info) : ''}${x.G.map(([t, n, w]) => `<span class="dlg">${t ? h(t) + ' · ' : ''}<b>${n}/10</b>${w ? `<q>${esc(w)}</q>` : ''}</span>`).join('')}</li>`; }
function dlRead(l) {
  const D = dlDays(l, 14), side = (/ [DG]$/.exec(l) || [''])[0], st = l.slice(0, l.length - side.length), Z = DL_Z[painZone(l).replace(/ [DG]$/, '')] || DL_GEN, t = D.flatMap(d => d.G.map(x => x[2] || '')).filter(Boolean).join('. '), v = D[0]?.G.at(-1)[1] ?? 0, t0 = (D[0]?.G || []).map(x => x[2] || '').join('. ');
  const H = Z.L.map(([n, s, re, S2], i) => { const w = dlHit(t, re), z = S2.includes(st); return {n, s, w, z, p: (w ? / /.test(w) ? 2.5 : 2 : 0) + (z ? 3 : 0), i}; }).sort((a, b) => b.p - a.p || a.i - b.i);
  const A = DL_AL.filter(x => dlHit(t0, x[0])).map(x => x[1]), up = D.length > 2 && D[2].k === addDays(D[0].k, -2) && D[0].v > D[1].v && D[1].v > D[2].v;
  if (v > 5) A.push('Plus de 5 sur 10 : arrête ce qui fait mal et montre-la à ton kiné ou à ton médecin.'); if (up) A.push('Elle monte depuis 3 jours : kiné ou médecin.');
  return {D, H, A, v, t, al: Z.al};
}
var DL = {l: '', txt: ''};
function dlHtml() {
  const l = DL.l, R = dlRead(l); if (!R.D.length) return '<div class="card empty"><b>Plus de douleur notée ici</b></div>';
  const faire = R.v > 5 ? '' : R.v >= 3 ? 'Allège ce qui charge cette zone. Si elle est plus forte demain matin, arrête-le.' : 'Tu peux continuer si elle reste à 2 ou moins, et si elle est calmée demain matin.';
  return `<div class="stack dlp">${R.A.length ? `<section class="card al"><h3>À montrer</h3>${R.A.map(x => `<p>${esc(x)}</p>`).join('')}</section>` : ''}
    <section class="card"><h3>Ce que ça peut être</h3>${R.H.map(x => `<div class="dli"><b>${esc(x.n)}</b><span>${esc(x.s)}</span>${x.w || x.z ? `<em>${x.w ? `Ta note : « ${esc(x.w.toLowerCase())} »` : 'La zone que tu as choisie'}</em>` : ''}</div>`).join('')}</section>
    <section class="card"><h3>À faire</h3>${faire ? `<p>${faire}</p>` : ''}<p><span>Va consulter si :</span> <span>${esc(R.al)}</span></p></section>
    <section class="card"><h3>Approfondir</h3><p>Claude lit tes notes, tes séances et l'évolution, puis te pose ses questions.</p><button type="button" class="btn" data-dlgo style="width:100%;margin-top:12px">Envoyer à Claude</button>${DL.txt ? `<textarea class="pnta" rows="8" readonly style="margin-top:12px">${esc(DL.txt)}</textarea>` : ''}</section>
    <section class="card"><h3>Évolution</h3><ul class="pzd" style="margin:0">${R.D.map(d => dlDay(d)).join('')}</ul></section>
    <p class="small muted" style="margin:0 4px">Une piste, pas un diagnostic.</p></div>`;
}
function dlText(l) {
  const R = dlRead(l), s = (f, d = '') => { try { return f() || d; } catch (e) { return d; } }, D = dlDays(l, 30);
  const L = s(() => logs().filter(x => x.date >= addDays(TODAY, -10)).map(x => `- ${x.date} : ${x.name}, ${x.min} min, RPE ${x.rpe}${x.sprintM ? `, ${x.sprintM} m de sprint` : ''}`).join('\n'), 'rien'), N = [...Array(7)].map((_, i) => addDays(TODAY, i)).map(k => `- ${k} : ${['track', 'gym'].map(q => s(() => planForK(k, q)?.name)).filter(Boolean).join(' + ') || 'pas de séance'}`).join('\n');
  const oth = [...new Set([0, 1, 2].flatMap(i => Object.entries(pains(addDays(TODAY, -i)) || {}).filter(([z, v]) => +v > 0 && painZone(z) !== painZone(l)).map(([z, v]) => `${painTxt(z)} ${v}/10`)))].join(', ');
  return `Utilise le skill « recup-kine » (kiné et médecin du sport). J'ai mal et je veux comprendre. Je suis sprinteur (60 / 100 m). Réponds en français simple, en phrases courtes.
Nous sommes le ${TODAY}, il est ${new Date().toTimeString().slice(0, 5)}.

MA DOULEUR : ${painTxt(l)}, ${R.v}/10
${D.map(d => d.G.map(([t, n, w]) => `- ${d.k}${t ? ' à ' + t : ''} : ${n}/10${w ? ` — « ${w} »` : ''}`).join('\n')).join('\n')}${oth ? `\nAussi ces 3 derniers jours : ${oth}.` : ''}
${S.profile?.injury ? `\nMES ANTÉCÉDENTS\n${S.profile.injury}\n` : ''}
MES SÉANCES DES 10 DERNIERS JOURS
${L}

MES 7 PROCHAINS JOURS
${N}

CE QUE JE TE DEMANDE, DANS CET ORDRE
1. S'il y a un signe d'alerte, dis-le en premier : qui voir, et quand.
2. Pose-moi 3 à 5 questions courtes, une par une, et propose-moi 1 ou 2 gestes simples et sans risque pour tester.
3. Ensuite, dis ce que ça peut être, du plus probable au moins probable, avec ce qui va pour et contre dans mes notes. C'est une piste : tu n'as pas pu m'examiner.
4. Dis ce que je garde, ce que j'allège et ce que j'arrête dans mes prochaines séances, et quel signe me permet de reprendre.`;
}
async function dlOpen(l) {
  let back = null; if (S.sheet?.kind === 'note') { const m = S.qm, k = S.sheet.arg; draft._pe = null; await noteFlush(); closeSheet(); back = () => { if (S.sheet || P.stack.length) return; draft = {}; S.qmForce = m; S.noteEdit = true; openSheet('note', k); }; }
  DL.l = l; DL.txt = ''; openPane({title: cap(painTxt(l)), key: 'dl', side: true, render: dlHtml, ...(back ? {onClose: () => setTimeout(back, 60)} : {})});
}
document.addEventListener('click', async e => {
  const at = q => e.target.closest?.(q); let b;
  if ((b = at('[data-dlz]'))) { e.preventDefault(); e.stopImmediatePropagation(); try { oneHap(6); } catch (er) { /* rien */ } dlOpen(b.dataset.dlz); return; }
  if (at('[data-dlgo]')) { const t = dlText(DL.l); try { await navigator.clipboard.writeText(t); toast('Copié : colle-le dans Claude', 3500); setTimeout(aiOpenClaude, 700); } catch (er) { DL.txt = t; paneRender(); toast('Copie bloquée : sélectionne le texte et copie-le', 3500); } }
}, true);
