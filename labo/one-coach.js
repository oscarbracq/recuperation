/* ================= Coach training (ordinateur) =================
   Un carré « Coach training » à côté de « Planification », sur ordinateur seulement. On lui donne ce qu'un coach
   demande (objectif, échéance, durée, séances par semaine, salle, contraintes) ; l'appli ajoute tout ce qu'elle sait
   déjà (saison, douleurs, créneaux du planning, maxima, séances récentes, récupération, matériel des salles).
   Avec l'abonnement Claude (pas d'API payante) : « Demander à Claude » copie la demande complète, à coller dans Claude
   (onglet Code, où le skill « prepa-physique » est installé). Claude répond par un bloc de séances ; on le recolle ici,
   on voit les séances, puis « Envoyer dans le planning » les crée et les cale sur leurs jours. */
const CTR = {goal: '', until: '', comp: '', fit: true, weeks: 4, per: 3, gyms: GYMS.map(g => g[0]), notes: '', paste: '', parsed: null, err: ''};
function coachChip() { return typeof isPC === 'function' && isPC() ? `<button type="button" class="seachip coachchip" data-coachtr aria-label="Coach muscu : créer des séances de musculation"><span>Coach</span><b>Muscu</b></button>` : ''; }
// « Une salle par période », écrite pour le préparateur physique : la même règle dans toutes les demandes.
function perRule() {
  const B = proBlocks(seasonOf()).filter(b => b.to >= TODAY).slice(0, 6), now = perGym(TODAY), st = b => b.gym ? `${b.gym} (choisie par lui : tu la gardes)` : perMost(b) ? `${perMost(b)} (ses séances y sont déjà)` : 'à choisir';
  return `UNE SALLE PAR PÉRIODE (règle d'Oscar, très importante) : dans un même bloc de la saison, toutes les séances de musculation se font dans la MÊME salle. On ne change de salle qu'en changeant de bloc. Un exercice manque dans cette salle : prends son remplaçant, ne change pas de salle pour lui. La maison (maison) reste possible les jours où la salle est fermée.
Salle de chaque bloc : ${B.map(b => `${b.name} (${b.from} → ${b.to}) = ${st(b)}`).join(' ; ')}.
Un bloc « à choisir » : la salle qui a le matériel le plus utile à ce bloc ; à égalité, ${gymName(now)} (${now}), où il s'entraîne en ce moment.
Plus et moins : ${Object.entries(GYM_PM).map(([g, [p, m]]) => `${g} : + ${p} ; − ${m}`).join(' | ')}.
Nouveau matériel : ${Object.entries(GYM_NEW).filter(x => x[1][0] >= TODAY).map(([g, [, L]]) => `${g} : ${L.filter(id => EXI[id]).map(id => `${id} (${exLow(id)})`).join(', ')}`).join(' | ')}.`;
}
/* Les séances reçues d'un même bloc vont toutes dans la même salle : celle qu'il a choisie pour ce bloc ; bloc déjà commencé,
   celle où il s'entraîne ; sinon celle que le coach donne au bloc, sinon la plus fréquente. La maison reste la maison.
   Rend les séances remises dans la bonne salle ; perAlign.to = la salle de chaque bloc touché. */
function perAlign(ses, se, blocks, gs) {
  const out = [], ok = g => g && g !== 'maison' && gs.includes(g); perAlign.to = [];
  for (const b of proBlocks(se)) {
    const L = ses.filter(s => s.date >= b.from && s.date <= b.to && s.gym !== 'maison'); if (!L.length) continue;
    const c = {}; for (const s of L) c[s.gym] = (c[s.gym] || 0) + 1;
    const own = (blocks || []).find(x => x.from >= b.from && x.from <= b.to && ok(x.gym))?.gym, g = [b.gym, b.from <= TODAY ? perMost(b) : null, own, ...Object.keys(c).sort((x, y) => c[y] - c[x])].find(ok); if (!g) continue;
    perAlign.to.push({...b, g}); for (const s of L) if (s.gym !== g) { s.gym = g; out.push(s); }
  }
  return out;
}
const ctMonday = () => { let d = addDays(TODAY, 1); while (dow(d) !== 1) d = addDays(d, 1); return d; };
// Le départ du programme : le lundi qui suit la dernière séance déjà calée (de ce type), jamais en milieu de semaine.
function ctStart(kind) { const D = S.tset?.dated || {}; let last = null;
  for (const [k, v] of Object.entries(D)) { const day = k.slice(0, 10), tr = k.endsWith('|t') || planOf(v)?.kind === 'track'; if (day < TODAY || (kind === 'track') !== tr || !planOf(v) || planOf(v).deleted) continue; if (!last || day > last) last = day; }
  let d = addDays(last || TODAY, 1); while (dow(d) !== 1) d = addDays(d, 1); return d; }
// Le nombre de semaines, du lundi de départ à la semaine de la compétition (comprise).
const ctWkTxt = (kind, comp) => { const st = ctStart(kind), w = ctWeeks(st, comp); return `Départ : ${fmtShort(st)}${w ? ` · ${w} semaine${w > 1 ? 's' : ''} jusqu'à la compétition (sa semaine comprise)` : ' · mets la date de la compétition pour calculer les semaines'}`; };
const ctWeeks = (start, comp) => comp && comp >= start ? Math.floor(daysBetween(start, comp) / 7) + 1 : null;
function ctContext() {
  const L = [], n = seasonNow(TODAY), start = ctStart('gym'), days = [...Array(CTR.weeks * 7)].map((_, i) => addDays(start, i));
  L.push(`Aujourd'hui : ${TODAY}. Les séances commencent le lundi ${start} (${CTR.weeks} semaines).`);
  if (n && !n.before && !n.after) L.push(`Saison : bloc « ${n.name} », semaine ${n.week} sur ${n.of}${n.goal ? ' (' + n.goal + ')' : ''}${n.comp != null ? `, compétition dans ${n.comp} jour${n.comp > 1 ? 's' : ''}` : ''}.`);
  if (crsLine()) L.push(crsLine());
  const se = S.tset?.season?.blocks || []; if (se.length) L.push('Blocs de la saison : ' + se.map(b => `${b[0]} ${b[1]} sem.`).join(' → ') + '.');
  const slots = days.filter(k => planHas(k, 'muscu')).map(k => { const b = dayPlan(k).find(x => x.c === 'muscu'); return `${k} (${DAYS_FR?.[dow(k)] || ''} ${b ? b.a + '-' + b.b : ''})`; });
  L.push('Créneaux de musculation du planning : ' + (slots.join(', ') || 'aucun : propose lundi, mercredi, vendredi 10 h') + '.');
  const sp = days.filter(k => planHas(k, 'athle')).map(k => { const b = dayPlan(k).find(x => x.c === 'athle'); return `${k} ${b ? b.a : ''}`; });
  if (sp.length) L.push('Séances de sprint du coach (le soir) : ' + sp.join(', ') + '.');
  try { const t = sp4Gym(); if (t) L.push(t); } catch (e) {}
  const P = {}; for (let i = 0; i < 14; i++) { const k = addDays(TODAY, -i); for (const [z, v] of Object.entries(pains(k) || {})) if (+v > 0) P[z] = Math.max(P[z] || 0, +v); }
  L.push('Douleurs des 14 derniers jours : ' + (Object.keys(P).length ? Object.entries(P).map(([z, v]) => `${z} ${v}/10`).join(', ') : 'aucune') + '.');
  const pr = S.profile || {}; if (pr.injury || pr.notes) L.push('Profil : ' + [pr.injury, pr.notes].filter(Boolean).join(' · ').slice(0, 600));
  const rm = MAIN_LIFTS.concat(['halfsquat', 'bss', 'legpress']).map(id => { const r = rmOf(id)?.kg; return r ? `${exOf(id).n} ${fx(r)} kg` : ''; }).filter(Boolean);
  if (rm.length) L.push('Maxima (estimés ou testés) : ' + rm.join(', ') + '.');
  if (typeof xForCoach === 'function') try { L.push('Tests faits dans l\'appli :\n' + xForCoach() + '\n' + xCoachRule); } catch (e) {}
  const lg = logs().filter(l => l.kind === 'gym' && l.date >= addDays(TODAY, -28)).slice(0, 8).map(l => `${l.date} ${l.name} (RPE ${l.rpe || '–'})`);
  if (lg.length) L.push('Séances de muscu des 4 dernières semaines : ' + lg.join(' ; ') + '.');
  try { const k = lastKey('hrv'), r = k ? recovery(k) : null; if (r) L.push(`Récupération du jour : ${r.score} %.`); } catch (e) {}
  const gs = CTR.gyms.length ? CTR.gyms : ['dmarcq'];
  L.push(gs.length > 1 ? `Salles possibles : ${gs.map(gymName).join(', ')}. Une séance se fait dans UNE seule salle, avec seulement son matériel (pas de matériel d'une autre salle dans la même séance).` : `Salle : ${gymName(gs[0])}.`);
  L.push(perRule());
  for (const g of gs) L.push(`Matériel de ${gymName(g)} (identifiant de salle « ${g} », identifiants de l'appli) : ${GYM_EQ[g].join(', ')}.`);
  // A machine weighs differently in each gym: its max is the one of that gym. And the variant he does in each gym.
  for (const g of gs) { const mm = [...MACH].filter(id => EXI[id] && gymHas(g, id)).map(id => { const r = rmOf(id, '', g)?.kg; return r ? `${exOf(id).n} (${id}) ${fx(r)} kg` : ''; }).filter(Boolean);
    if (mm.length) L.push(`Maxima sur machine à ${gymName(g)} (chaque salle a ses propres machines) : ${mm.join(', ')}.`); }
  const gv = gs.flatMap(g => Object.keys({...(GYM_VAR0[g] || {}), ...(S.tset?.gymVar?.[g] || {})}).map(b => { const v = gymVarOf(g, b); return v ? `à ${gymName(g)}, ${exOf(b).n} (${b}) se fait en ${exOf(v).n.toLowerCase()} (${v}), avec son propre max` : ''; })).filter(Boolean);
  if (gv.length) L.push('Variantes par salle (mets directement l\'identifiant de la variante) : ' + gv.join(' ; ') + '.');
  return L.join('\n');
}
function ctPrompt() {
  return `Utilise le skill « prepa-physique » (préparateur physique et coach de musculation d'Oscar). ${DL_SK2} Crée ses séances de musculation pour les ${CTR.weeks} prochaines semaines.

Ce qu'Oscar demande :
- Objectif : ${CTR.goal || 'progresser en sprint (60 m en salle, 100 m dehors) et durer, sans se blesser'}
- Échéance : ${CTR.until || 'la prochaine compétition de la saison'}${CTR.comp ? `
- Date de la compétition visée : ${CTR.comp}` : ''}
- Séances de musculation par semaine : ${CTR.per}
- Notes : ${CTR.notes || 'aucune'}

Ce que l'appli sait déjà :
${ctContext()}

Règles : ne donne pas d'échauffement, l'appli le choisit selon la séance et la salle ("warm" seulement s'il faut vraiment l'imposer, avec "preset":"coach") ; un retour au calme ; toutes les séances d'un même bloc dans la MÊME salle (champ "gym" = identifiant de la salle, le même pour tout le bloc ; écris-la aussi dans "blocks"), avec uniquement les exercices faisables avec le matériel de cette salle ; identifiants d'exercices de l'appli (référence salles-et-exercices.md du skill) ; progression semaine par semaine, et une semaine allégée si le cycle le demande ; jamais de nordic ni de réception dure (périostites). Ce sont des salles commerciales, en intérieur, avec peu de place et du monde autour : pas de lancer de ballon vers l'arrière ou en hauteur, pas d'exercice qui demande beaucoup de place ou qui peut gêner les autres ; repère-les et propose une adaptation (swing kettlebell, lancer au sol, lancer contre le mur).

Format des exercices (zéro erreur, l'appli les affiche tels quels) :
- Charges : en % de son max ACTUEL ("pct"), jamais un kg fixe sous son niveau. L'appli calcule les kilos depuis son max (test ou séries récentes, le plus haut), et le max d'une machine est celui de la salle.
- Montée en charge : l'appli la calcule toute seule depuis la charge de la 1re série. Ne l'écris jamais en séries de travail (pas de « 12 × 12 puis 16 × 12 ») : toutes les séries de travail d'un exercice ont la même charge.
- Isométrie : "u":"s" et "ct":"iso", "reps" = secondes de maintien (5 = 5 secondes, jamais 5 répétitions).
- Traîneau poussé ou tiré : "reps" = mètres (ex. 10), pas 1.
- Une jambe ou un bras à la fois : "sets" = séries par côté ; l'appli fait une ligne droite et une ligne gauche.
- Récup : "rest" en secondes. Si elle change d'une série à l'autre (contraste, cluster, pyramide), ajoute "rests" : une valeur par série, ex. "rests":[90,90,180].
- RPE visé : "rpe" (un nombre, ou une liste par série). Pas de RPE inventé si le % suffit.
${CN_RULE}

Les blocs de sa saison (PPG, Foncier, PPS, Pré-compétition, Compétition) seront recalés sur ta programmation : nomme chaque séance avec son bloc (« PPS S2 · … », « Pré-compét. S1 · … », « Compét. S1 · … ») et donne dans "blocks" la date de début (un lundi) de chaque bloc qui commence pendant ou juste après ces semaines, compétition comprise.

Réponds d'abord par un tableau court par semaine, puis TERMINE par un seul bloc \`\`\`json, exactement de cette forme (Oscar le recolle dans l'appli) :
{"tnr":"plan","blocks":[{"name":"Pré-compétition","from":"AAAA-MM-JJ","gym":"dmarcq"},{"name":"Compétition","from":"AAAA-MM-JJ","gym":"dmarcq"}],"sessions":[{"date":"AAAA-MM-JJ","gym":"dmarcq","name":"PPS S2 · Force","title":"…","desc":"…","cool":{"min":5,"sel":["r_coh"]},"items":[{"ex":"halfsquat","sets":4,"reps":3,"pct":85,"rest":240,"rests":[240,240,300],"tempo":[2,0,1,0],"note":"Rapide. Repousse le sol d'un coup, stop si la barre ralentit."},{"ex":"boxjump","sets":4,"reps":3,"rest":180,"link":true,"note":"Explosif. Box à 70 % de ton max, redescends en marchant."},{"ex":"legcurl_iso1","sets":3,"reps":5,"u":"s","ct":"iso","rest":60}]}]}`;
}
function ctParse(txt) {
  CTR.err = ''; CTR.parsed = null; if (!txt.trim()) return;
  if (/"tnr"\s*:\s*"point"/.test(txt)) { CTR.paste = ''; closeAllPanes(); pointOpen(txt); return; } // la réponse du point du dimanche : elle a sa page
  const m = txt.match(/```json\s*([\s\S]*?)```/) || txt.match(/(\{[\s\S]*"sessions"[\s\S]*\})/);
  let j; try { j = JSON.parse((m ? m[1] : txt).trim()); } catch (e) { CTR.err = 'Je n\'arrive pas à lire la réponse : recolle tout le bloc json de Claude.'; return; }
  const ses = Array.isArray(j.sessions) ? j.sessions : []; if (!ses.length) { CTR.err = 'Aucune séance dans la réponse.'; return; }
  const unk = new Set(), gs = CTR.gyms.length ? CTR.gyms : ['dmarcq'];
  for (const s of ses) { if (!gs.includes(s.gym)) s.gym = gs.find(g => (s.items || []).every(it => !EXI[it.ex] || gymHas(g, it.ex))) || gs[0]; s.gym0 = s.gym;
    for (const it of s.items || []) if (!EXI[it.ex]) unk.add(it.ex); }
  CTR.blocks = Array.isArray(j.blocks) ? j.blocks.filter(b => b && /^\d{4}-\d\d-\d\d$/.test(b.from || '')) : [];
  CTR.tests = (Array.isArray(j.tests) ? j.tests : []).filter(t => t && /^\d{4}-\d\d-\d\d$/.test(t.date || '') && typeof t.id === 'string').slice(0, 20).map(t => ({id: t.id.slice(0, 12), date: t.date, why: String(t.why || '').slice(0, 90)}));
  CTR.parsed = ses.filter(s => /^\d{4}-\d\d-\d\d$/.test(s.date || '') && (s.items || []).length); CTR.unk = [...unk]; ctGyms();
}
// Un bloc à venir dont la salle change avec cette réponse : il le voit avant d'envoyer.
const ctSwap = () => (CTR.to || []).filter(b => { const was = b.gym || perMost(b); return was && was !== b.g; });
// La salle de chaque séance reçue (une par période), puis ce que cette salle n'a pas.
function ctGyms() {
  const P = CTR.parsed; if (!P?.length) return; const gs = CTR.gyms.length ? CTR.gyms : ['dmarcq'], fit = CTR.fit ? seFit(P, CTR.blocks, CTR.comp) : null;
  for (const s of P) s.gym = s.gym0; CTR.se = structuredClone(fit?.se || seasonOf()); CTR.moved = perAlign(P, CTR.se, CTR.blocks, gs); CTR.to = perAlign.to;
  for (const s of P) s.miss = [...new Set((s.items || []).filter(it => EXI[it.ex] && gymNo(it, s.gym) && !gymVarOf(s.gym, it.ex)).map(it => exOf(it.ex).n))];
}
async function ctSend() {
  const ses = CTR.parsed; if (!ses?.length) return;
  const dated = {...(S.tset.dated || {})}, now = new Date().toISOString();
  for (const s of ses) {
    const id = 'coach-' + s.date + '-' + Math.random().toString(36).slice(2, 6);
    const p = {id, kind: 'gym', name: String(s.name || 'Séance').slice(0, 60), title: s.title || '', desc: s.desc || '', items: s.items.filter(it => EXI[it.ex]), warm: s.warm?.sel?.length ? s.warm : {sel: warmDefault({kind: 'gym', gym: s.gym, items: s.items.filter(it => EXI[it.ex])}), preset: 'auto'}, cool: s.cool || null, ...(s.vers ? {vers: Object.fromEntries(['light', 'flash', 'flashx'].filter(v => Array.isArray(s.vers[v]?.items)).map(v => [v, {items: s.vers[v].items.filter(it => EXI[it.ex]), ...(s.vers[v].warm ? {warm: s.vers[v].warm} : {})}]))} : {}), updatedAt: now, coach: true};
    S.plans = {...(S.plans || {}), [id]: p}; await dbSet('plans/' + id, p); dated[s.date] = id;
  }
  const gp = {...(S.tset.gymPlan || {})}; for (const s of ses) if (s.gym) gp[dated[s.date]] = s.gym;
  // La salle d'un bloc change avec ce programme : ses autres séances à venir suivent.
  for (const b of ctSwap()) for (const {k, p} of perSes(b)) if (dated[k] === p.id || dated[k] === caleRef(p)) gp[p.id] = b.g;
  const fit = CTR.fit ? seFit(ses, CTR.blocks, CTR.comp) : null;
  await saveTset({dated, gymPlan: gp, ...(CTR.tests?.length ? {testPlan: CTR.tests} : {}), ...(CTR.se ? {season: CTR.se} : {})});
  // La compétition visée devient une course de sa liste, si elle n'y est pas déjà.
  if (S.app?.cap && /^\d{4}-\d\d-\d\d$/.test(CTR.comp || '') && CTR.comp >= TODAY && !crsOn(CTR.comp)) capMut(c => { c.steps = [...(c.steps || []), {d: CTR.comp, t: 'Course', ev: '60 m', race: true, done: false}]; }, true);
  toast(`${ses.length} séance${ses.length > 1 ? 's' : ''} envoyée${ses.length > 1 ? 's' : ''} dans le planning${fit?.changed ? ' · saison recalée' : ''}`); CTR.parsed = null; CTR.paste = ''; closeAllPanes?.(); try { renderMod(true); } catch (e) {}
}
function coachPane() {
  openPane({title: 'Coach muscu', side: true, render: () => {
    const f = (k, l, ph, t = 'text') => `<label class="ctf"><span>${l}</span><input type="${t}" data-ctk="${k}" value="${esc(String(CTR[k] ?? ''))}" placeholder="${ph}"></label>`;
    const P = CTR.parsed;
    return `<div style="margin-top:14px"></div>
      <div class="card"><span class="eyebrow">1 · Ce que tu veux</span>
        ${f('goal', 'Objectif', 'ex. 6,85 au 60 m, gagner en force sur une jambe')}
        ${f('until', 'Échéance', 'ex. championnats en salle, 7 mars')}
        ${f('comp', 'Date de la compétition visée', '', 'date')}
        <p class="small muted" data-ctwk style="margin:4px 2px 0">${ctWkTxt('gym', CTR.comp)}</p><div class="ctrow2">${f('weeks', 'Semaines', '4', 'number')}${f('per', 'Séances par semaine', '3', 'number')}</div>
        <div class="ctf"><span>Salles possibles <small>(plusieurs au choix ; une seule salle par période)</small></span><div class="chipsx">${GYMS.map(([g, n]) => `<button type="button" class="chip" data-ctgym="${g}" aria-pressed="${CTR.gyms.includes(g)}">${CTR.gyms.includes(g) ? '✓ ' : ''}${esc(n)}</button>`).join('')}</div></div>
        <label class="ctf"><span>Contraintes, envies, ce que ton coach de sprint prévoit</span><textarea data-ctk="notes" rows="3" placeholder="ex. pas de squat lourd la veille des départs, je veux plus de travail du pied">${esc(CTR.notes)}</textarea></label></div>
      <div class="card" style="margin-top:12px"><span class="eyebrow">2 · Ce que l'appli ajoute toute seule</span><pre class="ctctx">${esc(ctContext())}</pre></div>
      <button class="btn" style="margin-top:12px;width:100%" data-ctcopy>Demander à Claude (copie la demande)</button>
      <p class="small muted" style="margin:6px 2px 0">Colle-la dans Claude, onglet Code (le skill préparateur physique y est). Puis recolle sa réponse ci-dessous.</p>
      <div class="card" style="margin-top:12px"><span class="eyebrow">3 · La réponse de Claude</span><textarea data-ctk="paste" rows="5" placeholder="Colle ici toute la réponse (avec le bloc json)">${esc(CTR.paste)}</textarea>
        ${CTR.err ? `<p class="small" style="color:var(--bad);margin:6px 2px 0">${esc(CTR.err)}</p>` : ''}
        ${P ? `<div class="ctlist">${P.map(s => `<div class="row"><span class="l">${esc(cap(fmtShort(s.date)))}<span class="hint dt">${esc(s.name || '')} · ${esc(gymName(s.gym))} · ${s.items.length} exercice${s.items.length > 1 ? 's' : ''}${s.warm ? ' · échauffement' : ''}${s.miss?.length ? ` · <b style="color:var(--warn)">pas de matériel pour ${esc(s.miss.join(', '))}</b>` : ''}</span></span></div>`).join('')}</div>
          ${CTR.moved?.length ? `<p class="small" data-tip="keep" style="color:var(--fg2);margin:6px 2px 0">Une salle par période : ${CTR.moved.length > 1 ? CTR.moved.length + ' séances remises' : '1 séance remise'} à ${esc([...new Set(CTR.moved.map(s => gymName(s.gym)))].join(', '))}.</p>` : ''}
          ${ctSwap().map(b => `<p class="small" data-tip="keep" style="color:var(--fg2);margin:6px 2px 0">${esc(seLab(b.name))} passe à ${esc(gymName(b.g))}, toutes ses séances avec.</p>`).join('')}
          ${CTR.unk?.length ? `<p class="small" style="color:var(--warn);margin:6px 2px 0">Exercices inconnus de l'appli, retirés : ${esc(CTR.unk.join(', '))}</p>` : ''}
          ${(() => { const fit = seFit(P, CTR.blocks, CTR.comp); return fit?.changed ? `<div class="ctfit"><label class="ctck"><input type="checkbox" data-ctfit${CTR.fit ? ' checked' : ''}> Recaler ma saison sur ces séances</label><div class="list">${fit.rows.map(r => `<div class="row"><span class="l">${esc(seLab(r.n))}<span class="hint dt">${esc(cap(fmtShort(r.a)))} – ${esc(fmtShort(r.b))}</span></span><b class="${r.w !== r.w0 ? 'ctchg' : ''}">${r.w} sem.${r.w !== r.w0 ? ` <small>(${r.w0 ? 'avant ' + r.w0 : 'ajouté'})</small>` : ''}</b></div>`).join('')}</div></div>` : ''; })()}
          <button class="btn" style="margin-top:10px;width:100%" data-ctsend>Envoyer dans le planning (${P.length} séance${P.length > 1 ? 's' : ''})</button>` : ''}</div>`;
  }});
}
document.addEventListener('click', async e => {
  const at = q => e.target.closest?.(q); let b;
  if (at('[data-coachtr]')) { coachPane(); return; }
  if ((b = at('[data-ctgym]'))) { const g = b.dataset.ctgym; CTR.gyms = CTR.gyms.includes(g) ? (CTR.gyms.length > 1 ? CTR.gyms.filter(x => x !== g) : CTR.gyms) : [...CTR.gyms, g]; if (CTR.paste) ctParse(CTR.paste); paneRender(); return; }
  if (at('[data-ctcopy]')) { try { await navigator.clipboard.writeText(ctPrompt()); toast('Demande copiée : colle-la dans Claude'); } catch (err) { toast('Copie impossible'); } return; }
  if (at('[data-ctsend]')) { await ctSend(); return; }
});
document.addEventListener('change', e => { const fit = e.target.matches?.('[data-ctfit]'); if (fit) CTR.fit = e.target.checked; if (CTR.parsed && (fit || e.target.dataset?.ctk === 'comp')) { ctGyms(); paneRender(); } });
document.addEventListener('input', e => { const k = e.target.dataset?.ctk; if (!k) return; CTR[k] = e.target.type === 'number' ? Math.max(1, +e.target.value || 1) : e.target.value;
  if (k === 'comp') { const w = ctWeeks(ctStart('gym'), CTR.comp); if (w) { CTR.weeks = w; const i = document.querySelector('[data-ctk="weeks"]'); if (i) i.value = w; const s = document.querySelector('[data-ctwk]'); if (s) s.textContent = ctWkTxt('gym', CTR.comp); } } if (k === 'paste') { ctParse(CTR.paste); paneRender(); } });

/* La saison recalée sur la programmation du coach : les blocs passés ne bougent pas ; ceux qui viennent commencent là où
   le coach les fait commencer (champ « blocks » de sa réponse, sinon la première séance nommée « PPS », « Pré-compét. »,
   « Compét. »). Le bloc en cours s'allonge ou se raccourcit pour faire la jonction. La compétition finit à la date visée
   (ou à la date de la saison). L'écart est rattrapé par le bloc qui suit la compétition, pour que la saison d'été ne bouge pas. */
const seType = n => { const s = String(n || '').toLowerCase().normalize('NFD').replace(/\p{M}/gu, ''); return /^pre[- ]?comp/.test(s) ? 'pre' : /^comp/.test(s) ? 'comp' : /^pps/.test(s) ? 'pps' : /^ppg|^foncier/.test(s) ? 'ppg' : /^trans/.test(s) ? 'tr' : ''; };
/* Une première course au milieu de l'hiver n'arrête pas la saison (v241) : quand son grand objectif tombe dans la « transition »,
   les semaines qui les séparent redeviennent une pré-compétition puis une compétition. Le total ne change pas : l'été ne bouge pas. */
function seGoal(se, goal) {
  if (!se?.start || !se.blocks?.length || !/^\d{4}-\d\d-\d\d$/.test(goal || '')) return null;
  let d = se.start; const st = se.blocks.map(b => { const a = d; d = addDays(d, b[1] * 7); return a; });
  const i = se.blocks.findIndex((b, j) => j > 0 && seType(b[0]) === 'tr' && seType(se.blocks[j - 1][0]) === 'comp' && st[j] <= goal && goal < addDays(st[j], b[1] * 7)); if (i < 0) return null;
  const g = Math.round(daysBetween(st[i], addDays(monday(goal), 7)) / 7), left = se.blocks[i][1] - g, c = Math.min(4, Math.ceil(g / 2)); if (g < 2) return null;
  const B = se.blocks.map(b => [...b]), sea = / · (hiver|été)$/.exec(B[i - 1][0])?.[0] || ''; B[i - 1][2] = 'Affûtage · première course';
  B.splice(i, 1, ['Pré-compétition' + sea, g - c, 'Vitesse / force · moins de volume de force, plus de vitesse'], ['Compétition' + sea, c, 'Affûtage · dernières compétitions de 60 m'], ...(left > 0 ? [['Transition', left, B[i][2]]] : []));
  return {...se, blocks: B, comp: goal};
}
// Une seule fois : sa saison avait été coupée à sa première course (17 janvier), puis 8 semaines de transition jusqu'à son grand objectif.
function seFix1() {
  if (!S.tsetReady || !S.tsetSrv || !S.tset?.season?.start || S.tset.seasonFix1 || !S.rd?.app || !S.app?.cap?.date) return;
  const fx = seGoal(S.tset.season, S.app.cap.date); S.tset = {...S.tset, seasonFix1: true, ...(fx ? {seasonOld: S.tset.season, season: fx} : {})};
  dbSet('settings/training', {...S.tset, updatedAt: new Date().toISOString()}).catch(() => {}); drawSoon();
}
function seFit(ses, blocks, comp) {
  const se0 = S.tset?.season?.start ? S.tset.season : SEASON_2627(), se = structuredClone(se0), B = se.blocks; if (!B?.length) return null;
  const st = []; let d = se.start; for (const b of B) { st.push(d); d = addDays(d, b[1] * 7); } st.push(d);
  // Deux compétitions dans l'hiver : on recale celle qui est la plus proche de la date visée.
  const dC = /^\d{4}-\d\d-\d\d$/.test(comp || '') && comp > TODAY ? addDays(monday(comp), 7) : null, cL = B.map((b, i) => i).filter(i => seType(B[i][0]) === 'comp' && addDays(st[i + 1], -1) >= TODAY); if (!cL.length) return null;
  const iC = dC ? cL.reduce((a, i) => Math.abs(daysBetween(dC, st[i + 1])) < Math.abs(daysBetween(dC, st[a + 1])) ? i : a) : cL[0];
  const pC = cL.filter(i => i < iC).pop(), iN = Math.max(pC == null ? 0 : pC + 1, B.findIndex((b, i) => addDays(st[i + 1], -1) >= TODAY));   // la course d'avant ne bouge pas
  const want = {}; const put = (t, k) => { if (t && k && (!want[t] || k < want[t])) want[t] = monday(k); };
  for (const b of blocks || []) put(seType(b.name), b.from);
  for (const s of ses || []) put(seType(s.name), s.date);
  // Une programmation qui finit en pré-compétition s'arrête à la compétition : elle commence le lundi qui suit.
  const lastS = [...(ses || [])].filter(s => s.date).sort((a, b) => a.date.localeCompare(b.date)).pop();
  if (lastS && seType(lastS.name) === 'pre' && !want.comp) want.comp = addDays(monday(lastS.date), 7);
  const end0 = st[iC + 1], endC = comp && /^\d{4}-\d\d-\d\d$/.test(comp) && comp > TODAY ? addDays(monday(comp), 7) : end0;
  const ns = st.slice(); ns[iC + 1] = endC;
  for (let j = iC; j > iN; j--) { const t = seType(B[j][0]), w = want[t] && want[t] > TODAY && B.findIndex((x, i) => i > iN && seType(x[0]) === t) === j ? want[t] : null;
    ns[j] = w || addDays(ns[j + 1], -B[j][1] * 7); if (ns[j] >= ns[j + 1]) ns[j] = addDays(ns[j + 1], -7); }
  const minCur = addDays(monday(TODAY), 7); if (ns[iN + 1] < minCur) return null;   // le bloc en cours ne peut pas finir avant cette semaine
  const W = (a, b) => Math.round(daysBetween(a, b) / 7), rows = [];
  for (let j = iN; j <= iC; j++) { const w0 = B[j][1], w = W(ns[j], ns[j + 1]); if (w < 1) return null; B[j][1] = w; rows.push({n: B[j][0], a: ns[j], b: addDays(ns[j + 1], -1), w, w0}); }
  // L'écart après la compétition : rattrapé par la transition puis le premier foncier d'été (la saison d'été ne bouge pas).
  let gap = W(endC, end0); for (let j = iC + 1; j < B.length && gap; j++) { const t = seType(B[j][0]); if (!['tr', 'ppg', 'pre', 'comp'].includes(t)) break; const nw = Math.max(1, B[j][1] + gap); gap -= nw - B[j][1]; B[j][1] = nw; }
  const goal = S.app?.cap?.date, aft = goal && goal >= endC ? seGoal(se, goal) : null;
  if (aft) { let a = endC; aft.blocks.slice(iC + 1, iC + 3).forEach(b => { rows.push({n: b[0], a, b: addDays(a, b[1] * 7 - 1), w: b[1], w0: 0}); a = addDays(a, b[1] * 7); }); se.blocks = aft.blocks; se.comp = aft.comp; }
  else if (comp && endC !== end0 && comp < (se.comp2 || '9999') && !(goal && goal > comp && se.comp > comp)) se.comp = comp;
  return {se, rows, changed: rows.some(r => r.w !== r.w0) || endC !== end0};
}
