'use strict';
/* TNR Boîtes · le démarrage : connexion (la même que TNR Athletics), données, raccourcis Android, réglages. */
const VERSION = 'boites-2';
const APP = document.documentElement.dataset.app || 'boites';
function readyCheck() {
  if (readyShown || !D.rd.manual || !D.rd.g) return;
  readyShown = true; const l = $('#load'); if (l) { l.classList.add('out'); setTimeout(() => l.remove(), 420); }
  corbFx(); dirty(); shortcut();
}
// Les raccourcis de l'icône (appui long sur Android) : ?go=seance, matin, soir, eau.
function shortcut() {
  const g = QS.get('go'); if (!g) return;
  try { history.replaceState(null, '', location.pathname + (TEST ? '?test=1' + (QS.get('day') ? '&day=' + QS.get('day') : '') + (ESSAI ? '&essai=1' : '') : '')); } catch (e) {}
  setTimeout(() => { if (g === 'seance') go('T', 'seance', {noSlide: true}); else if (g === 'matin') ACT.qMatin(); else if (g === 'soir') ACT.qSoir(); else if (g === 'eau') { go('N', 'repas', {noSlide: true}); setTimeout(() => scrollToEl($('.box[data-box=N] .wat')), 450); } }, 250);
}
// Minuit passé, l'appli restée ouverte : on passe au nouveau jour.
function dayTick() { if (TEST) return; const k = key(new Date()); if (k !== TODAY) { TODAY = k; dirty(); } }
setInterval(dayTick, 60000); document.addEventListener('visibilitychange', () => { if (!document.hidden) { dayTick(); dirty(); } });

/* ---------- réglages ---------- */
const CRED = {b: ['Denali au lever du soleil', 'Mary Lewandowski, domaine public'], t: ['Coucher de soleil, Seedskadee', 'USFWS, domaine public'], n: ['La Palouse au printemps', 'Caleb Riston, CC0'], r: ['Ciel de nuit, Baiersdorf', 'Markus Spiske, CC0']};
ACT.settings = () => openSheet({title: 'Réglages', render: () => `
  <p class="lbl" style="margin-top:0">Fond</p><div class="seg" role="group" aria-label="Fond"><span class="thumb" style="width:calc((100% - 6px)/3);transform:translateX(${['photo', 'dessin', 'uni'].indexOf(BG.mode) * 100}%)"></span>${[['photo', 'Photo'], ['dessin', 'Dessin'], ['uni', 'Uni']].map(([m, n]) => `<button type="button" data-act="setBg" data-arg="${m}" aria-pressed="${BG.mode === m}">${n}</button>`).join('')}</div>
  ${BG.mode === 'photo' ? `<div class="chips" style="margin-top:10px">${[['a', 'Série 1'], ['b', 'Série 2']].map(([s, n]) => `<button type="button" class="chip" data-act="setBgSet" data-arg="${s}" aria-pressed="${BG.set === s}">${n}</button>`).join('')}</div>` : ''}
  <p class="lbl">Vibrations</p><div class="seg" role="group" aria-label="Vibrations"><span class="thumb" style="width:calc((100% - 6px)/2);transform:translateX(${store.get('hap', true) ? 0 : 100}%)"></span><button type="button" data-act="setHap" data-arg="1" aria-pressed="${store.get('hap', true) !== false}">Oui</button><button type="button" data-act="setHap" data-arg="0" aria-pressed="${store.get('hap', true) === false}">Non</button></div>
  ${TEST && !ESSAI ? '' : `<p class="lbl">Mode essai</p><div class="seg" role="group" aria-label="Mode essai"><span class="thumb" style="width:calc((100% - 6px)/2);transform:translateX(${ESSAI ? 0 : 100}%)"></span><button type="button" data-act="essaiSet" data-arg="1" aria-pressed="${ESSAI}">Oui</button><button type="button" data-act="essaiSet" data-arg="0" aria-pressed="${!ESSAI}">Non</button></div>
  <p class="tiny dim" style="margin:8px 0 0;line-height:1.5">${ESSAI ? 'Tes vraies données s’affichent, mais rien n’est envoyé : tes essais restent sur ce téléphone. TNR Athletics ne voit rien.' : 'Mode réel : tout ce que tu fais est enregistré et visible dans TNR Athletics.'}</p>`}
  <div class="list" style="margin-top:16px">
    ${ESSAI ? rowBtn('essaiReset', 'restore', 'Effacer mes essais', essaiCount() ? essaiCount() + ' changement' + (essaiCount() > 1 ? 's' : '') + ' gardé' + (essaiCount() > 1 ? 's' : '') + ' sur ce téléphone' : 'Aucun essai pour l’instant') : ''}
    ${rowBtn('syncNow', 'sync', 'Synchroniser la montre et la balance', D.sync.garmin ? 'Garmin : ' + new Date(D.sync.garmin).toLocaleString('fr-FR', {dateStyle: 'short', timeStyle: 'short'}) : '')}
    <a class="row" href="../corbeille/${TEST ? '?test=1' : ''}"><span class="ic">${ic('bin')}</span><span class="tx"><b>La corbeille</b><span>Les blocs retirés, à remettre si tu veux</span></span><span class="chev">${ic('chev')}</span></a>
    <a class="row" href="../../"><span class="ic">${ic('arrow')}</span><span class="tx"><b>TNR Athletics</b><span>L'appli classique, inchangée</span></span><span class="chev">${ic('chev')}</span></a>
    ${TEST ? rowBtn('testReset', 'restore', 'Remettre les données de test à zéro', 'Mode test : rien ne part vers Supabase') : rowBtn('signOut', 'x', 'Se déconnecter', '')}
  </div>
  <p class="lbl">Photos des fonds</p><p class="tiny dim" style="margin:0;line-height:1.6">${Object.values(CRED).map(([t, by]) => `${esc(t)} · ${esc(by)}`).join('<br>')}<br>Wikimedia Commons.</p>
  <p class="tiny dim" style="margin:12px 0 0">${VERSION}${TEST ? ' · mode test' : ESSAI ? ' · mode essai' : ''}</p>`});
ACT.setBg = el => { BG.mode = el.dataset.arg; store.set('bg', BG.mode); bgBuild(); hap('tick'); sheetRender(SH.at(-1)); };
ACT.setBgSet = el => { BG.set = el.dataset.arg; store.set('bgset', BG.set); bgBuild(); hap('tick'); sheetRender(SH.at(-1)); };
ACT.setHap = el => { store.set('hap', el.dataset.arg === '1'); hap('tick'); sheetRender(SH.at(-1)); };
ACT.syncNow = async () => { if (TEST) { toast('Mode test : pas de synchro'); return; } if (typeof RECUP_SYNC !== 'function') { toast('Synchro indisponible'); return; } toast('Synchro en cours…'); try { await RECUP_SYNC(); toast('Données à jour'); } catch (e) { toast('La synchro a échoué'); } };
ACT.signOut = async () => { closeSheet({force: true}); try { await RECUP_SIGNOUT?.(); } catch (e) {} location.reload(); };

/* ---------- l'appli Corbeille : une seule page, par famille ---------- */
const CB = {fam: store.get('cbfam', 'all')};
function corbPage() {
  const back = D.bx?.back || {}, L = CORB.filter(c => CB.fam === 'all' || c.f === CB.fam), n = Object.keys(back).length;
  return `<div class="hstack" style="align-items:center"><h1 class="title grow">Corbeille</h1><a class="chip" href="../boites/${TEST ? '?test=1' : ''}" style="text-decoration:none">TNR Boîtes ${ic('chev')}</a></div><p class="sub">${CORB.length} blocs de TNR Athletics, retirés de la nouvelle appli${n ? ' · ' + n + ' ' + plural(n, 'remis') : ''}</p>
    <label class="field sel" style="display:flex;align-items:center;gap:10px;margin:0 0 14px"><span class="muted">Famille</span><select data-cbfam class="grow" aria-label="Famille">${[['all', 'Toutes'], ...CFAM].map(([f, nm]) => `<option value="${f}"${CB.fam === f ? ' selected' : ''}>${nm} · ${f === 'all' ? CORB.length : CORB.filter(c => c.f === f).length}</option>`).join('')}</select></label>
    ${L.map(c => `<section class="card cb" id="cb-${c.id}"><div class="ch"><h3 class="eb">${esc(c.n)}</h3><span class="pill">${esc((CFAM.find(x => x[0] === c.f) || [])[1] || '')}</span></div>
      <p class="small muted" style="margin:0 0 12px">${esc(c.why)}</p><div class="cbb">${cTry(c.r)}</div>
      <div class="btns">${back[c.id] ? `<button type="button" class="btn ghost" data-act="corbOut" data-arg="${c.id}">Retirer de ${esc(BOXES[back[c.id]]?.name || 'Bilan')}</button>` : `<button type="button" class="btn soft" data-act="corbIn" data-arg="${c.id}" style="--acc:var(--${corbBox(c)})">${ic('restore')}Remettre dans ${esc(BOXES[corbBox(c)]?.name || 'Bilan')}</button>`}</div></section>`).join('')}
    <div class="btns"><a class="btn ghost" href="../boites/${TEST ? '?test=1' : ''}">Retour à l'appli</a></div>`;
}
document.addEventListener('change', e => { if (e.target.matches?.('[data-cbfam]')) { CB.fam = e.target.value; store.set('cbfam', CB.fam); hap('tick'); dirtyCorb(); $('#corb')?.scrollTo({top: 0}); } });

/* ---------- c'est parti ---------- */
async function boot() {
  try {
    $$('[data-ic]').forEach(b => { b.innerHTML = ic(b.dataset.ic); });
    if (APP === 'corbeille') {
      let cbR = 0;
      dirtyCorb = () => { if (cbR) return; cbR = requestAnimationFrame(() => { cbR = 0; const el = $('#corb .pane'); if (!el) return; const y = $('#corb').scrollTop, prev = keepVals(el); el.innerHTML = corbPage(); afterPaint(el, prev); $('#corb').scrollTop = y; }); };
      dirty = () => dirtyCorb();
      window.readyCheck = () => {};
      ACT.box = () => { location.href = '../boites/' + (TEST ? '?test=1' : ''); };
    } else { bgBuild(); swRender(); go(NAV.box, null, {noSlide: true, top: true}); }
    exLoad(); wuLoad();
    DB = TEST ? await testBoot() : await recupGetDb();
    if (ESSAI) DB = makeEssaiDb(DB);
    if (ESSAI) { document.documentElement.dataset.essai = '1'; const g = $('header [data-act="settings"]'); if (g && !$('.essai-pill')) g.insertAdjacentHTML('beforebegin', '<button type="button" class="essai-pill" data-act="settings" aria-label="Mode essai : rien n\'est envoyé. Ouvrir les réglages">Essai</button>'); }
    subscribe(DB);
    if (APP === 'corbeille') { const l = $('#load'); setTimeout(() => { l?.classList.add('out'); setTimeout(() => l?.remove(), 420); dirtyCorb(); }, 300); }
    if (!TEST && 'serviceWorker' in navigator) (APP === 'corbeille' ? navigator.serviceWorker.register('../corbeille/sw.js', {scope: '../corbeille/'}) : navigator.serviceWorker.register('sw.js', {scope: './'})).catch(() => {});
  } catch (e) {
    console.error(e); const l = $('#load'); if (l) l.innerHTML = `<p class="t" style="max-width:300px;text-align:center">L'appli ne démarre pas : ${esc(e.message || e)}.</p><button class="btn" onclick="location.reload()">Réessayer</button>`;
  }
}
boot();
