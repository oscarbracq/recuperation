/* ================= TNR Famille · la séance en direct, le repos, la fin, le tutoriel =================
   La séance est gardée sur le téléphone à chaque toucher : si l'appli se ferme, on la retrouve telle quelle. */
'use strict';
const liveKey = () => 'fam:live:' + FS.uid;
const liveSave = () => { if (UI.live && !UI.live.done) try { localStorage.setItem(liveKey(), JSON.stringify(UI.live.st)); } catch (e) {} };
const liveDrop = () => localStorage.removeItem(liveKey());
const clock = ms => { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + pad2(m) : m) + ':' + pad2(s % 60); };
const numv = v => v === '' || v == null ? 0 : Number(String(v).replace(',', '.')) || 0;
const pickR = L => L[Math.floor(Math.random() * L.length)];
let wakeL = null;
async function wake(on) {
  try {
    if (on && 'wakeLock' in navigator && !document.hidden && !wakeL) { wakeL = await navigator.wakeLock.request('screen'); wakeL.addEventListener?.('release', () => { wakeL = null; }); }
    else if (!on && wakeL) { await wakeL.release(); wakeL = null; }
  } catch (e) { wakeL = null; }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && UI.live && !UI.live.done) { wake(true); if (UI.live.st.rest) restShow(); } });

ACT.start = t => {
  const s = famSess(t.dataset.id); if (!s) return;
  const v = UI.ver || 'full', wk = famWeekFor(s), reco = famReco();
  const items = famVersion(s, v, wk).map(x => {
    const sg = famSuggest(x.ex, x.t, {comeback: reco.comeback});
    return {ex: x.ex, role: x.role, t: x.t, note: x.note || '', sug: sg, sets: [...Array(x.t.sets)].map(() => ({kg: '', reps: '', done: false}))};
  });
  closeSheets();
  liveOpen({sid: s.id, name: s.name, v, date: today(), t0: Date.now(), cur: 0, items, rest: null});
  buzz(15); tutoEv('start');
};
function liveResume() {
  let st = null; try { st = JSON.parse(localStorage.getItem(liveKey()) || 'null'); } catch (e) {}
  if (!st) return false;
  if (Date.now() - st.t0 > 5 * 3600e3) { liveDrop(); return false; }
  liveOpen(st); toast('On reprend ta séance là où tu l\'avais laissée'); return true;
}
function liveOpen(st) {
  const ov = el('div', 'live'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Séance en cours');
  document.body.append(ov);
  UI.live = {st, el: ov};
  const o = {live: true, close: () => liveClose(), back: () => (UI.live?.done ? liveClose() : liveQuit())};
  UI.live.ov = o; OV.push(o); ovSync();
  liveRender(true);
  requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.add('on')));
  UI.live.tick = setInterval(() => { const c = $('#lvClock'); if (c && UI.live && !UI.live.done) c.textContent = clock(Date.now() - UI.live.st.t0); }, 1000);
  wake(true); liveSave();
  if (st.rest && st.rest.end > Date.now()) restShow(); else st.rest = null;
}
function liveClose() {
  const L = UI.live; if (!L) return;
  restEnd(true); wake(false); clearInterval(L.tick);
  L.el.classList.remove('on'); setTimeout(() => L.el.remove(), 520);
  const i = OV.indexOf(L.ov); if (i >= 0) OV.splice(i, 1);
  UI.live = null; ovSync(); closeSheets();
  UI.tab = 'today'; window.scrollTo(0, 0); renderTab(true);
}
const allDone = it => it.sets.length > 0 && it.sets.every(s => s.done);
// La charge en gris : celle de la série d'avant, sinon la charge conseillée. Si on ne touche à rien, c'est elle qui compte.
const kgPh = (it, j) => { for (let k = j - 1; k >= 0; k--) { const v = numv(it.sets[k].kg); if (it.sets[k].done && v > 0) return v; } return it.sug?.kg ?? null; };
const repPh = (it, fail) => fail ? 'max' : it.sug?.reps && !it.sug.first ? it.sug.reps : it.t.reps[0] === it.t.reps[1] ? it.t.reps[0] : it.t.reps[0] + '-' + it.t.reps[1];
function warmHtml(items) {
  return `<details class="card wuc" style="padding:14px 16px;margin-bottom:14px" open><summary style="font-weight:650;cursor:pointer">D'abord l'échauffement · 5${NB}min <small class="muted">· touche un mouvement pour le voir</small></summary>${warmList(items || [], 6)}</details>`;
}
function setRow(it, e, s, j) {
  const t = it.t, fail = t.fail && j === it.sets.length - 1;
  if (e.act) {                                                          // une activité : une durée en s, min ou h
    const du = s.du || durBest(Number(s.reps) || t.reps[0]), val = s.dv ?? (Number(s.reps) ? durVal(Number(s.reps), du) : '');
    return `<div class="set act ${s.done ? 'done' : ''}" data-j="${j}"><span class="sn">${j + 1}</span><span class="pdc">Durée</span>
      <span class="u"><input inputmode="decimal" enterkeyhint="done" data-f="dv" value="${esc(val)}" placeholder="${esc(durVal(t.reps[0], du))}" aria-label="Durée, ${DU[du][1]}"><button type="button" class="ducy" data-act="lv-du" data-j="${j}" aria-label="Changer l'unité">${DU[du][1]}</button></span>
      <button class="ck" data-act="lv-ck" data-j="${j}" aria-label="Fait">${ic('check')}</button></div>`;
  }
  const ph = repPh(it, fail), kp = kgPh(it, j);
  return `<div class="set ${s.done ? 'done' : ''}" data-j="${j}"><span class="sn ${fail ? 'f' : ''}">${fail ? 'À<br>FOND' : j + 1}</span>
    ${e.unit === 'kg' ? `<span class="u"><input inputmode="decimal" enterkeyhint="next" data-f="kg" value="${s.kg === '' || s.kg == null ? '' : esc(String(s.kg).replace('.', ','))}" placeholder="${kp != null ? esc(fkg(kp)) : '—'}" aria-label="Charge, série ${j + 1}"><small>kg</small></span>` : `<span class="pdc">${e.unit === 's' ? 'Chrono' : 'Poids du corps'}</span>`}
    <span class="u"><input inputmode="numeric" enterkeyhint="done" data-f="reps" value="${esc(s.reps ?? '')}" placeholder="${esc(ph)}" aria-label="${e.unit === 's' ? 'Secondes' : 'Répétitions'}, série ${j + 1}"><small>${e.unit === 's' ? 's' : 'rép.'}</small></span>
    <button class="ck" data-act="lv-ck" data-j="${j}" aria-label="Série ${j + 1} faite">${ic('check')}</button></div>${rirRow(it, e, s, j)}`;
}
// Les répétitions en réserve, série par série : « combien tu aurais encore pu en faire ? »
const rirOk = (it, e) => !e.act && e.unit !== 's' && it.role !== 'power';
function rirFb(it, v, j) {
  const tr = it.t.rir, e = EXF[it.ex], lastSet = j === it.sets.length - 1;
  if (it.t.fail && lastSet) return v === 0 ? 'Parfait : jusqu\'au bout. C\'est là que le muscle progresse le plus.' : `Il t'en restait ${v} : la prochaine fois, va jusqu'au bout sur cette série.`;
  if (tr == null) return 'Noté.';
  if (v >= tr + 2) { const kg = Math.max(0, ...it.sets.filter(s => s.done).map(s => numv(s.kg))); return kg ? (lastSet ? `Trop facile : la prochaine fois, ${u(fkg(kg + famInc(e, kg)), 'kg')}.` : 'Trop facile : tu peux ajouter un peu de charge sur la série suivante.') : 'Trop facile : quelques répétitions de plus la prochaine fois.'; }
  if (v < tr - 1) return 'Un peu trop loin : garde-en une de plus sur la suivante.';
  return 'Pile dans la cible. Parfait.';
}
function rirRow(it, e, s, j) {
  if (!s.done || !rirOk(it, e)) return '';
  const v = s.rir, lastDone = it.sets.map(x => x.done).lastIndexOf(true) === j;
  return `<div class="rirrow" data-j="${j}"><span class="rl">Il t'en restait combien ?<small>${it.t.rir != null ? 'Cible : ' + (it.t.rir === 0 ? 'aucune' : it.t.rir) : 'Bien faites, sans tricher'}</small></span>
    <span class="rirc">${[[0, '0'], [1, '1'], [2, '2'], [3, '3'], [4, '4+']].map(([x, l]) => `<button class="${v === x ? 'on' : ''}" data-act="lv-rir" data-j="${j}" data-v="${x}" aria-label="${x === 4 ? '4 ou plus' : x} en réserve">${l}</button>`).join('')}</span>
    ${v != null && lastDone ? `<p class="fb">${esc(rirFb(it, v, j))}</p>` : ''}</div>`;
}
function liveRender(anim, back) {
  const L = UI.live; if (!L || L.done) return;
  const st = L.st, it = st.items[st.cur], e = EXF[it.ex];
  const total = st.items.reduce((a, x) => a + x.sets.length, 0), done = st.items.reduce((a, x) => a + x.sets.filter(s => s.done).length, 0);
  const last = st.cur === st.items.length - 1, ad = allDone(it), t = it.t;
  const rr = t.reps[0] === t.reps[1] ? String(t.reps[0]) : t.reps[0] + '-' + t.reps[1];
  const sg = it.sug || {};
  const lastTxt = sg.last ? sg.last.sets.map(s => (numv(s.kg) ? fkg(s.kg) + NB + 'kg×' : '') + s.reps).join(' · ') : '';
  const y = $('.lv-body', L.el)?.scrollTop || 0;
  L.el.innerHTML = `<div class="lv-top"><button class="iconbtn" data-act="lv-quit" aria-label="Quitter la séance">${ic('close')}</button><div class="lt"><b>${esc(st.name)}${st.v !== 'full' ? ' · ' + FAM_VER[st.v] : ''}</b><small id="lvClock">${clock(Date.now() - st.t0)}</small></div><span class="iconbtn ghostsp" aria-hidden="true"></span></div>
    <div class="lv-prog"><i style="width:${Math.round(100 * done / Math.max(1, total))}%"></i></div>
    <div class="lv-tabs">${st.items.map((x, i) => `<button class="${i === st.cur ? 'on' : allDone(x) ? 'done' : ''}" data-act="lv-go" data-i="${i}" aria-label="Exercice ${i + 1}">${allDone(x) && i !== st.cur ? ic('check') : i + 1}</button>`).join('')}</div>
    <div class="lv-body"><div class="lv-ex ${back ? 'back' : ''}" ${anim && !RM.matches ? '' : 'style="animation:none"'}>
      ${st.cur === 0 && !done ? warmHtml(st.items) : ''}
      <div class="kick t">Exercice ${st.cur + 1} sur ${st.items.length}</div>
      <h2><button class="exn" data-act="lv-info" aria-label="Comment faire : ${esc(e.n)}">${esc(e.n)}${ic('info')}</button></h2><p class="muted">${esc(e.g)}</p>
      <div class="stats">${e.act ? `<div><b>${famDur(t.reps[0])}</b><small>à faire</small></div>` : `<button data-act="lv-adj" aria-label="Changer les séries et les répétitions"><b>${t.sets + NB + '×' + NB + (e.unit === 's' ? famDur(t.reps[0]) : rr)}</b><small>séries × ${e.unit === 's' ? 'durée' : 'rép.'} ${ic('edit')}</small></button>`}${t.rir != null ? `<div><b>${t.rir === 0 ? 'Échec' : t.rir}</b><small>${t.rir === 0 ? 'jusqu\'au bout' : 'en réserve'}</small></div>` : ''}${e.act ? '' : `<button data-act="lv-adj" aria-label="Changer le repos"><b>${t.rest ? restTxt(t.rest) : 'Aucun'}</b><small>de repos ${ic('edit')}</small></button>`}</div>
      ${t.fail ? `<p class="hint">${ic('bolt')}<span>Dernière série : à fond, jusqu'à ne plus pouvoir en faire une de plus.</span></p>` : ''}
      <p class="hint" style="color:var(--ink)">${ic('info')}<span>${esc(e.cue)}</span></p>
      ${sg.why ? `<p class="hint">${ic('spark')}<span>${esc(sg.why)}</span></p>` : lastTxt ? `<p class="hint">${ic('chart')}<span>La dernière fois : ${esc(lastTxt)}</span></p>` : sg.first && e.unit === 'kg' ? `<p class="hint">${ic('spark')}<span>Première fois : prends une charge facile, tu ajusteras à la série suivante.</span></p>` : ''}
      ${e.unit === 'kg' && !e.act ? '<p class="tiny muted" style="margin:2px 0 0">En gris : ce qui est conseillé. Écris autre chose seulement si tu as changé.</p>' : ''}
      ${it.note ? `<p class="hint">${ic('msg')}<span>Oscar : ${esc(it.note)}</span></p>` : ''}
      <div class="sets">${it.sets.map((s, j) => setRow(it, e, s, j)).join('')}</div>
      <button class="addset" data-act="lv-add">+ Ajouter une série</button>
      <div class="lv-tools"><button class="btn soft sm" data-act="lv-swap">${ic('swap')} Remplacer</button><button class="btn soft sm" data-act="lv-skip">${last ? 'Passer' : 'Passer cet exercice'}</button></div>
    </div></div>
    <div class="lv-foot"><button class="btn ${ad ? 'go' : ''}" data-act="${last ? 'lv-finish' : 'lv-next'}">${last ? 'Terminer la séance' : 'Exercice suivant'} ${ic('arrow')}</button></div>`;
  if (!anim) $('.lv-body', L.el).scrollTop = y;
  for (const inp of $$('.set input', L.el)) inp.addEventListener('input', () => {
    const s = it.sets[Number(inp.closest('.set').dataset.j)];
    if (inp.dataset.f === 'dv') { s.dv = inp.value.replace(/[^\d.,]/g, ''); s.du = s.du || durBest(it.t.reps[0]); s.reps = String(durSec(s.dv, s.du) || ''); liveSave(); return; }
    s[inp.dataset.f] = inp.dataset.f === 'kg' ? inp.value.replace(/[^\d.,]/g, '') : inp.value.replace(/\D/g, '');
    if (inp.dataset.f === 'kg' && s.kg !== inp.value) inp.value = s.kg;
    liveSave();
  });
}
ACT['lv-ck'] = t => {
  const st = UI.live.st, it = st.items[st.cur], j = Number(t.dataset.j), s = it.sets[j];
  if (s.done) { s.done = false; delete s.rir; liveSave(); liveRender(false); return; }
  const fail = it.t.fail && j === it.sets.length - 1;
  if (!(Number(s.reps) > 0)) {
    if (fail) { const i = $(`.set[data-j="${j}"] input[data-f=reps]`, UI.live.el); i?.focus(); toast('Jusqu\'au bout : combien de répétitions ?'); return; }
    s.reps = String(it.sug?.reps && !it.sug.first ? it.sug.reps : it.t.reps[0]);   // case vide = le bas de la fourchette : la progression reste honnête
  }
  if (EXF[it.ex].unit === 'kg' && !(numv(s.kg) > 0)) { const kp = kgPh(it, j); if (kp != null) s.kg = String(kp); }   // charge en gris = charge validée
  s.done = true; s.at = Date.now();
  buzz(14); liveSave();
  const ad = allDone(it), lastEx = st.cur === st.items.length - 1;
  liveRender(false);
  if (!(ad && lastEx)) restStart(it.t.rest);
  if (rirOk(it, EXF[it.ex])) setTimeout(() => $(`.rirrow[data-j="${j}"]`, UI.live?.el)?.scrollIntoView({behavior: RM.matches ? 'auto' : 'smooth', block: 'nearest'}), 120);
  tutoEv('check');
};
ACT['lv-rir'] = t => {
  const it = UI.live.st.items[UI.live.st.cur], j = Number(t.dataset.j), s = it.sets[j]; if (!s?.done) return;
  const v = Number(t.dataset.v); s.rir = s.rir === v ? null : v; buzz(8); liveSave();
  const row = t.closest('.rirrow'); if (row) { row.outerHTML = rirRow(it, EXF[it.ex], s, j); $(`.rirrow[data-j="${j}"] .fb`, UI.live.el)?.classList.add('pop'); }
};
ACT['lv-du'] = t => {
  const it = UI.live.st.items[UI.live.st.cur], j = Number(t.dataset.j), s = it.sets[j], K = Object.keys(DU);
  const sec = Number(s.reps) || 0; s.du = K[(K.indexOf(s.du || durBest(sec || it.t.reps[0])) + 1) % K.length];
  s.dv = sec ? durVal(sec, s.du) : undefined; buzz(5); liveSave(); liveRender(false);
};
const liveGo = i => { const st = UI.live.st, b = i < st.cur; st.cur = clamp(i, 0, st.items.length - 1); liveSave(); liveRender(true, b); $('.lv-body', UI.live.el).scrollTop = 0; const tb = $('.lv-tabs button.on', UI.live.el); tb?.scrollIntoView({inline: 'center', block: 'nearest'}); };
ACT['lv-go'] = t => liveGo(Number(t.dataset.i));
ACT['lv-next'] = () => liveGo(UI.live.st.cur + 1);
ACT['lv-skip'] = () => { const st = UI.live.st; if (st.cur === st.items.length - 1) ACT['lv-finish'](); else liveGo(st.cur + 1); };
ACT['lv-add'] = () => { const it = UI.live.st.items[UI.live.st.cur], l = it.sets.at(-1); if (it.sets.length >= 10) return; it.sets.push({kg: '', reps: '', done: false}); it.t.sets = it.sets.length; liveSave(); liveRender(false); buzz(6); };
ACT['lv-info'] = () => ACT.exinfo({dataset: {ex: UI.live.st.items[UI.live.st.cur].ex}});
ACT['lv-swap'] = () => {
  const it = UI.live.st.items[UI.live.st.cur], e = EXF[it.ex], p = prof(), eq = famEquip(p);
  const ids = [...new Set([...e.alt, ...FAM_EX.map(a => a[0]).filter(id => EXF[id].pat === e.pat)])].filter(id => id !== e.id && EXF[id]);
  const L = ids.map(id => EXF[id]).sort((a, b) => famDoable(b, eq, p) - famDoable(a, eq, p));
  sheet({title: 'Remplacer', body: `<p class="small muted">Machine prise, gêne, ou pas le bon matériel ? Choisis un autre exercice pour ${esc(e.n.toLowerCase())}.</p><div class="list">${L.map(a => `<button class="li" data-act="lv-swapto" data-ex="${a.id}"><span class="lt"><b>${esc(a.n)}</b><small>${esc(a.g)}${famDoable(a, eq, p) ? '' : ' · autre matériel'}${(p.zones || []).some(z => a.zones.includes(z)) ? ' · charge une zone sensible' : ''}</small></span>${ic('swap')}</button>`).join('')}</div>`});
};
ACT['lv-swapto'] = t => {
  const st = UI.live.st, it = st.items[st.cur], ex = t.dataset.ex, sg = famSuggest(ex, it.t), nd = it.sets.filter(s => s.done).length;
  const fresh = n => [...Array(Math.max(1, n))].map(() => ({kg: '', reps: '', done: false}));
  if (nd) { const rest = it.sets.length - nd; it.sets = it.sets.filter(s => s.done); st.items.splice(st.cur + 1, 0, {...it, ex, sug: sg, sets: fresh(rest)}); st.cur++; }
  else { it.ex = ex; it.sug = sg; it.sets = fresh(it.sets.length); }
  closeSheets(); liveSave(); liveRender(true); toast('Exercice remplacé'); buzz(8);
};
function liveQuit() {
  if (topSheet()) return topSheet().close();
  const st = UI.live.st, done = st.items.reduce((a, x) => a + x.sets.filter(s => s.done).length, 0);
  const o = sheet({title: 'Quitter la séance ?', body: `<p class="muted">${done ? plural(done, 'série faite', 'séries faites') + ' : tu peux les garder, ça compte.' : 'Rien n\'est encore coché.'}</p>`,
    foot: `${done ? '<button class="btn" data-k="save">Garder ce qui est fait</button>' : ''}<button class="btn ghost" data-k="drop">${done ? 'Tout effacer' : 'Quitter'}</button><button class="btn soft" data-k="stay">Continuer la séance</button>`});
  o.sh.querySelector('.sh-f').onclick = e => {
    const b = e.target.closest('[data-k]'); if (!b) return; o.close();
    if (b.dataset.k === 'save') liveFinish(); else if (b.dataset.k === 'drop') { liveDrop(); liveClose(); toast('Séance effacée'); }
  };
}
ACT['lv-quit'] = () => liveQuit();
ACT['lv-finish'] = async () => {
  const st = UI.live.st, total = st.items.reduce((a, x) => a + x.sets.length, 0), done = st.items.reduce((a, x) => a + x.sets.filter(s => s.done).length, 0);
  if (!done) return liveQuit();
  if (done < total && !await ask('Terminer maintenant ?', `${done} séries sur ${total} faites. C'est déjà une vraie séance.`, 'Terminer', 'Continuer')) return;
  liveFinish();
};

// ---------- Le repos entre les séries ----------
function restStart(sec) { if (!(sec > 0)) return; const st = UI.live.st; st.rest = {end: Date.now() + sec * 1000, dur: sec}; liveSave(); restShow(); }
function restShow() {
  let b = $('.restbox'); const r = UI.live?.st.rest; if (!r) return;
  if (!b) { b = el('div', 'restbox'); b.setAttribute('role', 'timer'); document.body.append(b); }
  const was = UI.anim; UI.anim = false;
  b.innerHTML = `${ring(1, {s: 76, w: 6, c: '#fff', label: ''})}<div class="rt"><b>Repos</b><small>Respire, bois une gorgée d'eau.</small></div><div class="rbtns"><button class="btn" data-act="rest-skip">Passer</button><span class="rpm"><button class="btn ghost" data-act="rest-add" data-d="-15" aria-label="15 secondes de moins">−15</button><button class="btn ghost" data-act="rest-add" data-d="15" aria-label="15 secondes de plus">+15</button></span></div>`;
  UI.anim = was; b.classList.remove('end'); requestAnimationFrame(() => b.classList.add('on'));
  restLoop();
}
function restLoop() {
  cancelAnimationFrame(UI.restRaf);
  const b = $('.restbox'), r = UI.live?.st.rest; if (!b || !r) return;
  const c = b.querySelector('.rf'), lab = b.querySelector('.ring b'), L = Number(c.getAttribute('stroke-dasharray'));
  const f = () => {
    const rr = UI.live?.st.rest; if (!rr) return;
    const left = rr.end - Date.now(); if (left <= 0) return restEnd();
    c.style.strokeDashoffset = (L * (1 - left / (rr.dur * 1000))).toFixed(1);
    const s = Math.ceil(left / 1000); lab.textContent = s >= 60 ? Math.floor(s / 60) + ':' + pad2(s % 60) : String(s);
    UI.restRaf = requestAnimationFrame(f);
  };
  f();
}
function restEnd(skipped) {
  cancelAnimationFrame(UI.restRaf);
  const b = $('.restbox'), had = !!UI.live?.st.rest;
  if (UI.live) { UI.live.st.rest = null; liveSave(); }
  if (!b) return;
  if (!skipped && had) {
    buzz([40, 70, 40]); b.classList.add('end');
    b.querySelector('.rt b').textContent = 'C\'est reparti !'; b.querySelector('.rt small').textContent = 'Série suivante.';
    b.querySelector('.ring b').textContent = '0';
    setTimeout(() => b.classList.remove('on'), 1300);
  } else b.classList.remove('on');
  setTimeout(() => { if (!b.classList.contains('on')) b.remove(); }, 1900);
}
ACT['rest-skip'] = () => { restEnd(true); tutoEv('rest-skip'); };
// Plus ou moins de repos pendant le repos : on change aussi le repos prévu de cet exercice (pour les séries suivantes).
ACT['rest-add'] = t => {
  const r = UI.live?.st.rest; if (!r) return; const d = Number(t?.dataset?.d) || 15, left = (r.end - Date.now()) / 1000;
  if (d < 0 && left <= 5) return restEnd(true);
  r.end += d * 1000; r.dur = Math.max(5, r.dur + d); liveSave(); buzz(6);
  const it = UI.live.st.items[UI.live.st.cur]; if (it?.t) { it.t.rest = clamp((it.t.rest || 0) + d, 0, 600); liveSave(); liveRender(false); }
};
// Adapter l'exercice en direct : séries, répétitions (ou durée), repos. La réserve visée, elle, reste réglée par l'appli.
ACT['lv-adj'] = () => {
  const L0 = UI.live; if (!L0) return; const it = L0.st.items[L0.st.cur], e = EXF[it.ex], sx = e.unit === 's';
  const RL = [0, 15, 30, 45, 60, 75, 90, 120, 150, 180, 240, 300];
  const body = () => { const t = it.t, rr = sx ? famDur(t.reps[0]) : t.reps[0] === t.reps[1] ? String(t.reps[0]) : t.reps[0] + '-' + t.reps[1];
    return `<div class="adj"><div><span>Séries</span><span class="stp"><button data-a="s" data-d="-1" aria-label="Une série de moins">${ic('minus')}</button><i>${it.sets.length}</i><button data-a="s" data-d="1" aria-label="Une série de plus">${ic('plus')}</button></span></div>
      <div><span>${sx ? 'Durée' : 'Répétitions'}</span><span class="stp"><button data-a="r" data-d="-1" aria-label="Moins">${ic('minus')}</button><i>${rr}</i><button data-a="r" data-d="1" aria-label="Plus">${ic('plus')}</button></span></div>
      <div><span>Repos</span><span class="stp"><button data-a="p" data-d="-1" aria-label="Moins de repos">${ic('minus')}</button><i>${t.rest ? restTxt(t.rest) : 'Aucun'}</i><button data-a="p" data-d="1" aria-label="Plus de repos">${ic('plus')}</button></span></div></div>
      <p class="tiny muted">Trop dur ou trop facile aujourd'hui ? Adapte ici. La réserve visée, elle, est réglée par l'appli selon tes séances.</p>`; };
  const o = sheet({title: esc(e.n), body: body()});
  o.sh.addEventListener('click', ev => {
    const b = ev.target.closest('[data-a]'); if (!b) return; const d = Number(b.dataset.d), t = it.t;
    if (b.dataset.a === 's') {
      if (d > 0 && it.sets.length < 10) it.sets.push({kg: '', reps: '', done: false});
      if (d < 0 && it.sets.length > 1) { const k = it.sets.map(x => x.done).lastIndexOf(false); if (k >= 0 && it.sets.filter(x => !x.done).length) it.sets.splice(k, 1); else return toast('Les séries faites restent.'); }
      t.sets = it.sets.length;
    } else if (b.dataset.a === 'r') {
      const st = sx ? (t.reps[0] >= 120 ? 15 : 5) : 1, lo = clamp(t.reps[0] + d * st, sx ? 5 : 1, sx ? 3600 : 50), w = t.reps[1] - t.reps[0];
      t.reps = [lo, lo + w]; if (it.sug) it.sug = {...it.sug, reps: null};
    } else { t.rest = RL[clamp(RL.indexOf(RL.reduce((a, x) => Math.abs(x - t.rest) < Math.abs(a - t.rest) ? x : a, 90)) + d, 0, RL.length - 1)]; }
    buzz(5); liveSave(); liveRender(false); o.sh.querySelector('.sh-b').innerHTML = body();
  });
};

// ---------- La fin : enregistrement, records, la flamme qui se remplit ----------
function liveFinish() {
  const L = UI.live; if (!L || L.done) return;
  restEnd(true);
  const st = L.st, id = famId();
  const actMin = Math.round(st.items.filter(x => EXF[x.ex]?.act).reduce((a, x) => a + x.sets.filter(s => s.done).reduce((b, s) => b + (Number(s.reps) || 0), 0), 0) / 60);
  const log = {id, date: st.date, at: new Date(st.t0).toTimeString().slice(0, 5), sid: st.sid, name: st.name, v: st.v, min: Math.max(1, actMin, Math.round((Date.now() - st.t0) / 60000)),
    items: st.items.map(x => ({ex: x.ex, t: {sets: x.t.sets, reps: x.t.reps, rir: x.t.rir}, sets: x.sets.map(s => ({kg: numv(s.kg), reps: Number(s.reps) || 0, rir: s.rir ?? null, done: !!s.done}))}))};
  const before = famLogs(), gap = before.length ? ddiff(st.date, before.at(-1).date) : null, mon = monday(st.date), need = famNeed(famGoal()), wkBefore = famWeekDone(mon);
  log.records = famRecords(log).map(r => ({ex: r.ex, kg: r.kg, reps: r.reps})); log.ton = Math.round(famTonnage(log));
  const {id: _, ...data} = log; FS.put('log', id, data);
  liveDrop(); L.done = id; wake(false); clearInterval(L.tick);
  const n = before.length + 1, recs = log.records, wkAfter = famWeekDone(mon), weekNow = wkBefore < need && wkAfter >= need;
  const msg = n === 1 ? pickR(FAM_MSG.first) : gap != null && gap > 10 ? pickR(FAM_MSG.comeback) : recs.length ? pickR(FAM_MSG.record) : st.v !== 'full' ? pickR(FAM_MSG.light) : pickR(FAM_MSG.done);
  const mile = FAM_MSG.milestone[n], sets = famSetsDone(log);
  const left = Math.max(0, need - wkAfter);
  L.el.innerHTML = `<div class="fin" style="overflow-y:auto;height:100%"><div class="ffill" id="ffill"><i class="fglow"></i><canvas aria-hidden="true"></canvas></div>
    <p class="ffl" id="ffl"><b>Objectif séances</b><span><b class="num" id="ffn">${Math.min(wkBefore, need)}</b>/${need} cette semaine</span></p>
    <h1>${n === 1 ? 'Première séance !' : 'Séance faite !'}</h1><p class="muted" style="max-width:32ch">${esc(msg)}</p>
    <div class="grid3"><div><b data-count="${log.min}">${log.min}</b><small>minutes</small></div><div><b data-count="${sets}">${sets}</b><small>séries</small></div><div><b data-count="${log.ton}">${fbig(log.ton)}</b><small>kg soulevés</small></div></div>
    ${recs.length ? `<div class="recs">${recs.map((r, i) => `<div class="rec" style="animation-delay:${0.5 + i * 0.12}s">${ic('trophy')}<span><b>${esc(EXF[r.ex]?.n || r.ex)}</b><br><small>${r.kg ? u(fkg(r.kg), 'kg') + ' × ' + r.reps : u(r.reps, EXF[r.ex]?.unit === 's' ? 's' : 'rép.')} · nouveau record</small></span></div>`).join('')}</div>` : ''}
    ${weekNow ? `<p class="fin-note t">${esc(pickR(FAM_MSG.week))}</p>` : left ? `<p class="fin-note">Encore ${plural(left, 'séance', 'séances')} cette semaine pour ta flamme.</p>` : ''}
    ${mile ? `<p class="fin-note g">${esc(mile)}</p>` : ''}
    <div class="rpe"><b>C'était dur comment ?</b><div class="sg">${[[3, 'Facile'], [5, 'Correct'], [7, 'Dur'], [9, 'Très dur']].map(([v, l]) => `<button data-act="lv-rpe" data-v="${v}">${l}</button>`).join('')}</div></div>
    <button class="btn" data-act="lv-close" style="margin-top:auto;max-width:420px">Terminer</button></div>`;
  UI.anim = true; countUp(L.el); UI.anim = false;
  buzz(recs.length ? [30, 50, 30, 50, 60] : [25, 50, 25]);
  flameFill($('#ffill', L.el), Math.min(1, wkBefore / need), Math.min(1, wkAfter / need), weekNow, () => { const f = $('#ffn', L.el); if (f) f.textContent = Math.min(wkAfter, need); });
  if (TU) tutoEnd(true);
}
ACT['lv-rpe'] = t => { const id = UI.live?.done, l = id && FS.get('log', id); if (l) FS.put('log', id, {...l, rpe: Number(t.dataset.v)}); $$('.rpe button').forEach(c => c.classList.toggle('on', c === t)); buzz(6); };
ACT['lv-close'] = () => liveClose();
// La flamme de la fin de séance : vide au départ, elle se remplit de feu jusqu'à la part de l'objectif de la semaine
// (2 séances sur 3 : aux 2/3). Des braises montent de la surface. Si cette séance donne la flamme de la semaine, la
// flamme se remplit jusqu'en haut puis s'embrase : éclair de lumière, onde, gerbe d'étincelles, et elle reste en feu.
const FLAME_D = 'M12 22.5a7 7 0 0 0 7-7c0-4.8-4.2-7-4.8-11.8-3.2 2.1-6.4 5.9-6.4 10.1-1.1-.6-1.7-1.7-1.9-3-1.1 1.5-1.9 3-1.9 4.7a7 7 0 0 0 8 7z';
function flameFill(box, from, to, big, onFull) {
  if (!box) return;
  const cv = box.querySelector('canvas'), W = 200, H = 250, dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  const x = cv.getContext('2d'), P = new Path2D(FLAME_D), k = 8.4, ox = (W - 24 * k) / 2, oy = H - 10 - 22.5 * k;
  const TOP = 3.6, BOT = 22.5, ink = getComputedStyle(box).color, glow = box.querySelector('.fglow');
  const E = [], t0 = performance.now(), D0 = 450, DUR = 600 + 2200 * Math.max(0.25, to - from);
  let lv = from, fire = 0, won = false, last = t0;
  const ease = q => q < 0.5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2;
  const spawn = (n, yS, hot) => { for (let i = 0; i < n; i++) E.push({x: 6.5 + Math.random() * 11, y: yS, vx: (Math.random() - 0.5) * 0.02, vy: -(0.012 + Math.random() * 0.03) * (hot ? 1.7 : 1), r: 0.1 + Math.random() * (hot ? 0.26 : 0.18), l: 1, d: 0.006 + Math.random() * 0.012, out: Math.random() < (hot ? 0.45 : 0.18)}); };
  const draw = (now) => {
    const dt = Math.min(48, now - last) / 16.7; last = now;
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
    x.save(); x.translate(ox, oy); x.scale(k, k);
    const y = BOT - lv * (BOT - TOP + 0.6);
    if (lv > 0.002) {
      x.save(); x.clip(P);
      const g = x.createLinearGradient(0, BOT, 0, y - 1); g.addColorStop(0, '#C9241B'); g.addColorStop(0.55, '#F0612A'); g.addColorStop(1, '#FFC23D');
      x.fillStyle = g; x.beginPath(); x.moveTo(0, 30);
      for (let i = 0; i <= 24; i += 0.5) x.lineTo(i, y + Math.sin(i * 1.3 + now / 260) * 0.28 + Math.sin(i * 0.7 - now / 410) * 0.18);
      x.lineTo(24, 30); x.closePath(); x.fill();
      x.globalCompositeOperation = 'lighter';                      // la lueur chaude à la surface
      const h = x.createLinearGradient(0, y - 1.2, 0, y + 2.5); h.addColorStop(0, 'rgba(255,210,90,0)'); h.addColorStop(0.4, 'rgba(255,214,120,.55)'); h.addColorStop(1, 'rgba(255,140,40,0)');
      x.fillStyle = h; x.fillRect(0, y - 1.2, 24, 3.7);
      x.restore();
    }
    // Les braises : elles montent de la surface ; certaines sortent de la flamme et s'éteignent dans l'air.
    if (lv > 0.02 && !RM.matches && E.length < 120 && Math.random() < (fire ? 0.9 : 0.45)) spawn(fire ? 2 : 1, y + 0.3, fire);
    x.globalCompositeOperation = 'lighter';
    for (let i = E.length - 1; i >= 0; i--) {
      const p = E[i]; p.x += (p.vx + Math.sin(now / 300 + i) * 0.006) * dt * 6; p.y += p.vy * dt * 6; p.l -= p.d * dt;
      if (p.l <= 0 || (!p.out && p.y < y - 2.5)) { E.splice(i, 1); continue; }
      const a = Math.max(0, p.l), c = a > 0.7 ? '255,214,120' : a > 0.35 ? '255,140,45' : '220,70,25';
      x.fillStyle = `rgba(${c},${(a * 0.9).toFixed(2)})`; x.beginPath(); x.arc(p.x, p.y, p.r * (0.5 + a * 0.5), 0, 6.283); x.fill();
    }
    x.globalCompositeOperation = 'source-over';
    x.lineWidth = 0.55; x.lineJoin = 'round'; x.strokeStyle = lv >= 0.999 ? '#F0612A' : ink; x.globalAlpha = lv >= 0.999 ? 0.9 : 0.55; x.stroke(P); x.globalAlpha = 1;
    x.restore();
    if (glow) glow.style.opacity = (0.15 + lv * 0.6 + fire * 0.25).toFixed(2);
  };
  if (RM.matches) { lv = to; fire = big || to >= 1 ? 1 : 0; draw(t0); onFull?.(); if (big) box.classList.add('won'); return; }
  const loop = now => {
    if (!box.isConnected) return;
    const q = Math.min(1, Math.max(0, (now - t0 - D0) / DUR)); lv = from + (to - from) * ease(q);
    if (q >= 1 && !won) {
      won = true; onFull?.();
      if (big) { fire = 0.01; box.classList.add('won'); buzz([30, 40, 30, 40, 80]); flameBurst(box); spawn(60, TOP + 6, true); }
      else if (to >= 1) fire = 1;
    }
    if (big && fire > 0 && fire < 1) fire = Math.min(1, fire + 0.03);
    draw(now); requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
// Un moment « flamme » plein écran (pour les repas) : la flamme se remplit jusqu'à la part de l'objectif de la semaine,
// et s'embrase si l'objectif est atteint. On ferme avec « Continuer » (ou en touchant le fond).
function flameMoment({kind = 'r', label = 'Objectif repas', unit = 'journée', units = 'journées', title = '', text = '', n = 1, need = 4, big = false, onClose} = {}) {
  $('.fmom')?.remove();
  const w = el('div', 'fmom ' + kind), from = Math.min(1, Math.max(0, n - 1) / need), to = Math.min(1, n / need);
  w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true');
  w.innerHTML = `<div class="fin"><div class="ffill"><i class="fglow"></i><canvas aria-hidden="true"></canvas></div>
    <p class="ffl ${kind}"><b>${esc(label)}</b><span><b class="num">${Math.min(Math.max(0, n - 1), need)}</b>/${need} cette semaine</span></p>
    <h1>${esc(title)}</h1>${text ? `<p class="muted" style="max-width:32ch">${esc(text)}</p>` : ''}
    ${!big && n < need ? `<p class="fin-note">Encore ${plural(need - n, unit, units)} cette semaine pour ta flamme.</p>` : ''}
    <button class="btn" data-fx style="margin-top:auto;max-width:420px">Continuer</button></div>`;
  document.body.append(w); requestAnimationFrame(() => w.classList.add('on'));
  const close = () => { if (w.classList.contains('off')) return; w.classList.add('off'); w.classList.remove('on'); setTimeout(() => { w.remove(); onClose?.(); }, 320); };
  w.querySelector('[data-fx]').onclick = close;
  buzz([20, 40, 20]);
  flameFill(w.querySelector('.ffill'), from, to, big, () => { const f = w.querySelector('.ffl .num'); if (f) f.textContent = Math.min(n, need); });
  return close;
}
// La grande gerbe : un éclair, une onde qui part de la flamme, des centaines d'étincelles qui retombent doucement.
function flameBurst(box) {
  const r = box.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height * 0.55, c = el('canvas'); c.className = 'fburst'; document.body.append(c);
  const dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight; c.width = W * dpr; c.height = H * dpr; c.style.width = W + 'px'; c.style.height = H + 'px';
  const x = c.getContext('2d'), P = [...Array(220)].map(() => { const a = Math.random() * 6.283, v = 2 + Math.random() * 9; return {x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 3, r: 1 + Math.random() * 2.6, l: 1, d: 0.006 + Math.random() * 0.01}; });
  const t0 = performance.now();
  const f = now => {
    const T = (now - t0) / 1000; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H); x.globalCompositeOperation = 'lighter';
    if (T < 0.5) { const g = x.createRadialGradient(cx, cy, 0, cx, cy, 60 + T * 700); g.addColorStop(0, `rgba(255,220,140,${(0.55 * (1 - T / 0.5)).toFixed(2)})`); g.addColorStop(1, 'rgba(255,120,40,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
    if (T < 1.1) { x.strokeStyle = `rgba(255,170,70,${(0.7 * (1 - T / 1.1)).toFixed(2)})`; x.lineWidth = 6 * (1 - T / 1.1) + 1; x.beginPath(); x.arc(cx, cy, 30 + T * 420, 0, 6.283); x.stroke(); }
    for (const p of P) { p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.09; p.x += p.vx; p.y += p.vy; p.l -= p.d; if (p.l <= 0) continue; const c2 = p.l > 0.6 ? '255,236,170' : p.l > 0.3 ? '255,160,60' : '230,80,30'; x.fillStyle = `rgba(${c2},${p.l.toFixed(2)})`; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.283); x.fill(); }
    if (T < 3.2 && c.isConnected) requestAnimationFrame(f); else c.remove();
  };
  requestAnimationFrame(f);
}

// ---------- Le tutoriel : le tour des 4 onglets, puis la 1re séance. C'est la personne qui fait chaque geste. ----------
// Étape « next » : on montre et on explique, bouton Suivant. Étape « ev » : on attend le bon geste.
// Pendant le tutoriel, rien d'autre ne répond : on ne peut toucher que ce qui est demandé (ou la bulle).
// Chaque étape trouve sa cible à chaque image : si l'écran change (feuille, séance, repos), la bulle suit.
const tuOn = t => UI.tab === t && !$('.sh.on') && !UI.live;
const tuNav = t => !$('.sh.on') && !UI.live && $(`#nav [data-tab=${t}]`);
const TUTO = [
  {id: 'hello', next: true, text: 'Bienvenue ! On fait le tour de l\'appli ensemble, en 1 minute. Tu fais chaque geste, la bulle te guide.'},
  {id: 'forme', next: true, get: () => tuOn('today') && ($('[data-act=chk]') || $('[data-act=chk-edit]'))?.closest('.card'), text: 'Chaque jour, dis comment tu te sens : 3 touches. L\'appli adapte ta séance à ta forme.'},
  {id: 'card', next: true, get: () => tuOn('today') && $('#todayCard'), text: () => $('#todayCard[data-act=sess]') ? 'Ta séance du jour. On la lance ensemble à la fin du tour.' : 'Ici : ta séance du jour, ou ton jour de repos.'},
  {id: 'flames', next: true, get: () => tuOn('today') && $('.card.flames'), text: 'Tes flammes : ton objectif séances et ton objectif repas, semaine après semaine. Les deux le même jour : une journée parfaite, et la carte prend feu !'},
  {id: 'acct', next: true, get: () => tuOn('today') && $('#top .avatar'), text: 'Ton compte : ton profil, tes réglages, et ce tutoriel si tu veux le revoir.'},
  {id: 'go-train', ev: 'tab-train', get: () => tuNav('train'), text: 'Touche « Séances », en bas.'},
  {id: 'progc', next: true, get: () => tuOn('train') && $('.card.progc'), text: 'Ton programme. Garde le doigt sur ⠿ et fais glisser une séance sur le jour que tu veux.'},
  {id: 'plan', next: true, get: () => tuOn('train') && $('[data-act=wk]')?.closest('.card'), text: 'Ta semaine. Touche + sur un jour pour noter quelque chose de rapide : vélo, marche, un exercice.'},
  {id: 'mynew', next: true, get: () => tuOn('train') && $('#app [data-act=my-new]'), text: 'Ici, tu crées ta propre séance. Elle se range dans ton programme, avec son échauffement.'},
  {id: 'go-food', ev: 'tab-food', get: () => tuNav('food'), text: 'Maintenant, touche « Repas ».'},
  {id: 'food', next: true, get: () => tuOn('food') && ($('.card.energy') || $('#app .card')), text: 'Tes calories et tes protéines du jour. Les barres se remplissent avec les repas que tu coches.'},
  {id: 'meals', next: true, get: () => tuOn('food') && $('#mealList'), text: 'Touche « + Choisir » pour ajouter un plat ou un aliment. Touche le rond quand c\'est mangé.'},
  {id: 'go-prog', ev: 'tab-prog', get: () => tuNav('prog'), text: 'Touche « Progrès ».'},
  {id: 'prog', next: true, get: () => tuOn('prog') && $('#app .card'), text: 'Tes progrès : tes semaines réussies, tes séances, tes kilos soulevés. Tout se remplit tout seul.'},
  {id: 'go-today', ev: 'tab-today', get: () => tuNav('today'), text: 'Revenons à l\'accueil : touche « Aujourd\'hui ».'},
  {id: 'open', ev: 'open-sess', get: () => tuOn('today') && $('#todayCard[data-act=sess]'), lost: () => 'final', text: 'Voici ta séance. Touche la carte pour voir ce qu\'il y a dedans.'},
  {id: 'ver', ev: 'ver', get: () => $('.sh.on .seg'), lost: () => (closeSheets(), 'open'), text: 'Peu de temps ou petite forme ? Choisis ta version. Pour une 1re fois, Express (15 min) suffit.'},
  {id: 'start', ev: 'start', get: () => $('.sh.on .sh-f [data-act=start]') || (!$('.sh.on') && $('#todayCard [data-act=start]')), lost: () => (closeSheets(), 'open'), text: 'Tout est prêt. Lance la séance !'},
  {id: 'check', ev: 'check', get: () => UI.live && !UI.live.done && !$('.sh.on') && $('.live .set:not(.done)'), lost: () => UI.live ? null : 'open', text: 'Fais ta 1re série. En gris : ce qui est conseillé. Change-le si besoin, puis touche la coche.'},
  {id: 'rest', ev: 'rest-skip', get: () => $('.restbox.on [data-act=rest-skip]'), lost: () => 'final', text: 'Le repos démarre tout seul. Touche « Passer » quand tu es prêt(e).'},
  {id: 'final', final: true, text: () => UI.live ? 'Bravo, tu sais tout ! Continue ta séance à ton rythme. Oscar verra tes progrès.' : 'Tu connais l\'appli ! Ta séance t\'attend sur l\'accueil quand tu veux.'}
];
let TU = null;
const tuIdx = id => TUTO.findIndex(s => s.id === id);
const tutoTarget = () => { const s = TU && TUTO[TU.i]; return s && !s.final && s.get ? s.get() || null : null; };
function tutoStart(again) {
  if (TU || UI.screen !== 'main' || UI.live) return;
  closeSheets(); UI.tab = 'today'; UI.force = today(); UI.ver = null; window.scrollTo(0, 0); renderTab(false);
  TU = {i: 0, miss: 0, seen: -1};
  const lay = el('div'); lay.id = 'cm';
  lay.innerHTML = '<div class="hole"></div><div class="bub" role="dialog" aria-live="polite"><span class="arr"></span><p></p><div class="row sb"><small></small><span class="bb"><button class="skip">Passer le tutoriel</button><button class="btn sm nx">Suivant</button></span></div></div>';
  document.body.append(lay); TU.lay = lay;
  lay.querySelector('.skip').onclick = () => tutoEnd();
  lay.querySelector('.nx').onclick = () => { if (TU) { TU.i++; TU.miss = 0; buzz(5); } };
  document.addEventListener('click', tutoGuard, true); document.addEventListener('pointerdown', tutoGuard, true);
  tutoLoop();
}
// Seule la cible d'une étape « geste » répond (et la bulle). Le reste de l'écran est en pause.
function tutoGuard(e) {
  if (!TU || e.target.closest?.('#cm .bub')) return;
  const s = TUTO[TU.i], tg = s?.ev ? tutoTarget() : null;
  if (tg && tg.contains(e.target)) return;
  e.stopPropagation(); e.preventDefault();
}
function tutoEv(name) {
  if (!TU) return;
  const i = TUTO.findIndex((s, k) => k >= TU.i && s.ev === name);
  if (i >= 0) { TU.i = i + 1; TU.miss = 0; }
}
function tutoLoop() {
  if (!TU) return;
  const s = TUTO[TU.i], lay = TU.lay, hole = lay.querySelector('.hole'), bub = lay.querySelector('.bub');
  if (TU.seen !== TU.i) {
    TU.seen = TU.i; bub.querySelector('p').textContent = typeof s.text === 'function' ? s.text() : s.text;
    bub.querySelector('small').textContent = s.final ? '' : `${TU.i + 1} / ${TUTO.length - 1}`;
    const sk = bub.querySelector('.skip'); sk.textContent = s.final ? 'C\'est parti !' : 'Passer';
    sk.className = s.final ? 'btn sm skip' : 'skip';
    bub.querySelector('.nx').style.display = s.next ? '' : 'none';
    bub.style.animation = 'none'; void bub.offsetWidth; bub.style.animation = '';
    TU.scrolled = false; if (s.final) buzz([20, 40, 20]);
  }
  const tg = tutoTarget();
  if (!tg) {
    hole.style.cssText = `left:50%;top:50%;width:0;height:0;opacity:${s.final || s.id === 'hello' ? 1 : 0}`;
    bub.classList.remove('up', 'down'); bub.querySelector('.arr').style.display = 'none';
    bub.style.top = Math.round(innerHeight / 2 - bub.offsetHeight / 2) + 'px';
    if (!s.final && s.get && ++TU.miss > (s.next ? 40 : 90)) {   // la cible n'est pas là : on passe, ou on reprend au bon endroit
      TU.miss = 0;
      if (s.next) TU.i++;
      else if (s.lost) { const to = s.lost(); if (to) TU.i = tuIdx(to); }
    }
  } else {
    TU.miss = 0;
    const r = tg.getBoundingClientRect();
    if (!TU.scrolled && (r.top < 70 || r.bottom > innerHeight - 90)) { TU.scrolled = true; tg.scrollIntoView({block: 'center', behavior: RM.matches ? 'auto' : 'smooth'}); }
    const pd = 8;
    hole.style.cssText = `left:${r.left - pd}px;top:${r.top - pd}px;width:${r.width + pd * 2}px;height:${r.height + pd * 2}px;opacity:1`;
    const bh = bub.offsetHeight, below = innerHeight - r.bottom > bh + 34;
    bub.classList.toggle('up', below); bub.classList.toggle('down', !below);
    const top = below ? r.bottom + pd + 16 : r.top - pd - 16 - bh;
    bub.style.top = Math.round(clamp(top, 10, innerHeight - bh - 10)) + 'px';
    const br = bub.getBoundingClientRect(), ax = clamp(r.left + r.width / 2 - br.left, 26, br.width - 26);
    bub.querySelector('.arr').style.display = ''; bub.style.setProperty('--ax', ax + 'px');
  }
  TU.raf = requestAnimationFrame(tutoLoop);
}
function tutoEnd(quiet) {
  if (!TU) return;
  cancelAnimationFrame(TU.raf); TU.lay.remove();
  document.removeEventListener('click', tutoGuard, true); document.removeEventListener('pointerdown', tutoGuard, true);
  const fin = TU.i >= TUTO.length - 1; TU = null;
  const p = FS.get('profile', 'main'); if (p && !p.tuto) FS.put('profile', 'main', {...p, tuto: true});
  if (!quiet && !fin) toast('Tu peux revoir le tutoriel dans ton compte');
}
