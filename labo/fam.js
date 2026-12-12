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
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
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
  list: '<path d="M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01"/>', up: '<path d="M6 15l6-6 6 6"/>',
  pin: '<path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  wind: '<path d="M3 9h11a3 3 0 1 0-3-3M3 15h15a3 3 0 1 1-3 3M3 12h7"/>', shield: '<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.4-7.5 9.5-4.3-1.1-7.5-4.9-7.5-9.5V6z"/><path d="M9 12l2.2 2.2L15.5 10"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5l5 5"/>', scan: '<path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16M8 8.5v7M11 8.5v7M14 8.5v7M16.5 8.5v7"/>',
  star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/>', scale: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M8.5 9a5 5 0 0 1 7 0l-2.3 2.3M12 11.5l1.2-1.2"/>'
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
  t.textContent = msg; t.classList.remove('act'); requestAnimationFrame(() => t.classList.add('on'));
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
  {id: 'birth', t: 'Ta date de naissance ?', sub: 'Ton âge avance tout seul à chaque anniversaire.', type: 'birth'},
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
  {id: 'kg', when: a => a.meals !== 'non', t: 'Ton poids', sub: 'Facultatif. Seulement pour calculer tes protéines. Il reste entre toi et Oscar.', type: 'num', min: 30, max: 200, def: a => a.sex === 'f' ? 65 : 75, unit: 'kg', skip: true},
  {id: 'cm', when: a => a.meals !== 'non', t: 'Ta taille', sub: 'Facultatif. Avec ton poids, elle sert à calculer tes calories.', type: 'num', min: 120, max: 220, def: a => a.sex === 'f' ? 165 : 177, unit: 'cm', skip: true},
  {id: 'actlv', when: a => a.meals !== 'non', t: 'Ta journée type ?', sub: 'En dehors du sport : ton travail, tes études, la maison. Tes séances sont comptées à part.', type: 'one', opts: FAM_ACTLV},
  {id: 'kcalr', when: a => a.meals !== 'non' && a.cm && a.kg && a.actlv, t: 'Tes calories', sub: 'Les calories, c\'est l\'énergie que ton corps utilise. Voici les tiennes :', type: 'kcal'}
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
  if (s.type === 'one') body = `<div class="opts">${s.opts.map(([v, t, d, e]) => `<button class="opt ${String(val) === String(v) && val !== undefined ? 'on' : ''}" data-act="q-one" data-v="${esc(v)}">${e ? `<span class="oi">${e}</span>` : ''}<span><b>${esc(t)}</b>${d ? `<small>${esc(d)}</small>` : ''}</span><span class="ck">${ic('check')}</span></button>`).join('')}</div>`;
  else if (s.type === 'multi') {
    const cur = new Set(val || []);
    body = `<div class="opts">${s.opts.map(([v, t]) => `<button class="opt ${cur.has(v) ? 'on' : ''}" data-act="q-multi" data-v="${v}"><span><b>${esc(t)}</b></span><span class="ck">${ic('check')}</span></button>`).join('')}<button class="opt ${val && !cur.size ? 'on' : ''}" data-act="q-none"><span><b>${esc(s.none)}</b></span><span class="ck">${ic('check')}</span></button></div>`;
    foot = `<button class="btn" data-act="q-next" ${val ? '' : 'disabled'}>Continuer</button>`;
  } else if (s.type === 'chips') body = `<div class="sg tall">${s.opts.map(([v, t, sm]) => `<button class="${val === v ? 'on' : ''}" data-act="q-chip" data-v="${v}">${t}${sm ? `<small>${sm}</small>` : ''}</button>`).join('')}</div>${s.unit ? `<p class="small muted" style="text-align:center;margin-top:10px">${s.unit}</p>` : ''}`;
  else if (s.type === 'num') {
    const d = val ?? qv(s.def, a);
    body = `<div class="stepper"><button class="iconbtn" data-act="q-num" data-d="-1" aria-label="Moins">${ic('minus')}</button><input id="qn" type="number" inputmode="numeric" min="${s.min}" max="${s.max}" value="${d}" aria-label="${esc(title)}"><span class="unit">${s.unit}</span><button class="iconbtn" data-act="q-num" data-d="1" aria-label="Plus">${ic('plus')}</button></div>`;
    foot = `<button class="btn" data-act="q-next">Continuer</button>${s.skip ? '<button class="link" data-act="q-skip">Passer</button>' : ''}`;
  } else if (s.type === 'birth') {
    const b = qBd(a), Y = new Date().getFullYear(), st = (id, k, v, mn, mx, lab) => `<div class="stepper"><button class="iconbtn" data-act="q-bd" data-k="${k}" data-d="-1" aria-label="Moins">${ic('minus')}</button><input id="${id}" type="number" inputmode="numeric" min="${mn}" max="${mx}" value="${v}" aria-label="${lab}"><button class="iconbtn" data-act="q-bd" data-k="${k}" data-d="1" aria-label="Plus">${ic('plus')}</button></div>`;
    body = `<div class="bday"><p class="kick">Jour</p>${st('bdD', 'd', b.d, 1, 31, 'Jour')}
      <p class="kick">Mois</p><div class="mgrid">${MONTHS_S.map((n, i) => `<button class="${b.m === i + 1 ? 'on' : ''}" data-act="q-bm" data-v="${i + 1}">${n}</button>`).join('')}</div>
      <p class="kick">Année</p>${st('bdY', 'y', b.y, Y - 100, Y - 10, 'Année')}<p class="bd-age" id="bdAge"></p></div>`;
    foot = `<button class="btn" data-act="q-next">Continuer</button>`;
  } else if (s.type === 'kcal') {
    const kc = famKcal({...a, freq: a.freq});
    body = kc ? kcalHtml(kc, a) : '<p class="muted">Il manque ta taille ou ton poids : tu pourras les ajouter plus tard dans Repas.</p>';
    foot = `<button class="btn" data-act="q-next">Continuer</button>`;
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
  if (s.type === 'kcal' && !stay) { UI.anim = true; countUp(A); UI.anim = false; }
  if (s.type === 'birth') { $('#bdD').oninput = $('#bdY').oninput = qBdSync; qBdSync(); }
}
const qStep = () => qSteps(UI.q.a)[UI.q.i];
// La date de naissance : jour et année avec − et +, le mois en 12 touches (pas de liste déroulante).
function qBd(a) {
  if (!a.bd) { const b = a.birth ? a.birth.split('-').map(Number) : null; a.bd = b ? {y: b[0], m: b[1], d: b[2]} : {y: new Date().getFullYear() - (Number(a.age) || 35), m: 0, d: 1}; }
  return a.bd;
}
const bdMax = (y, m) => m ? new Date(y, m, 0).getDate() : 31;
function qBdSync() {
  const b = UI.q?.a?.bd, iD = $('#bdD'), iY = $('#bdY'); if (!b || !iD) return;
  b.y = Number(iY.value) || b.y; b.d = clamp(Number(iD.value) || 1, 1, bdMax(b.y, b.m));
  const age = b.m ? famAgeOf(`${b.y}-${String(b.m).padStart(2, '0')}-${String(b.d).padStart(2, '0')}`) : null;
  $('#bdAge').textContent = age != null && age >= 0 ? `Tu as ${age} ans.` : 'Touche ton mois.';
}
ACT['q-bd'] = t => { const k = t.dataset.k, i = $(k === 'd' ? '#bdD' : '#bdY'), Y = new Date().getFullYear(), b = UI.q.a.bd; i.value = k === 'd' ? clamp((Number(i.value) || 1) + Number(t.dataset.d), 1, bdMax(b.y, b.m)) : clamp((Number(i.value) || Y - 35) + Number(t.dataset.d), Y - 100, Y - 10); buzz(4); qBdSync(); };
ACT['q-bm'] = t => { UI.q.a.bd.m = Number(t.dataset.v); $$('.mgrid button', A).forEach(x => x.classList.toggle('on', x === t)); buzz(6); qBdSync(); };
const qGo = d => { UI.q.dir = d; UI.q.i = Math.max(0, UI.q.i + d); qRender(); };
ACT['q-back'] = () => { if (UI.q.i === 0) { if (UI.q.edit) { UI.q = null; show('main'); } else if (!FamAcc.cur()) show('welcome'); return; } qGo(-1); };
ACT['q-one'] = t => {
  if (UI.q.busy) return; UI.q.busy = true;
  const s = qStep(); let v = t.dataset.v; if (s.id === 'level' || s.id === 'actlv') v = Number(v);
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
  if (s.type === 'birth') {
    qBdSync(); const b = a.bd;
    if (!b.m) { toast('Touche ton mois de naissance'); return; }
    const birth = `${b.y}-${String(b.m).padStart(2, '0')}-${String(b.d).padStart(2, '0')}`, age = famAgeOf(birth);
    if (!(age >= 10 && age <= 100)) { toast('Vérifie ton année de naissance'); return; }
    a.birth = birth; a.age = age;
  }
  qGo(1);
};
function qFinish() {
  const a = UI.q.a, old = prof();
  const p = {...old, name: old.name || FamAcc.cur()?.name || '', done: true, created: old.created || today(), sex: a.sex, age: a.age, birth: a.birth || old.birth || null, goal: a.goal,
    level: a.level, effort: a.effort || 'near', place: a.place, equip: a.place === 'salle' ? [] : a.equip || [], freq: a.freq,
    days: a.flex ? [] : a.days || [], dur: a.dur, sport: a.sport ? {kind: a.sport, days: a.sportdays || []} : null, zones: a.zones || [],
    meals: a.meals, veg: a.veg === 'vege', kg: a.kg || null, cm: a.cm || null, actlv: a.actlv ? Number(a.actlv) : null};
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
  clearTimeout(UI.flT); UI.flT = setTimeout(flameCheck, 500);
  const fc = $('#dblCard.on'); if (fc) fireRun(fc);
}
ACT.tab = t => { typeof tutoEv === 'function' && tutoEv('tab-' + t.dataset.tab); if (UI.tab === t.dataset.tab) { window.scrollTo({top: 0, behavior: 'smooth'}); return; } UI.tab = t.dataset.tab; window.scrollTo(0, 0); renderTab(true); buzz(4); };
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
// Dans combien de jours, plutôt qu'une date : « demain », « après-demain », « dans 4 jours ».
const dIn = k => { const n = ddiff(k, today()); return n <= 0 ? 'aujourd\'hui' : n === 1 ? 'demain' : n === 2 ? 'après-demain' : `dans ${n} jours`; };
function sessCard() {
  const p = prof(), prog = progOf(), t = today(); if (!prog?.sessions?.length) return '';
  const done = famLogsOn(t);
  if (done.length) {
    const l = done.at(-1), ton = famTonnage(l);
    return `<div class="card hero" id="todayCard"><div class="glow"></div><div class="kick">${ic('check')} Séance faite</div><h2>${esc(l.name)}</h2>
      <p class="muted">${u(l.min || 0, 'min')}${l.sid === 'act' ? '' : ' · ' + plural(famSetsDone(l), 'série', 'séries')}${ton ? ' · ' + u(fbig(ton), 'kg') + ' soulevés' : ''}</p>
      <div class="duo"><button class="btn sm wh" data-act="log" data-id="${l.id}">Voir le détail</button></div></div>`;
  }
  const wk = famWeek(prog), reco = famReco(), row = famWeekPlan()[dow(t)], flex = !(p.days || []).length;
  const sess = row.sess || famNextSess(prog);
  const force = UI.force === today();
  if (reco.v === 'rest' && !force) return `<div class="card hero" id="todayCard"><div class="glow"></div><div class="kick">${ic('heart')} Repos</div><h2>On se soigne</h2><p class="muted">${esc(reco.why)}</p><div class="duo"><button class="btn sm gl" data-act="force">Faire une séance quand même</button></div></div>`;
  if (row.state !== 'today' && !flex && !force) {
    const next = famWeekPlan().find(r => r.state === 'next' && r.k > t) || famWeekPlan(dadd(monday(t), 7)).find(r => r.sess);
    return `<div class="card hero" id="todayCard"><div class="glow"></div><div class="kick">${ic('moon')} Jour de repos</div><h2>Tes muscles se reconstruisent</h2>
      <p class="muted">${next ? `Prochaine séance ${esc(dIn(next.k))} · ${esc(next.sess?.name || '')}` : esc(pickDay(FAM_MSG.rest))}</p>
      <div class="duo"><button class="btn sm wh" data-act="force">Faire ma séance aujourd'hui</button></div></div>`;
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
  const plan = famWeekPlan(), t = today(), mon = monday(t), done = famWeekDone(mon), goal = famGoal(), food = !!famFoodDay(t);
  const fw = food ? famFoodWeek(mon) : 0;
  const sRow = plan.map(r => {
    let cls = 'wd', inner = String(dparse(r.k).getDate());
    if (r.k === t) cls += ' today';
    if (r.state === 'done') { cls += ' done'; inner = ic('check'); } else if (r.state === 'missed') cls += ' miss'; else if (r.state === 'today' || r.state === 'next') cls += ' plan';
    if (r.sportPlanned || r.sport.length || r.ag.some(a => !a.done)) cls += ' sport';
    return `<div class="${cls}"><span>${DAYS_S[dow(r.k)].charAt(0)}</span><i>${inner}</i></div>`;
  }).join('');
  const fRow = !food ? '' : [...Array(7)].map((_, i) => {
    const k = dadd(mon, i), fd = k <= t ? famFoodDay(k) : null; let cls = 'wd rp', inner = String(dparse(k).getDate());
    if (k === t) cls += ' today';
    if (fd?.ok) { cls += ' done'; inner = ic('check'); } else if (k < t && fd?.d.any) cls += ' miss';
    return `<span class="${cls}"><i>${inner}</i></span>`;
  }).join('');
  return `<div class="card tap wkc" data-act="tab" data-tab="train"><div class="row sb"><div><div class="kick t">Cette semaine · mon planning</div><h3>${done}/${goal} séance${goal > 1 ? 's' : ''}${food ? ` <span class="muted small">· repas ${fw}/${FAM_FOOD_NEED} jours</span>` : ''}</h3><p class="small muted">${done >= goal ? 'Objectif atteint, bravo !' : done ? 'Bien lancé, continue.' : 'Une séance suffit pour bien commencer.'}</p></div>${ring(done / goal, {s: 58, w: 6, label: done})}</div>
    <div class="wlab">Séances</div><div class="week">${sRow}</div>
    ${food ? `<button class="wrp" data-act="tab" data-tab="food"><span class="wlab">Repas dans l'objectif</span><span class="week">${fRow}</span></button>` : ''}</div>`;
}
// ---------- Les flammes : Objectif séances et Objectif repas (par semaine), et la double flamme (les deux le même jour) ----------
const DBL_TXT = ['Séance et repas au top : c\'est exactement comme ça qu\'on progresse.', 'Journée parfaite. Ton corps te dit merci.', 'Tu as fait ce qu\'il fallait, de A à Z. Bravo !', 'Bouger et bien manger le même jour : la meilleure recette.', 'Une journée comme celle-là, c\'est du muscle et de la santé en plus.'];
const DBL_NAME = 'Journée parfaite';
const DBL_WHY = 'Entraînement et repas ensemble : tes chances d\'atteindre ton objectif sont multipliées.';
const FOOD_TXT = ['Semaine réussie pour ton objectif repas : ta flamme continue !', 'Objectif repas de la semaine atteint. Bien joué !', 'Une semaine de plus à bien manger. Bravo !'];
const WEEK_TXT = ['Semaine réussie : ta flamme Séances continue !', 'Objectif séances de la semaine atteint. Bravo !', 'Encore une semaine dans la boîte !'];
const flameSvg = (cls = '') => `<svg class="fsvg ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22.5a7 7 0 0 0 7-7c0-4.8-4.2-7-4.8-11.8-3.2 2.1-6.4 5.9-6.4 10.1-1.1-.6-1.7-1.7-1.9-3-1.1 1.5-1.9 3-1.9 4.7a7 7 0 0 0 8 7z"/><path class="in" d="M12 21a3.6 3.6 0 0 0 3.6-3.6c0-2.4-2-3.5-2.4-6-1.7 1.1-3.3 3-3.3 5.2-.6-.3-.9-.9-1-1.6-.6.8-1 1.6-1 2.5A3.6 3.6 0 0 0 12 21z"/></svg>`;
// Ce qu'il manque pour réussir la journée repas, en mots simples.
function famMissTxt(fd) {
  if (!fd) return '';
  const M = fd.miss || [], out = [], more = [];
  for (const [w, n] of M) {
    if (w === 'tick') out.push('cocher tes repas mangés');
    else if (w === 'p') more.push(u(n, 'g') + ' de protéines');
    else if (w === 'k') more.push(fbig(n) + NB + 'kcal');
    else if (w === 'c') more.push(u(n, 'g') + ' de glucides');
    else if (w === 'f') more.push(u(n, 'g') + ' de lipides');
  }
  if (more.length) out.push('encore ' + (more.length > 1 ? more.slice(0, -1).join(', ') + ' et ' + more.at(-1) : more[0]));
  if (M.some(x => x[0] === 'over')) out.push('un peu moins de calories');
  return out.join(', ');
}
const emberHtml = () => '<canvas class="fire" aria-hidden="true"></canvas>';
function flamesCard() {
  const t = today(), mon = monday(t), goal = famGoal(), need = famNeed(goal), done = famWeekDone(mon), ws = famStreak();
  const food = !!famFoodDay(t), fw = food ? famFoodWeek(mon) : 0, fs = food ? famFoodStreak() : 0, td = famDayFlame(t);
  const days = [...Array(7)].map((_, i) => { const k = dadd(mon, i); if (k > t) return {k, f: 'fut'}; const d = famDayFlame(k); return {k, f: d.giga ? 'giga' : d.food ? 'food' : d.move ? 'move' : ''}; });
  const nD = days.filter(d => d.f === 'giga').length;
  let miss = '';
  if (food && !td.giga) { const parts = []; if (!td.moveOk) parts.push('ta séance du jour'); if (!td.food) parts.push(famMissTxt(td.fd)); miss = 'Pour l\'avoir aujourd\'hui : ' + parts.filter(Boolean).join(', ') + '.'; }
  const top = food ? `<button class="dbl ${td.giga ? 'on' : ''}" id="dblCard" data-act="flames">${td.giga ? emberHtml() : ''}<span class="gf">${flameSvg(td.giga ? 'g' : 'off')}</span><span class="gt"><b>${td.giga ? DBL_NAME + ' !' : DBL_NAME}</b><small>${td.giga ? esc(pickDay(DBL_TXT)) : esc(miss)}</small>${td.giga ? `<small class="why">${esc(DBL_WHY)}</small>` : ''}</span></button>` : '';
  const wk = n => n > 1 ? 'semaines' : 'semaine';
  return `<div class="card flames">${top}
    <div class="fl2 ${food ? '' : 'one'}">
      <button class="ft s ${ws ? 'on' : ''}" data-act="flames">${flameSvg('s')}<span><small class="fk">Objectif séances</small><b class="num">${ws}</b> <i>${wk(ws)}</i><small>${done}/${need} cette semaine</small></span></button>
      ${food ? `<button class="ft r ${fs ? 'on' : ''}" data-act="flames">${flameSvg('r')}<span><small class="fk">Objectif repas</small><b class="num">${fs}</b> <i>${wk(fs)}</i><small>${fw}/${FAM_FOOD_NEED} jours cette semaine</small></span></button>` : ''}
    </div>
    <p class="tiny muted" style="margin-top:8px">${nD ? `${plural(nD, 'journée parfaite', 'journées parfaites')} cette semaine. ` : ''}Touche une flamme pour voir les règles.</p>
  </div>`;
}
ACT.flames = () => {
  const p = prof(), goal = famGoal(), need = famNeed(goal), P = famProt(p), kc = famKcal(p, today()), food = !!famFoodDay(today()), [lo, hi] = famBand(kc?.goal);
  const r10 = x => fbig(Math.round(x / 10) * 10);
  sheet({title: 'Mes flammes', body: `<div class="frule s">${flameSvg('s')}<div><b>Objectif séances</b><p>Ton objectif : ${plural(goal, 'séance', 'séances')} par semaine. Ta semaine est réussie à partir de <b>${plural(need, 'séance', 'séances')}</b> (les 2/3 ; séances, activités et sport comptent). Une flamme de plus chaque semaine réussie.</p></div></div>
    ${food ? `<div class="frule r">${flameSvg('r')}<div><b>Objectif repas</b><p>Un jour réussi, avec tes repas cochés : au moins <b>${u(P.min, 'g')} de protéines</b>${kc ? `, ${u(kc.carbMin, 'g')} de glucides, ${u(kc.fatMin, 'g')} de lipides, et entre <b>${r10(kc.tgt * lo)} et ${r10(kc.tgt * hi)} kcal</b> aujourd'hui` : ''}. Ta semaine est réussie à partir de <b>${FAM_FOOD_NEED} jours réussis</b>. Une flamme de plus chaque semaine réussie.</p></div></div>
    <div class="frule g">${flameSvg('g')}<div><b>${DBL_NAME}</b><p>Le même jour : un jour repas réussi <b>et</b> ta séance faite. Un jour de repos prévu compte aussi, et tous les jours une fois ton objectif séances de la semaine atteint.</p><p class="why">${esc(DBL_WHY)}</p></div></div>` : '<p class="small muted">Active « Planifier mes repas » dans Repas pour gagner aussi la flamme Repas et la journée parfaite.</p>'}`});
};
// Le feu de la journée parfaite : de vraies flammes (des centaines de petites lueurs qui montent, se refroidissent
// du blanc au rouge et s'éteignent), dessinées dans la carte. Il ne tourne que quand la carte est à l'écran.
const FIRE = new WeakMap();
function fireSprites() {
  if (fireSprites.s) return fireSprites.s;
  const mk = (r, g, b) => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, `rgba(${r},${g},${b},1)`); gr.addColorStop(0.35, `rgba(${r},${g},${b},.5)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return c; };
  return (fireSprites.s = [mk(255, 246, 220), mk(255, 214, 120), mk(255, 160, 50), mk(244, 96, 28), mk(200, 44, 30), mk(110, 20, 36)]);
}
function fireRun(card, boost) {
  const cv = card?.querySelector('canvas.fire'); if (!cv || RM.matches) return;
  let st = FIRE.get(cv);
  if (!st) {
    st = {P: [], E: [], vis: true, boost: 0, raf: 0}; FIRE.set(cv, st);
    const ctx = cv.getContext('2d'), SP = fireSprites();
    let last = 0;
    const loop = t => {
      st.raf = 0; if (!cv.isConnected || !st.vis) { last = 0; return; }
      const dt = Math.min(2.5, last ? (t - last) / 16.7 : 1); last = t;
      const W = cv.clientWidth, H = cv.clientHeight, dpr = Math.min(1.5, devicePixelRatio || 1);
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, W, H);
      const b = st.boost ? Math.max(0, 1 - (t - st.boost) / 2200) : 0, heat = 0.55 + 1.5 * b * b;
      // Les flammes naissent au pied de la carte, un peu plus fort sous la flamme (à gauche).
      for (let n = st.P.length > 480 ? 0 : Math.round(W / 16 * heat * dt); n > 0; n--) {
        const x = Math.random() < 0.35 ? 20 + Math.random() * 60 : Math.random() * W;
        st.P.push({x, y: H + 8, vx: (Math.random() - 0.5) * 0.5, vy: -(0.7 + Math.random() * 1.1) * (1 + b * 1.4), l: 0, m: 38 + Math.random() * 34 * (1 + b), s: (16 + Math.random() * 18) * (1 + b * 0.5), w: Math.random() * 6.28});
      }
      if (Math.random() < 0.1 * heat * dt) st.E.push({x: Math.random() * W, y: H - Math.random() * 20, vx: (Math.random() - 0.5) * 0.6, vy: -(0.9 + Math.random() * 1.2), l: 0, m: 90 + Math.random() * 80, w: Math.random() * 6.28});
      ctx.globalCompositeOperation = 'lighter';
      for (let i = st.P.length - 1; i >= 0; i--) {
        const p = st.P[i]; p.l += dt; if (p.l >= p.m) { st.P.splice(i, 1); continue; }
        const f = p.l / p.m; p.w += 0.08 * dt;
        p.x += (p.vx + Math.sin(p.w) * 0.35) * dt; p.y += p.vy * dt; p.vy *= 1 - 0.004 * dt;
        const a = (f < 0.12 ? f / 0.12 : 1) * (1 - f) * 0.5, sz = p.s * (1 - f * 0.55);
        ctx.globalAlpha = a; ctx.drawImage(SP[Math.min(5, Math.floor(f * 6))], p.x - sz / 2, p.y - sz / 2, sz, sz);
      }
      for (let i = st.E.length - 1; i >= 0; i--) {
        const p = st.E[i]; p.l += dt; if (p.l >= p.m) { st.E.splice(i, 1); continue; }
        const f = p.l / p.m; p.w += 0.12 * dt; p.x += (p.vx + Math.sin(p.w) * 0.5) * dt; p.y += p.vy * dt;
        ctx.globalAlpha = (1 - f) * (0.6 + 0.4 * Math.sin(p.l * 0.5)); ctx.drawImage(SP[1], p.x - 2.5, p.y - 2.5, 5, 5);
      }
      ctx.globalAlpha = 1;
      st.raf = requestAnimationFrame(loop);
    };
    new IntersectionObserver(es => { st.vis = es.some(e => e.isIntersecting); if (st.vis && !st.raf) st.raf = requestAnimationFrame(loop); }).observe(cv);
    st.raf = requestAnimationFrame(loop);
  }
  if (boost) st.boost = performance.now();
}
// La journée parfaite s'allume : le feu monte d'un coup, la flamme grandit, puis tout se pose.
function dblIgnite(c, big) {
  if (!c || RM.matches) return;
  c.classList.remove('ign'); void c.offsetWidth; c.classList.add('ign');
  fireRun(c, true);
  if (big) buzz([15, 50, 25, 50, 50]);
  setTimeout(() => c.classList.remove('ign'), 2400);
}
// Gagnée à l'instant : on revient à l'accueil, la carte se centre, et elle s'allume.
function dblShow() {
  closeSheets(); UI.dblSeen = true;
  const go = () => { const c = $('#dblCard'); if (!c) return; c.scrollIntoView({block: 'center', behavior: RM.matches ? 'auto' : 'smooth'}); setTimeout(() => dblIgnite($('#dblCard'), true), RM.matches ? 0 : 550); };
  if (UI.tab !== 'today') { UI.tab = 'today'; window.scrollTo(0, 0); renderTab(true); setTimeout(go, 450); } else go();
}
// Après chaque affichage : une flamme vient d'être gagnée aujourd'hui ? On fête ça (une seule fois).
function flameCheck() {
  if (UI.screen !== 'main' || UI.live || $('.sh.on') || typeof TU !== 'undefined' && TU) return;
  const t = today(), mon = monday(t), key = 'fam:flames:' + t, before = JSON.parse(localStorage.getItem(key) || 'null');
  const d = famDayFlame(t), fdOn = !!famFoodDay(t), now = {giga: d.giga, food: d.food, wk: famWeekDone(mon) >= famNeed(), fwk: fdOn && famFoodWeek(mon) >= FAM_FOOD_NEED};
  localStorage.setItem(key, JSON.stringify(now));
  if (before && now.giga && !before.giga) return dblShow();
  // En ouvrant l'appli un jour de double flamme : la carte s'allume quand on la voit.
  if (now.giga && !UI.dblSeen && UI.tab === 'today' && $('#dblCard')) {
    UI.dblSeen = true;
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); setTimeout(() => dblIgnite($('#dblCard')), 150); } }, {threshold: 0.6});
    io.observe($('#dblCard'));
  }
  if (!before) return;
  if (now.fwk && !before.fwk) { buzz([10, 40, 10]); toast(pickDay(FOOD_TXT)); return; }
  if (now.food && !before.food) { buzz([10, 40, 10]); toast(`Journée repas réussie : ${famFoodWeek(mon)}/${FAM_FOOD_NEED} cette semaine.`); return; }
  if (now.wk && !before.wk) { buzz([10, 40, 10]); toast(pickDay(WEEK_TXT)); }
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
  const agT = row.ag.filter(a => !a.done);
  if (agT.length) parts.push(`<div class="card"><div class="row sb"><div class="kick r" style="margin:0">${ic('cal')} Prévu aujourd'hui</div><button class="link sm" data-act="ag-add" data-k="${t}">${ic('plus')} Ajouter</button></div><div class="dc" style="display:flex;flex-direction:column;gap:6px;margin-top:10px">${agT.map(a => agPill(a, t, t)).join('')}</div></div>`);
  parts.push(flamesCard());
  parts.push(weekCard());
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

// ---------- Mon planning : ajouter ou enlever une activité ----------
// Une activité du planning (vélo, marche…) : on la touche pour la noter faite, l'enlever ce jour-là, ou arrêter chaque semaine.
const DAYS_P = ['lundis', 'mardis', 'mercredis', 'jeudis', 'vendredis', 'samedis', 'dimanches'];
const agWhen = a => a.rep ? 'Chaque ' + (a.days || []).slice().sort().map(d => DAYS[d]).join(', ') : 'Une fois';
const agPill = (a, k, t) => `<button class="pill ag ${k < t ? 'past' : ''}" data-act="ag" data-id="${a.id}" data-k="${k}"><span class="badge r">${ic(EXF[a.ex]?.act ? 'heart' : 'bolt')}</span><span class="lt"><b>${esc(a.n)}</b><small>${famDur(a.sec)}${a.rep ? ' · ' + esc(agWhen(a).toLowerCase()) : ''}${k < t ? ' · pas notée' : ''}</small></span>${ic('chevR')}</button>`;
function agLog(a, k) {
  const id = famId(), sec = Number(a.sec) || 1800;
  FS.put('log', id, {date: k, at: new Date().toTimeString().slice(0, 5), sid: 'act', name: a.n, v: 'full', min: Math.max(1, Math.round(sec / 60)), quick: true,
    items: [{ex: a.ex || 'a_marche', t: {sets: 1, reps: [sec, sec], rir: null}, sets: [{kg: 0, reps: sec, rir: null, done: true}]}], records: [], ton: 0});
}
ACT.ag = (t, e) => {
  e?.stopPropagation();
  const a0 = FS.get('agenda', t.dataset.id), k = t.dataset.k, tt = today(); if (!a0) return;
  const {id: _x, ...a} = a0;
  const full = {...a, id: t.dataset.id}, wd = DAYS[dow(k)];
  const o = sheet({title: esc(a.n), body: `<div class="agsum"><span>${ic('cal')}<b>${esc(dlong(k).replace(/^./, c => c.toUpperCase()))}</b></span><span>${ic('clock')}<b>${famDur(a.sec)}</b></span><span>${ic('spark')}<b>${esc(agWhen(a))}</b></span></div>
    <div class="agbtns">
      ${k <= tt ? `<button class="btn go" data-done>${ic('check')} C'est fait</button>` : ''}
      <button class="btn soft" data-one>${ic('close')} ${a.rep ? `Enlever seulement ${k === tt ? 'aujourd\'hui' : 'ce ' + wd}` : 'Enlever du planning'}</button>
      ${a.rep ? `<button class="btn ghost" data-all>${ic('trash')} Arrêter${(a.days || []).length > 1 ? ' les ' + esc(DAYS_P[dow(k)]) : ' chaque semaine'}</button>` : ''}
    </div>
    <p class="tiny muted">${a.rep ? 'Enlever un seul jour ne change pas les autres semaines.' : ''}</p>`});
  o.sh.addEventListener('click', ev => {
    if (ev.target.closest('[data-done]')) { agLog(full, k); o.close(); buzz([20, 40, 20]); toast(`${a.n} : c'est noté. Bravo !`); return; }
    if (ev.target.closest('[data-one]')) {
      const old = {...a};
      if (a.rep) FS.put('agenda', full.id, {...a, skip: [...new Set([...(a.skip || []), k])]}); else FS.del('agenda', full.id);
      o.close(); buzz(10); toastUndo(a.rep ? `Enlevé pour ${k === tt ? 'aujourd\'hui' : 'ce ' + wd}` : 'Enlevé du planning', () => FS.put('agenda', full.id, old)); return;
    }
    if (ev.target.closest('[data-all]')) {
      const old = {...a}, w = dow(k), days = (a.days || []).filter(d => d !== w), stop = dadd(k, -1);
      // Un seul jour dans la semaine : on arrête à partir de ce jour (le passé reste). Plusieurs : on retire juste ce jour-là.
      // Le passé ne bouge pas : l'ancienne règle s'arrête la veille ; s'il reste des jours, une nouvelle règle repart de ce jour.
      let nid = null;
      if (stop < (a.from || k)) FS.del('agenda', full.id); else FS.put('agenda', full.id, {...a, until: stop});
      if (days.length) { nid = famId(); FS.put('agenda', nid, {...a, days, from: k, until: a.until && a.until >= k ? a.until : undefined, skip: (a.skip || []).filter(x => x >= k), at: a.at}); }
      o.close(); buzz(12); toastUndo(days.length ? `Plus de ${a.n.toLowerCase()} le ${wd}` : `${a.n} : arrêté`, () => { if (nid) FS.del('agenda', nid); FS.put('agenda', full.id, old); });
    }
  });
};
// Le sport du questionnaire (boxe, foot…) : on peut le sauter un jour, ou retirer ce jour de la semaine.
ACT['sp-day'] = (t, e) => {
  e?.stopPropagation();
  const k = t.dataset.k, tt = today(), sp = prof().sport, wd = DAYS[dow(k)]; if (!sp?.kind) return;
  const o = sheet({title: esc(sportName(sp.kind)), body: `<div class="agsum"><span>${ic('cal')}<b>${esc(dlong(k).replace(/^./, c => c.toUpperCase()))}</b></span><span>${ic('spark')}<b>Chaque ${esc((sp.days || []).slice().sort().map(d => DAYS[d]).join(', '))}</b></span></div>
    <div class="agbtns">${k === tt ? `<button class="btn go" data-done>${ic('check')} C'est fait</button>` : ''}
    <button class="btn soft" data-one>${ic('close')} Pas ${k === tt ? 'aujourd\'hui' : 'ce ' + wd}</button>
    <button class="btn ghost" data-all>${ic('trash')} Plus le ${wd}</button></div>`});
  o.sh.addEventListener('click', ev => {
    if (ev.target.closest('[data-done]')) { o.close(); return ACT['sport-log'](); }
    if (ev.target.closest('[data-one]')) { FS.put('flag', 'spskip-' + k, {at: Date.now()}); o.close(); buzz(10); toastUndo(`${sportName(sp.kind)} enlevé pour ${k === tt ? 'aujourd\'hui' : 'ce ' + wd}`, () => FS.del('flag', 'spskip-' + k)); return; }
    if (ev.target.closest('[data-all]')) { const p = prof(), old = p.sport; FS.put('profile', 'main', {...p, sport: {...old, days: (old.days || []).filter(d => d !== dow(k))}}); o.close(); buzz(12); toastUndo(`Plus de ${sportName(sp.kind).toLowerCase()} le ${wd}`, () => FS.put('profile', 'main', {...prof(), sport: old})); }
  });
};
// Le bouton + d'un jour : quelque chose de rapide. Les activités par onglets (favoris en haut, avec l'étoile),
// une durée pour le cardio ; la muscu ouvre une séance du programme ou un exercice rapide (séries, répétitions, charge).
const famActFav = () => { const d = SRC.get('flag', 'actfav'); return d?.ids || ['muscu']; };
const actUi = id => { const u0 = FAM_ACT_UI[id] || ['cardio', '❤️']; return {id, cat: u0[0], emo: u0[1], n: u0[2] || EXF[id]?.n || id, sub: u0[3] || ''}; };
const FAM_ACT_ALL = () => ['muscu', 'abdos', ...FAM_ACT.map(r => r[0])].map(actUi);
const QX_G = [['legs', 'Jambes', ['squat', 'hinge', 'lunge', 'glute', 'calf']], ['up', 'Haut du corps', ['hpush', 'vpush', 'hpull', 'vpull', 'delts', 'arms']], ['core', 'Abdos', ['core', 'neck', 'carry']]];
ACT['ag-add'] = (t, e) => {
  e?.stopPropagation();
  const k0 = t.dataset.k || today(), tt = today(), prog = progOf(), wd = k0 === tt ? 'aujourd\'hui' : 'ce ' + DAYS[dow(k0)];
  let cat = 'all', pick = null, sec = 1800, du = 'min', rep = false, days = [dow(k0)], grp = 'legs', qx = null, qs = 3, qr = 10, qkg = '';
  const star = id => `<button class="astar ${famActFav().includes(id) ? 'on' : ''}" data-star="${id}" aria-label="Favori">${ic('star')}</button>`;
  const listHtml = () => {
    const F = famActFav(), L = FAM_ACT_ALL().filter(a => cat === 'all' || a.cat === cat).sort((a, b) => (F.includes(b.id) ? 1 : 0) - (F.includes(a.id) ? 1 : 0));
    return L.map((a, i) => `<div class="li arow" style="animation-delay:${Math.min(i, 12) * 22}ms"><button class="apick" data-ap="${a.id}"><span class="aemo">${a.emo}</span><span class="lt"><b>${esc(a.n)}</b>${a.sub ? `<small>${esc(a.sub)}</small>` : ''}</span></button>${star(a.id)}</div>`).join('');
  };
  const sessRows = () => { const S = [...(prog?.sessions || []), ...famMine()]; return S.map(s => `<button class="li" data-place="${s.id}"><span class="badge ${s.mine ? 'f' : 't'}">${esc(s.mine ? '★' : s.id)}</span><span class="lt"><b>${esc(s.name)}</b><small>${esc(s.sub || '')}</small></span>${ic('plus')}</button>`).join(''); };
  const qxHtml = () => {
    const x = EXF[qx], sx = x.unit === 's';
    return `<div class="pickd"><span class="aemo sm">🏋️</span><b>${esc(x.n)}</b><button class="iconbtn sm" data-act="exinfo" data-ex="${x.id}" aria-label="Voir la fiche">${ic('info')}</button></div>
      <div class="qxs"><span class="stp"><button data-qx="s" data-d="-1" aria-label="Moins">${ic('minus')}</button><i>${qs}${NB}${qs > 1 ? 'séries' : 'série'}</i><button data-qx="s" data-d="1" aria-label="Plus">${ic('plus')}</button></span>
      <span class="stp"><button data-qx="r" data-d="-1" aria-label="Moins">${ic('minus')}</button><i>${sx ? famDur(qr) : qr + NB + 'rép.'}</i><button data-qx="r" data-d="1" aria-label="Plus">${ic('plus')}</button></span></div>
      ${sx || x.eq.every(q => q === 'pdc') ? '' : `<div class="field" style="margin-top:12px"><label for="qkg">Charge (facultatif)</label><span class="durf"><input class="inp" id="qkg" inputmode="decimal" placeholder="kg" value="${esc(qkg)}"><span class="unit">kg</span></span></div>`}`;
  };
  const body = () => {
    if (!pick) return `<div class="ctabs" id="acat">${FAM_CATS.map(([c, l]) => `<button class="${c === cat ? 'on' : ''}" data-cat="${c}">${l}</button>`).join('')}</div><div class="list pkl" id="al">${listHtml()}</div>`;
    if (pick.id === 'muscu' || pick.id === 'abdos') {
      if (qx) return qxHtml();
      const canP = k0 >= tt && (prog?.sessions?.length || famMine().length) && pick.id === 'muscu';
      const ex = FAM_EX.map(r => EXF[r[0]]).filter(x => QX_G.find(g => g[0] === grp)[2].includes(x.pat));
      return `${canP ? `<p class="kick">Une séance de mon programme</p><div class="list">${sessRows()}</div>` : ''}
        ${k0 <= tt ? `<p class="kick" style="margin-top:${canP ? 16 : 0}px">Un exercice rapide</p><div class="ctabs" id="qg">${QX_G.map(g => `<button class="${g[0] === grp ? 'on' : ''}" data-g="${g[0]}">${g[1]}</button>`).join('')}</div><div class="list pkl">${ex.map(x => exRow(x, 'data-qp')).join('')}</div>` : canP ? '' : '<p class="small muted">Pour prévoir de la muscu, fais glisser une séance de ton programme sur ce jour.</p>'}`;
    }
    return `<div class="pickd"><span class="aemo sm">${actUi(pick.id).emo}</span><b>${esc(pick.n)}</b></div>
      <p class="kick" style="margin-top:14px">Combien de temps ?</p>${durField(sec, du, '')}
      <div class="sg" id="aq" style="margin-top:8px">${[[900, '15 min'], [1800, '30 min'], [2700, '45 min'], [3600, '1 h'], [5400, '1 h 30']].map(([v, l]) => `<button class="${v === sec ? 'on' : ''}" data-q="${v}">${l}</button>`).join('')}</div>
      <p class="kick" style="margin-top:14px">Quand ?</p>
      <div class="sg" id="arep"><button class="${rep ? '' : 'on'}" data-rep="0">Seulement ${wd}</button><button class="${rep ? 'on' : ''}" data-rep="1">Toutes les semaines</button></div>
      <div class="agdays ${rep ? 'on' : ''}" id="awd">${DAYS_S.map((d, i) => `<button class="${days.includes(i) ? 'on' : ''}" data-wd="${i}" aria-label="${DAYS[i]}">${d}</button>`).join('')}</div>`;
  };
  const title = () => pick ? esc(pick.n) : `Ajouter · ${esc(k0 === tt ? 'aujourd\'hui' : dlong(k0))}`;
  const foot = () => !pick ? '' : (pick.id === 'muscu' || pick.id === 'abdos') ? (qx ? '<button class="btn go" data-ok>C\'est fait</button>' : '') : '<button class="btn go" data-ok>Ajouter au planning</button>';
  const o = sheet({title: title(), cls: 'tall', body: body(), foot: '<div id="afoot"></div>'});
  const re = (fwd) => {
    o.sh.querySelector('.sh-h h2').innerHTML = title(); o.sh.querySelector('#afoot').innerHTML = foot();
    const b = o.sh.querySelector('.sh-b'); b.innerHTML = body(); b.scrollTop = 0;
    b.classList.remove('slin', 'slback'); void b.offsetWidth; b.classList.add(fwd === false ? 'slback' : 'slin');
    const ok = o.sh.querySelector('[data-ok]'); if (ok && pick?.id?.startsWith('a_')) ok.disabled = !(sec > 0) || (rep && !days.length);
  };
  // La croix revient d'un cran (l'exercice, puis la liste des activités) ; sur la liste, elle ferme.
  o.sh.querySelector('[data-x]').onclick = () => { if (qx) { qx = null; buzz(5); return re(false); } if (pick) { pick = null; buzz(5); return re(false); } o.close(); };
  o.sh.addEventListener('input', ev => {
    if (ev.target.matches('[data-dv]')) { const v = durSec(ev.target.value, du); sec = v; const ok = o.sh.querySelector('[data-ok]'); if (ok) ok.disabled = !(v > 0) || (rep && !days.length); $$('#aq button', o.sh).forEach(c => c.classList.toggle('on', Number(c.dataset.q) === v)); }
    if (ev.target.id === 'qkg') qkg = ev.target.value;
  });
  o.sh.addEventListener('click', ev => {
    if (ev.target.closest('[data-act]')) return;
    const st = ev.target.closest('[data-star]');
    if (st) { const id = st.dataset.star, F = famActFav(), on = !F.includes(id); FS.put('flag', 'actfav', {ids: on ? [id, ...F] : F.filter(x => x !== id), at: Date.now()}); st.classList.toggle('on', on); st.classList.remove('pop'); void st.offsetWidth; st.classList.add('pop'); buzz(8); return; }
    const c = ev.target.closest('[data-cat]'); if (c) { cat = c.dataset.cat; $$('#acat button', o.sh).forEach(x => x.classList.toggle('on', x === c)); o.sh.querySelector('#al').innerHTML = listHtml(); buzz(4); return; }
    const p = ev.target.closest('[data-ap]'); if (p) { const id = p.dataset.ap; pick = id.startsWith('a_') ? EXF[id] : {id, n: actUi(id).n}; grp = id === 'abdos' ? 'core' : 'legs'; buzz(8); return re(); }
    const pl = ev.target.closest('[data-place]'); if (pl) { const sid = pl.dataset.place, S = famSess(sid); famPlace(sid, k0); o.close(); buzz([12, 30, 12]); toast(`${S?.name || 'Séance'} : ${wd}`); return; }
    const g = ev.target.closest('[data-g]'); if (g) { grp = g.dataset.g; buzz(4); return re(); }
    const qp = ev.target.closest('[data-qp]'); if (qp) { qx = qp.dataset.qp; const x = EXF[qx]; qr = x.unit === 's' ? 30 : 10; qs = 3; qkg = ''; buzz(8); return re(); }
    const qb = ev.target.closest('[data-qx]');
    if (qb) { const d = Number(qb.dataset.d), sx = EXF[qx].unit === 's'; if (qb.dataset.qx === 's') qs = clamp(qs + d, 1, 10); else qr = clamp(qr + d * (sx ? 5 : 1), sx ? 5 : 1, sx ? 600 : 100); buzz(4); const k = o.sh.querySelector('#qkg')?.value; if (k != null) qkg = k; o.sh.querySelector('.sh-b').innerHTML = body(); return; }
    const d = ev.target.closest('[data-du]'); if (d) { du = d.dataset.du; const v = durSec(o.sh.querySelector('[data-dv]').value, du); if (v > 0) sec = v; buzz(5); return re(); }
    const qq = ev.target.closest('[data-q]'); if (qq) { sec = Number(qq.dataset.q); du = durBest(sec); buzz(5); return re(); }
    const r = ev.target.closest('[data-rep]'); if (r) { rep = r.dataset.rep === '1'; buzz(5); $$('#arep button', o.sh).forEach(x => x.classList.toggle('on', x === r)); o.sh.querySelector('#awd').classList.toggle('on', rep); const ok = o.sh.querySelector('[data-ok]'); if (ok) ok.disabled = !(sec > 0) || (rep && !days.length); return; }
    const w = ev.target.closest('[data-wd]'); if (w) { const i = Number(w.dataset.wd); days = days.includes(i) ? days.filter(x => x !== i) : [...days, i].sort(); w.classList.toggle('on', days.includes(i)); buzz(5); const ok = o.sh.querySelector('[data-ok]'); if (ok) ok.disabled = !(sec > 0) || (rep && !days.length); return; }
    if (!ev.target.closest('[data-ok]')) return;
    if (qx) {
      const x = EXF[qx], kg = Number(String(qkg).replace(',', '.')) || 0, id = famId(), sets = [...Array(qs)].map(() => ({kg, reps: qr, rir: null, done: true}));
      FS.put('log', id, {date: k0, at: new Date().toTimeString().slice(0, 5), sid: 'ex', name: x.n, v: 'full', min: Math.max(2, Math.round(qs * ((x.unit === 's' ? qr : qr * 4) + 75) / 60)), quick: true,
        items: [{ex: qx, t: {sets: qs, reps: [qr, qr], rir: null}, sets}], records: [], ton: kg * qr * qs});
      o.close(); buzz([20, 40, 20]); toast(`${x.n} : c'est noté. Bravo !`); return;
    }
    if (!pick || !(sec > 0) || (rep && !days.length)) return;
    FS.put('agenda', famId(), rep ? {n: pick.n, ex: pick.id || '', sec, rep: true, days, from: k0, skip: [], at: Date.now()} : {n: pick.n, ex: pick.id || '', sec, rep: false, date: k0, at: Date.now()});
    o.close(); buzz([12, 30, 12]);
    toast(rep ? `${pick.n} : chaque ${days.map(d2 => DAYS[d2]).join(', ')}` : `${pick.n} ajouté ${wd}`);
  });
};
// ---------- Glisser une séance sur un jour (au doigt ou à la souris) ----------
// On attrape la poignée ⠿ ; les jours où on peut la poser s'allument ; on lâche sur un jour.
const DRG = {};
document.addEventListener('pointerdown', e => {
  const g = e.target.closest?.('.grip[data-drag]'); if (!g) return;
  e.preventDefault(); Object.assign(DRG, {g, on: false, id: g.dataset.drag, from: g.dataset.from || null, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, pid: e.pointerId});
  try { g.setPointerCapture(e.pointerId); } catch (x) {}
});
document.addEventListener('pointermove', e => {
  if (!DRG.g || e.pointerId !== DRG.pid) return;
  DRG.x = e.clientX; DRG.y = e.clientY;
  if (!DRG.on) { if (Math.hypot(DRG.x - DRG.x0, DRG.y - DRG.y0) < 6) return; dragStart(); }
  e.preventDefault();
}, {passive: false});
document.addEventListener('pointerup', e => { if (DRG.g && e.pointerId === DRG.pid) dragEnd(true); });
document.addEventListener('pointercancel', () => { if (DRG.g) dragEnd(false); });
// Toucher la poignée sans glisser : dans le planning, on choisit le jour dans une liste ; dans le programme, un rappel du geste.
document.addEventListener('click', e => { const g = e.target.closest?.('.grip'); if (!g) return; e.stopPropagation(); e.preventDefault(); if (!DRG.moved && !(typeof TU !== 'undefined' && TU)) { if (g.dataset.from) ACT.move({dataset: {k: g.dataset.from}}, e); else toast('Garde le doigt sur ⠿ et fais glisser sur un jour.'); } DRG.moved = false; }, true);
function dragStart() {
  DRG.on = true; DRG.moved = true; buzz(10);
  const src = DRG.g.closest('.prow, .pill'), r = src.getBoundingClientRect(), S = famSess(DRG.id);
  const gh = el('div', 'dghost'); gh.innerHTML = `<span class="badge ${S?.mine ? 'f' : 't'}">${esc(S?.mine ? '★' : S?.id || '')}</span><b>${esc(S?.name || 'Séance')}</b>`;
  gh.style.width = Math.min(r.width, 280) + 'px'; document.body.append(gh); DRG.gh = gh; DRG.ox = Math.min(40, r.width / 2); DRG.oy = 24;
  src.classList.add('dsrc'); DRG.src = src; document.body.classList.add('dragging');
  const tt = today(); $$('.dayrow[data-k]').forEach(d => d.classList.toggle('dz', d.dataset.k >= tt && d.dataset.k !== DRG.from));
  const tick = () => {
    if (!DRG.on) return;
    DRG.gh.style.transform = `translate3d(${DRG.x - DRG.ox}px,${DRG.y - DRG.oy}px,0) rotate(-2deg) scale(1.04)`;
    if (DRG.y < 110) window.scrollBy(0, -Math.ceil((110 - DRG.y) / 8)); else if (DRG.y > innerHeight - 130) window.scrollBy(0, Math.ceil((DRG.y - innerHeight + 130) / 8));
    const t0 = document.elementFromPoint(DRG.x, DRG.y)?.closest('.dayrow.dz');
    if (t0 !== DRG.over) { DRG.over?.classList.remove('over'); DRG.over = t0; if (t0) { t0.classList.add('over'); buzz(4); } }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
function dragEnd(drop) {
  const was = DRG.on, to = drop && was && DRG.over?.dataset.k; DRG.on = false;
  DRG.over?.classList.remove('over'); $$('.dayrow.dz').forEach(d => d.classList.remove('dz')); document.body.classList.remove('dragging'); DRG.src?.classList.remove('dsrc');
  const gh = DRG.gh; if (gh) { gh.classList.add('out'); setTimeout(() => gh.remove(), 220); }
  const id = DRG.id, from = DRG.from; Object.assign(DRG, {g: null, gh: null, src: null, over: null});
  if (to && to !== from) { const S = famSess(id); famPlace(id, to, from); buzz([12, 30, 12]); toast(`${S?.name || 'Séance'} : ${DAYS[dow(to)]} ${dparse(to).getDate()}`); }
  setTimeout(() => { DRG.moved = false; }, 60);
}

// ---------- Séances ----------
function tTrain() {
  const prog = progOf(), t = today(), mon = dadd(monday(t), UI.weekOff * 7), wk = famWeek(prog);
  let plan = famWeekPlan(mon);
  if (UI.weekOff > 0) { const cur = famWeekPlan().filter(r => r.sess).length * UI.weekOff; plan = plan.map(r => r.sess && !r.pinned && prog ? {...r, sess: prog.sessions[(prog.sessions.indexOf(r.sess) + cur) % prog.sessions.length]} : r); }
  const sp = prof().sport?.kind, parts = [], mine = famMine();
  // Mon programme, en haut : ses séances (et celles que la personne a créées, en couleur), à glisser sur un jour.
  if (prog || mine.length) parts.push(`<div class="sec"><h2>Mon programme</h2>${prog?.by === 'coach' ? '<span class="tag g">Préparé par Oscar</span>' : ''}</div>
    <div class="card progc">${prog ? `<div class="kick t">${esc(prog.name)} · semaine ${wk.n} sur 4${wk.deload ? ' · allégée' : ''}</div>` : ''}
    <div class="list" style="margin-top:4px">${[...(prog?.sessions || []), ...mine].map(s => `<div class="li prow ${s.mine ? 'mine' : ''}" data-act="sess" data-id="${s.id}" role="button" tabindex="0"><span class="badge ${s.mine ? 'f' : 't'}">${esc(s.mine ? '★' : s.id)}</span><span class="lt"><b>${esc(s.name)}</b><small>${s.mine ? 'Ma séance · ' : esc(s.sub || '') + ' · '}${plural(s.items.length, 'exercice', 'exercices')} · ${u(famVerMin(s, 'full', s.mine ? famWeekFor(s) : wk), 'min')}</small></span><span class="grip" data-drag="${s.id}" aria-label="Glisser sur un jour">⠿</span></div>`).join('')}</div>
    <p class="tiny muted" style="margin-top:8px">Garde le doigt sur ⠿ et fais glisser une séance sur un jour.</p></div>`);
  parts.push(`<div class="card"><div class="row sb"><button class="iconbtn" data-act="wk\" data-d="-1" aria-label="Semaine d'avant">${ic('chevL')}</button><div style="text-align:center"><div class="kick" style="justify-content:center;margin:0">${UI.weekOff === 0 ? 'Cette semaine' : UI.weekOff === 1 ? 'Semaine prochaine' : UI.weekOff === -1 ? 'Semaine dernière' : 'Semaine'}</div><b>${dshort(mon)} – ${dshort(dadd(mon, 6))}</b></div><button class="iconbtn" data-act="wk" data-d="1" aria-label="Semaine d'après" ${UI.weekOff >= 3 ? 'disabled style="opacity:.3"' : ''}>${ic('chevR')}</button></div>
    ${UI.weekOff >= 0 ? `<p class="tiny muted aghint">${ic('plus')} Touche + pour noter quelque chose de rapide : vélo, marche, un exercice…</p>` : ''}
    <div style="margin-top:6px">${plan.map(r => {
      const items = [];
      for (const l of r.logs) items.push(`<button class="pill done" data-act="log" data-id="${l.id}"><span class="badge t" style="width:32px;height:32px;border-radius:10px;display:grid;place-items:center;background:var(--t);color:#fff">${ic('check')}</span><span class="lt"><b>${esc(l.name)}</b><small>${u(l.min || 0, 'min')}${l.sid === 'act' ? '' : ' · ' + plural(famSetsDone(l), 'série', 'séries')}${l.v && l.v !== 'full' ? ' · ' + FAM_VER[l.v].toLowerCase() : ''}</small></span>${ic('chevR')}</button>`);
      if (r.state === 'missed') items.push(`<div class="pill miss"><span class="lt"><b>Séance pas faite</b><small>Pas grave : la suivante t'attend.</small></span>${r.k >= dadd(t, -3) ? `<button class="btn sm soft" data-act="move" data-k="${r.k}">Déplacer</button>` : ''}</div>`);
      if (r.state === 'today' || r.state === 'next') items.push(`<div class="pill ${r.sess.mine ? 'mine' : ''}" data-act="sess" data-id="${r.sess.id}" role="button" tabindex="0"><span class="lt"><b>${esc(r.sess.name)}</b><small>${esc(r.sess.mine ? 'Ma séance' : r.sess.sub || '')}</small></span>${r.k >= t ? `<span class="grip" data-drag="${r.sess.id}" data-from="${r.k}" role="button" aria-label="Changer de jour">⠿</span>` : `<button class="btn sm soft" data-act="move" data-k="${r.k}">Déplacer</button>`}</div>`);
      if (sp && (r.sportPlanned || r.sport.length)) items.push(r.sport.length ? `<div class="pill sp"><span class="lt"><b>${esc(sportName(sp))}</b><small>Faite · ${u(r.sport[0].min, 'min')}</small></span></div>`
        : `<button class="pill sp" data-act="sp-day" data-k="${r.k}"><span class="lt"><b>${esc(sportName(sp))}</b><small>${r.k < t ? 'Pas notée' : 'Prévue'}</small></span>${ic('chevR')}</button>`);
      for (const a of r.ag) if (!a.done) items.push(agPill(a, r.k, t));
      if (r.mob) items.push(`<div class="pill mb"><span class="lt"><b>Mobilité</b><small>${esc((FAM_MOB.find(m => m.id === r.mob.id) || {}).n || '')}</small></span></div>`);
      return `<div class="dayrow ${r.k === t ? 'today' : ''}" data-k="${r.k}"><div class="dn"><small>${DAYS_S[dow(r.k)]}</small><b>${dparse(r.k).getDate()}</b></div><div class="dc">${items.join('') || '<span class="rest-day">Repos</span>'}</div>${r.k >= t ? `<button class="agadd" data-act="ag-add" data-k="${r.k}" aria-label="Ajouter le ${esc(dlong(r.k))}">${ic('plus')}</button>` : ''}</div>`;
    }).join('')}</div></div>`);
  parts.push(`<button class="btn soft wide" data-act="my-new" style="margin-top:12px;width:100%">${ic('plus')} Créer une séance</button>`);
  const L = famLogs().reverse();
  parts.push(`<div class="sec"><h2>Historique</h2></div><div class="card">${L.length ? `<div class="list">${L.slice(0, UI.histAll ? 200 : 6).map(l => `<button class="li" data-act="log" data-id="${l.id}"><span class="badge">${dparse(l.date).getDate()}</span><span class="lt"><b>${esc(l.name)}</b><small>${esc(drel(l.date))} · ${u(l.min || 0, 'min')}${l.sid === 'act' ? '' : ' · ' + plural(famSetsDone(l), 'série', 'séries')}</small></span>${ic('chevR')}</button>`).join('')}</div>${L.length > 6 && !UI.histAll ? '<button class="link" data-act="hist-all">Tout voir</button>' : ''}` : `<div class="empty">${ic('dumb')}<p>Tes séances faites apparaîtront ici.</p></div>`}</div>`);
  return ['Séances', parts.join('')];
}
ACT.wk = t => { UI.weekOff = clamp(UI.weekOff + Number(t.dataset.d), -12, 3); renderTab(false); };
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
    famPlace(famWeekPlan(mon).find(r => r.k === from)?.sess?.id || famPlanSess(mon)[from] || null, to, from);
    if (from < tt) FS.put('flag', 'missed-' + from, {at: Date.now()});
    o.close(); buzz(10); toast('Séance déplacée à ' + drel(to));
  };
  o.sh.querySelector('[data-skipday]')?.addEventListener('click', () => { famUnplace(from); if (from < tt) FS.put('flag', 'missed-' + from, {at: Date.now()}); o.close(); toast('C\'est noté.'); });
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
      <details class="card wuc" style="padding:14px 16px;box-shadow:none;background:var(--card2)"><summary style="font-weight:650;cursor:pointer">Échauffement · ${u(UI.ver === 'express' ? 3 : 5, 'min')} <small class="muted">· touche un mouvement pour le voir</small></summary>${warmList(s.items, UI.ver === 'express' ? 4 : 6)}</details>
      <div class="list exl" id="exl">${items.map((x, i) => { const e = EXF[x.ex]; return `<button class="li" data-act="exinfo" data-ex="${e.id}"><span class="badge t">${i + 1}</span><span class="lt"><b>${esc(e.n)}</b><small>${esc(tgtTxt(x.t, e))}</small></span>${ic('info')}</button>`; }).join('')}</div>`;
  };
  const o = sheet({title: esc(s.name), body: body(), foot: `<button class="btn go" data-act="start" data-id="${s.id}">${ic('play', 'fill')} Commencer</button>${s.mine ? `<button class="btn ghost" data-act="my-edit" data-id="${s.id}">${ic('edit')} Modifier</button>` : ''}`});
  o.rebody = () => { o.sh.querySelector('.sh-b').innerHTML = body(); segInit(o.sh); };
  segInit(o.sh); UI.sessSheet = o;
  typeof tutoEv === 'function' && tutoEv('open-sess');
};
ACT['ver-sh'] = t => { UI.ver = t.dataset.v; segMove(t); buzz(5); setTimeout(() => UI.sessSheet?.rebody?.(), 380); if ($('#todayCard')) renderTab(false); typeof tutoEv === 'function' && tutoEv('ver'); };
// L'échauffement : chaque mouvement se touche pour voir comment le faire (et la vidéo d'un exercice proche).
const warmList = (items, n = 6) => `<div class="list warmup">${famWarm(items, n).map((w, i) => `<button class="li wu" data-act="wuinfo" data-w="${w.id}" data-ex="${esc(w.ex || '')}" data-n="${esc(w.n)}" style="animation-delay:${i * 40}ms"><span class="aemo sm">${w.ic}</span><span class="lt"><b>${esc(w.n)}</b><small>${esc(w.d)}</small></span>${ic('info')}</button>`).join('')}</div>`;
ACT.wuinfo = t => {
  const w = FAM_WU[t.dataset.w]; if (!w) return; const e = t.dataset.ex && EXF[t.dataset.ex];
  sheet({title: esc(t.dataset.n || w.n), body: `<p class="kick">${esc(w.d)}</p>${e ? vidHtml(e) : ''}<ol class="wsteps">${w.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>${e && t.dataset.w !== 'light' ? `<p class="tiny muted">La vidéo montre l'exercice « ${esc(e.n)} » : ici, fais-le plus doucement, sans charge.</p>` : ''}`});
};
function tgtTxt(t, e) {
  if (e.act) return famDur(t.reps[0]) + (t.sets > 1 ? ' · ' + t.sets + ' fois' : '');
  const r =t.reps[0] === t.reps[1] ? String(t.reps[0]) : t.reps[0] + '-' + t.reps[1];
  const unit = e.unit === 's' ? NB + 's' : '';
  return `${t.sets}${NB}×${NB}${r}${unit}${t.rir != null ? ' · ' + (t.rir === 0 ? 'jusqu\'à l\'échec' : t.rir + NB + 'en réserve') : ''}${t.fail ? ' · dernière à l\'échec' : ''} · repos ${t.rest >= 60 ? (t.rest % 60 ? Math.floor(t.rest / 60) + NB + 'min' + NB + (t.rest % 60) : t.rest / 60 + NB + 'min') : t.rest + NB + 's'}`;
}
// La fiche d'un exercice : la vidéo libre (ou celle d'un expert), le lien YouTube, puis les conseils point par point.
function vidHtml(e) {
  const v = typeof famVid === 'function' ? famVid(e.id) : null;
  if (!v) return '';
  const play = `<span class="vplay">${ic('play', 'fill')}</span>`;
  if (v.k === 'clip') return `<figure class="vbox on"><video src="${v.src}" muted loop autoplay playsinline preload="metadata" aria-label="Le mouvement en vidéo" onerror="this.closest('figure').remove()"></video></figure><p class="vcred">Vidéo libre · ${esc(v.by)}</p>`;
  if (v.k === 'free') return `<figure class="vbox" data-act="vplay" data-src="${esc(v.src)}" role="button" tabindex="0" aria-label="Voir le mouvement en vidéo">${v.poster ? `<img src="${esc(v.poster)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}${play}<span class="vlab">Voir le mouvement</span></figure>
    <p class="vcred">${v.note ? esc(v.note) + ' · ' : ''}Vidéo libre : ${esc(v.by)} · <a href="${esc(v.page)}" target="_blank" rel="noopener">${esc(v.lic)}</a></p>`;
  return `<figure class="vbox" data-act="vplay" data-yt="${esc(v.yt)}" role="button" tabindex="0" aria-label="Voir le mouvement en vidéo"><img src="https://i.ytimg.com/vi/${esc(v.yt)}/hqdefault.jpg" alt="" loading="lazy" referrerpolicy="no-referrer">${play}<span class="vlab">Voir la vidéo</span></figure><p class="vcred">Vidéo d'un expert sur YouTube (en anglais : regarde surtout le geste).</p>`;
}
ACT.vplay = t => {
  if (t.classList.contains('on')) { const v = t.querySelector('video'); if (v) v.paused ? v.play() : v.pause(); return; }
  t.classList.add('on'); buzz(6);
  if (t.dataset.yt) t.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(t.dataset.yt)}?autoplay=1&mute=1&playsinline=1&rel=0&modestbranding=1" title="Vidéo de l'exercice" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
  else {
    const v = el('video'); Object.assign(v, {src: t.dataset.src, muted: true, loop: true, autoplay: true, playsInline: true, preload: 'auto'});
    v.setAttribute('playsinline', ''); v.setAttribute('aria-label', 'Le mouvement en vidéo');
    v.onerror = () => { t.classList.remove('on'); t.innerHTML = '<span class="vlab">Vidéo indisponible pour le moment</span>'; };
    t.append(v); t.classList.add('load'); v.addEventListener('playing', () => t.classList.remove('load'), {once: true}); v.play?.().catch(() => {});
  }
};
const TIP_H = [['Se placer', 'pin'], ['Le mouvement', 'arrow'], ['Respirer', 'wind'], ['Sécurité', 'shield'], ['À éviter', 'close']];
function tipsHtml(e) {
  const T = e.act ? FAM_TIPS_ACT : (typeof FAM_TIPS !== 'undefined' && FAM_TIPS[e.id]);
  if (!T) return FAM_SHEET[e.id] ? `<dl class="exsheet">${['Se placer', 'Faire le mouvement', 'Respirer', 'Sécurité'].map((h, i) => `<dt>${h}</dt><dd>${esc(FAM_SHEET[e.id][i])}</dd>`).join('')}</dl>` : `<ol class="steps">${e.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>`;
  return `<div class="tips">${TIP_H.map(([h, icn], i) => { const L = [].concat(T[i] || []); return L.length ? `<section class="tip t${i}" style="animation-delay:${80 + i * 60}ms"><h4>${ic(icn)}${h}</h4><ul>${L.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>` : ''; }).join('')}</div>`;
}
ACT.exinfo = t => {
  const e = EXF[t.dataset.ex]; if (!e) return;
  sheet({title: esc(e.n), body: `<p class="small muted" style="margin-top:-8px">${esc(e.g)}${e.unit === 'pdc' ? ' · poids du corps' : ''}</p>
    ${vidHtml(e)}
    <a class="ytlink" href="${esc(famYtUrl(e.id, e.n))}" target="_blank" rel="noopener">${ic('play', 'fill')}<span><b>${FAM_YT[e.id] ? 'Une vidéo plus complète sur YouTube' : 'Chercher des vidéos sur YouTube'}</b><small>S'ouvre dans YouTube</small></span>${ic('chevR')}</a>
    <p class="cue">${esc(e.cue)}</p>${tipsHtml(e)}
    ${e.alt.length ? `<p class="kick" style="margin-top:6px">Peut se remplacer par</p><div class="list">${e.alt.map(id => EXF[id]).filter(Boolean).map(a => `<button class="li" data-act="exinfo" data-ex="${a.id}"><span class="lt"><b>${esc(a.n)}</b><small>${esc(a.g)}</small></span>${ic('info')}</button>`).join('')}</div>` : ''}`});
};
ACT.log = t => {
  const l = FS.get('log', t.dataset.id); if (!l) return;
  sheet({title: esc(l.name), body: `<p class="muted" style="margin-top:-6px">${esc(dlong(l.date))} · ${u(l.min || 0, 'min')}${l.v && l.v !== 'full' ? ' · version ' + FAM_VER[l.v].toLowerCase() : ''}${l.rpe ? ' · effort ' + l.rpe + '/10' : ''}</p>
    ${(l.items || []).map(x => { const e = EXF[x.ex] || {n: x.ex, unit: 'kg'}; const S = (x.sets || []).filter(s => s.done); return `<div class="card" style="box-shadow:none;background:var(--card2);padding:14px"><b>${esc(e.n)}</b>${S.length ? `<table class="sets-t"><thead><tr><th>Série</th>${e.unit === 'kg' ? '<th>Charge</th>' : ''}<th>${e.unit === 's' ? 'Durée' : 'Rép.'}</th><th>Réserve</th></tr></thead><tbody>${S.map((s, i) => `<tr><td>${i + 1}</td>${e.unit === 'kg' ? `<td>${Number(s.kg) ? fkg(s.kg) + NB + 'kg' : '–'}</td>` : ''}<td>${e.act ? famDur(s.reps) : (s.reps || 0) + (e.unit === 's' ? NB + 's' : '')}</td><td>${s.rir != null ? s.rir : '–'}</td></tr>`).join('')}</tbody></table>` : '<p class="small muted" style="margin-top:6px">Pas fait</p>'}</div>`; }).join('')}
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
// La règle de la main, avec le poids que ça représente (à peu près, pour un adulte).
const HAND = [['🖐', 'Protéines', '1 paume', '≈ 100 à 120 g de viande ou poisson cuit, 2 œufs ou 150 g de tofu'], ['✊', 'Légumes', '1 poing', '≈ 150 g'], ['🤲', 'Féculents', '1 main en coupe', '≈ 100 à 150 g cuits (riz, pâtes) ou 1 tranche de pain'], ['👍', 'Matières grasses', '1 pouce', '≈ 10 g : 1 c. à soupe d\'huile ou une noisette de beurre']];
const handHtml = () => `<div class="hand">${HAND.map(([e, n, q, g]) => `<div><b>${e}</b>${n}<br><span style="color:var(--ink)">${q}</span><small class="hg">${g}</small></div>`).join('')}</div>`;
const FOOD_TIPS = ['Des protéines à chaque repas (25 à 30' + NB + 'g) aident à garder le muscle, surtout après 40 ans.', 'Après la séance, un vrai repas dans les 2 heures suffit : pas besoin de shaker.', 'Calcium : 2 à 3 laitages par jour, ou une eau riche en calcium. Bon pour les os.', 'Un grand verre d\'eau au réveil : c\'est le plus facile à prendre.', 'Légumes au moins à 2 repas : fibres, vitamines, et ça cale.', 'Le soir, des protéines « lentes » (fromage blanc, skyr) aident la récupération de la nuit.'];
const macTxt = a => `${fbig(a.k)}${NB}kcal · P${NB}${a.p} · G${NB}${a.c} · L${NB}${a.f}`;
function foodMini() {
  const k = today(), P = famProt(), kc = famKcal(prof(), k), d = famDayEat(k), w = (FS.get('meals', k) || {}).water || 0;
  return `<div class="card tap" data-act="tab" data-tab="food"><div class="kick f">${ic('bowl')} Repas du jour</div>
    <div class="row sb"><div><b class="num">${P ? u(d.p, 'g') + ' / ' + u(P.min, 'g') : u(d.p, 'g')}</b> <span class="small muted">de protéines</span>${kc ? `<br><b class="num">${fbig(d.k)} / ${fbig(kc.tgt)}</b> <span class="small muted">kcal</span>` : ''}</div><span class="small muted">${ic('drop')} ${w}/8</span></div>
    ${P ? protBar(d.p, P) : ''}</div>`;
}
// Une barre avec 2 repères : le minimum (son chiffre juste sous le trait) et l'optimal (à droite).
function rangeBar(v, min, opt, optLab, cls = '') {
  const mx = opt * 1.1 || 1, pc = x => Math.min(100, Math.round(100 * x / mx)), m = pc(min), L = m < 42;
  return `<div class="pbar ${cls} ${v >= opt ? 'top' : v >= min ? 'ok' : ''}"><i style="width:${pc(v)}%"></i><em style="left:${m}%"></em><em class="g" style="left:${pc(opt)}%"></em></div>
    <div class="pleg"><span class="pmin ${L ? 'l' : ''}" style="left:${m}%">Minimum ${u(min, 'g')}</span><span class="popt">${optLab} ${u(opt, 'g')}</span></div>`;
}
const protBar = (v, P) => rangeBar(v, P.min, P.goal, P.hi > 1.6 ? 'Optimal' : 'Muscle');
const macBar = (lab, v, min, opt, cls) => `<div class="mac ${cls}"><div class="row sb small"><span><b>${lab}</b></span><b class="num">${u(v, 'g')}</b></div>${rangeBar(v, min, opt, 'Optimal', cls)}</div>`;
// Le poids : le dernier noté (ou celui du questionnaire). Chaque pesée met à jour les calories et les protéines.
const famWeights = () => SRC.list('weight').filter(w => Number(w.kg)).sort((a, b) => a.id.localeCompare(b.id));
function weighBtn() {
  const W = famWeights(), w0 = W[0], w1 = W.at(-1), diff = w0 && w1 && w0 !== w1 ? Math.round((w1.kg - w0.kg) * 10) / 10 : null;
  return `<button class="weigh" data-act="weigh">${ic('scale')}<span><b>${w1 ? u(fnum(w1.kg), 'kg') : prof().kg ? u(fnum(prof().kg), 'kg') : 'Mon poids'}</b><small>${w1 ? 'pesé ' + esc(drel(w1.id)) + (diff != null ? ` · ${diff > 0 ? '+' : ''}${fnum(diff)}${NB}kg depuis le début` : '') : 'Note ton poids : tout se met à jour'}</small></span><span class="tag f">Me peser</span></button>`;
}
function energyCard(k) {
  const p = prof(), kc = famKcal(p, k), P = famProt(p), d = famDayEat(k), fd = famFoodDay(k);
  const head = `<div class="row sb"><div class="kick f" style="margin:0">${ic('flame')} ${k === today() ? 'Aujourd\'hui' : esc(drel(k)).replace(/^./, c => c.toUpperCase())}</div><button class="link sm" data-act="kcal-info">Mes calories</button></div>`;
  if (!kc) return `<div class="card">${head}<p class="small muted" style="margin-top:6px">Ajoute ta taille et ton poids pour connaître tes calories et tes protéines.</p><button class="btn sm soft" data-act="kcal-info" style="margin-top:10px">Calculer</button></div>`;
  const pk = Math.min(1, d.k / kc.tgt), over = d.k > kc.tgt * (fd?.hi || 1.1);
  const ex = kc.ex?.kcal ? `<p class="exk">${ic('bolt')} <span>+${NB}${fbig(kc.ex.kcal)} kcal grâce à ${esc(kc.ex.what.map(w => w[0].toLowerCase()).join(', '))}</span></p>` : '';
  return `<div class="card energy">${head}
    <div class="en-row">${ring(pk, {s: 92, w: 9, c: over ? 'var(--gold)' : 'var(--f)', label: fbig(d.k), sub: 'kcal'})}
      <div class="en-txt"><b class="num">${fbig(Math.max(0, kc.tgt - d.k))}<small> kcal</small></b><span>${d.k >= kc.tgt * (fd?.lo || 0.9) ? (over ? 'Un peu au-dessus : pas grave, demain on équilibre.' : 'Dans ton objectif du jour.') : 'restent pour atteindre ' + fbig(kc.tgt) + ' kcal'}</span>
      ${d.pk > d.k ? `<small class="muted">Prévu dans tes repas : ${fbig(d.pk)} kcal. Touche le rond quand c'est mangé.</small>` : ''}</div></div>${ex}
    ${P ? `<div class="en-prot"><div class="row sb small"><span><b>Protéines</b></span><b class="num">${u(d.p, 'g')}</b></div>${protBar(d.p, P)}</div>` : ''}
    <div class="macs">${macBar('Glucides', d.c, kc.carbMin, kc.carb, 'c')}${macBar('Lipides', d.f, kc.fatMin, kc.fat, 'l')}</div>
    ${fd ? `<p class="fdflame ${fd.ok ? 'on' : ''}">${ic('flame')} <span>${fd.ok ? 'Journée réussie pour ton objectif repas !' : !fd.d.any ? 'Touche le rond d\'un repas mangé : les barres se remplissent.' : 'Pour réussir ta journée repas : ' + esc(famMissTxt(fd)) + '.'}</span></p>` : ''}
    ${weighBtn()}</div>`;
}
function tFood() {
  const pr = prof(), mode = pr.meals || 'simple', k = UI.foodDay || today(), mon = monday(k), m = FS.get('meals', k) || {}, parts = [];
  if (mode === 'plan') {
    parts.push(`<div class="daypick">${[0, 1, 2, 3, 4, 5, 6].map(i => { const d = dadd(mon, i), has = FAM_MOMENTS.some(([s]) => !famMealEmpty((FS.get('meals', d) || {})[s])); return `<button class="${d === k ? 'on' : ''} ${has ? 'has' : ''}" data-act="fday" data-k="${d}">${DAYS_S[i]}<b>${dparse(d).getDate()}</b></button>`; }).join('')}</div>`);
    parts.push(energyCard(k));
    const any = FAM_MOMENTS.some(([s]) => !famMealEmpty(m[s]));
    parts.push(`<div class="card"><div class="list" id="mealList">${FAM_MOMENTS.map(([s, n]) => { const x = famMealEmpty(m[s]) ? null : m[s]; const a = famMealMac(x); return `<div class="meal" data-s="${s}"><button class="mt" data-act="meal" data-s="${s}"><small>${n}</small>${x ? `<b>${esc(famMealName(x))}</b><span>${macTxt(a)}</span>` : '<b class="add">+ Choisir</b>'}</button>${x ? `<button class="mrm" data-act="meal-rm" data-s="${s}" aria-label="Retirer ce plat">${ic('close')}</button><button class="tick ${x.ok ? 'on' : ''}" data-act="meal-ok" data-s="${s}" aria-label="Mangé">${ic('check')}</button>` : ''}</div>`; }).join('')}</div>
      <p class="tiny muted" style="margin-top:6px">P = protéines, G = glucides, L = lipides (en grammes). Touche le rond quand c'est mangé.</p>
      <div class="mtools"><button class="btn sm soft" data-act="fill-day">${ic('spark')} Remplir ce jour</button><button class="btn sm soft" data-act="fill-week">${ic('cal')} Remplir la semaine</button>
      ${any ? `<button class="btn sm ghost" data-act="clear-day">${ic('trash')} Tout effacer ce jour</button>` : ''}<button class="btn sm ghost" data-act="clear-week">Vider la semaine</button></div></div>`);
  } else {
    parts.push(`<div class="card"><div class="kick f">${ic('bowl')} À chaque repas</div><h3>La règle de la main</h3><p class="small muted">Pas besoin de peser : ta main est à ta taille.</p>${handHtml()}<button class="btn sm soft" data-act="meal-mode" style="margin-top:14px">Planifier mes repas</button></div>`);
    const kc = famKcal(pr, k), P = famProt(pr); parts.push(kc ? `<div class="card"><div class="row sb"><div class="kick f" style="margin:0">${ic('flame')} Tes repères du jour</div><button class="link sm" data-act="kcal-info">Détails</button></div><h3 class="num" style="margin-top:6px">≈${NB}${fbig(kc.tgt)} kcal</h3>${P ? `<p class="small muted">Protéines : au moins ${u(P.min, 'g')}, ${u(P.goal, 'g')} pour prendre du muscle.</p>` : ''}${kc.ex?.kcal ? `<p class="exk">${ic('bolt')} <span>+${NB}${fbig(kc.ex.kcal)} kcal grâce à ton sport du jour</span></p>` : ''}${weighBtn()}</div>` : energyCard(k));
  }
  parts.push(`<div class="card"><div class="row sb"><div><div class="kick r">${ic('drop')} Eau</div><h3>${u(fnum((m.water || 0) * 0.25, 2), 'L')} <span class="muted small" style="font-weight:600">sur 2${NB}L</span></h3></div></div><div class="glasses">${[...Array(8)].map((_, i) => `<button class="glass ${i < (m.water || 0) ? 'on' : ''}" data-act="water" data-i="${i}" aria-label="Verre ${i + 1}"></button>`).join('')}</div><p class="tiny muted" style="margin-top:8px">1 verre = 25${NB}cl</p></div>`);
  if (mode === 'plan') parts.push(`<div class="card"><div class="kick f">${ic('bowl')} À chaque repas</div><h3>La règle de la main</h3>${handHtml()}</div>`);
  parts.push(`<div class="card"><div class="kick g">${ic('spark')} Le bon réflexe</div><p>${esc(pickDay(FOOD_TIPS))}</p></div>`);
  return ['Repas', parts.join('')];
}
ACT.fday = t => { UI.foodDay = t.dataset.k; renderTab(false); };
ACT.water = t => { const k = UI.foodDay || today(), m = FS.get('meals', k) || {}, i = Number(t.dataset.i), w = (m.water || 0) === i + 1 ? i : i + 1; FS.put('meals', k, {...m, water: w}); buzz(6); };
ACT['meal-ok'] = t => { const k = UI.foodDay || today(), m = FS.get('meals', k) || {}, s = t.dataset.s; FS.put('meals', k, {...m, [s]: {...m[s], ok: !m[s]?.ok}}); buzz(8); };
ACT['meal-mode'] = () => { FS.put('profile', 'main', {...prof(), meals: 'plan'}); };
// Retirer un plat d'un geste : la ligne se replie, puis le plat part. « Annuler » le remet.
ACT['meal-rm'] = t => {
  const k = UI.foodDay || today(), s = t.dataset.s, row = t.closest('.meal'), m = FS.get('meals', k) || {}, old = m[s]; if (!old) return;
  buzz(10); row?.classList.add('out');
  setTimeout(() => { const n = {...(FS.get('meals', k) || {})}; delete n[s]; FS.put('meals', k, n); toastUndo('Plat retiré', () => FS.put('meals', k, {...(FS.get('meals', k) || {}), [s]: old})); }, RM.matches ? 0 : 280);
};
ACT['fill-day'] = () => { const k = UI.foodDay || today(); famFillWeek(k, prof().veg, 1); buzz(12); toast('Ta journée de repas est prête. Touche × pour retirer un plat.'); };
ACT['fill-week'] = () => { famFillWeek(monday(UI.foodDay || today()), prof().veg); toast('Ta semaine de repas est prête. Change ce que tu veux.'); buzz(12); };
ACT['clear-day'] = () => {
  const k = UI.foodDay || today(), m = FS.get('meals', k) || {}, old = {...m};
  $$('#mealList .meal').forEach((r, i) => { if (r.querySelector('.mrm')) { r.style.transitionDelay = i * 45 + 'ms'; r.classList.add('out'); } }); buzz([10, 30, 10]);
  setTimeout(() => { FS.put('meals', k, m.water ? {water: m.water} : {}); toastUndo('Journée effacée', () => FS.put('meals', k, old)); }, RM.matches ? 0 : 380);
};
ACT['clear-week'] = async () => {
  if (!await ask('Vider la semaine ?', 'Les repas prévus de cette semaine sont retirés. L\'eau reste.', 'Vider', 'Annuler', true)) return;
  const mon = monday(UI.foodDay || today()); for (let i = 0; i < 7; i++) { const k = dadd(mon, i), m = FS.get('meals', k); if (m) FS.put('meals', k, m.water ? {water: m.water} : {}); }
};
// Un message avec « Annuler » (5 secondes).
function toastUndo(msg, undo) {
  toast(msg, 5000); const t = $('.toast'); if (!t) return;
  const b = el('button', 'undo', 'Annuler'); t.append(' ', b); t.classList.add('act');
  b.onclick = () => { undo(); buzz(8); t.classList.remove('on', 'act'); };
}

// ---------- Le choix d'un repas : aliments simples, idées de plats, aliments cherchés ou scannés, favoris ----------
const OFF = 'https://world.openfoodfacts.org';
const OFF_F = 'code,product_name,product_name_fr,generic_name_fr,brands,nutriments,serving_quantity,image_front_thumb_url';
const r1 = x => Math.round((Number(x) || 0) * 10) / 10;
// Un produit Open Food Facts → un aliment simple (nom, marque, valeurs pour 100 g).
function offFood(p) {
  const n = p.nutriments || {}, k = n['energy-kcal_100g'] ?? (n.energy_100g ? n.energy_100g / 4.184 : null);
  const name = (p.product_name_fr || p.product_name || p.generic_name_fr || '').trim();
  if (!name || k == null) return null;
  return {code: String(p.code || ''), n: name.slice(0, 60), b: String(p.brands || '').split(',')[0].trim().slice(0, 30), k100: Math.round(Number(k)), p100: r1(n.proteins_100g), c100: r1(n.carbohydrates_100g), f100: r1(n.fat_100g), sv: Number(p.serving_quantity) || 0, img: p.image_front_thumb_url || ''};
}
const favs = () => SRC.list('foodfav').sort((a, b) => (b.at || 0) - (a.at || 0));
const favId = f => f.code ? 'c' + f.code : 'n' + fold(f.n).replace(/ /g, '-').slice(0, 40);
const isFav = f => !!FS.get('foodfav', favId(f));
function favToggle(f, on) { const id = favId(f); if (on ?? !isFav(f)) { const {id: _i, kcal, p, c, f: _f, ...keep} = f; FS.put('foodfav', id, {...keep, at: Date.now()}); } else FS.del('foodfav', id); }
const foodRow = (f, i, src) => `<div class="li frow" style="animation-delay:${Math.min(i, 10) * 30}ms"><button class="fpick" data-fsrc="${src}" data-fi="${i}">${f.img ? `<img class="fimg" src="${esc(f.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'fimg'}))">` : `<span class="fimg ${f.base ? 'b' : ''}"></span>`}<span class="lt"><b>${esc(f.n)}</b><small>${f.b ? esc(f.b) + ' · ' : ''}${f.k100}${NB}kcal · P${NB}${fnum(f.p100)} · G${NB}${fnum(f.c100 || 0)} · L${NB}${fnum(f.f100 || 0)} <span class="muted">pour 100${NB}g</span></small></span></button><button class="star ${isFav(f) ? 'on' : ''}" data-fav="${src}:${i}" aria-label="Favori">${ic('star')}</button></div>`;
const ideaRow = (I, cur) => `<button class="li" data-id="${I.id}"><span class="lt"><b>${esc(I.n)}</b><small>${macTxt({k: I.kcal, p: I.p, c: I.c, f: I.f})}${I.tags.includes('rapide') ? ' · rapide' : ''}</small></span>${cur === I.id ? ic('check') : ic('plus')}</button>`;
ACT.meal = t => {
  const k = UI.foodDay || today(), s = t.dataset.s, mo = FAM_MOMENTS.find(x => x[0] === s), veg = prof().veg;
  const cur = () => (FS.get('meals', k) || {})[s] || {};
  const ideas = FAM_MEALS.filter(m => m[2] === mo[2] && (!veg || m[4].includes('vege'))).map(m => MEALF[m[0]]);
  let q = '', res = [], loc = [], busy = false, err = '', ctl = null, deb = 0, F = [];
  const put = v => { const m = FS.get('meals', k) || {}, n = {...m}; if (v && !famMealEmpty(v)) n[s] = v; else delete n[s]; FS.put('meals', k, n); };
  const inMeal = () => { const c = cur(), I = c.id && MEALF[c.id], base = I ? famMealName({id: c.id, q: c.q}) : c.txt || '', L = famFoods(c);
    if (!base && !L.length) return '';
    return `<div class="inmeal"><p class="kick f">Dans ce repas</p><p class="imtot num">${macTxt(famMealMac(c))}</p>
      ${base ? `<div class="chip-f"><span>${esc(base)}</span><button data-rmbase aria-label="Retirer">${ic('close')}</button></div>` : ''}
      ${L.map((f, i) => `<div class="chip-f"><span>${esc(f.n)} <small>${u(f.g, 'g')} · ${f.kcal}${NB}kcal</small></span><button data-rmf="${i}" aria-label="Retirer">${ic('close')}</button></div>`).join('')}</div>`; };
  const results = () => {
    if (!q.trim()) {
      F = favs();
      return `${F.length ? `<p class="kick g">${ic('star')} Mes favoris</p><div class="list">${F.map((f, i) => foodRow(f, i, 'fav')).join('')}</div>` : `<p class="tiny muted favhint">${ic('star')} Cherche ou scanne un aliment, puis touche l'étoile : il restera ici, en haut.</p>`}
        <p class="kick" style="margin-top:10px">Idées de ${esc(mo[1].toLowerCase())}</p><div class="list">${ideas.map(I => ideaRow(I, cur().id)).join('')}</div>`;
    }
    const W = fold(q).split(' ').filter(Boolean), hit = n => W.every(w => fold(n).includes(w));
    loc = FAM_BASE.filter(f => hit(f.n)).slice(0, 8); const li = ideas.filter(I => hit(I.n));
    return `${loc.length ? `<p class="kick">Aliments simples</p><div class="list">${loc.map((f, i) => foodRow(f, i, 'loc')).join('')}</div>` : ''}
      ${li.length ? `<p class="kick" style="margin-top:10px">Idées de plats</p><div class="list">${li.map(I => ideaRow(I, cur().id)).join('')}</div>` : ''}
      <p class="kick" style="margin-top:10px">Aliments du commerce</p>
      ${busy ? `<div class="list">${[0, 1, 2, 3].map(() => '<div class="li skel"><span class="fimg"></span><span class="lt"><i></i><i></i></span></div>').join('')}</div>`
        : err ? `<p class="small muted" style="padding:10px 2px">${esc(err)}</p>`
        : res.length ? `<div class="list">${res.map((f, i) => foodRow(f, i, 'res')).join('')}</div>` : q.trim().length < 2 ? '<p class="small muted" style="padding:10px 2px">Écris au moins 2 lettres.</p>' : `<p class="small muted" style="padding:10px 2px">Rien trouvé. Essaie un autre mot, ou scanne le code-barres.</p>`}
      <p class="tiny muted" style="margin-top:8px">Aliments simples : table Ciqual (Anses). Commerce : Open Food Facts (base ouverte et gratuite).</p>`;
  };
  const body = () => `<div id="mIn">${inMeal()}</div><div class="srch big">${ic('search')}<input type="search" id="fq" placeholder="Chercher : pomme, riz, yaourt…" autocomplete="off" enterkeyhint="search" aria-label="Chercher un aliment"><button class="scanbtn" data-scan aria-label="Scanner un code-barres">${ic('scan')}<span>Scanner</span></button></div><div id="fRes">${results()}</div>`;
  const o = sheet({title: `${mo[1]} · ${esc(drel(k))}`, cls: 'tall', body: body(), foot: '<button class="btn" data-done>Terminé</button>'});
  const reRes = () => { const r = o.sh.querySelector('#fRes'); if (r) r.innerHTML = results(); };
  const reIn = () => { const r = o.sh.querySelector('#mIn'); if (r) r.innerHTML = inMeal(); };
  const search = async () => {
    const qq = q.trim(); if (qq.length < 2) { busy = false; res = []; return reRes(); }
    ctl?.abort(); ctl = new AbortController(); busy = true; err = ''; reRes();
    try {
      const r = await fetch(`${OFF}/cgi/search.pl?search_terms=${encodeURIComponent(qq)}&search_simple=1&action=process&json=1&page_size=24&lc=fr&cc=fr&fields=${OFF_F}`, {signal: ctl.signal});
      if (!r.ok) throw new Error(r.status);
      const j = await r.json(); if (qq !== q.trim()) return;
      res = (j.products || []).map(offFood).filter(Boolean).slice(0, 20); busy = false;
    } catch (e) { if (e.name === 'AbortError') return; busy = false; res = []; err = navigator.onLine === false ? 'Pas de réseau : les aliments simples et tes favoris marchent toujours.' : 'La base du commerce ne répond pas. Réessaie dans un moment.'; }
    reRes();
  };
  const addFood = f => foodQty(f, food => { const c = cur(); put({...c, foods: [...famFoods(c), food]}); reIn(); reRes(); toast(`${food.n} ajouté`); });
  o.sh.querySelector('#fq').addEventListener('input', e => {
    const was = !!q.trim(); q = e.target.value; clearTimeout(deb);
    if (!!q.trim() !== was || !q.trim()) { res = []; busy = !!q.trim(); err = ''; const r = o.sh.querySelector('#fRes'); r.classList.remove('swap'); void r.offsetWidth; r.classList.add('swap'); }
    reRes(); deb = setTimeout(search, 450);
  });
  const pickList = src => src === 'fav' ? F : src === 'loc' ? loc : res;
  o.sh.addEventListener('click', e => {
    if (e.target.closest('[data-done]')) return o.close();
    if (e.target.closest('[data-scan]')) return scanner(f => { favToggle(f, true); addFood(f); });
    const st = e.target.closest('[data-fav]'); if (st) { const [src, i] = st.dataset.fav.split(':'), f = pickList(src)[Number(i)]; if (!f) return; const on = !isFav(f); favToggle(f, on); st.classList.toggle('on', on); st.classList.remove('pop'); void st.offsetWidth; st.classList.add('pop'); buzz(on ? [8, 30, 8] : 6); toast(on ? 'Gardé dans tes favoris' : 'Retiré des favoris'); if (!q.trim() && !on) setTimeout(reRes, 300); return; }
    const fp = e.target.closest('[data-fsrc]'); if (fp) { const f = pickList(fp.dataset.fsrc)[Number(fp.dataset.fi)]; if (f) addFood(f); return; }
    const b = e.target.closest('[data-id]'); if (b) { const I = MEALF[b.dataset.id]; ideaQty(I, cur().id === I.id ? Number(cur().q) || 1 : 1, q2 => { const c = cur(); put({...c, id: I.id, q: q2, txt: undefined, p: undefined, kcal: undefined}); reIn(); reRes(); toast(`${I.n} ajouté`); }); return; }
    if (e.target.closest('[data-rmbase]')) { const c = cur(); put({...c, id: undefined, q: undefined, txt: undefined, p: undefined, kcal: undefined}); buzz(6); reIn(); reRes(); return; }
    const rf = e.target.closest('[data-rmf]'); if (rf) { const c = cur(), L = famFoods(c).filter((_, i) => i !== Number(rf.dataset.rmf)); put({...c, foods: L}); buzz(6); reIn(); }
  });
};
// Une idée de plat : on choisit la portion tout de suite (½, 1, 1½, 2), les valeurs suivent.
function ideaQty(I, q0, done) {
  let q = q0;
  const tot = () => ({k: Math.round(I.kcal * q), p: Math.round(I.p * q), c: Math.round((I.c || 0) * q), f: Math.round((I.f || 0) * q)});
  const nums = () => { const t = tot(); return `<div><b class="num">${fbig(t.k)}</b><small>kcal</small></div><div><b class="num">${t.p}</b><small>protéines</small></div><div><b class="num">${t.c}</b><small>glucides</small></div><div><b class="num">${t.f}</b><small>lipides</small></div>`; };
  const o = sheet({title: esc(I.n), body: `<div class="qty-top q4" id="iq">${nums()}</div><p class="kick" style="margin-top:12px">Quelle portion ?</p>
    <div class="sg" id="ip">${FAM_Q.map(([v, l]) => `<button class="${v === q ? 'on' : ''}" data-q="${v}">${l}</button>`).join('')}</div><p class="tiny muted" style="margin-top:8px">1 portion = une assiette normale pour un adulte. Valeurs en grammes, à peu près.</p>`,
    foot: '<button class="btn go" data-ok>Ajouter au repas</button>'});
  o.sh.addEventListener('click', e => {
    const b = e.target.closest('[data-q]'); if (b) { q = Number(b.dataset.q); buzz(5); $$('#ip button', o.sh).forEach(c => c.classList.toggle('on', c === b)); o.sh.querySelector('#iq').innerHTML = nums(); return; }
    if (e.target.closest('[data-ok]')) { o.close(); buzz(12); done(q); }
  });
}
// La quantité d'un aliment : on tape les grammes tout de suite ; calories, protéines, glucides et lipides suivent.
function foodQty(f, done) {
  let g = f.g || f.sv || 100;
  const tot = () => ({kcal: Math.round(f.k100 * g / 100), p: r1(f.p100 * g / 100), c: r1((f.c100 || 0) * g / 100), f: r1((f.f100 || 0) * g / 100)});
  const chips = [...new Set([f.sv, 50, 100, 150, 200].filter(Boolean))].slice(0, 5);
  const nums = () => { const t = tot(); return `<div><b class="num">${t.kcal}</b><small>kcal</small></div><div><b class="num">${fnum(t.p)}</b><small>protéines</small></div><div><b class="num">${fnum(t.c)}</b><small>glucides</small></div><div><b class="num">${fnum(t.f)}</b><small>lipides</small></div>`; };
  const o = sheet({title: esc(f.n), body: `${f.b ? `<p class="small muted" style="margin-top:-8px">${esc(f.b)}</p>` : ''}
    <div class="qty-top q4">${f.img ? `<img src="${esc(f.img)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}<div class="qn" id="qN">${nums()}</div></div>
    <p class="kick" style="margin-top:12px">Combien de grammes ?</p>
    <div class="stepper"><button class="iconbtn" data-d="-10" aria-label="Moins">${ic('minus')}</button><input id="qg" type="number" inputmode="numeric" min="1" max="2000" value="${g}" aria-label="Grammes"><span class="unit">g</span><button class="iconbtn" data-d="10" aria-label="Plus">${ic('plus')}</button></div>
    <div class="sg" id="qc" style="margin-top:4px">${chips.map(v => `<button class="${v === g ? 'on' : ''}" data-g="${v}">${v === f.sv ? esc(f.svn || '1 portion') + '<small>' + v + ' g</small>' : v + '<small>g</small>'}</button>`).join('')}</div>
    <p class="tiny muted" style="margin-top:10px">Pour 100${NB}g : ${f.k100}${NB}kcal · P${NB}${fnum(f.p100)} · G${NB}${fnum(f.c100 || 0)} · L${NB}${fnum(f.f100 || 0)}.</p>
    <button class="favbtn ${isFav(f) ? 'on' : ''}" data-favq>${ic('star')}<span>${isFav(f) ? 'Dans mes favoris' : 'Garder en favori'}</span></button>`,
    foot: '<button class="btn go" data-ok>Ajouter au repas</button>'});
  const inp = o.sh.querySelector('#qg');
  setTimeout(() => { try { inp.focus({preventScroll: true}); inp.select(); } catch (e) {} }, 350);
  const upd = fromInput => { o.sh.querySelector('#qN').innerHTML = nums(); if (!fromInput) inp.value = g; $$('#qc button', o.sh).forEach(c => c.classList.toggle('on', Number(c.dataset.g) === g)); };
  const ok = () => { if (!(g > 0)) { inp.focus(); return toast('Écris une quantité.'); } const t = tot(); o.close(); buzz(12); done({n: f.n, b: f.b, code: f.code, base: f.base, k100: f.k100, p100: f.p100, c100: f.c100 || 0, f100: f.f100 || 0, sv: f.sv, svn: f.svn, g, kcal: t.kcal, p: t.p, c: t.c, f: t.f}); };
  inp.addEventListener('input', e => { g = clamp(Math.round(Number(e.target.value) || 0), 0, 2000); upd(true); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') ok(); });
  o.sh.addEventListener('click', e => {
    const d = e.target.closest('[data-d]'); if (d) { g = clamp(g + Number(d.dataset.d), 5, 2000); buzz(5); return upd(); }
    const c = e.target.closest('[data-g]'); if (c) { g = Number(c.dataset.g); buzz(5); return upd(); }
    const fb = e.target.closest('[data-favq]'); if (fb) { const on = !isFav(f); favToggle(f, on); fb.classList.toggle('on', on); fb.querySelector('span').textContent = on ? 'Dans mes favoris' : 'Garder en favori'; fb.classList.remove('pop'); void fb.offsetWidth; fb.classList.add('pop'); buzz(on ? [8, 30, 8] : 6); return; }
    if (e.target.closest('[data-ok]')) ok();
  });
}
// Le lecteur de code-barres : la caméra du téléphone. Le navigateur sait souvent lire les codes (BarcodeDetector) ;
// sinon on charge une petite bibliothèque libre (barcode-detector, gratuite). On peut aussi taper les chiffres.
let BD_LOAD = null;
async function famBarcode() {
  const ok = () => 'BarcodeDetector' in window;
  if (!ok() && !BD_LOAD) BD_LOAD = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/barcode-detector@3.2.6/dist/iife/polyfill.js'; s.onload = res; s.onerror = rej; document.head.append(s); });
  if (!ok()) await BD_LOAD;
  return new BarcodeDetector({formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e']});
}
async function offProduct(code) {
  const r = await fetch(`${OFF}/api/v2/product/${encodeURIComponent(code)}.json?fields=${OFF_F}`);
  if (r.status === 404) return null; if (!r.ok) throw new Error(r.status);
  const j = await r.json(); return j.status === 1 || j.product ? offFood({...j.product, code}) : null;
}
function scanner(done) {
  let stream = null, alive = true, found = false;
  const o = sheet({title: 'Scanner un aliment', cls: 'scan', body: `<div class="cam"><video playsinline muted autoplay></video><div class="frame"><i></i></div><p class="camtxt" id="camTxt">On allume la caméra…</p></div>
    <p class="kick" style="margin-top:14px">Ou tape les chiffres sous le code-barres</p><div class="row" style="gap:8px"><input class="inp" id="bcIn" inputmode="numeric" maxlength="14" placeholder="Ex. 3017620422003" autocomplete="off"><button class="btn sm" data-bc style="min-height:54px">OK</button></div><p class="err" id="bcErr"></p>`,
    onClose: () => { alive = false; stream?.getTracks().forEach(t => t.stop()); }});
  const txt = m => { const e = o.sh.querySelector('#camTxt'); if (e) e.textContent = m; };
  const look = async code => {
    if (found) return; found = true; buzz([15, 40, 15]); o.sh.querySelector('.cam')?.classList.add('hit'); txt('Code lu : ' + code + '. On cherche l\'aliment…');
    try { const f = await offProduct(code); if (!alive) return;
      if (!f) { found = false; o.sh.querySelector('.cam')?.classList.remove('hit'); txt('Cet aliment n\'est pas encore dans la base. Essaie la recherche par nom.'); o.sh.querySelector('#bcErr').textContent = 'Code ' + code + ' inconnu d\'Open Food Facts.'; return; }
      o.close(); done(f);
    } catch (e) { found = false; txt('Pas de réseau ou base indisponible. Réessaie.'); }
  };
  o.sh.querySelector('[data-bc]').onclick = () => { const v = o.sh.querySelector('#bcIn').value.replace(/\D/g, ''); if (v.length < 8) { o.sh.querySelector('#bcErr').textContent = 'Le code a 8 ou 13 chiffres.'; return; } look(v); };
  o.sh.querySelector('#bcIn').onkeydown = e => { if (e.key === 'Enter') o.sh.querySelector('[data-bc]').click(); };
  (async () => {
    if (!navigator.mediaDevices?.getUserMedia) return txt('Caméra indisponible ici : tape les chiffres du code-barres.');
    try {
      stream = await navigator.mediaDevices.getUserMedia({video: {facingMode: {ideal: 'environment'}, width: {ideal: 1280}}, audio: false});
      if (!alive) return stream.getTracks().forEach(t => t.stop());
      const v = o.sh.querySelector('video'); v.srcObject = stream; await v.play().catch(() => {}); o.sh.querySelector('.cam').classList.add('live'); txt('Place le code-barres dans le cadre.');
      const det = await famBarcode();
      const tick = async () => { if (!alive || found) return; try { if (v.readyState >= 2) { const r = await det.detect(v); if (r[0]?.rawValue) return look(r[0].rawValue); } } catch (e) {} setTimeout(tick, 220); };
      tick();
    } catch (e) { txt(e?.name === 'NotAllowedError' ? 'La caméra est refusée. Autorise-la dans les réglages, ou tape les chiffres.' : 'Caméra indisponible : tape les chiffres du code-barres.'); }
  })();
}
// Peser : le poids du jour met à jour les calories et les protéines.
ACT.weigh = () => {
  const p = prof(), last = famWeights().at(-1);
  let v = Number(last?.kg || p.kg || (p.sex === 'f' ? 65 : 75));
  const o = sheet({title: 'Mon poids', body: `<p class="small muted" style="margin-top:-6px">Le matin, après les toilettes, avant de manger : c'est le plus fiable.</p>
    <div class="stepper"><button class="iconbtn" data-d="-0.1" aria-label="Moins">${ic('minus')}</button><input id="wk" type="number" inputmode="decimal" step="0.1" min="30" max="250" value="${fnum(v).replace(',', '.')}" aria-label="Poids en kilos"><span class="unit">kg</span><button class="iconbtn" data-d="0.1" aria-label="Plus">${ic('plus')}</button></div>
    ${famWeights().length > 1 ? `<div class="wlist">${famWeights().slice(-6).reverse().map(w => `<span><b>${fnum(w.kg)}</b><small>${esc(drel(w.id))}</small></span>`).join('')}</div>` : ''}
    <p class="tiny muted" style="margin-top:10px">Le poids bouge chaque jour (eau, repas). Regarde la tendance sur plusieurs semaines.</p>`, foot: '<button class="btn" data-ok>Enregistrer</button>'});
  const inp = o.sh.querySelector('#wk');
  o.sh.addEventListener('click', e => { const d = e.target.closest('[data-d]'); if (d) { v = Math.round(clamp((Number(inp.value) || v) + Number(d.dataset.d), 30, 250) * 10) / 10; inp.value = v; buzz(4); } });
  o.sh.querySelector('[data-ok]').onclick = () => {
    v = Math.round(Number(String(inp.value).replace(',', '.')) * 10) / 10; if (!(v >= 30 && v <= 250)) { inp.focus(); return toast('Entre 30 et 250 kg'); }
    FS.put('weight', today(), {kg: v, at: Date.now()}); FS.put('profile', 'main', {...prof(), kg: v}); o.close(); buzz(15); toast('Poids noté : ' + u(fnum(v), 'kg') + '. Tes repères sont à jour.');
  };
};
// Mes calories : le calcul expliqué avec des mots simples.
function kcalHtml(kc, p) {
  const P = famProt(p);
  return `<div class="kc"><div class="kc-b" style="animation-delay:.05s"><small>Au repos</small><b class="num" data-count="${kc.bmr}">${fbig(kc.bmr)}</b><span>kcal par jour</span><p>Ce que ton corps brûle même allongé toute la journée : cœur, cerveau, chaleur.</p></div>
    <div class="kc-b" style="animation-delay:.2s"><small>Avec ta journée</small><b class="num" data-count="${kc.day}">${fbig(kc.day)}</b><span>kcal par jour, en moyenne</span><p>Ta façon de bouger chaque jour et tes ${plural(Number(p.freq) || 0, 'séance', 'séances')} par semaine sont comptées.</p></div>
    <div class="kc-b go" style="animation-delay:.35s"><small>Ton repère</small><b class="num" data-count="${kc.tgt}">${fbig(kc.tgt)}</b><span>kcal par jour</span><p>${esc(kc.why.charAt(0).toUpperCase() + kc.why.slice(1))}. Les jours de sport, ce chiffre monte avec ce que tu as fait.</p></div>
    ${P ? `<div class="kc-b pr" style="animation-delay:.5s"><small>Tes protéines</small><b class="num" data-count="${P.min}">${P.min}</b><span>g par jour au minimum</span><p>Pour garder ton muscle. Pour en prendre avec tes séances : <b>${P.goal}${NB}g</b>. Au-delà, ça n'aide presque plus (49 études, près de 2 000 personnes).</p></div>` : ''}</div>`;
}
ACT['kcal-info'] = () => {
  const p = prof(), kc = famKcal();
  const o = sheet({title: 'Mes calories', body: kc ? `${kcalHtml(kc, p)}<p class="tiny muted" style="margin-top:12px">Calcul : formule de Mifflin-St Jeor (poids ${u(fnum(p.kg), 'kg')}, taille ${u(p.cm, 'cm')}, ${p.age} ans). C'est une estimation : si ton poids ne bouge pas comme prévu pendant 3 semaines, ajuste de 100 à 200 kcal. Protéines : 1,2 g par kilo au minimum, 1,6 pour prendre du muscle${p.goal === 'gras' ? ' (1,8 pour perdre du gras)' : ''}. Si tu as un souci aux reins, demande d'abord à ton médecin.</p><button class="btn soft" data-fix style="margin-top:12px">Changer ma taille ou ma journée</button>`
    : `<p class="muted">Pour calculer tes calories, il faut ta taille et ton poids.</p><button class="btn" data-fix style="margin-top:12px">Les ajouter</button>`});
  if (kc) { UI.anim = true; countUp(o.sh); UI.anim = false; }
  o.sh.querySelector('[data-fix]').onclick = () => { o.close(); kcalEdit(); };
};
function kcalEdit() {
  const p = prof(); let cm = Number(p.cm) || (p.sex === 'f' ? 165 : 177), act = Number(p.actlv) || 1.375;
  const o = sheet({title: 'Ma taille et ma journée', body: `<p class="kick">Ta taille</p><div class="stepper"><button class="iconbtn" data-d="-1" aria-label="Moins">${ic('minus')}</button><input id="kcm" type="number" inputmode="numeric" min="120" max="220" value="${cm}" aria-label="Taille en centimètres"><span class="unit">cm</span><button class="iconbtn" data-d="1" aria-label="Plus">${ic('plus')}</button></div>
    <p class="kick" style="margin-top:14px">Ta journée, en dehors du sport</p><div class="opts">${FAM_ACTLV.map(([v, t, d]) => `<button class="opt ${v === act ? 'on' : ''}" data-v="${v}"><span><b>${esc(t)}</b><small>${esc(d)}</small></span><span class="ck">${ic('check')}</span></button>`).join('')}</div>`, foot: '<button class="btn" data-ok>Enregistrer</button>'});
  o.sh.addEventListener('click', e => { const d = e.target.closest('[data-d]'), v = e.target.closest('[data-v]'); if (d) { const i = o.sh.querySelector('#kcm'); i.value = clamp((Number(i.value) || cm) + Number(d.dataset.d), 120, 220); buzz(4); } if (v) { act = Number(v.dataset.v); $$('.opt', o.sh).forEach(c => c.classList.toggle('on', c === v)); buzz(6); } });
  o.sh.querySelector('[data-ok]').onclick = () => { cm = Number(o.sh.querySelector('#kcm').value); if (!(cm >= 120 && cm <= 220)) return toast('Entre 120 et 220 cm'); const kg = Number(prof().kg) || (prof().sex === 'f' ? 65 : 75); FS.put('profile', 'main', {...prof(), cm, actlv: act, kg}); o.close(); buzz(12); ACT['kcal-info'](); };
}

// ---------- Progrès ----------
const BADGES = [[1, '1', 'Première'], [5, '5', '5 séances'], [10, '10', '10 séances'], [25, '25', '25 séances'], [50, '50', '50 séances'], [100, '100', '100 séances']];
function tProg() {
  const L = famLogs(), n = L.length, min = L.reduce((a, l) => a + (Number(l.min) || 0), 0), ton = L.reduce((a, l) => a + famTonnage(l), 0);
  const recs = L.reduce((a, l) => a + (l.records || []).length, 0), streak = famStreak(), t = today(), parts = [];
  parts.push(`<div class="card hero"><div class="glow"></div><div class="row sb"><div><div class="kick">${ic('flame')} Ta série</div><h2><span data-count="${streak}">${streak}</span> ${streak > 1 ? 'semaines réussies' : 'semaine réussie'}</h2><p class="muted">${streak >= 4 ? 'Un mois sans lâcher : c\'est devenu une habitude.' : `${famNeed()} séance${famNeed() > 1 ? 's' : ''} dans la semaine suffisent pour la garder.`}</p></div></div></div>`);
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
      <button class="li" data-act="kcal-info"><span class="badge g">${ic('flame')}</span><span class="lt"><b>Mes calories</b><small>Au repos, par jour, et ton repère</small></span>${ic('chevR')}</button>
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
const FAM_PICK = [['legs', 'Jambes', ['squat', 'hinge', 'lunge', 'glute', 'calf']], ['up', 'Haut du corps', ['hpush', 'vpush', 'hpull', 'vpull', 'delts', 'arms']], ['core', 'Abdos', ['core', 'neck', 'carry']], ['pow', 'Cardio', ['power', 'cardio']]];
// Tout ce qu'on peut chercher : les exercices de la bibliothèque, puis les activités (vélo, marche, natation…).
const famAllEx = () => [...FAM_EX.map(r => EXF[r[0]]), ...FAM_ACT.map(r => EXF[r[0]])];
const fold = x => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').trim();
function famSearchEx(q) {
  const W = fold(q).split(/\s+/).filter(Boolean); if (!W.length) return [];
  return famAllEx().map(e => {
    const n = fold(e.n), hay = n + ' ' + fold(e.g) + ' ' + fold(e.kw || '') + ' ' + fold(e.id);
    if (!W.every(w => hay.includes(w))) return null;
    return [e, (n.startsWith(W[0]) ? 0 : n.includes(W[0]) ? 1 : 2) + (e.act ? 0 : 0.5)];
  }).filter(Boolean).sort((a, b) => a[1] - b[1]).slice(0, 30).map(x => x[0]);
}
const exRow = (e, attr) => `<div class="li pkrow"><button class="pkadd" ${attr}="${e.id}"><span class="badge ${e.act ? 'r' : e.place === 'salle' ? 't' : 'f'}">${ic(e.act ? 'heart' : e.place === 'salle' ? 'dumb' : 'home')}</span><span class="lt"><b>${esc(e.n)}</b><small>${e.act ? 'Activité · tu choisis la durée' : esc(e.g) + ' · ' + (e.place === 'salle' ? 'en salle' : e.place === 'maison' ? 'à la maison' : 'partout')}</small></span>${ic('plus')}</button>${e.act ? '' : `<button class="iconbtn sm" data-act="exinfo" data-ex="${e.id}" aria-label="Voir la fiche">${ic('info')}</button>`}</div>`;
function famItemNew(id) {
  const e = EXF[id];
  if (e.act) return {ex: id, role: 'acc', sets: 1, reps: [1800, 1800], rir: null, rest: 0, du: 'min'};
  const r = e.unit === 's' ? (e.pat === 'cardio' ? 60 : 30) : e.pat === 'power' ? 6 : 10;
  return {ex: id, role: 'acc', sets: 3, reps: [r, r], rir: e.unit === 's' || e.pat === 'cardio' ? null : 2, rest: e.pat === 'power' ? 120 : e.pat === 'core' ? 45 : 90};
}
const restTxt = r => r >= 60 ? (r % 60 ? Math.floor(r / 60) + NB + 'min' + NB + r % 60 : r / 60 + NB + 'min') : r + NB + 's';
// Une durée saisie : un nombre + secondes, minutes ou heures.
const DU = {s: [1, 's'], min: [60, 'min'], h: [3600, 'h']};
const durBest = sec => sec >= 3600 && sec % 900 === 0 ? 'h' : sec >= 60 ? 'min' : 's';
const durVal = (sec, du) => fnum(sec / DU[du][0], du === 'h' ? 2 : 1);
function durField(sec, du, attrs) {
  du = du || durBest(sec);
  return `<span class="durf"><input class="inp" inputmode="decimal" value="${durVal(sec, du)}" aria-label="Durée" ${attrs} data-dv><span class="sg du">${Object.keys(DU).map(k => `<button type="button" class="${k === du ? 'on' : ''}" ${attrs} data-du="${k}">${DU[k][1]}</button>`).join('')}</span></span>`;
}
const durSec = (v, du) => Math.round((Number(String(v).replace(',', '.')) || 0) * DU[du][0]);
ACT['my-new'] = () => famEditor({id: '', name: '', items: []});
ACT['my-edit'] = t => { const s = SRC.get('mysess', t.dataset.id); if (s) { closeSheets(); famEditor(JSON.parse(JSON.stringify({...s, id: t.dataset.id}))); } };
// Un nom tout seul si on n'en écrit pas : les parties travaillées (« Cuisses · pousser »).
const famAutoName = items => { const W = [...new Set(items.map(x => MUS[EXF[x.ex]?.pat]).filter(Boolean))].slice(0, 2); return W.length ? W.join(' · ').replace(/^./, c => c.toUpperCase()) : 'Ma séance'; };
function famEditor(ed) {
  let q = '', grp = 'legs';
  const items = () => ed.items.length ? `<div class="list myl">${ed.items.map((x, i) => { const e = EXF[x.ex], s = e.unit === 's'; return `<div class="li myit"><span class="badge ${e.act ? 'r' : 't'}">${i + 1}</span><span class="lt"><b>${esc(e.n)}</b>
      ${e.act ? `<span class="mysteps">${durField(x.reps[0], x.du, `data-i="${i}"`)}</span>` : `<span class="mysteps"><span class="stp"><button data-e="sets" data-i="${i}" data-d="-1" aria-label="Une série de moins">${ic('minus')}</button><i>${x.sets}${NB}séries</i><button data-e="sets" data-i="${i}" data-d="1" aria-label="Une série de plus">${ic('plus')}</button></span>
      <span class="stp"><button data-e="reps" data-i="${i}" data-d="-1" aria-label="Moins">${ic('minus')}</button><i>${s ? famDur(x.reps[0]) : x.reps[0] + NB + 'rép.'}</i><button data-e="reps" data-i="${i}" data-d="1" aria-label="Plus">${ic('plus')}</button></span>
      <span class="stp"><button data-e="rest" data-i="${i}" data-d="-1" aria-label="Moins de repos">${ic('minus')}</button><i>repos ${restTxt(x.rest)}</i><button data-e="rest" data-i="${i}" data-d="1" aria-label="Plus de repos">${ic('plus')}</button></span></span>`}</span>
      <span class="myside">${i ? `<button class="iconbtn" data-e="up" data-i="${i}" aria-label="Monter">${ic('chevU')}</button>` : ''}<button class="iconbtn" data-e="del" data-i="${i}" aria-label="Retirer">${ic('trash')}</button></span></div>`; }).join('')}</div>`
      : '<p class="muted small">Touche les exercices que tu veux faire : ils s\'ajoutent ici. L\'échauffement est préparé tout seul.</p>';
  const res = () => {
    const L = q.trim() ? famSearchEx(q).filter(e => !e.act) : famAllEx().filter(e => !e.act && FAM_PICK.find(g => g[0] === grp)[2].includes(e.pat));
    return L.length ? L.map(e => exRow(e, 'data-pk')).join('') : `<p class="small muted" style="padding:12px 2px">Rien trouvé pour « ${esc(q)} ». Essaie un autre mot : pompes, gainage…</p>`;
  };
  const body = () => `<div class="field"><label for="myn">Nom de la séance</label><input class="inp" id="myn" maxlength="40" placeholder="Facultatif : il se met tout seul" value="${esc(ed.name)}"></div>
    <div id="myItems">${items()}</div>
    <p class="kick" style="margin-top:16px">Ajouter un exercice</p>
    <div class="srch">${ic('search')}<input type="search" id="exq" placeholder="Chercher : squat, pompes, gainage…" autocomplete="off" enterkeyhint="search" value="${esc(q)}" aria-label="Chercher un exercice"></div>
    <div class="ctabs ${q.trim() ? 'hide' : ''}" id="exg" style="margin-top:10px">${FAM_PICK.map(g => `<button class="${g[0] === grp ? 'on' : ''}" data-g="${g[0]}">${g[1]}</button>`).join('')}</div>
    <div class="list pkl" id="exr">${res()}</div>`;
  const o = sheet({title: ed.id ? 'Modifier ma séance' : 'Créer une séance', body: body(),
    foot: `<button class="btn go" data-e="save">Enregistrer</button>${ed.id ? '<button class="btn ghost" data-e="rm">Supprimer la séance</button>' : ''}`});
  const reItems = () => { o.sh.querySelector('#myItems').innerHTML = items(); };
  requestAnimationFrame(() => { o.sh.querySelector('.sh-b').scrollTop = 0; });
  const add = id => { ed.items.push(famItemNew(id)); if (q) { q = ''; o.sh.querySelector('#exq').value = ''; o.sh.querySelector('#exg').classList.remove('hide'); o.sh.querySelector('#exr').innerHTML = res(); } reItems(); buzz(10);
    const last = o.sh.querySelector('#myItems .myit:last-child'); last?.classList.add('new'); last?.scrollIntoView({behavior: RM.matches ? 'auto' : 'smooth', block: 'center'}); if (EXF[id].act) setTimeout(() => last?.querySelector('[data-dv]')?.select(), 350); };
  o.sh.addEventListener('input', e => {
    if (e.target.id === 'myn') ed.name = e.target.value;
    else if (e.target.id === 'exq') { q = e.target.value; o.sh.querySelector('#exg').classList.toggle('hide', !!q.trim()); o.sh.querySelector('#exr').innerHTML = res(); }
    else if (e.target.matches('[data-dv]')) { const x = ed.items[Number(e.target.dataset.i)]; const v = durSec(e.target.value, x.du || durBest(x.reps[0])); if (v > 0) x.reps = [v, v]; }
  });
  o.sh.addEventListener('click', async e => {
    if (e.target.closest('[data-act]')) return;
    const pk = e.target.closest('[data-pk]'); if (pk) return add(pk.dataset.pk);
    const gg = e.target.closest('[data-g]'); if (gg) { grp = gg.dataset.g; $$('#exg button', o.sh).forEach(c => c.classList.toggle('on', c === gg)); o.sh.querySelector('#exr').innerHTML = res(); buzz(4); return; }
    const du = e.target.closest('[data-du]');
    if (du) { const x = ed.items[Number(du.dataset.i)], inp = du.closest('.durf').querySelector('[data-dv]'); x.du = du.dataset.du; const v = durSec(inp.value, x.du); if (v > 0) x.reps = [v, v]; $$('button', du.parentNode).forEach(c => c.classList.toggle('on', c === du)); buzz(5); return; }
    const b = e.target.closest('[data-e]'); if (!b) return;
    const i = Number(b.dataset.i), d = Number(b.dataset.d), x = ed.items[i];
    if (b.dataset.e === 'sets') x.sets = clamp(x.sets + d, 1, 8);
    else if (b.dataset.e === 'reps') { const s = EXF[x.ex].unit === 's', st = s ? (x.reps[0] >= 300 ? 60 : x.reps[0] >= 60 ? 15 : 5) : 1, v = clamp(x.reps[0] + d * st, s ? 5 : 1, s ? 3600 : 50); x.reps = [v, v]; }
    else if (b.dataset.e === 'rest') { const L = [0, 15, 30, 45, 60, 75, 90, 120, 150, 180, 240]; x.rest = L[clamp(L.indexOf(x.rest) + d, 0, L.length - 1)] ?? 90; }
    else if (b.dataset.e === 'up') ed.items.splice(i - 1, 0, ed.items.splice(i, 1)[0]);
    else if (b.dataset.e === 'del') { const row = b.closest('.myit'); row.classList.add('out'); buzz(8); await new Promise(r => setTimeout(r, RM.matches ? 0 : 260)); ed.items.splice(i, 1); reItems(); return; }
    else if (b.dataset.e === 'add') return famPicker(id => add(id));
    else if (b.dataset.e === 'save') {
      if (!ed.items.length) return toast('Ajoute au moins un exercice.');
      const name = ed.name.trim() || famAutoName(ed.items);
      if (ed.items.some(x => EXF[x.ex].act && !(x.reps[0] > 0))) return toast('Écris une durée.');
      ed.items.forEach((x, k) => { x.role = k < 2 ? 'main' : 'acc'; });
      const id = ed.id || 'm' + Date.now().toString(36);
      FS.put('mysess', id, {name, sub: 'Ma séance', mine: true, by: 'me', at: ed.at || Date.now(), items: ed.items});
      o.close(); buzz(15); toast(ed.id ? 'Séance modifiée.' : 'Séance créée : elle est dans ton programme. Fais-la glisser sur un jour.'); renderTab(false); return;
    }
    else if (b.dataset.e === 'rm') {
      if (!await ask('Supprimer cette séance ?', 'Tes séances déjà faites restent dans ton historique.', 'Supprimer', 'Garder', true)) return;
      FS.del('mysess', ed.id); o.close(); toast('Séance supprimée.'); renderTab(false); return;
    }
    else return;
    buzz(5); reItems();
  });
}
function famPicker(done) {
  let grp = 'legs', q = '';
  const list = () => {
    if (q.trim()) { const L = famSearchEx(q); return L.length ? L.map(e => exRow(e, 'data-pk')).join('') : `<p class="small muted" style="padding:12px 2px">Rien trouvé pour « ${esc(q)} ».</p>`; }
    const L = famAllEx().filter(e => grp === 'act' ? e.act : !e.act && FAM_PICK.find(g => g[0] === grp)[2].includes(e.pat));
    return L.map(e => exRow(e, 'data-pk')).join('');
  };
  const G = [...FAM_PICK.map(g => [g[0], g[1]]), ['act', 'Activités']];
  const o = sheet({title: 'Ajouter un exercice', body: `<div class="srch">${ic('search')}<input type="search" id="pkq" placeholder="Chercher : vélo, squat…" autocomplete="off" aria-label="Chercher"></div>
    <div class="sg" id="pkg" style="margin-top:10px">${G.map(g => `<button class="${g[0] === grp ? 'on' : ''}" data-g="${g[0]}">${g[1]}</button>`).join('')}</div><div class="list pkl" id="pkl" style="margin-top:10px">${list()}</div>`});
  o.sh.querySelector('#pkq').addEventListener('input', e => { q = e.target.value; o.sh.querySelector('#pkg').classList.toggle('hide', !!q.trim()); o.sh.querySelector('#pkl').innerHTML = list(); });
  o.sh.addEventListener('click', e => {
    if (e.target.closest('[data-act]')) return;
    const g = e.target.closest('[data-g]'), p = e.target.closest('[data-pk]');
    if (g) { grp = g.dataset.g; buzz(5); $$('#pkg button', o.sh).forEach(c => c.classList.toggle('on', c === g)); o.sh.querySelector('#pkl').innerHTML = list(); }
    if (p) { buzz(10); o.close(); done(p.dataset.pk); }
  });
}
// ---------- Noter une activité déjà faite (ex. : le vélo de ce matin) : pas besoin de lancer une séance ----------
ACT['act-log'] = () => {
  let q = '', pick = null, sec = 1800, du = 'min', day = today();
  const res = () => { const L = q.trim() ? famSearchEx(q) : FAM_ACT.map(r => EXF[r[0]]); return L.length ? L.map(e => exRow(e, 'data-ap')).join('') : `<p class="small muted" style="padding:12px 2px">Rien trouvé pour « ${esc(q)} ».</p>`; };
  const body = () => pick ? `<div class="pickd"><span class="badge r">${ic(pick.act ? 'heart' : 'dumb')}</span><b>${esc(pick.n)}</b><button class="link" data-back>Changer</button></div>
      <p class="kick" style="margin-top:14px">Combien de temps ?</p>${durField(sec, du, '')}
      <div class="sg" id="aq" style="margin-top:8px">${[[900, '15 min'], [1800, '30 min'], [2700, '45 min'], [3600, '1 h'], [5400, '1 h 30']].map(([v, l]) => `<button class="${v === sec ? 'on' : ''}" data-q="${v}">${l}</button>`).join('')}</div>
      <p class="kick" style="margin-top:14px">Quand ?</p><div class="sg" id="ad">${[[today(), 'Aujourd\'hui'], [dadd(today(), -1), 'Hier'], [dadd(today(), -2), DAYS[dow(dadd(today(), -2))]]].map(([k, l]) => `<button class="${k === day ? 'on' : ''}" data-day="${k}">${esc(l.charAt(0).toUpperCase() + l.slice(1))}</button>`).join('')}</div>`
    : `<div class="srch">${ic('search')}<input type="search" id="aqq" placeholder="Chercher : vélo, marche, natation…" autocomplete="off" value="${esc(q)}" aria-label="Chercher une activité"></div><div class="list pkl" id="ar" style="margin-top:8px">${res()}</div>`;
  const o = sheet({title: 'Noter une activité', body: body(), foot: '<button class="btn go" data-ok disabled>Enregistrer</button>'});
  const ok = o.sh.querySelector('[data-ok]');
  const re = () => { o.sh.querySelector('.sh-b').innerHTML = body(); ok.disabled = !pick; o.sh.querySelector('.sh-b').firstElementChild?.classList.add('fadein'); };
  o.sh.addEventListener('input', e => {
    if (e.target.id === 'aqq') { q = e.target.value; o.sh.querySelector('#ar').innerHTML = res(); }
    if (e.target.matches('[data-dv]')) { const v = durSec(e.target.value, du); sec = v; ok.disabled = !(v > 0); $$('#aq button', o.sh).forEach(c => c.classList.toggle('on', Number(c.dataset.q) === v)); }
  });
  o.sh.addEventListener('click', e => {
    if (e.target.closest('[data-act]')) return;
    const p = e.target.closest('[data-ap]'); if (p) { pick = EXF[p.dataset.ap]; if (!pick.act) { sec = pick.unit === 's' ? 60 : 600; du = 'min'; } buzz(8); return re(); }
    if (e.target.closest('[data-back]')) { pick = null; return re(); }
    const d = e.target.closest('[data-du]'); if (d) { du = d.dataset.du; const v = durSec(o.sh.querySelector('[data-dv]').value, du); if (v > 0) sec = v; buzz(5); return re(); }
    const qq = e.target.closest('[data-q]'); if (qq) { sec = Number(qq.dataset.q); du = durBest(sec); buzz(5); return re(); }
    const dd = e.target.closest('[data-day]'); if (dd) { day = dd.dataset.day; buzz(5); $$('#ad button', o.sh).forEach(c => c.classList.toggle('on', c === dd)); }
  });
  ok.onclick = () => {
    if (!pick || !(sec > 0)) return;
    const id = famId(), min = Math.max(1, Math.round(sec / 60));
    FS.put('log', id, {date: day, at: new Date().toTimeString().slice(0, 5), sid: 'act', name: pick.n, v: 'full', min, quick: true,
      items: [{ex: pick.id, t: {sets: 1, reps: [sec, sec], rir: null}, sets: [{kg: 0, reps: sec, rir: null, done: true}]}], records: [], ton: 0});
    o.close(); buzz([20, 40, 20]); toast(`${pick.n} · ${famDur(sec)} : c'est noté. Bravo !`); renderTab(false);
  };
};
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
