// Récupération — instant sync. Fetches the last days of raw Garmin and Withings data and merges them
// into public.docs (garmin/YYYY-MM, withings/YYYY-MM), then stamps status/sync with the check time,
// even when nothing was new. Called by the phone app (Oscar's session), the cloud routine (ingest token) or the database's own clock (sync-cron.sql).
import { createClient } from 'npm:@supabase/supabase-js@2';

const OWNER = 'oscarbracq@yahoo.com';
const TOKEN_SHA256 = '7d3e47eda3a61b0c60e093ebb88e3f71717e4b5bfddb6ebf96c58b869d1c6351';
const GARMIN = 'https://personal.connectapi.garmin.com';
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-recup-token',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
// 227 = metabolic age computed by Withings (kept only to compare with our own estimate), 91 = pulse wave velocity (m/s).
const WTYPES: Record<number, string> = {1: 'weight', 6: 'fatPct', 8: 'fatKg', 76: 'muscleKg', 77: 'waterKg', 227: 'metaAge', 91: 'pwv'};
// Body Scan segments: 174 = fat mass, 175 = muscle mass, per measure 'position' (2 right arm, 3 left arm, 10 left leg, 11 right leg, 12 torso).
const WSEG: Record<number, string> = {174: 'fm', 175: 'mm'}, WPOS: Record<number, string> = {2: 'ra', 3: 'la', 10: 'll', 11: 'rl', 12: 'tr'};

// Server-side key, injected by Supabase (legacy name, or the newer JSON list of secret keys).
const serverKey = () => {
  const legacy = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (legacy) return legacy;
  const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}');
  return keys.default || Object.values(keys)[0] as string;
};
const db = createClient(Deno.env.get('SUPABASE_URL')!, serverKey(), {auth: {persistSession: false}});
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), {status, headers: {...CORS, 'Content-Type': 'application/json'}});
const r1 = (v: unknown) => typeof v === 'number' ? Math.round(v * 10) / 10 : undefined;
const pick = (o: Record<string, unknown>, names: string[]) => { for (const n of names) if (o[n] != null) return o[n]; return undefined; };
// Paris calendar day and clock time, whatever the server's time zone.
const parisDay = (d: Date) => new Intl.DateTimeFormat('en-CA', {timeZone: 'Europe/Paris'}).format(d);
const parisTime = (d: Date) => new Intl.DateTimeFormat('fr-FR', {timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit'}).format(d);
const addDays = (k: string, n: number) => { const d = new Date(k + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
// Garmin "local" timestamps are wall-clock values: read them as UTC to keep the local HH:MM.
const localHM = (v: unknown) => {
  if (v == null) return undefined;
  const d = typeof v === 'number' ? new Date(v) : new Date(String(v).replace(' ', 'T') + (String(v).endsWith('Z') ? '' : 'Z'));
  return isNaN(+d) ? undefined : d.toISOString().slice(11, 16);
};
const gmt = (v: unknown) => new Date(typeof v === 'number' ? v : String(v).replace(' ', 'T').replace(/Z?$/, 'Z'));
const clean = (o: Record<string, unknown>) => { Object.keys(o).forEach(k => o[k] === undefined && delete o[k]); return o; };

async function sha256(s: string) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
async function getDoc(collection: string, id: string) {
  const {data} = await db.from('docs').select('data').eq('collection', collection).eq('id', id).maybeSingle();
  return data?.data ?? null;
}
async function putDoc(collection: string, id: string, data: unknown) {
  const {error} = await db.from('docs').upsert({collection, id, data, updated_at: new Date().toISOString()});
  if (error) throw error;
}
async function getPrivate(k: string) {
  const {data} = await db.from('recup_private').select('v').eq('k', k).maybeSingle();
  return data?.v ?? null;
}
async function putPrivate(k: string, v: unknown) {
  const {error} = await db.from('recup_private').upsert({k, v, updated_at: new Date().toISOString()});
  if (error) throw error;
}

// Merges fresh days into the month documents; a fresh day replaces the fields it carries.
async function mergeMonths(collection: string, days: Record<string, Record<string, unknown>>, extra: (doc: Record<string, unknown>) => void = () => {}) {
  const months: Record<string, string[]> = {};
  for (const k of Object.keys(days).sort()) (months[k.slice(0, 7)] ||= []).push(k);
  for (const [m, keys] of Object.entries(months)) {
    const doc = (await getDoc(collection, m)) || {days: {}};
    doc.days ||= {};
    for (const k of keys) doc.days[k] = {...(doc.days[k] || {}), ...days[k]};
    doc.syncedAt = new Date().toISOString();
    extra(doc);
    await putDoc(collection, m, doc);
  }
  return Object.keys(days).length;
}

async function syncGarmin(nDays: number, debug: boolean) {
  // Access pass: from the personal API key Oscar pasted in the app's settings (recup_private.garmin.apiKey).
  // Each success also keeps that 24 h pass as a spare, used if Garmin refuses the key for a moment.
  let jwt = '', keyErr = '';
  const priv = (await getPrivate('garmin')) || {};
  const key = priv.apiKey || Deno.env.get('GARMIN_API_KEY');
  if (key) {
    const tr = await fetch(`${GARMIN}/personalapitoken-service/personal-api/personal-api-key/token`, {method: 'POST', headers: {Authorization: 'ApiKey ' + key}});
    if (tr.ok) {
      jwt = (await tr.text()).trim();
      try { const j = JSON.parse(jwt); jwt = j.token || j.accessToken || j.access_token || jwt; } catch { /* raw JWT */ }
      // Garmin keys live one year from their creation: the first day a key works stands for that date.
      const keyId = (await sha256(key)).slice(0, 16);
      const keyAddedAt = priv.keyId === keyId && priv.keyAddedAt ? priv.keyAddedAt : new Date().toISOString();
      Object.assign(priv, {jwt, exp: jwtExp(jwt), keyId, keyAddedAt, keyOkAt: new Date().toISOString()});
      await putPrivate('garmin', priv);
    } else keyErr = 'clé API Garmin refusée (' + tr.status + ')';
  }
  if (!jwt) {
    if (!priv.jwt) throw new Error(keyErr || 'clé API Garmin pas encore installée');
    if (priv.exp && priv.exp * 1000 < Date.now()) throw new Error(keyErr || 'pass Garmin expiré');
    jwt = priv.jwt;
  }
  // 360 days rather than 365: a margin for the day or two between creating the key and pasting it.
  const keyExpires = priv.keyExpires || (priv.keyAddedAt ? new Date(Date.parse(priv.keyAddedAt) + 360 * 864e5).toISOString() : undefined);
  const get = async (p: string) => {
    const r = await fetch(GARMIN + p, {headers: {Authorization: 'Bearer ' + jwt, Accept: 'application/json'}});
    if (!r.ok) throw new Error(r.status + ' ' + p.split('?')[0]);
    return r.json();
  };
  const file = async (id: string) => {
    const r = await fetch(`${GARMIN}/download-service/files/activity/${id}`, {headers: {Authorization: 'Bearer ' + jwt}});
    if (!r.ok) throw new Error(r.status + ' /download-service/files/activity');
    return new Uint8Array(await r.arrayBuffer());
  };
  const today = parisDay(new Date()), first = addDays(today, -(nDays - 1));
  const days: Record<string, Record<string, unknown>> = {};
  const day = (k: string) => days[k] ||= {};
  const raw: Record<string, unknown> = {};

  const hrv = await get(`/hrv-service/hrv/daily/${first}/${today}`);
  for (const h of hrv.hrvSummaries || []) if (h.lastNightAvg != null) day(h.calendarDate).hrv = h.lastNightAvg;

  const sleep = await get(`/sleep-service/sleep/dailySleepSummariesByDate?startDate=${first}&endDate=${today}`);
  const sleeps = Array.isArray(sleep) ? sleep : (sleep.dailySleepSummaries || sleep.sleepSummaries || []);
  if (debug) raw.sleep = sleeps[0];
  for (const s of sleeps) {
    const k = s.calendarDate; if (!k) continue;
    Object.assign(day(k), clean({
      sleepS: pick(s, ['sleepTimeSeconds', 'totalSleepTimeInSeconds']),
      deepS: pick(s, ['deepSleepSeconds', 'deepTime']), remS: pick(s, ['remSleepSeconds', 'remTime']),
      lightS: pick(s, ['lightSleepSeconds', 'lightTime']), awakeS: pick(s, ['awakeSleepSeconds', 'awakeTime']),
      sleepHr: r1(pick(s, ['avgHeartRate', 'averageHeartRate', 'avgSleepHeartRate'])),
      resp: r1(pick(s, ['averageRespirationValue', 'avgRespirationValue', 'respiration'])),
      spo2: r1(pick(s, ['averageSpO2Value', 'avgSpO2Value', 'spO2'])),
      skinTempC: r1(pick(s, ['avgSkinTempDeviationC', 'skinTempDeviationC', 'avgSkinTemperatureDeviation'])),
      rhr: pick(s, ['restingHeartRate']),
      bed: localHM(pick(s, ['sleepStartTimestampLocal', 'localSleepStartTimeInMillis'])),
      wake: localHM(pick(s, ['sleepEndTimestampLocal', 'localSleepEndTimeInMillis']))
    }));
    // Naps the watch measured: clock time and minutes. The summary may only carry their total: the day's own page has them one by one.
    let np = s.dailyNapDTOS;
    if (!np?.length && s.napTimeSeconds > 0) try { const d = await get(`/sleep-service/sleep/dailySleep?date=${k}`); np = (d.dailySleepDTO || d).dailyNapDTOS; } catch { /* the night is enough */ }
    const naps = (np || []).filter((n: any) => n.napTimeSec >= 300 && n.napStartTimestampGMT).map((n: any) => ({a: parisTime(gmt(n.napStartTimestampGMT)), m: Math.round(n.napTimeSec / 60)}));
    if (naps.length) day(k).naps = naps;
  }
  for (let k = first; k <= today; k = addDays(k, 1)) {
    if (days[k]?.rhr != null) continue;
    try { const u = await get(`/usersummary-service/usersummary/daily?calendarDate=${k}`); if (u.restingHeartRate) day(k).rhr = u.restingHeartRate; } catch { /* day not ready yet */ }
  }

  const acts = await get(`/activitylist-service/activities/search/activities?startDate=${first}&endDate=${today}&limit=100`);
  if (debug) raw.activity = acts[0];
  // Lower limits of the watch's five heart-rate zones, per sport: they go with the seconds spent in each zone.
  const floors: Record<string, number[]> = {};
  if (acts.some((a: any) => a.hrTimeInZone_1 != null)) try {
    const Z = await get('/biometric-service/heartRateZones/v2');
    for (const z of Array.isArray(Z) ? Z : [Z]) if (z.zone1Floor) floors[z.sport || 'DEFAULT'] = [1, 2, 3, 4, 5].map(i => z['zone' + i + 'Floor']);
  } catch { /* the app then takes 50, 60, 70, 80 and 90 % of his maximum */ }
  const seen = new Set<string>();
  for (const a of acts) {
    const k = String(a.startTimeLocal || '').slice(0, 10); if (!k) continue;
    const d = day(k);
    // The API returns every activity of the day, so the day's list and bike totals are rebuilt from scratch.
    if (!seen.has(k)) { seen.add(k); d.acts = []; d.trips = []; d.bikeKm = undefined; d.bikeMin = undefined; }
    // mov = minutes in movement, all = minutes of the timer. Between two sprints he stands still: the moving minutes are a quarter of
    // a track session, so only bike rides are counted by them. A timer left running for hours is not a session.
    const type = a.activityType?.typeKey || 'other', bike = /cycling|biking/.test(type), mov = r1((a.movingDuration || a.duration || 0) / 60) || 0,
      all = r1((a.duration || 0) / 60) || 0, min = bike || all > 240 && mov < 90 ? mov : Math.max(mov, all), el = r1((a.elapsedDuration || 0) / 60) || 0;
    // Bike totals include commutes: he gets around by bike, so it is real daily load.
    if (bike) { d.bikeKm = r1(((d.bikeKm as number) || 0) + (a.distance || 0) / 1000); d.bikeMin = Math.round(((d.bikeMin as number) || 0) + min); }
    // Short bike/walk rides under 12 min are commutes: too little load to matter, too much noise.
    // They still go in "trips" (shown one by one in the app, paired as round trips) but never in the load.
    const id = a.activityId ? String(a.activityId) : undefined;
    if (mov < 12 && /cycling|biking|walking/.test(type)) { (d.trips as unknown[]).push(clean({id, type, start: String(a.startTimeLocal || '').slice(11, 16), min: mov, km: a.distance ? r1(a.distance / 1000) : undefined,
      avgHr: a.averageHR ? Math.round(a.averageHR) : undefined, maxHr: a.maxHR ? Math.round(a.maxHR) : undefined})); continue; }
    const z = [1, 2, 3, 4, 5].map(i => Math.round(a['hrTimeInZone_' + i] || 0)), zs = z.some(Boolean);
    const o: Record<string, unknown> = {id, type, start: String(a.startTimeLocal || '').slice(11, 16), min, mov: min - mov >= 1 ? mov : undefined, el: el - min >= 3 && el <= 240 ? el : undefined,
      z: zs ? z : undefined, zf: zs ? floors[/running/.test(type) ? 'RUNNING' : bike ? 'CYCLING' : 'DEFAULT'] || floors.DEFAULT : undefined, km: a.distance ? r1(a.distance / 1000) : undefined,
      avgHr: a.averageHR ? Math.round(a.averageHR) : undefined, maxHr: a.maxHR ? Math.round(a.maxHR) : undefined,
      elev: a.elevationGain != null ? Math.round(a.elevationGain) : undefined, kcal: a.calories ? Math.round(a.calories) : undefined,
      cad: Math.round(a.averageRunningCadenceInStepsPerMinute || a.averageBikingCadenceInRevPerMinute || 0) || undefined};
    if (/running|track/.test(type)) { o.name = a.activityName; o.vmax = a.maxSpeed ? r1(a.maxSpeed * 3.6) : undefined; }
    (d.acts as unknown[]).push(clean(o));
  }
  for (const d of Object.values(days)) { clean(d); if (Array.isArray(d.acts) && !d.acts.length) delete d.acts; if (Array.isArray(d.trips) && !d.trips.length) delete d.trips; }
  // His highest heart rate of the month and of the one before, kept only when another activity comes within 5 beats of it:
  // a lone peak, far above all the others, is a sensor error.
  const peaks = (doc: any) => Object.values(doc?.days || {}).flatMap((d: any) => [...(d.acts || []), ...(d.trips || [])]).map((a: any) => a.maxHr || 0);
  let old = peaks(await getDoc('garmin', addDays(first.slice(0, 8) + '01', -1).slice(0, 7)));
  const n = await mergeMonths('garmin', days, doc => { const now = peaks(doc), L = [...now, ...old].sort((x, y) => y - x), h = L.find((v, i) => i + 1 < L.length && v - L[i + 1] <= 5); if (h) doc.hrMax = h; old = now; });
  const C = await actCurves(get, file, acts, debug ? raw : null);
  return debug ? {days: n, ...C, keyExpires, keyErr, raw} : {days: n, ...C, keyExpires, keyErr: keyErr || undefined};
}

// Curves of each activity (heart rate, speed, altitude, cadence, power) and its laps, into gact/<activity id>, once per activity.
// They come from the activity's original file, one line per second, as the watch wrote it (documented for personal keys;
// /activity/{id}/details answers 404 since 15 December 2026). Without it: the day's heart rate, one point every two minutes.
// Message 20 = one second, 19 = one lap: field number → name, divided by, minus. Fields 0 and 1 of message 20 are the GPS position:
// they are not in this list and are never read, because they would show where he lives.
const FIT: Record<number, Record<number, [string, number, number]>> = {
  20: {3: ['hr', 1, 0], 4: ['cad', 1, 0], 5: ['dist', 100, 0], 6: ['spd', 1000, 0], 73: ['spd', 1000, 0], 2: ['alt', 5, 500], 78: ['alt', 5, 500], 7: ['pw', 1, 0]},
  19: {8: ['s', 1000, 0], 9: ['dist', 100, 0], 15: ['hr', 1, 0], 16: ['hrMax', 1, 0], 13: ['spd', 1000, 0], 110: ['spd', 1000, 0], 14: ['vmax', 1000, 0], 111: ['vmax', 1000, 0], 21: ['elev', 1, 0]}
};
async function unzip(b: Uint8Array) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (b.length < 30 || v.getUint32(0, true) !== 0x04034b50) return b;
  let e = b.length - 22; while (e > 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  let p = v.getUint32(e + 16, true);
  for (let n = v.getUint16(e + 10, true); n > 0; n--) {
    const len = v.getUint16(p + 28, true);
    if (/\.fit$/i.test(new TextDecoder().decode(b.subarray(p + 46, p + 46 + len)))) {
      const at = v.getUint32(p + 42, true), s = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), z = b.slice(s, s + v.getUint32(p + 20, true));
      return v.getUint16(p + 10, true) ? new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()) : z;
    }
    p += 46 + len + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  throw new Error('pas de fichier .FIT');
}
function readFit(b: Uint8Array) {
  if (b.length < 14 || String.fromCharCode(b[8], b[9], b[10], b[11]) !== '.FIT') throw new Error('fichier .FIT illisible');
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), end = Math.min(b.length, b[0] + v.getUint32(4, true)), defs: any = {}, out: any = {20: [], 19: []};
  let p = b[0], ts = 0;
  while (p < end) {
    const h = b[p++];
    // A definition: which fields the next lines of this kind carry, and where. Field 253 = the time.
    if (!(h & 128) && h & 64) {
      const le = !b[p + 1], g = v.getUint16(p + 2, le), F: any[] = []; let n = b[p + 4], size = 0; p += 5;
      for (; n > 0; n--, p += 3) { const m = b[p] === 253 ? ['ts', 1, 0] : FIT[g]?.[b[p]]; if (m) F.push([size, b[p + 1], ...m]); size += b[p + 1]; }
      if (h & 32) for (n = b[p++]; n > 0; n--, p += 3) size += b[p + 1];
      defs[h & 15] = {g, le, F, size}; continue;
    }
    const d = defs[h & 128 ? h >> 5 & 3 : h & 15]; if (!d) throw new Error('fichier .FIT illisible');
    const o: any = {}; if (h & 128) ts += (h & 31) - (ts & 31) & 31;
    for (const [at, size, name, by, less] of d.F) {
      const x = size === 1 ? b[p + at] : size === 2 ? v.getUint16(p + at, d.le) : size === 4 ? v.getUint32(p + at, d.le) : null;
      // All bits at 1 = no value; a heart rate of 0 = the watch lost the skin.
      if (x == null || x === 2 ** (8 * size) - 1 || name === 'hr' && !x) continue;
      if (name === 'ts') ts = x; else o[name] = x / by - less;
    }
    p += d.size; o.ts = ts; out[d.g]?.push(o);
  }
  return out;
}
// 300 points at most, each the average of its few seconds. On foot, speed keeps the fastest second instead: a four-second sprint would vanish.
function curveOf(F: any, foot: boolean) {
  const R = F[20], t0 = R[0]?.ts, last = (V: any[]) => V[V.length - 1], span = R.length ? last(R).ts - t0 : 0; if (span < 60) return null;
  const step = Math.ceil((span + 1) / 300), B: any[] = []; for (const r of R) if (r.ts >= t0) (B[Math.floor((r.ts - t0) / step)] ||= []).push(r);
  const L = B.filter(Boolean), avg = (V: number[]) => V.reduce((a, b) => a + b, 0) / V.length, top = (V: number[]) => Math.max(...V);
  const col = (k: string, how: (V: number[]) => number, f = Math.round) => R.some((r: any) => r[k] != null) ? L.map(b => { const V = b.map((r: any) => r[k]).filter((x: any) => x != null); return V.length ? f(how(V)) : null; }) : undefined;
  const laps = F[19].filter((l: any) => l.s >= 1).map((l: any) => clean({km: l.dist ? Math.round(l.dist) / 1000 : undefined, s: Math.round(l.s), hr: l.hr, hrMax: l.hrMax,
    spd: l.spd ? Math.round(l.spd * 36) / 10 : undefined, vmax: l.vmax ? Math.round(l.vmax * 36) / 10 : undefined, elev: l.elev}));
  return clean({t: L.map(b => last(b).ts - t0), dist: col('dist', last), hr: col('hr', avg), spd: col('spd', foot ? top : avg, x => Math.round(x * 36) / 10),
    alt: col('alt', avg, x => Math.round(x * 10) / 10), cad: col('cad', avg), pw: col('pw', avg), laps: laps.length ? laps : undefined});
}
async function dayCurve(get: (p: string) => Promise<any>, a: any) {
  const from = +gmt(a.startTimeGMT), to = from + (a.elapsedDuration || a.duration || 0) * 1000, d = await get('/wellness-service/wellness/dailyHeartRate?date=' + String(a.startTimeLocal).slice(0, 10));
  const ix = (k: string, i: number) => d.heartRateValueDescriptors?.find((x: any) => x.key === k)?.index ?? i, iT = ix('timestamp', 0), iH = ix('heartrate', 1);
  const V = (d.heartRateValues || []).filter((x: any) => x[iH] > 0 && x[iT] >= from && x[iT] <= to);
  return V.length >= 3 ? {t: V.map((x: any) => Math.round((x[iT] - from) / 1000)), hr: V.map((x: any) => x[iH]), src: 'jour'} : null;
}
async function actCurves(get: (p: string) => Promise<any>, file: (id: string) => Promise<Uint8Array>, acts: any[], raw: Record<string, unknown> | null) {
  const L = acts.filter(a => a.activityId); if (!L.length) return {curves: 0};
  const {data: have} = await db.from('docs').select('id, src:data->>src, at:data->>at').eq('collection', 'gact').in('id', L.map(a => String(a.activityId)));
  // A curve made from the day's heart rate waits 12 hours before the file is asked for again.
  const done = new Set((have || []).filter((r: any) => r.src !== 'jour' || Date.parse(r.at) > Date.now() - 432e5).map((r: any) => r.id));
  let n = 0, err: string | undefined;
  for (const a of L.filter(x => !done.has(String(x.activityId))).slice(0, 12)) {
    const id = String(a.activityId); let doc: any = null;
    try {
      const F = readFit(await unzip(await file(id))); doc = curveOf(F, /running|track|walk|hik/.test(a.activityType?.typeKey || ''));
      if (raw && !raw.file) raw.file = {id, seconds: F[20].length, laps: F[19].length, first: F[20][0]};
    } catch (e) { err ||= String((e as Error).message || e); }
    if (!doc) try { doc = await dayCurve(get, a); } catch (e) { err ||= String((e as Error).message || e); }
    if (doc) { await putDoc('gact', id, {...doc, at: new Date().toISOString()}); n++; }
  }
  return {curves: n, curveErr: err};
}

async function syncWithings(nDays: number) {
  const cfg = await getPrivate('withings');
  if (!cfg?.refresh_token || !cfg?.client_id || !cfg?.client_secret) throw new Error('accès Withings pas encore installé');
  const tr = await fetch('https://wbsapi.withings.net/v2/oauth2', {method: 'POST', body: new URLSearchParams({
    action: 'requesttoken', grant_type: 'refresh_token', client_id: cfg.client_id, client_secret: cfg.client_secret, refresh_token: cfg.refresh_token})});
  const tj = await tr.json();
  if (tj.status !== 0) throw new Error('Withings demande une nouvelle autorisation (' + tj.status + ')');
  // The refresh token rotates: save the new one before anything else, the old one no longer works.
  await putPrivate('withings', {...cfg, refresh_token: tj.body.refresh_token, updatedAt: new Date().toISOString()});
  const end = Math.floor(Date.now() / 1000);
  const mr = await fetch('https://wbsapi.withings.net/measure', {method: 'POST', headers: {Authorization: 'Bearer ' + tj.body.access_token}, body: new URLSearchParams({
    action: 'getmeas', meastypes: [...Object.keys(WTYPES), ...Object.keys(WSEG)].join(','), category: '1', startdate: String(end - nDays * 86400), enddate: String(end)})});
  const mj = await mr.json();
  if (mj.status !== 0) throw new Error('mesures Withings ' + mj.status);
  // deno-lint-ignore no-explicit-any
  const byTime: Record<number, Record<string, any>> = {};
  for (const g of mj.body.measuregrps || []) {
    const o = byTime[g.date] ||= {};
    for (const m of g.measures) {
      const v = Math.round(m.value * Math.pow(10, m.unit) * 100) / 100;
      if (WTYPES[m.type]) o[WTYPES[m.type]] = v;
      else if (WSEG[m.type] && WPOS[m.position]) ((o.seg ||= {})[WSEG[m.type]] ||= {})[WPOS[m.position]] = v;
    }
  }
  // deno-lint-ignore no-explicit-any
  const days: Record<string, Record<string, unknown>> = {}, pwv: Record<string, number> = {}, segs: Record<string, any> = {};
  for (const t of Object.keys(byTime).map(Number).sort((a, b) => a - b)) {
    const o = byTime[t], d = new Date(t * 1000), k = parisDay(d);
    // Pulse wave velocity comes in its own measure group: keep the first reading of the day.
    if (o.pwv != null && pwv[k] == null) pwv[k] = o.pwv;
    delete o.pwv;
    // Segments may come in their own group too: keep the first complete set of the day.
    if (o.seg && !segs[k]) segs[k] = o.seg;
    delete o.seg;
    // First weigh-in of the day: morning, most comparable.
    if (o.weight == null || days[k]?.weight != null) continue;
    days[k] = {...(days[k] || {}), ...o, time: parisTime(d)};
  }
  for (const [k, v] of Object.entries(pwv)) (days[k] ||= {}).pwv = v;
  for (const [k, v] of Object.entries(segs)) (days[k] ||= {}).seg = v;
  return {days: await mergeMonths('withings', days)};
}

const jwtExp = (t: string) => { try { return JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).exp; } catch { return undefined; } };
// The app shows analysis/latest.syncWarning. A key that no longer works, or one with 14 days left, puts a Garmin
// message there on every sync (so the morning analysis cannot wipe it); a working key clears it.
// deno-lint-ignore no-explicit-any
async function garminWarning(g: PromiseSettledResult<any>) {
  let msg = '';
  const how = 'crée-en une nouvelle sur connect.garmin.com (Paramètres > Clé API personnelle) et colle-la dans l\'appli, Réglages > Connexions.';
  if (g.status === 'rejected') {
    // Another failure (Garmin down, network): leave the message as it is.
    if (!/clé|pass/.test(String(g.reason?.message || g.reason))) return;
    msg = 'Garmin : ta clé API ne marche plus, ' + how;
  }
  else if (g.value.keyErr) msg = 'Garmin : ta clé API ne marche plus (le pass de secours tient jusqu\'à demain), ' + how;
  else if (g.value.keyExpires) {
    const end = Date.parse(g.value.keyExpires as string);
    if (end - Date.now() < 14 * 864e5) msg = `Garmin : ta clé API expire vers le ${new Intl.DateTimeFormat('fr-FR', {timeZone: 'Europe/Paris', day: 'numeric', month: 'long'}).format(end)}, ` + how;
  }
  const a = (await getDoc('analysis', 'latest')) || {};
  const cur = String(a.syncWarning || ''), mine = !cur || /^Garmin/.test(cur);
  if (msg && mine && cur !== msg) await putDoc('analysis', 'latest', {...a, syncWarning: msg});
  else if (!msg && cur && /^Garmin/.test(cur)) { delete a.syncWarning; await putDoc('analysis', 'latest', a); }
}

// Withings sign-in, last step: the app sends back the one-time code Withings gave it, exchanged here
// with the client id and secret Oscar pasted in the settings. Only the refresh token is kept.
async function linkWithings(code: string, redirect: string) {
  const cfg = await getPrivate('withings');
  if (!cfg?.client_id || !cfg?.client_secret) throw new Error('client ID et secret Withings manquants');
  const tr = await fetch('https://wbsapi.withings.net/v2/oauth2', {method: 'POST', body: new URLSearchParams({
    action: 'requesttoken', grant_type: 'authorization_code', client_id: cfg.client_id, client_secret: cfg.client_secret, code, redirect_uri: redirect})});
  const tj = await tr.json();
  if (tj.status !== 0) throw new Error('Withings a refusé le code (' + tj.status + ')');
  await putPrivate('withings', {...cfg, refresh_token: tj.body.refresh_token, userid: tj.body.userid, linkedAt: new Date().toISOString(), updatedAt: new Date().toISOString()});
  return {linked: true};
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', {headers: CORS});
  const token = req.headers.get('x-recup-token'), cron = req.headers.get('x-notify-key');
  let allowed = false;
  if (token) allowed = (await sha256(token)) === TOKEN_SHA256;
  // The database's own clock (supabase/sync-cron.sql), with the key the `notify` function keeps in the private table.
  else if (cron) { const k = (await getPrivate('push'))?.cronKey; allowed = !!k && cron === k; }
  else {
    const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
    const {data} = await db.auth.getUser(jwt);
    allowed = data.user?.email === OWNER;
  }
  if (!allowed) return json({error: 'non autorisé'}, 401);
  const body = await req.json().catch(() => ({}));
  if (body.withingsCode) {
    if (token || cron) return json({error: 'non autorisé'}, 401);
    try { return json(await linkWithings(String(body.withingsCode), String(body.redirect || ''))); } catch (e) { return json({error: String((e as Error).message || e)}, 400); }
  }

  const url = new URL(req.url);
  const nDays = Math.min(60, Math.max(1, Number(url.searchParams.get('days')) || 3));
  const debug = !!token && url.searchParams.get('debug') === '1';
  const status = (await getDoc('status', 'sync')) || {};
  const out: Record<string, unknown> = {};
  const now = new Date().toISOString();
  // only=garmin: the frequent call. Withings hands out a new pass at every call, so two calls at once could lose it: it stays out.
  const light = url.searchParams.get('only') === 'garmin';
  const [g, w] = await Promise.allSettled([syncGarmin(nDays, debug), light ? null : syncWithings(nDays)]);
  if (g.status === 'fulfilled') { out.garmin = g.value; status.garmin = now; } else out.garmin = {error: String(g.reason?.message || g.reason)};
  if (light) { /* Withings not asked */ } else if (w.status === 'fulfilled') { out.withings = w.value; status.withings = now; } else out.withings = {error: String(w.reason?.message || w.reason)};
  if (g.status === 'fulfilled' && g.value.keyExpires) status.garminKeyExpires = g.value.keyExpires;
  await putDoc('status', 'sync', status);
  await garminWarning(g);
  return json(out);
});
