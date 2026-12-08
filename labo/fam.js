/* ================= TNR Famille · les écrans =================
   Accueil, compte, questionnaire, puis 4 onglets : Aujourd'hui, Séances, Repas, Progrès.
   La séance en direct, le minuteur, les confettis et le tutoriel sont dans fam-live.js. */
'use strict';
const A = document.getElementById('app');
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const RM = matchMedia('(prefers-reduced-motion: reduce)');
const buzz = p => { try { navigator.vibrate?.(p); } catch (e) {} };
const ICON = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  dumb: '<path d="M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11"/>',
  bowl: '<path d="M3 11h18a9 7 0 0 1-18 0z"/><path d="M9 7.5c0-1.6 1-2.4 2-3M13 7.5c0-1.6 1-2.4 2-3"/>',
  chart: '<path d="M4 20V11M10 20V5M16 20v-6M21 20H3"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>', chevR: '<path d="M9 6l6 6-6 6"/>', chevL: '<path d="M15 6l-6 6 6 6"/>', chevD: '<path d="M6 9l6 6 6-6"/>', chevU: '<path d="M6 15l6-6 6 6"/>', home: '<path d="M4 11l8-6.5 8 6.5M6.5 9.5V19h11V9.5"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z"/>', timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 2M9.5 2.5h5"/>',
  swap: '<path d="M7 7.5h12.5l-3.5-3.5M17 16.5H4.5L8 20"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.1"/>',
  flame: '<path d="M12 21.5a6.5 6.5 0 0 0 6.5-6.5c0-4.5-4-6.5-4.5-11-3 2-6 5.5-6 9.5-1-.6-1.6-1.6-1.8-2.8-1 1.4-1.7 2.8-1.7 4.3a6.5 6.5 0 0 0 7.5 6.5z"/>',
  trophy: '<path d="M8 4h8v5.5a4 4 0 0 1-8 0zM8 6.5H5a3 3 0 0 0 3.2 4M16 6.5h3a3 3 0 0 1-3.2 4M12 13.5V17M8.5 20.5h7M9.5 17h5v3.5h-5z"/>',
  drop: '<path d="M12 3.5s6 6.8 6 11a6 6 0 0 1-12 0c0-4.2 6-11 6-11z"/>', moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  edit: '<path d="M4 20h4L19.5 8.5l-4-4L4 16z"/>', cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  msg: '<path d="M4 5.5h16v11H9l-5 4z"/>', bolt: '<path d="M13 2.5L5 13.5h6.5l-1 8 8-11H12z"/>',
  leaf: '<path d="M5 19.5C5 11 10.5 5 20 4.5c0 9-5.5 15-14 15zM5 19.5l7.5-7.5"/>', heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20z"/>',
  spark: '<path d="M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4z"/>', logout: '<path d="M14.5 4H19v16h-4.5M10.5 8l-4 4 4 4M6.5 12H16"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  sad: '<circle cx="12" cy="12" r="9"/><path d="M8.5 16.2c2-1.8 5-1.8 7 0M9 9.8v.4M15 9.8v.4"/>', mid: '<circle cx="12" cy="12" r="9"/><path d="M8.5 15h7M9 9.8v.4M15 9.8v.4"/>',
  happy: '<circle cx="12" cy="12" r="9"/><path d="M8.3 13.8c2 2.4 5.4 2.4 7.4 0M9 9.8v.4M15 9.8v.4"/>', home: '<path d="M4 11l8-6.5 8 6.5v9H4z"/>',
  book: '<path d="M5 4.5h10.5a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h10.5"/>', send: '<path d="M4 12l16-7.5-6 16-2.5-6.5z"/>',
  share: '<path d="M12 14.5V3.5M8 7.5l4-4 4 4"/><path d="M8.5 10.5H6v10h12v-10h-2.5"/>', addsq: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/>',
  dots: '<path d="M5.5 12h.01M12 12h.01M18.5 12h.01" stroke-width="3.4"/>', phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.6"/><path d="M11 18.3h2"/>',
  down: '<path d="M12 3.5v11.5M7.5 10.5L12 15l4.5-4.5M5 20h14"/>', copy: '<rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2.5"/><path d="M15.5 8.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h2.5"/>',
  list: '<path d="M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01"/>', up: '<path d="M6 15l6-6 6 6"/>'
};
const ic = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true">${ICON[n] || ''}</svg>`;
const UI = {screen: '', tab: 'today', anim: true, ver: null, verFor: null, foodDay: null, weekOff: 0, force: false, q: null};
const PREF = Object.assign({theme: 'auto', big: false}, (() => { try { return JSON.parse(localStorage.getItem('fam:prefs') || '{}'); } catch (e) { return {}; } })());
const savePref = () => { localStorage.setItem('fam:prefs', JSON.stringify(PREF)); applyPrefs(); };
function applyPrefs() {
  const r = document.documentElement;
  if (PREF.theme === 'auto') r.removeAttribute('data-theme'); else r.dataset.theme = PREF.theme;
  r.toggleAttribute('data-big', !!PREF.big); setBar();
}
const isDark = () => PREF.theme === 'dark' || (PREF.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
const setBar = c => $('meta[name=theme-color]')?.setAttribute('content', c || (UI.screen === 'welcome' ? '#0B1733' : isDark() ? '#060B1A' : '#F2F3F7'));

// ---------- Petits messages ----------
let toastT;
function toast(msg, ms = 2600) {
  let t = $('.toast'); if (!t) { t = el('div', 'toast'); t.setAttribute('role', 'status'); document.body.append(t); }
  t.textContent = msg; requestAnimationFrame(() => t.classList.add('on'));
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms);
}

// ---------- Couches (feuilles, séance) et bouton « retour » du téléphone ----------
const OV = []; let guard = false, ignorePop = 0, ovT = 0;
function ovSync() { clearTimeout(ovT); ovT = setTimeout(ovSyncNow, 0); }
function ovSyncNow() {
  if (OV.length && !guard) { history.pushState({famOv: 1}, ''); guard = true; }
  else if (!OV.length && guard) { guard = false; ignorePop++; history.back(); }
}
addEventListener('popstate', () => {
  if (ignorePop) { ignorePop--; return; }
  guard = false; const top = OV.at(-1);
  if (top) (top.back || top.close)(); ovSync();
});
const rubber = (x, d, c = 0.55) => (x * d * c) / (d + c * x);
function sheet({title = '', body = '', foot = '', cls = '', onClose} = {}) {
  const z = 61 + OV.length * 2, scrim = el('div', 'scrim'), sh = el('div', 'sh ' + cls);
  scrim.style.zIndex = z - 1; sh.style.zIndex = z;
  sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true');
  sh.innerHTML = `<div class="grab"><i></i></div><div class="sh-h"><h2>${title}</h2><button class="iconbtn" data-x aria-label="Fermer">${ic('close')}</button></div><div class="sh-b">${body}</div>${foot ? `<div class="sh-f">${foot}</div>` : ''}`;
  document.body.append(scrim, sh);
  const o = {sh, scrim, closed: false, close() {
    if (o.closed) return; o.closed = true; const i = OV.indexOf(o); if (i >= 0) OV.splice(i, 1);
    sh.classList.remove('on'); scrim.classList.remove('on'); setTimeout(() => { sh.remove(); scrim.remove(); }, 480);
    onClose?.(); ovSync();
  }};
  scrim.onclick = () => o.close(); sh.querySelector('[data-x]').onclick = () => o.close();
  // Tirer la feuille vers le bas pour la fermer : elle suit le doigt, et part si le geste va assez loin ou vite.
  let y0 = 0, dy = 0, H = [], on = false;
  const start = e => { if (e.target.closest('button,input,textarea,select')) return; on = true; y0 = e.clientY; dy = 0; H = [[e.timeStamp, e.clientY]]; sh.classList.add('drag'); try { e.currentTarget.setPointerCapture(e.pointerId); } catch (x) {} };
  const move = e => { if (!on) return; dy = e.clientY - y0; H.push([e.timeStamp, e.clientY]); if (H.length > 6) H.shift(); sh.style.transform = `translateY(${dy > 0 ? dy : -rubber(-dy, sh.offsetHeight)}px)`; scrim.style.opacity = String(clamp(1 - dy / sh.offsetHeight, 0, 1)); };
  const end = () => { if (!on) return; on = false; sh.classList.remove('drag'); scrim.style.opacity = ''; const [ta, ya] = H[0], [tb, yb] = H.at(-1), v = (yb - ya) / Math.max(1, tb - ta); sh.style.transform = ''; if (dy + v * 180 > sh.offsetHeight * 0.33 || v > 0.7) o.close(); };
  for (const h of sh.querySelectorAll('.grab,.sh-h')) { h.addEventListener('pointerdown', start); h.addEventListener('pointermove', move); h.addEventListener('pointerup', end); h.addEventListener('pointercancel', end); }
  requestAnimationFrame(() => requestAnimationFrame(() => { scrim.classList.add('on'); sh.classList.add('on'); }));
  OV.push(o); ovSync(); return o;
}
const closeSheets = () => { for (const o of [...OV].reverse()) if (o.sh) o.close(); };
const topSheet = () => [...OV].reverse().find(o => o.sh);
function ask(title, text, yes, no = 'Annuler', danger) {
  return new Promise(res => {
    let done = false;
    const o = sheet({title, body: `<p class="muted">${text}</p>`, foot: `<button class="btn ${danger ? 'go' : ''}" data-yes>${yes}</button><button class="btn ghost" data-no>${no}</button>`, onClose: () => { if (!done) res(false); }});
    o.sh.querySelector('[data-yes]').onclick = () => { done = true; res(true); o.close(); };
    o.sh.querySelector('[data-no]').onclick = () => { done = true; res(false); o.close(); };
  });
}

// ---------- Actions (un seul écouteur pour tous les boutons) ----------
const ACT = {};
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]'); if (!t || t.disabled) return;
  const f = ACT[t.dataset.act]; if (!f) return;
  e.preventDefault(); f(t, e);
});
// Le chiffre qui monte de 0 (une fois, quand l'onglet s'ouvre).
function countUp(root) {
  if (RM.matches) return;
  for (const n of $$('[data-count]', root)) {
    const v = Number(n.dataset.count), d = Number(n.dataset.dec || 0), fmt = x => d ? fnum(x, d) : fbig(x), t0 = performance.now();
    if (!(v > 0)) continue;
    const step = t => { const k = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - k, 3); n.textContent = fmt(v * e); if (k < 1) requestAnimationFrame(step); };
    n.textContent = fmt(0); requestAnimationFrame(step);
  }
}
function ring(f, {s = 64, w = 7, c = 'var(--t)', label = '', sub = ''} = {}) {
  const r = (s - w) / 2, L = 2 * Math.PI * r, off = L * (1 - clamp(f || 0, 0, 1));
  return `<div class="ring" style="width:${s}px;height:${s}px"><svg width="${s}" height="${s}"><circle class="rb" cx="${s / 2}" cy="${s / 2}" r="${r}" stroke-width="${w}"/><circle class="rf" cx="${s / 2}" cy="${s / 2}" r="${r}" stroke-width="${w}" stroke="${c}" stroke-dasharray="${L.toFixed(1)}" stroke-dashoffset="${UI.anim && !RM.matches ? L.toFixed(1) : off.toFixed(1)}" data-off="${off.toFixed(1)}"/></svg><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
}
const playRings = root => requestAnimationFrame(() => requestAnimationFrame(() => $$('.rf[data-off]', root).forEach(c => { c.style.strokeDashoffset = c.dataset.off; })));
const initial = () => (prof().name || FamAcc.cur()?.name || '?').trim().charAt(0).toUpperCase() || '?';

// ---------- Écrans ----------
function show(name, arg) {
  closeSheets(); UI.screen = name;
  ({welcome: vWelcome, signup: vSignup, login: vLogin, quiz: vQuiz, main: vMain})[name](arg);
  setBar(); window.scrollTo(0, 0);
}
ACT.go = t => show(t.dataset.to);
function route() {
  const a = FamAcc.cur();
  if (!a) return show('welcome');
  if (UI.relog) { const e = UI.relog; UI.relog = null; return show('login', {email: e, again: true}); }
  const p = FS.get('profile', 'main');
  if (!p?.done) return show('quiz');
  if (!progOf()) FS.put('prog', 'main', famGenerate(p));
  show('main');
  if (typeof liveResume === 'function' && liveResume()) return;
  if (!p.tuto && typeof tutoStart === 'function') setTimeout(tutoStart, 700);
}

function vWelcome(still) {
  // Sur un téléphone, dans le navigateur : on installe d'abord l'appli (sur iPhone, l'appli installée a sa propre mémoire).
  const web = !INST.std && INST.mobile && !localStorage.getItem('fam:web');
  const bot = UI.installed ? `<div class="inst-ok">${ic('check')}<b>C'est installé !</b><span>Ouvre « TNR Famille » depuis ton écran d'accueil.</span></div><button class="link wl-link" data-act="web-ok">Continuer ici</button>`
    : web ? `<p class="wl-step">Étape 1 sur 2 · 30 secondes</p><button class="btn" data-act="install">${ic('down')} Installer l'application</button><button class="link wl-link" data-act="web-ok">Continuer dans le navigateur</button>`
    : `<button class="btn" data-act="go" data-to="signup">Créer mon compte</button><button class="btn ghost" data-act="go" data-to="login">J'ai déjà un compte</button>${!INST.std && !INST.mobile ? '<button class="link wl-link" data-act="install">L\'avoir sur mon téléphone</button>' : ''}`;
  A.innerHTML = `<div class="scr welcome ${still ? '' : 'scr-in'}">
    <div class="wl-bg"><i></i><i></i><i></i></div>
    <div class="logo"><b>TNR</b><span>FAMILLE</span></div>
    <div class="wl-mid"><h1>Bouge mieux,<br>à ton rythme.</h1>
      <p>Des séances faites pour toi, de 15 minutes à 1 heure. À la salle ou à la maison. Oscar suit tes progrès.</p>
      <div class="wl-feat"><span>${ic('dumb')}Séances adaptées</span><span>${ic('bowl')}Repas simples</span><span>${ic('chart')}Progrès visibles</span></div></div>
    <div class="wl-bot">${bot}</div></div>`;
}

// ---------- Installer l'appli : gratuit, sans App Store ni Play Store ----------
// Android : le vrai bouton « Installer » du téléphone. iPhone : 3 gestes guidés dans Safari. Ordinateur : le lien à ouvrir sur le téléphone.
const INST = (() => {
  const ua = navigator.userAgent, ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return {
    get std() { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; },
    ios, android: /Android/i.test(ua), mobile: ios || /Android|Mobile/i.test(ua),
    safari: ios && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(ua),
    inapp: /FBAN|FBAV|FB_IAB|Instagram|Messenger|Snapchat|Line\/|MicroMessenger|TikTok|musical_ly|; wv\)/i.test(ua)
  };
})();
const famUrl = () => location.origin + location.pathname.replace(/[^/]*$/, '');
ACT['web-ok'] = () => { localStorage.setItem('fam:web', '1'); UI.installed = false; vWelcome(true); };
ACT.install = async () => {
  const e = window.FAM_BIP;
  if (e) {
    try { await e.prompt(); const r = await e.userChoice; window.FAM_BIP = null; if (r?.outcome === 'accepted') instDone(); } catch (x) { instSheet(); }
    return;
  }
  instSheet();
};
function instDone() {
  UI.installed = true; buzz([20, 40, 20]); closeSheets();
  if (UI.screen === 'welcome') vWelcome(true); else toast('C\'est installé : ouvre « TNR Famille » depuis ton écran d\'accueil.', 4000);
}
function instSheet() {
  const url = famUrl(), a = FamAcc.cur();
  let title, steps, foot = '';
  if (INST.inapp) {
    title = 'Ouvre le lien dans ton navigateur';
    steps = [['dots', 'Touche ··· ou ⋮, en haut ou en bas de l\'écran.'], ['arrow', `Choisis « Ouvrir dans ${INST.ios ? 'Safari' : 'Chrome'} » (ou « Ouvrir dans le navigateur »).`], ['down', 'Là, touche « Installer l\'application ».']];
  } else if (INST.ios) {
    title = 'Installer sur iPhone';
    steps = [['share', INST.safari ? 'Touche le bouton Partager. Tu ne le vois pas ? Touche ··· puis « Partager ».' : 'Touche le bouton Partager, dans la barre d\'adresse.'],
      ['addsq', 'Descends un peu, puis touche « Sur l\'écran d\'accueil ».'], ['check', 'Touche « Ajouter ». L\'appli apparaît sur ton écran d\'accueil.']];
    if (a) steps.push(['user', a.local ? 'Tes séances sont gardées dans ce navigateur : relie d\'abord ton compte à Oscar (Mon compte), pour les retrouver dans l\'appli.' : 'Ensuite, ouvre l\'appli et connecte-toi avec ton e-mail : tout revient.']);
    if (INST.safari && !INST.inapp && /iPhone|iPod/.test(navigator.userAgent)) foot = `<p class="inst-here">Le bouton est juste en dessous ${ic('chevD')}</p>`;
  } else if (INST.android) {
    title = 'Installer sur Android';
    steps = [['dots', 'Touche le menu ⋮ du navigateur, en haut à droite. Tu vois « Ouvrir dans Chrome » ? Touche-le d\'abord.'], ['down', 'Touche « Installer l\'application » ou « Ajouter à l\'écran d\'accueil ».'], ['check', 'Confirme : l\'appli arrive avec tes autres applis.']];
  } else {
    title = 'L\'avoir sur ton téléphone';
    steps = [['phone', 'Envoie-toi ce lien, puis ouvre-le sur ton téléphone.'], ['down', 'Touche « Installer l\'application » et suis les 3 gestes.'], ['check', 'C\'est gratuit, sans App Store ni Play Store.']];
  }
  const o = sheet({title, cls: 'inst', body: `<ol class="isteps">${steps.map(([i, t], k) => `<li><span class="n">${k + 1}</span>${ic(i)}<span>${esc(t)}</span></li>`).join('')}</ol>
    ${INST.inapp || !INST.mobile ? `<div class="copy"><input class="inp" readonly value="${esc(url)}" aria-label="Lien de l'appli"><button class="btn sm soft" data-copy>${ic('copy')} Copier</button></div>` : ''}
    <p class="tiny muted">Gratuit. L'appli est la même que dans le navigateur : rien à télécharger depuis un store.</p>`, foot});
  o.sh.querySelector('[data-copy]')?.addEventListener('click', async () => {
    const i = o.sh.querySelector('.copy input');
    try { await navigator.clipboard.writeText(url); } catch (x) { i.select(); document.execCommand?.('copy'); }
    buzz(8); toast('Lien copié');
  });
}
// Le téléphone dit « on peut installer » (Android) : le bouton ouvre alors la vraie fenêtre d'installation.
document.addEventListener('fam-bip', () => { if (UI.screen === 'welcome' && !UI.installed) vWelcome(true); });
addEventListener('appinstalled', () => { window.FAM_BIP = null; instDone(); });
matchMedia('(display-mode: standalone)').addEventListener?.('change', () => { if (UI.screen === 'welcome') vWelcome(true); });
const pwField = (id, ac) => `<div class="pw"><input class="inp" id="${id}" type="password" autocomplete="${ac}" minlength="8" required><button type="button" data-act="eye" aria-label="Montrer le mot de passe">${ic('eye')}</button></div>`;
ACT.eye = t => { const i = t.parentElement.querySelector('input'); i.type = i.type === 'password' ? 'text' : 'password'; };
const ERR = {exists: 'Ce compte existe déjà : connecte-toi.', 'exists-local': 'Ce compte existe déjà sur ce téléphone : connecte-toi.', weak: 'Mot de passe trop simple : 8 caractères au moins.', rate: 'Trop d\'essais d\'un coup : attends une minute.', badlogin: 'E-mail ou mot de passe incorrect.', net: 'Pas de réseau : réessaie dans un instant.', closed: 'Les inscriptions sont fermées : demande à Oscar.', other: 'Ça n\'a pas marché : réessaie.'};
const okEmail = e => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim());
function vSignup() {
  A.innerHTML = `<form class="scr auth scr-in" id="fSign" novalidate>
    <button type="button" class="iconbtn backbtn" data-act="go" data-to="welcome" aria-label="Retour">${ic('chevL')}</button>
    <h1>Crée ton compte</h1><p class="lead">Ton prénom, ton e-mail et un mot de passe. C'est tout.</p>
    <div class="field"><label for="sn">Ton prénom</label><input class="inp" id="sn" autocomplete="given-name" maxlength="30" required></div>
    <div class="field"><label for="se">E-mail</label><input class="inp" id="se" type="email" inputmode="email" autocomplete="email" autocapitalize="off" required></div>
    <div class="field"><label for="sp">Mot de passe</label>${pwField('sp', 'new-password')}<small class="muted tiny">8 caractères au moins.</small></div>
    <p class="err" id="sErr" role="alert"></p>
    <div class="q-foot"><button class="btn" id="sGo">Créer mon compte</button><button type="button" class="link" data-act="go" data-to="login">J'ai déjà un compte</button></div></form>`;
  $('#fSign').onsubmit = async e => {
    e.preventDefault();
    const name = $('#sn').value.trim(), email = $('#se').value.trim().toLowerCase(), pw = $('#sp').value, er = $('#sErr'), b = $('#sGo');
    $$('.inp').forEach(i => i.classList.remove('bad'));
    if (!name) { $('#sn').classList.add('bad'); er.textContent = 'Écris ton prénom.'; return; }
    if (!okEmail(email)) { $('#se').classList.add('bad'); er.textContent = 'Vérifie ton e-mail.'; return; }
    if (pw.length < 8) { $('#sp').classList.add('bad'); er.textContent = ERR.weak; return; }
    er.textContent = ''; b.classList.add('busy');
    try { await famSignUp(name, email, pw); route(); }
    catch (x) { er.textContent = ERR[famErr(x).code] || ERR.other; b.classList.remove('busy'); }
  };
}
function vLogin(o = {}) {
  A.innerHTML = `<form class="scr auth scr-in" id="fLog" novalidate>
    <button type="button" class="iconbtn backbtn" data-act="go" data-to="welcome" aria-label="Retour">${ic('chevL')}</button>
    <h1>${o.again ? 'Reconnecte-toi' : 'Content de te revoir'}</h1><p class="lead">${o.again ? 'Ta connexion a expiré. Tes séances sont bien gardées sur ce téléphone.' : 'Ton e-mail et ton mot de passe.'}</p>
    <div class="field"><label for="le">E-mail</label><input class="inp" id="le" type="email" inputmode="email" autocomplete="email" autocapitalize="off" value="${esc(o.email || '')}" required></div>
    <div class="field"><label for="lp">Mot de passe</label>${pwField('lp', 'current-password')}</div>
    <p class="err" id="lErr" role="alert"></p>
    <div class="q-foot"><button class="btn" id="lGo">Se connecter</button><button type="button" class="link" data-act="forgot">Mot de passe oublié ?</button></div></form>`;
  $('#fLog').onsubmit = async e => {
    e.preventDefault();
    const email = $('#le').value.trim().toLowerCase(), pw = $('#lp').value, er = $('#lErr'), b = $('#lGo');
    if (!okEmail(email)) { er.textContent = 'Vérifie ton e-mail.'; return; }
    if (!pw) { er.textContent = 'Écris ton mot de passe.'; return; }
    er.textContent = ''; b.classList.add('busy');
    try { await famSignIn(email, pw); route(); }
    catch (x) { er.textContent = ERR[famErr(x).code] || ERR.other; b.classList.remove('busy'); }
  };
}
ACT.forgot = () => sheet({title: 'Mot de passe oublié', body: `<p>Pas de panique : demande à Oscar. Il peut te donner un nouveau mot de passe depuis son appli coach.</p><p class="note">Ton compte est seulement sur ce téléphone ? Tu peux aussi en recréer un : tes séances déjà faites ici restent sur ce téléphone.</p>`});

// ---------- Comptes : sur le serveur si Oscar l'a activé, sinon sur ce téléphone ----------
async function famSignUp(name, email, pw) {
  if (FamAcc.byEmail(email)) throw {code: 'exists-local'};
  let acc = null;
  if (await famRecheck()) {
    try { const r = await BK.signUp(email, pw); acc = {uid: r.uid, email, name, local: false}; }
    catch (e) { const x = famErr(e); if (['exists', 'weak', 'rate'].includes(x.code)) throw x; }
  }
  if (!acc) { const salt = famId(); acc = {uid: 'loc-' + famId(), email, name, local: true, salt, hash: await famHash(pw, salt)}; }
  FamAcc.upsert(acc); FamAcc.setCur(acc.uid); FS.open(acc.uid);
  FS.put('profile', 'main', {...(FS.get('profile', 'main') || {}), name, email, created: today()});
  FamSync.soon(50); return acc;
}
// Recopie les données d'un compte du téléphone vers le compte du serveur (rien ne se perd).
function famMove(fromUid) {
  let o = {}; try { o = JSON.parse(localStorage.getItem('fam:data:' + fromUid) || '{}'); } catch (e) {}
  const D = o.D || {}, M = o.M || {};
  for (const col in D) for (const id in D[col]) { const k = col + '/' + id; if ((M[k] || 0) > (FS.M[k] || 0)) { (FS.D[col] ||= {})[id] = D[col][id]; FS.M[k] = M[k]; FS.Q[k] = M[k]; } }
  FS.save();
}
async function famSignIn(email, pw) {
  const loc = FamAcc.byEmail(email);
  if (await famRecheck()) {
    try {
      const r = await BK.signIn(email, pw);
      const acc = FamAcc.upsert({uid: r.uid, email, name: loc?.name || '', local: false});
      FamAcc.setCur(acc.uid); FS.open(acc.uid);
      if (loc?.local) { famMove(loc.uid); FamAcc.saveAll(FamAcc.all().filter(a => a.uid !== loc.uid)); }
      await FamSync.run();
      if (!acc.name) { acc.name = prof().name || ''; FamAcc.upsert(acc); }
      return acc;
    } catch (e) { const x = famErr(e); if (!loc?.local || (x.code !== 'badlogin' && x.code !== 'net')) throw x; }
  }
  if (loc?.local) {
    if (await famHash(pw, loc.salt) !== loc.hash) throw {code: 'badlogin'};
    FamAcc.setCur(loc.uid); FS.open(loc.uid); return loc;
  }
  if (loc && !loc.local && !BK?.on) throw {code: 'net'};
  throw {code: BK ? 'badlogin' : 'net'};
}
// Un compte créé sur le téléphone avant qu'Oscar n'active la synchro : on le relie au serveur, données comprises.
async function famLink(pw) {
  const a = FamAcc.cur(); if (!a?.local || !(await famRecheck())) return;
  if (await famHash(pw, a.salt) !== a.hash) throw {code: 'badlogin'};
  let r; try { r = await BK.signUp(a.email, pw); } catch (e) { if (famErr(e).code !== 'exists') throw e; r = await BK.signIn(a.email, pw); }
  FamAcc.upsert({uid: r.uid, email: a.email, name: a.name, local: false}); FamAcc.saveAll(FamAcc.all().filter(x => x.uid !== a.uid));
  FamAcc.setCur(r.uid); FS.open(r.uid); famMove(a.uid); await FamSync.run();
}

// ---------- Le questionnaire (1 minute, une question par écran) ----------
const DEF_DAYS = {1: [2], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5]};
const QZ = [
  {id: 'sex', t: 'Tu es…', sub: 'Pour adapter tes séances et tes repères.', type: 'one', opts: [['f', 'Une femme'], ['m', 'Un homme'], ['x', 'Je préfère ne pas dire']]},
  {id: 'age', t: 'Quel âge as-tu ?', type: 'num', min: 12, max: 95, def: 35, unit: 'ans'},
  {id: 'goal', t: 'Ton objectif principal ?', sub: 'Un seul : celui qui compte le plus pour toi.', type: 'one', opts: FAM_GOALS},
  {id: 'level', t: 'En musculation, tu…', type: 'one', opts: [[1, 'Débutes', 'Jamais ou presque'], [2, 'En as déjà fait', 'Un peu, ou il y a longtemps'], [3, 'T\'entraînes souvent', 'Régulièrement, depuis plus d\'un an']]},
  {id: 'effort', when: a => a.level >= 2, t: 'Dans une série, tu t\'arrêtes…', sub: 'Pas de bonne ou de mauvaise réponse : l\'appli t\'aidera à doser.', type: 'one', opts: [['stop', 'Quand ça devient dur', 'Il m\'en reste souvent 4 ou plus'], ['near', 'Quand il m\'en reste 1 ou 2', 'Proche de l\'échec, sans y aller'], ['fail', 'Quand je ne peux plus', 'Jusqu\'à l\'échec, à chaque série']]},
  {id: 'place', t: 'Où vas-tu t\'entraîner ?', type: 'one', opts: [['salle', 'À la salle'], ['maison', 'À la maison'], ['les2', 'Les deux', 'Le programme marche dans les deux']]},
  {id: 'equip', when: a => a.place !== 'salle', t: 'Ton matériel à la maison', sub: 'Touche tout ce que tu as. Rien ? Pas de souci : le poids du corps suffit.', type: 'multi', opts: FAM_EQUIP, none: 'Rien du tout'},
  {id: 'freq', t: 'Combien de séances de muscu par semaine ?', sub: a => famBones(a) ? '2 séances par semaine suffisent pour garder des muscles et des os solides.' : 'Conseil : 2 ou 3 suffisent pour bien progresser.', type: 'chips', opts: [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6']], unit: 'par semaine'},
  {id: 'days', t: 'Quels jours ?', sub: a => `Choisis ${a.freq} jour${a.freq > 1 ? 's' : ''}. Tu pourras déplacer une séance quand tu veux.`, type: 'days'},
  {id: 'dur', t: 'Combien de temps par séance ?', sub: 'Échauffement compris. Les jours pressés, une version de 15 minutes existe.', type: 'chips', opts: [[20, '20', 'min'], [30, '30', 'min'], [45, '45', 'min'], [60, '60', 'min'], [75, '75', 'min']]},
  {id: 'sport', t: 'Tu fais un autre sport ?', sub: 'On l\'ajoute à ta semaine pour bien doser la fatigue.', type: 'one', opts: [['', 'Non'], ...FAM_SPORTS]},
  {id: 'sportdays', when: a => a.sport, t: a => sportName(a.sport) + ' : quels jours ?', sub: 'Touche tes jours habituels.', type: 'days', free: true},
  {id: 'zones', t: 'Une zone à ménager ?', sub: 'On évite les exercices qui la chargent. Douleur forte ou qui dure : parles-en à un médecin.', type: 'multi', opts: FAM_ZONES, none: 'Aucune'},
  {id: 'meals', t: 'Et les repas ?', type: 'one', opts: [['plan', 'Je veux planifier mes repas', 'Idées, semaine, protéines et eau'], ['simple', 'Juste des repères simples', 'La règle de la main et l\'eau'], ['non', 'Non merci']]},
  {id: 'veg', when: a => a.meals === 'plan', t: 'Tu manges…', type: 'one', opts: [['', 'De tout'], ['vege', 'Végétarien']]},
  {id: 'kg', when: a => a.meals !== 'non', t: 'Ton poids', sub: 'Facultatif. Seulement pour calculer tes protéines. Il reste entre toi et Oscar.', type: 'num', min: 30, max: 200, def: a => a.sex === 'f' ? 65 : 75, unit: 'kg', skip: true}
];
const qSteps = a => QZ.filter(s => !s.when || s.when(a));
const qv = (x, a) => typeof x === 'function' ? x(a) : x;
function vQuiz(o = {}) {
  const p = prof();
  if (!UI.q || o.edit) UI.q = {i: 0, dir: 1, edit: !!o.edit, a: o.edit ? {...p, sport: p.sport?.kind || '', sportdays: p.sport?.days || [], veg: p.veg ? 'vege' : '', flex: !(p.days || []).length} : {}};
  qRender();
}
// stay = on coche sur place (choix multiples, jours) : l'écran ne rejoue pas son entrée, il change juste la coche.
function qRender(stay) {
  const Q = UI.q, a = Q.a, L = qSteps(a);
  Q.busy = false;
  if (Q.i >= L.length) return qFinish();
  const s = L[Q.i], val = a[s.id], title = qv(s.t, a), sub = qv(s.sub, a);
  let body = '', foot = '';
  if (s.type === 'one') body = `<div class="opts">${s.opts.map(([v, t, d]) => `<button class="opt ${String(val) === String(v) && val !== undefined ? 'on' : ''}" data-act="q-one" data-v="${esc(v)}"><span><b>${esc(t)}</b>${d ? `<small>${esc(d)}</small>` : ''}</span><span class="ck">${ic('check')}</span></button>`).join('')}</div>`;
  else if (s.type === 'multi') {
    const cur = new Set(val || []);
    body = `<div class="opts">${s.opts.map(([v, t]) => `<button class="opt ${cur.has(v) ? 'on' : ''}" data-act="q-multi" data-v="${v}"><span><b>${esc(t)}</b></span><span class="ck">${ic('check')}</span></button>`).join('')}<button class="opt ${val && !cur.size ? 'on' : ''}" data-act="q-none"><span><b>${esc(s.none)}</b></span><span class="ck">${ic('check')}</span></button></div>`;
    foot = `<button class="btn" data-act="q-next" ${val ? '' : 'disabled'}>Continuer</button>`;
  } else if (s.type === 'chips') body = `<div class="sg tall">${s.opts.map(([v, t, sm]) => `<button class="${val === v ? 'on' : ''}" data-act="q-chip" data-v="${v}">${t}${sm ? `<small>${sm}</small>` : ''}</button>`).join('')}</div>${s.unit ? `<p class="small muted" style="text-align:center;margin-top:10px">${s.unit}</p>` : ''}`;
  else if (s.type === 'num') {
    const d = val ?? qv(s.def, a);
    body = `<div class="stepper"><button class="iconbtn" data-act="q-num" data-d="-1" aria-label="Moins">${ic('minus')}</button><input id="qn" type="number" inputmode="numeric" min="${s.min}" max="${s.max}" value="${d}" aria-label="${esc(title)}"><span class="unit">${s.unit}</span><button class="iconbtn" data-act="q-num" data-d="1" aria-label="Plus">${ic('plus')}</button></div>`;
    foot = `<button class="btn" data-act="q-next">Continuer</button>${s.skip ? '<button class="link" data-act="q-skip">Passer</button>' : ''}`;
  } else if (s.type === 'days') {
    if (!s.free && val === undefined) a.days = DEF_DAYS[a.freq] ? [...DEF_DAYS[a.freq]] : [];
    const cur = new Set((s.free ? a.sportdays : a.days) || []), flex = !s.free && a.flex;
    body = `<div class="days">${DAYS_S.map((d, i) => `<button class="chip ${cur.has(i) && !flex ? 'on' : ''}" data-act="q-day" data-v="${i}">${d}</button>`).join('')}</div>
      ${s.free ? '' : `<p class="small muted" style="margin-top:14px" id="qCount">${flex ? 'Pas de jours fixes : l\'appli te propose ta prochaine séance.' : cur.size + ' sur ' + a.freq}</p><button class="opt ${flex ? 'on' : ''}" data-act="q-flex" style="margin-top:12px"><span><b>Pas de jours fixes</b><small>Je m'entraîne quand je peux</small></span><span class="ck">${ic('check')}</span></button>`}`;
    const okN = s.free ? cur.size > 0 : flex || cur.size === a.freq;
    foot = `<button class="btn" data-act="q-next" ${okN ? '' : 'disabled'}>Continuer</button>`;
  }
  A.innerHTML = `<div class="scr quiz ${Q.dir < 0 ? 'q-back' : ''} ${stay ? 'still' : ''}">
    <div class="q-top"><button class="iconbtn" data-act="q-back" aria-label="Retour">${ic('chevL')}</button><div class="q-bar"><i style="width:${Math.round(100 * (Q.i + (stay ? 1 : 0)) / L.length)}%"></i></div><span class="small muted num" style="min-width:3.2em;text-align:right">${Q.i + 1}/${L.length}</span></div>
    <div class="q-body ${stay ? '' : 'q-anim'}"><h1>${esc(title)}</h1>${sub ? `<p class="sub">${esc(sub)}</p>` : ''}${body}<div class="q-foot">${foot}</div></div></div>`;
  requestAnimationFrame(() => { const b = $('.q-bar i'); if (b) b.style.width = Math.round(100 * (Q.i + 1) / L.length) + '%'; });
}
const qStep = () => qSteps(UI.q.a)[UI.q.i];
const qGo = d => { UI.q.dir = d; UI.q.i = Math.max(0, UI.q.i + d); qRender(); };
ACT['q-back'] = () => { if (UI.q.i === 0) { if (UI.q.edit) { UI.q = null; show('main'); } else if (!FamAcc.cur()) show('welcome'); return; } qGo(-1); };
ACT['q-one'] = t => {
  if (UI.q.busy) return; UI.q.busy = true;
  const s = qStep(); let v = t.dataset.v; if (s.id === 'level') v = Number(v);
  UI.q.a[s.id] = v; $$('.opt', A).forEach(o => o.classList.toggle('on', o === t)); buzz(8);
  if (s.id === 'level' && v === 1) UI.q.a.effort = 'near';
  if (s.id === 'sport' && !v) UI.q.a.sportdays = [];
  setTimeout(() => qGo(1), 260);
};
ACT['q-multi'] = t => { const s = qStep(), cur = new Set(UI.q.a[s.id] || []); cur.has(t.dataset.v) ? cur.delete(t.dataset.v) : cur.add(t.dataset.v); UI.q.a[s.id] = [...cur]; buzz(5); qRender(true); };
ACT['q-none'] = () => { UI.q.a[qStep().id] = []; buzz(5); qRender(true); };
ACT['q-chip'] = t => { if (UI.q.busy) return; UI.q.busy = true; const s = qStep(); UI.q.a[s.id] = Number(t.dataset.v); if (s.id === 'freq') { delete UI.q.a.days; UI.q.a.flex = false; } buzz(8); qRender(true); setTimeout(() => qGo(1), 240); };
ACT['q-num'] = t => { const s = qStep(), i = $('#qn'); i.value = clamp((Number(i.value) || qv(s.def, UI.q.a)) + Number(t.dataset.d), s.min, s.max); buzz(5); };
ACT['q-skip'] = () => { UI.q.a[qStep().id] = null; qGo(1); };
ACT['q-day'] = t => {
  const s = qStep(), key = s.free ? 'sportdays' : 'days', cur = new Set(UI.q.a[key] || []), v = Number(t.dataset.v);
  if (!s.free) UI.q.a.flex = false;
  cur.has(v) ? cur.delete(v) : cur.add(v); UI.q.a[key] = [...cur].sort(); buzz(6); qRender(true);
};
ACT['q-flex'] = () => { UI.q.a.flex = !UI.q.a.flex; buzz(5); qRender(true); };
ACT['q-next'] = () => {
  const s = qStep(), a = UI.q.a;
  if (s.type === 'num') { const v = Number($('#qn').value); if (!(v >= s.min && v <= s.max)) { $('#qn').focus(); toast(`Entre ${s.min} et ${s.max} ${s.unit}`); return; } a[s.id] = v; }
  if (s.type === 'multi' && !a[s.id]) a[s.id] = [];
  qGo(1);
};
function qFinish() {
  const a = UI.q.a, old = prof();
  const p = {...old, name: old.name || FamAcc.cur()?.name || '', done: true, created: old.created || today(), sex: a.sex, age: a.age, goal: a.goal,
    level: a.level, effort: a.effort || 'near', place: a.place, equip: a.place === 'salle' ? [] : a.equip || [], freq: a.freq,
    days: a.flex ? [] : a.days || [], dur: a.dur, sport: a.sport ? {kind: a.sport, days: a.sportdays || []} : null, zones: a.zones || [],
    meals: a.meals, veg: a.veg === 'vege', kg: a.kg || null};
  delete p.meno; // ancienne réponse d'une version d'essai : on ne la garde pas
  const edit = UI.q.edit, coachProg = progOf()?.by === 'coach' ? progOf() : null, prog = coachProg || famGenerate(p);
  if (edit && !coachProg && progOf()?.start) prog.start = progOf().start;
  FS.put('profile', 'main', p); if (!coachProg) FS.put('prog', 'main', prog); UI.q = null;
  // Le programme se construit sous tes yeux : chaque exercice arrive à sa place.
  const ex = prog.sessions[0].items.map(x => EXF[x.ex]);
  A.innerHTML = `<div class="scr"><div class="build"><p class="kick t">${edit ? 'Programme mis à jour' : 'Ton programme'}</p><h1 style="font-size:1.9rem">${esc(prog.name)}</h1>
    <div class="build-stack">${ex.map((e, i) => `<div style="animation-delay:${0.25 + i * 0.18}s">${esc(e.n)}<small>${esc(e.g.split(',')[0])}</small></div>`).join('')}</div>
    <p class="muted" style="opacity:0;animation:pop .5s ${0.4 + ex.length * 0.18}s var(--out) forwards">${plural(prog.sessions.length, 'séance', 'séances')} différentes · ${p.dur}${NB}min · ${p.days.length ? p.days.map(d => DAYS_S[d]).join(', ') : 'quand tu peux'}</p>
    <button class="btn go" data-act="q-done" style="opacity:0;animation:pop .5s ${0.6 + ex.length * 0.18}s var(--out) forwards;max-width:340px">${edit ? 'C\'est noté' : 'Voir ma première séance'}</button></div></div>`;
}
ACT['q-done'] = () => { UI.tab = 'today'; route(); };

// ---------- L'appli : en-tête + onglets ----------
const TABS = [['today', 'Aujourd\'hui', 'sun'], ['train', 'Séances', 'dumb'], ['food', 'Repas', 'bowl'], ['prog', 'Progrès', 'chart']];
function vMain() {
  A.innerHTML = `<header class="top" id="top"></header><main class="page" id="page"></main>
    <nav class="nav" id="nav" aria-label="Onglets">${TABS.map(([k, t, i]) => `<button data-act="tab" data-tab="${k}" class="${UI.tab === k ? 'on' : ''}" aria-label="${t}">${ic(i)}<span>${t}</span></button>`).join('')}</nav>`;
  renderTab(true);
}
let rT = 0;
FS.on(() => { cancelAnimationFrame(rT); rT = requestAnimationFrame(() => { if (UI.screen === 'main' && !UI.live) renderTab(false); }); });
function renderTab(anim) {
  const page = $('#page'); if (!page) return;
  const y = scrollY; UI.anim = anim || !!UI.ringAnim;
  const [title, html] = ({today: tToday, train: tTrain, food: tFood, prog: tProg})[UI.tab]();
  const unread = FS.list('msg').some(m => m.from === 'coach' && !m.read);
  $('#top').innerHTML = `<div><div class="brand">TNR FAMILLE</div><small>${UI.tab === 'today' ? esc(dlong(today())) : '&nbsp;'}</small><h1>${title}</h1></div><button class="avatar" data-act="settings" aria-label="Mon compte">${esc(initial())}${unread ? '<i class="dot"></i>' : ''}</button>`;
  page.className = 'page' + (anim && !RM.matches ? ' anim' : '');
  page.innerHTML = html;
  [...page.children].forEach((c, i) => c.style.setProperty('--i', i));
  $$('#nav button').forEach(b => b.classList.toggle('on', b.dataset.tab === UI.tab));
  if (!anim) window.scrollTo(0, y);
  segInit(page);
  if (UI.anim) playRings(page);
  if (anim) countUp(page);
  UI.anim = false; UI.ringAnim = false;
}
ACT.tab = t => { if (UI.tab === t.dataset.tab) { window.scrollTo({top: 0, behavior: 'smooth'}); return; } UI.tab = t.dataset.tab; window.scrollTo(0, 0); renderTab(true); buzz(4); };
// Le sélecteur Complète / Allégée / Express : la pastille glisse sous la version choisie.
function segInit(root) {
  for (const s of $$('.seg', root)) {
    const on = s.querySelector('button.on'), k = s.querySelector('.knob'); if (!on || !k) continue;
    k.style.transition = 'none'; k.style.left = on.offsetLeft + 'px'; k.style.width = on.offsetWidth + 'px';
    requestAnimationFrame(() => { k.style.transition = ''; });
  }
}
function segMove(t) {
  const s = t.closest('.seg'); s.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === t));
  const k = s.querySelector('.knob'); if (k) { k.style.left = t.offsetLeft + 'px'; k.style.width = t.offsetWidth + 'px'; }
}

// ---------- Aujourd'hui ----------
const FACES = {energy: ['Énergie', [[1, 'Fatigué', 'sad', 'lo'], [2, 'Ça va', 'mid', 'mid'], [3, 'En forme', 'happy', 'hi']]],
  sleep: ['Sommeil', [[1, 'Mal', 'sad', 'lo'], [2, 'Moyen', 'mid', 'mid'], [3, 'Bien', 'happy', 'hi']]],
  sore: ['Courbatures', [[1, 'Beaucoup', 'sad', 'lo'], [2, 'Un peu', 'mid', 'mid'], [3, 'Aucune', 'happy', 'hi']]]};
function checkCard() {
  const t = today(), c = FS.get('check', t) || {}, p = prof(), f = famForme(c), reco = famReco();
  if (f != null && !UI.chkEdit) {
    const col = f >= 75 ? 'var(--f)' : f >= 55 ? 'var(--r)' : f >= 35 ? 'var(--gold)' : 'var(--t)';
    return `<div class="card"><div class="row">${ring(f / 100, {s: 68, w: 7, c: col, label: f})}<div style="flex:1;min-width:0"><div class="kick r">Forme du jour</div><h3>${c.sick ? 'Malade' : famFormeWord(f)}</h3>${reco.why ? `<p class="small muted">${esc(reco.why)}</p>` : ''}</div></div>
      <button class="link small" data-act="chk-edit" style="margin-top:6px">Modifier</button></div>`;
  }
  const keys = ['energy', 'sleep', 'sore'];
  return `<div class="card" id="checkCard"><div class="kick r">${ic('bolt')} Forme du jour</div><h3>Comment ça va aujourd'hui ?</h3><p class="small muted">3 touches : l'appli adapte ta séance.</p>
    <div class="faces">${keys.map(k => `<span>${FACES[k][0]}</span>${FACES[k][1].map(([v, l, i, cls]) => `<button class="face ${c[k] === v ? 'on ' + cls : ''}" data-act="chk" data-k="${k}" data-v="${v}">${ic(i)}${l}</button>`).join('')}`).join('')}</div>
    <div class="row sb" style="margin-top:10px"><button class="link small" data-act="sick">${c.sick ? 'Je ne suis plus malade' : 'Je suis malade'}</button>${UI.chkEdit ? '<button class="link small" data-act="chk-done">Fini</button>' : ''}</div></div>`;
}
ACT.chk = t => {
  const k = today(), c = {...(FS.get('check', k) || {}), [t.dataset.k]: Number(t.dataset.v), at: Date.now()};
  buzz(6); const done = c.energy && c.sleep && c.sore;
  if (done && UI.chkEdit) UI.chkEdit = false;
  if (done) { UI.ver = null; UI.ringAnim = true; }
  FS.put('check', k, c);
};
ACT['chk-edit'] = () => { UI.chkEdit = true; renderTab(false); };
ACT['chk-done'] = () => { UI.chkEdit = false; renderTab(false); };
ACT.sick = async () => {
  const k = today(), c = FS.get('check', k) || {};
  if (!c.sick) { if (!await ask('Malade aujourd\'hui ?', 'Fièvre, poitrine prise, ventre : repos complet. Simple rhume : une séance très légère au plus. On reprend 24 h après la fin des signes.', 'Oui, je suis malade', 'Non')) return; }
  FS.put('check', k, {...c, sick: !c.sick, at: Date.now()}); UI.ver = null; UI.chkEdit = false;
};
function sessCard() {
  const p = prof(), prog = progOf(), t = today(); if (!prog?.sessions?.length) return '';
  const done = famLogsOn(t);
  if (done.length) {
    const l = done.at(-1), ton = famTonnage(l);
    return `<div class="card hero" id="todayCard"><div class="glow"></div><div class="kick">${ic('check')} Séance faite</div><h2>${esc(l.name)}</h2>
      <p class="muted">${u(l.min || 0, 'min')} · ${plural(famSetsDone(l), 'série', 'séries')}${ton ? ' · ' + u(fbig(ton), 'kg') + ' soulevés' : ''}</p>
      <div class="duo"><button class="btn sm wh" data-act="log" data-id="${l.id}">Voir le détail</button>${!SRC.get('mob', t) ? '<button class="btn sm gl" data-act="mob">Mobilité 10 min</button>' : ''}</div></div>`;
  }
  const wk = famWeek(prog), reco = famReco(), row = famWeekPlan()[dow(t)], flex = !(p.days || []).length;
  const sess = row.sess || famNextSess(prog);
  const force = UI.force === today();
  if (reco.v === 'rest' && !force) return `<div class="card hero" id="todayCard"><div class="glow"></div><div class="kick">${ic('heart')} Repos</div><h2>On se soigne</h2><p class="muted">${esc(reco.why)}</p><div class="duo"><button class="btn sm gl" data-act="force">Faire une séance quand même</button></div></div>`;
  if (row.state !== 'today' && !flex && !force) {
    const next = famWeekPlan().find(r => r.state === 'next' && r.k > t) || famWeekPlan(dadd(monday(t), 7)).find(r => r.sess);
    return `<div class="card hero" id="todayCard"><div class="glow"></div><div class="kick">${ic('moon')} Jour de repos</div><h2>Tes muscles se reconstruisent</h2>
      <p class="muted">${next ? `Prochaine séance : ${esc(drel(next.k))} · ${esc(next.sess?.name || '')}` : esc(pickDay(FAM_MSG.rest))}</p>
      <div class="duo"><button class="btn sm wh" data-act="force">La faire aujourd'hui</button><button class="btn sm gl" data-act="mob">Mobilité 10 min</button></div></div>`;
  }
  if (UI.verFor !== t + sess.id || !UI.ver) { UI.ver = reco.v === 'rest' ? 'express' : reco.v; UI.verFor = t + sess.id; }
  return `<div class="card hero tap" id="todayCard" data-act="sess" data-id="${sess.id}"><div class="glow"></div>
    <div class="kick">${row.state === 'today' ? 'Séance du jour' : flex ? 'Ta prochaine séance' : 'Séance en plus'} · semaine ${wk.n}/4${wk.deload ? ' allégée' : ''}</div>
    <h2>${esc(sess.name)}</h2><p class="muted">${esc(sess.sub)} · ${plural(sess.items.length, 'exercice', 'exercices')}</p>
    <div class="seg">${['full', 'light', 'express'].map(v => `<button data-act="ver" data-v="${v}" class="${v === UI.ver ? 'on' : ''}">${FAM_VER[v]}<small>${u(famVerMin(sess, v, wk), 'min')}</small>${v === reco.v ? '<i class="reco" title="Conseillé"></i>' : ''}</button>`).join('')}<span class="knob"></span></div>
    ${reco.why ? `<p class="why">${ic('info')}<span>${esc(reco.why)}</span></p>` : ''}
    <button class="btn go" data-act="start" data-id="${sess.id}">${ic('play', 'fill')} Commencer</button></div>`;
}
const pickDay = L => L[(Number(today().replace(/-/g, '')) % L.length)];
ACT.force = () => { UI.force = today(); UI.ver = null; renderTab(false); };
ACT.ver = t => { UI.ver = t.dataset.v; segMove(t); buzz(5); typeof tutoEv === 'function' && tutoEv('ver'); };
function weekCard() {
  const plan = famWeekPlan(), done = famWeekCount(), goal = famGoal(), t = today();
  return `<div class="card tap" data-act="tab" data-tab="train"><div class="row sb"><div><div class="kick t">Cette semaine</div><h3>${done}/${goal} séance${goal > 1 ? 's' : ''}</h3><p class="small muted">${done >= goal ? 'Objectif atteint, bravo !' : done ? 'Bien lancé, continue.' : 'Une séance suffit pour bien commencer.'}</p></div>${ring(done / goal, {s: 58, w: 6, label: done})}</div>
    <div class="week">${plan.map(r => {
      let cls = 'wd', inner = String(dparse(r.k).getDate());
      if (r.k === t) cls += ' today';
      if (r.state === 'done') { cls += ' done'; inner = ic('check'); } else if (r.state === 'missed') cls += ' miss'; else if (r.state === 'today' || r.state === 'next') cls += ' plan'; else if (r.mob) { cls += ' mob'; inner = ic('leaf'); }
      if (r.sportPlanned || r.sport.length) cls += ' sport';
      return `<div class="${cls}"><span>${DAYS_S[dow(r.k)].charAt(0)}</span><i>${inner}</i></div>`;
    }).join('')}</div></div>`;
}
function tToday() {
  const p = prof(), t = today(), parts = [];
  const coach = FS.list('msg').filter(m => m.from === 'coach' && !m.read).sort((a, b) => (a.at || 0) - (b.at || 0));
  if (coach.length) { const m = coach.at(-1); parts.push(`<div class="card msg"><div class="kick r">${ic('msg')} Message d'Oscar${coach.length > 1 ? ` (${coach.length})` : ''}</div><p>${esc(m.text)}</p><div class="duo" style="margin-top:12px"><button class="btn sm soft" data-act="msg-read">Lu</button><button class="btn sm ghost" data-act="msgs">Répondre</button></div></div>`); }
  const prog = progOf();
  if (prog?.by === 'coach' && !prog.seen) parts.push(`<div class="card"><div class="kick g">${ic('spark')} Nouveau</div><h3>Oscar a préparé ton programme</h3><p class="small muted">${esc(prog.name)} · ${plural(prog.sessions.length, 'séance', 'séances')}${prog.note ? ' · ' + esc(prog.note) : ''}</p><button class="btn sm soft" data-act="prog-seen" style="margin-top:12px">Voir</button></div>`);
  const missed = famMissed();
  if (missed && !famLogsOn(t).length && !FS.get('flag', 'missedok-' + missed)) parts.push(`<div class="banner"><b>Séance de ${DAYS[dow(missed)]} manquée ?</b><p class="small" style="margin-top:4px">Pas grave. Aujourd'hui, on la fait en version allégée : tu gardes le rythme, sans rien doubler.</p><div class="duo"><button class="btn sm" data-act="missed-ok" data-k="${missed}">D'accord</button><button class="btn sm ghost" data-act="missed-skip" data-k="${missed}">Non, on la passe</button></div></div>`);
  parts.push(checkCard());
  parts.push(sessCard());
  const row = famWeekPlan()[dow(t)], sp = p.sport?.kind;
  if (sp && (row.sportPlanned || row.sport.length)) parts.push(row.sport.length
    ? `<div class="card"><div class="row"><span class="li"><span class="badge r">${ic('check')}</span><span class="lt"><b>${esc(sportName(sp))} : c'est fait</b><small>${u(row.sport[0].min, 'min')} · effort ${row.sport[0].rpe}/10</small></span></span></div></div>`
    : `<div class="card"><div class="kick r">${ic('bolt')} ${esc(sportName(sp))}</div><h3>${esc(sportName(sp))} aujourd'hui</h3><p class="small muted">Note-la quand c'est fait : l'appli dose ta muscu avec ta fatigue.</p><button class="btn soft" data-act="sport-log" style="margin-top:12px">C'est fait</button></div>`);
  parts.push(weekCard());
  const n = famStreak();
  parts.push(`<div class="card streak"><div class="fl">${ic('flame')}</div><div><b class="big num" data-count="${n}">${n}</b> <b>${n > 1 ? 'semaines actives' : 'semaine active'}</b><p class="small muted">${n ? 'Une séance dans la semaine suffit à garder ta série.' : 'Fais une séance cette semaine pour lancer ta série.'}</p></div></div>`);
  if (p.meals && p.meals !== 'non') parts.push(foodMini());
  // Pas encore installée sur ce téléphone : une petite carte, qui revient au plus tôt 2 semaines après « Plus tard ».
  const hid = Number(localStorage.getItem('fam:insthide') || 0);
  if (!INST.std && INST.mobile && Date.now() - hid > 14 * 864e5) parts.push(`<div class="card"><div class="kick r">${ic('phone')} Une vraie appli</div><h3>Installe TNR Famille</h3><p class="small muted">Elle s'ouvre d'un geste, en plein écran, même sans réseau. Gratuit.</p>
    <div class="duo" style="margin-top:12px"><button class="btn sm" data-act="install">Installer</button><button class="btn sm ghost" data-act="inst-hide">Plus tard</button></div></div>`);
  if (!famFirst()) parts.unshift(`<div class="card"><div class="kick r">${ic('edit')} Faisons connaissance</div><h3>Ton prénom ?</h3><p class="small muted">Pour que l'appli te dise bonjour à toi.</p><div class="duo" style="margin-top:12px"><input class="inp" maxlength="30" autocomplete="given-name" aria-label="Ton prénom" placeholder="Ex. : Émilie"><button class="btn sm" data-act="name-save">OK</button></div></div>`);
  return [famFirst() ? `Bonjour ${esc(famFirst())}` : 'Bonjour', parts.join('')];
}
ACT['inst-hide'] = () => { localStorage.setItem('fam:insthide', String(Date.now())); renderTab(false); };
ACT['missed-ok'] = t => FS.put('flag', 'missedok-' + t.dataset.k, {at: Date.now()});
ACT['missed-skip'] = t => { FS.put('flag', 'missed-' + t.dataset.k, {at: Date.now()}); UI.ver = null; toast('C\'est noté : on repart sur ton programme normal.'); };
ACT['prog-seen'] = () => { const pr = progOf(); FS.put('prog', 'main', {...pr, seen: true}); UI.tab = 'train'; renderTab(true); };
ACT['sport-log'] = () => {
  const sp = prof().sport?.kind; let min = 60, rpe = 6;
  const o = sheet({title: sportName(sp), body: `<p class="small muted">Combien de temps ?</p><div class="sg" id="spm">${[30, 45, 60, 90, 120].map(m => `<button class="${m === min ? 'on' : ''}" data-m="${m}">${m}<small>min</small></button>`).join('')}</div>
    <p class="small muted" style="margin-top:8px">C'était dur comment ?</p><div class="sg" id="spr">${[[3, 'Facile'], [5, 'Moyen'], [7, 'Dur'], [9, 'Très dur']].map(([v, l]) => `<button class="${v === rpe ? 'on' : ''}" data-r="${v}">${l}</button>`).join('')}</div>`,
    foot: '<button class="btn" data-ok>Enregistrer</button>'});
  o.sh.querySelector('#spm').onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; min = Number(b.dataset.m); buzz(5); $$('#spm button', o.sh).forEach(c => c.classList.toggle('on', c === b)); };
  o.sh.querySelector('#spr').onclick = e => { const b = e.target.closest('[data-r]'); if (!b) return; rpe = Number(b.dataset.r); buzz(5); $$('#spr button', o.sh).forEach(c => c.classList.toggle('on', c === b)); };
  o.sh.querySelector('[data-ok]').onclick = () => { FS.put('sport', today() + '-' + sp, {date: today(), kind: sp, min, rpe, at: Date.now()}); o.close(); buzz(15); toast('Bien joué ! ' + sportName(sp) + ' notée.'); };
};

// ---------- Messages avec Oscar ----------
ACT['msg-read'] = () => { for (const m of FS.list('msg')) if (m.from === 'coach' && !m.read) { const {id, ...d} = m; FS.put('msg', id, {...d, read: true}); } };
ACT.msgs = () => {
  ACT['msg-read']();
  const L = FS.list('msg').sort((a, b) => (a.at || 0) - (b.at || 0));
  const o = sheet({title: 'Oscar', body: `<div class="stack" id="thread">${L.length ? L.map(m => `<div style="align-self:${m.from === 'coach' ? 'flex-start' : 'flex-end'};max-width:85%;padding:10px 14px;border-radius:18px;background:${m.from === 'coach' ? 'var(--card2)' : 'var(--btn)'};color:${m.from === 'coach' ? 'var(--ink)' : 'var(--btnInk)'}"><p style="white-space:pre-wrap">${esc(m.text)}</p><small style="opacity:.6;font-size:.72rem">${m.at ? esc(drel(dkey(new Date(m.at)))) : ''}</small></div>`).join('') : '<p class="muted">Écris à Oscar : une question, une douleur, une envie de changer un exercice.</p>'}</div>`,
    foot: `<textarea class="inp" id="msgT" rows="2" maxlength="600" placeholder="Ton message" style="padding:12px 16px;min-height:0;resize:none"></textarea><button class="btn" data-send>${ic('send')} Envoyer</button>${FamAcc.cur()?.local ? '<p class="tiny muted">Ton compte est sur ce téléphone : Oscar lira ton message quand la synchro sera activée.</p>' : ''}`});
  o.sh.querySelector('[data-send]').onclick = () => { const v = $('#msgT', o.sh).value.trim(); if (!v) return; FS.put('msg', famId(), {from: 'me', text: v, at: Date.now()}); o.close(); toast('Message envoyé à Oscar'); };
};

// ---------- Séances ----------
function tTrain() {
  const prog = progOf(), t = today(), mon = dadd(monday(t), UI.weekOff * 7), wk = famWeek(prog);
  let plan = famWeekPlan(mon);
  if (UI.weekOff > 0) { const cur = famWeekPlan().filter(r => r.sess).length; plan = plan.map(r => r.sess ? {...r, sess: prog.sessions[(prog.sessions.indexOf(r.sess) + cur) % prog.sessions.length]} : r); }
  const sp = prof().sport?.kind, parts = [];
  parts.push(`<div class="card"><div class="row sb"><button class="iconbtn" data-act="wk" data-d="-1" aria-label="Semaine d'avant">${ic('chevL')}</button><div style="text-align:center"><div class="kick" style="justify-content:center;margin:0">${UI.weekOff === 0 ? 'Cette semaine' : UI.weekOff === 1 ? 'Semaine prochaine' : UI.weekOff === -1 ? 'Semaine dernière' : 'Semaine'}</div><b>${dshort(mon)} – ${dshort(dadd(mon, 6))}</b></div><button class="iconbtn" data-act="wk" data-d="1" aria-label="Semaine d'après" ${UI.weekOff >= 1 ? 'disabled style="opacity:.3"' : ''}>${ic('chevR')}</button></div>
    <div style="margin-top:6px">${plan.map(r => {
      const items = [];
      for (const l of r.logs) items.push(`<button class="pill done" data-act="log" data-id="${l.id}"><span class="badge t" style="width:32px;height:32px;border-radius:10px;display:grid;place-items:center;background:var(--t);color:#fff">${ic('check')}</span><span class="lt"><b>${esc(l.name)}</b><small>${u(l.min || 0, 'min')} · ${plural(famSetsDone(l), 'série', 'séries')}${l.v && l.v !== 'full' ? ' · ' + FAM_VER[l.v].toLowerCase() : ''}</small></span>${ic('chevR')}</button>`);
      if (r.state === 'missed') items.push(`<div class="pill miss"><span class="lt"><b>Séance pas faite</b><small>Pas grave : la suivante t'attend.</small></span>${r.k >= dadd(t, -3) ? `<button class="btn sm soft" data-act="move" data-k="${r.k}">Déplacer</button>` : ''}</div>`);
      if (r.state === 'today' || r.state === 'next') items.push(`<div class="pill" data-act="sess" data-id="${r.sess.id}" role="button" tabindex="0"><span class="lt"><b>${esc(r.sess.name)}</b><small>${esc(r.sess.sub)}</small></span><button class="btn sm soft" data-act="move" data-k="${r.k}">Déplacer</button></div>`);
      if (sp && (r.sportPlanned || r.sport.length)) items.push(`<div class="pill sp"><span class="lt"><b>${esc(sportName(sp))}</b><small>${r.sport.length ? 'Faite · ' + u(r.sport[0].min, 'min') : 'Prévue'}</small></span></div>`);
      if (r.mob) items.push(`<div class="pill mb"><span class="lt"><b>Mobilité</b><small>${esc((FAM_MOB.find(m => m.id === r.mob.id) || {}).n || '')}</small></span></div>`);
      return `<div class="dayrow ${r.k === t ? 'today' : ''}"><div class="dn"><small>${DAYS_S[dow(r.k)]}</small><b>${dparse(r.k).getDate()}</b></div><div class="dc">${items.join('') || '<span class="rest-day">Repos</span>'}</div></div>`;
    }).join('')}</div></div>`);
  if (prog) parts.push(`<div class="sec"><h2>Mon programme</h2>${prog.by === 'coach' ? '<span class="tag g">Préparé par Oscar</span>' : ''}</div>
    <div class="card"><div class="row sb"><div><div class="kick t">${esc(prog.name)}</div><h3>Semaine ${wk.n} sur 4${wk.deload ? ' · allégée' : ''}</h3><p class="small muted">${wk.deload ? 'Semaine plus légère : la forme arrive quand la fatigue baisse.' : wk.n === 3 ? 'Dernière grosse semaine avant la semaine allégée.' : 'Toutes les 4 semaines, une semaine plus légère.'}</p></div></div>
    <div class="list" style="margin-top:6px">${prog.sessions.map(s => `<button class="li" data-act="sess" data-id="${s.id}"><span class="badge t">${esc(s.id)}</span><span class="lt"><b>${esc(s.name)}</b><small>${esc(s.sub)} · ${plural(s.items.length, 'exercice', 'exercices')} · ${u(famVerMin(s, 'full', wk), 'min')}</small></span>${ic('chevR')}</button>`).join('')}</div></div>`);
  const mine = famMine();
  parts.push(`<div class="sec"><h2>Mes séances</h2></div><div class="card">${mine.length ? `<div class="list">${mine.map(s => `<button class="li" data-act="sess" data-id="${s.id}"><span class="badge f">${ic('edit')}</span><span class="lt"><b>${esc(s.name)}</b><small>${plural(s.items.length, 'exercice', 'exercices')} · ${u(famVerMin(s, 'full', famWeekFor(s)), 'min')}</small></span>${ic('chevR')}</button>`).join('')}</div>` : '<p class="small muted" style="margin:0 0 10px">Fais ta propre séance avec les exercices que tu aimes. Elle s\'ajoute à ton programme.</p>'}<button class="btn soft" data-act="my-new" style="margin-top:${mine.length ? 10 : 0}px">${ic('plus')} Créer une séance</button></div>`);
  parts.push(`<div class="sec"><h2>Mobilité et récup</h2></div><div class="card"><div class="list">${FAM_MOB.map(m => `<button class="li" data-act="mob" data-id="${m.id}"><span class="badge f">${ic('leaf')}</span><span class="lt"><b>${esc(m.n)}</b><small>${u(m.min, 'min')} · sans matériel</small></span>${ic('chevR')}</button>`).join('')}</div></div>`);
  const L = famLogs().reverse();
  parts.push(`<div class="sec"><h2>Historique</h2></div><div class="card">${L.length ? `<div class="list">${L.slice(0, UI.histAll ? 200 : 6).map(l => `<button class="li" data-act="log" data-id="${l.id}"><span class="badge">${dparse(l.date).getDate()}</span><span class="lt"><b>${esc(l.name)}</b><small>${esc(drel(l.date))} · ${u(l.min || 0, 'min')} · ${plural(famSetsDone(l), 'série', 'séries')}</small></span>${ic('chevR')}</button>`).join('')}</div>${L.length > 6 && !UI.histAll ? '<button class="link" data-act="hist-all">Tout voir</button>' : ''}` : `<div class="empty">${ic('dumb')}<p>Tes séances faites apparaîtront ici.</p></div>`}</div>`);
  return ['Séances', parts.join('')];
}
ACT.wk = t => { UI.weekOff = clamp(UI.weekOff + Number(t.dataset.d), -12, 1); renderTab(false); };
ACT['hist-all'] = () => { UI.histAll = true; renderTab(false); };
ACT.move = (t, e) => {
  e.stopPropagation();
  const from = t.dataset.k, mon = monday(from), cur = famPlanDays(mon), tt = today();
  // Un petit calendrier de 2 semaines : les jours passés ou qui ont déjà une séance sont grisés.
  const can = k => k >= tt && k !== from && !famPlanDays(monday(k)).includes(k);
  const days = [...Array(14)].map((_, i) => dadd(monday(tt), i));
  const o = sheet({title: 'Déplacer la séance', body: `<p class="small muted">Elle quitte ${esc(dlong(from))}. Touche un autre jour :</p>
    <div class="cal" id="mv">${DAYS_S.map(d => `<span>${d}</span>`).join('')}${days.map(k => `<button class="${k === from ? 'from' : ''} ${k === tt ? 'today' : ''}" data-k="${k}" ${can(k) ? '' : 'disabled'} aria-label="${esc(dlong(k))}">${dparse(k).getDate()}</button>`).join('')}</div>
    <p class="tiny muted">Grisé : jour passé ou qui a déjà une séance.</p>
    ${cur.includes(from) ? '<button class="link" data-skipday style="align-self:flex-start">Ne pas la faire cette semaine</button>' : ''}`});
  o.sh.querySelector('#mv').onclick = e2 => {
    const b = e2.target.closest('[data-k]'); if (!b || b.disabled) return; const to = b.dataset.k;
    FS.put('plan', mon, {days: cur.filter(k => k !== from)});
    const m2 = monday(to), c2 = monday(to) === mon ? cur.filter(k => k !== from) : famPlanDays(m2);
    FS.put('plan', m2, {days: [...new Set([...c2, to])].sort()});
    if (from < tt) FS.put('flag', 'missed-' + from, {at: Date.now()});
    o.close(); buzz(10); toast('Séance déplacée à ' + drel(to));
  };
  o.sh.querySelector('[data-skipday]')?.addEventListener('click', () => { FS.put('plan', mon, {days: cur.filter(k => k !== from)}); if (from < tt) FS.put('flag', 'missed-' + from, {at: Date.now()}); o.close(); toast('C\'est noté.'); });
};
// Détail d'une séance avant de la lancer : versions, échauffement, exercices.
ACT.sess = t => {
  const s = famSess(t.dataset.id); if (!s) return;
  const wk = famWeekFor(s), reco = famReco();
  if (UI.verFor !== today() + s.id || !UI.ver) { UI.ver = reco.v === 'rest' ? 'express' : reco.v; UI.verFor = today() + s.id; }
  const body = () => {
    const items = famVersion(s, UI.ver, wk);
    return `<p class="muted" style="margin-top:-6px">${esc(s.sub)}</p>
      <div class="seg light">${['full', 'light', 'express'].map(v => `<button data-act="ver-sh" data-v="${v}" class="${v === UI.ver ? 'on' : ''}">${FAM_VER[v]}<small>${u(famVerMin(s, v, wk), 'min')}</small>${v === reco.v ? '<i class="reco"></i>' : ''}</button>`).join('')}<span class="knob"></span></div>
      ${reco.why ? `<p class="why muted">${ic('info')}<span>${esc(reco.why)}</span></p>` : ''}
      <details class="card" style="padding:14px 16px;box-shadow:none;background:var(--card2)"><summary style="font-weight:650;cursor:pointer">Échauffement · ${u(UI.ver === 'express' ? 3 : 5, 'min')}</summary><div class="list warmup">${FAM_WARM.slice(0, UI.ver === 'express' ? 3 : 6).map(([n, d]) => `<div class="li"><span class="lt"><b>${esc(n)}</b></span><span class="small muted">${esc(d)}</span></div>`).join('')}</div></details>
      <div class="list exl" id="exl">${items.map((x, i) => { const e = EXF[x.ex]; return `<button class="li" data-act="exinfo" data-ex="${e.id}"><span class="badge t">${i + 1}</span><span class="lt"><b>${esc(e.n)}</b><small>${esc(tgtTxt(x.t, e))}</small></span>${ic('info')}</button>`; }).join('')}</div>`;
  };
  const o = sheet({title: esc(s.name), body: body(), foot: `<button class="btn go" data-act="start" data-id="${s.id}">${ic('play', 'fill')} Commencer</button>${s.mine ? `<button class="btn ghost" data-act="my-edit" data-id="${s.id}">${ic('edit')} Modifier</button>` : ''}`});
  o.rebody = () => { o.sh.querySelector('.sh-b').innerHTML = body(); segInit(o.sh); };
  segInit(o.sh); UI.sessSheet = o;
  typeof tutoEv === 'function' && tutoEv('open-sess');
};
ACT['ver-sh'] = t => { UI.ver = t.dataset.v; segMove(t); buzz(5); setTimeout(() => UI.sessSheet?.rebody?.(), 380); if ($('#todayCard')) renderTab(false); typeof tutoEv === 'function' && tutoEv('ver'); };
function tgtTxt(t, e) {
  const r = t.reps[0] === t.reps[1] ? String(t.reps[0]) : t.reps[0] + '-' + t.reps[1];
  const unit = e.unit === 's' ? NB + 's' : '';
  return `${t.sets}${NB}×${NB}${r}${unit}${t.rir != null ? ' · ' + (t.rir === 0 ? 'jusqu\'à l\'échec' : t.rir + NB + 'en réserve') : ''}${t.fail ? ' · dernière à l\'échec' : ''} · repos ${t.rest >= 60 ? (t.rest % 60 ? Math.floor(t.rest / 60) + NB + 'min' + NB + (t.rest % 60) : t.rest / 60 + NB + 'min') : t.rest + NB + 's'}`;
}
ACT.exinfo = t => {
  const e = EXF[t.dataset.ex]; if (!e) return;
  sheet({title: esc(e.n), body: `<p class="small muted" style="margin-top:-8px">${esc(e.g)}${e.unit === 'pdc' ? ' · poids du corps' : ''}</p>
    ${FAM_CLIP.has(e.id) ? `<video class="exclip" src="clips/${e.id}.webm" muted loop autoplay playsinline preload="metadata" aria-label="Le mouvement en vidéo" onerror="this.remove()"></video>` : ''}
    <p style="font-weight:600">${esc(e.cue)}</p>${FAM_SHEET[e.id] ? `<dl class="exsheet">${['Se placer', 'Faire le mouvement', 'Respirer', 'Sécurité'].map((h, i) => `<dt>${h}</dt><dd>${esc(FAM_SHEET[e.id][i])}</dd>`).join('')}</dl>` : `<ol class="steps">${e.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>`}
    ${e.alt.length ? `<p class="kick" style="margin-top:6px">Peut se remplacer par</p><div class="list">${e.alt.map(id => EXF[id]).filter(Boolean).map(a => `<div class="li"><span class="lt"><b>${esc(a.n)}</b><small>${esc(a.g)}</small></span></div>`).join('')}</div>` : ''}`});
};
ACT.log = t => {
  const l = FS.get('log', t.dataset.id); if (!l) return;
  sheet({title: esc(l.name), body: `<p class="muted" style="margin-top:-6px">${esc(dlong(l.date))} · ${u(l.min || 0, 'min')}${l.v && l.v !== 'full' ? ' · version ' + FAM_VER[l.v].toLowerCase() : ''}${l.rpe ? ' · effort ' + l.rpe + '/10' : ''}</p>
    ${(l.items || []).map(x => { const e = EXF[x.ex] || {n: x.ex, unit: 'kg'}; const S = (x.sets || []).filter(s => s.done); return `<div class="card" style="box-shadow:none;background:var(--card2);padding:14px"><b>${esc(e.n)}</b>${S.length ? `<table class="sets-t"><thead><tr><th>Série</th>${e.unit === 'kg' ? '<th>Charge</th>' : ''}<th>${e.unit === 's' ? 'Durée' : 'Rép.'}</th><th>Réserve</th></tr></thead><tbody>${S.map((s, i) => `<tr><td>${i + 1}</td>${e.unit === 'kg' ? `<td>${Number(s.kg) ? fkg(s.kg) + NB + 'kg' : '–'}</td>` : ''}<td>${s.reps || 0}${e.unit === 's' ? NB + 's' : ''}</td><td>${s.rir != null ? s.rir : '–'}</td></tr>`).join('')}</tbody></table>` : '<p class="small muted" style="margin-top:6px">Pas fait</p>'}</div>`; }).join('')}
    ${(l.records || []).length ? `<p class="kick g">${ic('trophy')} ${plural(l.records.length, 'record', 'records')}</p>` : ''}`,
    foot: `<button class="btn ghost" data-del="${l.id}">${ic('trash')} Supprimer cette séance</button>`}).sh.querySelector('[data-del]').onclick = async e => {
      if (!await ask('Supprimer cette séance ?', 'Elle disparaît de ton historique et de tes progrès.', 'Supprimer', 'Garder', true)) return;
      FS.del('log', e.currentTarget.dataset.del); closeSheets(); toast('Séance supprimée');
    };
};
// Mobilité : 10 minutes guidées, sans matériel.
ACT.mob = t => {
  const m = FAM_MOB.find(x => x.id === t.dataset.id) || FAM_MOB[(dow(today()) + 1) % FAM_MOB.length];
  const o = sheet({title: esc(m.n), body: `<p class="muted" style="margin-top:-6px">${u(m.min, 'min')} · sans matériel · respire lentement</p>
    <div class="list">${m.moves.map(([n, d, c], i) => `<div class="li"><span class="badge f">${i + 1}</span><span class="lt"><b>${esc(n)}</b><small>${esc(c)}</small></span><span class="small" style="font-weight:650;white-space:nowrap">${esc(d)}</span></div>`).join('')}</div>`,
    foot: `<button class="btn" style="background:var(--f);color:#fff" data-ok>${ic('check')} C'est fait</button>`});
  o.sh.querySelector('[data-ok]').onclick = () => { FS.put('mob', today(), {id: m.id, date: today(), at: Date.now()}); o.close(); buzz(15); toast('Mobilité faite. Ton corps te remercie.'); };
};

// ---------- Repas ----------
const HAND = [['🖐', 'Protéines', '1 paume'], ['✊', 'Légumes', '1 poing'], ['🤲', 'Féculents', '1 main en coupe'], ['👍', 'Matières grasses', '1 pouce']];
const FOOD_TIPS = ['Des protéines à chaque repas (25 à 30' + NB + 'g) aident à garder le muscle, surtout après 40 ans.', 'Après la séance, un vrai repas dans les 2 heures suffit : pas besoin de shaker.', 'Calcium : 2 à 3 laitages par jour, ou une eau riche en calcium. Bon pour les os.', 'Un grand verre d\'eau au réveil : c\'est le plus facile à prendre.', 'Légumes au moins à 2 repas : fibres, vitamines, et ça cale.', 'Le soir, des protéines « lentes » (fromage blanc, skyr) aident la récupération de la nuit.'];
function foodMini() {
  const k = today(), m = FS.get('meals', k) || {}, tgt = famProtTarget(), p = FAM_MOMENTS.reduce((a, [s]) => a + (m[s]?.ok ? famMealProt(m[s]) : 0), 0), w = m.water || 0;
  return `<div class="card tap" data-act="tab" data-tab="food"><div class="kick f">${ic('bowl')} Repas du jour</div>
    <div class="row sb"><div><b class="num">${tgt ? u(p, 'g') + ' / ' + u(tgt, 'g') : u(p, 'g')}</b> <span class="small muted">de protéines</span></div><span class="small muted">${ic('drop')} ${w}/8</span></div>
    ${tgt ? `<div class="bar"><i style="width:${Math.min(100, Math.round(100 * p / tgt))}%"></i></div>` : ''}</div>`;
}
function tFood() {
  const pr = prof(), mode = pr.meals || 'simple', k = UI.foodDay || today(), mon = monday(k), m = FS.get('meals', k) || {}, parts = [];
  const tgt = famProtTarget(), p = FAM_MOMENTS.reduce((a, [s]) => a + (m[s]?.ok ? famMealProt(m[s]) : 0), 0), plan = FAM_MOMENTS.reduce((a, [s]) => a + famMealProt(m[s]), 0);
  if (mode === 'plan') {
    parts.push(`<div class="daypick">${[0, 1, 2, 3, 4, 5, 6].map(i => { const d = dadd(mon, i), has = !!Object.keys(FS.get('meals', d) || {}).filter(x => x !== 'water').length; return `<button class="${d === k ? 'on' : ''} ${has ? 'has' : ''}" data-act="fday" data-k="${d}">${DAYS_S[i]}<b>${dparse(d).getDate()}</b></button>`; }).join('')}</div>`);
    parts.push(`<div class="card"><div class="row sb"><div><div class="kick f">Protéines ${k === today() ? 'du jour' : 'de ' + esc(drel(k))}</div><h3 class="num">${u(p, 'g')}${tgt ? ' <span class="muted" style="font-weight:600">/ ' + u(tgt, 'g') + '</span>' : ''}</h3><p class="small muted">${plan > p ? 'Prévu : ' + u(plan, 'g') + '. Coche ce que tu as mangé.' : tgt && p >= tgt ? 'Objectif atteint !' : 'Coche ce que tu as mangé.'}</p></div>${tgt ? ring(p / tgt, {s: 62, w: 7, c: 'var(--f)', label: Math.round(100 * p / tgt) + '%'}) : ''}</div></div>`);
    parts.push(`<div class="card"><div class="list">${FAM_MOMENTS.map(([s, n]) => { const x = m[s]; return `<div class="meal"><button class="mt" data-act="meal" data-s="${s}"><small>${n}</small>${x ? `<b>${esc(famMealName(x))}</b><span>${famMealProt(x) ? '≈' + NB + u(famMealProt(x), 'g') + ' de protéines' : ''}</span>` : '<b class="add">+ Choisir</b>'}</button>${x ? `<button class="tick ${x.ok ? 'on' : ''}" data-act="meal-ok" data-s="${s}" aria-label="Mangé">${ic('check')}</button>` : ''}</div>`; }).join('')}</div>
      <div class="duo" style="margin-top:12px"><button class="btn sm soft" data-act="fill-week">${ic('spark')} Remplir la semaine</button><button class="btn sm ghost" data-act="clear-week">Vider la semaine</button></div></div>`);
  } else parts.push(`<div class="card"><div class="kick f">${ic('bowl')} À chaque repas</div><h3>La règle de la main</h3><p class="small muted">Pas besoin de peser : ta main est à ta taille.</p><div class="hand">${HAND.map(([e, n, q]) => `<div><b>${e}</b>${n}<br><span style="color:var(--ink)">${q}</span></div>`).join('')}</div><button class="btn sm soft" data-act="meal-mode" style="margin-top:14px">Planifier mes repas</button></div>`);
  parts.push(`<div class="card"><div class="row sb"><div><div class="kick r">${ic('drop')} Eau</div><h3>${u(fnum((m.water || 0) * 0.25, 2), 'L')} <span class="muted small" style="font-weight:600">sur 2${NB}L</span></h3></div></div><div class="glasses">${[...Array(8)].map((_, i) => `<button class="glass ${i < (m.water || 0) ? 'on' : ''}" data-act="water" data-i="${i}" aria-label="Verre ${i + 1}"></button>`).join('')}</div><p class="tiny muted" style="margin-top:8px">1 verre = 25${NB}cl</p></div>`);
  if (mode === 'plan') parts.push(`<div class="card"><div class="kick f">${ic('bowl')} À chaque repas</div><h3>La règle de la main</h3><div class="hand">${HAND.map(([e, n, q]) => `<div><b>${e}</b>${n}<br><span style="color:var(--ink)">${q}</span></div>`).join('')}</div></div>`);
  parts.push(`<div class="card"><div class="kick g">${ic('spark')} Le bon réflexe</div><p>${esc(pickDay(FOOD_TIPS))}</p></div>`);
  return ['Repas', parts.join('')];
}
ACT.fday = t => { UI.foodDay = t.dataset.k; renderTab(false); };
ACT.water = t => { const k = UI.foodDay || today(), m = FS.get('meals', k) || {}, i = Number(t.dataset.i), w = (m.water || 0) === i + 1 ? i : i + 1; FS.put('meals', k, {...m, water: w}); buzz(6); };
ACT['meal-ok'] = t => { const k = UI.foodDay || today(), m = FS.get('meals', k) || {}, s = t.dataset.s; FS.put('meals', k, {...m, [s]: {...m[s], ok: !m[s]?.ok}}); buzz(8); };
ACT['meal-mode'] = () => { FS.put('profile', 'main', {...prof(), meals: 'plan'}); };
ACT['fill-week'] = () => { famFillWeek(monday(UI.foodDay || today()), prof().veg); toast('Ta semaine de repas est prête. Change ce que tu veux.'); buzz(12); };
ACT['clear-week'] = async () => {
  if (!await ask('Vider la semaine ?', 'Les repas prévus de cette semaine sont retirés. L\'eau reste.', 'Vider', 'Annuler', true)) return;
  const mon = monday(UI.foodDay || today()); for (let i = 0; i < 7; i++) { const k = dadd(mon, i), m = FS.get('meals', k); if (m) FS.put('meals', k, m.water ? {water: m.water} : {}); }
};
ACT.meal = t => {
  const k = UI.foodDay || today(), s = t.dataset.s, mo = FAM_MOMENTS.find(x => x[0] === s), cur = (FS.get('meals', k) || {})[s], veg = prof().veg;
  const L = FAM_MEALS.filter(m => m[2] === mo[2] && (!veg || m[4].includes('vege')));
  const o = sheet({title: `${mo[1]} · ${esc(drel(k))}`, body: `<div class="list">${L.map(([id, n, , p, tags]) => `<button class="li" data-id="${id}"><span class="lt"><b>${esc(n)}</b><small>≈${NB}${u(p, 'g')} de protéines${tags.includes('rapide') ? ' · rapide' : ''}</small></span>${cur?.id === id ? ic('check') : ''}</button>`).join('')}</div>
    <p class="kick" style="margin-top:6px">Ou écris ton repas</p><input class="inp" id="mTxt" maxlength="60" placeholder="Ex. salade de riz au thon" value="${esc(cur?.txt || '')}">
    <p class="small muted">Protéines dans ce repas, environ :</p><div class="sg" id="mP">${[0, 10, 20, 30, 40].map(v => `<button class="${Number(cur?.p ?? 20) === v ? 'on' : ''}" data-p="${v}">${v ? v + '<small>g</small>' : 'Aucune'}</button>`).join('')}</div>`,
    foot: `<button class="btn" data-save>Garder mon repas</button>${cur ? '<button class="btn ghost" data-rm>Retirer</button>' : ''}`});
  let prot = Number(cur?.p ?? 20);
  const put = v => { const m = FS.get('meals', k) || {}; const n = {...m}; if (v) n[s] = v; else delete n[s]; FS.put('meals', k, n); o.close(); buzz(8); };
  o.sh.querySelector('.list').onclick = e => { const b = e.target.closest('[data-id]'); if (b) put({id: b.dataset.id}); };
  o.sh.querySelector('#mP').onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; prot = Number(b.dataset.p); buzz(5); $$('#mP button', o.sh).forEach(c => c.classList.toggle('on', c === b)); };
  o.sh.querySelector('[data-save]').onclick = () => { const v = $('#mTxt', o.sh).value.trim(); if (!v) { $('#mTxt', o.sh).focus(); return; } put({txt: v, p: prot}); };
  o.sh.querySelector('[data-rm]')?.addEventListener('click', () => put(null));
};

// ---------- Progrès ----------
const BADGES = [[1, '1', 'Première'], [5, '5', '5 séances'], [10, '10', '10 séances'], [25, '25', '25 séances'], [50, '50', '50 séances'], [100, '100', '100 séances']];
function tProg() {
  const L = famLogs(), n = L.length, min = L.reduce((a, l) => a + (Number(l.min) || 0), 0), ton = L.reduce((a, l) => a + famTonnage(l), 0);
  const recs = L.reduce((a, l) => a + (l.records || []).length, 0), streak = famStreak(), t = today(), parts = [];
  parts.push(`<div class="card hero"><div class="glow"></div><div class="row sb"><div><div class="kick">${ic('flame')} Ta série</div><h2><span data-count="${streak}">${streak}</span> ${streak > 1 ? 'semaines actives' : 'semaine active'}</h2><p class="muted">${streak >= 4 ? 'Un mois sans lâcher : c\'est devenu une habitude.' : 'Une séance par semaine suffit pour la garder.'}</p></div></div></div>`);
  parts.push(`<div class="grid2"><div class="kpi"><b data-count="${n}">${n}</b><small>séance${n > 1 ? 's' : ''}</small></div><div class="kpi"><b data-count="${min}">${fbig(min)}</b><small>minutes</small></div><div class="kpi"><b data-count="${Math.round(ton)}">${fbig(ton)}</b><small>kg soulevés</small></div><div class="kpi"><b data-count="${recs}">${recs}</b><small>record${recs > 1 ? 's' : ''}</small></div></div>`);
  const W = [...Array(12)].map((_, i) => { const mon = dadd(monday(t), -7 * (11 - i)); return {mon, c: famWeekCount(mon)}; }), mx = Math.max(famGoal(), ...W.map(w => w.c));
  parts.push(`<div class="card"><div class="kick t">Séances par semaine</div><h3>12 dernières semaines</h3><div class="bars">${W.map((w, i) => `<div><i class="${!w.c ? 'z' : i === 11 ? 'cur' : ''}" style="height:${Math.max(4, Math.round(100 * w.c / mx))}%;animation-delay:${i * 40}ms"></i><span>${dparse(w.mon).getDate()}</span></div>`).join('')}</div></div>`);
  const C = [...Array(14)].map((_, i) => { const k = dadd(t, i - 13); return {k, f: famForme(FS.get('check', k))}; }).filter(x => x.f != null);
  if (C.length >= 3) {
    const X = i => 4 + (ddiff(C[i].k, dadd(t, -13)) / 13) * 292, Y = f => 86 - f * 0.8;
    const d = C.map((c, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(c.f).toFixed(1)}`).join(' ');
    const avg = Math.round(C.reduce((a, c) => a + c.f, 0) / C.length);
    parts.push(`<div class="card"><div class="kick r">Forme du jour</div><h3>Moyenne ${avg} sur 14 jours</h3><svg class="spark" viewBox="0 0 300 90" preserveAspectRatio="none"><path class="a" d="${d} L${X(C.length - 1).toFixed(1)} 90 L${X(0).toFixed(1)} 90 Z"/><path class="l" d="${d}" pathLength="1"/></svg></div>`);
  }
  const best = new Map();
  for (const l of L) for (const x of l.items || []) { const b = famBest(x.ex); if (b && EXF[x.ex] && !best.has(x.ex)) best.set(x.ex, b); }
  const top = [...best.entries()].filter(([id]) => EXF[id].unit === 'kg').sort((a, b) => b[1].v - a[1].v).slice(0, 6);
  if (top.length) parts.push(`<div class="card"><div class="kick g">${ic('trophy')} Tes meilleures séries</div><div class="list">${top.map(([id, b]) => `<button class="li" data-act="exhist" data-ex="${id}"><span class="badge g">${ic('trophy')}</span><span class="lt"><b>${esc(EXF[id].n)}</b><small>${b.unit === 'kg' ? u(fkg(b.kg), 'kg') + ' × ' + b.reps : u(b.reps, 'rép.')} · ${esc(drel(b.date))}</small></span>${ic('chevR')}</button>`).join('')}</div></div>`);
  parts.push(`<div class="card"><div class="kick g">Tes badges</div><div class="badges">${BADGES.map(([v, l, d]) => `<div class="bdg ${n >= v ? 'on' : ''}"><i>${l}</i>${d}</div>`).join('')}<div class="bdg ${streak >= 4 ? 'on' : ''}"><i>${ic('flame')}</i>4 semaines</div><div class="bdg ${recs ? 'on' : ''}"><i>${ic('trophy')}</i>1er record</div></div></div>`);
  if (!n) parts.push(`<div class="empty">${ic('chart')}<p>Fais ta première séance : tes progrès commencent ici.</p></div>`);
  return ['Progrès', parts.join('')];
}
ACT.exhist = t => {
  const e = EXF[t.dataset.ex], H = famHist(e.id).reverse().slice(-12);
  const pts = H.map(h => Math.max(...h.sets.map(s => e1rm(Number(s.kg) || 0, Number(s.reps) || 0))));
  const mx = Math.max(...pts, 1), mn = Math.min(...pts), X = i => H.length > 1 ? 6 + i * 288 / (H.length - 1) : 150, Y = v => 80 - (mx === mn ? 0.5 : (v - mn) / (mx - mn)) * 70;
  sheet({title: esc(e.n), body: `<p class="small muted">Ta force estimée à chaque séance (la charge que tu pourrais soulever une fois).</p>${H.length > 1 ? `<svg class="spark" viewBox="0 0 300 90"><path class="l" pathLength="1" d="${pts.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(' ')}"/></svg>` : ''}
    <div class="list">${H.slice().reverse().map(h => `<div class="li"><span class="lt"><b>${esc(drel(h.date))}</b><small>${h.sets.map(s => (Number(s.kg) ? fkg(s.kg) + NB + 'kg×' : '') + s.reps).join(' · ')}</small></span></div>`).join('')}</div>`});
};

// ---------- Mon compte ----------
const SYNC_TXT = () => { const a = FamAcc.cur(); if (!a) return ''; if (a.local) return BK?.on ? ['f', 'Oscar a activé la synchro : relie ton compte.'] : ['', 'Tes données restent sur ce téléphone pour l\'instant.']; return {ok: ['f', 'Relié à Oscar : tout est envoyé.'], wait: ['g', 'En attente : Oscar doit ajouter ton e-mail.'], offline: ['', 'Pas de réseau : tout part dès le retour du réseau.'], err: ['t', 'La synchro a un souci : elle réessaie toute seule.']}[FamSync.state] || ['', 'Synchro en cours…']; };
function setBody() {
  const a = FamAcc.cur(), [sc, st] = SYNC_TXT() || [];
  return `<p class="muted" style="margin-top:-8px">${esc(a?.email || '')}</p>
    <div class="note" style="display:flex;gap:10px;align-items:center"><span class="tag ${sc}">${a?.local ? 'Téléphone' : 'Synchro'}</span><span>${esc(st)}</span></div>
    ${a?.local && BK?.on ? '<button class="btn" data-act="link">Relier mon compte à Oscar</button>' : ''}
    <div class="list">
      <button class="li" data-act="msgs"><span class="badge r">${ic('msg')}</span><span class="lt"><b>Écrire à Oscar</b><small>Une question, une douleur, une envie</small></span>${ic('chevR')}</button>
      <button class="li" data-act="name-edit"><span class="badge f">${ic('edit')}</span><span class="lt"><b>Mon prénom</b><small>${esc(famFirst() || 'À écrire')}</small></span>${ic('chevR')}</button>
      <button class="li" data-act="redo"><span class="badge t">${ic('edit')}</span><span class="lt"><b>Modifier mes réponses</b><small>Jours, durée, objectif… le programme se refait</small></span>${ic('chevR')}</button>
      <button class="li" data-act="tuto-again"><span class="badge">${ic('book')}</span><span class="lt"><b>Revoir le tutoriel</b><small>1 minute pour tout retrouver</small></span>${ic('chevR')}</button>
      ${INST.std ? '' : `<button class="li" data-act="install"><span class="badge f">${ic('phone')}</span><span class="lt"><b>Installer l'application</b><small>Sur l'écran d'accueil, gratuit</small></span>${ic('chevR')}</button>`}
    </div>
    <p class="kick" style="margin-top:4px">Taille du texte</p>
    <div class="sg">${[['0', 'Normale'], ['1', 'Grande']].map(([v, l]) => `<button class="${(PREF.big ? '1' : '0') === v ? 'on' : ''}" data-act="big" data-v="${v}">${l}</button>`).join('')}</div>
    <p class="kick" style="margin-top:4px">Couleurs</p>
    <div class="sg">${[['auto', 'Auto'], ['light', 'Clair'], ['dark', 'Sombre']].map(([v, l]) => `<button class="${(PREF.theme || 'auto') === v ? 'on' : ''}" data-act="theme" data-v="${v}">${l}</button>`).join('')}</div>
    <div class="list" style="margin-top:6px"><button class="li" data-act="logout"><span class="badge t">${ic('logout')}</span><span class="lt"><b>Se déconnecter</b><small>Tes données restent gardées</small></span></button></div>
    <p class="tiny muted" style="text-align:center;margin-top:8px">TNR Famille · 0 IA : tout marche sans intelligence artificielle.</p>`;
}
// ---------- Créer ou modifier une de ses séances ----------
const FAM_PICK = [['legs', 'Jambes', ['squat', 'hinge', 'lunge', 'glute', 'calf']], ['up', 'Haut', ['hpush', 'vpush', 'hpull', 'vpull', 'delts', 'arms']], ['core', 'Ventre', ['core', 'neck', 'carry']], ['pow', 'Cardio', ['power', 'cardio']]];
function famItemNew(id) {
  const e = EXF[id], r = e.unit === 's' ? (e.pat === 'cardio' ? 60 : 30) : e.pat === 'power' ? 6 : 10;
  return {ex: id, role: 'acc', sets: 3, reps: [r, r], rir: e.unit === 's' || e.pat === 'cardio' ? null : 2, rest: e.pat === 'power' ? 120 : e.pat === 'core' ? 45 : 90};
}
const restTxt = r => r >= 60 ? (r % 60 ? Math.floor(r / 60) + NB + 'min' + NB + r % 60 : r / 60 + NB + 'min') : r + NB + 's';
ACT['my-new'] = () => famEditor({id: '', name: '', items: []});
ACT['my-edit'] = t => { const s = SRC.get('mysess', t.dataset.id); if (s) { closeSheets(); famEditor(JSON.parse(JSON.stringify({...s, id: t.dataset.id}))); } };
function famEditor(ed) {
  const body = () => `<div class="field"><label for="myn">Nom de la séance</label><input class="inp" id="myn" maxlength="40" placeholder="Ex. : Jambes et ventre" value="${esc(ed.name)}"></div>
    ${ed.items.length ? `<div class="list myl">${ed.items.map((x, i) => { const e = EXF[x.ex], s = e.unit === 's'; return `<div class="li myit"><span class="badge t">${i + 1}</span><span class="lt"><b>${esc(e.n)}</b>
      <span class="mysteps"><span class="stp"><button data-e="sets" data-i="${i}" data-d="-1" aria-label="Une série de moins">${ic('minus')}</button><i>${x.sets}${NB}séries</i><button data-e="sets" data-i="${i}" data-d="1" aria-label="Une série de plus">${ic('plus')}</button></span>
      <span class="stp"><button data-e="reps" data-i="${i}" data-d="-1" aria-label="Moins">${ic('minus')}</button><i>${x.reps[0]}${NB}${s ? 's' : 'rép.'}</i><button data-e="reps" data-i="${i}" data-d="1" aria-label="Plus">${ic('plus')}</button></span>
      <span class="stp"><button data-e="rest" data-i="${i}" data-d="-1" aria-label="Moins de repos">${ic('minus')}</button><i>repos ${restTxt(x.rest)}</i><button data-e="rest" data-i="${i}" data-d="1" aria-label="Plus de repos">${ic('plus')}</button></span></span></span>
      <span class="myside">${i ? `<button class="iconbtn" data-e="up" data-i="${i}" aria-label="Monter">${ic('chevU')}</button>` : ''}<button class="iconbtn" data-e="del" data-i="${i}" aria-label="Retirer">${ic('trash')}</button></span></div>`; }).join('')}</div>`
      : '<p class="muted small">Ajoute tes exercices un par un. Les plus gros d\'abord : ceux pour les jambes ou le dos.</p>'}
    <button class="btn soft" data-e="add" style="margin-top:10px">${ic('plus')} Ajouter un exercice</button>`;
  const o = sheet({title: ed.id ? 'Modifier ma séance' : 'Créer une séance', body: body(),
    foot: `<button class="btn go" data-e="save">Enregistrer</button>${ed.id ? '<button class="btn ghost" data-e="rm">Supprimer la séance</button>' : ''}`});
  const re = () => { const y = o.sh.querySelector('.sh-b').scrollTop; o.sh.querySelector('.sh-b').innerHTML = body(); o.sh.querySelector('.sh-b').scrollTop = y; };
  o.sh.addEventListener('input', e => { if (e.target.id === 'myn') ed.name = e.target.value; });
  o.sh.addEventListener('click', async e => {
    const b = e.target.closest('[data-e]'); if (!b) return;
    const i = Number(b.dataset.i), d = Number(b.dataset.d), x = ed.items[i];
    if (b.dataset.e === 'sets') x.sets = clamp(x.sets + d, 1, 8);
    else if (b.dataset.e === 'reps') { const s = EXF[x.ex].unit === 's', st = s ? (x.reps[0] >= 60 ? 15 : 5) : 1, v = clamp(x.reps[0] + d * st, s ? 10 : 1, s ? 600 : 50); x.reps = [v, v]; }
    else if (b.dataset.e === 'rest') { const L = [30, 45, 60, 75, 90, 120, 150, 180, 240]; x.rest = L[clamp(L.indexOf(x.rest) + d, 0, L.length - 1)] ?? 90; }
    else if (b.dataset.e === 'up') ed.items.splice(i - 1, 0, ed.items.splice(i, 1)[0]);
    else if (b.dataset.e === 'del') ed.items.splice(i, 1);
    else if (b.dataset.e === 'add') return famPicker(id => { ed.items.push(famItemNew(id)); re(); });
    else if (b.dataset.e === 'save') {
      const name = ed.name.trim();
      if (!name) { const n = o.sh.querySelector('#myn'); n.classList.add('bad'); n.focus(); return toast('Donne un nom à ta séance.'); }
      if (!ed.items.length) return toast('Ajoute au moins un exercice.');
      ed.items.forEach((x, k) => { x.role = k < 2 ? 'main' : 'acc'; });
      const id = ed.id || 'm' + Date.now().toString(36);
      FS.put('mysess', id, {name, sub: 'Ma séance', mine: true, by: 'me', at: ed.at || Date.now(), items: ed.items});
      o.close(); buzz(15); toast(ed.id ? 'Séance modifiée.' : 'Séance créée : elle est dans « Mes séances ».'); renderTab(false); return;
    }
    else if (b.dataset.e === 'rm') {
      if (!await ask('Supprimer cette séance ?', 'Tes séances déjà faites restent dans ton historique.', 'Supprimer', 'Garder', true)) return;
      FS.del('mysess', ed.id); o.close(); toast('Séance supprimée.'); renderTab(false); return;
    }
    else return;
    buzz(5); re();
  });
}
function famPicker(done) {
  let grp = 'legs';
  const list = () => FAM_EX.map(r => EXF[r[0]]).filter(e => FAM_PICK.find(g => g[0] === grp)[2].includes(e.pat))
    .map(e => `<button class="li" data-pk="${e.id}"><span class="badge ${e.place === 'salle' ? 't' : 'f'}">${ic(e.place === 'salle' ? 'dumb' : 'home')}</span><span class="lt"><b>${esc(e.n)}</b><small>${esc(e.g)} · ${e.place === 'salle' ? 'en salle' : e.place === 'maison' ? 'à la maison' : 'partout'}</small></span>${ic('plus')}</button>`).join('');
  const o = sheet({title: 'Ajouter un exercice', body: `<div class="sg" id="pkg">${FAM_PICK.map(g => `<button class="${g[0] === grp ? 'on' : ''}" data-g="${g[0]}">${g[1]}</button>`).join('')}</div><div class="list" id="pkl" style="margin-top:10px">${list()}</div>`});
  o.sh.addEventListener('click', e => {
    const g = e.target.closest('[data-g]'), p = e.target.closest('[data-pk]');
    if (g) { grp = g.dataset.g; buzz(5); $$('#pkg button', o.sh).forEach(c => c.classList.toggle('on', c === g)); o.sh.querySelector('#pkl').innerHTML = list(); }
    if (p) { buzz(10); o.close(); done(p.dataset.pk); }
  });
}
// ---------- Le prénom ----------
ACT['name-edit'] = () => {
  const o = sheet({title: 'Ton prénom', body: `<div class="field"><label for="fn">Comment tu t'appelles ?</label><input class="inp" id="fn" maxlength="30" autocomplete="given-name" value="${esc(famFirst())}"></div>`, foot: '<button class="btn" data-ok>Enregistrer</button>'});
  const ok = () => { if (famNameSave(o.sh.querySelector('#fn').value)) { o.close(); setRefresh(); } };
  o.sh.querySelector('[data-ok]').onclick = ok; o.sh.querySelector('#fn').onkeydown = e => { if (e.key === 'Enter') ok(); };
};
ACT['name-save'] = t => famNameSave(t.closest('.card').querySelector('input').value);
function famNameSave(v) {
  v = String(v || '').trim().replace(/\s+/g, ' ').slice(0, 30);
  if (!v) { toast('Écris ton prénom.'); return false; }
  if (FAM_ROLE.test(v.split(' ')[0])) { toast('Ton vrai prénom, pour que l\'appli te parle à toi.'); return false; }
  FS.put('profile', 'main', {...prof(), name: v}); const a = FamAcc.cur(); if (a) FamAcc.upsert({...a, name: v});
  buzz(15); toast(`Enchanté, ${v} !`); renderTab(false); return true;
}
ACT.settings = () => { const p = prof(); UI.setSheet = sheet({title: esc(p.name || FamAcc.cur()?.name || 'Mon compte'), body: setBody()}); };
const setRefresh = () => { const b = UI.setSheet?.sh.querySelector('.sh-b'); if (b && !UI.setSheet.closed) b.innerHTML = setBody(); };
ACT.big = t => { PREF.big = t.dataset.v === '1'; savePref(); setRefresh(); };
ACT.theme = t => { PREF.theme = t.dataset.v; savePref(); setRefresh(); };
ACT.redo = async () => { if (!await ask('Modifier tes réponses ?', progOf()?.by === 'coach' ? 'Tes réponses sont mises à jour. Le programme préparé par Oscar reste en place : il le changera si besoin.' : 'Ton programme sera refait avec tes nouvelles réponses. Tes séances faites et tes records restent.', 'Modifier', 'Annuler')) return; closeSheets(); show('quiz', {edit: true}); };
ACT['tuto-again'] = () => { closeSheets(); UI.tab = 'today'; UI.force = today(); renderTab(true); setTimeout(() => tutoStart(true), 450); };
ACT.logout = async () => {
  if (!await ask('Se déconnecter ?', 'Tes données restent gardées. Tu pourras te reconnecter avec ton e-mail et ton mot de passe.', 'Se déconnecter', 'Annuler')) return;
  await FamSync.run(); if (BK && !FamAcc.cur()?.local) await BK.signOut();
  FamAcc.setCur(null); FS.close(); UI.tab = 'today'; show('welcome');
};
ACT.link = () => {
  const o = sheet({title: 'Relier à Oscar', body: `<p class="muted">Écris ton mot de passe : ton compte et toutes tes séances partent chez Oscar.</p><div class="field">${pwField('lkp', 'current-password')}</div><p class="err" id="lkErr"></p>`, foot: '<button class="btn" data-ok>Relier</button>'});
  o.sh.querySelector('[data-ok]').onclick = async e => {
    const b = e.currentTarget; b.classList.add('busy');
    try { await famLink($('#lkp', o.sh).value); closeSheets(); toast('C\'est relié : Oscar voit tes séances.'); renderTab(false); }
    catch (x) { $('#lkErr', o.sh).textContent = ERR[famErr(x).code] || ERR.other; b.classList.remove('busy'); }
  };
};

// ---------- Démarrage : l'ouverture TNR, puis le bon écran ----------
async function boot() {
  applyPrefs();
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => setBar());
  const sp = $('#splash'), t0 = performance.now();
  const ready = (async () => {
    await famBackend();
    const a = FamAcc.cur();
    if (a) {
      FS.open(a.uid);
      if (!a.local && BK) { const s = await BK.session().catch(() => null); if ((s && s.uid !== a.uid) || (!s && BK.on)) UI.relog = a.email; }
    }
  })().catch(e => console.warn(e));
  sp?.addEventListener('click', () => sp.dataset.skip = '1', {once: true});
  await ready;
  const wait = RM.matches || sp?.dataset.skip ? 0 : Math.max(0, 1250 - (performance.now() - t0));
  await new Promise(r => setTimeout(r, wait));
  route();
  if (sp) { sp.classList.add('out'); setTimeout(() => sp.remove(), 650); }
  FamSync.soon(400);
  addEventListener('online', () => FamSync.soon(100));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { FamSync.soon(200); if (UI.screen === 'main' && !UI.live) renderTab(false); } });
  setInterval(() => { if (!document.hidden) FamSync.soon(0); }, 90000);
}
document.addEventListener('DOMContentLoaded', boot);
