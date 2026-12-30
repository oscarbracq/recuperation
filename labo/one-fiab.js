/* ================= Fiabilité : ce qui a le droit de nourrir la toile (bêta, décembre 2026) =================
   Chaque résultat est « sûr » ou « à confirmer », avec sa raison en quelques mots. Seuls les résultats sûrs, de moins
   de 6 mois, entrent dans les qualités physiques du Profil.
   · Saut filmé : valeur possible, caméra à 120 images/s ou plus (une image = 8 ms, soit ± 1,2 cm sur un saut de 40 cm),
     et deux essais à 5 % près (My Jump, même principe à 120-240 images/s : 1,1 à 1,3 cm d'écart avec une plateforme,
     Balsalobre 2015). Un saut mesuré par My Jump, un tapis ou une plateforme compte tout de suite.
   · Rebonds (temps de contact) : 240 images/s ou une machine. À 120 images/s, un contact de 100 ms est lu à ± 8 ms.
   · Chrono : officiel, cellules, cellule photo de l'appli, ou vidéo assez rapide. À la main, jamais : l'erreur
     (0,1 à 0,2 s, Hetzler 2008) dépasse ce qu'on gagne en une saison.
   · Max : 1 à 5 répétitions (plus il y en a, plus la formule se trompe : Reynolds 2006).
   · Profils force-vitesse : la courbe doit coller aux points mesurés (R²). */
function xfTop(t) { return {sj: 70, cmj: 78, abk: 85, cmju: 45, pogo: 60, dj: 75, rj105: 70, rsimod: 78}[t] || 0; }
const xfNo = why => ({ok: false, why}), xfYes = why => ({ok: true, why});
// Mesuré avec quoi ? Le choix proposé quand on note à la main (le premier est coché d'office).
function xfHow(m) { return m === 'time' ? [['cel', 'Cellules'], ['off', 'Officiel'], ['main', 'À la main']] : m === 'h' || m === 'rsi' ? [['app', 'My Jump'], ['tap', 'Tapis, plateforme'], ['aut', 'Autre']] : [['met', 'Mètre']]; }
function xfJump(j, A = jumps()) {
  const t = j.type, m = JT[t]?.m, v = jVal(j), top = xfTop(t); if (!(v > 0)) return xfNo('valeur vide');
  if (m === 'time') {
    const lo = {spr10: 1.5, spr20: 2.5, spr30: 3.4, spr60: 6.3, s505: 1.9}[t] || 0; if (+j.t < lo) return xfNo('chrono impossible, à revoir');
    if (j.src === 'cell') return j.snd ? xfNo('départ au son, ta réaction est dedans') : xfYes('cellule photo');
    if (j.src === 'video') { const need = t === 'spr30' || t === 'spr60' ? 60 : 120; return !j.fps ? xfNo('vitesse de la caméra inconnue') : j.fps < need ? xfNo(`filmé à ${j.fps} images/s, il en faut ${need}`) : xfYes(`vidéo à ${j.fps} images/s`); }
    return j.how === 'cel' ? xfYes('cellules') : j.how === 'off' ? xfYes('chrono officiel') : j.how === 'main' ? xfNo('chrono à la main, 0,2 s d\'erreur') : xfNo('mesuré comment ? À préciser');
  }
  if (top && +j.h > top) return xfNo('valeur impossible, image mal repérée');
  if (m === 'rsi' && +j.rsi > 5) return xfNo('indice impossible, à revoir');
  if (m === 'd' && j.src === 'video') return xfNo(j.est ? 'estimée sans repères' : 'mesurée sur une vidéo, à confirmer au mètre');
  if (m === 'd' || m === 'box') return m === 'd' && +j.d > 400 && t === 'broad' ? xfNo('distance impossible') : xfYes('au mètre');
  if (j.src === 'capteur') return xfNo('mesure de fraîcheur, pas un test');
  if (j.src === 'myjump' || j.how === 'app') return xfYes('My Jump');
  if (j.how === 'tap') return xfYes('tapis ou plateforme');
  if (j.src === 'video') {
    const need = ['dj', 'rj105', 'pogo'].includes(t) ? 240 : 120;
    if (!j.fps) return xfNo('vitesse de la caméra inconnue'); if (j.fps < need) return xfNo(`filmé à ${j.fps} images/s, il en faut ${need}`);
    const near = A.some(x => x !== j && x.id !== j.id && x.type === t && (x.side || '') === (j.side || '') && (+x.add || 0) === (+j.add || 0) && Math.abs(daysBetween(x.date, j.date)) <= 60 && Math.abs(jVal(x) - v) <= v * .05);
    return near || m === 'rsi' ? xfYes(`vidéo à ${j.fps} images/s`) : xfNo('un seul essai, refais-en un');
  }
  return j.how === 'aut' ? xfNo('appareil inconnu') : xfNo('mesuré comment ? À préciser');
}
const xfRm = t => (+t.reps || 5) > 5 ? xfNo(`calculé sur ${t.reps} répétitions, 5 au plus`) : xfYes((+t.reps || 5) + 'RM');
const xfHfv = t => !(+t.vmax > 6 && +t.vmax < 13 && +t.F0 > 3 && +t.F0 < 13) ? xfNo('valeur impossible, repère décalé') : t.r2 != null && +t.r2 < .995 ? xfNo('la courbe colle mal, repère décalé') : t.fps && t.fps < 60 ? xfNo(`filmé à ${t.fps} images/s, il en faut 60`) : xfYes('30 m filmé');
const xfFly = t => !(+t.v > 4 && +t.v < 13) ? xfNo('vitesse impossible') : +t.d < 10 ? xfNo('trop court, 10 m au moins') : +t.run < 20 ? xfNo('élan trop court, 20 m au moins') : +t.prec > .03 ? xfNo('passage mal vu par la caméra') : xfYes('cellule photo');
function xfFv(t) {
  const r = fvProfile(t); if (!r) return xfNo('il manque des sauts');
  const P = (t.jumps || []).filter(j => +j.h > 0).map(j => ({F: (+t.mass + (+j.add || 0)) * 9.81 * (+j.h / +t.hpo + 1) / +t.mass, V: Math.sqrt(9.81 * +j.h / 2)})); if (P.length < 3) return xfNo('3 charges au moins');
  const my = P.reduce((a, p) => a + p.F, 0) / P.length, sse = P.reduce((a, p) => a + (p.F - (r.F0 + r.Sfv * p.V)) ** 2, 0), sst = P.reduce((a, p) => a + (p.F - my) ** 2, 0);
  return sst && 1 - sse / sst < .95 ? xfNo('les sauts ne s\'alignent pas, à refaire') : r.Pmax > 45 ? xfNo('puissance impossible') : xfYes(P.length + ' charges');
}
// La petite pastille : verte = compte dans la toile, orange = à confirmer.
const xfTag = f => `<i class="xtag ${f.ok ? 'ok' : 'no'}">${f.ok ? 'sûr' : 'à confirmer'}</i>`;
