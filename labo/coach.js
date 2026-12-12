/* TNR Famille · l'appli coach d'Oscar (ordinateur). 0 IA : Oscar lit les profils et les séances,
   écrit les programmes à la main (ou colle un bloc écrit avec le skill coach-famille), et répond aux messages.
   Elle lit les mêmes données que l'appli famille (table fam_docs) avec le compte coach. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const A = document.getElementById('app');
const C = {by: {}, allow: [], last: null, sel: null, ed: null, view: 'fiche', busy: false};
const CG = [['Jambes', ['squat', 'hinge', 'lunge', 'glute', 'calf']], ['Haut du corps', ['hpush', 'vpush', 'hpull', 'vpull', 'delts', 'arms']],
  ['Ventre, dos, cou', ['core', 'neck', 'carry']], ['Cardio, sauts', ['power', 'cardio']]];
const GOAL = {forme: 'Être en forme', tonus: 'Tonifier', muscle: 'Prendre du muscle', force: 'Devenir plus fort', os: 'Des os solides', perte: 'Perdre du poids', sport: 'Mieux faire son sport', dos: 'Moins mal au dos'};
const toast = m => { const t = document.createElement('div'); t.className = 'toast on'; t.textContent = m; document.body.append(t); setTimeout(() => t.remove(), 2600); };
const restTxt = r => r >= 60 ? (r % 60 ? Math.floor(r / 60) + NB + 'min' + NB + r % 60 : r / 60 + NB + 'min') : r + NB + 's';
const tgt = (x, e) => e?.act ? famDur(x.reps[0]) : `${x.sets}${NB}×${NB}${x.reps[0] === x.reps[1] ? x.reps[0] : x.reps[0] + '-' + x.reps[1]}${e?.unit === 's' ? NB + 's' : ''}${x.rir != null ? ' · ' + x.rir + NB + 'en réserve' : ''} · repos ${restTxt(x.rest)}`;

// ---------- Données ----------
function merge(rows) {
  for (const r of rows) {
    const m = C.by[r.uid] ||= {D: {}, T: {}}, k = r.col + '/' + r.id;
    if (!m.T[k] || r.ts >= m.T[k]) { (m.D[r.col] ||= {})[r.id] = r.data; m.T[k] = r.ts; }
    if (!C.last || r.srv_at > C.last) C.last = r.srv_at;
  }
}
async function load(full) {
  if (C.busy) return; C.busy = true;
  try { if (full) { C.by = {}; C.last = null; } merge(await BK.pullAll(famSince(C.last))); C.allow = await BK.allow(); }
  catch (e) { const x = famErr(e); toast(x.code === 'denied' ? 'Ce compte n\'est pas le compte coach.' : x.code === 'net' ? 'Pas de réseau.' : 'Erreur de lecture.'); if (x.code === 'denied') return logout(); }
  finally { C.busy = false; }
  render();
}
const mem = uid => famMem(C.by[uid]?.D || {});
const get = (uid, col, id) => mem(uid).get(col, id);
const list = (uid, col) => mem(uid).list(col);
async function put(uid, col, id, data) {
  const ts = Date.now(); await BK.put(uid, col, id, data, ts);
  const m = C.by[uid] ||= {D: {}, T: {}}; (m.D[col] ||= {})[id] = data; m.T[col + '/' + id] = ts;
}
const seenKey = uid => 'fam-coach:seen:' + uid;
const unread = uid => list(uid, 'msg').filter(m => m.from === 'me' && (m.at || 0) > Number(localStorage.getItem(seenKey(uid)) || 0)).length;
function members() {
  const out = Object.keys(C.by).filter(uid => get(uid, 'profile', 'main')).map(uid => {
    const p = get(uid, 'profile', 'main'); famUse(mem(uid)); const L = famLogs(); famUse();
    return {uid, p, name: p.name || p.email || 'Sans nom', email: (p.email || '').toLowerCase(), last: L.at(-1)?.date || null, n7: L.filter(l => ddiff(today(), l.date) < 7).length, un: unread(uid)};
  }).sort((a, b) => b.un - a.un || (b.last || '').localeCompare(a.last || '') || a.name.localeCompare(b.name));
  const known = new Set(out.map(m => m.email));
  return {out, wait: C.allow.filter(a => !known.has(a.email))};
}

// ---------- Écrans ----------
function render() {
  if (!C.on) return;
  const {out, wait} = members();
  if (!C.sel && out[0]) C.sel = out[0].uid;
  A.innerHTML = `<div class="cw"><aside class="side"><div class="brand"><b>TNR</b> Famille <span class="tag t">Coach</span></div>
    <button class="btn sm soft" data-c="reload">Actualiser</button>
    <div class="mlist">${out.map(m => `<button class="mi ${m.uid === C.sel ? 'on' : ''}" data-c="sel" data-u="${m.uid}"><span class="av">${esc(m.name[0] || '?').toUpperCase()}</span><span class="lt"><b>${esc(m.name)}</b><small>${m.last ? 'Dernière séance ' + esc(drel(m.last)) : 'Pas encore de séance'} · ${m.n7}${NB}cette semaine</small></span>${m.un ? `<i class="dot">${m.un}</i>` : ''}</button>`).join('') || '<p class="muted small">Personne pour l\'instant.</p>'}</div>
    ${wait.length ? `<p class="kick">Invités, pas encore inscrits</p>${wait.map(a => `<div class="wi"><span>${esc(a.name || a.email)}<small>${esc(a.email)}</small></span><button class="iconbtn" data-c="unallow" data-e="${esc(a.email)}" title="Retirer">×</button></div>`).join('')}` : ''}
    <form class="addf" data-f="allow"><p class="kick">Inviter quelqu'un</p><input class="inp" name="name" placeholder="Prénom" maxlength="30" required><input class="inp" name="email" type="email" placeholder="E-mail" required><button class="btn sm">Inviter</button></form>
    <button class="link" data-c="logout">Se déconnecter</button></aside>
    <main class="pane">${C.sel && C.by[C.sel] ? (C.ed ? editor() : fiche(C.sel)) : '<p class="muted">Choisis une personne à gauche.</p>'}</main></div>`;
  if (C.ed) edWire();
}
function fiche(uid) {
  const p = get(uid, 'profile', 'main') || {}, prog = get(uid, 'prog', 'main'), mine = list(uid, 'mysess');
  famUse(mem(uid)); const L = famLogs().reverse(), wk = prog ? famWeek(prog) : null, streak = famStreak(); famUse();
  const msgs = list(uid, 'msg').sort((a, b) => (a.at || 0) - (b.at || 0));
  localStorage.setItem(seenKey(uid), String(Date.now()));
  const age = p.birth ? (([y, m, d]) => { const n = new Date(); return n.getFullYear() - y - ((n.getMonth() + 1) * 100 + n.getDate() < m * 100 + d ? 1 : 0); })(p.birth.split('-').map(Number)) : p.age;
  const facts = [age && u(age, 'ans'), GOAL[p.goal] || p.goal, p.place === 'maison' ? 'à la maison' : p.place === 'salle' ? 'en salle' : '', p.freq && plural(p.freq, 'séance', 'séances') + ' par semaine', p.dur && u(p.dur, 'min'), p.zones?.length && 'gêne : ' + p.zones.join(', ')].filter(Boolean);
  const sessList = (S, by) => S.map(s => `<div class="ses"><h4><span class="badge t">${esc(s.id.length < 3 ? s.id : '·')}</span>${esc(s.name)}<small>${esc(s.sub || '')}</small></h4><ol>${s.items.map(x => { const e = EXF[x.ex]; return `<li><b>${esc(e?.n || x.ex)}</b> <span class="muted">${esc(tgt(x, e))}</span>${x.note ? `<em>${esc(x.note)}</em>` : ''}</li>`; }).join('')}</ol></div>`).join('');
  return `<header class="ph"><div><h1>${esc(p.name || 'Sans nom')}</h1><p class="muted">${esc(facts.join(' · '))}</p><p class="small muted">${esc(p.email || '')}</p></div>
      <div class="kpis"><div><b>${L.filter(l => ddiff(today(), l.date) < 7).length}</b><small>séances en 7 jours</small></div><div><b>${streak}</b><small>semaines actives</small></div><div><b>${L.length}</b><small>séances en tout</small></div></div></header>
    <div class="grid">
      <section class="card"><div class="row sb"><h3>Programme${prog ? ' · ' + esc(prog.name) : ''}</h3><span class="tag ${prog?.by === 'coach' ? 'g' : ''}">${prog?.by === 'coach' ? 'Fait par toi' : 'Automatique'}</span></div>
        ${prog ? `<p class="small muted">Semaine ${wk.n} sur 4${wk.deload ? ' (allégée)' : ''} · depuis le ${esc(prog.start || '')}</p>${prog.note ? `<p class="note">${esc(prog.note)}</p>` : ''}${sessList(prog.sessions)}` : '<p class="muted">Pas encore de programme (questionnaire pas fini).</p>'}
        <div class="duo"><button class="btn" data-c="edit">${prog ? 'Modifier le programme' : 'Créer un programme'}</button><button class="btn ghost" data-c="paste">Coller un bloc (skill)</button></div></section>
      ${planner(uid, prog, mine)}
      <section class="card"><h3>Ses séances à ${p.sex === 'f' ? 'elle' : 'lui'}</h3>${mine.length ? sessList(mine.map(s => ({...s, id: '·'}))) : '<p class="muted small">Aucune séance créée dans l\'appli.</p>'}</section>
      <section class="card"><h3>Historique</h3>${L.length ? `<div class="hist">${L.slice(0, 15).map(l => `<details><summary><b>${esc(l.date)}</b> ${esc(l.name)} <span class="muted">· ${u(l.min || 0, 'min')} · ${plural(famSetsDone(l), 'série', 'séries')}${l.rpe ? ' · effort ' + l.rpe + '/10' : ''}</span></summary><ul>${(l.items || []).map(x => `<li>${esc(EXF[x.ex]?.n || x.ex)} : ${(x.sets || []).filter(s => s.done).map(s => (EXF[x.ex]?.act ? famDur(s.reps) : (s.kg ? s.kg + NB + 'kg × ' : '') + (s.reps || '?') + (s.rir != null ? ' (' + s.rir + ' en réserve)' : ''))).join(', ') || '—'}</li>`).join('')}</ul></details>`).join('')}</div>` : '<p class="muted small">Pas encore de séance faite.</p>'}</section>
      <section class="card"><h3>Messages</h3><div class="msgs">${msgs.map(m => `<p class="m ${m.from === 'coach' ? 'me' : ''}"><span>${esc(m.text)}</span><small>${new Date(m.at || 0).toLocaleString('fr-FR', {dateStyle: 'short', timeStyle: 'short'})}${m.from === 'coach' && m.read ? ' · lu' : ''}</small></p>`).join('') || '<p class="muted small">Pas encore de message.</p>'}</div>
        <form class="reply" data-f="msg"><textarea class="inp" name="t" rows="2" maxlength="600" placeholder="Écrire à ${esc(p.name || '')}…" required></textarea><button class="btn sm">Envoyer</button></form></section>
    </div>`;
}

// ---------- L'éditeur de programme (sans IA) ----------
const blank = i => ({id: 'ABCDEFG'[i], name: 'Séance ' + 'ABCDEFG'[i], sub: '', items: []});
function edOpen(src) {
  const p = get(C.sel, 'profile', 'main') || {};
  const base = src || get(C.sel, 'prog', 'main') || (p.done ? famGenerate(p) : null) || {name: 'Programme d\'Oscar', sessions: [blank(0)]};
  C.ed = JSON.parse(JSON.stringify({name: base.by === 'coach' ? base.name : 'Programme d\'Oscar', note: base.note || '', days: base.days || p.days || [], freq: base.freq || p.freq, start: base.start, sessions: base.sessions}));
  render();
}
const exOpts = sel => CG.map(([g, pats]) => `<optgroup label="${g}">${FAM_EX.map(r => EXF[r[0]]).filter(e => pats.includes(e.pat)).map(e => `<option value="${e.id}" ${e.id === sel ? 'selected' : ''}>${esc(e.n)}${e.place === 'salle' ? ' (salle)' : ''}</option>`).join('')}</optgroup>`).join('');
function editor() {
  const E = C.ed, p = get(C.sel, 'profile', 'main') || {};
  return `<header class="ph"><div><h1>Programme de ${esc(p.name || '')}</h1><p class="muted">Sans IA : choisis les exercices, les séries, les répétitions et le repos. ${p.place === 'maison' ? 'Attention : à la maison, avec ' + esc((p.equip || []).join(', ') || 'le poids du corps') + '.' : ''}</p></div></header>
    <div class="card"><div class="row2"><label>Nom<input class="inp" data-k="name" value="${esc(E.name)}" maxlength="60"></label><label>Mot pour ${esc(p.name || '')} (facultatif)<input class="inp" data-k="note" value="${esc(E.note)}" maxlength="400"></label></div></div>
    ${E.sessions.map((s, i) => `<div class="card ses-ed"><div class="row2"><label>Séance ${s.id}<input class="inp" data-s="${i}" data-k="name" value="${esc(s.name)}" maxlength="40"></label><label>Sous-titre<input class="inp" data-s="${i}" data-k="sub" value="${esc(s.sub || '')}" maxlength="60" placeholder="Ex. : cuisses · dos · gainage"></label>${E.sessions.length > 1 ? `<button class="btn sm ghost" data-c="sdel" data-s="${i}">Retirer la séance</button>` : ''}</div>
      <table class="it"><thead><tr><th>#</th><th>Exercice</th><th>Séries</th><th>Rép. (ou s)</th><th>En réserve</th><th>Repos (s)</th><th>Consigne</th><th></th></tr></thead><tbody>
      ${s.items.map((x, j) => `<tr><td>${j + 1}</td><td><select class="inp" data-s="${i}" data-j="${j}" data-k="ex">${exOpts(x.ex)}</select></td>
        <td><input class="inp n" type="number" min="1" max="8" data-s="${i}" data-j="${j}" data-k="sets" value="${x.sets}"></td>
        <td class="rr"><input class="inp n" type="number" min="1" max="600" data-s="${i}" data-j="${j}" data-k="r0" value="${x.reps[0]}">–<input class="inp n" type="number" min="1" max="600" data-s="${i}" data-j="${j}" data-k="r1" value="${x.reps[1]}"></td>
        <td><select class="inp n" data-s="${i}" data-j="${j}" data-k="rir">${['', 0, 1, 2, 3, 4].map(v => `<option value="${v}" ${String(x.rir ?? '') === String(v) ? 'selected' : ''}>${v === '' ? '—' : v}</option>`).join('')}</select></td>
        <td><input class="inp n" type="number" min="15" max="300" step="15" data-s="${i}" data-j="${j}" data-k="rest" value="${x.rest}"></td>
        <td><input class="inp" data-s="${i}" data-j="${j}" data-k="note" value="${esc(x.note || '')}" maxlength="160" placeholder="Facultatif"></td>
        <td class="acts">${j ? `<button class="iconbtn" data-c="iup" data-s="${i}" data-j="${j}" title="Monter">↑</button>` : ''}<button class="iconbtn" data-c="idel" data-s="${i}" data-j="${j}" title="Retirer">×</button></td></tr>`).join('')}
      </tbody></table><button class="btn sm soft" data-c="iadd" data-s="${i}">+ Exercice</button></div>`).join('')}
    <div class="edbar">${E.sessions.length < 7 ? '<button class="btn soft" data-c="sadd">+ Séance</button>' : ''}<span class="grow"></span><div id="ederr" class="err"></div><button class="btn ghost" data-c="cancel">Annuler</button><button class="btn go" data-c="save">Enregistrer et envoyer</button></div>`;
}
function edWire() {
  A.querySelector('.pane').addEventListener('input', e => {
    const t = e.target, k = t.dataset.k; if (!k) return;
    const s = t.dataset.s != null ? C.ed.sessions[t.dataset.s] : null, x = s && t.dataset.j != null ? s.items[t.dataset.j] : null;
    if (x) {
      if (k === 'r0' || k === 'r1') x.reps[k === 'r0' ? 0 : 1] = Number(t.value) || 0;
      else if (k === 'ex' || k === 'note') x[k] = t.value;
      else if (k === 'rir') x.rir = t.value === '' ? null : Number(t.value);
      else x[k] = Number(t.value) || 0;
    } else (s || C.ed)[k] = t.value;
  });
}
async function edSave() {
  const E = C.ed, old = get(C.sel, 'prog', 'main');
  const r = famCheckProg({...E, by: 'coach', start: old?.by === 'coach' ? old.start : monday(today())});
  const box = $('#ederr');
  if (!r.ok) { box.innerHTML = (r.err.length ? r.err : ['Chaque séance a besoin d\'au moins un exercice.']).map(esc).join('<br>'); return; }
  try { await put(C.sel, 'prog', 'main', r.prog); C.ed = null; toast('Programme envoyé. Il arrive à la prochaine ouverture de l\'appli.'); render(); }
  catch (e) { box.textContent = famErr(e).code === 'net' ? 'Pas de réseau : rien n\'est envoyé.' : 'Envoi refusé.'; }
}
function paste() {
  $('.pane').innerHTML = `<header class="ph"><div><h1>Coller un bloc</h1><p class="muted">Le bloc JSON écrit avec le skill coach-famille. Il s'ouvre dans l'éditeur : tu relis avant d'envoyer.</p></div></header>
    <form class="card" data-f="paste"><textarea class="inp" name="j" rows="14" style="font:13px ui-monospace,monospace;padding:12px" required></textarea><p id="perr" class="err"></p><div class="duo"><button class="btn">Ouvrir dans l'éditeur</button><button class="btn ghost" type="button" data-c="cancel">Annuler</button></div></form>`;
}
function pasteGo(v) {
  let o; try { o = JSON.parse(String(v).replace(/^\s*```(json)?|```\s*$/g, '')); } catch (e) { $('#perr').textContent = "Ce n'est pas un bloc JSON valide."; return; }
  const r = famCheckProg(o.prog || o);
  if (!r.prog.sessions.length) { $('#perr').textContent = r.err[0] || 'Bloc vide.'; return; }
  if (r.err.length) toast(r.err.length + " souci(s) : l'éditeur les montre à l'envoi.");
  edOpen({...r.prog, by: 'coach'});
}

// ---------- Actions ----------
// ---------- Le planning : Oscar fait glisser une séance sur un jour ; la personne la voit à la prochaine synchro ----------
const DN = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
function planner(uid, prog, mine) {
  const S = [...(prog?.sessions || []), ...mine.map(s => ({...s, mine: true}))];
  if (!S.length) return '';
  famUse(mem(uid));
  const t = today(), weeks = [0, 1].map(w => { const mon = dadd(monday(t), w * 7); return {mon, days: famPlanDays(mon), pin: famPlanSess(mon), rows: famWeekPlan(mon)}; });
  famUse();
  const nm = id => S.find(s => s.id === id)?.name || 'Séance';
  return `<section class="card cplan"><div class="row sb"><h3>Planning</h3><span class="small muted">Fais glisser une séance sur un jour</span></div>
    <div class="cpal">${S.map(s => `<span class="cchip ${s.mine ? 'mine' : ''}" draggable="true" data-sid="${esc(s.id)}"><i>${s.mine ? '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/></svg>' : esc(s.id)}</i>${esc(s.name)}</span>`).join('')}</div>
    ${weeks.map((w, wi) => `<p class="kick">${wi ? 'Semaine prochaine' : 'Cette semaine'} · du ${dparse(w.mon).getDate()}/${dparse(w.mon).getMonth() + 1}</p><div class="cweek">${w.rows.map((r, i) => {
      const k = r.k, on = w.days.includes(k), past = k < t, sid = w.pin[k];
      return `<div class="cday ${on ? 'on' : ''} ${past ? 'past' : ''} ${k === t ? 'today' : ''}" data-k="${k}"><small>${DN[i]} ${dparse(k).getDate()}</small>${on ? `<b class="${sid ? 'pin' : ''}">${esc(sid ? nm(sid) : r.sess ? r.sess.name : 'Séance')}</b>${past ? '' : `<button class="cx" data-c="pdel" data-k="${k}" title="Enlever">×</button>`}` : past ? '' : '<em>Repos</em>'}</div>`;
    }).join('')}</div>`).join('')}
    <p class="tiny muted">Un jour sans séance précise suit l'ordre du programme. Ce que tu poses ici arrive dans son appli.</p></section>`;
}
async function planSet(k, sid) {
  const uid = C.sel; famUse(mem(uid));
  const m = monday(k), d = [...new Set([...famPlanDays(m), k])].sort(), S = famPlanSess(m);
  if (sid) S[k] = sid; else delete S[k];
  famUse();
  try { await put(uid, 'plan', m, {days: d, sess: S}); render(); toast('Planning envoyé.'); } catch (x) { toast('Erreur : pas envoyé.'); }
}
async function planDel(k) {
  const uid = C.sel; famUse(mem(uid));
  const m = monday(k), d = famPlanDays(m).filter(x => x !== k), S = famPlanSess(m); delete S[k];
  famUse();
  try { await put(uid, 'plan', m, {days: d, sess: S}); render(); } catch (x) { toast('Erreur : pas enlevé.'); }
}
const overOff = keep => $$('.cday.over').forEach(x => { if (x !== keep) x.classList.remove('over'); });
document.addEventListener('dragstart', e => { const c = e.target.closest?.('.cchip'); if (!c) return; e.dataTransfer.setData('text/plain', c.dataset.sid); e.dataTransfer.effectAllowed = 'copy'; document.body.classList.add('cdrag'); });
document.addEventListener('dragend', () => { document.body.classList.remove('cdrag'); overOff(null); });
document.addEventListener('dragover', e => { const d = e.target.closest?.('.cday:not(.past)'); if (!d) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; overOff(d); d.classList.add('over'); });
document.addEventListener('drop', e => { const d = e.target.closest?.('.cday:not(.past)'); if (!d) return; e.preventDefault(); overOff(null); const sid = e.dataTransfer.getData('text/plain'); if (sid) planSet(d.dataset.k, sid); });
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-c]'); if (!b) return;
  const c = b.dataset.c, i = Number(b.dataset.s), j = Number(b.dataset.j), E = C.ed;
  if (c === 'sel') { if (C.ed && !confirm('Quitter sans enregistrer ?')) return; C.ed = null; C.sel = b.dataset.u; render(); }
  else if (c === 'reload') load(false);
  else if (c === 'edit') edOpen();
  else if (c === 'paste') paste();
  else if (c === 'cancel') { C.ed = null; render(); }
  else if (c === 'save') edSave();
  else if (c === 'sadd') { E.sessions.push(blank(E.sessions.length)); render(); }
  else if (c === 'sdel') { E.sessions.splice(i, 1); E.sessions.forEach((s, k) => { s.id = 'ABCDEFG'[k]; }); render(); }
  else if (c === 'iadd') { E.sessions[i].items.push({ex: 'squatpdc', role: 'acc', sets: 3, reps: [10, 12], rir: 2, rest: 90, note: ''}); render(); }
  else if (c === 'idel') { E.sessions[i].items.splice(j, 1); render(); }
  else if (c === 'iup') { const L = E.sessions[i].items; L.splice(j - 1, 0, L.splice(j, 1)[0]); render(); }
  else if (c === 'unallow') { if (confirm('Retirer cette invitation ?')) { await BK.allowDel(b.dataset.e).catch(() => toast('Refusé.')); load(false); } }
  else if (c === 'logout') logout();
  else if (c === 'pdel') planDel(b.dataset.k);
});
document.addEventListener('submit', async e => {
  const f = e.target.closest('[data-f]'); if (!f) return; e.preventDefault();
  const d = Object.fromEntries(new FormData(f));
  try {
    if (f.dataset.f === 'allow') { await BK.allowAdd(d.email, d.name.trim()); toast(`${d.name} est invité(e). Envoie-lui le lien de l'appli.`); load(false); }
    else if (f.dataset.f === 'paste') pasteGo(d.j);
    else if (f.dataset.f === 'msg') { await put(C.sel, 'msg', famId(), {from: 'coach', text: d.t.trim(), at: Date.now()}); toast('Message envoyé.'); render(); }
    else if (f.dataset.f === 'login') {
      const r = await BK.signIn(d.email.trim().toLowerCase(), d.pw); C.on = true; $('#lerr') && ($('#lerr').textContent = ''); await load(true);
    }
  } catch (x) { const k = famErr(x).code; const m = k === 'badlogin' ? 'E-mail ou mot de passe faux.' : k === 'net' ? 'Pas de réseau.' : k === 'denied' ? 'Refusé : compte coach seulement.' : 'Erreur.'; if ($('#lerr')) $('#lerr').textContent = m; else toast(m); }
});
async function logout() { await BK?.signOut(); C.on = false; C.by = {}; C.sel = null; C.ed = null; login(); }
function login() {
  A.innerHTML = `<form class="login card" data-f="login"><div class="brand"><b>TNR</b> Famille <span class="tag t">Coach</span></div><h1>Connexion coach</h1><p class="muted small">Le compte d'Oscar seulement.</p>
    <input class="inp" name="email" type="email" autocomplete="username" placeholder="E-mail" required><input class="inp" name="pw" type="password" autocomplete="current-password" placeholder="Mot de passe" required>
    <button class="btn">Se connecter</button><p id="lerr" class="err"></p></form>`;
}
(async () => {
  if (matchMedia('(max-width: 899px)').matches && !sessionStorage.getItem('fam-coach:small')) {
    A.innerHTML = `<div class="login card"><h1>Sur ordinateur</h1><p class="muted">L'appli coach est faite pour un grand écran. Sur téléphone, utilise TNR Famille.</p><button class="btn" onclick="sessionStorage.setItem('fam-coach:small','1');location.reload()">Ouvrir quand même</button></div>`;
    return;
  }
  await famBackend('fam-coach-auth');
  if (!BK) { A.innerHTML = '<div class="login card"><h1>Serveur absent</h1><p class="muted">Recharge la page avec du réseau.</p></div>'; return; }
  if (!BK.on) { A.innerHTML = '<div class="login card"><h1>Serveur pas encore prêt</h1><p class="muted">Lance d\'abord le fichier supabase/famille.sql dans Supabase (voir le message de Claude).</p></div>'; return; }
  if (await BK.session()) { C.on = true; await load(true); } else login();
  setInterval(() => { if (C.on && !C.ed && !document.hidden) load(false); }, 60000);
})();
