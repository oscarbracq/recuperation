/* ================= TNR Famille · le moteur =================
   Comptes, données (sur le téléphone d'abord, puis envoyées à Oscar), programme, adaptation des séances, progrès.
   0 IA : tout vient des règles écrites ici et de la bibliothèque fam-data.js. L'appli marche sans Claude.
   Le même fichier sert à l'appli famille (labo/index.html) et à l'appli coach (labo/coach.html). */
'use strict';

const FAM_COACH = 'oscarbracq@yahoo.com';
const FAM_SB = {url: 'https://emrdmohqmswncfchbvbp.supabase.co', key: 'sb_publishable_M9pSe3Z09YfVUWM3cvCCJg_BADWxRWG'};

// ---------- Petits outils ----------
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const NB = ' ';                                   // un chiffre et son unité ne se séparent jamais (« 12 kg »)
const u = (n, unit) => n + NB + unit;
const fnum = (x, d = 1) => { const r = Math.round(x * 10 ** d) / 10 ** d; return String(r).replace('.', ','); };
const fkg = x => fnum(Math.round(x * 2) / 2, 1);
const fbig = x => Math.round(x).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const plural = (n, a, b) => n + NB + (n > 1 ? b : a);
const famId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// ---------- Dates (jours locaux « 2026-12-07 », lundi = 0) ----------
const pad2 = n => String(n).padStart(2, '0');
const dkey = (d = new Date()) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const today = () => window.FAM_TODAY || dkey(new Date());
const dparse = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const dadd = (k, n) => { const d = dparse(k); d.setDate(d.getDate() + n); return dkey(d); };
const ddiff = (a, b) => Math.round((dparse(a) - dparse(b)) / 864e5);
const dow = k => (dparse(k).getDay() + 6) % 7;
const monday = k => dadd(k, -dow(k));
const DAYS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const DAYS_S = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const dlong = k => { const d = dparse(k); return `${DAYS[dow(k)]} ${d.getDate()}${NB}${MONTHS[d.getMonth()]}`; };
const MONTHS_S = ['janv.', 'févr.', 'mars', 'avril', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const dshort = k => { const d = dparse(k); return `${d.getDate()}${NB}${MONTHS_S[d.getMonth()]}`; };
const drel = k => { const n = ddiff(today(), k); return n === 0 ? 'aujourd\'hui' : n === 1 ? 'hier' : n === -1 ? 'demain' : n > 1 && n < 7 ? DAYS[dow(k)] : dshort(k); };

// ---------- Les données : sur ce téléphone d'abord (rien ne se perd sans réseau), puis chez Oscar ----------
// Un « document » = col + id (ex. log/abc, check/2026-12-07). Chaque modification porte son heure : à la synchro,
// la version modifiée le plus tard gagne, document par document. Un vieil appareil ne peut donc jamais remettre
// d'anciennes données par-dessus des nouvelles (pas de retour en arrière).
const FS = {
  uid: null, D: {}, M: {}, Q: {}, pulled: null, fns: new Set(),
  open(uid) {
    this.uid = uid; let o = {};
    try { o = JSON.parse(localStorage.getItem('fam:data:' + uid) || '{}'); } catch (e) {}
    this.D = o.D || {}; this.M = o.M || {}; this.Q = o.Q || {}; this.pulled = o.pulled || null;
  },
  close() { this.uid = null; this.D = {}; this.M = {}; this.Q = {}; this.pulled = null; },
  save() {
    if (!this.uid) return;
    try { localStorage.setItem('fam:data:' + this.uid, JSON.stringify({D: this.D, M: this.M, Q: this.Q, pulled: this.pulled})); }
    catch (e) { console.warn('stockage plein', e); }
  },
  get(col, id) { const v = this.D[col]?.[id]; return v && !v._del ? v : null; },
  list(col) { return Object.entries(this.D[col] || {}).filter(([, v]) => v && !v._del).map(([id, v]) => Object.assign({id}, v)); },
  put(col, id, data) {
    const k = col + '/' + id, ts = Math.max(Date.now(), (this.M[k] || 0) + 1);
    (this.D[col] ||= {})[id] = data; this.M[k] = ts; this.Q[k] = ts; this.save();
    if (typeof FamSync !== 'undefined') FamSync.soon();
    this.emit(col);
  },
  del(col, id) { if (this.D[col]?.[id]) this.put(col, id, {_del: true}); },
  on(f) { this.fns.add(f); },
  emit(col) { for (const f of this.fns) { try { f(col); } catch (e) { console.error(e); } } },
  merge(rows) {
    const ch = new Set();
    for (const r of rows) {
      const k = r.col + '/' + r.id;
      if (Number(r.ts) > (this.M[k] || 0)) {
        (this.D[r.col] ||= {})[r.id] = r.data; this.M[k] = Number(r.ts);
        if (this.Q[k] && this.Q[k] <= Number(r.ts)) delete this.Q[k];
        ch.add(r.col);
      }
      if (r.srv_at && (!this.pulled || r.srv_at > this.pulled)) this.pulled = r.srv_at;
    }
    this.save(); ch.forEach(c => this.emit(c)); return ch.size;
  }
};
// Les mêmes calculs lisent un autre membre dans l'appli coach : famUse(famMem(données)) puis famUse() pour revenir.
const famMem = D => ({D, get(col, id) { const v = D[col]?.[id]; return v && !v._del ? v : null; }, list: FS.list});
let SRC = FS;
const famUse = s => { SRC = s || FS; };
// L'âge vient de la date de naissance (il avance tout seul chaque année) ; sinon de l'âge noté autrefois.
const famAgeOf = b => { if (!b) return null; const [y, m, d] = String(b).split('-').map(Number), n = new Date(); return n.getFullYear() - y - ((n.getMonth() + 1) * 100 + n.getDate() < m * 100 + d ? 1 : 0); };
const prof = () => { const p = SRC.get('profile', 'main') || {}; return p.birth ? {...p, age: famAgeOf(p.birth) ?? p.age} : p; };
const progOf = () => SRC.get('prog', 'main');

// ---------- Les comptes de ce téléphone ----------
const FamAcc = {
  all() { try { return JSON.parse(localStorage.getItem('fam:acc') || '[]'); } catch (e) { return []; } },
  saveAll(l) { localStorage.setItem('fam:acc', JSON.stringify(l)); },
  cur() { const id = localStorage.getItem('fam:cur'); return id ? this.all().find(a => a.uid === id) || null : null; },
  setCur(uid) { if (uid) localStorage.setItem('fam:cur', uid); else localStorage.removeItem('fam:cur'); },
  upsert(a) { const l = this.all().filter(x => x.uid !== a.uid); l.push(a); this.saveAll(l); return a; },
  byEmail(e) { e = String(e || '').trim().toLowerCase(); return this.all().find(a => a.email === e) || null; }
};
// Mot de passe d'un compte « sur ce téléphone » : jamais gardé en clair, seulement son empreinte.
async function famHash(pw, salt) {
  if (window.crypto?.subtle) {
    const enc = new TextEncoder(), k = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({name: 'PBKDF2', salt: enc.encode(salt), iterations: 120000, hash: 'SHA-256'}, k, 256);
    return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  let h = 5381; for (const c of salt + pw) h = (h * 33 + c.charCodeAt(0)) >>> 0; return 'x' + h.toString(16);
}

// ---------- Le serveur (Supabase, table fam_docs). Sans lui, tout marche sur le téléphone. ----------
let BK = null;
function famErr(e) {
  const m = String(e?.message || e?.msg || e || '').toLowerCase(), c = String(e?.code || '');
  const out = code => ({code, msg: m});
  if (e?.code && ['denied', 'badlogin', 'exists', 'weak', 'confirm', 'closed', 'rate', 'net', 'other'].includes(e.code)) return e;
  if (c === '42501' || /row-level security|permission denied|non autoris/.test(m)) return out('denied');
  if (c === 'invalid_credentials' || /invalid login/.test(m)) return out('badlogin');
  if (c === 'user_already_exists' || /already (been )?registered|already exists/.test(m)) return out('exists');
  if (c === 'weak_password' || /password should|at least \d/.test(m)) return out('weak');
  if (c === 'email_not_confirmed' || /not confirmed/.test(m)) return out('confirm');
  if (c === 'signup_disabled' || /signups? not allowed|signup.*disabled/.test(m)) return out('closed');
  if (/rate limit|too many/.test(m)) return out('rate');
  if (/failed to fetch|networkerror|network request|load failed|fetch/.test(m)) return out('net');
  return out('other');
}
function famSupabase(sb) {
  const ok = r => { if (r.error) throw famErr(r.error); return r.data; };
  const paged = async (f, since) => {
    const out = [];
    for (let from = 0; ; from += 1000) {
      let q = f(sb.from('fam_docs').select('uid,col,id,data,ts,srv_at'));
      if (since) q = q.gt('srv_at', since);
      const rows = ok(await q.order('srv_at').range(from, from + 999)); out.push(...rows);
      if (rows.length < 1000) return out;
    }
  };
  return {
    kind: 'supabase', sb, on: false,
    async ready() { const r = await sb.rpc('fam_ready'); return !r.error && r.data === true; },
    async signUp(email, password) {
      const r = await sb.auth.signUp({email, password}); if (r.error) throw famErr(r.error);
      if (!r.data.session) throw {code: r.data.user?.identities && !r.data.user.identities.length ? 'exists' : 'confirm'};
      return {uid: r.data.user.id, email: r.data.user.email};
    },
    async signIn(email, password) {
      const r = await sb.auth.signInWithPassword({email, password}); if (r.error) throw famErr(r.error);
      return {uid: r.data.user.id, email: r.data.user.email};
    },
    async magic(email, redirect) { ok(await sb.auth.signInWithOtp({email, options: {emailRedirectTo: redirect, shouldCreateUser: false}})); },
    async session() { const r = await sb.auth.getSession(); const x = r.data?.session?.user; return x ? {uid: x.id, email: x.email} : null; },
    async signOut() { try { await sb.auth.signOut({scope: 'local'}); } catch (e) {} },
    async put(uid, col, id, data, ts) { ok(await sb.rpc('fam_put', {p_uid: uid, p_col: col, p_id: id, p_data: data, p_ts: ts})); },
    pull(uid, since) { return paged(q => q.eq('uid', uid), since); },
    pullAll(since) { return paged(q => q, since); },
    async allow() { return ok(await sb.from('fam_allow').select('email,name,added_at').order('added_at')); },
    async allowAdd(email, name) { ok(await sb.from('fam_allow').upsert({email: String(email).trim().toLowerCase(), name})); },
    async allowDel(email) { ok(await sb.from('fam_allow').delete().eq('email', email)); },
    async setPassword(email, pw) { ok(await sb.rpc('fam_set_password', {p_email: email, p_pw: pw})); }
  };
}
async function famBackend(storageKey = 'fam-auth') {
  if (window.FAM_MOCK) { BK = window.FAM_MOCK; BK.on = await BK.ready().catch(() => false); return BK; }
  if (!window.supabase?.createClient) { BK = null; return null; }
  const sb = window.supabase.createClient(FAM_SB.url, FAM_SB.key,
    {auth: {storageKey, persistSession: true, autoRefreshToken: true, detectSessionInUrl: storageKey !== 'fam-auth'}});
  BK = famSupabase(sb);
  try { BK.on = await Promise.race([BK.ready(), new Promise(r => setTimeout(() => r(false), 3500))]); } catch (e) { BK.on = false; }
  return BK;
}
// Réseau lent à l'ouverture : on redemande au serveur avant de créer un compte ou de se connecter.
async function famRecheck() {
  if (BK && !BK.on) { try { BK.on = await Promise.race([BK.ready(), new Promise(r => setTimeout(() => r(false), 6000))]); } catch (e) { BK.on = false; } }
  return !!BK?.on;
}

// Reprendre 10 s avant le dernier envoi reçu : une écriture qui finit un peu après une autre n'est jamais oubliée
// (relire deux fois la même chose ne change rien : la version la plus récente gagne).
const famSince = s => { if (!s) return s; const t = Date.parse(String(s).replace(/(\.\d{3})\d+/, '$1')); return isNaN(t) ? s : new Date(t - 10000).toISOString(); };
// La synchro : envoie ce qui a changé ici, puis récupère ce qui a changé ailleurs (programme ou message d'Oscar).
const FamSync = {
  state: 'local', t: 0, busy: false, again: false, last: 0,
  soon(ms = 700) { clearTimeout(this.t); this.t = setTimeout(() => this.run(), ms); },
  async run() {
    const a = FamAcc.cur();
    if (!a || a.local || !BK || !FS.uid) { this.state = a?.local ? 'local' : 'off'; return; }
    if (this.busy) { this.again = true; return; }
    this.busy = true;
    try {
      for (const k of Object.keys(FS.Q)) {
        const i = k.indexOf('/'), col = k.slice(0, i), id = k.slice(i + 1), ts = FS.Q[k];
        await BK.put(FS.uid, col, id, FS.D[col]?.[id] ?? {_del: true}, FS.M[k] || ts);
        if (FS.Q[k] === ts) delete FS.Q[k];
      }
      FS.save();
      FS.merge(await BK.pull(FS.uid, famSince(FS.pulled)));
      this.state = 'ok'; this.last = Date.now();
    } catch (e) {
      const x = famErr(e); this.state = x.code === 'denied' ? 'wait' : x.code === 'net' ? 'offline' : 'err';
      console.warn('synchro', x);
    } finally {
      this.busy = false; FS.emit('sync');
      if (this.again) { this.again = false; this.soon(1200); }
    }
  }
};

// ---------- Le programme : choisi par des règles, à partir du questionnaire ----------
const FAM_ALL_EQ = ['barre', 'halteres', 'kb', 'machine', 'poulie', 'elastique', 'banc', 'traction', 'box', 'mb', 'velo', 'corde', 'pdc'];
const FAM_SPORTS = [['boxe', 'Boxe'], ['course', 'Course à pied'], ['foot', 'Football'], ['velo', 'Vélo'], ['natation', 'Natation'], ['judo', 'Judo, lutte'], ['danse', 'Danse'], ['autre', 'Autre sport']];
const sportName = k => (FAM_SPORTS.find(x => x[0] === k) || [0, 'Sport'])[1];
// L'échauffement est construit à partir des exercices de la séance (des règles, pas d'IA) :
// 2 min pour chauffer, 2 à 4 mouvements pour les parties qui vont travailler, puis 1 série légère du 1er exercice.
// ex : la fiche (et la vidéo) d'un exercice proche, pour voir le geste.
const FAM_WU = {
  cardio: {n: 'Marche rapide, vélo ou rameur', d: '2 min', steps: ['Un rythme où tu peux encore parler.', 'Le cœur monte doucement, le corps chauffe.']},
  squat: {n: 'Squats lents au poids du corps', d: '10 fois', ex: 'squatpdc', steps: ['Pieds largeur d\'épaules, bras devant toi.', 'Descends lentement comme pour t\'asseoir, talons au sol.', 'Remonte en poussant le sol. Va un peu plus bas à chaque fois.']},
  fente: {n: 'Fentes arrière', d: '5 par jambe', ex: 'fente', steps: ['Debout, fais un grand pas en arrière.', 'Descends le genou arrière vers le sol, sans le poser.', 'Reviens et change de jambe.']},
  hinge: {n: 'Bascules du buste (« bonjour »)', d: '10 fois', steps: ['Debout, mains sur les hanches, genoux un peu pliés.', 'Penche le buste en avant en poussant les fesses en arrière, dos bien plat.', 'Tu sens l\'arrière des cuisses s\'étirer : remonte en serrant les fesses.']},
  cheville: {n: 'Montées sur la pointe des pieds', d: '15 fois', steps: ['Debout, une main sur un mur si besoin.', 'Monte sur la pointe des pieds, lentement.', 'Redescends les talons jusqu\'au sol.']},
  bras: {n: 'Grands cercles de bras', d: '10 par sens', steps: ['Debout, bras tendus sur les côtés.', 'Fais de grands cercles lents, vers l\'avant.', 'Puis 10 vers l\'arrière.']},
  mur: {n: 'Pompes contre un mur', d: '10 fois', ex: 'pompes', steps: ['Mains sur un mur à hauteur d\'épaules, un grand pas en arrière.', 'Corps droit de la tête aux talons.', 'Plie les coudes vers le mur, puis pousse.']},
  omo: {n: 'Serrer les omoplates', d: '12 fois', steps: ['Debout, bras tendus devant toi.', 'Tire les épaules en arrière : les omoplates se rapprochent.', 'Relâche, sans plier les coudes.']},
  chat: {n: 'Dos rond, dos creux', d: '8 fois', steps: ['À quatre pattes, mains sous les épaules.', 'Arrondis le dos en soufflant, la tête rentre.', 'Creuse le dos en inspirant, le regard devant.']},
  light: {n: '1 série légère', d: '10 rép.', steps: ['Le 1er exercice de ta séance, avec la moitié de ta charge.', 'Lentement, pour bien sentir le geste.']}
};
function famWarm(items, n = 6) {
  const P = new Set((items || []).map(x => EXF[x.ex]?.pat).filter(Boolean)), L = ['cardio'];
  if (P.has('squat') || P.has('lunge') || P.has('glute') || P.has('power') || P.has('impact')) L.push('squat');
  if (P.has('lunge') || P.has('glute')) L.push('fente');
  if (P.has('hinge')) L.push('hinge');
  if (P.has('calf') || P.has('impact')) L.push('cheville');
  if (['hpush', 'vpush', 'delts', 'arms', 'hpull', 'vpull'].some(x => P.has(x))) L.push('bras');
  if (P.has('hpush') || P.has('vpush')) L.push('mur');
  if (P.has('hpull') || P.has('vpull')) L.push('omo');
  if (P.has('core') || P.has('carry') || P.has('hinge')) L.push('chat');
  if (L.length < 3) L.push('squat', 'bras');
  const first = (items || []).map(x => EXF[x.ex]).find(e => e && !e.act && e.pat !== 'cardio');
  const out = [...new Set(L)].slice(0, n - (first ? 1 : 0)).map(id => ({id, ...FAM_WU[id]}));
  if (first) out.push({id: 'light', ...FAM_WU.light, n: '1 série légère : ' + first.n, ex: first.id});
  return out;
}
const FAM_WARM = [['Marche rapide, vélo ou rameur', '2 min'], ['Grands cercles de bras', '10 par sens'], ['Squats lents au poids du corps', '10'], ['Fentes arrière', '5 par jambe'], ['Pompes contre un mur', '10'], ['1 série légère du 1er exercice', '10 rép.']];
const ARM_B = ['curl', 'curlmarteau'], ARM_T = ['tripoulie', 'dipsbanc'];
const PAT_IDS = {impact: ['sautsquat', 'sautbox', 'corde', 'talons'], power: ['lancer', 'swing', 'sautbox', 'sautsquat']};
const MUS = {squat: 'cuisses', hinge: 'arrière des cuisses', lunge: 'une jambe', hpush: 'pousser', vpush: 'épaules', hpull: 'tirer', vpull: 'dos', core: 'gainage', glute: 'fessiers', power: 'puissance', impact: 'os', carry: 'porter', calf: 'mollets', arms: 'bras', delts: 'épaules', neck: 'cou', cardio: 'cardio'};

const famEquip = p => new Set(p.place === 'maison' ? ['pdc', ...(p.equip || [])] : FAM_ALL_EQ);
const famDoable = (e, eq, p) => (p.place !== 'maison' || e.place !== 'salle') && e.eq.some(q => eq.has(q));
// Os solides : l'objectif « os », ou l'âge où l'os se perd plus vite (femmes dès 40 ans, hommes dès 50 ans),
// sauf si la personne vise la force, le muscle ou un sport. On ne pose aucune question intime : l'âge suffit.
const famBones = p => p.goal === 'os' || ((p.age || 0) >= ({f: 40, m: 50}[p.sex] ?? 45) && !['muscle', 'force', 'sport'].includes(p.goal));
const isCombat = p => ['boxe', 'judo'].includes(p.sport?.kind);

function famPick(pat, role, ctx, inSess) {
  const {p, eq, used} = ctx, zones = p.zones || [], lvl = p.level || 1;
  let c = (PAT_IDS[pat] ? PAT_IDS[pat].map(id => EXF[id]) : FAM_EX.map(a => EXF[a[0]]).filter(e => e.pat === pat))
    .filter(e => e && famDoable(e, eq, p) && !inSess.has(e.id));
  c = c.filter(e => !e.zones.some(z => zones.includes(z)));
  if (!c.length) return null;
  const want = role === 'main' ? Math.min(3, lvl + 1) : lvl;
  const pref = [];
  if (pat === 'arms') pref.push(...([...inSess].some(id => ARM_B.includes(id)) ? ARM_T : ARM_B));
  if (pat === 'core' && isCombat(p)) pref.push('pallof', 'planchelat');
  if (pat === 'delts' && isCombat(p)) pref.push('rotext', 'facepull');
  if (pat === 'power' && isCombat(p)) pref.push('lancer');
  const score = e => -Math.abs(e.lvl - want) * 3 - (e.lvl > lvl + 1 ? 10 : 0) - (used.get(e.id) || 0) * 4
    + (p.place === 'les2' && e.place === 'tous' ? 2 : 0) + (pref.includes(e.id) ? 6 - pref.indexOf(e.id) : 0)
    - (PAT_IDS[pat] ? PAT_IDS[pat].indexOf(e.id) : 0);
  const order = id => FAM_EX.findIndex(a => a[0] === id);
  c.sort((a, b) => score(b) - score(a) || order(a.id) - order(b.id));
  return c[0];
}
function famScheme(role, e, p) {
  const g = p.goal || 'sante', lvl = p.level || 1, teen = (p.age || 30) < 18;
  const mainGoal = famBones(p) && ['sante', 'gras', 'os'].includes(g) ? 'os' : g;
  let s;
  if (role === 'finisher') s = {sets: 6, reps: [30, 30], rest: 60};
  else if (e.unit === 's') s = e.pat === 'carry' ? {sets: 3, reps: [30, 40], rest: 75} : e.pat === 'neck' ? {sets: 2, reps: [10, 15], rest: 30} : {sets: 3, reps: [20, 40], rest: 45};
  else if (role === 'power') s = e.id === 'sautsquat' ? {sets: 3, reps: [10, 10], rest: 60} : e.id === 'talons' ? {sets: 3, reps: [10, 15], rest: 45} : {sets: 3, reps: [5, 5], rest: 75};
  else if (role === 'main') s = ({
    force: {sets: 4, reps: [4, 6], rir: 2, rest: 150}, muscle: {sets: 4, reps: [6, 10], rir: 2, rest: 120},
    os: {sets: 3, reps: [8, 10], rir: 3, rest: 120, prog5: true}, sport: {sets: 3, reps: [5, 8], rir: 2, rest: 120},
    gras: {sets: 3, reps: [8, 12], rir: 2, rest: 90}, sante: {sets: 3, reps: [8, 12], rir: 3, rest: 90}
  })[mainGoal] || {sets: 3, reps: [8, 12], rir: 2, rest: 90};
  else if (role === 'second') s = {sets: 3, reps: g === 'force' ? [6, 8] : [8, 12], rir: g === 'sante' ? 3 : 2, rest: 90};
  else if (role === 'core') s = {sets: 3, reps: [8, 12], rest: 45};
  else s = {sets: g === 'muscle' ? 3 : 2, reps: [10, 15], rir: g === 'muscle' ? 1 : 2, rest: 60};
  s = {...s};
  if (e.unit === 'kg' && s.rir == null && role !== 'power') s.rir = 2;
  if (lvl === 1 && s.rir != null) { s.rir = Math.min(4, s.rir + 1); s.sets = Math.min(s.sets, 3); }
  // Il s'arrête trop tôt : 1 en réserve sur les petits exercices, et la dernière série jusqu'à l'échec (sans danger
  // sur une machine, une poulie ou un petit haltère). Squat, soulevé de terre et fentes restent à 2 en réserve (le dos).
  const iso = role === 'acc' && e.unit !== 's';
  if (p.effort === 'stop' && !teen) { if (iso) { s.rir = 1; s.fail = true; } else if (role === 'second' && s.rir != null) s.rir = Math.max(['squat', 'hinge', 'lunge'].includes(e.pat) ? 2 : 1, s.rir - 1); }
  if (p.effort === 'fail' && !teen && iso) s.fail = true;
  if (teen && s.rir != null) s.rir = Math.max(2, s.rir);
  return s;
}
const famItemMin = it => { const e = EXF[it.ex]; const work = e?.unit === 's' ? it.reps[1] : it.reps[1] * 3.5; return (it.sets * (work + it.rest) + 45) / 60; };
const famSessMin = (items, warm = 5) => Math.round(warm + items.reduce((a, it) => a + famItemMin(it), 0));

function famTemplates(p) {
  const F = {
    A: [['squat', 'main'], ['hpush', 'second'], ['hpull', 'second'], ['hinge', 'second'], ['core', 'core'], ['delts', 'acc'], ['arms', 'acc']],
    B: [['hinge', 'main'], ['vpush', 'second'], ['vpull', 'second'], ['lunge', 'second'], ['core', 'core'], ['glute', 'acc'], ['arms', 'acc']],
    C: [['lunge', 'main'], ['hpush', 'second'], ['hpull', 'second'], ['squat', 'second'], ['core', 'core'], ['delts', 'acc'], ['calf', 'acc']]
  };
  const H = {
    H1: [['hpush', 'main'], ['hpull', 'main'], ['vpush', 'second'], ['vpull', 'second'], ['delts', 'acc'], ['arms', 'acc'], ['arms', 'acc']],
    H2: [['vpush', 'main'], ['vpull', 'main'], ['hpush', 'second'], ['hpull', 'second'], ['delts', 'acc'], ['arms', 'acc'], ['arms', 'acc']],
    B1: [['squat', 'main'], ['hinge', 'second'], ['lunge', 'second'], ['glute', 'acc'], ['calf', 'acc'], ['core', 'core']],
    B2: [['hinge', 'main'], ['squat', 'second'], ['lunge', 'second'], ['glute', 'acc'], ['core', 'core'], ['calf', 'acc']]
  };
  const f = clamp(p.freq || 2, 1, 6);
  const L = f <= 3 ? ['A', 'B', 'C'].slice(0, f) : f === 4 ? ['H1', 'B1', 'H2', 'B2'] : f === 5 ? ['H1', 'B1', 'H2', 'B2', 'A'] : ['H1', 'B1', 'H2', 'B2', 'A', 'B'];
  return L.map((k, i) => {
    let slots = (F[k] || H[k]).map(x => [...x]);
    const lower = !k.startsWith('H');
    if (famBones(p) && lower) slots.unshift(['impact', 'power']);
    if (famBones(p) && k === 'B') slots.splice(slots.length - 1, 0, ['carry', 'acc']);
    if (p.goal === 'sport') slots.unshift(['power', 'power']);
    if (isCombat(p)) slots.push(['neck', 'acc']);
    if (p.goal === 'gras') slots.push(['cardio', 'finisher']);
    return {key: k, letter: 'ABCDEF'[i], slots};
  });
}
const FAM_PROG_NAMES = {sante: 'Forme et santé', force: 'Plus fort', muscle: 'Prise de muscle', gras: 'Affûtage', sport: 'Prépa physique', os: 'Force et os'};
function famGenerate(p) {
  const eq = famEquip(p), used = new Map(), ctx = {p, eq, used}, dur = p.dur || 45;
  const sessions = famTemplates(p).map(t => {
    const inSess = new Set(), items = [];
    for (const [pat, role] of t.slots) {
      const e = famPick(pat, role, ctx, inSess); if (!e) continue;
      inSess.add(e.id); used.set(e.id, (used.get(e.id) || 0) + 1);
      const s = famScheme(role, e, p);
      items.push({ex: e.id, role, sets: s.sets, reps: s.reps, rir: s.rir ?? null, rest: s.rest, fail: !!s.fail, prog5: !!s.prog5, note: ''});
    }
    // La séance tient dans le temps choisi : on retire d'abord les petits exercices, puis une série aux moyens.
    // Pour les os, le porter lourd et les petits chocs restent : on coupe autre chose.
    const bone = x => famBones(p) &&(EXF[x.ex].pat === 'carry' || (x.role === 'power' && PAT_IDS.impact.includes(x.ex)));
    const last = r => { let i = -1; items.forEach((x, k) => { if ((!r || x.role === r) && !bone(x)) i = k; }); return i; };
    const cut = () => { for (const r of ['finisher', 'acc']) { const i = last(r); if (i >= 0 && items.length > 3) { items.splice(i, 1); return true; } } const s2 = items.find(x => x.role === 'second' && x.sets > 2); if (s2) { s2.sets--; return true; } const m = items.find(x => x.role === 'main' && x.sets > 3); if (m) { m.sets--; return true; } const i = last(); if (items.length > 3 && i > 0) { items.splice(i, 1); return true; } return false; };
    while (famSessMin(items) > dur + 2 && cut());
    if (dur >= 60) items.filter(x => x.role === 'second' && x.sets < 4).forEach(x => { if (famSessMin(items) + famItemMin({...x, sets: 1}) <= dur + 2) x.sets++; });
    const mus = [...new Set(items.filter(x => ['main', 'second', 'power'].includes(x.role)).map(x => MUS[EXF[x.ex].pat]))].slice(0, 3);
    return {id: t.letter, name: 'Séance ' + t.letter, sub: mus.join(' · '), items};
  });
  const days = (p.days || []).slice().sort((a, b) => a - b);
  return {v: 1, by: 'auto', name: FAM_PROG_NAMES[p.goal] || 'Ton programme', goal: p.goal, freq: p.freq || sessions.length,
    days, start: monday(today()), created: today(), sessions};
}
// Vérifie un programme venu d'ailleurs (appli coach, ou bloc JSON écrit avec le skill coach-famille).
function famCheckProg(o) {
  const err = [];
  if (!o || typeof o !== 'object') return {ok: false, err: ['Ce n\'est pas un programme.']};
  const sessions = Array.isArray(o.sessions) ? o.sessions : [];
  if (!sessions.length) err.push('Aucune séance.');
  const out = {v: 1, by: o.by || 'coach', name: String(o.name || 'Programme d\'Oscar').slice(0, 60), goal: o.goal || null,
    freq: clamp(Number(o.freq) || sessions.length || 2, 1, 7), days: Array.isArray(o.days) ? o.days.filter(d => d >= 0 && d <= 6) : [],
    start: /^\d{4}-\d\d-\d\d$/.test(o.start || '') ? o.start : monday(today()), created: today(), note: String(o.note || '').slice(0, 400), sessions: []};
  sessions.forEach((s, i) => {
    const items = [];
    (s.items || []).forEach((it, j) => {
      const e = EXF[it.ex]; if (!e) { err.push(`Séance ${i + 1}, exercice ${j + 1} : « ${it.ex} » n'existe pas dans la bibliothèque.`); return; }
      let r = Array.isArray(it.reps) ? it.reps.map(Number) : [Number(it.reps) || 10, Number(it.reps) || 10];
      if (r.length === 1) r = [r[0], r[0]];
      if (!(r[0] > 0) || r[1] < r[0]) { err.push(`Séance ${i + 1}, ${e.n} : répétitions à revoir.`); return; }
      items.push({ex: e.id, role: it.role || (j === 0 ? 'main' : 'second'), sets: clamp(Math.round(Number(it.sets) || 3), 1, 8), reps: r,
        rir: it.rir == null || it.rir === '' ? null : clamp(Number(it.rir), 0, 5), rest: clamp(Math.round(Number(it.rest) || 90), 15, 300),
        fail: !!it.fail, prog5: !!it.prog5, note: String(it.note || '').slice(0, 160)});
    });
    out.sessions.push({id: String(s.id || 'ABCDEFG'[i]).slice(0, 3), name: String(s.name || 'Séance ' + 'ABCDEFG'[i]).slice(0, 40), sub: String(s.sub || '').slice(0, 60), items});
  });
  return {ok: !err.length && out.sessions.every(s => s.items.length), err, prog: out};
}

// ---------- La semaine : bloc de 4 semaines, la 4e allégée ----------
function famWeek(prog, k = today()) {
  const w = Math.max(0, Math.floor(ddiff(k, prog?.start || k) / 7));
  return {w, block: Math.floor(w / 4), n: (w % 4) + 1, deload: w % 4 === 3};
}
function famTarget(it, wk) {
  const t = {sets: it.sets, reps: [...it.reps], rir: it.rirAuto ? famRirAuto(it.ex) : it.rir, rest: it.rest, fail: !!it.fail};
  if (it.prog5 && wk.block >= 1) Object.assign(t, {sets: 5, reps: [5, 5], rir: 2, rest: 150});
  if (EXF[it.ex]?.act) return t;                                         // une activité garde sa durée
  if (wk.deload) { t.sets = Math.max(2, t.sets - 1); if (t.rir != null) t.rir++; t.fail = false; }
  return t;
}
// Les 3 versions d'une séance. Allégée : une série de moins partout, un petit exercice en moins, 1 répétition de
// plus en réserve (même charge : on garde la force, on baisse la fatigue). Express : les 3 gros exercices, 2 séries.
const FAM_VER = {full: 'Complète', light: 'Allégée', express: 'Express'};
// Une activité (vélo, marche…) raccourcie : 75 % en version allégée, 50 % en express, à la minute près.
const famActCut = (x, f) => { const v = Math.max(60, Math.round(x.t.reps[0] * f / 60) * 60); x.t.reps = [v, v]; };
function famVersion(sess, v, wk) {
  let items = sess.items.map(it => ({...it, t: famTarget(it, wk)}));
  if (v === 'light') {
    if (items.length > 4) { const i = items.map(x => x.role).lastIndexOf('acc'); items.splice(i >= 0 ? i : items.length - 1, 1); }
    items = items.filter(x => x.role !== 'finisher');
    items.forEach(x => { if (EXF[x.ex]?.act) return famActCut(x, 0.75); x.t.sets = Math.max(2, x.t.sets - 1); if (x.t.rir != null) x.t.rir++; x.t.fail = false; });
  } else if (v === 'express') {
    const big = items.filter(x => ['main', 'second'].includes(x.role));
    items = (big.length >= 3 ? big : items.filter(x => x.role !== 'finisher')).slice(0, 3);
    items.forEach(x => { if (EXF[x.ex]?.act) return famActCut(x, 0.5); x.t.sets = 2; x.t.rest = Math.min(x.t.rest, 75); x.t.fail = false; });
  }
  return items;
}
const famVerMin = (sess, v, wk) => famSessMin(famVersion(sess, v, wk).map(x => ({...x, sets: x.t.sets, reps: x.t.reps, rest: x.t.rest})), v === 'express' ? 3 : 5);

// ---------- Mes séances (créées par la personne) ----------
const famMine = () => SRC.list('mysess').sort((a, b) => (a.at || 0) - (b.at || 0));
const famSess = id => { const m = SRC.get('mysess', id); return progOf()?.sessions.find(x => x.id === id) || (m ? {...m, id} : null); };
// Ses propres séances ne changent pas selon la semaine du programme (pas de semaine allégée imposée).
const famWeekFor = s => s?.mine ? {w: 0, block: 0, n: 1, deload: false} : famWeek(progOf());
// Le prénom pour dire bonjour. Un mot de famille (« Maman », « Papi »…) n'est pas un prénom : on le demande.
const FAM_ROLE = /^(maman|papa|mam|pap|mamie|mamy|mami|papi|papy|tata|tatie|tonton|mémé|meme|mémère|pépé|pepe|pépère|grand-?m[eè]re|grand-?p[eè]re|mamounette|daron|daronne|moi|test)$/i;
function famFirst() {
  const n = String(prof().name || FamAcc.cur()?.name || '').trim().split(/\s+/)[0] || '';
  return !n || FAM_ROLE.test(n) ? '' : n.charAt(0).toUpperCase() + n.slice(1);
}

// ---------- Ce qui a été fait ----------
const famLogs = () => SRC.list('log').filter(l => l.date).sort((a, b) => (a.date + (a.at || '')).localeCompare(b.date + (b.at || '')));
const famLastLog = () => famLogs().at(-1) || null;
const famLogsOn = k => famLogs().filter(l => l.date === k);
const famSportOn = k => SRC.list('sport').filter(s => s.date === k);
function famHist(exId) {
  const out = [];
  for (const l of famLogs().reverse()) for (const x of l.items || []) if (x.ex === exId) { const sets = (x.sets || []).filter(s => s.done); if (sets.length) out.push({date: l.date, sets, v: l.v}); }
  return out;
}
const famInc = (e, kg) => e.eq[0] === 'kb' ? 4 : e.eq.includes('halteres') ? (kg < 10 ? 1 : 2) : 2.5;
const e1rm = (kg, r) => kg * (1 + r / 30);
// La charge de départ, sans IA : une charge de travail moyenne (10 répétitions) en part du poids du corps, pour chaque
// type d'exercice et de matériel, ajustée au sexe, à l'âge, au niveau, puis aux répétitions et à la réserve visées.
// Si la personne a déjà fait un exercice proche (même mouvement), on part de sa vraie force sur celui-là.
const KG_ID = {squat: 0.75, sqfront: 0.6, presse: 1.5, sdt: 1, rdl: 0.6, thrust: 0.9, dcbarre: 0.6, dchalt: 0.22, dmhalt: 0.15, dmbarre: 0.4, rowbarre: 0.5, rowhalt: 0.25,
  tirvert: 0.55, tirhoriz: 0.5, chestpress: 0.5, legcurl: 0.35, legext: 0.45, curl: 0.1, curlmarteau: 0.11, tripoulie: 0.2, elevlat: 0.06, gobelet: 0.25, swing: 0.2,
  landmine: 0.25, lombaire: 0.1, facepull: 0.15, fermier: 0.35, mollets: 0.5, abduction: 0.4, x_sqhack: 0.9, x_presse1: 0.7, x_sdttrap: 1, x_sdtsumo: 0.95,
  x_goodmorning: 0.35, x_thrustmach: 0.8, x_pontbarre: 0.7, x_dcinc: 0.5, x_dcinchalt: 0.2, x_dcserre: 0.5, x_peckdeck: 0.35, x_dips: 0.15, x_arnold: 0.12,
  x_curlbarre: 0.25, x_curlez: 0.25, x_barrefront: 0.25, x_tricorde: 0.18, x_hauss: 0.3, x_haussbarre: 0.6, x_mollassis: 0.4, x_adductmach: 0.4};
const KG_PAT = {squat: 0.7, hinge: 0.75, lunge: 0.45, glute: 0.8, calf: 0.6, adduct: 0.4, hpush: 0.55, vpush: 0.38, hpull: 0.5, vpull: 0.55, delts: 0.12, arms: 0.22, core: 0.2, carry: 0.35, power: 0.35, cardio: 0.2};
const KG_EQ = {barre: 1, machine: 1, poulie: 0.85, halteres: 0.4, kb: 0.45};
const UP = new Set(['hpush', 'vpush', 'hpull', 'vpull', 'delts', 'arms']);
const famKgRatio = e => KG_ID[e.id] ?? (KG_PAT[e.pat] || 0.3) * (KG_EQ[e.eq.find(q => KG_EQ[q])] || 0.4);
const KB_SIZES = [4, 6, 8, 10, 12, 14, 16, 20, 24, 28, 32, 40];
function famKgRound(e, kg) {
  const q = e.eq.find(x => KG_EQ[x]) || e.eq[0];
  if (q === 'kb') return KB_SIZES.reduce((a, b) => Math.abs(b - kg) < Math.abs(a - kg) ? b : a, 4);
  if (q === 'halteres') return Math.max(1, kg < 10 ? Math.round(kg) : Math.round(kg / 2) * 2);
  const r = Math.max(q === 'barre' ? 20 : 2.5, Math.round(kg / 2.5) * 2.5);
  return r;
}
function famEstKg(exId, t) {
  const e = EXF[exId]; if (!e || e.act || e.unit !== 'kg' || !e.eq.some(q => KG_EQ[q])) return null;
  const p = prof(), reps = (t?.reps?.[0] || 10) + (t?.rir ?? 2);
  // 1) Un exercice proche déjà fait : sa force estimée (1 répétition max), convertie avec les rapports des deux exercices.
  let rm = null;
  for (const l of famLogs().slice(-40)) for (const x of l.items || []) {
    const o = EXF[x.ex]; if (!o || o.id === e.id || o.pat !== e.pat || o.unit !== 'kg') continue;
    for (const s of x.sets || []) if (s.done && Number(s.kg) > 0) { const v = e1rm(Number(s.kg), Number(s.reps) || 1) * famKgRatio(e) / famKgRatio(o); if (!rm || v > rm) rm = v; }
  }
  // 2) Sinon : le poids du corps, le sexe, l'âge et le niveau.
  if (!rm) {
    const bw = Number(p.kg) || (p.sex === 'f' ? 65 : 75), age = Number(p.age) || 35, lvl = Number(p.level) || 1;
    const sexF = p.sex === 'f' ? (UP.has(e.pat) ? 0.55 : 0.7) : 1;
    const ageF = age < 18 ? 0.7 : age <= 40 ? 1 : Math.max(0.55, 1 - (age - 40) * 0.011);
    const lvF = ({1: 0.5, 2: 0.75, 3: 1})[lvl] || 0.5;
    rm = bw * famKgRatio(e) * sexF * ageF * lvF * (1 + 10 / 30);
  }
  const kg = rm / (1 + reps / 30);
  return kg > 0 ? famKgRound(e, kg) : null;
}
// La réserve visée (répétitions qu'il reste en fin de série) dans ses propres séances : réglée par l'appli, jamais par la
// personne (sinon tout devient trop facile). Selon l'objectif et le niveau ; plus de marge les 2 premières fois.
function famRirAuto(exId) {
  const p = prof(), e = EXF[exId]; if (!e || e.act || e.unit === 's') return null;
  let r = ({force: 2, muscle: 2, sport: 2, gras: 2, os: 3, sante: 3})[p.goal] ?? 2;
  if ((p.level || 1) === 1) r++;
  if (famHist(exId).length < 2) r = Math.max(r, 3);
  if ((p.age || 30) < 18) r = Math.max(r, 2);
  return Math.min(4, r);
}
// La charge proposée : progression double. Toutes les séries en haut de la fourchette (sans aller plus loin que
// prévu) → on ajoute un cran. Bien trop facile (2 en réserve de plus que prévu) → un cran aussi. Loin du bas → on
// baisse d'un cran. Sinon même charge, une répétition de plus.
function famSuggest(exId, t, opt = {}) {
  const e = EXF[exId], H = famHist(exId);
  if (e?.act) return {kg: null, reps: t.reps[0], why: ''};            // une activité : la durée prévue, sans « record »
  if (!H.length) { const kg = famEstKg(exId, t); return {kg, reps: t.reps[1], why: kg ? 'Charge conseillée pour commencer, d\'après ton profil : ajuste-la si besoin.' : '', first: true, est: !!kg}; }
  const ws = H[0].sets, best = Math.max(...ws.map(s => Number(s.reps) || 0)), lastRir = ws.at(-1)?.rir;
  const allTop = ws.every(s => (Number(s.reps) || 0) >= t.reps[1]);
  if (e.unit !== 'kg' || !ws.some(s => Number(s.kg) > 0)) {
    const step = e.unit === 's' ? 5 : 1;
    return {kg: null, reps: allTop ? Math.min(best + step, t.reps[1] + step * 3) : clamp(best, t.reps[0], t.reps[1]), why: allTop ? 'Objectif atteint la dernière fois : un peu plus' : '', last: H[0]};
  }
  const kg = Math.max(...ws.map(s => Number(s.kg) || 0)), inc = famInc(e, kg);
  const easy = lastRir != null && t.rir != null && lastRir >= t.rir + 2;
  const low = ws.filter(s => Number(s.reps) < t.reps[0] - 1).length >= Math.ceil(ws.length / 2);
  let nk = kg, why = '', reps = clamp(best + (allTop ? 0 : 1), t.reps[0], t.reps[1]);
  if ((allTop && (lastRir == null || t.rir == null || lastRir >= t.rir)) || easy) { nk = kg + inc; reps = t.reps[0]; why = easy ? 'Trop facile la dernière fois : +' + u(fkg(inc), 'kg') : 'Tout réussi la dernière fois : +' + u(fkg(inc), 'kg'); }
  else if (low) { nk = Math.max(0, kg - inc); reps = t.reps[0]; why = 'On baisse d\'un cran pour bien faire les répétitions'; }
  if (opt.comeback) { nk = Math.round(nk * 0.9 * 2) / 2; why = 'Reprise : −10 % pour cette fois'; }
  return {kg: Math.round(nk * 2) / 2, reps, why, last: H[0]};
}
function famBest(exId, skipLog) {
  const e = EXF[exId]; let b = null;
  for (const l of famLogs()) {
    if (l.id === skipLog) continue;
    for (const x of l.items || []) if (x.ex === exId) for (const s of x.sets || []) {
      if (!s.done) continue;
      const v = e.unit === 'kg' && Number(s.kg) > 0 ? e1rm(Number(s.kg), Number(s.reps) || 0) : Number(s.reps) || 0;
      if (!b || v > b.v) b = {v, kg: Number(s.kg) || 0, reps: Number(s.reps) || 0, date: l.date, unit: e.unit === 'kg' && Number(s.kg) > 0 ? 'kg' : e.unit};
    }
  }
  return b;
}
function famRecords(log) {
  const out = [];
  for (const x of log.items || []) {
    const e = EXF[x.ex]; if (!e || e.act) continue;
    const prev = famBest(x.ex, log.id); if (!prev) continue;
    let top = null;
    for (const s of x.sets || []) if (s.done) { const v = e.unit === 'kg' && Number(s.kg) > 0 ? e1rm(Number(s.kg), Number(s.reps) || 0) : Number(s.reps) || 0; if (!top || v > top.v) top = {v, kg: Number(s.kg) || 0, reps: Number(s.reps) || 0}; }
    if (top && top.v > prev.v * 1.005) out.push({ex: x.ex, ...top, unit: e.unit === 'kg' && top.kg > 0 ? 'kg' : e.unit, prev});
  }
  return out;
}
const famTonnage = log => (log.items || []).reduce((a, x) => a + (x.sets || []).filter(s => s.done).reduce((b, s) => b + (Number(s.kg) || 0) * (Number(s.reps) || 0), 0), 0);
const famSetsDone = log => (log.items || []).reduce((a, x) => a + (x.sets || []).filter(s => s.done).length, 0);

// ---------- Les flammes ----------
// Séances : une semaine est réussie quand on fait au moins les 2/3 de son objectif (arrondi au-dessus) :
// 1 → 1, 2 → 2, 3 → 2, 4 → 3, 5 → 4, 6 → 4. La flamme Séances = le nombre de semaines réussies d'affilée.
// La semaine en cours ne casse rien tant qu'elle n'est pas finie.
const famNeed = (goal = famGoal()) => Math.ceil(goal * 2 / 3);
// Exercices rapides notés avec « + » : un jour en compte une seule séance, et rien de plus si une vraie séance est faite ce jour-là.
function famWeekDone(mon, upto) {
  const end = upto || dadd(mon, 6), inW = k => k >= mon && k <= end, L = famLogs().filter(l => inW(l.date)), full = L.filter(l => !l.quick), fd = new Set(full.map(l => l.date));
  return full.length + new Set(L.filter(l => l.quick && !fd.has(l.date)).map(l => l.date)).size + SRC.list('sport').filter(x => inW(x.date)).length;
}
function famStreak() {
  const need = famNeed(), m0 = monday(today()), start = famStart();
  let n = famWeekDone(m0) >= need ? 1 : 0, mon = dadd(m0, -7);
  while (famWeekDone(mon) >= need && n < 520) { n++; mon = dadd(mon, -7); if (start && dadd(mon, 6) < start) break; }
  return n;
}
// Repas : une journée est réussie quand ce qui est coché comme mangé a au moins le minimum de protéines,
// de glucides et de lipides, et des calories dans une bande large autour du repère
// (perdre du gras : 80 à 108 % ; muscle : 90 à 120 % ; sinon 85 à 115 %).
// Une semaine Repas est réussie à partir de 4 jours réussis (un peu plus de la moitié : de la marge, sans être facile).
const famBand = g => g === 'gras' ? [0.8, 1.08] : g === 'muscle' ? [0.9, 1.2] : [0.85, 1.15];
const FAM_FOOD_NEED = 4;
function famFoodDay(k, p = prof()) {
  const P = famProt(p); if (!P || !p.meals || p.meals === 'non') return null;
  const d = famDayEat(k), kc = famKcal(p, k), [lo, hi] = famBand(kc?.goal);
  const protOk = d.p >= P.min, carbOk = !kc || d.c >= kc.carbMin, fatOk = !kc || d.f >= kc.fatMin;
  const kcalOk = !kc || (d.k >= kc.tgt * lo && d.k <= kc.tgt * hi);
  // Ce qu'il manque : [quoi, combien].
  const miss = [];
  if (!d.any) miss.push(['tick']);
  else {
    if (!protOk) miss.push(['p', P.min - d.p]);
    if (kc && d.k < kc.tgt * lo) miss.push(['k', Math.round((kc.tgt * lo - d.k) / 10) * 10 || 10]);
    if (!carbOk) miss.push(['c', kc.carbMin - d.c]);
    if (!fatOk) miss.push(['f', kc.fatMin - d.f]);
    if (kc && d.k > kc.tgt * hi) miss.push(['over']);
  }
  return {ok: d.any && protOk && kcalOk && carbOk && fatOk, protOk, kcalOk, carbOk, fatOk, d, P, kc, lo, hi, miss};
}
function famFoodWeek(mon) { let n = 0; for (let i = 0; i < 7; i++) { const k = dadd(mon, i); if (k > today()) break; if (famFoodDay(k)?.ok) n++; } return n; }
// Comme les séances : des semaines réussies d'affilée ; la semaine en cours compte dès qu'elle est réussie.
function famFoodStreak() {
  if (!famFoodDay(today())) return 0;
  const m0 = monday(today()); let n = famFoodWeek(m0) >= FAM_FOOD_NEED ? 1 : 0, mon = dadd(m0, -7);
  while (n < 520 && famFoodWeek(mon) >= FAM_FOOD_NEED) { n++; mon = dadd(mon, -7); }
  return n;
}
// Le sport du jour est bon : une séance, une activité ou le sport notés ; ou un jour de repos prévu.
function famMoveDay(k) {
  const did = famLogsOn(k).length > 0 || famSportOn(k).length > 0;
  const planned = famPlanDays(monday(k)).includes(k) && (!famStart() || k >= famStart());
  return {ok: did || !planned, did, planned};
}
// La double flamme : un jour Repas réussi ET le sport du jour bon
// (une fois l'objectif séances de la semaine atteint, tous les jours suivants comptent).
function famDayFlame(k) {
  const fd = famFoodDay(k), mv = famMoveDay(k), wk = famWeekDone(monday(k), k) >= famNeed(), moveOk = mv.ok || wk;
  return {food: !!fd?.ok, move: mv.did, moveOk, giga: !!fd?.ok && moveOk, fd, mv, wk};
}
const famWeekCount = (k = today()) => { const mon = monday(k), end = dadd(mon, 6); return famWeekDone(mon) - SRC.list('sport').filter(x => x.date >= mon && x.date <= end).length; };
const famGoal = () => clamp(Number(prof().freq) || progOf()?.freq || 2, 1, 7);

// ---------- Le planning de la semaine ----------
function famPlanDays(mon) {
  const P = SRC.get('plan', mon); if (P?.days) return [...P.days].sort();
  const p = prof(); return (p.days || []).map(d => dadd(mon, d)).sort();
}
// Une séance posée sur un jour précis (glissée à la main, par la personne ou par Oscar) : plan.sess = {jour: id}.
const famPlanSess = mon => ({...(SRC.get('plan', mon)?.sess || {})});
// Placer une séance un jour (to). from : le jour qu'elle quitte, s'il y en a un. Les autres jours ne bougent pas.
function famPlace(sid, to, from) {
  if (from) { const m = monday(from), d = famPlanDays(m).filter(k => k !== from), S = famPlanSess(m); delete S[from]; FS.put('plan', m, {days: d, sess: S}); }
  const m = monday(to), d = [...new Set([...famPlanDays(m), to])].sort(), S = famPlanSess(m);
  if (sid) S[to] = sid; else delete S[to];
  FS.put('plan', m, {days: d, sess: S});
}
function famUnplace(k) { const m = monday(k), S = famPlanSess(m); delete S[k]; FS.put('plan', m, {days: famPlanDays(m).filter(x => x !== k), sess: S}); }
function famNextSess(prog = progOf(), after) {
  if (!prog?.sessions?.length) return null;
  const L = famLogs().filter(l => !after || l.date < after).filter(l => prog.sessions.some(s => s.id === l.sid));
  const last = L.at(-1); if (!last) return prog.sessions[0];
  const i = prog.sessions.findIndex(s => s.id === last.sid);
  return prog.sessions[(i + 1) % prog.sessions.length];
}
// Le planning perso : des activités ajoutées une fois, ou chaque semaine (les jours choisis).
// Enlever un seul jour = le sauter (skip) ; arrêter chaque semaine = une date de fin (until). Rien n'est effacé du passé.
const famAgenda = () => SRC.list('agenda').filter(a => a && !a.del);
function famAgendaOn(k) {
  const w = dow(k);
  return famAgenda().filter(a => a.rep ? (a.days || []).includes(w) && k >= (a.from || '') && (!a.until || k <= a.until) && !(a.skip || []).includes(k) : a.date === k)
    .map(a => ({...a, done: famLogsOn(k).some(l => l.sid === 'act' && (a.ex ? l.items?.[0]?.ex === a.ex : l.name === a.n))}))
    .sort((x, y) => (x.at || 0) - (y.at || 0));
}
const famSportSkip = k => !!SRC.get('flag', 'spskip-' + k);
// Les séances prévues de la semaine, avec leur état : faite, manquée, aujourd'hui, à venir.
function famWeekPlan(mon = monday(today())) {
  const prog = progOf(), t = today(), days = famPlanDays(mon), pin = famPlanSess(mon), out = [], start = famStart();
  const nx = famNextSess(prog);
  let rot = nx && prog ? prog.sessions.indexOf(nx) : 0;
  for (let i = 0; i < 7; i++) {
    const k = dadd(mon, i), logs = famLogsOn(k), planned = days.includes(k) && (!start || k >= start);
    const row = {k, planned, logs, sport: famSportOn(k), sportPlanned: (prof().sport?.days || []).includes(i) && !!prof().sport?.kind && !famSportSkip(k), mob: SRC.get('mob', k), ag: famAgendaOn(k)};
    if (logs.length) row.state = 'done';
    else if (planned && k < t) row.state = 'missed';
    else if (planned && (pin[k] && famSess(pin[k]))) { row.state = k === t ? 'today' : 'next'; row.sess = famSess(pin[k]); row.pinned = true; }
    else if (planned && prog?.sessions?.length) {
      // L'ordre du programme, en sautant une séance déjà posée à la main cette semaine (pas deux fois la même).
      const L = prog.sessions, used = new Set(Object.entries(pin).filter(([d]) => days.includes(d) && d >= t).map(([, v]) => v));
      for (let j = 0; j < L.length && used.has(L[rot % L.length].id) && used.size < L.length; j++) rot++;
      row.state = k === t ? 'today' : 'next'; row.sess = L[rot % L.length]; rot++;
    }
    else row.state = 'rest';
    out.push(row);
  }
  return out;
}
// Le jour où le compte a commencé : rien n'est « manqué » avant.
const famStart = () => prof().created || progOf()?.created || null;
// Une séance prévue ces 3 derniers jours, pas faite, et rien fait depuis : on la propose aujourd'hui, allégée.
function famMissed() {
  const t = today(), last = famLastLog(), start = famStart();
  for (let i = 1; i <= 3; i++) {
    const k = dadd(t, -i);
    if (start && k < start) return null;
    if (!famPlanDays(monday(k)).includes(k)) continue;
    if (last && last.date >= k) return null;
    if (SRC.get('flag', 'missed-' + k)) return null;
    return k;
  }
  return null;
}

// ---------- Forme du jour et charge ----------
// Énergie 40 %, sommeil 35 %, courbatures 25 % ; stress fort −10. Malade = 15. Jamais un score de montre : son ressenti.
function famForme(c) {
  if (!c) return null; if (c.sick) return 15;
  if (c.energy == null || c.sleep == null || c.sore == null) return null;
  const f = x => (clamp(Number(x) || 2, 1, 3) - 1) / 2;
  let s = 100 * (0.4 * f(c.energy) + 0.35 * f(c.sleep) + 0.25 * f(c.sore));
  if (c.stress === 1) s -= 10;
  return Math.round(clamp(s, 0, 100));
}
const famFormeWord = f => f == null ? '' : f >= 75 ? 'En forme' : f >= 55 ? 'Correct' : f >= 35 ? 'Fatigué' : 'Petite forme';
function famLoadOn(k) {
  return famLogsOn(k).reduce((a, l) => a + (Number(l.rpe) || 6) * (Number(l.min) || 40), 0) + famSportOn(k).reduce((a, s) => a + (Number(s.rpe) || 6) * (Number(s.min) || 60), 0);
}
function famLoadRatio(k = today()) {
  let acute = 0, chronic = 0;
  for (let i = 0; i < 28; i++) { const v = famLoadOn(dadd(k, -i)); chronic += v; if (i < 7) acute += v; }
  const first = [...famLogs().map(l => l.date), ...SRC.list('sport').map(s => s.date)].sort()[0];
  if (!first || ddiff(k, first) < 14 || !chronic) return null;
  return acute / (chronic / 4);
}
// Quelle version proposer aujourd'hui, et pourquoi (une phrase courte).
function famReco(k = today()) {
  const c = SRC.get('check', k), f = famForme(c), last = famLastLog(), gap = last ? ddiff(k, last.date) : null;
  const missed = famMissed(), ratio = famLoadRatio(k), sp = prof().sport?.kind;
  if (c?.sick) return {v: 'rest', why: 'Malade : repos aujourd\'hui. On reprend 24' + NB + 'h après la fin des signes.'};
  if (f != null && f < 35) return {v: 'express', why: 'Petite forme : 15' + NB + 'minutes suffisent aujourd\'hui.'};
  if (f != null && f < 60) return {v: 'light', why: 'Forme moyenne : version allégée, une série de moins.'};
  if (gap != null && gap > 10) return {v: 'light', why: 'Reprise en douceur après ' + plural(gap, 'jour', 'jours') + ' : charges −10' + NB + '%.', comeback: true};
  if (missed) return {v: 'light', why: 'Séance de ' + DAYS[dow(missed)] + ' rattrapée, en version allégée : on ne double jamais.', missed};
  if (ratio && ratio > 1.3) return {v: 'light', why: 'Grosse semaine' + (sp ? ' (' + sportName(sp).toLowerCase() + ' compris)' : '') + ' : version allégée.'};
  return {v: 'full', why: f != null ? 'Bonne forme : séance complète.' : ''};
}

// ---------- Repas ----------
const FAM_MOMENTS = [['pd', 'Petit-déjeuner', 'matin'], ['dej', 'Déjeuner', 'repas'], ['col', 'Collation', 'collation'], ['din', 'Dîner', 'repas']];
// Les protéines du jour, en grammes par kilo de poids (études solides) :
// - minimum 1,2 g/kg : garder son muscle quand on s'entraîne (ACSM, ISSN ; PROT-AGE après 65 ans : 1,0 à 1,2) ;
// - objectif 1,6 g/kg : au-delà, le gain de muscle n'augmente presque plus (méta-analyse Morton 2018, 49 études) ;
// - 1,8 g/kg pour perdre du gras : en déficit, plus de protéines protège le muscle (Helms 2014, ISSN 2017).
// En cas de surpoids, on compte sur un poids de référence (IMC 27), sinon le chiffre serait trop haut.
function famProt(p = prof()) {
  const kg = Number(p.kg); if (!kg) return null;
  const h = Number(p.cm) / 100, ref = h ? Math.min(kg, 27 * h * h) : kg;
  const r5 = x => Math.round(x / 5) * 5, hi = p.goal === 'gras' ? 1.8 : 1.6;
  return {min: r5(ref * 1.2), goal: r5(ref * hi), hi};
}
const famProtTarget = (p = prof()) => famProt(p)?.goal ?? null;
// Un repas = une idée de plat (id, avec sa portion q : ½, 1, 1½, 2) et des aliments pesés (foods).
// Tout est calculé : calories, protéines, glucides, lipides. (txt + p : anciens repas écrits à la main.)
const famFoods = m => Array.isArray(m?.foods) ? m.foods : [];
function famMealMac(m) {
  const o = {k: 0, p: 0, c: 0, f: 0}; if (!m) return o;
  const I = m.id && MEALF[m.id], q = Number(m.q) || 1;
  if (I) { o.k += I.kcal * q; o.p += I.p * q; o.c += (I.c || 0) * q; o.f += (I.f || 0) * q; }
  else if (m.txt) { o.k += Number(m.kcal) || 0; o.p += Number(m.p) || 0; }
  for (const x of famFoods(m)) { o.k += Number(x.kcal) || 0; o.p += Number(x.p) || 0; o.c += Number(x.c) || 0; o.f += Number(x.f) || 0; }
  for (const key in o) o[key] = Math.round(o[key]);
  return o;
}
const famMealProt = m => famMealMac(m).p;
const famMealKcal = m => famMealMac(m).k;
const famMealName = m => { if (!m) return ''; const I = m.id && MEALF[m.id], q = Number(m.q) || 1, b = I ? (q !== 1 ? FAM_Q.find(x => x[0] === q)?.[1] + ' · ' : '') + I.n : m.txt || '', f = famFoods(m).map(x => x.n); return [b, ...f].filter(Boolean).join(' + '); };
const famMealEmpty = m => !m || (!m.id && !m.txt && !famFoods(m).length);
const FAM_Q = [[0.5, '½ portion'], [1, '1 portion'], [1.5, '1 portion ½'], [2, '2 portions']];
// Ce qui est mangé dans la journée : seulement les repas cochés (ok) ; pk = tout ce qui est prévu.
function famDayEat(k) {
  const m = SRC.get('meals', k) || {}, o = {k: 0, p: 0, c: 0, f: 0, pk: 0, any: false};
  for (const [s] of FAM_MOMENTS) { const x = m[s]; if (famMealEmpty(x)) continue; const a = famMealMac(x); o.pk += a.k; if (x.ok) { o.any = true; o.k += a.k; o.p += a.p; o.c += a.c; o.f += a.f; } }
  return o;
}

// ---------- Les calories (Mifflin-St Jeor : la formule la plus juste chez l'adulte) ----------
// Au repos = ce que le corps brûle allongé toute la journée (cœur, cerveau, chaleur).
// Par jour = au repos × l'activité de la journée, plus les séances de la semaine.
const FAM_ACTLV = [[1.2, 'Surtout assis(e)', 'Bureau, études, voiture, canapé'], [1.375, 'Un peu debout', 'Debout de temps en temps, un peu de marche'], [1.55, 'Souvent debout', 'Commerce, enseignement, soins : je marche beaucoup'], [1.725, 'Travail physique', 'Chantier, manutention : toujours en mouvement']];
// Les calories brûlées par le sport d'un jour : (MET − 1) × poids × heures (le « 1 », le repos, est déjà compté).
// Muscu ≈ 5 MET ; activités : leur MET ; sport du questionnaire : FAM_SPORT_MET.
function famExKcal(k, p = prof()) {
  const kg = Number(p.kg); if (!kg) return {kcal: 0, what: []};
  let kcal = 0; const what = [];
  for (const l of famLogsOn(k)) {
    let met = 5, h = (Number(l.min) || 0) / 60;
    if (l.sid === 'act') { const e = EXF[l.items?.[0]?.ex]; met = Number(e?.met) || 4; const sec = Number(l.items?.[0]?.sets?.[0]?.reps); if (sec) h = sec / 3600; }
    const c = (met - 1) * kg * h; kcal += c; what.push([l.name, Math.round(c)]);
  }
  for (const sp of famSportOn(k)) { const c = ((FAM_SPORT_MET[sp.kind] || 6) - 1) * kg * (Number(sp.min) || 0) / 60; kcal += c; what.push([sportName(sp.kind), Math.round(c)]); }
  return {kcal: Math.round(kcal / 10) * 10, what};
}
// k donné : les calories de CE jour (les séances et activités notées ce jour-là s'ajoutent).
// Sans k : la moyenne d'une journée (les séances de la semaine étalées), pour le questionnaire.
function famKcal(p = prof(), k) {
  const kg = Number(p.kg), cm = Number(p.cm), age = Number(p.age);
  if (!kg || !cm || !age) return null;
  const base = 10 * kg + 6.25 * cm - 5 * age, bmr = p.sex === 'f' ? base - 161 : p.sex === 'm' ? base + 5 : base - 78;
  const f = Number(p.actlv) || 1.375, sess = Math.min(6, Number(p.freq) || 0);
  const ex = k ? famExKcal(k, p) : null;
  const day = bmr * f + (ex ? ex.kcal : sess * 250 / 7);
  const teen = age < 18, g = p.goal;
  let tgt = g === 'gras' && !teen ? day * 0.85 : g === 'muscle' ? day * 1.08 : day;
  tgt = Math.max(tgt, bmr * 1.1, p.sex === 'm' ? 1500 : 1200);       // jamais trop bas
  const r10 = x => Math.round(x / 10) * 10, T = r10(tgt), P = famProt(p);
  // Lipides : 30 % des calories (au moins 0,8 g/kg) ; glucides : le reste.
  const fat = Math.round(Math.max(T * 0.3 / 9, kg * 0.8)), carb = Math.max(0, Math.round((T - (P ? P.goal : kg * 1.4) * 4 - fat * 9) / 4));
  // Les minimums : lipides 20 % des calories (repère OMS / ANSES, et au moins 0,5 g/kg) ;
  // glucides 3 g/kg pour qui fait du sport (ACSM), jamais sous 130 g (le besoin du cerveau), et un peu sous l'optimal.
  const ref = Math.min(kg, 27 * (cm / 100) ** 2);
  const fatMin = Math.round(Math.max(T * 0.2 / 9, ref * 0.5)), carbMin = Math.round(Math.min(Math.max(130, 3 * ref), carb * 0.8));
  return {bmr: r10(bmr), day: r10(day), tgt: T, fat, carb, fatMin, carbMin, ex, goal: g,
    why: g === 'gras' && !teen ? 'un peu moins (−15 %) pour perdre du gras, sans perdre de muscle' : g === 'muscle' ? 'un peu plus (+8 %) pour construire du muscle' : 'autant que tu dépenses, pour garder ton poids'};
}
// Remplit les cases vides avec des idées de repas, sans refaire le même plat dans les 3 jours.
// Avec tes repères : on essaie des menus et des portions, et on garde celui qui tombe entre le minimum et l'optimal
// (protéines, glucides, lipides) et au plus près de tes calories du jour. n = 1 : une seule journée.
function famFillWeek(mon, veg, n = 7) {
  const p = prof(), P = famProt(p), recent = [], ok = id => !recent.slice(-8).includes(id), QS = [0.5, 1, 1.5, 2];
  for (let j = -3; j < 0; j++) for (const [slot] of FAM_MOMENTS) { const x = (SRC.get('meals', dadd(mon, j)) || {})[slot]; if (x?.id) recent.push(x.id); }
  for (let i = 0; i < n; i++) {
    const k = dadd(mon, i), cur = SRC.get('meals', k) || {}, next = {...cur}, kc = famKcal(p, k), fix = {k: 0, p: 0, c: 0, f: 0}, empty = [];
    for (const [slot, , when] of FAM_MOMENTS) {
      if (famMealEmpty(cur[slot])) { empty.push([slot, when]); continue; }
      const a = famMealMac(cur[slot]); for (const x in fix) fix[x] += a[x]; if (cur[slot].id) recent.push(cur[slot].id);
    }
    if (!empty.length) continue;
    const lists = empty.map(([, when]) => { const L = FAM_MEALS.filter(m => m[2] === when && (!veg || m[4].includes('vege'))).map(m => m[0]), free = L.filter(ok); return free.length ? free : L; });
    let seed = [...k].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
    const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    const [lo, hi] = famBand(kc?.goal);
    const score = (K, Pp, C, F, nq) => {
      let e = Math.abs(K - kc.tgt) / kc.tgt + nq * 0.015;
      if (K < kc.tgt * lo || K > kc.tgt * hi) e += 1;
      if (P && Pp < P.min) e += 1 + (P.min - Pp) / P.min; else if (P && Pp >= P.goal) e -= 0.04;
      if (C < kc.carbMin) e += 0.5; if (F < kc.fatMin) e += 0.5;
      if (F > kc.fat * 1.3) e += 0.3 + (F - kc.fat * 1.3) / kc.fat;   // trop gras : loin de l'optimal
      e += Math.abs(C - kc.carb) / (kc.carb || 1) * 0.2 + Math.abs(F - kc.fat) / (kc.fat || 1) * 0.2;
      return e;
    };
    let best = null;
    for (let t = 0; t < (kc ? 40 : 1); t++) {
      const ids = lists.map(L => L[Math.floor(rnd() * L.length)]), M = ids.map(id => MEALF[id]);
      if (new Set(ids).size < ids.length && (best || t < 39)) continue;   // pas deux fois le même plat dans la journée
      if (!kc) { best = {ids, q: ids.map(() => 1)}; break; }
      const q = ids.map(() => 1), walk = j => {
        if (j === ids.length) {
          let K = fix.k, Pp = fix.p, C = fix.c, F = fix.f, nq = 0;
          for (let x = 0; x < M.length; x++) { K += M[x].kcal * q[x]; Pp += M[x].p * q[x]; C += (M[x].c || 0) * q[x]; F += (M[x].f || 0) * q[x]; if (q[x] !== 1) nq++; }
          const e = score(K, Pp, C, F, nq); if (!best || e < best.e) best = {ids: [...ids], q: [...q], e};
          return;
        }
        for (const v of QS) { q[j] = v; walk(j + 1); }
      };
      walk(0);
    }
    empty.forEach(([slot], j) => { const id = best.ids[j], q = best.q[j]; next[slot] = {...(cur[slot] || {}), id, fill: true}; if (q !== 1) next[slot].q = q; else delete next[slot].q; recent.push(id); });
    FS.put('meals', k, next);
  }
}
