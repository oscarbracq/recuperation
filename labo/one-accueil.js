/* ================= L'accueil : ta semaine en 3 signes et 3 actions (v241, décembre 2026) =================
   Oscar, le 25 décembre : « En fait, je le lis jamais, le bilan. […] Le bilan de la semaine, c'est quand même le plus important.
   […] c'est tout ce qui se passe en ce moment. Et 3 trucs à faire pour la semaine, pour pouvoir mieux performer. […] Pour que ça
   soit pas une corvée de le lire. » Et : « dire se coucher à telle heure […] c'est une information qui m'est inutile ».
   · 3 signes, du plus important au moins important pour courir vite : une alerte, la vitesse, la force, le corps. Un chiffre à lui et
     quelques mots. Rien à dire : pas de signe inventé.
   · Un titre de 6 mots, tiré de ces signes.
   · 3 conseils pour les 7 jours qui viennent : Séances, Repas, Récup. Jamais d'exercice ni de séance à régler (26 décembre : « c'est pas
     l'endroit où on adapte les séances […] il y a aussi le repas et la récup »), jamais le coucher, le sommeil ni l'eau.
   · La vitesse vient des chronos qu'il tape ou de sa vidéo, jamais de la montre : elle se trompe, surtout en salle.
   Tout est en « function » et en « var » : l'accueil s'affiche avant la fin du chargement de ce fichier. */
var BSC = null;
function bsTry(f, d) { try { const v = f(); return v === undefined ? d : v; } catch (e) { console.error(e); return d; } }
function bsKg(x) { return fx(x, x % 1 ? 1 : 0); }
function bsDot(s) { return String(s).replace(/\.\.(?!\.)/g, '.'); }
function bsMean(a) { const v = a.filter(x => x != null && !Number.isNaN(x)); return v.length ? v.reduce((p, q) => p + q, 0) / v.length : null; }

/* ---------- les mots ---------- */
// « Squat bulgare » → « au squat bulgare », « à la presse », « à l'épaulé debout », « aux fentes ».
function bsEx(id) { return String(exOf(id).n || id).replace(/\s*[(·,].*$/, '').replace(/\s+à la machine\b/i, '').replace(/^\p{Lu}(?=\p{Ll})/u, c => c.toLowerCase()); }
function bsA(n) {
  const w = n.split(/[\s'-]/)[0].toLowerCase();
  if (/^(fentes|tractions|pompes|extensions|abductions|élévations|dips|relevés|montées|squats)$/.test(w)) return 'aux ' + n;
  if (/^[aeiouéèêàâîôûœ]/.test(w) || /^halt/.test(w)) return 'à l\'' + n;
  return (/^(presse|fente|traction|poussée|montée|planche|marche|machine|barre|flexion|rotation|chaise|pompe|kettlebell)$/.test(w) ? 'à la ' : 'au ') + n;
}
function bsDay(k) {
  const j = daysBetween(k, TODAY); if (!j) return 'aujourd\'hui'; if (j === 1) return 'hier';
  return j < 7 && j > -8 ? new Date(k + 'T12:00').toLocaleDateString('fr-FR', {weekday: 'long'}) : 'le ' + fmtMemo('bs', k, {day: 'numeric', month: 'short'});
}
// Une zone du corps, dite simplement : [nom, avec « au », avec « ton »].
function bsZone(l) {
  const Z = [[/lomb|dos|sacr|L[345]\b/i, 'dos', 'au dos', 'ton dos', 'le dos'], [/tibia|p[ée]riost/i, 'tibia', 'au tibia', 'ton tibia', 'le tibia'], [/achille/i, 'tendon d\'Achille', 'au tendon d\'Achille', 'ton Achille', 'l\'Achille'], [/ischio|biceps f|semi|cuisse arri/i, 'ischio', 'à l\'ischio', 'ton ischio', 'l\'ischio'], [/quadri|droit f|vaste|cuisse avant/i, 'quadriceps', 'au quadriceps', 'ton quadriceps', 'le quadriceps'], [/mollet|sol[ée]aire|jumeau|gastro/i, 'mollet', 'au mollet', 'ton mollet', 'le mollet'],
    [/genou|rotul|patell/i, 'genou', 'au genou', 'ton genou', 'le genou'], [/adduct|aine/i, 'adducteur', 'à l\'adducteur', 'ton adducteur', 'l\'adducteur'], [/hanche|psoas|fess/i, 'hanche', 'à la hanche', 'ta hanche', 'la hanche'], [/cheville/i, 'cheville', 'à la cheville', 'ta cheville', 'la cheville'], [/plant|pied|orteil|m[ée]tat|vo[uû]te/i, 'pied', 'au pied', 'ton pied', 'le pied'], [/[ée]paule/i, 'épaule', 'à l\'épaule', 'ton épaule', 'l\'épaule']];
  const z = Z.find(x => x[0].test(l)); return z ? {n: z[1], a: z[2], t: z[3], l: z[4]} : {n: painTxt(l), a: ': ' + painTxt(l), t: 'ton corps', l: 'le corps'};
}

/* ---------- signe 1 : la force ----------
   Le poids et les répétitions notés, avec la réserve : le même calcul que ses maxima (e1rm). Un progrès se compare au même exercice et au
   même matériel, sur 6 semaines. Un max testé passe avant tout. */
// Barre libre : la même partout. Haltères, machines, poulies : la même salle seulement (26 décembre : le squat bulgare à la machine de Marcq
// et celui aux haltères de Lille ne se comparent pas, « attention à ne pas mélanger les exercices, même sur les variantes »).
function bsHist(id, g) { const H = exHistory(id, g || null); return !g || /^barre/i.test(exOf(id).eq || '') ? H : H.filter(h => h.gym === g); }
function bsBest(H) {
  let r = null; for (const h of H) for (const s of h.it.sets || []) { const kg = +s.kg, n = +s.reps, ez = setEasy(s); if (!(kg > 0 && n > 0) || n > 12) continue;
    const rr = s.rir != null && s.rir !== '' ? +s.rir : s.rpe != null && s.rpe !== '' ? 10 - s.rpe : null, v = e1rm(kg, n + rirOf(s)); if (!r || r.ez && !ez || r.ez === ez && (v > r.v + .01 || v > r.v - .01 && kg > r.kg)) r = {v, kg, n, rr, ez, d: h.date}; }
  return r;
}
function bsSet(x) { return `${bsKg(x.kg)} kg × ${x.n}${x.rr != null && x.rr <= 6 ? `, ${bsKg(Math.round(x.rr))} en réserve` : ''}`; }
function bsForce(end) {
  const a = addDays(end, -6), b = addDays(end, -45), W = {'Haltérophilie': 1.2, 'Bas du corps': 1.2, 'Chaîne postérieure': 1.1, 'Haut du corps': .7}, seen = {}, out = [];
  for (const l of logs()) { if (l.kind !== 'gym' || l.date < a || l.date > end) continue;
    for (const it of l.items || []) {
      const e = exOf(it.ex), w = (W[e.cat] || 0) * (/swing|kettlebell|élastique|ballon/i.test(e.n) ? .6 : 1); if (!w || seen[it.ex] || unitOf(it) !== 'reps' || /mollet|tibial/i.test(e.n)) continue; seen[it.ex] = 1;
      const H = bsHist(it.ex, l.gym).filter(h => h.date <= end && h.date >= b && unitOf(h.it) === 'reps'), now = bsBest(H.filter(h => h.date >= a)), old = bsBest(H.filter(h => h.date < a)); if (!now) continue;
      const n = bsEx(it.ex), t = rmTest(it.ex, '', l.gym || null), T = t && +t.kg > 0 && !t.est && (t.date || '') <= end ? t : null, B = {dom: 'force', go: 'ex:' + it.ex, ex: it.ex, gym: l.gym || null, now, old};
      if (T && T.date >= a) { const was = tests().filter(x => x.ex === it.ex && x.date < a && +x.kg > 0).sort((p, q) => q.date.localeCompare(p.date))[0], up = was ? T.kg - was.kg : 0;
        out.push({...B, w: 7 * w, up: up > 0, v: up > 0 ? '+' + bsKg(up) : bsKg(+T.kg), u: 'kg', t: `de max ${bsA(n)}, testé ${bsDay(T.date)}`, ti: up > 0 ? 'Plus fort' : 'Force gardée', why: `Max testé : ${bsKg(+T.kg)} kg${was ? `, contre ${bsKg(+was.kg)} kg avant` : ''}.`}); continue; }
      if (T) { if (now.ez) continue; const r = now.v / T.kg, up = r2(now.v - T.kg);
        if (r >= 1.015 && up >= 1) out.push({...B, w: 5 * w + 10 * (r - 1), up: true, v: '+' + bsKg(up), u: 'kg', t: `de max estimé ${bsA(n)}`, ti: 'Plus fort', why: `${bsSet(now)} : ton max estimé passe de ${bsKg(+T.kg)} à ${bsKg(r2(now.v))} kg.`});
        else if (r >= .93) out.push({...B, w: 2 * w * r, v: Math.round(r * 100) + '', u: '%', t: `de ton max ${bsA(n)}, sans forcer`, ti: 'Force gardée', why: `${bsSet(now)}, ton max testé est à ${bsKg(+T.kg)} kg.`});
        continue; }
      if (!old) continue;
      const j = daysBetween(old.d, now.d), when = j <= 60 ? `en ${j} jours` : 'depuis ' + bsDay(old.d), was = `${bsSet(now)}. Avant : ${bsSet(old)}, ${bsDay(old.d)}.`, deep = old.v ? now.v / e1rm(old.kg, old.n + Math.min(8, Math.max(0, old.rr ?? 0))) : 0, g = now.v / old.v - 1;
      if (g >= .04 && now.kg > old.kg && deep >= 1.03) out.push({...B, w: (4 + 10 * Math.min(.15, g)) * w, up: true, v: '+' + bsKg(now.kg - old.kg), u: 'kg', t: `${bsA(n)}, ${when}`, ti: 'Plus fort', why: was});
      else if (g >= .04 && now.kg === old.kg && now.n > old.n && deep >= 1.03) out.push({...B, w: 4 * w, up: true, v: '+' + (now.n - old.n), u: 'rép.', t: `à ${bsKg(now.kg)} kg ${bsA(n)}, ${when}`, ti: 'Plus fort', why: was});
      else if (old.rr != null && now.rr != null && now.kg === old.kg && now.n <= old.n && old.rr - now.rr >= 2 && j <= 21) out.push({...B, w: 2.6 * w, neg: true, v: `${bsKg(10 - Math.round(now.rr))}/10`, u: '', t: `d'effort à ${bsKg(now.kg)} kg ${bsA(n)}, ${bsKg(10 - Math.round(old.rr))} avant`, ti: 'Muscles fatigués', why: was});
      else if (g >= -.03 && now.kg >= old.kg) out.push({...B, w: 1.5 * w, v: bsKg(now.kg), u: 'kg', t: `${bsA(n)}, comme avant`, ti: 'Force gardée', why: was});
    } }
  return out.sort((p, q) => q.w - p.w)[0] || null;
}
function r2(x) { return Math.round(x * 2) / 2; }

/* ---------- signe 2 : la vitesse (ses chronos tapés, sa vidéo, ses courses) ---------- */
function bsRunN(dist, st) { return `${dist} m ${st === 'fly' ? 'lancés' : st === 'blocks' ? 'en blocs' : 'départ debout'}`; }
function bsVite(end) {
  const a = addDays(end, -6), from = addDays(end, -157), T = {}, out = [], B = {dom: 'vite', go: 'prog'};
  const R = crsAll().filter(r => r.d >= a && r.d <= end && crsRes(r.d)).at(-1);
  if (R) { const x = crsRes(R.d), was = (S.app?.cap?.chronos || []).filter(c => c.d < R.d && (c.ev || '60 m') === R.ev && +c.t > 0).map(c => +c.t), pb = was.length ? Math.min(...was) : null, d = pb ? pb - x.t : 0;
    out.push({...B, go: 'crs:' + R.d, w: 9, up: d >= .01, v: d >= .01 ? '−' + fx(d, 2) : fx(+x.t, 2), u: 's', t: `au ${R.ev}, ${bsDay(R.d)}`, ti: d >= .01 ? 'Plus rapide' : '', why: `${fx(+x.t, 2)} s au ${R.ev}${pb ? `, ton meilleur avant : ${fx(pb, 2)} s` : ''}.`}); }
  for (const l of logs()) { if (l.kind !== 'track' || l.date > end || l.date < from) continue;
    for (const it of l.items || []) { if (it.res || /hill|sled|bandres/.test(it.ex)) continue; const st = it.start === 'fly' || it.ex === 'fly' ? 'fly' : it.start === 'blocks' || it.ex === 'blocks' ? 'blocks' : 'stand';
      for (const r of it.reps || []) { const t = +r.t, d = +r.dist; if (!(t > 0) || !(d >= 10) || d > 70) continue; const cel = r.src === 'cel', k = [d, st, st === 'fly' ? +it.run || 0 : 0, cel].join('|'), o = T[k] ||= {d, st, cel, run: +it.run || 0, n: 0, L: []}, q = l.date >= a ? 'now' : 'old'; o.L.push({k: l.date, t}); if (q === 'now') o.n++; if (!o[q] || t < o[q].t) o[q] = {t, k: l.date}; } } }
  for (const o of Object.values(T)) { if (!o.now) continue; B.run = {d: o.d, n: bsRunN(o.d, o.st), run: o.run, L: o.L}; const g = o.old ? o.old.t - o.now.t : 0, n = bsRunN(o.d, o.st), why = `${o.n > 1 ? o.n + ' × ' : ''}${n}${o.run ? `, ${o.run} m d'élan` : ''} : ${fx(o.now.t, 2)} s ${o.cel ? 'à la cellule' : 'à la main'}${o.old ? `. Avant : ${fx(o.old.t, 2)} s, ${bsDay(o.old.k)}` : ''}.`;
    // v256 : 0,05 s au moins, le plus petit vrai progrès (one-tests.js, XINF). À 0,02 s, c'était le hasard du chrono.
    if (g >= .05 - 1e-9) out.push({...B, w: 5 + 10 * Math.min(.2, g), up: true, v: '−' + fx(g, 2), u: 's', t: `sur ${n}, ${bsDay(o.now.k)}`, ti: 'Plus rapide', why});
    else if (o.st === 'fly') out.push({...B, w: 3 + o.d / 100, v: fx(o.d / o.now.t * 3.6, 1), u: 'km/h', t: `sur ${n}, ${bsDay(o.now.k)}`, ti: o.old && g > -.04 ? 'Vitesse gardée' : '', why});
    else out.push({...B, w: 2.8 + o.d / 100, v: fx(o.now.t, 2), u: 's', t: `sur ${n}, ${bsDay(o.now.k)}`, ti: o.old && g > -.04 ? 'Vitesse gardée' : '', why}); }
  const V = bsTry(() => bsFilm(a, end), null); if (V) out.push(V);
  if (!out.length) { const L = logs().filter(l => l.kind === 'track' && l.date <= end), sm = (x, y) => L.filter(l => l.date >= x && l.date <= y).reduce((p, l) => p + (+l.sprintM || 0), 0), now = sm(a, end), was = Math.round(sm(addDays(end, -34), addDays(end, -7)) / 4);
    if (now >= 100) out.push({...B, w: 1.5, v: fx(now), u: 'm', t: `de sprint${was >= 60 ? `, ${was} par semaine avant` : ' cette semaine'}`, ti: '', why: `Toutes tes courses de la semaine, échauffement non compté.`}); }
  return out.sort((p, q) => q.w - p.w)[0] || null;
}
// Une mesure de sa vidéo qui s'est améliorée depuis la vidéo d'avant (même moment de la course, mesures sûres seulement).
function bsFilm(a, end) {
  if (typeof TV === 'undefined' || !TV.list) return null;
  const K = {ct: ['ms', x => x * 1000, 'au sol, vu en vidéo', -1, 5], rise: ['°', x => x, 'par appui : tu te relèves moins vite', -1, 1], fq: ['', x => x, 'pas par seconde, vu en vidéo', 1, .15], td: ['%', x => x * 100, 'de jambe : pied plus près de toi', -1, 5]};
  const L = TV.list().filter(v => vKind(v) === 'run' && v.an?.rows?.length && !TV.old(v) && v.d <= end), ph = v => ['depart', 'acc'].includes(v.an.ph || v.phase) ? 'a' : 'v', out = [];
  for (const v of L.filter(v => v.d >= a)) for (const r of v.an.rows) { const q = K[r?.k]; if (!q || !TV.sure(v, r)) continue;
    const w = L.find(o => o.d < v.d && ph(o) === ph(v) && o.an.rows.some(s => s?.k === r.k && TV.sure(o, s))), s = w?.an.rows.find(s => s?.k === r.k); if (!s) continue;
    const g = (q[1](r.v) - q[1](s.v)) * q[3]; if (g >= q[4]) out.push({dom: 'vite', go: 'vid:' + v.id, w: 4 + g / q[4] / 4, up: true, v: (q[3] < 0 ? '−' : '+') + fx(g, r.k === 'fq' ? 1 : 0), u: q[0], t: q[2], ti: 'Meilleure technique', why: `${r.n} : ${r.txt}. Avant : ${s.txt}, ${bsDay(w.d)}.`}); }
  return out.sort((p, q) => q.w - p.w)[0] || null;
}

/* ---------- signe 3 : le corps ---------- */
function bsBody(end, A, N, X) {
  const out = [], F = bsTry(() => bsForm(end), null), B = {dom: 'corps', go: 'met:recovery'}, D = wkDays(end), P = k => bsTry(() => pains(k), {}) || {}, num = (o, l) => +o[l] || 0;
  if (X?.recent) out.push({...B, w: 30, neg: true, v: X.n + '', u: X.n > 1 ? 'jours' : 'jour', t: 'avec des signes : ' + X.names.slice(0, 2).join(', '), why: `Tu as noté : ${X.names.join(', ')}.`});
  if (X?.early) out.push({...B, go: 'met:rhr', w: 20, neg: true, v: '+' + Math.round(X.dR), u: 'bpm', t: `au repos, et VFC −${Math.round(-X.dH)} %`, why: 'Sur 3 jours : c\'est souvent le premier signe d\'une infection, avant les symptômes.'});
  // Une douleur là, maintenant : 3/10 ou plus, ou qui monte.
  const K3 = [end, addDays(end, -1)], zones = [...new Set(K3.flatMap(k => Object.keys(P(k))))];
  for (const z of zones) { const k = K3.find(d => num(P(d), z) > 0); if (!k) continue; const v = num(P(k), z), was = Math.max(num(P(addDays(k, -2)), z), num(P(addDays(k, -3)), z)); if (v < 3 && !(v >= 2 && v > was)) continue;
    const Z = bsZone(z); out.push({...B, go: 'pain', w: 8 + v, neg: true, z, pv: v, v: `${bsKg(v)}/10`, u: '', t: `${Z.a}, ${bsDay(k)}`, ti: `mais ${Z.t} tire`, why: `Douleur notée ${bsDay(k)} : ${painTxt(z)}, ${bsKg(v)} sur 10${was ? `, contre ${bsKg(was)} avant` : ''}.`}); }
  const dRec = A.recN >= 3 && A.rec != null && N.rec != null ? Math.round(A.rec - N.rec) : null, ratio = A.load && N.load ? A.load / N.load : null;
  if (dRec != null && dRec <= -8) out.push({...B, w: 4 + Math.min(3, -dRec / 8), neg: true, v: '−' + -dRec, u: 'pts', t: 'de récup, sous ta normale', ti: 'mais fatigué', why: `${Math.round(A.rec)} % en moyenne, ta normale est à ${Math.round(N.rec)} %.`});
  if (ratio >= 1.3) out.push({...B, go: 'met:effort', w: 3.4 + Math.min(2, (ratio - 1.3) * 5) + (dRec < -3 ? 1 : 0), neg: true, v: '+' + Math.round((ratio - 1) * 100), u: '%', t: 'de charge, face à ton mois', ti: 'mais charge haute', why: `${Math.round(A.load)} points d'effort sur 7 jours, ${Math.round(N.load)} d'habitude.`});
  // Une zone qui a fait mal ces 45 derniers jours et qui se tait depuis 4 jours ou plus.
  const inj = String(S.profile?.injury || ''), seen = {}; for (let i = 45; i >= 0; i--) { const k = addDays(end, -i); for (const [z, v] of Object.entries(P(k))) if (+v > 0) { const q = bsZone(z).n, o = seen[q] ||= {z, n: 0, max: 0}; o.n++; o.max = Math.max(o.max, +v); o.last = k; o.z = z; } }
  if ([0, 1, 2].some(i => S.manual?.[addDays(end, -i)]?.well)) for (const o of Object.values(seen)) { const j = daysBetween(o.last, end), Z = bsZone(o.z); if (j < 4 || o.max < 2 && o.n < 2) continue;
    out.push({...B, go: 'pain', w: 2.6 + Math.min(1.2, o.max / 4) + (/L3|L4|L5|lomb|dos/i.test(inj) && Z.n === 'dos' ? .8 : 0), z: o.z, v: j + '', u: 'jours', t: 'sans douleur ' + Z.a, ti: `et ${Z.l} tient`, why: `Dernière douleur notée ${bsDay(o.last)}, ${bsKg(num(P(o.last), o.z))} sur 10.`}); }
  // Un record de VFC ou de pouls au repos sur 60 jours, à la moyenne de 7 jours.
  const roll = f => [...Array(54)].map((_, i) => bsMean([0, 1, 2, 3, 4, 5, 6].map(j => G(addDays(end, -i - j), f)))).filter(x => x != null);
  const hv = roll('hrv'), rh = roll('rhr');
  if (hv.length > 30 && hv[0] >= Math.max(...hv) - .01 && hv[0] >= (N.hrv || 1e9) * 1.05) out.push({...B, go: 'met:hrv', w: 3.6, v: Math.round(hv[0]) + '', u: 'ms', t: 'de VFC, ton plus haut en 2 mois', ti: 'et frais', why: `Moyenne de 7 jours. Ta normale : ${Math.round(N.hrv)} ms.`});
  if (rh.length > 30 && rh[0] <= Math.min(...rh) + .01 && rh[0] <= (N.rhr || 0) - 1.5) out.push({...B, go: 'met:rhr', w: 3.3, v: Math.round(rh[0]) + '', u: 'bpm', t: 'au repos, ton plus bas en 2 mois', ti: 'et frais', why: `Moyenne de 7 jours. Ta normale : ${Math.round(N.rhr)}.`});
  if (dRec >= 6) out.push({...B, w: 3.2, v: '+' + dRec, u: 'pts', t: 'de récup, au-dessus de ta normale', ti: 'et frais', why: `${Math.round(A.rec)} % en moyenne, ta normale est à ${Math.round(N.rec)} %.`});
  // Son poids, face à celui de son record.
  if (F && Math.abs(F.dw) >= 1) out.push({...B, go: 'met:weight', form: F, w: 2.3, v: fx(F.kg, 1), u: 'kg', t: `${fx(Math.abs(F.dw), 1)} ${F.dw > 0 ? 'de plus' : 'de moins'} qu'à ton ${F.rec}`, ti: '', why: ''});
  const dW = A.weight != null && N.prevWeight != null ? A.weight - N.prevWeight : 0; if (Math.abs(dW) >= .8) out.push({...B, go: 'met:weight', w: 2.2, v: (dW > 0 ? '+' : '−') + fx(Math.abs(dW), 1), u: 'kg', t: 'en une semaine', ti: '', why: `${fx(A.weight, 1)} kg en moyenne, ${fx(N.prevWeight, 1)} la semaine d'avant.`});
  if (A.recN >= 3 && A.rec != null) out.push({...B, w: 1.4, v: Math.round(A.rec) + '', u: '%', t: `de récup${N.rec != null ? `, ta normale : ${Math.round(N.rec)} %` : ''}`, ti: '', why: `Moyenne de ${A.recN} matins.`});
  return out.sort((p, q) => q.w - p.w);
}
// Son poids de forme : la moyenne autour de son record (14 jours avant et après), face à ses 14 derniers jours. Des faits, jamais un régime.
function bsForm(end) {
  const p = S.profile?.sprinter || {}, d = p.pb100Date; if (!d || !(+p.pb100 > 0) || daysBetween(d, end) < 28) return null;
  const av = (a, b, f) => { const L = []; for (let k = a; k <= b; k = addDays(k, 1)) { const v = +W(k, f); if (v > 0) L.push(v); } return L.length >= 3 ? bsMean(L) : null; };
  const o = {d, rec: chr(+p.pb100), kg0: av(addDays(d, -14), addDays(d, 14), 'weight'), fat0: av(addDays(d, -14), addDays(d, 14), 'fatKg'), mus0: av(addDays(d, -14), addDays(d, 14), 'muscleKg'), kg: av(addDays(end, -13), end, 'weight'), fat: av(addDays(end, -13), end, 'fatKg'), mus: av(addDays(end, -13), end, 'muscleKg')};
  return o.kg0 && o.kg ? {...o, dw: o.kg - o.kg0} : null;
}
// Les glucides des jours à deux séances des 14 derniers jours : son menu du moment.
function bsCarb(end, n = 14) { // en grammes par kilo (repère : 4 à 6, Burke 2019)
  const kg = bsTry(() => bsMean([...Array(14)].map((_, i) => W(addDays(end, -i), 'weight'))), null) || +S.profile?.weight || 0; if (!kg) return null;
  const L = [...Array(n)].map((_, i) => addDays(end, -i)).filter(k => k < TODAY && kindDone(k, 'gym') && kindDone(k, 'track')).filter(k => fuelOk(k)).map(k => dayTotals(k).c); if (L.length < 2) return null;
  const c = bsMean(L); return {c, g: c / kg, kg, n: L.length};
}

/* ---------- le bilan : 3 signes, un titre, 3 actions ---------- */
function bsWeek(end) {
  const A = wkStats(end), N = wkNorm(end), X = bsTry(() => wkSick(end), null), F = bsTry(() => bsForce(end), null), V = bsTry(() => bsVite(end), null), C = bsTry(() => bsBody(end, A, N, X), []);
  const sig = [F, V].filter(Boolean), Q = C.slice(), body = Q.shift(); if (body) sig.push(body);
  // Il manque un signe : les glucides s'ils sont trop bas, sinon un deuxième signe du corps.
  if (sig.length < 3) { const c = bsTry(() => bsCarb(end), null); if (c && c.g < 3.8) sig.push({dom: 'assiette', go: 'fuel', w: 2.2, neg: true, v: fx(c.g, 1), u: 'g/kg', t: 'de glucides les jours durs, vise 4', ti: '', why: `${Math.round(c.c)} g en moyenne, sur ${c.n} jours à deux séances.`}); }
  while (sig.length < 3 && Q.length) { const q = Q.shift(); if (q.go !== body?.go) sig.push(q); }
  // Du plus important au moins important : ce qui empêche de courir, puis la vitesse, la force, l'assiette et le corps.
  const O = {vite: 1, force: 2, assiette: 3, corps: 4}, al = x => x.neg && (x.pv || x.w >= 20) ? 0 : O[x.dom]; sig.sort((p, q) => al(p) - al(q));
  return {end, from: addDays(end, -6), A, N, X, sig, title: bsTitle(F, V, body, A, N, X, end), todo: end === TODAY ? bsTry(() => bsTodo(end, A, N, X, C), []) : []};
}
function bsTitle(F, V, C, A, N, X, end) {
  if (X?.recent) return X.red || X.low ? 'Priorité : guérir' : 'Un rhume à surveiller'; if (X?.early) return 'Attention, infection possible';
  const none = A.gym + A.track === 0, ratio = A.load && N.load ? A.load / N.load : 1, all = bsTry(() => reuWeek(end).T.v, null);
  const a = F?.up && V?.up ? (V.ti === 'Plus rapide' ? 'Plus fort et plus rapide' : 'Plus fort, plus propre') : F?.up ? F.ti : V?.up ? V.ti : F?.neg ? F.ti : none ? (A.recN < 3 && A.sleepN < 3 ? 'Pas assez de données' : 'Semaine de repos') : F?.ti || V?.ti || (ratio <= .7 ? 'Semaine légère' : all >= 99 ? 'Semaine complète' : 'Semaine de travail');
  return C?.ti ? `${a}, ${C.ti}` : a;
}

/* ---------- les 7 jours qui viennent : Séances, Repas, Récup ----------
   Une ligne par famille, la plus importante d'abord, toujours tirée de ses chiffres. g : le graphique de la page Bilan ; why : d'où ça vient. */
var BSF = {S: ['Séances', 'cal'], N: ['Repas', 'fuel'], R: ['Récup', 'met:recovery']};
// Un jour sans séance, mais dur quand même, coincé entre deux jours à fond (son cours du mardi) : [jour, effort].
function bsSand(end) {
  for (let i = 1; i <= 7; i++) { const k = addDays(end, -i), e = effortDay(k) || 0; if (e < 12 || kindDone(k, 'gym') || kindDone(k, 'track')) continue;
    if ([-1, 1].every(s => { const q = addDays(k, s); return q <= end && (effortDay(q) || 0) >= 14; })) return [k, Math.round(e)]; }
  return null;
}
function bsTodo(end, A, N, X, C) {
  const out = [], add = (f, w, t, s, g, why, go) => out.push({f, w, t, s, g, why: why || '', go: go || BSF[f][1], say: BSF[f][0]});
  const up = A.load && N.load ? A.load / N.load : 0, dL = Math.round((up - 1) * 100), L = `Charge ${dL < 0 ? '−' : '+'}${Math.abs(dL)} %`, r = bsTry(crsNext, null), j = r ? daysBetween(TODAY, r.d) : 99, pain = C.find(x => x.pv), rec = A.recN >= 3 ? Math.round(A.rec) : null, nr = N.rec != null ? Math.round(N.rec) : null;
  // Séances : la semaine entière, jamais une séance en particulier.
  if (X?.recent) add('S', 40, X.red ? 'Aucun entraînement' : X.low ? 'Repos ou marche' : 'Léger, rien à fond', X.red ? 'Reprise 24 h après, médecin après 3 jours' : X.low ? 'Signes sous le cou : reprise sur 2 à 3 jours' : 'Au-dessus du cou seulement', '', '', 'sick');
  else if (X?.early) add('S', 30, '2 jours sans rien à fond', `Pouls +${Math.round(X.dR)}, VFC −${Math.round(-X.dH)} % : infection possible`, 'rhr', '', 'met:rhr');
  else if (pain) add('S', 9, `Ménage ${bsZone(pain.z).t}`, `${pain.v} : sous 3, tu remontes la charge`, 'pain:' + pain.z, 'À 3 sur 10 ou plus, on baisse ce qui charge cette zone.', 'pain');
  else if (j === 0) add('S', 7, 'Ta course, puis 2 jours faciles', 'Après une course à fond, la force revient en 48 à 72 h', 'load', '');
  else if (j === 1) add('S', 7, 'Arrive frais, pas fatigué', 'Course demain : rien qui fatigue d\'ici là', 'load', BS_TAP);
  else if (j >= 2 && j <= 7) add('S', 7, 'Arrive frais, pas fatigué', `Course dans ${j} jours : moitié moins, toujours à fond`, 'load', BS_TAP);
  else if (j <= 16) add('S', 6.5, 'Moins de volume, même vitesse', `Course dans ${j} jours${dL >= 10 ? `, charge à +${dL} %` : ''}`, 'load', BS_TAP);
  else if (up >= 1.3) add('S', 6, 'Redescends d\'un cran', `Environ ${Math.max(15, Math.round((1 - 1 / up) * 20) * 5)} % de volume en moins, même vitesse`, 'load', 'Une hausse aussi rapide se paie les semaines d\'après : on revient vers sa normale.');
  else if (!(A.gym + A.track) && !bsTry(() => [...Array(8)].some((_, i) => planForK(addDays(TODAY, i), 'gym') || planForK(addDays(TODAY, i), 'track')), true)) add('S', 5, 'Place tes séances', 'Rien de prévu dans les 7 jours', '', '');
  else if (up && up <= .7 && (rec == null || rec >= (nr || 50))) add('S', 2.5, 'Tu peux en remettre', `${L} face à ton mois${rec != null ? `, récup ${rec} %` : ''}`, 'load', '');
  else add('S', 1.5, up ? 'Garde ce rythme' : 'Reprends en douceur', up ? `Charge dans ta normale, ${A.gym + A.track} séance${A.gym + A.track > 1 ? 's' : ''}` : 'Pas encore assez de semaines notées', up ? 'load' : '', '');
  // Repas : assez, puis des glucides les jours durs. Pas de repas de course à tester pour un 60 m (Oscar, 29 décembre).
  const cb = bsTry(() => bsCarb(end), null), g = cb ? Math.min(120, Math.round((4 * cb.kg - cb.c) / 10) * 10) : 0, need = bsTry(() => bsMean(wkDays(end).map(k => fuelOk(k) ? fuelGoal(k).kcal : null)), null), miss = need && A.kcal ? Math.round(need * (1 - A.kcal) / 50) * 50 : 0;
  // La balance a le dernier mot : « mange plus » seulement si le poids baisse vraiment (0,4 kg ou plus en 3 semaines).
  const w0 = bsTry(() => avgN('weight', 7, addDays(end, -21)), null), w1 = bsTry(() => avgN('weight', 7, end), null), dw = w0 && w1 ? w1 - w0 : null;
  // v256 : perdre 0,4 kg en 3 semaines arrive souvent par hasard (eau, sel, glycogène). On ne le dit donc que si les 6 semaines
  // baissent aussi (la pente de engFit), et le chiffre vient de la balance, pas du journal qui se remplit avec son menu.
  const f6 = bsTry(() => energyWeek(end).fit, null), six = !f6 || f6.n < 28 || f6.kg * 42 <= -.4, bal = dw == null || !f6 ? miss : Math.min(miss, Math.round(-dw / 21 * f6.rho / 50) * 50);
  if (A.foodN >= 4 && A.kcal < .9 && bal >= 150 && six && (dw == null || dw <= -.4)) add('N', 6.2, `${fx(bal)} kcal de plus par jour`, dw == null ? `Tu manges ${Math.round(A.kcal * 100)} % de ce que tu dépenses` : `Ton poids baisse : − ${fx(-dw, 1)} kg en 3 semaines`, 'kcal', 'Manquer d\'énergie longtemps abîme les os et la vitesse (REDs, CIO 2023).');
  else if (g >= 30) add('N', 5.5, `${g} g de glucides en plus`, `Les jours à deux séances : ${fx(cb.g, 1)} g par kilo, vise 4`, 'carb', 'Jours durs d\'un sprinteur : 4 à 6 g par kilo (Burke 2019).');
  else if (A.prot && cb && A.prot / cb.kg < 1.6) add('N', 5, `${Math.max(10, Math.round((1.8 * cb.kg - A.prot) / 5) * 5)} g de protéines en plus`, `${fx(A.prot / cb.kg, 1)} g par kilo, vise 1,8`, 'prot', 'Entre 1,6 et 2,2 g par kilo (Morton 2018).');
  else if (A.kcal) add('N', 1.2, 'Garde ces repas', `${Math.round(A.kcal * 100)} % de tes besoins, ${Math.round(A.prot)} g de protéines`, 'kcal', '');
  // Récup : ce qui empêche d'être frais les jours à fond.
  if (!X?.recent && !X?.early) { const sd = bsTry(() => bsSand(end), null), nv = bsTry(() => en3Nerve(Date.now()), null), nk = bsTry(en3Next, null), dH = A.hrv && N.hrv ? (A.hrv / N.hrv - 1) * 100 : 0;
    if (rec != null && nr != null && rec <= nr - 8) add('R', 5.8, 'Deux jours faciles d\'abord', `Récup ${rec} %, ta normale est à ${nr} %`, 'rec', '');
    else if (dH <= -7) add('R', 5, 'Deux jours faciles d\'abord', `VFC ${Math.round(A.hrv)} ms, ta normale est à ${Math.round(N.hrv)}`, 'hrv', '', 'met:hrv');
    else if (sd) add('R', 4.8, `Un ${new Date(sd[0] + 'T12:00').toLocaleDateString('fr-FR', {weekday: 'long'})} plus facile`, `Effort ${sd[1]} entre deux jours à fond`, 'eff', 'Après des sprints et des squats lourds, la force revient en 48 à 72 h (Thomas 2018).', 'met:effort');
    else if (A.b2b >= 2) add('R', 4.4, 'Un jour facile entre deux jours durs', `${A.hard} jours durs cette semaine, dont ${A.b2b + 1} collés`, 'eff', 'Après des sprints et des squats lourds, la force revient en 48 à 72 h (Thomas 2018).', 'met:effort');
    else if (nv && nk && nv.pc < 85) add('R', 3, 'Rien à fond avant ' + (nk === TODAY ? 'ce soir' : bsDay(nk)), `Fraîcheur à ${Math.round(nv.pc)} %`, 'eff', '', 'met:effort');
    else if (rec != null) add('R', 1, rec >= (nr || 0) + 5 ? 'Tu récupères bien, garde ça' : 'Ta récup suit', `Récup ${rec} %${nr != null ? `, ta normale est à ${nr} %` : ''}`, 'rec', ''); }
  return out.sort((a, b) => b.w - a.w);
}
// Deux semaines d'affûtage : la règle et sa preuve (résumé lu le 26 décembre 2026).
var BS_TAP = '2 semaines avant une course : 41 à 60 % de volume en moins, sans ralentir (27 études, Bosquet 2007).';

/* ---------- la carte ---------- */
function bsRange(from, end) { const f = o => k => new Date(k + 'T12:00').toLocaleDateString('fr-FR', o), m = f({month: 'short'}), n = k => +k.slice(8); return `${n(from)}${from.slice(0, 7) === end.slice(0, 7) ? '' : ' ' + m(from)} – ${n(end)} ${m(end)}`; }
function bsSigs(L) { return L.map(s => `<div${s.neg ? ' class="neg"' : ''}><b>${esc(s.v)}${s.u ? `<small>\u202f${esc(s.u)}</small>` : ''}</b><span>${esc(s.t)}</span></div>`).join(''); }
function bsRow(x) { return `<li data-bsgo="${esc(x.go)}" role="button" tabindex="0"><i class="f${x.f}">${esc(BSF[x.f][0])}</i><span><b>${esc(x.t)}</b><em>${esc(x.s)}</em></span></li>`; }
// Le bilan ne dit « mis à jour » que si son texte a changé, et dit pourquoi (sur la page Bilan).
function bsUpd(C) {
  const txt = JSON.stringify([C.title, C.sig.map(s => s.v + s.u + s.t), C.todo.map(x => x.f + x.t + x.s)]), sig = wkSig(), old = wkStore(); let upd = old?.upd || null;
  if (!old || old.txt !== txt) { const why = old?.sig ? Object.keys(WK_WHY).filter(k => old.sig[k] !== sig[k]).map(k => WK_WHY[k]) : []; upd = old ? {at: Date.now(), why} : null; wkStore({txt, sig, upd, fresh: !!old}); }
  else if (JSON.stringify(old.sig) !== JSON.stringify(sig)) wkStore({...old, sig});
  return upd && Date.now() - upd.at < 6 * 3600e3 ? upd : null;
}
function wkCard() {
  if (typeof hautSync === 'function') setTimeout(hautSync, 0);
  const C = bsTry(() => bsWeek(TODAY), null); if (!C) return ''; BSC = C; const upd = bsTry(() => bsUpd(C), null);
  return `${typeof reuHome === 'function' ? reuHome() : ''}<section class="wk wkb${upd && wkStore()?.fresh ? ' wkupd' : ''}" data-bilan role="button" tabindex="0" aria-label="Bilan de la semaine : ouvrir"><div class="wk-h"><span class="wk-hl"><span class="eyebrow">Bilan de la semaine</span><small>${esc(bsRange(C.from, TODAY))} ›</small></span>${sayBtn()}</div>
    <h2 class="wk-t">${esc(C.title)}</h2>${C.sig.length ? `<div class="wk-s" style="--n:${C.sig.length}">${bsSigs(C.sig)}</div>` : ''}
    ${C.todo.length ? `<div class="wk-n"><span class="eyebrow">Pour les 7 jours qui viennent</span><ol>${C.todo.map(bsRow).join('')}</ol></div>` : ''}</section>${typeof rapHome === 'function' ? bsTry(rapHome, '') : ''}`;
}
// Où mène une ligne : sa séance, l'exercice, la courbe…
function bsGo(g) {
  if (g.startsWith('cmenu:')) { cmPane(g.slice(6)); return; }
  if (g.startsWith('prp:')) { prpPane(...g.slice(4).split('|')); return; }
  if (g === 'rit') { ritPane(); return; }
  const i = g.indexOf(':'), w = i < 0 ? g : g.slice(0, i), a = i < 0 ? '' : g.slice(i + 1);
  if (w === 'plan') { const s = document.createElement('button'); s.dataset.tplanv = a; s.hidden = true; document.body.append(s); s.click(); s.remove(); }
  else if (w === 'ex') exView(a); else if (w === 'rq') rqPane(a); else if (w === 'vid') TV.open(a); else if (w === 'crs') crsPane(a);
  else if (w === 'met') { if (a === 'effort') groupPane('eff'); else openSheet('detail', a); }
  else if (w === 'live') openLive(); else if (w === 'courses') crsList(); else if (w === 'film') flmPane(a); else if (w === 'mental') mnOpen(); else if (w === 'profil') { closeAllPanes(); go('X'); }
  else if (w === 'gear') { if (typeof gearPane === 'function') gearPane(); } else if (w === 'sp4') { if (typeof sp4Pane === 'function') sp4Pane(); }
  else if (w === 'fuel') { closeAllPanes(); go('N'); } else if (w === 'cal') { closeAllPanes(); go('T'); }
  else if (w === 'prog') { closeAllPanes(); go('T'); S.ttab = 'progress'; renderMod(true); }
  else if (w === 'pain' || w === 'sick') { closeAllPanes(); go('R'); }
}
document.addEventListener('click', e => { const b = e.target.closest?.('[data-bsgo]'); if (!b) return; e.preventDefault(); e.stopPropagation(); try { oneHap(6); } catch (er) {} bsGo(b.dataset.bsgo); }, true);
document.addEventListener('keydown', e => { const b = (e.key === 'Enter' || e.key === ' ') && e.target.matches?.('[data-bsgo]') && e.target; if (!b) return; e.preventDefault(); e.stopPropagation(); bsGo(b.dataset.bsgo); }, true);

/* ---------- la place : tout l'accueil tient entre l'heure et la barre du bas, et reste centré ----------
   Trop haut : on resserre par étapes (hf1 à hf5, dans one.css). Trop court : la place en trop se partage, un peu entre les blocs
   (--hg), le reste en haut et en bas (--ht). Quand un bloc s'en va (une ligne cochée), les autres glissent à leur nouvelle place. */
var HMF = {k: '', l: 0, g: 0, t: 0};
function hmKids(h) { return [...h.children].filter(x => x.offsetHeight && !x.classList.contains('wk-sp')); }
function hmFit(glide) {
  const h = document.querySelector('#home-view #hm'), bar = document.getElementById('one-tabs'), el = h?.querySelector('.wkb'); if (!h) return;
  const lv = l => { for (let i = 1; i < 6; i++) h.classList.toggle('hf' + i, i <= l); }, pc = document.documentElement.classList.contains('pc');
  const typing = el && WKT.raf && el.classList.contains('wk-grow'), old = glide ? hmKids(h).map(x => [x, x.getBoundingClientRect().top]) : [];
  if (typing) { el.classList.remove('wk-grow'); el.style.height = ''; h.querySelectorAll('.wk-sp').forEach(x => x.remove()); wkReveal(el, WKT.total); }
  h.style.setProperty('--hg', '0px'); h.style.setProperty('--ht', '0px'); lv(0);
  const b = bar?.getBoundingClientRect(), end = !pc && b && b.top > innerHeight / 2 ? b.top - 8 : innerHeight - (pc ? 32 : 84), low = () => Math.max(0, ...hmKids(h).map(x => x.getBoundingClientRect().bottom));
  let l = 0; while (low() > end && l < 5) lv(++l); h.classList.toggle('hfx', low() > end + 4);
  const n = hmKids(h).length, free = Math.max(0, end - low()), g = l ? 0 : Math.min(18, free / (n + 1)), top = Math.max(0, Math.min(90, (free - g * (n - 1)) / 2));
  h.style.setProperty('--hg', g.toFixed(1) + 'px'); h.style.setProperty('--ht', top.toFixed(1) + 'px'); HMF.l = l; HMF.g = g; HMF.t = top;
  if (typing) wkStart(el, true);
  if (glide && !matchMedia('(prefers-reduced-motion: reduce)').matches) for (const [x, y] of old) { if (!x.isConnected) continue; const d = y - x.getBoundingClientRect().top; if (Math.abs(d) > 1) x.animate([{transform: `translateY(${d}px)`}, {transform: 'none'}], {duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)'}); }
}
// À chaque nouveau dessin de l'accueil : on ne remesure que si un bloc a changé.
function hmFitNew(glide) {
  const h = document.querySelector('#home-view #hm'); if (!h || h.querySelector('.wkb:not(.wk-go)') || !h.querySelector('.wkb')) return;
  const k = [innerWidth, innerHeight, S.lang, ...[...h.children].filter(x => !x.classList.contains('wk-sp')).map(x => x.className.split(' ').slice(0, 2) + (x.matches('.rap') ? x.textContent.length : ''))].join('|');
  if (h._fit && HMF.k === k) return; const first = !h._fit; HMF.k = k; h._fit = 1; hmFit(glide || !first);
}
// La copie qui glisse sous le pouce : la même place que la vraie page.
function hmFitHtml(h) { if (!h) return; for (let i = 1; i <= HMF.l; i++) h.classList.add('hf' + i); h.style.setProperty('--hg', HMF.g.toFixed(1) + 'px'); h.style.setProperty('--ht', HMF.t.toFixed(1) + 'px'); }
addEventListener('resize', () => { clearTimeout(HMF.w); HMF.w = setTimeout(() => { if (S.mod === 'home') { HMF.k = ''; hmFitNew(); } }, 120); });

/* ---------- le haut-parleur : lire le bilan à voix haute ----------
   Phrase par phrase, avec de vraies pauses, et ce qui est lu s'éclaire. La meilleure voix de l'appareil (sayVoice, one-outils.js). */
var SAY = {on: false, t: 0};
function sayIc() { return '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M4 9.5h3.2L12 5.500v13l-4.800-4H4z" fill="currentColor"/><path d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.600a7.600 7.600 0 0 1 0 10.800" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round"/></svg>'; }
function sayStopIc() { return '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><rect x="6.500" y="6.500" width="11" height="11" rx="2.500" fill="currentColor"/></svg>'; }
function sayBtn() { return `<button type="button" class="wk-say" aria-label="Écouter le bilan">${sayIc()}</button>`; }
// Le texte pour l'oreille : unités et abréviations dites en entier.
function sayClean(s) {
  return (' ' + s + ' ').replace(/\s+/g, ' ').replace(/(\d+) ?h ?(\d\d)\b/g, '$1 heures $2').replace(/(\d+) ?h\b/g, '$1 heures').replace(/(\d+) ?min\b/g, '$1 minutes').replace(/km\/h/g, 'kilomètres heure').replace(/g\/kg/g, 'grammes par kilo')
    .replace(/(\d+(?:,\d+)?) ?\/ ?(\d+)/g, '$1 sur $2').replace(/ ?× ?/g, ' fois ').replace(/ · /g, ', ').replace(/(\d+(?:,\d+)?) ?kcal/g, '$1 calories').replace(/(\d+(?:,\d+)?) ?kg\b/g, '$1 kilos').replace(/(\d+(?:,\d+)?) ?g\b/g, '$1 grammes').replace(/(\d+(?:,\d+)?) ?m\b/g, '$1 mètres').replace(/(\d+(?:,\d+)?) ?ms\b/g, '$1 millisecondes').replace(/(\d+(?:,\d+)?) ?s\b/g, '$1 secondes')
    .replace(/(\d) ?°/g, '$1 degrés').replace(/ ?% ?/g, ' pour cent ').replace(/\bbpm\b/g, 'battements').replace(/\bpts\b/g, 'points').replace(/\brép\./g, 'répétitions').replace(/\bVFC\b/g, 'V F C').replace(/\bRPE\b/g, 'R P E').replace(/\+ ?(?=\d)/g, 'plus ').replace(/− ?(?=\d)/g, 'moins ').replace(/ ?[›→] ?/g, ', ').replace(/[«»"]/g, '').replace(/ +([,.])/g, '$1').trim();
}
// Ce qui se lit, et le bout de page qui s'éclaire pendant ce temps.
function sayPlan(box) {
  const P = [], q = s => box.querySelector(s), qa = s => [...box.querySelectorAll(s)], add = (el, s, gap = 420, rate = .95) => { s = s.trim(); if (s) P.push({el, s: s.replace(/([^.!?:])$/, '$1.'), gap, rate}); }, tx = e => e?.textContent.replace(/\s+/g, ' ').trim() || '';
  const C = BSC, home = box.closest('#hm'), r = home && home.querySelector('.reu-n .num'); if (r) add(home.querySelector('.reu-t'), `Ta préparation de la semaine : ${tx(r)} pour cent`, 480, .93);
  add(q('.wk-t, .bln-h'), tx(q('.wk-t, .bln-h')), 620, .9);
  qa('.wk-s > div, .bp-s .bp-t').forEach(d => add(d, `${tx(d.querySelector('b'))} ${tx(d.querySelector('span'))}`, 380));
  const L = qa('.wk-n li, .bp-a .bp-t2'); if (L.length) { add(q('.wk-n .eyebrow, .bs-al'), 'Pour les sept jours qui viennent', 480, .93); L.forEach((li, i) => { const x = C?.todo[i]; add(li, `${x ? x.say + ' : ' : ''}${tx(li.querySelector('b'))}. ${tx(li.querySelector('em'))}`, 480); }); }
  return P;
}
function sayStop() { SAY.on = false; clearTimeout(SAY.t); try { speechSynthesis.cancel(); } catch (e) {} document.querySelectorAll('.say-on').forEach(x => x.classList.remove('say-on')); document.querySelectorAll('.wk-say').forEach(b => { b.classList.remove('on'); b.innerHTML = sayIc(); b.setAttribute('aria-label', 'Écouter le bilan'); }); }
function sayGo(box, b) {
  if (!('speechSynthesis' in window)) { toast('La lecture à voix haute n\'est pas disponible ici'); return; }
  if (SAY.on) { sayStop(); return; }
  const P = sayPlan(box), en = S.lang === 'en', v = en ? speechSynthesis.getVoices().find(x => /^en/i.test(x.lang)) : sayVoice(); if (!P.length) return;
  SAY.on = true; b.classList.add('on'); b.innerHTML = sayStopIc(); b.setAttribute('aria-label', 'Arrêter la lecture'); speechSynthesis.cancel(); let i = 0;
  const next = () => { if (!SAY.on) return; document.querySelectorAll('.say-on').forEach(x => x.classList.remove('say-on')); if (i >= P.length) { sayStop(); return; }
    const p = P[i++], u = new SpeechSynthesisUtterance(en ? p.s : sayClean(p.s)); u.lang = v?.lang || (en ? 'en-GB' : 'fr-FR'); if (v) u.voice = v; u.rate = p.rate; if (p.el?.isConnected) p.el.classList.add('say-on');
    u.onend = () => { SAY.t = setTimeout(next, p.gap); }; u.onerror = () => { SAY.t = setTimeout(next, 120); }; speechSynthesis.speak(u); };
  // Les voix se chargent un peu après l'ouverture : la première fois, on les attend.
  if (!speechSynthesis.getVoices().length) setTimeout(next, 300); else next();
}
document.addEventListener('click', e => { const b = e.target.closest?.('.wk-say'); if (!b) { if (SAY.on && e.target.closest?.('[data-bilan], [data-bsgo], #one-tabs, [data-reussite]')) sayStop(); return; } e.preventDefault(); e.stopPropagation(); sayGo(b.closest('.wkb, .bln'), b); }, true);
document.addEventListener('visibilitychange', () => { if (document.hidden && SAY.on) sayStop(); });
