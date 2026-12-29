// Récupération — Supabase stand-in for the artifact `db` capability.
// Same small surface the page uses: db.collection(c).onSnapshot/get, db.doc('c/id').onSnapshot/get/set.
// All documents live in one table, public.docs(collection, id, data jsonb), protected by row level security.
window.RECUP_SUPABASE = {
  url: 'https://emrdmohqmswncfchbvbp.supabase.co',
  key: 'sb_publishable_M9pSe3Z09YfVUWM3cvCCJg_BADWxRWG'
};

// Must match, letter for letter, the address entered in the Withings developer dashboard.
const WITHINGS_REDIRECT = 'https://oscarbracq.github.io/recuperation/';

// v237 · La copie des données sur l'appareil (IndexedDB). L'appli s'ouvre avec elle, sans attendre le réseau ; les nouveautés
// du serveur arrivent derrière. Chaque document y est gardé en texte, avec la date du serveur : relire est immédiat.
const TNR_IDB = (() => {
  let p = null; const open = () => p || (p = new Promise((res, rej) => { const r = indexedDB.open('tnr-cache', 1); r.onupgradeneeded = () => r.result.createObjectStore('c'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
  return {
    // Plusieurs collections d'un coup, en une seule lecture.
    many: keys => open().then(db => new Promise(res => { const o = {}, s = db.transaction('c').objectStore('c'); let n = keys.length; if (!n) res(o);
      for (const k of keys) { const q = s.get(k), end = () => { if (q.result) o[k] = q.result; if (!--n) res(o); }; q.onsuccess = end; q.onerror = e => { e.preventDefault?.(); end(); }; } })).catch(() => ({})),
    put: (k, v) => open().then(db => { db.transaction('c', 'readwrite').objectStore('c').put(v, k); }).catch(() => {}),
    // Les copies de l'ancien format (v219) ne servent plus : elles s'en vont.
    tidy: () => open().then(db => { const s = db.transaction('c', 'readwrite').objectStore('c'), q = s.getAllKeys(); q.onsuccess = () => q.result.forEach(k => { if (String(k).startsWith('v1/')) s.delete(k); }); }).catch(() => {})
  };
})();
/* v237 · Ce que l'appli montre ne revient jamais en arrière.
   · Un enregistrement s'affiche tout de suite, reste gardé sur l'appareil, puis part au serveur. Les envois d'un même document
     se suivent (jamais deux à la fois) et c'est toujours le dernier état qui part.
   · Une version du serveur lue AVANT son dernier enregistrement n'est jamais affichée. Une version plus récente écrite par un
     autre appareil est fusionnée : on garde les deux changements (merge3, v210).
   · Sans réseau, rien n'est perdu : l'envoi repart tout seul au retour du réseau, même si l'appli a été fermée entre-temps.
   · À l'ouverture, une seule petite demande : ce qui a changé depuis la dernière fois. Tout est relu en entier une fois par jour. */
// Une demande qui ne répond jamais (téléphone endormi au milieu, réseau à moitié là) est abandonnée : la suivante peut partir.
const recupVite = (p, ms) => { let t; return Promise.race([p, new Promise((_, non) => { t = setTimeout(() => non(new TypeError('network: trop long')), ms); })]).finally(() => clearTimeout(t)); };
function makeSupabaseDb(SB, signed) {
  const PEND = 'tnr-pend:', DAY = 20 * 3600e3, ms = () => performance.now(), sleep = t => new Promise(r => setTimeout(r, t));
  const cache = {}, readAt = {}, fullAt = {}, D = {}, listeners = new Set();
  const st = k => D[k] || (D[k] = {base: null, t: 0, at: 0, want: undefined, has: false, job: null, sending: 0, late: false});
  const cut = k => { const i = k.lastIndexOf('/'); return [k.slice(0, i), k.slice(i + 1)]; };
  const stamp = v => Date.parse(v || '') || 0;
  const plain = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // What we had (base), what we want (ours), what the server has now (theirs): ours wins only where we changed something.
  function merge3(base, ours, theirs) {
    if (!plain(ours) || !plain(theirs)) return ours;
    base = plain(base) ? base : {};
    const out = {...theirs};
    for (const k of new Set([...Object.keys(base), ...Object.keys(ours)])) {
      if (!Object.prototype.hasOwnProperty.call(ours, k)) { if (k in out && same(out[k], base[k])) delete out[k]; continue; }
      if (same(ours[k], base[k])) continue;
      out[k] = plain(ours[k]) && plain(theirs[k]) ? merge3(base[k], ours[k], theirs[k]) : ours[k];
    }
    return out;
  }
  // Rien n'est lu ni écrit sans être connecté : sans session, le serveur répond « vide », et l'appli croirait avoir tout perdu.
  async function authed() {
    if (navigator.onLine === false) throw new Error('hors connexion');
    await signed; const {data: {session}, error} = await recupVite(SB.auth.getSession(), 12000); if (!session) throw error || new Error('pas de session');
  }

  /* ----- la copie sur l'appareil ----- */
  const saveT = {};
  const store = col => { clearTimeout(saveT[col]); delete saveT[col]; if (!cache[col] || !fullAt[col]) return;
    const rows = []; for (const id of cache[col].keys()) { const s = D[col + '/' + id]; if (s?.base != null) rows.push([id, s.t, s.base]); }
    TNR_IDB.put('v2/' + col, {read: readAt[col], full: fullAt[col], rows}); };
  const keep = col => { if (!saveT[col]) saveT[col] = setTimeout(() => store(col), 1500); };
  const flush = () => { for (const col in saveT) store(col); };
  addEventListener('pagehide', flush);
  // Ce qui n'est pas encore parti au serveur reste écrit sur l'appareil, document par document.
  const pendSave = k => { const s = D[k]; try { if (s && (s.has || s.job)) localStorage.setItem(PEND + k, JSON.stringify({d: s.want, b: s.base, t: s.t})); else localStorage.removeItem(PEND + k); } catch (e) { /* mémoire pleine : l'envoi direct continue */ } };
  try { for (let i = 0; i < localStorage.length; i++) { const key = localStorage.key(i); if (!key.startsWith(PEND)) continue;
    const o = JSON.parse(localStorage.getItem(key)); Object.assign(st(key.slice(PEND.length)), {want: o.d, base: o.b ?? null, t: o.t || 0, has: true}); } } catch (e) { /* rien en attente */ }

  /* ----- ce que l'appli reçoit ----- */
  const metaOf = x => ({fromCache: false, hasPendingWrites: false, ...x});
  const docSnap = (col, id, meta) => { const d = cache[col]?.get(id); return {id, exists: d !== undefined, data: () => d, metadata: meta || metaOf()}; };
  const colSnap = (col, meta) => { const docs = [...(cache[col] || new Map()).keys()].sort().map(id => docSnap(col, id, meta)); return {docs, size: docs.length, empty: !docs.length, metadata: meta || metaOf(), docChanges: () => []}; };
  const give = (l, meta) => { try { l.fn(l.id ? docSnap(l.col, l.id, meta) : colSnap(l.col, meta)); } catch (e) { console.error(e); } };
  // ids : les documents qui ont changé. Un abonné à un autre document de la même collection n'est pas dérangé.
  function notify(col, ids) { keep(col); listeners.forEach(l => { if (l.col === col && (!l.id || !ids || ids.has(l.id))) give(l); }); }
  // Une version du serveur arrive. since : quand la lecture est partie (rien pour un message en direct). Rend vrai si l'affichage change.
  function take(col, id, data, at, since) {
    const k = col + '/' + id, s = st(k), t = stamp(at), m = cache[col];
    if (t && t === s.t && (s.has || s.job || m.has(id))) return false;
    if (s.has || s.job) { if (t !== s.sending) s.late = true; return false; }                              // son envoi va lire et fusionner
    if (s.t && t < s.t && (since != null ? since < s.at : ms() - s.at < 10000)) return false;              // plus vieille, partie avant
    const j = JSON.stringify(data === undefined ? null : data), ch = j !== s.base || !m.has(id);
    s.base = j; s.t = t; s.at = ms(); if (ch) m.set(id, data); return ch;
  }
  const lim = q => typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? q.abortSignal(AbortSignal.timeout(20000)) : q;
  const rowsOf = async q => { const out = []; for (let from = 0; ; from += 1000) { const {data, error} = await lim(q().range(from, from + 999)); if (error) throw error; out.push(...data); if (data.length < 1000) return out; } };

  /* ----- lectures ----- */
  const loading = {};
  // Toute une collection.
  const loadAll = col => loading[col] ||= (async () => {
    try {
      await authed(); const t0 = Date.now(), p0 = ms(), first = !cache[col];
      const rows = await rowsOf(() => SB.from('docs').select('id,data,updated_at').eq('collection', col).order('id'));
      const m = cache[col] ||= new Map(), ids = new Set(), here = new Set(rows.map(r => r.id));
      if (first) for (const k in D) { const [c, id] = cut(k); if (c === col && D[k].has) { m.set(id, D[k].want); ids.add(id); } }
      for (const r of rows) if (take(col, r.id, r.data, r.updated_at, p0)) ids.add(r.id);
      for (const id of [...m.keys()]) { const s = st(col + '/' + id); if (!here.has(id) && !s.has && !s.job && s.at < p0) { m.delete(id); delete D[col + '/' + id]; ids.add(id); } }
      readAt[col] = t0; fullAt[col] = t0; keep(col); return ids;
    } finally { delete loading[col]; }
  })();
  // Seulement ce qui a changé, pour plusieurs collections en une demande (marge de 30 min pour les horloges décalées).
  async function news(cols) {
    const L = cols.filter(c => cache[c] && readAt[c]), out = {}; if (!L.length) return out; await authed();
    const t0 = Date.now(), p0 = ms(), since = new Date(Math.min(...L.map(c => readAt[c])) - 30 * 60e3).toISOString();
    const rows = await rowsOf(() => SB.from('docs').select('collection,id,data,updated_at').in('collection', L).gt('updated_at', since).order('updated_at').order('id'));
    for (const r of rows) if (take(r.collection, r.id, r.data, r.updated_at, p0)) (out[r.collection] ||= new Set()).add(r.id);
    L.forEach(c => { readAt[c] = t0; keep(c); }); return out;
  }
  // Chaque abonné reçoit une fois sa version « fraîche » ; same : rien de neuf depuis la copie déjà montrée, inutile de redessiner.
  function fresh(cols, ch) { listeners.forEach(l => { if (!cols.includes(l.col) || !cache[l.col]) return; const c = ch[l.col], hit = c && (!l.id || c.has(l.id));
    if (!l.fresh) { l.fresh = true; give(l, metaOf({same: !hit && l.shown})); l.shown = true; } else if (hit) give(l); }); cols.forEach(c => { if (ch[c]?.size) keep(c); }); }
  const failed = (cols, e) => listeners.forEach(l => { if (cols.includes(l.col) && !l.fresh && l.err) try { l.err(e); } catch (x) { console.error(x); } });

  /* ----- ouverture : toutes les collections demandées ensemble ----- */
  let asked = new Set(), opening = null, openedOk; const opened = new Promise(r => { openedOk = r; });
  const open = col => { asked.add(col); return opening ||= sleep(0).then(async () => {
    const L = [...asked]; asked = new Set(); opening = null; const saved = await TNR_IDB.many(L.map(c => 'v2/' + c)), kept = [];
    for (const c of L) { const s = saved['v2/' + c]; if (!s?.rows || cache[c]) continue; const m = cache[c] = new Map(); readAt[c] = s.read; fullAt[c] = s.full; kept.push(c);
      for (const [id, t, j] of s.rows) { const x = st(c + '/' + id); if (x.has) { m.set(id, x.want); continue; } x.base = j; x.t = t; m.set(id, JSON.parse(j)); }
      for (const k in D) { const [c2, id] = cut(k); if (c2 === c && D[k].has) m.set(id, D[k].want); } }
    listeners.forEach(l => { if (kept.includes(l.col) && !l.shown) { give(l, metaOf({fromCache: true})); l.shown = true; } });
    const rest = L.filter(c => !cache[c]); if (!rest.length) openedOk();
    await Promise.all([
      kept.length ? news(kept).then(ch => fresh(kept, ch), e => { failed(kept, e); setTimeout(again, 3000); }) : null,
      ...rest.map(c => loadAll(c).then(ids => fresh([c], {[c]: ids}), e => failed([c], e)))]);
    openedOk(); sendAll(); TNR_IDB.tidy();
    // Une fois par jour, au calme : tout relire, au cas où un changement n'aurait pas été daté.
    setTimeout(async () => { for (const c of kept) if (Date.now() - (fullAt[c] || 0) > DAY) try { const ids = await loadAll(c); if (ids.size) notify(c, ids); await sleep(400); } catch (e) { return; } }, 12000);
  }); };

  // Au retour dans l'appli, au retour du réseau, et quand le direct se (re)connecte : ce qui a changé pendant l'absence.
  let hiddenAt = 0, busy = null;
  const refresh = () => busy ||= (async () => { const L = Object.keys(cache).filter(c => !loading[c]);
    try { const ch = await news(L); fresh(L, ch); } finally { busy = null; }
    // Une collection jamais lue (première ouverture sans réseau) : on la lit maintenant.
    const miss = [...new Set([...listeners].filter(l => !cache[l.col]).map(l => l.col))]; await Promise.all(miss.map(c => loadAll(c).then(ids => fresh([c], {[c]: ids}))));
  })();
  // Un essai raté repart tout seul, de moins en moins souvent, tant que l'appli est à l'écran.
  let rate = 0, encore = 0;
  const again = () => { clearTimeout(encore); refresh().then(() => { rate = 0; }, () => { if (!document.hidden && navigator.onLine !== false) encore = setTimeout(again, Math.min(60000, 3000 * 2 ** Math.min(5, rate++))); }); sendAll(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { hiddenAt = Date.now(); flush(); } else if (hiddenAt && Date.now() - hiddenAt > 15000) again(); });
  addEventListener('online', again);

  // Live updates: the cloud sync writes, the open app redraws.
  const live = p => {
    const r = p.new && p.new.collection ? p.new : p.old; if (!r || !r.collection) return; const c = r.collection;
    if (!cache[c]) { loading[c]?.then(() => live(p), () => {}); return; }
    if (p.eventType === 'DELETE') { const s = st(c + '/' + r.id); if (s.has || s.job) return; if (cache[c].delete(r.id)) { delete D[c + '/' + r.id]; notify(c, new Set([r.id])); } return; }
    if (p.new.data === undefined) { again(); return; }   // message coupé (trop lourd) : on relit
    if (take(c, r.id, p.new.data, p.new.updated_at)) notify(c, new Set([r.id]));
  };
  signed.then(() => SB.channel('docs-live').on('postgres_changes', {event: '*', schema: 'public', table: 'docs'}, live).subscribe(x => { if (x === 'SUBSCRIBED') again(); }));

  /* ----- envois ----- */
  let retry = 0, tries = 0, told = false;
  const waiting = () => Object.keys(D).filter(k => D[k].has || D[k].job);
  const say = e => { const n = waiting().length; if (!n) { told = false; tries = 0; } if (e && !told) { told = true; dispatchEvent(new CustomEvent('tnr-attente', {detail: {n, reseau: navigator.onLine === false || e.name === 'TypeError' || /fetch|network|connexion/i.test(String(e.message))}})); } };
  function sendAll() { clearTimeout(retry); retry = 0; waiting().forEach(k => { if (!D[k].job) push(k); }); }
  function push(k) {
    const s = st(k), [col, id] = cut(k); if (s.job) return s.job;
    return s.job = (async () => {
      let err = null;
      try {
        while (s.has) {
          s.has = false; const sent = JSON.stringify(s.want), ours = JSON.parse(sent); let out = ours;
          try {
            await authed();
            // v210 · Has the server changed since we last read this document? Then keep its changes and add ours.
            const {data: row, error} = await lim(SB.from('docs').select('data,updated_at').eq('collection', col).eq('id', id)).maybeSingle(); if (error) throw error;
            if (row && plain(row.data) && plain(ours) && stamp(row.updated_at) !== s.t) out = merge3(s.t && s.base ? JSON.parse(s.base) : {}, ours, row.data);
            const at = new Date(Math.max(Date.now(), stamp(row?.updated_at) + 1)).toISOString(); s.sending = stamp(at);
            const up = await lim(SB.from('docs').upsert({collection: col, id, data: out, updated_at: at})); if (up.error) throw up.error;
            s.base = JSON.stringify(out); s.t = stamp(at); s.at = ms();
          } catch (e) { s.has = true; err = e; break; }
          // Le serveur avait autre chose (un autre appareil) : ses changements passent sous les siens, même s'il a continué à écrire.
          if (out !== ours && s.base !== sent) { const v = s.has ? merge3(ours, s.want, out) : out; if (s.has) s.want = v; (cache[col] ||= new Map()).set(id, v); notify(col, new Set([id])); } else keep(col);
        }
      } finally { s.job = null; s.sending = 0; if (!s.has) s.want = undefined; pendSave(k); }
      if (!err && s.late) { s.late = false; again(); }
      say(err); if (err && !retry) { tries++; retry = setTimeout(sendAll, Math.min(60000, 4000 * 2 ** Math.min(4, tries - 1))); }
    })();
  }

  function listen(col, id, fn, err) {
    const l = {col, id, fn, err, fresh: false, shown: false}; listeners.add(l);
    if (cache[col]) Promise.resolve().then(() => { l.shown = l.fresh = true; give(l); }); else open(col);
    return () => listeners.delete(l);
  }
  // Relire : renvoie l'état à jour ; l'affichage n'est prévenu que si quelque chose a changé.
  const read = async col => { if (!cache[col]) { const ids = await loadAll(col); fresh([col], {[col]: ids}); } else { const ch = await news([col]); fresh([col], ch); } };
  function docRef(col, id) {
    return {
      id, path: col + '/' + id,
      onSnapshot: (fn, err) => listen(col, id, fn, err),
      async get() { await read(col); return docSnap(col, id); },
      async one() { await authed(); const {data, error} = await SB.from('docs').select('data').eq('collection', col).eq('id', id).maybeSingle(); if (error) throw error; return data?.data ?? null; },
      async set(data) {
        const k = col + '/' + id, s = st(k); s.want = JSON.parse(JSON.stringify(data)); s.has = true; pendSave(k);   // photo de ce qu'il a enregistré : la suite de sa saisie ne part pas sans lui
        if (cache[col]) { cache[col].set(id, data); notify(col, new Set([id])); }
        push(k);
      }
    };
  }
  return {
    collection: col => ({
      path: col,
      onSnapshot: (fn, err) => listen(col, null, fn, err),
      async get() { await read(col); return colSnap(col); },
      doc: id => docRef(col, id)
    }),
    doc: path => { const [c, id] = cut(path); return docRef(c, id); },
    opened, refresh, waiting: () => waiting().length, sent: async () => { while (waiting().length) await sleep(60); }
  };
}

// Sign-in with e-mail + password (the mail link stays as a fallback for the very first time).
// Once signed in without a password, the app asks once to choose one, so another browser can sign in too.
// v244 · La connexion se garde avec un verrou partagé entre les pages de l'appli. Une page endormie par le téléphone pouvait le tenir pour
// toujours, et la page neuve attendait ses données sans fin. Après 4 s, elle s'en passe.
async function recupVerrou(nom, _attente, fn) {
  if (!navigator.locks?.request || typeof AbortSignal === 'undefined' || !AbortSignal.timeout) return fn();
  let parti = false; try { return await navigator.locks.request(nom, {signal: AbortSignal.timeout(4000)}, () => { parti = true; return fn(); }); } catch (e) { if (parti) throw e; return fn(); }
}
async function recupGetDb() {
  const SB = window.supabase.createClient(RECUP_SUPABASE.url, RECUP_SUPABASE.key, {auth: {persistSession: true, detectSessionInUrl: true, lock: recupVerrou}});
  // v237 · Déjà connecté sur cet appareil : l'appli s'ouvre tout de suite avec la copie gardée, la connexion se vérifie derrière.
  // Avant, sans réseau (au sous-sol d'une salle), elle attendait puis montrait la page de connexion.
  let known = false; try { known = !!JSON.parse(localStorage.getItem('sb-' + new URL(RECUP_SUPABASE.url).hostname.split('.')[0] + '-auth-token') || 'null')?.refresh_token; } catch (e) { /* rien de gardé */ }
  const login = () => new Promise(resolve => {
    const box = document.getElementById('login');
    box.hidden = false;
    const form = box.querySelector('form'), msg = box.querySelector('.msg');
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const email = form.email.value.trim(), password = form.password.value;
      if (password.length < 6) { msg.textContent = 'Mot de passe : au moins 6 caractères.'; return; }
      msg.textContent = 'Connexion…';
      const {error} = await SB.auth.signInWithPassword({email, password});
      if (error) msg.textContent = 'E-mail ou mot de passe incorrect.';
    });
    box.querySelector('.link').addEventListener('click', async () => {
      const email = form.email.value.trim();
      if (!email) { msg.textContent = 'Écris d\'abord ton e-mail.'; return; }
      msg.textContent = 'Envoi…';
      const {error} = await SB.auth.signInWithOtp({email, options: {emailRedirectTo: location.origin + location.pathname, shouldCreateUser: true}});
      msg.textContent = error ? 'Envoi impossible : ' + error.message : 'Lien envoyé : ouvre le mail et touche « Sign in ».';
    });
    SB.auth.onAuthStateChange((_ev, s) => { if (s) { box.hidden = true; resolve(s); } });
  });
  const signed = (async () => {
    for (;;) {
      const {data: {session}, error} = await (known ? recupVite(SB.auth.getSession(), 12000).catch(e => ({data: {session: null}, error: {name: 'AuthRetryableFetchError', message: e.message}})) : SB.auth.getSession());
      if (session) return session;
      // Pas de réseau : ce n'est pas une déconnexion. On attend qu'il revienne.
      if (known && (navigator.onLine === false || error?.name === 'AuthRetryableFetchError')) { await new Promise(r => { const t = setTimeout(r, 15000); addEventListener('online', () => { clearTimeout(t); r(); }, {once: true}); }); continue; }
      return login();
    }
  })();
  if (!known) await signed;
  signed.then(s => { if (!s.user.user_metadata?.hasPassword) askPassword(SB, s.user.email); });
  window.RECUP_SIGNOUT = async () => { await SB.auth.signOut(); try { indexedDB.deleteDatabase('tnr-cache'); } catch (e) { /* rien */ } location.reload(); };
  // The Claude app connector (function `tnr`) reads this summary, written by the app whenever it changes.
  window.RECUP_AI_SAVE = async text => { const at = new Date().toISOString(); const {error} = await SB.from('docs').upsert({collection: 'ai', id: 'contexte', data: {text, at}, updated_at: at}); if (error) throw error; };
  // Pull to refresh: the sync function asks Garmin and Withings right away (a few seconds).
  window.RECUP_SYNC = async light => {
    const {data: {session: s}} = await SB.auth.getSession();
    // light: the watch only, the last two days (after a session, or when the app comes back).
    if (light) { const r = await fetch(RECUP_SUPABASE.url + '/functions/v1/sync?days=2&only=garmin', {method: 'POST', headers: {Authorization: 'Bearer ' + s.access_token, apikey: RECUP_SUPABASE.key}}); return r.ok; }
    // Once: 60 days, to bring back the Body Scan segments of the past weeks.
    let once = false; try { once = !localStorage.getItem('seg60'); } catch { /* storage blocked */ }
    const r = await fetch(RECUP_SUPABASE.url + '/functions/v1/sync?days=' + (once ? 60 : 8), {method: 'POST', headers: {Authorization: 'Bearer ' + s.access_token, apikey: RECUP_SUPABASE.key}});
    const j = await r.json();
    if (once && j.withings && !j.withings.error) try { localStorage.setItem('seg60', '1'); } catch { /* storage blocked */ }
    const ok = x => x && !x.error;
    const withings = ok(j.withings) ? 'Withings à jour' : /pas encore install/.test(j.withings?.error || '') ? 'Withings à connecter (Réglages)' : 'Withings indisponible';
    return (ok(j.garmin) ? 'Garmin à jour' : 'Garmin indisponible') + ' · ' + withings;
  };
  // Réglages > Connexions: keys go into the private table through recup_key_set; only yes/no comes back.
  window.RECUP_KEYS = {
    state: async () => { const {data, error} = await SB.rpc('recup_key_state'); if (error) throw error; return data; },
    save: async (k, v) => { const {error} = await SB.rpc('recup_key_set', {p_k: k, p_v: v}); if (error) throw error; },
    // Withings sign-in: their page sends back here with ?code=…&state=withings.
    linkWithings: clientId => {
      location.href = 'https://account.withings.com/oauth2_user/authorize2?' + new URLSearchParams({
        response_type: 'code', client_id: clientId, scope: 'user.info,user.metrics,user.activity', redirect_uri: WITHINGS_REDIRECT, state: 'withings'});
    }
  };
  // Notifications at 9 h and 20 h: the phone subscribes to Web Push with the key of the `notify` function,
  // which keeps the subscription in the private table and sends the summaries.
  const notify = async body => {
    const {data: {session: s}} = await SB.auth.getSession();
    const r = await fetch(RECUP_SUPABASE.url + '/functions/v1/notify', {method: 'POST', headers: {Authorization: 'Bearer ' + s.access_token, apikey: RECUP_SUPABASE.key, 'Content-Type': 'application/json'}, body: JSON.stringify(body)});
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.error) throw new Error(j.error || 'notify ' + r.status);
    return j;
  };
  const pushReady = async () => 'PushManager' in window && 'serviceWorker' in navigator ? navigator.serviceWorker.ready : null;
  window.RECUP_PUSH = {
    state: async () => {
      if (!('Notification' in window) || !(await pushReady())) return 'unsupported';
      if (Notification.permission === 'denied') return 'denied';
      let sub = await (await pushReady()).pushManager.getSubscription();
      // v219 · Le téléphone perd parfois son abonnement (mise à jour du navigateur, économie de batterie) : le serveur
      // n'a alors plus personne à prévenir. Si Oscar a déjà dit oui aux notifications, on se réabonne en silence.
      if (!sub && Notification.permission === 'granted') { try { const {key} = await notify({key: true});
        const raw = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((key.length + 3) % 4)), c => c.charCodeAt(0));
        sub = await (await pushReady()).pushManager.subscribe({userVisibleOnly: true, applicationServerKey: raw}); } catch (e) { sub = null; } }
      if (!sub || Notification.permission !== 'granted') return 'off';
      // The phone re-sends its subscription each time, so the server list heals itself if it was lost.
      notify({subscribe: sub.toJSON()}).catch(() => {});
      return 'on';
    },
    on: async () => {
      if (await Notification.requestPermission() !== 'granted') return 'denied';
      const reg = await pushReady(), {key} = await notify({key: true});
      const raw = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((key.length + 3) % 4)), c => c.charCodeAt(0));
      let sub = await reg.pushManager.getSubscription();
      if (sub) await sub.unsubscribe();
      sub = await reg.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: raw});
      await notify({subscribe: sub.toJSON()});
      return 'on';
    },
    off: async () => {
      const sub = await (await pushReady())?.pushManager.getSubscription();
      if (sub) { await notify({unsubscribe: sub.endpoint}).catch(() => {}); await sub.unsubscribe(); }
      return 'off';
    },
    test: async () => {
      const sub = await (await pushReady())?.pushManager.getSubscription();
      if (sub) await notify({subscribe: sub.toJSON()});
      return notify({test: true});
    }
  };
  // Au démarrage, une fois connecté : le téléphone renvoie en silence son abonnement, la liste du serveur se répare seule
  // (avant, seulement en ouvrant Paramètres › Notifications ; la liste vide = plus aucune notification).
  signed.then(() => setTimeout(() => { try { window.RECUP_PUSH.state().catch(() => {}); } catch (e) { /* rien */ } }, 6000));
  const back = new URLSearchParams(location.search);
  if (back.get('state') === 'withings') {
    history.replaceState(null, '', location.pathname);
    window.RECUP_WITHINGS_DONE = (async () => {
      const session = await signed;
      if (!back.get('code')) return 'Connexion Withings annulée';
      const r = await fetch(RECUP_SUPABASE.url + '/functions/v1/sync?days=8', {method: 'POST', headers: {Authorization: 'Bearer ' + session.access_token, apikey: RECUP_SUPABASE.key, 'Content-Type': 'application/json'},
        body: JSON.stringify({withingsCode: back.get('code'), redirect: WITHINGS_REDIRECT})});
      const j = await r.json().catch(() => ({}));
      return j.linked ? 'Withings connecté' : 'Withings : ' + (j.error || 'connexion impossible');
    })();
  }
  return makeSupabaseDb(SB, signed);
}

function askPassword(SB, email) {
  const box = document.getElementById('setpw');
  box.querySelector('.who').textContent = email;
  box.hidden = false;
  const form = box.querySelector('form'), msg = box.querySelector('.msg');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (form.password.value.length < 6) { msg.textContent = 'Au moins 6 caractères.'; return; }
    msg.textContent = 'Enregistrement…';
    const {error} = await SB.auth.updateUser({password: form.password.value, data: {hasPassword: true}});
    if (error) { msg.textContent = 'Impossible : ' + error.message; return; }
    box.hidden = true;
  });
  box.querySelector('.later').addEventListener('click', () => { box.hidden = true; });
}
