/* ================= v195 : séances de sprint remises, Mon mental, point du questionnaire, séances du coach en image ================= */

// 1) Les séances de sprint du coach (athle-AAAA-MM-JJ) n'étaient plus posées sur leurs jours : on les remet, une seule fois,
//    sur le créneau du soir (« jour|t »), sans rien écraser de ce qui est déjà calé.
(function mig195() {
  const t = setInterval(async () => {
    if (!S.app?.updatedAt || !S.tset?.updatedAt || !S.plans || !Object.keys(S.plans).length || typeof saveTset !== 'function') return;
    clearInterval(t); if (S.app.mig195) return;
    const dated = {...(S.tset.dated || {})}; let n = 0;
    for (const p of Object.values(S.plans)) { const m = /^athle-(\d{4}-\d\d-\d\d)$/.exec(p.id || ''); if (!m || p.deleted || p.kind !== 'track' || m[1] < TODAY) continue;
      const k = m[1]; if (dated[k + '|t'] || planOf(dated[k])?.kind === 'track') continue; dated[k + '|t'] = p.id; n++; }
    try { if (n) await saveTset({dated}); S.app = {...S.app, mig195: true}; await dbSet('settings/app', {...S.app, updatedAt: new Date().toISOString()}); if (n) toast(`${n} séances de sprint remises dans le planning`); } catch (e) { /* on réessaiera */ }
  }, 1500);
})();

// 2) Training · Mon corps : « Mon corps » reste au centre, « Mon mental » à côté, dans un bloc qui ouvre le préparateur mental.
const tBody195 = tBody;
tBody = function () { return tBody195().replace('<h1>Mon corps</h1>', '<div class="bodyh"><h1>Mon corps</h1><button type="button" class="bodyh-m" data-mpopen>Mon mental <span aria-hidden="true">›</span></button></div>'); };

// 3) Le petit point bleu sur « + » tant que le questionnaire du moment n'est pas rempli (matin, puis soir à partir de 18 h).
function qDot() { const b = document.querySelector('#one-top [data-hday]'); if (!b || !S.manual) return; const h = new Date().getHours();
  // v219 : le soir, seul le questionnaire du soir compte ; une journée enregistrée éteint tout. La pastille part dès l'enregistrement.
  const closed = !!M(TODAY, 'closed'), due = !closed && (h >= 18 || h >= 5 && !M(TODAY, 'mornAt')); b.classList.toggle('due', due); }
for (const f of ['saveMorning', 'saveNote']) { const o = window[f] || (f === 'saveMorning' ? saveMorning : saveNote); if (typeof o !== 'function') continue;
  const w = async function (...a) { const r = await o.apply(this, a); qDot(); return r; }; if (f === 'saveMorning') saveMorning = w; else saveNote = w; }
setInterval(qDot, 30e3); new MutationObserver(() => { clearTimeout(qDot.t); qDot.t = setTimeout(qDot, 300); }).observe(document.body, {childList: true});
document.addEventListener('visibilitychange', () => { if (!document.hidden) qDot(); });

// 4) Les séances du coach envoyées en image (WhatsApp, capture, PDF) : Claude les recopie telles quelles, avec ses
//    conseils, et ajoute en haut de chaque séance UNE phrase pour travailler un défaut d'Oscar. Sur ordinateur seulement (demande d'Oscar, v204).
sprintChip = () => !isPC() ? '' : `<button type="button" class="seachip coachchip" data-coachsp aria-label="Coach sprint : créer des séances de piste"><span>Coach</span><b>Sprint</b></button>`;
const tSes195 = tSessions;
tSessions = () => !isPC() ? tSes195() : tSes195().replace('data-tnew>+ Créer une séance</button>', 'data-tnew>+ Créer une séance</button><button class="btn ghost" style="margin-top:8px;width:100%" data-spimg>Séances de mon coach (image)</button>');
const spPrompt0 = spPrompt;
// Numéro de semaine ISO (celui des tableaux de coach : « Semaine 49 »), du lundi au dimanche.
function isoWk(k) { const d = new Date(k + 'T12:00:00'), t = new Date(d); t.setDate(d.getDate() + 3 - (d.getDay() + 6) % 7); const y = new Date(t.getFullYear(), 0, 4); return 1 + Math.round(((t - y) / 864e5 - 3 + (y.getDay() + 6) % 7) / 7); }
// Les semaines autour d'aujourd'hui : numéro, dates, créneaux d'athlé (avec l'heure) et matins de muscu, pour caler un tableau sans date.
function spWeeks() { let m = addDays(TODAY, -((dow(TODAY) + 6) % 7) - 14); const L = [];
  for (let w = 0; w < 12; w++, m = addDays(m, 7)) { const ds = [...Array(7)].map((_, i) => addDays(m, i)), j = k => new Date(k + 'T12:00:00').toLocaleDateString('fr-FR', {weekday: 'short', day: 'numeric', month: 'short'});
    const at = ds.filter(k => planHas(k, 'athle')).map(k => `${j(k)} ${dayPlan(k).find(x => x.c === 'athle')?.a || ''}`.trim()), gy = ds.filter(k => planHas(k, 'muscu')).map(j);
    L.push(`  S${isoWk(m)} : lun ${m} → dim ${ds[6]}${ds[6] < TODAY ? ' (passée)' : ''} · athlé : ${at.join(', ') || 'aucun créneau'}${gy.length ? ' · muscu le matin : ' + gy.join(', ') : ''}`); }
  return L.join('\n'); }
const spImgCtx = () => spContext().split('\n').filter(l => !/^(Créneaux d'athlé|Muscu le matin)/.test(l)).join('\n').replace(/^Aujourd'hui : [^\n]*/, `Aujourd'hui : ${TODAY}.`);
spPrompt = function () {
  if (!CSP.img) return spPrompt0();
  const ctx = spImgCtx();
  return `Utilise le skill « coach-sprint ». L'IMAGE JOINTE à ce message (capture ou fichier) contient les séances de piste que mon coach de club m'a envoyées. Si aucune image n'est jointe, réponds seulement : « Il manque l'image : colle-la avec la demande. »

1. RECOPIE-LES EXACTEMENT : mêmes dates, même contenu (distances, séries, répétitions, récupérations, charges, intensités), mêmes conseils du coach. N'invente rien, ne change rien.
2. Pour CHAQUE séance, ajoute en haut une seule phrase (« cue », 2 à 10 mots) pour corriger un de mes défauts, choisie selon le contenu de la séance (départs → défaut de départ, vitesse → contact ou fréquence, lactique → relâchement). "axe" = l'identifiant de ce défaut.

Mes compétitions : ${CSP.comps?.trim() || 'je n\'en ai indiqué aucune : je ne cours pas les compétitions de ce tableau'}.

Comment lire le tableau du coach :
- Les DATES : un tableau qui donne des numéros de semaine (« Semaine 49 ») suit le calendrier ISO, du lundi au dimanche. Utilise le tableau des semaines plus bas. Lundi, mercredi, vendredi = les créneaux d'athlé de la semaine.
- Les séances déjà PASSÉES (avant le ${TODAY}) : montre-les dans le tableau, marquées « passée », mais ne les mets PAS dans le json.
- DEUX VERSIONS dans une même séance (ex. notes « compétiteurs » / « pas compétitions ») : garde seulement la version qui me concerne, d'après mes compétitions ci-dessus, et dis laquelle tu as gardée. Si tu ne peux pas savoir, mets les deux et demande-moi.
- « Séries » = blocs ("blocks") ; « Répét » = répétitions dans un bloc (la distance répétée dans "seq", ex. 3 répétitions de 10 m → "seq":[10,10,10]) ; si une seule des deux colonnes est remplie, c'est le nombre de répétitions. Plusieurs distances sous un même titre avec un nombre de séries (ex. « C alactique, 3 séries : 50 m, 150 m ») = un bloc enchaîné ("seq":[50,150], "blocks":3).
- « Récup » : entre deux répétitions → "rest" en secondes (10' = 600) ; entre deux séries → "brest".
- « Charges » en % : avec une résistance (sangle, élastique, traîneau), c'est la résistance ("res":"band" et "rpct", ou "res":"sled") ; sans résistance, c'est le % de vitesse max ("pct").
- « V = 600 » = le volume total en mètres : vérifie que ta recopie donne ce total ; s'il ne tombe pas juste, garde ce qui est écrit et signale l'écart.
- Une case vide ou illisible : ne mets pas le champ, écris « non précisé par le coach » dans "note", et liste-le sous le tableau.
- Les lignes sans chiffres (Technique, gammes, drills, tenir la position, placement plot) : un bloc "tw_course" avec ces mots dans "note" ; "min" seulement si le coach le donne.

Identifiants des courses : blocks (départ en blocs, « Start »), accel (départ debout), start3, fly (lancé), speedend (endurance de vitesse, lactique), tempo, hill, sled, bandres (sangle, élastique), techplace (placement, plots), techrelax, wickets, strides, tw_course, tw_plio, tw_renfo. Champs d'une course : "seq" (distances d'un bloc, en m), "blocks", "pct", "start" (blocks, stand, 3pts, fly + "run" = élan en m), "rest", "brest" (secondes), "res" + "rpct" ou "kg", "note".

Les semaines (numéro ISO → dates, mes créneaux) :
${spWeeks()}

Ce que l'appli sait de moi :
${ctx}

Réponds d'abord par un tableau (semaine, date, séance du coach, ma phrase), puis la liste de ce qui manque ou ne tombe pas juste, puis TERMINE par un seul bloc \`\`\`json :
{"tnr":"plan","kind":"track","sessions":[{"date":"AAAA-MM-JJ","name":"S49 · Départs","title":"…","cue":"…","axe":"…","desc":"le texte du coach, recopié","tech":"ses conseils","items":[{"ex":"tw_course","tw":"course","note":"Technique : tenir la position 10 s"},{"ex":"blocks","seq":[30],"blocks":5,"start":"blocks"}]}]}`;
};
const spPane0 = spPane;
spPane = function () {
  spPane0(); const v = P.stack.at(-1); if (!v || v.title !== 'Coach sprint' || v.render._w) { paneRender(); return; } const r0 = v.render;
  v.render = () => { let h = r0();
    const sw = `<div class="seg spmode" role="group" style="margin-top:14px"><button type="button" data-spmode="0" aria-pressed="${!CSP.img}">Claude crée mes séances</button><button type="button" data-spmode="1" aria-pressed="${!!CSP.img}">Séances de mon coach</button></div>`;
    if (CSP.img) h = h.replace(/<div class="card"><span class="eyebrow">1 · Ce que tu veux<\/span>[\s\S]*?<\/div>\s*<div class="card" style="margin-top:12px"><span class="eyebrow">2 ·/, `<div class="card"><span class="eyebrow">1 · L'image de ton coach</span>
        <label class="btn ghost" style="width:100%;margin-top:8px"><input type="file" accept="image/*,application/pdf" data-spfile hidden>${CSP.imgName ? '✓ ' + esc(CSP.imgName) : 'Ajouter la capture ou le fichier'}</label>
        ${CSP.imgUrl ? `<img src="${CSP.imgUrl}" alt="" class="spimg">` : ''}
        <label class="ctf"><span>Les compétitions où tu cours (date et lieu)</span><input type="text" data-spk="comps" value="${esc(CSP.comps || '')}" placeholder="ex. Liévin 13 déc, JB 20 déc · vide = aucune"></label>
        <p class="small muted" style="margin:6px 2px 0">Quand ton coach fait deux versions (« compétiteurs » / « pas compétitions »), Claude garde la tienne.</p></div>
      <div class="card" style="margin-top:12px"><span class="eyebrow">2 ·`);
    if (CSP.img) h = h.replace(/<pre class="ctctx">[\s\S]*?<\/pre>/, () => `<pre class="ctctx">${esc(spImgCtx() + '\n\nLes semaines (numéro → dates, tes créneaux) :\n' + spWeeks())}</pre>`);
    // Envoi en 2 temps : la demande (texte) puis l'image, à coller toutes les deux dans le même message de Claude.
    if (CSP.img) h = h.replace(/<button class="btn" style="margin-top:12px;width:100%" data-spcopy>[^<]*<\/button>\s*<p class="small muted"[^>]*>[^<]*<\/p>/,
      `<div class="ctrow2" style="margin-top:12px"><button class="btn" data-spcopy>1 · Copier la demande</button><button class="btn ghost" data-spimgcopy${CSP.imgFile ? '' : ' disabled'}>2 · Copier l'image</button></div>
      <p class="small muted" style="margin:6px 2px 0">Dans Claude : colle la demande, puis colle l'image (ou joins le fichier) dans le MÊME message, et envoie. Recolle sa réponse ci-dessous.</p>`);
    return sw + h; }; v.render._w = 1;
  paneRender();
};
document.addEventListener('click', e => { let b;
  if ((b = e.target.closest?.('[data-spimg]'))) { CSP.img = true; spPane(); return; }
  if ((b = e.target.closest?.('[data-spmode]'))) { CSP.img = b.dataset.spmode === '1'; paneRender(); return; } });
document.addEventListener('change', e => { const t = e.target; if (!t.matches?.('[data-spfile]') || !t.files?.[0]) return; const f = t.files[0];
  if (CSP.imgUrl) URL.revokeObjectURL(CSP.imgUrl); CSP.imgName = f.name; CSP.imgFile = f; CSP.imgUrl = /^image\//.test(f.type) ? URL.createObjectURL(f) : ''; CSP.over = true; paneRender(); });
// « Copier l'image » : le presse-papiers n'accepte que le PNG, on redessine l'image en PNG. Un PDF se joint à la main.
document.addEventListener('click', async e => { const b = e.target.closest?.('[data-spimgcopy]'); if (!b) return; const f = CSP.imgFile;
  if (!f) { toast('Ajoute d\'abord l\'image'); return; }
  if (!/^image\//.test(f.type) || !window.ClipboardItem) { toast('Joins le fichier à la main dans Claude (trombone)'); return; }
  // La promesse va directement dans ClipboardItem : Safari garde ainsi le « geste » du doigt pendant la conversion.
  const png = f.type === 'image/png' ? f : createImageBitmap(f).then(bm => new Promise((ok, ko) => { const c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height; c.getContext('2d').drawImage(bm, 0, 0); c.toBlob(x => x ? ok(x) : ko(new Error('png')), 'image/png'); }));
  try { await navigator.clipboard.write([new ClipboardItem({'image/png': png})]); toast('Image copiée : colle-la dans le même message que la demande');
  } catch (err) { toast('Copie de l\'image impossible : joins-la avec le trombone'); } });
// Un bloc de technique sans durée donnée par le coach : 10 min par défaut (l'appli a besoin d'un nombre).
const spParse196 = spParse;
spParse = function (txt) { spParse196(txt); for (const s of CSP.parsed || []) for (const it of s.items) if (/^tw_/.test(it.ex)) { it.tw = it.tw || it.ex.slice(3); if (!(+it.min > 0)) it.min = 10; } };

// 5) Les notes du coach : Oscar ajoute à la main un point fort ou faible que son coach lui a donné. Il compte comme un
//    point sûr (dans les cadres, en premier), nourrit la consigne des séances et la prépa, et se retire d'un geste.
const coachPts = kind => (S.app?.coachPts || []).filter(x => x.kind === kind);
const anaAgg196 = anaAgg;
anaAgg = function (kind) { const r = anaAgg196(kind);
  r.P = [...r.P, ...coachPts(kind).map(x => ({key: 'cp:' + x.id, n: x.t, k: 'coach', axe: x.axe || null, lvl: x.lvl, sc: x.lvl === 'good' ? 2 : 0, cnt: 2, sure: true, trend: 0, txt: `Note de ton coach · ${fmtShort(x.d)}`, seq: [], d: x.d, prio: 1, cue: '', coach: 1, ex: 'coach'}))]; return r; };
const anaProfileHtml196 = anaProfileHtml;
anaProfileHtml = function (kind) {
  const h = anaProfileHtml196(kind).replace(/(Note de ton coach · [^<]*?) · vu \d+ fois/g, '$1'), L = coachPts(kind);
  return h + `<div class="card cpbox"><span class="eyebrow">Les notes de mon coach</span>
    <div class="seg segsm" role="group" style="margin-top:8px"><button type="button" data-cplvl="good" aria-pressed="${CPL !== 'bad'}">Point fort</button><button type="button" data-cplvl="bad" aria-pressed="${CPL === 'bad'}">Point faible</button></div>
    <div class="cprow"><input class="mini-in" data-cptxt placeholder="${kind === 'run' ? 'Ex. « bassin haut à vitesse max »' : 'Ce que ton coach a remarqué'}"><button type="button" class="btn" data-cpadd="${kind}">Ajouter</button></div>
    ${L.map(x => `<div class="cpli"><span class="cpt ${x.lvl}">${x.lvl === 'good' ? 'Fort' : 'Faible'}</span><span class="cpx">${esc(x.t)}<small>${esc(fmtShort(x.d))}</small></span><button type="button" class="cap-x" data-cpdel="${esc(x.id)}" aria-label="Retirer">×</button></div>`).join('')}
    <p class="small muted" data-tip="1" style="margin:8px 2px 0">Ses notes comptent comme des points sûrs : elles passent en tête de tes points forts ou faibles et guident la consigne de tes séances.</p></div>`;
};
let CPL = 'good';
function cpSave(L) { S.app = {...(S.app || {}), coachPts: L}; dbSet('settings/app', {...S.app, updatedAt: new Date().toISOString()}).catch(() => {}); const y = $('#pane-scroll')?.scrollTop; paneRender(); if (y != null) $('#pane-scroll').scrollTop = y; }
document.addEventListener('click', e => { let b;
  if ((b = e.target.closest?.('[data-cplvl]'))) { CPL = b.dataset.cplvl; b.parentElement.querySelectorAll('[data-cplvl]').forEach(x => x.setAttribute('aria-pressed', x === b)); return; }
  if ((b = e.target.closest?.('[data-cpadd]'))) { const inp = b.parentElement.querySelector('[data-cptxt]'), t = (inp?.value || '').trim(); if (!t) { toast('Écris la note de ton coach'); return; }
    cpSave([...(S.app?.coachPts || []), {id: 'cp' + Date.now().toString(36), kind: b.dataset.cpadd, lvl: CPL, t: t.slice(0, 200), d: TODAY}]); toast('Note du coach ajoutée'); return; }
  if ((b = e.target.closest?.('[data-cpdel]'))) { if (!confirm('Retirer cette note du coach ?')) return; cpSave((S.app?.coachPts || []).filter(x => x.id !== b.dataset.cpdel)); } });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches?.('[data-cptxt]')) e.target.parentElement.querySelector('[data-cpadd]')?.click(); });
