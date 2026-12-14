// Récupération — Supabase stand-in for the artifact `db` capability.
// Same small surface the page uses: db.collection(c).onSnapshot/get, db.doc('c/id').onSnapshot/get/set.
// All documents live in one table, public.docs(collection, id, data jsonb), protected by row level security.
window.RECUP_SUPABASE = {
  url: 'https://emrdmohqmswncfchbvbp.supabase.co',
  key: 'sb_publishable_M9pSe3Z09YfVUWM3cvCCJg_BADWxRWG'
};

// Must match, letter for letter, the address entered in the Withings developer dashboard.
const WITHINGS_REDIRECT = 'https://oscarbracq.github.io/recuperation/';

// v219 · A copy of the last data on this device (IndexedDB), shown at once when the app opens; the server's fresh
// data replaces it a moment later. Only for showing: nothing is written from it, and writes still merge with the server.
const TNR_IDB = (() => {
  let p = null; const open = () => p || (p = new Promise((res, rej) => { const r = indexedDB.open('tnr-cache', 1); r.onupgradeneeded = () => r.result.createObjectStore('c'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
  return {
    get: k => open().then(db => new Promise(res => { const q = db.transaction('c').objectStore('c').get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); })).catch(() => null),
    put: (k, v) => open().then(db => { db.transaction('c', 'readwrite').objectStore('c').put(v, k); }).catch(() => {})
  };
})();
function makeSupabaseDb(SB) {
  const cache = {};
  const saveT = {}, keep = col => { clearTimeout(saveT[col]); saveT[col] = setTimeout(() => { if (cache[col]) TNR_IDB.put('v1/' + col, {at: Date.now(), d: Object.fromEntries(cache[col])}); }, 1500); };
  const listeners = new Set();
  const loading = {};
  // What this phone wrote last, per document. A reload or a live event that left the server before
  // that write must not bring the old version back (a note saved, then gone when coming back).
  const mine = {};
  const fresher = (col, id, at) => { const w = mine[col + '/' + id]; return w && (!at || Date.parse(at) < w.t) ? w : null; };
  // v210 · The last version the server gave us, per document: its time and a frozen copy. Before writing, the app
  // checks whether the server changed since (another phone or computer, or this app left open asleep). If so, it keeps
  // those changes and puts only its own on top, instead of writing an old version over a newer one.
  const seenT = {}, baseJ = {};
  const remember = (col, id, data, at) => { const k = col + '/' + id; seenT[k] = Date.parse(at || '') || 0; baseJ[k] = JSON.stringify(data === undefined ? null : data); };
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

  async function load(col) {
    if (loading[col]) return loading[col];
    loading[col] = (async () => {
      const rows = [];
      for (let from = 0; ; from += 1000) {
        const {data, error} = await SB.from('docs').select('id,data,updated_at').eq('collection', col).range(from, from + 999);
        if (error) throw error;
        rows.push(...data);
        if (data.length < 1000) break;
      }
      rows.forEach(r => remember(col, r.id, r.data, r.updated_at));
      const m = new Map(rows.map(r => { const w = fresher(col, r.id, r.updated_at); return [r.id, w ? w.data : r.data]; }));
      for (const [key, w] of Object.entries(mine)) { const i = key.lastIndexOf('/'); if (key.slice(0, i) === col && !m.has(key.slice(i + 1))) m.set(key.slice(i + 1), w.data); }
      cache[col] = m; keep(col);
    })();
    try { await loading[col]; } finally { delete loading[col]; }
  }
  const meta = {fromCache: false, hasPendingWrites: false};
  const docSnap = (col, id) => { const d = cache[col]?.get(id); return {id, exists: d !== undefined, data: () => d, metadata: meta}; };
  const colSnap = col => {
    const docs = [...(cache[col] || new Map()).keys()].sort().map(id => docSnap(col, id));
    return {docs, size: docs.length, empty: !docs.length, metadata: meta, docChanges: () => []};
  };
  const notify = col => { keep(col); listeners.forEach(l => { if (l.col === col) l.fn(l.id ? docSnap(col, l.id) : colSnap(col)); }); };
  // The copy kept on the device, as snapshots marked fromCache (the app opens with them, then gets the fresh ones).
  const metaC = {fromCache: true, hasPendingWrites: false};
  const savedSnap = (col, id, d) => { const one = k => ({id: k, exists: d[k] !== undefined, data: () => d[k], metadata: metaC});
    if (id) return one(id); const docs = Object.keys(d).sort().map(one); return {docs, size: docs.length, empty: !docs.length, metadata: metaC, docChanges: () => []}; };

  // Live updates: the cloud sync writes, the open app redraws.
  let subOnce = false;
  SB.channel('docs-live').on('postgres_changes', {event: '*', schema: 'public', table: 'docs'}, p => {
    const r = p.new && p.new.collection ? p.new : p.old;
    if (!r || !r.collection || !cache[r.collection]) return;
    if (p.eventType !== 'DELETE' && fresher(r.collection, r.id, p.new.updated_at)) return;
    if (p.eventType === 'DELETE') { cache[r.collection].delete(r.id); delete seenT[r.collection + '/' + r.id]; delete baseJ[r.collection + '/' + r.id]; }
    else { cache[r.collection].set(r.id, p.new.data); remember(r.collection, r.id, p.new.data, p.new.updated_at); }
    notify(r.collection);
  }).subscribe(st => { if (st === 'SUBSCRIBED') { if (subOnce) refresh(); subOnce = true; } });

  // v210 · Live updates missed while the app was asleep or offline are not sent again: when it comes back,
  // it reads what changed on the server since (another device may have written), so it never works on an old copy.
  let lastSync = Date.now(), hiddenAt = 0, busy = null;
  function refresh() {
    if (busy) return busy;
    busy = (async () => {
      const cols = Object.keys(cache).filter(c => !loading[c]); if (!cols.length) return;
      const t0 = Date.now(), since = new Date(lastSync - 30 * 60e3).toISOString(), touched = new Set();
      for (let from = 0; ; from += 1000) {
        const {data, error} = await SB.from('docs').select('collection,id,data,updated_at').in('collection', cols).gt('updated_at', since).range(from, from + 999);
        if (error || !data) return;
        for (const r of data) {
          const k = r.collection + '/' + r.id;
          if (!cache[r.collection] || (Date.parse(r.updated_at) || 0) === seenT[k] || fresher(r.collection, r.id, r.updated_at)) continue;
          cache[r.collection].set(r.id, r.data); remember(r.collection, r.id, r.data, r.updated_at); touched.add(r.collection);
        }
        if (data.length < 1000) break;
      }
      lastSync = t0; touched.forEach(notify);
    })().catch(() => {}).finally(() => { busy = null; });
    return busy;
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) hiddenAt = Date.now(); else if (hiddenAt && Date.now() - hiddenAt > 15000) refresh(); });
  addEventListener('online', () => refresh());

  function listen(col, id, fn, err) {
    const l = {col, id, fn};
    listeners.add(l);
    let fresh = false;
    if (!cache[col]) TNR_IDB.get('v1/' + col).then(s => { if (s?.d && !fresh && !cache[col]) try { fn(savedSnap(col, id, s.d)); } catch (e) { /* the fresh data follows */ } });
    (cache[col] ? Promise.resolve() : load(col)).then(() => { fresh = true; fn(id ? docSnap(col, id) : colSnap(col)); }).catch(e => err && err(e));
    return () => listeners.delete(l);
  }
  function docRef(col, id) {
    return {
      id, path: col + '/' + id,
      onSnapshot: (fn, err) => listen(col, id, fn, err),
      async get() { await load(col); notify(col); return docSnap(col, id); },
      async one() { const {data, error} = await SB.from('docs').select('data').eq('collection', col).eq('id', id).maybeSingle(); if (error) throw error; return data?.data ?? null; },
      async set(data) {
        const k = col + '/' + id;
        let out = data;
        // v210 · Has the server changed since we last read this document? Then keep its changes and add ours.
        try {
          const {data: row, error} = await SB.from('docs').select('data,updated_at').eq('collection', col).eq('id', id).maybeSingle();
          if (!error && row && plain(row.data) && plain(data) && (Date.parse(row.updated_at) || 0) !== (seenT[k] || 0))
            out = merge3(seenT[k] && baseJ[k] ? JSON.parse(baseJ[k]) : {}, data, row.data);
        } catch (e) { /* offline: plain write below */ }
        const at = new Date().toISOString();
        mine[k] = {data: out, t: Date.parse(at)};
        const {error} = await SB.from('docs').upsert({collection: col, id, data: out, updated_at: at});
        if (error) throw error;
        remember(col, id, out, at);
        (cache[col] ||= new Map()).set(id, out);
        notify(col);
      }
    };
  }
  return {
    collection: col => ({
      path: col,
      onSnapshot: (fn, err) => listen(col, null, fn, err),
      async get() { await load(col); notify(col); return colSnap(col); },
      doc: id => docRef(col, id)
    }),
    doc: path => { const i = path.lastIndexOf('/'); return docRef(path.slice(0, i), path.slice(i + 1)); }
  };
}

// Sign-in with e-mail + password (the mail link stays as a fallback for the very first time).
// Once signed in without a password, the app asks once to choose one, so another browser can sign in too.
async function recupGetDb() {
  const SB = window.supabase.createClient(RECUP_SUPABASE.url, RECUP_SUPABASE.key, {auth: {persistSession: true, detectSessionInUrl: true}});
  let {data: {session}} = await SB.auth.getSession();
  if (!session) {
    session = await new Promise(resolve => {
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
  }
  if (!session.user.user_metadata?.hasPassword) askPassword(SB, session.user.email);
  window.RECUP_SIGNOUT = async () => { await SB.auth.signOut(); location.reload(); };
  // The Claude app connector (function `tnr`) reads this summary, written by the app whenever it changes.
  window.RECUP_AI_SAVE = async text => { const at = new Date().toISOString(); const {error} = await SB.from('docs').upsert({collection: 'ai', id: 'contexte', data: {text, at}, updated_at: at}); if (error) throw error; };
  // Pull to refresh: the sync function asks Garmin and Withings right away (a few seconds).
  window.RECUP_SYNC = async () => {
    const {data: {session: s}} = await SB.auth.getSession();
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
  setTimeout(() => { try { window.RECUP_PUSH.state().catch(() => {}); } catch (e) { /* rien */ } }, 3000);
  const back = new URLSearchParams(location.search);
  if (back.get('state') === 'withings') {
    history.replaceState(null, '', location.pathname);
    window.RECUP_WITHINGS_DONE = (async () => {
      if (!back.get('code')) return 'Connexion Withings annulée';
      const r = await fetch(RECUP_SUPABASE.url + '/functions/v1/sync?days=8', {method: 'POST', headers: {Authorization: 'Bearer ' + session.access_token, apikey: RECUP_SUPABASE.key, 'Content-Type': 'application/json'},
        body: JSON.stringify({withingsCode: back.get('code'), redirect: WITHINGS_REDIRECT})});
      const j = await r.json().catch(() => ({}));
      return j.linked ? 'Withings connecté' : 'Withings : ' + (j.error || 'connexion impossible');
    })();
  }
  return makeSupabaseDb(SB);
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
