
/* ================= Une séance déplacée emmène son bloc dans le planning (v241, décembre 2026) =================
   Avant, la séance changeait de jour, mais « Athlétisme » restait sur l'ancien jour et le nouveau jour n'avait rien.
   · Le jour vidé : le bloc et ses deux trajets s'en vont.
   · Le nouveau jour : la même heure si la place est libre, sinon la place libre la plus proche, trajets compris.
     Si la durée du club (2 h 15) n'entre nulle part, on prend la durée de la séance.
   · Son heure à lui passe avant tout : S.tset.datedAt[jour] = {a, b, r}, r = la séance concernée. */
const MVK = {gym: ['muscu', 'Musculation'], track: ['athle', 'Athlétisme']};
function mvTrip(k, kind, at) { const d = kind === 'track' ? 'athle' : gymOfDay(k); return d === 'maison' ? 0 : tripMin(d, wdOf(k), at)?.tot || 0; }
const mvRef = (k, kind) => S.tset?.dated?.[dKey(k, kind)] || (kind === 'track' ? S.tset?.dated?.[k] : null);
function mvSpot(k, kind, s, L) {
  const own = S.tset.datedAt?.[dKey(k, kind)], hit = (a, b) => L.find(x => !['calme', 'mort', 'dep'].includes(x.c) && tmin(x.a) < b && (tmin(x.b) || 1440) > a)?.n;
  if (own?.a && own.r === mvRef(k, kind) && tmin(own.b) > tmin(own.a)) return {a: tmin(own.a), b: tmin(own.b), own: true, hit: hit(tmin(own.a), tmin(own.b))};
  const A = tmin(s.a), len = tmin(s.b) - A, p = planForK(k, kind), est = p ? Math.min(len, Math.max(45, Math.ceil(estMin(p) / 15) * 15)) : len, tr = mvTrip(k, kind, A);
  const busy = L.filter(x => !['calme', 'mort'].includes(x.c)).map(x => [tmin(x.a), tmin(x.b) || 1440]).sort((x, y) => x[0] - y[0]);
  for (const n of est < len ? [len, est] : [len]) { const t = plFree(busy, A - tr, n + 2 * tr); if (t != null) return {a: t + tr, b: t + tr + n}; }
  return {a: A, b: A + len, hit: hit(A, A + len)};
}
function mvDay(k, L) {
  if (!S.tset?.dated) return L;
  for (const kind of ['gym', 'track']) {
    const [c, n] = MVK[kind], had = L.find(x => x.c === c), s = slotOf(k, kind);
    if (had && !s) { L = L.filter(x => x !== had && !(x.c === 'dep' && (x.b === had.a || x.a === had.b))); continue; }
    if (had || !s?.mv || !s.a) continue;
    const t = mvSpot(k, kind, s, L), tr = mvTrip(k, kind, t.a), a = tstr(t.a), b = tstr(Math.min(1440, t.b)), B = [{a, b, n: s.n || n, c, mv: kind, hit: t.hit || null}];
    if (tr) B.push({a: tstr(Math.max(0, t.a - tr)), b: a, n: 'Déplacement', c: 'dep', mv: kind, mvd: 'g'}, {a: b, b: tstr(Math.min(1440, t.b + tr)), n: 'Déplacement', c: 'dep', mv: kind, mvd: 'b'});
    L = planCut(L, B);
  }
  return L;
}
const mvId = x => 'm' + x.mv + (x.mvd || ''), mvKind = i => String(i).startsWith('mgym') ? 'gym' : 'track';
const mvBlk = (i, k) => plList(k).find(x => x.mv && mvId(x) === i);
// L'heure du créneau d'un jour, pour les tableaux : celle du planning, pas l'heure habituelle.
function slotH(k, kind) { const s = slotOf(k, kind); return !s ? null : s.mv ? dayPlan(k).find(x => x.mv === kind && !x.mvd)?.a || s.a : s.a; }
// Après « Caler » : le jour, puis l'heure.
function mvTold(k, kind, ref) { if (!k || isExRef(ref) || mvRef(k, kind) !== ref) return ''; const h = slotH(k, kind), x = dayPlan(k).find(y => y.mv === kind && !y.mvd); return h ? ` à ${tfr(h)}${x?.hit ? `, en même temps que « ${x.hit} »` : ''}` : ''; }
async function mvSet(k, kind, v) {
  const at = Object.fromEntries(Object.entries(S.tset.datedAt || {}).filter(([d]) => d.slice(0, 10) >= addDays(TODAY, -14))), id = dKey(k, kind);
  if (v) at[id] = {...v, r: mvRef(k, kind)}; else delete at[id];
  await saveTset({datedAt: at}); plfsRender();
}
// Garder le doigt sur le bloc puis le glisser : une autre heure, ou un autre jour (vue semaine).
async function mvDrop(i, wd, min, dayShift) {
  const k = plDay(wd), kind = mvKind(i), x = mvBlk(i, k); if (!x || x.mvd) { plfsRender(); return; }
  const to = plDay(PL_ORDER[(PL_ORDER.indexOf(wd) + dayShift + 70) % 7]), len = tmin(x.b) - tmin(x.a), a = clamp(tmin(x.a) + min, 0, 1440 - len);
  if (to !== k) {
    if (to < TODAY) { toast('Choisis un jour à venir'); plfsRender(); return; }
    if (planForK(to, kind)) { toast('Il y a déjà une séance ce jour-là'); plfsRender(); return; }
    const ref = mvRef(k, kind), from = S.tset.dated?.[dKey(k, kind)] ? dKey(k, kind) : k; await boardPlace(to, kind, ref, from); plfsRender(); toast(`${refName(ref) || 'Séance'} calée le ${fmtShort(to)}${mvTold(to, kind, ref)}`); return;
  }
  const busy = plPure(k).filter(y => y.mv !== kind).map(y => [tmin(y.a), tmin(y.b) || 1440]).sort((p, q) => p[0] - q[0]), tr = mvTrip(k, kind, a), t = tr ? plFree(busy, a - tr, len + 2 * tr) : null;
  const f = t != null && Math.abs(t + tr - a) <= 45 ? t + tr : plFree(busy, a, len) ?? a;   // place aussi pour les trajets, sauf s'il faut trop s'éloigner
  await mvSet(k, kind, {a: tstr(f), b: tstr(f + len)}); toast(`Bloc déplacé à ${tfr(tstr(f))}`);
}
let MVP = null;
function mvPane(i, wd) {
  const k = plDay(wd), kind = mvKind(i), x = mvBlk(i, k); if (!x) return; if (x.mvd) { tripsPane(); return; }
  MVP = {k, kind, a: x.a, b: x.b};
  openPane({title: 'Heure de la séance', left: {label: 'Enregistrer', fn: mvSave}, render: () => `<div class="dhead" style="margin-top:12px"><div class="bigname">${esc(planForK(k, kind)?.name || MVK[kind][1])}</div><p class="small muted">${esc(cap(fmtDay(k)))}</p></div>
    <div class="list"><div class="row"><label for="mv-a">Début</label><input type="time" step="300" id="mv-a" class="mini-in" value="${MVP.a}" data-mvf="a"></div><div class="row"><label for="mv-b">Fin</label><input type="time" step="300" id="mv-b" class="mini-in" value="${MVP.b}" data-mvf="b"></div></div>
    ${S.tset.datedAt?.[dKey(k, kind)] ? '<div style="margin-top:12px"><button type="button" class="btn ghost" data-mvauto>Reprendre l\'heure proposée</button></div>' : ''}`});
}
async function mvSave() { const m = MVP; if (!m) return; if (!(tmin(m.b) > tmin(m.a))) { toast('La fin doit être après le début'); return; } closePane(); await mvSet(m.k, m.kind, {a: m.a, b: m.b}); toast(`Séance à ${tfr(m.a)}`); }
document.addEventListener('input', e => { const f = e.target.dataset?.mvf; if (f && MVP) MVP[f] = e.target.value; });
document.addEventListener('click', async e => { if (!e.target.closest?.('[data-mvauto]') || !MVP) return; const m = MVP; closePane(); await mvSet(m.k, m.kind, null); toast('Heure proposée remise'); });
