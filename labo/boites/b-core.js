'use strict';
/* TNR Boîtes · le cœur : outils, données (même compte et mêmes données que TNR Athletics), navigation entre les
   4 boîtes, feuilles qui montent du bas et suivent le doigt, ressorts, appui visible, vibrations rares. */

/* ---------- petits outils ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const QS = new URLSearchParams(location.search);
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
const TEST = LOCAL && QS.has('test');
/* Mode essai : tes vraies données sont lues, mais rien de ce que tu fais n'est envoyé (tout reste sur ce téléphone).
   Allumé d'office dans TNR Athletics 2 (le script d'export met ESSAI_DEF à true). */
const ESSAI_DEF = false;
const ESSAI = TEST ? QS.has('essai') : (() => { try { const v = localStorage.getItem('bx-essai'); return v == null ? ESSAI_DEF : JSON.parse(v) !== false; } catch (e) { return ESSAI_DEF; } })();
const key = d => { const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000); return z.toISOString().slice(0, 10); };
let TODAY = TEST && /^\d{4}-\d\d-\d\d$/.test(QS.get('day') || '') ? QS.get('day') : key(new Date());
const kDate = k => new Date(k + 'T12:00:00');
const addDays = (k, n) => { const d = kDate(k); d.setDate(d.getDate() + n); return key(d); };
const daysBetween = (a, b) => Math.round((kDate(b) - kDate(a)) / 864e5);
const wdOf = k => kDate(k).getDay();
const monday = k => addDays(k, -((wdOf(k) + 6) % 7));
const isoWeek = k => { const d = kDate(k); d.setDate(d.getDate() + 3 - (d.getDay() + 6) % 7); const y = d.getFullYear(), j = new Date(y, 0, 4); const w = 1 + Math.round(((d - j) / 864e5 - 3 + (j.getDay() + 6) % 7) / 7); return y + '-W' + String(w).padStart(2, '0'); };
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const fmtDay = k => kDate(k).toLocaleDateString('fr-FR', {weekday: 'long', day: 'numeric', month: 'long'});
const fmtShort = k => kDate(k).toLocaleDateString('fr-FR', {weekday: 'short', day: 'numeric', month: 'short'}).replace(/\./g, '');
const fmtDM = k => kDate(k).toLocaleDateString('fr-FR', {day: 'numeric', month: 'short'}).replace(/\./g, '');
const wdShort = k => ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'][wdOf(k)];
const fx = (v, n = 0) => v == null || !isFinite(v) ? '–' : Number(v).toLocaleString('fr-FR', {minimumFractionDigits: n, maximumFractionDigits: n});
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sum = a => a.reduce((s, x) => s + (+x || 0), 0);
const mean = a => a.length ? sum(a) / a.length : null;
const sd = a => { if (a.length < 2) return null; const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); };
const median = a => { if (!a.length) return null; const b = [...a].sort((x, y) => x - y), i = b.length >> 1; return b.length % 2 ? b[i] : (b[i - 1] + b[i]) / 2; };
const tmin = s => { const m = String(s || '').match(/^(\d{1,2})[:h](\d{2})/); return m ? +m[1] * 60 + +m[2] : null; };
// L'heure à la française, comme on la dit : « 23 h 30 », « 0 h 15 ».
const hfr = m => { if (m == null || !isFinite(m)) return '–'; m = ((Math.round(m) % 1440) + 1440) % 1440; const h = Math.floor(m / 60), mm = m % 60; return h + ' h' + (mm ? ' ' + String(mm).padStart(2, '0') : ''); };
const hm = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
const durH = h => { if (h == null || !isFinite(h)) return '–'; const m = Math.round(h * 60); return Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0'); };
const uid = () => Date.now().toString(36).slice(-6) + Math.random().toString(36).slice(2, 8);
const nowISO = () => new Date().toISOString();
const plural = (n, s, p = s + 's') => n > 1 ? p : s;
const store = {get(k, d) { try { const v = localStorage.getItem('bx-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('bx-' + k, JSON.stringify(v)); } catch (e) {} }};
const RM = matchMedia('(prefers-reduced-motion: reduce)');
const PC = matchMedia('(min-width: 900px)');

/* ---------- icônes (traits de 2 px, 24 × 24) ---------- */
const IC = {
  compass: '<circle cx="12" cy="12" r="9"/><path d="M15.6 8.4 13.2 13.2 8.4 15.6 10.8 10.8Z" fill="currentColor" stroke="none"/>',
  track: '<rect x="2.5" y="6.5" width="19" height="11" rx="5.5"/><rect x="6.5" y="9.6" width="11" height="4.8" rx="2.4"/>',
  bowl: '<path d="M3 12h18a9 8 0 0 1-18 0Z"/><path d="M12.5 9c0-3 2-5.2 5-5.2 0 3-2 5.2-5 5.2Z"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>',
  cal7: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/><text x="12" y="18.3" font-size="7.8" font-weight="800" text-anchor="middle" fill="currentColor" stroke="none" font-family="system-ui,sans-serif">7</text>',
  cal30: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/><text x="12" y="18.1" font-size="6.8" font-weight="800" text-anchor="middle" fill="currentColor" stroke="none" font-family="system-ui,sans-serif">30</text>',
  chat: '<path d="M4 5h16a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 20 17h-9.5L6 20.5V17H4a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 4 5Z"/><path d="M12 7.6l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9Z" fill="currentColor" stroke="none"/>',
  watch: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.5V9.6M9.6 2.6h4.8M12 2.6V6M18.3 7.2l1.5-1.5"/>',
  plan: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 9.5h17M8 3v4M16 3v4M8.6 14.6l2.3 2.3 4.6-4.6"/>',
  cam: '<rect x="2.5" y="6.5" width="13" height="11" rx="2.5"/><path d="M15.5 10.4l6-3.4v10l-6-3.4Z"/>',
  gauge: '<path d="M4.3 17.8a8.6 8.6 0 1 1 15.4 0"/><path d="M12 14l4.2-4.6"/><circle cx="12" cy="14" r="1.5" fill="currentColor" stroke="none"/>',
  trophy: '<path d="M7.5 4h9v4.5a4.5 4.5 0 0 1-9 0Z"/><path d="M7.5 6H5a2.5 2.5 0 0 0 2.8 3.6M16.5 6H19a2.5 2.5 0 0 1-2.8 3.6M12 13v3.5M8.5 20.5h7M9.8 16.5h4.4"/>',
  fork: '<path d="M7 3v7M4.5 3v4.5a2.5 2.5 0 0 0 5 0V3M7 10v11M17.5 3c-2.2 1.1-3.3 3.6-3.3 7h3.3v11"/>',
  book: '<path d="M3.5 5.5h6A2.5 2.5 0 0 1 12 8v12a2 2 0 0 0-2-2H3.5ZM20.5 5.5h-6A2.5 2.5 0 0 0 12 8v12a2 2 0 0 1 2-2h6.5Z"/>',
  bag: '<path d="M5 8.5h14l-1.1 10.8a1.6 1.6 0 0 1-1.6 1.4H7.7a1.6 1.6 0 0 1-1.6-1.4Z"/><path d="M9 8.5V7a3 3 0 0 1 6 0v1.5"/>',
  scale: '<rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><path d="M8.3 9.6a5.2 5.2 0 0 1 7.4 0"/><path d="M12 11l1.6-2"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20Z"/><path d="M6.2 12.6h3.1l1.4-2.4 2 4.3 1.4-1.9h3.7"/>',
  body: '<circle cx="12" cy="4.8" r="2.1"/><path d="M5.5 9h13M12 9v5.2M12 14.2 9 21M12 14.2l3 6.8"/><circle cx="15.8" cy="17.6" r="1.6" fill="currentColor" stroke="none"/>',
  wave: '<path d="M3 9.5c2.4-2 4.6-2 7 0s4.6 2 7 0c1.2-1 2.6-1.4 4-1.2M3 15c2.4-2 4.6-2 7 0s4.6 2 7 0c1.2-1 2.6-1.4 4-1.2"/>',
  trend: '<path d="M3.5 18l5.2-5.6 3.6 3.1 7.4-8.3"/><path d="M15.2 7.2h4.5v4.5"/>',
  arrow: '<path d="M4 12h15M13 6l6 6-6 6"/>',
  back: '<path d="M20 12H5M11 6l-6 6 6 6"/>',
  chev: '<path d="M9 5l7 7-7 7"/>',
  down: '<path d="M5 9l7 7 7-7"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M21.2 12h-2.6M5.4 12H2.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8M18.5 18.5l-1.8-1.8M7.3 7.3 5.5 5.5"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  play: '<path d="M7 5v14l12-7Z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 13V9M9.5 2.5h5"/>',
  drop: '<path d="M12 3s6.5 7 6.5 11.3A6.5 6.5 0 0 1 5.5 14.3C5.5 10 12 3 12 3Z"/>',
  bed: '<path d="M3 18v-7M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="1.8"/>',
  alert: '<path d="M12 3.5 22 20H2Z"/><path d="M12 10v4.5M12 17.2v.3"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z"/>',
  speaker: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4Z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16Z"/><path d="M13.5 6.5l4 4"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>',
  restore: '<path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v4.5h4.5"/>',
  bolt: '<path d="M13 2.5 4.5 13.5h6L10 21.5l8.5-11h-6Z"/>',
  shoe: '<path d="M3 16.5h17.5a1.5 1.5 0 0 0 0-3l-6-1.5L11 7H8l-1 3-4 1Z"/><path d="M3 19h18"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4.5 15v4.5h15V15"/>',
  pill: '<rect x="3" y="9" width="18" height="6" rx="3" transform="rotate(-35 12 12)"/><path d="M9.5 8.3l5 7.4"/>',
  note: '<path d="M6 3.5h9l4 4v13H6Z"/><path d="M15 3.5v4h4M9 12h7M9 15.5h7"/>',
  sync: '<path d="M20 11a8 8 0 0 0-14.3-4.3M4 13a8 8 0 0 0 14.3 4.3"/><path d="M4.5 3.5v4h4M19.5 20.5v-4h-4"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M5 15.5V5.5A1.5 1.5 0 0 1 6.5 4h9.5"/>',
  bin: '<path d="M4 7h16l-1.5 13h-13Z"/><path d="M9 4h6v3"/>',
  ruler: '<rect x="2.5" y="8" width="19" height="8" rx="1.5"/><path d="M6 8v3M9.5 8v4M13 8v3M16.5 8v4"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1" fill="currentColor"/><circle cx="4" cy="12" r="1" fill="currentColor"/><circle cx="4" cy="18" r="1" fill="currentColor"/>'
};
const ic = (n, cls = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${cls ? ` class="${cls}"` : ''}>${IC[n] || ''}</svg>`;

/* ---------- fiabilité de chaque chiffre : « sûr » ou « à confirmer » ---------- */
const rel = (ok, txt) => `<span class="rel${ok ? '' : ' c'}" title="${ok ? 'Mesure fiable' : 'Mesure à confirmer'}">${txt || (ok ? 'sûr' : 'à confirmer')}</span>`;

/* ---------- les données : mêmes documents que TNR Athletics ---------- */
const D = {g: {}, w: {}, manual: {}, logs: {}, plans: {}, fuel: {}, foods: {}, reports: [], tset: {}, app: {}, fset: {}, blood: {}, jumps: [], planning: null,
  analysis: null, coach: null, profile: null, tdv: null, status: null, sync: {}, bx: {}, screenph: {}, rd: {}, fresh: false};
let DB = null;
const RENDER = new Set();
function subscribe(db) {
  const done = k => { D.rd[k] = true; if (k === 'manual' || k === 'g') readyCheck(); dirty(); };
  const months = (col, target) => db.collection(col).onSnapshot(snap => {
    const o = {}; let own = null;
    snap.docs.forEach(d => { const x = d.data() || {}; Object.assign(o, x.days || {}); if (x.hrMax) D.hrMax = x.hrMax; if (x.syncedAt && (!own || x.syncedAt > own)) own = x.syncedAt; });
    D[target] = o; D.sync[col] = own; if (!snap.metadata?.fromCache) D.fresh = true; done(target);
  }, () => done(target));
  months('garmin', 'g'); months('withings', 'w');
  const col = (name, target, fn) => db.collection(name).onSnapshot(snap => {
    const o = {}; snap.docs.forEach(d => { o[d.id] = d.data(); }); D[target] = fn ? fn(o) : o; done(target);
  }, () => done(target));
  col('manual', 'manual'); col('training', 'logs'); col('plans', 'plans'); col('fuel', 'fuel'); col('foods', 'foods');
  col('reports', 'reports', o => Object.entries(o).map(([id, r]) => ({id, ...r})).sort((a, b) => b.id.localeCompare(a.id)));
  col('screenph', 'screenph');
  const doc = (path, target, fn) => db.doc(path).onSnapshot(s => { const d = s.exists ? s.data() : null; D[target] = fn ? fn(d) : (d || {}); done(target); }, () => done(target));
  doc('settings/training', 'tset'); doc('settings/app', 'app'); doc('settings/fuel', 'fset'); doc('settings/blood', 'blood');
  doc('settings/jumps', 'jumps', d => d?.list || []); doc('settings/planning', 'planning', d => d); doc('settings/boites', 'bx');
  doc('analysis/latest', 'analysis', d => d); doc('analysis/coach', 'coach', d => d); doc('profile/main', 'profile', d => d);
  doc('tdv/main', 'tdv', d => d); doc('status/sync', 'status', d => d);
}

/* Écrire : le document entier, comme TNR Athletics (la couche de données garde les changements faits ailleurs).
   Sans réseau, l'écriture attend dans une file et repart toute seule au retour du réseau. */
const OUT = store.get('outbox', []);
const localPut = (path, data) => {
  const [c, id] = path.split('/');
  if (c === 'settings' || c === 'analysis' || c === 'profile' || c === 'tdv' || c === 'status') {
    const map = {'settings/training': 'tset', 'settings/app': 'app', 'settings/fuel': 'fset', 'settings/blood': 'blood', 'settings/boites': 'bx', 'settings/planning': 'planning'};
    if (map[path]) D[map[path]] = data;
    if (path === 'settings/jumps') D.jumps = data.list || [];
  } else if (c === 'training') D.logs = {...D.logs, [id]: data};
  else if (c === 'reports') { D.reports = [{id, ...data}, ...D.reports.filter(r => r.id !== id)].sort((a, b) => b.id.localeCompare(a.id)); }
  else if (D[c] && typeof D[c] === 'object') D[c] = {...D[c], [id]: data};
};
async function dbSet(path, data) {
  data = {...data, updatedAt: nowISO()};
  localPut(path, data); dirty();
  if (!DB) return;
  try { await DB.doc(path).set(data); }
  catch (e) { OUT.push({path, data}); store.set('outbox', OUT.slice(-60)); toast('Pas de réseau : enregistré sur le téléphone, envoyé au retour du réseau'); }
}
async function flushOut() {
  if (!DB || !OUT.length || !navigator.onLine) return;
  while (OUT.length) { const w = OUT[0]; try { await DB.doc(w.path).set(w.data); OUT.shift(); store.set('outbox', OUT); } catch (e) { return; } }
}
addEventListener('online', flushOut); setInterval(flushOut, 30000);

/* ---------- les ressorts : partent de la position et de la vitesse du moment, interruptibles ---------- */
// response = temps pour arriver (s) ; damping = 1 : sans rebond (par défaut), 0,8 : petit rebond après un geste lancé.
function spring(o) {
  let x = o.from, v = o.v || 0, raf = 0, last = 0, stopped = false;
  const to = o.to, k = (2 * Math.PI / (o.response || .34)) ** 2, c = 2 * (o.damping ?? 1) * Math.sqrt(k);
  if (RM.matches) { o.onUpdate(to); o.onDone?.(); return {stop() {}, get x() { return to; }, get v() { return 0; }}; }
  const step = t => {
    if (stopped) return;
    let dt = last ? Math.min(.064, (t - last) / 1000) : 1 / 60; last = t;
    while (dt > 0) { const h = Math.min(dt, 1 / 240); const a = -k * (x - to) - c * v; v += a * h; x += v * h; dt -= h; }
    if (Math.abs(x - to) < (o.eps ?? .4) && Math.abs(v) < (o.veps ?? 4)) { x = to; v = 0; o.onUpdate(x); o.onDone?.(); return; }
    o.onUpdate(x); raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  return {stop() { stopped = true; cancelAnimationFrame(raf); }, get x() { return x; }, get v() { return v; }};
}
// Où un geste lancé s'arrêterait (formule d'Apple, comme le défilement).
const project = (v, d = .998) => (v / 1000) * d / (1 - d);
const rubber = (o, dim, c = .55) => (o * dim * c) / (dim + c * Math.abs(o));
// Vitesse du doigt sur les 80 dernières ms.
function velo(hist) { const n = hist.length; if (n < 2) return 0; const a = hist.find(p => hist[n - 1].t - p.t <= 80) || hist[0], b = hist[n - 1]; const dt = (b.t - a.t) / 1000; return dt > 0 ? (b.p - a.p) / dt : 0; }

/* ---------- vibrations : seulement aux moments qui comptent ---------- */
const hap = kind => { if (store.get('hap', true) === false || !navigator.vibrate || navigator.userActivation?.hasBeenActive === false) return; try { navigator.vibrate({tick: 5, ok: 12, done: [14, 70, 20], warn: [24, 90, 24]}[kind] || 8); } catch (e) {} };

/* ---------- appui : la pression se voit dès que le doigt touche ---------- */
(() => {
  let el = null, sx = 0, sy = 0;
  const off = () => { if (el) { el.classList.remove('down'); el = null; } };
  addEventListener('pointerdown', e => {
    const t = e.target.closest?.('button,[data-act],.prs,a.btn'); if (!t || t.disabled) return;
    off(); el = t; sx = e.clientX; sy = e.clientY; t.classList.add('prs', 'down');
  }, {passive: true});
  addEventListener('pointermove', e => { if (el && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) off(); }, {passive: true});
  ['pointerup', 'pointercancel', 'blur'].forEach(n => addEventListener(n, () => setTimeout(off, 60), {passive: true}));
  addEventListener('scroll', off, {passive: true, capture: true});
})();

/* ---------- message en bas, avec « Annuler » quand il faut ---------- */
let toastT = 0;
function toast(msg, o = {}) {
  const el = $('#toast'); if (!el) return;
  el.innerHTML = esc(msg) + (o.undo ? ' <button type="button" data-act="toastUndo">Annuler</button>' : '');
  toast.undo = o.undo || null; el.classList.add('on'); clearTimeout(toastT);
  toastT = setTimeout(() => { el.classList.remove('on'); toast.undo = null; }, o.ms || (o.undo ? 5200 : 3000));
}

/* ---------- actions : un seul écouteur, chaque bouton dit son action (data-act) ---------- */
const ACT = {};
ACT.toastUndo = () => { const u = toast.undo; toast.undo = null; $('#toast').classList.remove('on'); u?.(); };
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
  const fn = ACT[el.dataset.act]; if (!fn) return;
  e.preventDefault(); fn(el, e);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (SH.length) closeSheet(); return; }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('[data-act]:not(button):not(input):not(textarea)')) { e.preventDefault(); e.target.click(); }
});

/* ---------- les boîtes et leurs outils ---------- */
const BOXES = {};   // B, T, N, R : {name, icon, tabs: [[id, nom, icône, rendu]]}
const ORDER = ['B', 'T', 'N', 'R'];
const NAV = {box: store.get('box', 'B'), tab: store.get('tabs', {}), scroll: {}};
if (!ORDER.includes(NAV.box)) NAV.box = 'B';
const curTab = b => { const t = NAV.tab[b], L = BOXES[b]?.tabs || []; return L.find(x => x[0] === t) ? t : L[0]?.[0]; };
const DIRTY = new Set(ORDER);
let readyShown = false;
function dirty(b) { (b ? [b] : ORDER).forEach(x => DIRTY.add(x)); schedule(); }
let rafR = 0;
function schedule() { if (rafR) return; rafR = requestAnimationFrame(() => { rafR = 0; paintAll(); }); }
// Une boîte se redessine seulement si elle est visible (ou voisine pendant un glissé) et si on n'écrit pas dedans.
function paintAll() {
  if (!readyShown) return;
  const i = ORDER.indexOf(NAV.box);
  for (const b of ORDER) { const j = ORDER.indexOf(b); if (Math.abs(j - i) <= (SWIPE.on ? 1 : 0) && DIRTY.has(b)) paint(b); }
  if (SH.length) sheetRender();
  if (LIVE_R) LIVE_R();
}
function paint(b, anim) {
  const box = $(`.box[data-box="${b}"]`); if (!box) return;
  const a = document.activeElement;
  if (a && box.contains(a) && a.matches('input,textarea,select')) { a.addEventListener('blur', () => dirty(b), {once: true}); return; }
  const t = curTab(b), def = BOXES[b].tabs.find(x => x[0] === t);
  let html = '';
  try { html = def[3](); } catch (err) { console.error(err); html = `<div class="card alert"><b>Un bloc n'a pas pu s'afficher.</b><p class="small muted">${esc(err.message)}</p></div>`; }
  const pane = box.querySelector('.pane'), prev = !anim && pane.dataset.tab === t ? keepVals(pane) : null;
  pane.innerHTML = html; pane.dataset.tab = t;
  if (anim && !RM.matches) { pane.classList.remove('in'); void pane.offsetWidth; pane.classList.add('in'); }
  DIRTY.delete(b);
  afterPaint(box, prev);
}
// Ce qui s'anime une fois dessiné : les arcs se remplissent.
// Fait défiler seulement la zone qui défile (la boîte, la fiche, la séance), jamais la page :
// scrollIntoView décalait aussi #boxes sur le côté, et l'écran devenait vide.
function scrollToEl(el, block = 'center') {
  if (!el) return;
  let p = el.parentElement;
  while (p && p !== document.body) { const o = getComputedStyle(p).overflowY; if ((o === 'auto' || o === 'scroll') && p.scrollHeight > p.clientHeight) break; p = p.parentElement; }
  if (!p || p === document.body) return;
  const r = el.getBoundingClientRect(), pr = p.getBoundingClientRect(), off = r.top - pr.top + p.scrollTop;
  p.scrollTo({top: Math.max(0, block === 'start' ? off - 12 : off - (p.clientHeight - r.height) / 2), behavior: RM.matches ? 'auto' : 'smooth'});
}
// Avant de redessiner après un changement de données : on note où en sont les anneaux et les barres,
// pour aller de l'ancienne valeur à la nouvelle au lieu de repartir de zéro.
function keepVals(root) {
  if (!root?.firstElementChild) return null;
  return {r: [...root.querySelectorAll('.ring .rv')].map(c => parseFloat(getComputedStyle(c).strokeDashoffset)),
    b: [...root.querySelectorAll('.bar i')].map(i => { const w = i.parentElement?.clientWidth; return w ? i.getBoundingClientRect().width / w : null; })};
}
// Une liste « voir plus » ouverte reste ouverte quand la page se redessine.
const KEEP_OPEN = new Set();
document.addEventListener('toggle', e => { const k = e.target?.dataset?.keep; if (k) e.target.open ? KEEP_OPEN.add(k) : KEEP_OPEN.delete(k); }, true);
function afterPaint(root, prev) {
  const R = [...root.querySelectorAll('.ring .rv[data-off]')];
  root.classList.toggle('quiet', !!prev);
  if (prev) {
    R.forEach((c, k) => { const o = prev.r[k]; if (Number.isFinite(o)) { c.style.transition = 'none'; c.style.strokeDashoffset = o; } });
    if (!RM.matches) root.querySelectorAll('.bar i').forEach((i, k) => { const o = prev.b[k]; if (o == null) return; const to = i.style.width; i.style.transition = 'none'; i.style.width = o * 100 + '%'; void i.offsetWidth; i.style.transition = 'width .4s cubic-bezier(.2,.8,.3,1)'; i.style.width = to; });
    void root.offsetWidth; R.forEach(c => { c.style.transition = ''; });
  }
  requestAnimationFrame(() => R.forEach(c => { c.style.strokeDashoffset = c.dataset.off; c.removeAttribute('data-off'); }));
}
function go(b, tab, o = {}) {
  if (!BOXES[b]) return;
  const box = $(`.box[data-box="${NAV.box}"]`);
  if (box) NAV.scroll[NAV.box + '/' + curTab(NAV.box)] = box.scrollTop;
  const changedBox = b !== NAV.box;
  if (tab) NAV.tab[b] = tab;
  NAV.box = b; store.set('box', b); store.set('tabs', NAV.tab);
  document.body.dataset.box = b;
  dockRender(); swRender();
  // noSlide = on saute sans animation (ouverture de l'appli, raccourcis) : la piste doit quand même aller sur la boîte.
  if (o.noSlide) { SWIPE.anim?.stop(); SWIPE.anim = null; setTrack(-ORDER.indexOf(b) * innerWidth); } else slideTo(ORDER.indexOf(b), o.v || 0);
  paint(b, !changedBox && !!tab);
  const nb = $(`.box[data-box="${b}"]`);
  if (nb) nb.scrollTop = o.top ? 0 : (NAV.scroll[b + '/' + curTab(b)] || 0);
  bgSet(ORDER.indexOf(b));
}
function dockRender() {
  const b = NAV.box, t = curTab(b);
  $('#dock .dk').innerHTML = BOXES[b].tabs.map(([id, n, i]) => `<button type="button" data-act="tab" data-tab="${id}" aria-current="${id === t}">${ic(i)}<span>${esc(n)}</span></button>`).join('');
}
ACT.tab = el => {
  const t = el.dataset.tab, b = NAV.box;
  if (t === curTab(b)) { const box = $(`.box[data-box="${b}"]`); box.scrollTo({top: 0, behavior: RM.matches ? 'auto' : 'smooth'}); return; }
  go(b, t);
};
function swRender() {
  const i = ORDER.indexOf(NAV.box);
  $$('.sw button').forEach((x, j) => x.setAttribute('aria-current', String(j === i)));
  thumbAt(i);
}
const thumbAt = f => { const t = $('.sw .thumb'); if (t) t.style.transform = `translateX(${f * 100}%)`; };
ACT.box = el => { const b = el.dataset.box; if (b === NAV.box) { const box = $(`.box[data-box="${b}"]`); box.scrollTo({top: 0, behavior: RM.matches ? 'auto' : 'smooth'}); return; } go(b); };

/* ---------- glisser d'une boîte à l'autre ---------- */
const SWIPE = {on: false, x: 0, anim: null};
function trackX() { return SWIPE.x; }
function setTrack(x) {
  SWIPE.x = x; const W = innerWidth;
  const tr = $('#track'); if (tr) tr.style.transform = `translate3d(${x}px,0,0)`;
  const f = clamp(-x / W, 0, 3); thumbAt(f); bgMix(f);
}
function slideTo(i, v = 0) {
  SWIPE.anim?.stop(); const W = innerWidth, to = -i * W;
  if (Math.abs(SWIPE.x - to) < 1) { setTrack(to); return; }
  SWIPE.anim = spring({from: SWIPE.x, to, v, response: .36, damping: 1, onUpdate: setTrack, onDone: () => { SWIPE.anim = null; }});
}
addEventListener('resize', () => { SWIPE.anim?.stop(); setTrack(-ORDER.indexOf(NAV.box) * innerWidth); });
// Filet pour les vieux iPhone (sans overflow: clip) : #boxes ne doit jamais rester décalé.
$('#boxes')?.addEventListener('scroll', e => { const b = e.currentTarget; if (b.scrollLeft || b.scrollTop) b.scrollTo(0, 0); });
(() => {
  let s = null;
  const el = () => $('#boxes');
  addEventListener('pointerdown', e => {
    if (!readyShown || SH.length || LIVE_R || e.button > 0 || !e.isPrimary) return;
    if (!el()?.contains(e.target) || e.target.closest('[data-noswipe],input,textarea,select,video,.live')) return;
    s = {x0: e.clientX, y0: e.clientY, id: e.pointerId, dir: 0, base: SWIPE.x, hist: [{p: e.clientX, t: e.timeStamp}]};
  }, {passive: true});
  addEventListener('pointermove', e => {
    if (!s || e.pointerId !== s.id) return;
    const dx = e.clientX - s.x0, dy = e.clientY - s.y0;
    if (!s.dir) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { s = null; return; }
      if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.25) {
        s.dir = 1; SWIPE.on = true; SWIPE.anim?.stop(); s.base = SWIPE.x - dx;
        const i = ORDER.indexOf(NAV.box); [i - 1, i + 1].forEach(j => { const b = ORDER[j]; if (b && DIRTY.has(b)) paint(b); });
        try { el().setPointerCapture(e.pointerId); } catch (err) {}
      } else return;
    }
    s.hist.push({p: e.clientX, t: e.timeStamp}); if (s.hist.length > 8) s.hist.shift();
    const W = innerWidth, min = -(ORDER.length - 1) * W;
    let x = s.base + dx;
    if (x > 0) x = rubber(x, W); else if (x < min) x = min - rubber(min - x, W);
    setTrack(x);
  }, {passive: true});
  const end = e => {
    if (!s || e.pointerId !== s.id) return;
    const was = s.dir; const v = velo(s.hist); s = null;
    if (!was) return;
    SWIPE.on = false;
    const W = innerWidth, i0 = ORDER.indexOf(NAV.box), proj = SWIPE.x + project(v, .99);
    let i = Math.round(-proj / W); i = clamp(i, Math.max(0, i0 - 1), Math.min(ORDER.length - 1, i0 + 1));
    if (ORDER[i] !== NAV.box) { hap('tick'); go(ORDER[i], null, {v}); } else slideTo(i, v);
  };
  addEventListener('pointerup', end, {passive: true}); addEventListener('pointercancel', end, {passive: true});
})();

/* ---------- le fond : uni, dessin ou photo de nature (choisi dans les Réglages) ---------- */
const fade = u => `<linearGradient id="${u}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a0e15" stop-opacity="0"/><stop offset="1" stop-color="#0a0e15"/></linearGradient>`;
const ART = {
  B: u => `<svg viewBox="0 0 300 380" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${u}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#18223d"/><stop offset=".5" stop-color="#6d5a7e"/><stop offset=".78" stop-color="#e9a987"/><stop offset="1" stop-color="#f6cfa8"/></linearGradient>${fade(u)}</defs><rect width="300" height="380" fill="url(#${u}a)"/><circle cx="196" cy="258" r="40" fill="#ffd9b8" opacity=".25"/><circle cx="196" cy="258" r="26" fill="#ffe4c6" opacity=".9"/><path d="M0 262C30 250 44 222 70 220C92 218 104 244 128 240C150 236 160 204 186 202C214 200 228 236 252 232C272 229 286 214 300 210V380H0Z" fill="#8c7590" opacity=".72"/><path d="M0 292C26 280 48 258 74 260C102 262 118 288 146 284C176 280 192 254 220 256C248 258 268 282 300 276V380H0Z" fill="#4e4766"/><path d="M0 322C40 302 82 300 120 312C160 324 200 300 240 298C266 297 286 304 300 308V380H0Z" fill="#272a42"/><rect y="280" width="300" height="100" fill="url(#${u}f)"/></svg>`,
  T: u => `<svg viewBox="0 0 300 380" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${u}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#141a32"/><stop offset=".52" stop-color="#743c4b"/><stop offset=".8" stop-color="#e2704f"/><stop offset="1" stop-color="#f5a56d"/></linearGradient>${fade(u)}</defs><rect width="300" height="380" fill="url(#${u}a)"/><circle cx="86" cy="262" r="46" fill="#ffc590" opacity=".22"/><circle cx="86" cy="262" r="30" fill="#ffcf9c" opacity=".92"/><path d="M0 266C50 254 92 262 140 254C190 246 240 258 300 249V380H0Z" fill="#5b3147" opacity=".86"/><path d="M0 290C60 280 120 287 170 279C220 271 262 281 300 277V380H0Z" fill="#2e2236"/><path d="M-30 392C50 336 150 304 330 294" stroke="#b85d45" stroke-width="30" fill="none" opacity=".62"/><path d="M-30 380C50 326 150 296 330 287" stroke="#f3c7a8" stroke-width="1.2" fill="none" opacity=".55"/><path d="M-30 404C50 346 150 312 330 301" stroke="#f3c7a8" stroke-width="1.2" fill="none" opacity=".55"/><rect y="280" width="300" height="100" fill="url(#${u}f)"/></svg>`,
  N: u => `<svg viewBox="0 0 300 380" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${u}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#172a3c"/><stop offset=".52" stop-color="#58847f"/><stop offset=".82" stop-color="#d6d09f"/><stop offset="1" stop-color="#efe5bb"/></linearGradient>${fade(u)}</defs><rect width="300" height="380" fill="url(#${u}a)"/><circle cx="222" cy="250" r="44" fill="#fff6d6" opacity=".22"/><circle cx="222" cy="250" r="24" fill="#fff4cf" opacity=".88"/><path d="M0 262C44 246 92 250 138 258C184 266 232 244 300 248V380H0Z" fill="#86ad7e" opacity=".72"/><path d="M0 286C56 272 110 280 160 288C210 296 252 278 300 280V380H0Z" fill="#577f54"/><path d="M0 312C70 296 150 300 220 312C252 318 280 314 300 310V380H0Z" fill="#33503a"/><path d="M-10 336C80 318 190 320 310 334M-10 352C80 334 190 336 310 350M-10 368C80 350 190 352 310 366" stroke="#77a26a" stroke-width="2" fill="none" opacity=".5"/><rect y="280" width="300" height="100" fill="url(#${u}f)"/></svg>`,
  R: u => `<svg viewBox="0 0 300 380" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${u}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#04070f"/><stop offset=".6" stop-color="#0f1a31"/><stop offset="1" stop-color="#22375b"/></linearGradient>${fade(u)}</defs><rect width="300" height="380" fill="url(#${u}a)"/><g fill="#dfe8ff"><circle cx="30" cy="40" r="1.1" opacity=".8"/><circle cx="74" cy="78" r=".8" opacity=".6"/><circle cx="120" cy="30" r="1" opacity=".7"/><circle cx="150" cy="96" r=".7" opacity=".5"/><circle cx="262" cy="46" r="1.1" opacity=".8"/><circle cx="276" cy="120" r=".8" opacity=".55"/><circle cx="46" cy="140" r=".8" opacity=".5"/><circle cx="104" cy="160" r="1" opacity=".6"/><circle cx="246" cy="170" r=".7" opacity=".5"/><circle cx="18" cy="200" r=".8" opacity=".45"/></g><circle cx="250" cy="58" r="24" fill="#8fb6f0" opacity=".07"/><circle cx="250" cy="58" r="13" fill="#eef3ff"/><path d="M0 238C34 222 58 196 92 198C120 200 132 226 160 222C190 218 206 190 236 192C262 194 282 214 300 220V262H0Z" fill="#17233b"/><rect y="258" width="300" height="122" fill="#0c1528"/><g fill="#cfe0ff"><rect x="238" y="266" width="24" height="2" rx="1" opacity=".45"/><rect x="234" y="276" width="32" height="2" rx="1" opacity=".32"/><rect x="242" y="287" width="18" height="2" rx="1" opacity=".26"/><rect x="236" y="298" width="28" height="2" rx="1" opacity=".18"/></g><rect y="280" width="300" height="100" fill="url(#${u}f)"/></svg>`
};
const UNI = {B: '#f2c6a0', T: '#ef7b53', N: '#a6d39a', R: '#8fb6f0'};
const BG = {mode: store.get('bg', 'photo'), set: store.get('bgset', 'a')};
function bgBuild() {
  const el = $('#bg'); el.dataset.mode = BG.mode;
  el.innerHTML = ORDER.map((b, i) => `<div class="bgl" data-i="${i}">${BG.mode === 'photo' ? `<img src="fonds/${b.toLowerCase()}-${BG.set}.jpg" alt="" decoding="async"${i === ORDER.indexOf(NAV.box) ? '' : ' loading="lazy"'}>` :
    BG.mode === 'dessin' ? ART[b]('art' + b) : `<div class="uni" style="background:radial-gradient(120% 60% at 50% -10%,${UNI[b]}2e,transparent 60%),#0a0e15"></div>`}</div>`).join('');
  bgMix(ORDER.indexOf(NAV.box));
}
function bgMix(f) { $$('#bg .bgl').forEach((l, i) => { const o = clamp(1 - Math.abs(f - i), 0, 1); l.style.opacity = o; }); }
const bgSet = i => bgMix(i);

/* ---------- feuilles qui montent du bas et suivent le doigt ---------- */
const SH = [];
let LIVE_R = null;
function openSheet(o) {
  const root = $('#sheets'), wrap = document.createElement('div');
  wrap.className = 'sw-wrap';
  wrap.innerHTML = `<div class="scrim"></div><div class="sheet${o.full ? ' full' : ''}" role="dialog" aria-modal="true" aria-label="${esc(o.title)}">
    <div class="grab" aria-hidden="true"></div><div class="sh"><h2>${esc(o.title)}</h2><button type="button" class="x" data-act="sheetClose" aria-label="Fermer">${ic('x')}</button></div>
    <div class="sb"></div>${o.foot ? '<div class="foot"></div>' : ''}</div>`;
  root.appendChild(wrap);
  const S = {...o, wrap, sheet: wrap.querySelector('.sheet'), scrim: wrap.querySelector('.scrim'), y: 0, h: 0, anim: null};
  SH.push(S);
  sheetRender(S);
  S.h = S.sheet.offsetHeight || innerHeight;
  sheetY(S, S.h);
  S.anim = spring({from: S.h, to: 0, response: .34, damping: 1, onUpdate: y => sheetY(S, y), onDone: () => { S.anim = null; S.sheet.querySelector('[autofocus]')?.focus({preventScroll: true}); }});
  sheetDrag(S);
  S.scrim.addEventListener('click', () => closeSheet());
  try { history.pushState({sheet: SH.length}, ''); } catch (e) {}
  return S;
}
function sheetY(S, y) {
  S.y = y; S.sheet.style.transform = PC.matches ? `translate(-50%,${y}px)` : `translate3d(0,${y}px,0)`;
  S.scrim.style.opacity = clamp(1 - y / Math.max(1, S.h), 0, 1);
}
function sheetRender(S) {
  const list = S ? [S] : SH;
  for (const s of list) {
    const sb = s.wrap.querySelector('.sb'), a = document.activeElement;
    if (!S && (s.noAuto || (a && sb.contains(a) && a.matches('input,textarea,select')))) continue;
    const top = sb.scrollTop, prev = keepVals(sb);
    try { sb.innerHTML = s.render(s); } catch (err) { console.error(err); sb.innerHTML = `<div class="card alert">${esc(err.message)}</div>`; }
    if (s.foot) { try { s.wrap.querySelector('.foot').innerHTML = s.foot(s); } catch (err) { console.error(err); } }
    sb.scrollTop = top; afterPaint(sb, prev);
    try { s.after?.(s, sb); } catch (err) { console.error(err); }
    if (s.title !== s._t) { s.wrap.querySelector('.sh h2').textContent = s.title; s._t = s.title; }
  }
}
function closeSheet(o = {}) {
  const S = SH.at(-1); if (!S) return;
  if (S.closing) return;
  if (S.canClose && !o.force && S.canClose() === false) return;
  S.closing = true; SH.pop();
  S.anim?.stop();
  S.h = S.sheet.offsetHeight || S.h;
  const done = () => { S.wrap.remove(); S.onClose?.(S); };
  S.anim = spring({from: S.y, to: S.h + 20, v: o.v || 0, response: .3, damping: 1, onUpdate: y => sheetY(S, y), onDone: done});
  if (!o.fromPop) { try { if (history.state?.sheet) { IGNORE_POP++; history.back(); } } catch (e) {} }
}
let IGNORE_POP = 0;
addEventListener('popstate', () => {
  if (IGNORE_POP) { IGNORE_POP--; return; }
  if (SH.length) closeSheet({fromPop: true, force: true}); else if (LIVE_R) ACT.liveMin?.();
});
ACT.sheetClose = () => closeSheet();
// Tirer la feuille vers le bas : elle suit le doigt ; lâchée vite ou assez bas, elle se ferme ; sinon elle remonte.
function sheetDrag(S) {
  let d = null;
  const sb = S.sheet.querySelector('.sb');
  S.sheet.addEventListener('pointerdown', e => {
    if (e.button > 0 || S.closing) return;
    const onHead = !!e.target.closest('.grab,.sh') && !e.target.closest('button');
    if (!onHead && (e.target.closest('input,textarea,select,[data-noswipe],video') || sb.scrollTop > 0)) return;
    d = {y0: e.clientY, x0: e.clientX, id: e.pointerId, head: onHead, on: false, base: S.y, hist: [{p: e.clientY, t: e.timeStamp}]};
  });
  S.sheet.addEventListener('pointermove', e => {
    if (!d || e.pointerId !== d.id) return;
    const dy = e.clientY - d.y0, dx = e.clientX - d.x0;
    if (!d.on) {
      if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) { d = null; return; }
      if (dy > 8 && (d.head || sb.scrollTop <= 0)) { d.on = true; S.anim?.stop(); d.base = S.y - dy; try { S.sheet.setPointerCapture(e.pointerId); } catch (err) {} }
      else if (dy < -8 && !d.head) { d = null; return; }
      else if (!d.head) return;
    }
    if (!d.on) return;
    d.hist.push({p: e.clientY, t: e.timeStamp}); if (d.hist.length > 8) d.hist.shift();
    let y = d.base + dy; if (y < 0) y = -rubber(-y, S.h * .4);
    sheetY(S, y);
  });
  const up = e => {
    if (!d || e.pointerId !== d.id) return;
    const on = d.on, v = velo(d.hist); d = null; if (!on) return;
    S.h = S.sheet.offsetHeight || S.h;
    const proj = S.y + project(v, .99);
    if (proj > S.h * .42 && !(S.canClose && S.canClose() === false)) closeSheet({v});
    else { S.anim?.stop(); S.anim = spring({from: S.y, to: 0, v, response: .3, damping: v > 600 ? .82 : 1, onUpdate: y => sheetY(S, y)}); }
  };
  S.sheet.addEventListener('pointerup', up); S.sheet.addEventListener('pointercancel', up);
}

/* ---------- l'écran reste allumé en séance (jusqu'à 4 h) ---------- */
const WAKE = {lock: null, want: false};
async function wakeOn() { WAKE.want = true; try { WAKE.lock = await navigator.wakeLock?.request('screen'); WAKE.lock?.addEventListener?.('release', () => { WAKE.lock = null; }); } catch (e) {} }
function wakeOff() { WAKE.want = false; try { WAKE.lock?.release(); } catch (e) {} WAKE.lock = null; }
document.addEventListener('visibilitychange', () => { if (!document.hidden && WAKE.want && !WAKE.lock) wakeOn(); });

/* ---------- petits dessins de données ---------- */
// Arc qui se remplit (score, budget…).
function ring(v, max, o = {}) {
  const s = o.size || 84, w = o.w || 9, r = (s - w) / 2, C = 2 * Math.PI * r, f = clamp((v ?? 0) / max, 0, 1);
  return `<svg class="ring" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}" aria-hidden="true"><circle cx="${s / 2}" cy="${s / 2}" r="${r}" stroke="rgba(255,255,255,.09)" stroke-width="${w}"/>
    <circle class="rv" cx="${s / 2}" cy="${s / 2}" r="${r}" stroke="${o.c || 'var(--acc)'}" stroke-width="${w}" stroke-dasharray="${C.toFixed(1)}" style="stroke-dashoffset:${C.toFixed(1)}" data-off="${(C * (1 - f)).toFixed(1)}" transform="rotate(-90 ${s / 2} ${s / 2})"/>
    ${o.txt != null ? `<text x="50%" y="${o.sub ? '47%' : '54%'}" text-anchor="middle" dominant-baseline="middle" fill="var(--ink)" style="font:800 ${o.fs || 22}px var(--font)">${esc(o.txt)}</text>` : ''}
    ${o.sub ? `<text x="50%" y="70%" text-anchor="middle" fill="var(--ink2)" style="font:650 11px var(--font)">${esc(o.sub)}</text>` : ''}</svg>`;
}
// Courbe simple sur une période : points (k, v), moyenne sur 7 jours en trait plein, zone normale en bande.
function lineChart(pts, o = {}) {
  const W = o.w || 340, H = o.h || 120, P = {l: 4, r: 30, t: 10, b: 18};
  const vals = pts.filter(p => p.v != null);
  if (vals.length < 2) return `<p class="small dim" style="margin:8px 0">Pas encore assez de jours pour une courbe.</p>`;
  const lo0 = Math.min(...vals.map(p => p.v), ...(o.band ? [o.band[0]] : [])), hi0 = Math.max(...vals.map(p => p.v), ...(o.band ? [o.band[1]] : []));
  const pad = (hi0 - lo0) * .12 || 1, lo = o.min ?? lo0 - pad, hi = o.max ?? hi0 + pad;
  const n = pts.length, X = i => P.l + (W - P.l - P.r) * (n === 1 ? .5 : i / (n - 1)), Y = v => P.t + (H - P.t - P.b) * (1 - (v - lo) / (hi - lo || 1));
  let path = '', path7 = '', m = null;
  pts.forEach((p, i) => { if (p.v != null) path += (path && pts[i - 1]?.v != null ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(p.v).toFixed(1); });
  if (o.avg7) { m = pts.map((_, i) => { const w = pts.slice(Math.max(0, i - 6), i + 1).map(p => p.v).filter(v => v != null); return w.length >= 3 ? mean(w) : null; });
    m.forEach((v, i) => { if (v != null) path7 += (path7 && m[i - 1] != null ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); }); }
  const band = (o.band ? `<rect x="${P.l}" y="${Y(o.band[1]).toFixed(1)}" width="${W - P.l - P.r}" height="${Math.max(0, Y(o.band[0]) - Y(o.band[1])).toFixed(1)}" fill="${o.c || 'var(--acc)'}" opacity=".09" rx="4"/>` : '')
    + (o.zero && lo < 0 && hi > 0 ? `<line x1="${P.l}" x2="${W - P.r}" y1="${Y(0).toFixed(1)}" y2="${Y(0).toFixed(1)}" stroke="var(--ink3)" stroke-width="1" stroke-dasharray="3 4" opacity=".6"/><text x="${P.l}" y="${(Y(0) - 4).toFixed(1)}">0</text>` : '');
  // Avec la moyenne sur 7 jours, le chiffre du bout est celui du trait épais (le même que les tuiles au-dessus).
  const last = vals.at(-1), mi = m ? m.findLastIndex(v => v != null) : -1, li = mi >= 0 ? mi : pts.lastIndexOf(last), endV = mi >= 0 ? m[mi] : last.v;
  const ticks = [0, Math.floor((n - 1) / 2), n - 1].map(i => `<text x="${X(i)}" y="${H - 3}" text-anchor="${i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}">${esc((o.xfmt || fmtDM)(pts[i].k))}</text>`).join('');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.label || 'Courbe')}">${band}
    <path d="${path}" fill="none" stroke="${o.c || 'var(--acc)'}" stroke-width="${o.avg7 ? 1.4 : 2.2}" opacity="${o.avg7 ? .45 : 1}" stroke-linejoin="round" stroke-linecap="round"/>
    ${path7 ? `<path d="${path7}" fill="none" stroke="${o.c || 'var(--acc)'}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>` : ''}
    <circle cx="${X(li)}" cy="${Y(endV)}" r="3.6" fill="${o.c || 'var(--acc)'}"/>
    <text x="${W - P.r + 6}" y="${Y(endV) + 4}" style="fill:var(--ink);font-weight:750">${esc(o.fmt ? o.fmt(endV) : fx(endV))}</text>${ticks}</svg>`;
}
// Barres verticales (une par semaine ou par jour), avec une ligne de repère.
function barChart(items, o = {}) {
  const W = o.w || 340, H = o.h || 130, P = {l: 2, r: 2, t: 14, b: 18}, n = items.length;
  const max = Math.max(o.max || 0, ...items.map(x => x.v || 0), o.line || 0) || 1, bw = (W - P.l - P.r) / n;
  const Y = v => P.t + (H - P.t - P.b) * (1 - v / max);
  const bars = items.map((x, i) => { const h = Math.max(x.v ? 2 : 0, (H - P.t - P.b) * (x.v || 0) / max), xx = P.l + i * bw + bw * .18;
    return `<rect class="vb" style="animation-delay:${i * 18}ms" x="${xx.toFixed(1)}" y="${(H - P.b - h).toFixed(1)}" width="${(bw * .64).toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(5, bw * .2).toFixed(1)}" fill="${x.c || o.c || 'var(--acc)'}" opacity="${x.dim ? .4 : 1}"/>
      ${x.v && o.vals !== false ? `<text x="${(xx + bw * .32).toFixed(1)}" y="${(H - P.b - h - 3).toFixed(1)}" text-anchor="middle" style="fill:var(--ink2)">${esc(o.fmt ? o.fmt(x.v) : fx(x.v))}</text>` : ''}
      <text x="${(xx + bw * .32).toFixed(1)}" y="${H - 4}" text-anchor="middle">${esc(x.l || '')}</text>`; }).join('');
  const line = o.line ? `<line x1="${P.l}" x2="${W - P.r}" y1="${Y(o.line).toFixed(1)}" y2="${Y(o.line).toFixed(1)}" stroke="var(--ink)" stroke-dasharray="4 4" opacity=".5"/>` : '';
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.label || 'Barres')}">${bars}${line}</svg>`;
}
const barLine = (v, max, o = {}) => `<div class="bar" role="img" aria-label="${esc(o.label || '')}"><i class="${v > max ? 'over' : ''}" style="width:${clamp(v / (max || 1), 0, 1) * 100}%;${o.c ? 'background:' + o.c : ''}"></i>${o.mk != null ? `<span class="mk" style="left:${clamp(o.mk / (max || 1), 0, 1) * 100}%"></span>` : ''}</div>`;

/* ---------- les briques de page ---------- */
const card = (title, body, o = {}) => `<section class="card${o.cls ? ' ' + o.cls : ''}"${o.id ? ` id="${o.id}"` : ''}>${title ? `<div class="ch"><h3 class="eb">${title}</h3>${o.more || ''}</div>` : ''}${body}</section>`;
const more = (act, txt = 'Voir', arg = '') => `<button type="button" class="more" data-act="${act}"${arg ? ` data-arg="${esc(arg)}"` : ''}>${esc(txt)}</button>`;
const rowBtn = (act, icn, b, s, val = '', arg = '') => `<button type="button" class="row" data-act="${act}"${arg !== '' ? ` data-arg="${esc(arg)}"` : ''}>${icn ? `<span class="ic">${ic(icn)}</span>` : ''}<span class="tx"><b>${b}</b>${s ? `<span>${s}</span>` : ''}</span>${val ? `<span class="val">${val}</span>` : ''}<span class="chev">${ic('chev')}</span></button>`;
const stat = (v, unit, label, o = {}) => `<div class="stat${o.act ? ' btn-like' : ''}"${o.act ? ` data-act="${o.act}" role="button" tabindex="0"` : ''}><b class="num${o.cls ? ' ' + o.cls : ''}">${v}${unit ? `<small>${unit}</small>` : ''}</b><span>${label}</span></div>`;
const empty = t => `<p class="small dim" style="margin:4px 0">${t}</p>`;
