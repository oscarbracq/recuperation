/* ================= Analyse vidéo (page Tests) =================
   La page Vidéo de TNR Athletics 2 (labo/boites/b-video.js et b-veng.js, décembre 2026), recopiée ici pour que chaque appli
   évolue de son côté. Elle vit dans son propre cadre (shadow DOM) : son style ne touche pas l'appli, et l'inverse non plus.
   Mêmes vidéos qu'avant : la liste settings/app.videos, les fichiers dans la base du téléphone 'tnr-videos'. Rien n'est envoyé.
   TV.add('run' | 'lift', partie) : choisir une vidéo ; TV.take(fichier, …) : une vidéo déjà reçue ; TV.open(id) : la revoir ; TV.list, TV.speed… : pour la page Tests. */
const TV = (() => {
'use strict';
/* ---------- les petites fonctions attendues par la page, branchées sur l'appli ---------- */
const D = {get app() { return S.app || {}; }, get profile() { return S.profile; }, get tset() { return S.tset; }};
const ACT = {}, SH = [];
let ROOT = null;
const $ = q => ROOT?.querySelector(q) || null;
const kDate = k => new Date(k + 'T12:00:00');
const fmtDM = k => kDate(k).toLocaleDateString('fr-FR', {day: 'numeric', month: 'short'}).replace(/\./g, '');
const kgTxt = v => fx(v, v % 1 ? 1 : 0), plural = (n, s, p = s + 's') => n > 1 ? p : s;
const hap = k => { try { if (PREFS.haptic !== false) navigator.vibrate?.({tick: 5, ok: 12, done: [14, 70, 20]}[k] || 8); } catch (e) {} };
const toast = (t, o) => globalThis.toast(t, o?.ms || 2600);
const dbSet = (path, data) => { if (path === 'settings/app') { S.app = {...data, updatedAt: new Date().toISOString()}; return globalThis.dbSet(path, S.app); } return globalThis.dbSet(path, data); };
const IC = {play: '<path d="M7 5v14l12-7Z" fill="currentColor" stroke="none"/>'};
const ic = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n] || ''}</svg>`;
const card = (title, body, o = {}) => `<section class="card${o.cls ? ' ' + o.cls : ''}">${title ? `<div class="ch"><h3 class="eb">${title}</h3></div>` : ''}${body}</section>`;
const stat = (v, unit, label) => `<div class="stat"><b class="num">${v}${unit ? `<small>${unit}</small>` : ''}</b><span>${label}</span></div>`;
const empty = t => `<p class="small dim" style="margin:4px 0">${t}</p>`;
const rel = (ok, txt) => `<span class="rel${ok ? '' : ' c'}" title="${ok ? 'Mesure fiable' : 'Mesure à confirmer'}">${txt || (ok ? 'sûr' : 'à confirmer')}</span>`;
const rmOf = ex => { const t = rmTest(ex); return t && +t.kg ? {kg: +t.kg} : null; };
const WAKE = {lock: null, want: false};
async function wakeOn() { WAKE.want = true; try { WAKE.lock = await navigator.wakeLock?.request('screen'); WAKE.lock?.addEventListener?.('release', () => { WAKE.lock = null; }); } catch (e) {} }
function wakeOff() { WAKE.want = false; try { WAKE.lock?.release(); } catch (e) {} WAKE.lock = null; }
document.addEventListener('visibilitychange', () => { if (!document.hidden && WAKE.want && !WAKE.lock) wakeOn(); });
function lineChart(pts, o = {}) {
  const W = 340, H = o.h || 120, Q = {l: 4, r: 34, t: 10, b: 18}, vals = pts.filter(p => p.v != null);
  if (vals.length < 2) return '';
  const lo0 = Math.min(...vals.map(p => p.v)), hi0 = Math.max(...vals.map(p => p.v)), pad = (hi0 - lo0) * .12 || 1, lo = lo0 - pad, hi = hi0 + pad, n = pts.length;
  const X = i => Q.l + (W - Q.l - Q.r) * i / (n - 1), Y = v => Q.t + (H - Q.t - Q.b) * (1 - (v - lo) / (hi - lo || 1));
  const path = vals.map((p, i) => (i ? 'L' : 'M') + X(pts.indexOf(p)).toFixed(1) + ' ' + Y(p.v).toFixed(1)).join(''), z = vals.at(-1);
  const zero = o.zero && lo < 0 && hi > 0 ? `<line x1="${Q.l}" x2="${W - Q.r}" y1="${Y(0).toFixed(1)}" y2="${Y(0).toFixed(1)}" stroke="var(--ink3)" stroke-dasharray="3 4" opacity=".6"/><text x="${Q.l}" y="${(Y(0) - 4).toFixed(1)}">0</text>` : '';
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.label || 'Courbe')}">${zero}<path d="${path}" fill="none" stroke="var(--T)" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${X(pts.indexOf(z))}" cy="${Y(z.v)}" r="3.6" fill="var(--T)"/>
    <text x="${W - Q.r + 7}" y="${Y(z.v) + 4}" style="fill:var(--ink);font-weight:750">${esc(o.fmt ? o.fmt(z.v) : fx(z.v))}</text>${[...new Set([0, n - 1])].map(i => `<text x="${X(i)}" y="${H - 3}" text-anchor="${i ? 'end' : 'start'}">${esc((o.xfmt || fmtDM)(pts[i].k))}</text>`).join('')}</svg>`;
}
/* ---------- la fenêtre : un volet de l'appli, avec la page vidéo dans son cadre ---------- */
function openSheet(o) {
  // Fermée d'un coup (changement d'onglet) : l'ancienne fenêtre n'a pas été prévenue, on la range ici.
  for (const z of SH.slice()) if (!P.stack.includes(z.view)) z.view.onClose();
  const Z = {...o};
  Z.view = {title: o.title, full: true, keep: true, render: () => '<div id="tv-host"></div>', refresh: () => {},
    mount: () => { const h = document.getElementById('tv-host'); if (!h) return; const r = h.shadowRoot || h.attachShadow({mode: 'open', clonable: true}); ROOT = r;
      r.innerHTML = `<style>${CSS}</style><div class="sb"></div>`;
      if (!h._on) { h._on = true; r.addEventListener('click', e => { const el = e.target.closest('[data-act]'); if (!el || el.disabled) return; const f = ACT[el.dataset.act]; if (f) { e.preventDefault(); f(el, e); } });
      r.addEventListener('input', onInput); } sheetRender(Z); },
    onClose: () => { const k = SH.indexOf(Z); if (k >= 0) SH.splice(k, 1); ROOT = null; wakeOff(); o.onClose?.(); }};
  SH.push(Z); openPane(Z.view); return Z;
}
function sheetRender(Z) {
  const sb = $('.sb'); if (!sb || SH.at(-1) !== Z) return; const sc = document.getElementById('pane-scroll'), y = sc?.scrollTop || 0;
  try { putHtml(sb, Z.render(Z)); } catch (e) { console.error(e); putHtml(sb, `<section class="card alert">${esc(e.message)}</section>`, true); }
  try { Z.after?.(Z, sb); } catch (e) { console.error(e); }
  if (sc) sc.scrollTop = y; const t = document.getElementById('pane-title'); if (t && t.textContent !== Z.title) t.textContent = Z.title; Z.view.title = Z.title;
}
/* ---------- en plus de TNR 2 : ton ressenti, et l'avis de Claude (comme dans l'ancienne page vidéo) ---------- */
let noteT = 0;
function noteSave(t) { vUp({note: t}); clearTimeout(noteT); const v = VP.cur; noteT = setTimeout(() => { if ((D.app.videos || []).some(x => x.id === v.id)) vidSave(v); }, 700); }
async function coachPaste(t) { const c = anaParse(t.value); if (!c) return; vUp({coach: c}); await vidSave(VP.cur); toast('Avis de Claude rangé'); vidRe(); }
function moreCards(v) {
  const c = v.coach, li = (L, k) => (L || []).map(x => `<li class="${k}">${esc(x.t || '')}${x.cue ? `<br><span class="small muted">${esc(x.cue)}</span>` : ''}</li>`).join('');
  return card('Ce que tu as ressenti', `<textarea class="field" data-tvnote placeholder="Ex. : fatigué, vent de face, 2e essai">${esc(v.note || '')}</textarea>`)
    + card('L\'avis de Claude', `${c ? `${c.resume ? `<p class="t" style="margin:0 0 8px">${esc(c.resume)}</p>` : ''}<ul class="pts">${li(c.forts, 'ok')}${li(c.faibles, 'bad')}</ul>${c.cue ? `<p class="mid" style="margin:4px 0 10px">« ${esc(c.cue)} »</p>` : ''}` : '<p class="small muted" style="margin:0 0 10px">Le bouton copie tes mesures et enregistre 8 images clés. Envoie les deux à Claude, puis colle sa réponse ici.</p>'}
      <button type="button" class="btn ghost" data-act="tvAsk">Copier la demande</button><textarea class="field" style="margin-top:10px;min-height:64px" data-tvpaste placeholder="Colle la réponse de Claude ici"></textarea>`);
}
ACT.tvAsk = async () => { try { await navigator.clipboard.writeText(anaPrompt(VP.cur)); toast('Demande copiée : colle-la dans Claude avec l\'image'); } catch (e) { toast('Copie impossible'); return; } try { await anaSheet(VP.cur); } catch (e) { toast('L\'image n\'a pas pu être faite'); } };
const CSS = `
.infb{position:relative;display:inline-grid;place-items:center;width:20px;height:20px;margin:-5px 0 -5px 7px;padding:0;border:0;background:none;color:var(--ink2);vertical-align:middle;flex:none;cursor:pointer;touch-action:manipulation;transition:transform .12s ease-out}.infb::after{content:"";position:absolute;inset:-12px}.infb svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round}.infb:active{transform:scale(.86)}.infb:focus-visible{outline:2px solid var(--acc);outline-offset:3px;border-radius:50%}
:host{--ink:#f5f5f7;--ink2:#b4b4bc;--ink3:#8e8e96;--ok:#57c78a;--fix:#e9b949;--bad:#ff7a6b;--T:#ff5a4e;--acc:#ff5a4e;--s1:#1c1c1e;--ln:rgba(255,255,255,.08);--ln2:rgba(255,255,255,.14);--r:20px;
  display:block;color:var(--ink);font:17px/1.48 system-ui,-apple-system,"SF Pro Text","Segoe UI",Roboto,sans-serif;padding:12px 0 24px}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
button{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;touch-action:manipulation}input,textarea{font:inherit;color:inherit}svg{display:block}[hidden]{display:none!important}
button:active{opacity:.75}button:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.num{font-variant-numeric:tabular-nums}
.prs{transition:transform .1s ease-out,opacity .1s}
.prs.down{transform:scale(.965);opacity:.86}
.card{position:relative;background:var(--s1);border:1px solid var(--ln);border-radius:var(--r);padding:16px;margin:0 0 12px}
.card.flat{background:rgba(17,23,35,.4)}
.card.acc{border-color:color-mix(in srgb,var(--acc) 40%,transparent)}
.card.alert{background:rgba(70,22,20,.62);border-color:rgba(255,122,107,.45)}
.card.warnc{background:rgba(66,50,12,.55);border-color:rgba(233,185,73,.42)}
.card.okc{border-color:rgba(87,199,138,.35)}
.ch{display:flex;align-items:center;gap:10px;margin:0 0 10px}
.ch .eb{flex:1}
.eb{font-size:14px;font-weight:650;color:var(--ink2);letter-spacing:.005em;margin:0}
.ch .more{font-size:14px;color:var(--acc);font-weight:600;padding:6px 0 6px 10px}
.big{font-size:27px;line-height:1.15;font-weight:800;letter-spacing:-.02em}
.huge{font-size:46px;line-height:1;font-weight:800;letter-spacing:-.03em}
.mid{font-size:20px;font-weight:750;letter-spacing:-.01em;line-height:1.25}
.t{margin:6px 0 0;font-size:16.5px;color:var(--ink)}
.muted{color:var(--ink2)}
.dim{color:var(--ink3)}
.small{font-size:14.5px}
.tiny{font-size:13px}
.ok{color:var(--ok)} .fix{color:var(--fix)} .bad{color:var(--bad)} .accc{color:var(--acc)}
.gap{height:10px}
.hstack{display:flex;align-items:center;gap:10px}
.hstack.wrap{flex-wrap:wrap}
.grow{flex:1;min-width:0}
.right{margin-left:auto}
.center{text-align:center}
.st3,.st4,.st2{display:grid;gap:8px}
.st2{grid-template-columns:repeat(2,1fr)} .st3{grid-template-columns:repeat(3,1fr)} .st4{grid-template-columns:repeat(4,1fr)}
.stat{background:rgba(255,255,255,.04);border-radius:14px;padding:10px 10px 9px;min-width:0}
.stat b{display:block;font-size:21px;font-weight:800;letter-spacing:-.015em;line-height:1.15;white-space:nowrap}
.stat b small{font-size:13px;font-weight:650;color:var(--ink2);margin-left:2px}
.stat span{display:block;font-size:13px;color:var(--ink2);line-height:1.3;margin-top:2px}
.rel{display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:650;color:var(--ink3);white-space:nowrap;vertical-align:2px}
.rel::before{content:"";width:7px;height:7px;border-radius:4px;background:var(--ok)}
.rel.c::before{background:var(--fix)}
.vdot{display:inline-block;width:10px;height:10px;border-radius:5px;background:var(--ok);flex:none}
.vdot.light{background:var(--fix)} .vdot.flash{background:#f19a5b} .vdot.rest{background:var(--ink3)} .vdot.none{background:transparent;border:1.5px solid var(--ln2)}
.btn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:52px;padding:0 20px;border-radius:26px;background:var(--acc);color:#12161d;font-size:17px;font-weight:750;text-align:center}
.btn.ghost{background:rgba(255,255,255,.06);color:var(--ink);border:1px solid var(--ln2)}
.btn.soft{background:color-mix(in srgb,var(--acc) 18%,transparent);color:var(--acc)}
.btn.sm{min-height:42px;font-size:15.5px;width:auto;padding:0 16px;border-radius:21px}
.btn.danger{background:rgba(255,122,107,.16);color:var(--bad)}
.btn:disabled{opacity:.45}
.btns{display:flex;gap:8px;margin-top:12px}
.btns>*{flex:1}
.btn svg{width:20px;height:20px;flex:none}
.btn.icn{flex:0 0 52px;width:52px;padding:0}
.vokb{margin:0 0 12px;background:rgba(255,255,255,.06);color:var(--ink);border:1px solid var(--ln2)}.vokb svg{width:24px;height:24px;padding:4px;box-sizing:border-box;border-radius:50%;border:2px solid var(--ink3);fill:none;stroke:transparent;stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round}.vokb.on{background:rgba(48,209,88,.14);border-color:rgba(48,209,88,.45)}.vokb.on svg{background:#30D158;border-color:#30D158;stroke:#06260f}
.btns .btn.sm{white-space:nowrap;padding:0 12px;gap:6px}
.seg{position:relative;display:flex;padding:3px;border-radius:14px;background:rgba(255,255,255,.07)}
.seg button{position:relative;z-index:1;flex:1;height:40px;border-radius:11px;font-size:15.5px;font-weight:650;color:var(--ink2);text-align:center;transition:color .2s}
.seg button[aria-pressed="true"]{color:#12161d}
.seg .thumb{position:absolute;z-index:0;top:3px;bottom:3px;left:3px;border-radius:11px;background:var(--acc);will-change:transform;transition:transform .28s cubic-bezier(.25,.9,.3,1)}
.chart{width:100%;height:auto;overflow:visible}
.chart text{font:600 11px var(--font);fill:var(--ink3)}
.chart .gl{stroke:rgba(255,255,255,.07);stroke-width:1}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chip{min-height:42px;padding:8px 14px;border-radius:21px;background:rgba(255,255,255,.07);border:1px solid var(--ln);font-size:15.5px;font-weight:600;text-align:center}
.chip[aria-pressed="true"]{background:var(--acc);color:#12161d;border-color:var(--acc)}
.field{width:100%;min-height:50px;padding:12px 14px;border-radius:14px;background:rgba(255,255,255,.06);border:1px solid var(--ln2);color:var(--ink);font-size:16.5px;outline:none}
.field:focus{border-color:var(--acc)}
textarea.field{min-height:110px;resize:vertical;line-height:1.45}
.lbl{display:block;font-size:14px;font-weight:650;color:var(--ink2);margin:12px 2px 6px}
.vwrap{position:relative;border-radius:18px;overflow:hidden;background:#000}
.vwrap video{display:block;width:100%;max-height:60vh;background:#000}
.vwrap canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.prog{height:8px;border-radius:4px;background:rgba(255,255,255,.08);overflow:hidden}
.prog i{display:block;height:100%;width:0;background:var(--acc);transition:width .25s}
.pf{display:grid;gap:8px}
.pf .pt{display:flex;gap:10px;align-items:flex-start}
.pf .pt .vdot{margin-top:7px}
.tbl{width:100%;border-collapse:collapse;font-size:15px}
.tbl th{font-size:12.5px;font-weight:700;color:var(--ink3);text-align:left;padding:6px 6px}
.tbl td{padding:8px 6px;border-top:1px solid var(--ln);vertical-align:top}
.tbl td.n,.tbl th.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.pts{margin:0;padding:0;list-style:none}
.pts li{position:relative;padding:0 0 0 18px;margin:0 0 8px;font-size:16px;line-height:1.45}
.pts li::before{content:"";position:absolute;left:3px;top:.62em;width:6px;height:6px;border-radius:3px;background:var(--acc)}
.pts li.ok::before{background:var(--ok)} .pts li.bad::before{background:var(--bad)} .pts li.fix::before{background:var(--fix)}
.small.muted{color:var(--ink2)}
.vtap,.vmark{position:absolute;inset:0;z-index:3;touch-action:none;cursor:crosshair}
.vtap{background:rgba(0,0,0,.12)}.vtme{position:absolute;left:50%;top:10px;transform:translateX(-50%);padding:5px 12px;border-radius:99px;background:rgba(0,0,0,.72);color:#fff;font-size:.875rem;font-weight:600;pointer-events:none}
.vmark{background:rgba(0,0,0,.18)}
.vmark b{position:absolute;display:none;border:2px solid var(--acc);border-radius:50%;box-shadow:0 0 0 1px rgba(0,0,0,.5);pointer-events:none}
.center{text-align:center}
.seg:not(:has(.thumb)) button[aria-pressed="true"]{background:var(--acc)}
/* v237 : la vidéo de près, la frise, les outils, les images clés, la comparaison */
.vwrap{touch-action:pan-y;cursor:pointer;user-select:none;-webkit-user-select:none}
.vwrap.zoom video{position:absolute;inset:0;width:100%;height:100%;max-height:none;object-fit:contain}
.vwrap:fullscreen{display:grid;place-items:center;width:100%;height:100%;border-radius:0}
.vwrap:fullscreen video{width:100%;height:100%;max-height:none;object-fit:contain}
.vmsr{position:absolute;inset:0;z-index:3;touch-action:none;cursor:grab}
.vctl{display:flex;align-items:center;gap:6px;margin:0 0 12px}
.vctl>button{display:grid;place-items:center;width:46px;height:46px;border-radius:23px;background:rgba(255,255,255,.07);flex:none}
.vctl>button svg{width:22px;height:22px}
.vctl>button.pl{width:58px;background:color-mix(in srgb,var(--acc) 22%,transparent);color:var(--acc)}
.vctl .seg button{height:40px}
.vctl b{font-size:16px;font-weight:700;letter-spacing:-.01em;padding-right:4px}
.vt{font-size:15px;color:var(--ink2);min-width:56px;text-align:right}
.nw{white-space:nowrap}
.tbr{display:grid;grid-template-columns:1fr auto;align-items:center;gap:14px;margin:0 0 4px}
.tbar{position:relative;height:36px;touch-action:pan-y;cursor:pointer}
.tbar::before,.tbar i{content:"";position:absolute;left:0;top:15px;height:6px;width:100%;border-radius:3px;background:rgba(255,255,255,.12)}
.tbar i{background:var(--acc);transform-origin:left;transform:scaleX(0)}
.tbar b{position:absolute;left:-9px;top:9px;width:18px;height:18px;border-radius:9px;background:#fff;box-shadow:0 1px 5px rgba(0,0,0,.5)}
.friz{position:relative;height:44px;margin:0 0 6px;border-radius:12px;background:rgba(255,255,255,.06);overflow:hidden;touch-action:pan-y;cursor:pointer}
.friz i{position:absolute;top:7px;bottom:7px;border-radius:5px;display:grid;place-items:center}
.friz i.g{background:#64D2FF}.friz i.d{background:#FF9F0A}.friz i.p{background:rgba(255,255,255,.28)}
.friz i em{font:750 12px/1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-style:normal;color:#0c1117}
.friz b{position:absolute;left:0;top:0;bottom:0;width:2px;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.45);will-change:transform}
.friz.cf i{top:0;bottom:0;border-radius:0;border-right:1px solid rgba(0,0,0,.35)}
.friz.cf i.c{background:rgba(255,255,255,.2)}.friz.cf i.v{background:rgba(255,255,255,.07)}.friz.cf i.p{background:rgba(255,255,255,.28)}
.frizl{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12.5px;color:var(--ink3);margin:0 2px 12px}
.frizl span::before{content:"";display:inline-block;width:8px;height:8px;border-radius:3px;margin-right:5px;background:rgba(255,255,255,.28)}
.frizl .g::before{background:#64D2FF}.frizl .d::before{background:#FF9F0A}.frizl .r{margin-left:auto}.frizl .r::before{display:none}
.dfb{display:flex;align-items:center;gap:10px;width:100%;min-height:48px;margin:0;padding:2px 0;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}.dfb>span{flex:1;min-width:0}.dfb b{display:block;font-size:16px;line-height:1.25}.dfb small{display:block;margin-top:2px;font-size:14px;line-height:1.35;color:var(--muted,var(--fg2))}.dfb svg{flex:none;width:18px;height:18px;opacity:.55}
.dfc{border-left:4px solid var(--bad)}.dfc.dfok{border-left-color:var(--ok)}.dft{display:flex;align-items:flex-start;gap:10px}.dft h3{flex:1;margin:0;font-size:20px;line-height:1.2;letter-spacing:-.02em}.dfv{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:12px 0 0}.dfv small{display:block;font-size:13px;opacity:.7}.dfv b{display:block;margin-top:2px;font-size:16px;line-height:1.25}.dfs{display:grid;gap:8px;margin:14px 0 0}.dfs div{display:grid;grid-template-columns:58px 1fr 58px;align-items:center;gap:10px;font-size:14px}.dfs span{opacity:.75}.dfs i{height:12px;border-radius:6px;background:rgba(128,128,128,.22)}.dfs u{display:block;height:100%;border-radius:6px;background:var(--ok)}.dfs u.no{background:var(--bad)}.dfs b{text-align:right;font-variant-numeric:tabular-nums}.dfc p{margin:12px 0 0;font-size:16px;line-height:1.4}.dfc .btn{width:100%;margin-top:14px}.dfn{display:flex;gap:8px;align-items:center;margin-top:10px;font-size:14px;line-height:1.35}.dfn i{flex:none;width:18px;height:5px;border-radius:3px;background:#30D158}.dfc dl{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;margin:14px 0 0;font-size:15px;line-height:1.35}.dfc dt{opacity:.7}.dfc dd{margin:0}
.vcx.in{flex:none;display:grid;place-items:center;width:44px;height:44px;margin:-10px -10px -10px 0;border:0;background:none;color:inherit;cursor:pointer}.vcx.in svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round}
.vtb{display:grid;gap:8px;margin:0 0 14px}
.vtb button{display:grid;justify-items:center;gap:3px;min-height:58px;padding:8px 2px 7px;border-radius:16px;background:rgba(255,255,255,.06);border:1px solid var(--ln);font-size:13.5px;font-weight:650;color:var(--ink2)}
.vtb svg{width:23px;height:23px}
.vtb button[aria-pressed="true"]{background:color-mix(in srgb,var(--acc) 20%,transparent);border-color:color-mix(in srgb,var(--acc) 55%,transparent);color:var(--ink)}
.kfs{display:grid;gap:8px}.kfs.g3{grid-template-columns:repeat(3,1fr)}.kfs.g5{grid-template-columns:repeat(3,1fr)}
.kf{display:block;min-width:0;text-align:left}
.kf .ph{display:block;border-radius:12px;overflow:hidden;background:rgba(255,255,255,.06);aspect-ratio:1;box-shadow:0 0 0 1px var(--ln)}
.g5 .kf .ph{aspect-ratio:.74}
.kf .ph img{display:block;width:100%;height:100%;object-fit:cover}
.kf[aria-pressed="true"] .ph{box-shadow:0 0 0 2.5px var(--acc)}
.kf>b{display:flex;align-items:center;gap:5px;font-size:13.5px;font-weight:650;color:var(--ink2);padding:5px 1px 0;line-height:1.2}
.kf[aria-pressed="true"]>b{color:var(--ink)}
.kf>b i{width:8px;height:8px;border-radius:4px;flex:none}.kf>b i.good{background:var(--ok)}.kf>b i.warn{background:var(--fix)}.kf>b i.bad{background:#f19a5b}
.kfn{display:flex;align-items:center;justify-content:center;gap:10px;margin:0 0 10px;font-size:15px;font-weight:650}
.kfn button,.csh button{display:grid;place-items:center;width:42px;height:42px;border-radius:21px;background:rgba(255,255,255,.07);flex:none}
.kfn svg,.csh svg{width:20px;height:20px}.kfn button:disabled,.csh button:disabled{opacity:.3}
.kfr{display:flex;align-items:flex-start;gap:10px;padding:8px 0;border-top:1px solid var(--ln);font-size:15.5px;line-height:1.35}
.kfr:first-of-type{border-top:0}
.kfr .vdot{margin-top:5px}.kfr b{font-weight:700}
.rf{flex:none;max-width:44%;font-size:13px;color:var(--ink3);text-align:right;padding-top:2px}
.film summary{display:flex;align-items:center;justify-content:space-between;list-style:none;cursor:pointer;font-weight:650;font-size:16px}
.film summary::-webkit-details-marker{display:none}
.film summary svg{width:20px;height:20px;color:var(--ink3);transition:transform .2s}.film[open] summary svg{transform:rotate(90deg)}
.film .tbl{margin-top:10px}.film .tbl tr:first-child td{border-top:0}
.chips.hs{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin:0 0 12px}.chips.hs::-webkit-scrollbar{display:none}.chips.hs .chip{flex:none;white-space:nowrap}
.cbox{position:relative;margin:0 0 8px;border-radius:16px;overflow:hidden;touch-action:pan-y;cursor:pointer}
.cbox canvas{display:block;width:100%}
.cbox.over{max-width:440px;margin-inline:auto}
.cpg{position:absolute;left:12px;right:12px;bottom:10px;height:4px;border-radius:2px;background:rgba(255,255,255,.2);overflow:hidden}.cpg i{display:block;height:100%;width:0;background:#fff}
.cpk{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.cpk button{display:block;padding:0 0 10px;border:0;border-radius:16px;overflow:hidden;background:var(--card);color:inherit;font:inherit;text-align:left;cursor:pointer}.cpk i{display:block;aspect-ratio:16/10;margin:0 0 8px;background:#111 center/cover no-repeat}.cpk b,.cpk small{display:block;padding:0 12px;font-size:14.5px}.cpk small{margin-top:2px;font-size:13px;opacity:.7}
.cwho{display:flex;align-items:center;gap:14px;margin:0 0 12px}.cwho span{flex:1;min-width:0;display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:7px;align-items:center;font-size:14.5px}.cwho i{width:10px;height:10px;border-radius:50%}.cwho small{grid-column:2;font-size:13px;opacity:.7}
.cshs{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:0 0 12px}
.csh{display:flex;align-items:center;justify-content:center;gap:6px;font-size:14.5px;font-weight:650;min-height:42px}
.csh>i{width:9px;height:9px;border-radius:5px;flex:none}
.tbl.wr td.n,.tbl.wr th.n{white-space:normal}
.tbl.t4{font-size:13.5px}.tbl.t4 td,.tbl.t4 th{padding-left:4px;padding-right:4px}.tbl.t4 td:first-child,.tbl.t4 th:first-child{padding-left:0}.tbl.t4 td:last-child,.tbl.t4 th:last-child{padding-right:0}.tbl.t4 .rel{margin-left:0}
@media (min-width:980px) and (hover:hover) and (pointer:fine){.vpg{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:22px;align-items:start;max-width:1360px;margin:0 auto}.vpl{position:sticky;top:14px}.vpr .kfs.g3{grid-template-columns:repeat(3,1fr)!important}.vpr .two{display:block!important}.vpr .two>.card{margin:0 0 12px!important}
.cg{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);grid-template-areas:"v a" "v t";grid-template-rows:auto 1fr;column-gap:22px;max-width:1360px;margin:0 auto}.cg-a{grid-area:a;min-width:0}.cg-v{grid-area:v;min-width:0}.cg-t{grid-area:t;min-width:0}.cg .cbox{max-width:calc((100vh - 250px)*1.6);margin-left:auto;margin-right:auto}.cg .cbox.over{max-width:calc((100vh - 250px)*.8)}.cg .chips.hs{flex-wrap:wrap;overflow:visible}}
@media (min-width:900px){.kfs.g5{grid-template-columns:repeat(5,1fr)}.kfs.g3{grid-template-columns:repeat(6,1fr)}.two{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:start}.two>.card{margin:0}.two+*{margin-top:12px}}
`;

/* ================= le moteur (bonhomme, appuis, chrono, disque) : construit seulement à la première vidéo ouverte ================= */
let VE;
const mkVE = () => {
  const IO = {cur: null};
  const S = {get profile() { return D.profile; }, get tset() { return D.tset; }};
  // La liste des vidéos est celle de TNR Athletics (settings/app.videos) ; celle en cours d'analyse passe devant.
  const vids = () => [...(IO.cur ? [IO.cur] : []), ...(D.app?.videos || []).filter(v => v.id !== IO.cur?.id)];
  const anH = () => (D.profile?.height || 177) / 100;
  const rcPoseStat = () => {};
/* ---- one-video.js ---- */
const VDB = {db: null};
/* Mode essai : ce qui est ajouté, refait ou effacé va dans une base à part ; les vraies vidéos restent lues mais jamais touchées. */
const VESSAI = false;
const vdbOpen = n => new Promise((ok, ko) => { const r = indexedDB.open(n, 1); r.onupgradeneeded = () => r.result.createObjectStore('v'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
function vdb() { return VDB.db ||= vdbOpen(VESSAI ? 'tnr2-essai-videos' : 'tnr-videos'); }
function vdbReal() { return VDB.real ||= vdbOpen('tnr-videos'); }
async function vdbPut(id, val) { const d = await vdb(); return new Promise((ok, ko) => { const t = d.transaction('v', 'readwrite'); t.objectStore('v').put(val, id); t.oncomplete = ok; t.onerror = () => ko(t.error); }); }
const vdbRead = (d, id) => new Promise(ok => { const r = d.transaction('v').objectStore('v').get(id); r.onsuccess = () => ok(r.result || null); r.onerror = () => ok(null); });
async function vdbGet(id) { const m = await vdbRead(await vdb(), id); if (m || !VESSAI) { const s = !m && !/^\w:/.test(id) && vids().find(v => v.id === id)?.src; return s ? vdbGet(s) : m; } try { return await vdbRead(await vdbReal(), id); } catch (e) { return null; } }
async function vdbDel(id) { const d = await vdb(); return new Promise(ok => { const t = d.transaction('v', 'readwrite'); t.objectStore('v').delete(id); t.oncomplete = ok; t.onerror = ok; }); }
// v241 : l'heure exacte de chaque image, écrite dans le fichier. Un téléphone ne filme pas à intervalles réguliers (de 13 à 34 ms entre deux images à « 60 par seconde ») :
// sans elle, un contact ou une vitesse se trompe d'une image. X : {ts, mts, st, ct, el} = les tables du fichier ; rend les heures en secondes, ou null.
function vidPts(X) {
  if (!X.ts || !X.st?.length) return null; const n = X.st.reduce((a, x) => a + x[0], 0); if (n < 4 || n > 2e6) return null;   // v265 : une séance entière (1 h à 240 images par seconde = 864 000) ; avant, plus rien au-delà de 40 000
  const p = new Array(n); let k = 0, t = 0; for (const [q, d] of X.st) for (let i = 0; i < q; i++) { p[k++] = t; t += d; }
  k = 0; for (const [q, o] of X.ct || []) for (let i = 0; i < q && k < n; i++) p[k++] += o;
  let s0 = null, vide = 0; for (const [d, m] of X.el || []) { if (m === -1) { if (s0 == null) vide += d / (X.mts || 1000); } else if (s0 == null) s0 = m; else return null; }
  const rl = x => (x - (s0 || 0)) / X.ts + vide; if (X.ss?.length && X.ss.length < n) X.kf = X.ss.map(i => rl(p[i - 1])).filter(x => x > -1e-4).sort((a, b) => a - b);
  const L = p.sort((a, b) => a - b).map(rl).filter(x => x > -1e-4); return L.length > 3 && L.every((x, i) => !i || x >= L[i - 1]) ? L : null;
}
// v256 : la cadence RÉELLE. Un ralenti se range de 3 façons : 240 images par seconde lues telles quelles (l'original Samsung, étiquette « smta »), étirées ×8 à 30 (étiquette
// com.android.capture.fps), ou en morceaux (moof). Une partie illisible du fichier n'empêche plus de lire les autres (avant : cadence perdue, et 30 par défaut).
const CAP_STD = [24, 25, 30, 50, 60, 120, 240, 480, 960], capSnap = c => CAP_STD.find(k => Math.abs(c / k - 1) < .06) || Math.round(c);
// v265 : les passages d'une même longue vidéo la relisent chacun : la dernière lecture est gardée.
let VMK = null;
async function vidMeta(f) { if (VMK && f.size > 5e7 && VMK.n === f.size) return {...VMK.m}; const m = await vidMeta0(f); if (f.size > 5e7) VMK = {n: f.size, m}; return {...m}; }
async function vidMeta0(f) {
  const out = {}, N = f.size, s4 = (d, p) => String.fromCharCode(d.getUint8(p), d.getUint8(p + 1), d.getUint8(p + 2), d.getUint8(p + 3));
  const kids = (d, a, b, cb) => { let p = a; while (p + 8 <= b) { let sz = d.getUint32(p), hs = 8; const ty = s4(d, p + 4); if (sz === 1) { sz = Number(d.getBigUint64(p + 8)); hs = 16; } else if (sz === 0) sz = b - p; if (sz < hs || p + sz > b) break; try { cb(ty, p + hs, p + sz, p); } catch (e) {} p += sz; } };
  try {
    let o = 0, moov = null; const FR = [];
    while (o + 8 <= N && FR.length < 4000) { const d = new DataView(await f.slice(o, o + 16).arrayBuffer()); let sz = d.getUint32(0), hs = 8; const ty = s4(d, 4);
      if (sz === 1) { sz = Number(d.getBigUint64(8)); hs = 16; } else if (sz === 0) sz = N - o;
      if (sz < hs) break;
      if (ty === 'moov' && sz < 64e6) moov = new DataView(await f.slice(o + hs, o + sz).arrayBuffer());
      else if (ty === 'moof' && sz < 16e6) FR.push(new DataView(await f.slice(o + hs, o + sz).arrayBuffer()));
      if (moov && !FR.length) { let mv = false; kids(moov, 0, moov.byteLength, t => { if (t === 'mvex') mv = true; }); if (!mv) break; }
      o += sz; }
    if (!moov) return out;
    const keys = [], TX = {}; let V = null;
    const meta = (a, b) => { const st = ['hdlr', 'keys', 'ilst'].includes(s4(moov, a + 4)) ? a : a + 4;
      kids(moov, st, b, (t2, c, e) => {
        if (t2 === 'keys') { const k = moov.getUint32(c + 4); let q = c + 8; for (let i = 0; i < k && q + 8 <= e; i++) { const sz = moov.getUint32(q); if (sz < 8) break; let nm = ''; for (let j = q + 8; j < q + sz && j < e; j++) nm += String.fromCharCode(moov.getUint8(j)); keys.push(nm); q += sz; } }
        else if (t2 === 'ilst') kids(moov, c, e, (t3, c3, e3, p3) => { const name = keys[moov.getUint32(p3 + 4) - 1];
          if (name === 'com.android.capture.fps') kids(moov, c3, e3, (t4, c4) => { if (t4 === 'data') { const typ = moov.getUint32(c4) & 0xffffff, val = typ === 23 ? moov.getFloat32(c4 + 8) : typ === 24 ? moov.getFloat64(c4 + 8) : NaN; if (val > 0) out.capFps = Math.round(val); } }); }); }); };
    // L'étiquette des ralentis Samsung (la même que lit Android) : 12 = 240 images par seconde, 13 = 120, 21 = le nombre est écrit à côté (« srfr »).
    const smta = (a, b) => { let md = -1, q16 = 0; kids(moov, a + 4, b, (t, c, e) => { if (t === 'srfr' && e - c >= 4) q16 = moov.getUint32(c) / 65536;
      if (t === 'saut' && e - c >= 8) for (const i of [4, 6]) if (moov.getUint8(c + i) === 0) md = moov.getUint8(c + i + 1); });
      const n = md === 12 ? 240 : md === 13 ? 120 : md === 21 ? Math.round(q16) : 0; if (n >= 60 && n <= 1000) out.sam = n; };
    kids(moov, 0, moov.byteLength, (ty, a, b) => {
      if (ty === 'mvhd') { out.mts = moov.getUint32(a + (moov.getUint8(a) ? 20 : 12)); const v = moov.getUint8(a), ct = v ? Number(moov.getBigUint64(a + 4)) : moov.getUint32(a + 4), ms = (ct - 2082844800) * 1000; if (ct && ms > Date.UTC(2005, 0, 1) && ms < Date.now() + 864e5) out.taken = ms; }
      if (ty === 'mvex') kids(moov, a, b, (t2, c) => { if (t2 === 'trex') TX[moov.getUint32(c + 4)] = moov.getUint32(c + 12); });
      if (ty === 'trak') { let vide = false, ts = 0, du = 0, n = 0, sd = 0, id = 0; const TB = {st: [], ct: [], el: [], ss: []};
        const walk = (a2, b2) => kids(moov, a2, b2, (t2, c, e) => {
          if (['mdia', 'minf', 'stbl', 'edts'].includes(t2)) walk(c, e);
          else if (t2 === 'tkhd') id = moov.getUint32(c + (moov.getUint8(c) ? 20 : 12));
          else if (t2 === 'ctts') { const k = moov.getUint32(c + 4); for (let i = 0; i < k; i++) TB.ct.push([moov.getUint32(c + 8 + i * 8), moov.getInt32(c + 12 + i * 8)]); }
          else if (t2 === 'stss') { const k = moov.getUint32(c + 4); for (let i = 0; i < k; i++) TB.ss.push(moov.getUint32(c + 8 + i * 4)); }
          else if (t2 === 'elst') { const v = moov.getUint8(c), k = moov.getUint32(c + 4); for (let i = 0; i < k; i++) TB.el.push(v ? [Number(moov.getBigUint64(c + 8 + i * 20)), Number(moov.getBigInt64(c + 16 + i * 20))] : [moov.getUint32(c + 8 + i * 12), moov.getInt32(c + 12 + i * 12)]); }
          else if (t2 === 'hdlr') vide = s4(moov, c + 8) === 'vide';
          else if (t2 === 'mdhd') { const v = moov.getUint8(c); ts = moov.getUint32(c + (v ? 20 : 12)); du = v ? Number(moov.getBigUint64(c + 24)) : moov.getUint32(c + 16); }
          else if (t2 === 'stts') { const k = moov.getUint32(c + 4); for (let i = 0; i < k; i++) { const q = moov.getUint32(c + 8 + i * 8); n += q; sd += q * moov.getUint32(c + 12 + i * 8); TB.st.push([q, moov.getUint32(c + 12 + i * 8)]); } } });
        // v222 : la durée des images elles-mêmes (stts), pas celle de la piste (mdhd, qui compte aussi un décalage de début) : 30 et non 29.
        walk(a, b); if (vide && ts && !V) V = {id, ts, du, n, sd, TB}; }
      if (ty === 'meta') meta(a, b);
      if (ty === 'udta') kids(moov, a, b, (t2, c, e) => { if (t2 === 'meta') meta(c, e); if (t2 === 'smta') smta(c, e); });
    });
    if (V && !V.n && FR.length) { let t = 0; for (const d of FR) kids(d, 0, d.byteLength, (ty, a, b) => { if (ty !== 'traf') return; let me = false, dd = TX[V.id] || 0;
      kids(d, a, b, (t2, c) => { const fl = d.getUint32(c) & 0xffffff;
        if (t2 === 'tfhd') { me = d.getUint32(c + 4) === V.id; let q = c + 8; if (fl & 1) q += 8; if (fl & 2) q += 4; if (fl & 8) dd = d.getUint32(q); }
        else if (me && t2 === 'tfdt') { const at = d.getUint8(c) ? Number(d.getBigUint64(c + 4)) : d.getUint32(c + 4); if (at > t && V.TB.st.length) { const l = V.TB.st.at(-1); V.TB.st[V.TB.st.length - 1] = [l[0], l[1] + at - t]; V.sd += at - t; } t = Math.max(t, at); }
        else if (me && t2 === 'trun') { const k = d.getUint32(c + 4); let q = c + 8; if (fl & 1) q += 4; if (fl & 4) q += 4; for (let i = 0; i < k; i++) { let u = dd, o2 = 0; if (fl & 256) { u = d.getUint32(q); q += 4; } if (fl & 512) q += 4; if (fl & 1024) q += 4; if (fl & 2048) { o2 = d.getInt32(q); q += 4; } V.TB.st.push([1, u]); V.TB.ct.push([1, o2]); V.n++; V.sd += u; t += u; } } }); }); }
    if (V && V.n && (V.sd || V.du)) { out.n = V.n; out.fpsX = V.n / ((V.sd || V.du) / V.ts); out.fps = Math.round(out.fpsX); const X = {...V.TB, ts: V.ts, mts: out.mts}; out.pts = vidPts(X); if (X.kf) out.kf = X.kf; }
  } catch (e) {}
  if (!(out.capFps >= 60) && out.sam) out.capFps = out.sam;
  // Étirée ou en temps réel ? 100 images par seconde ou plus filmées, et nettement moins dans le fichier : étirée. En dessous (60 demandées, 38 obtenues le soir), c'est la lumière qui manque, pas un ralenti.
  const r = out.capFps >= 100 && out.fpsX ? out.capFps / out.fpsX : 1; out.slow = r > 1.5 ? Math.round(r) : 1;
  if (out.slow === 1 && out.fps < 70) { const z = await vidSef(f); if (z?.slow > 1) { out.slow = z.slow; out.capFps = Math.round(out.fps * z.slow); if (z.clip) out.clip = z.clip; } }
  return out;
}
// Les images à lire entre a et b : [heure écrite dans le fichier, instant où la lire (le milieu de son affichage)]. Jamais deux fois la même. e : une sur e si elles dépassent max.
function vidTimes(X, D, a, b, max) {
  if (!(X?.length > 5) || Math.abs(X.at(-1) - D) > Math.max(.3, .1 * D)) return null; const ds = X.slice(1).map((x, i) => x - X[i]).sort((p, q) => p - q), md = ds[ds.length >> 1]; if (!(md > 0)) return null;
  const L = X.map((x, i) => [x, X[i + 1] ?? x + md]).filter(([x, y]) => x >= a - 1e-4 && x <= b + 1e-4 && y - x >= 1e-4), e = Math.max(1, Math.ceil(L.length / max));
  return {e, md: md * e, L: L.filter((_, i) => i % e === 0).map(([x, y]) => [x, Math.min(x + .5 * Math.min(y - x, .1), D - .001)])};
}
const vidDayOf = ms => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const vidHour = ms => { const d = new Date(ms); return `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`; };
/* ---- one-analyse.js ---- */
const ANA = {busy: null, cache: {}, ts: 0, raf: 0};
const LIFT_EX = [['squat', 'Squat complet'], ['halfsquat', 'Demi-squat'], ['frontsquat', 'Squat avant'], ['deadlift', 'Soulevé de terre'], ['rdl', 'Soulevé jambes tendues'], ['clean', 'Épaulé / arraché'], ['lunge', 'Fente / squat bulgare'], ['hipthrust', 'Hip thrust'], ['jump', 'Saut (CMJ, sur box)']];
const RUN_PH = [['auto', 'Je ne sais pas'], ['depart', 'Départ, blocs'], ['acc', 'Accélération'], ['vmax', 'Vitesse max'], ['fin', 'Fin de course']];
const vKind = v => v?.kind || 'run';
const K_AXE = {ank: 'contact', hipx: 'releve', rk: 'freq', arm: 'relache', elb: 'relache', ct: 'contact', td: 'contact', shin: 'contact', knee: 'contact', fq: 'freq', sep: 'freq', thigh: 'freq', rise: 'releve', trunk1: 'releve', head: 'tete', heel: 'talons', set: 'ligne', trunk: 'relache'};
const AXE_CUE = {contact: 'Frappe le sol sous toi', freq: 'Le plus de pas possible', releve: 'Pousse longtemps derrière toi', tete: 'Regarde le sol à 3 m', talons: 'Rase le sol au départ', relache: 'Vite et relâché', ligne: 'Épaules sur la ligne', fv: 'Vite, pas fort'};
const anDg = r => r * 180 / Math.PI;
const anVA = (dx, up) => anDg(Math.atan2(dx, up));
const anA3 = (a, b, c) => { const ux = a[0] - b[0], uy = a[1] - b[1], wx = c[0] - b[0], wy = c[1] - b[1], n = Math.hypot(ux, uy) * Math.hypot(wx, wy); return n ? anDg(Math.acos(Math.max(-1, Math.min(1, (ux * wx + uy * wy) / n)))) : NaN; };
const anA3w = (a, b, c) => { if (!a || !b || !c) return NaN; const u = [0, 1, 2].map(i => a[i] - b[i]), w = [0, 1, 2].map(i => c[i] - b[i]), n = Math.hypot(...u) * Math.hypot(...w); return n ? anDg(Math.acos(Math.max(-1, Math.min(1, (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / n)))) : NaN; };
const anDist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const anMid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const anMed = L => { const s = L.filter(x => Number.isFinite(x)).sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : NaN; };
const anMean = L => { const s = L.filter(x => Number.isFinite(x)); return s.length ? s.reduce((a, b) => a + b, 0) / s.length : NaN; };
const AN_SIDE = {G: {hip: 23, knee: 25, ank: 27, heel: 29, toe: 31, sh: 11, el: 13, wr: 15, ear: 7}, D: {hip: 24, knee: 26, ank: 28, heel: 30, toe: 32, sh: 12, el: 14, wr: 16, ear: 8}};
function anVidEl(blob) { const el = document.createElement('video'); el.muted = true; el.playsInline = true; el.preload = 'auto';
  el.style.cssText = 'position:fixed;left:-10px;top:0;width:2px;height:2px;opacity:0;pointer-events:none'; el.src = URL.createObjectURL(blob); document.body.appendChild(el); return el; }
// v265 : quand le téléphone est chargé, il arrive (1 fois sur 2 000) que « seeked » passe avant la nouvelle image : on lisait la précédente, et tout le
// suivi pouvait changer. Image exactement pareille à la précédente : on attend un peu et on relit. Vidéo immobile ou à images doublées : on n'attend plus.
let SEEK_G = null;
async function anSeek(el, t) {
  const t0 = el.currentTime; await anSeek0(el, t); if (!el.videoWidth || Math.abs(t - t0) < .004) return;
  if (!SEEK_G) { const c = document.createElement('canvas'); c.width = c.height = 48; SEEK_G = c.getContext('2d', {willReadFrequently: true}); }
  const rd = () => { SEEK_G.drawImage(el, 0, 0, 48, 48); return SEEK_G.getImageData(0, 0, 48, 48).data; }, eq = (a, b) => { for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) return false; return true; };
  try { let d = rd(); const o = el._sk; if (o && eq(d, o)) { let ok = false; for (let k = 0; k < ((el._st || 0) > 8 ? 0 : 3) && !ok; k++) { await new Promise(r => setTimeout(r, 30 + 40 * k)); d = rd(); ok = !eq(d, o); } el._st = ok ? 0 : (el._st || 0) + 1; } el._sk = d; } catch (e) {}
}
function anSeek0(el, t) { return new Promise(ok => { let done = false; const fin = () => { if (!done) { done = true; ok(); } };
  // « seeked » : la nouvelle image est décodée et prête à être lue (la vidéo cachée ne reçoit pas les rappels d'affichage).
  el.addEventListener('seeked', () => setTimeout(fin, 0), {once: true});
  el.currentTime = t; setTimeout(fin, 2000); }); }
const bx0 = v => !!v.box;
const anBox = p => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, n = 0; for (const q of p) if (q[2] > .3) { n++; x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
  return n < 6 ? null : {cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, h: y1 - y0, w: x1 - x0, foot: y1, n}; };
/* v252 : reconnaître SA tenue. Pour chaque corps vu, la couleur du haut, du short, des jambes, des chaussures et de la tête, chacune prise sur le bonhomme
   (la valeur du milieu de quelques points). La lumière compte moins que la teinte : un nuage ne change pas un t-shirt rouge en bleu. */
const SIGW = [3, 2, 1.2, 1, .8];
let SIGC = null;
function anaSig(src, p, k = 1, ox = 0, oy = 0) {
  const b = anBox(p); if (!b || b.h < 24) return null; SIGC ||= (() => { const c = document.createElement('canvas'); c.width = 48; c.height = 96; return c.getContext('2d', {willReadFrequently: true}); })();
  const m = .08 * b.h, x0 = b.cx - b.w / 2 - m, y0 = b.cy - b.h / 2 - m, w = b.w + 2 * m, h = b.h + 2 * m; let I; try { SIGC.fillStyle = '#000'; SIGC.fillRect(0, 0, 48, 96); SIGC.drawImage(src, (x0 - ox) * k, (y0 - oy) * k, w * k, h * k, 0, 0, 48, 96); I = SIGC.getImageData(0, 0, 48, 96).data; } catch (e) { return null; }
  const mix = (i, j, u) => [p[i][0] + (p[j][0] - p[i][0]) * u, p[i][1] + (p[j][1] - p[i][1]) * u, Math.min(p[i][2], p[j][2])], md = L => { L.sort((a, c) => a - c); return L[L.length >> 1]; };
  const read = Q => { const R = [[], [], []]; for (const q of Q) { if (q[2] < .4) continue; const x = Math.floor((q[0] - x0) / w * 48), y = Math.floor((q[1] - y0) / h * 96); if (x < 0 || y < 0 || x > 47 || y > 95) continue; const o = (y * 48 + x) * 4, r = I[o], g = I[o + 1], z = I[o + 2]; R[0].push((r + g + z) / 3); R[1].push(r - g); R[2].push((r + g) / 2 - z); } return R[0].length < 2 ? null : R.map(L => Math.round(md(L))); };
  const sh = mix(11, 12, .5), hp = mix(23, 24, .5), T = []; for (const u of [.15, .35, .55, .75]) for (const i of [11, 12]) { const j = i + 12, c = mix(i, j, u), o = [sh[0] + (hp[0] - sh[0]) * u, sh[1] + (hp[1] - sh[1]) * u]; T.push([c[0] + (o[0] - c[0]) * .5, c[1] + (o[1] - c[1]) * .5, c[2]]); }
  return [read(T), read([.1, .22, .35].flatMap(u => [mix(23, 25, u), mix(24, 26, u)])), read([.3, .5, .7].flatMap(u => [mix(25, 27, u), mix(26, 28, u)])), read([.3, .7].flatMap(u => [mix(29, 31, u), mix(30, 32, u)])), read([[...p[7]], [...p[8]], [...p[0]]]),
    // v273 : le haut du bras, juste sous l'épaule : du tissu (manche) ou de la peau (débardeur).
    read([.16, .28, .4].flatMap(u => [mix(11, 13, u), mix(12, 14, u)])),
    // Puis chaque avant-bras et chaque jambe à part : pour voir si l'un d'eux est celui d'un autre.
    ...[[13, 15], [14, 16], [25, 27], [26, 28]].map(([i, j]) => read([.35, .5, .65, .8].map(u => mix(i, j, u))))];
}
// L'écart entre deux tenues : 0 = la même, 1 = rien à voir. Rien de comparable : null.
function sigD(a, b) {
  if (!a || !b) return null; let s = 0, w = 0; SIGW.forEach((k, i) => { const p = a[i], q = b[i]; if (!p || !q) return; s += k * Math.min(1, Math.hypot(.45 * (p[0] - q[0]), 1.3 * (p[1] - q[1]), 1.1 * (p[2] - q[2])) / 85); w += k; }); return w >= 3 ? s / w : null;
}
function sigMid(L) { L = L.filter(Boolean); if (!L.length) return null; return [...SIGW, 0].map((_, i) => { const P = L.map(s => s[i]).filter(Boolean); return P.length ? [0, 1, 2].map(j => anMed(P.map(p => p[j]))) : null; }); }
// v273 : deux coureurs habillés pareil se distinguent aux manches ; les manches attendues sont celles de la tenue du jour.
// 1 : bras nus dès l'épaule ; 0 : des manches ; null : pas lisible.
function sigArm(s, hi) { const a = s?.[0], b = s?.[5]; if (!a || !b) return null; const d = Math.hypot(.45 * (a[0] - b[0]), 1.3 * (a[1] - b[1]), 1.1 * (a[2] - b[2])) / 85; return d > (hi ? .36 : .27) ? 1 : d < .17 ? 0 : null; }
// v273 : sprint, trot ou marche, lu sur la forme du corps seulement. La vitesse ne suffit pas : une marche dans un fichier pris pour un ralenti a l'air rapide.
// split : le plus grand écart entre les deux cuisses ; knee : le genou le plus plié.
function anaGait(L) { const S = [], K = [], R = 180 / Math.PI; for (const p of L) { const a = []; for (const o of [0, 1]) { const h = p[23 + o], k = p[25 + o], n = p[27 + o]; if (Math.min(h[2], k[2]) > .35) a.push(Math.atan2(k[0] - h[0], k[1] - h[1]) * R); if (Math.min(h[2], k[2], n[2]) > .35) { const u = [h[0] - k[0], h[1] - k[1]], w = [n[0] - k[0], n[1] - k[1]]; K.push(Math.acos(clamp((u[0] * w[0] + u[1] * w[1]) / (Math.hypot(...u) * Math.hypot(...w) || 1), -1, 1)) * R); } } if (a.length > 1) S.push(Math.abs(a[0] - a[1])); }
  if (S.length < 5) return null; S.sort((a, b) => b - a); K.sort((a, b) => a - b); return {split: Math.round(S[Math.floor(S.length * .07)]), knee: Math.round(K[Math.floor(K.length * .05)]), n: S.length}; }
// Quand quelqu'un passe devant lui, le bonhomme peut prendre la jambe ou le bras de l'autre : un segment d'un coup trop long, ou un pied qui saute plus vite
// qu'un pied ne va (26 m/s). Ce membre ne compte plus ; à partir de trois, l'image entière est écartée. Seulement quand un autre corps le touche.
function anaMix(F, B, slow, cross) {
  const S = [[11, 13, 15], [12, 14, 16], [23, 25, 27], [24, 26, 28]], G = F.filter(f => f.p), top = (a, b) => { const L = G.map(f => anDist(f.p[a], f.p[b])).sort((x, y) => x - y); return L[Math.floor(L.length * .9)] || 1; };
  const md = anMed(F.slice(1).map((f, i) => f.t - F[i].t)) / slow, wk = clamp(Math.round(1 / 60 / (md || 1)), 1, 4);   // v256 : 14 et 20 images à 60 par seconde, la même durée au-delà
  if (G.length < 8) return; const M = S.map(s => [top(s[0], s[1]), top(s[1], s[2])]), leg = M[2][0] + M[2][1], BX = F.map(f => f.p ? anBox(f.p) : null), hit = (a, b) => a && b && Math.abs(a.cx - b.cx) < .55 * (a.w + b.w) && Math.abs(a.cy - b.cy) < .6 * (a.h + b.h);
  // Les autres corps, image par image. Au moment du croisement, le modèle n'en voit souvent plus qu'un : on relie l'autre d'avant et l'autre d'après.
  const O = B.map((L, i) => L.filter(x => x !== F[i].p0 && !(F[i].p0 && anaTwin(F[i].p0, x))).map(anBox).filter(b => b && b.n > 12)), near = F.map((f, i) => { const m = BX[i]; if (!m) return false; if (cross?.(F[i].t) || O[i].some(b => hit(m, b))) return true;
    for (let a = i - 1; a >= Math.max(0, i - 14 * wk); a--) for (const p of O[a]) for (let z = i + 1; z <= Math.min(F.length - 1, a + 20 * wk); z++) for (const q of O[z]) { if (q.h / p.h < .6 || q.h / p.h > 1.6) continue; const u = (i - a) / (z - a); if (hit(m, {cx: p.cx + (q.cx - p.cx) * u, cy: p.cy + (q.cy - p.cy) * u, w: (p.w + q.w) / 2, h: (p.h + q.h) / 2})) return true; }
    return false; });
  const own = k => { const L = F.map((f, i) => f.p && !near[i] ? f.g?.[6 + k] : null).filter(Boolean); return L.length > 3 ? [0, 1, 2].map(c => anMed(L.map(x => x[c]))) : null; }, C = [0, 1, 2, 3].map(own), cd = (p, q) => Math.hypot(.45 * (p[0] - q[0]), 1.3 * (p[1] - q[1]), 1.1 * (p[2] - q[2])) / 85;
  let l = null; F.forEach((f, i) => { if (!f.p) return;
    if (near[i]) { const p = f.p.map(q => q.slice()); const R = S.map((s, j) => { const len = (a, b) => anDist(p[a], p[b]), far = len(s[0], s[1]) > 1.3 * M[j][0] || len(s[1], s[2]) > 1.3 * M[j][1], c = C[j] && f.g?.[6 + j] ? cd(C[j], f.g[6 + j]) : .3;
        const dt = l ? f.t - l.t : 9, hop = l && j > 1 && dt < .2 && l.p[s[2]][2] > .2 && anDist(p[s[2]], l.p[s[2]]) > Math.max(.2 * leg, 22 * dt / slow * leg / .85); return {ko: far || hop || c > .5, c}; });
      // Une jambe est à quelqu'un d'autre : la deuxième ne compte que si sa couleur est bien la sienne.
      if (R[2].ko && R[3].c > .25) R[3].ko = true; if (R[3].ko && R[2].c > .25) R[2].ko = true;
      const bad = R.reduce((s, r, j) => s + (r.ko ? j > 1 ? 1.5 : 1 : 0), 0); R.forEach((r, j) => { const s = S[j]; if (r.ko) for (const q of j > 1 ? [s[1], s[2], s[2] + 2, s[2] + 4] : [s[1], s[2]]) p[q][2] = .1; });
      f.p = bad >= 3 ? null : bad ? p : f.p; if (!f.p) f.w = null; f.x = 1; }
    if (f.p) l = f; });
}
// Une vidéo au ralenti sans l'information dans le fichier : un coureur fait 3,5 à 5 pas par seconde. S'il en fait moins de 1,5, l'image est ralentie : on trouve de combien.
// sure : répond seulement « oui, il court à vitesse réelle dans ce fichier » (sinon false).
function anaSlow(P, sure) {
  const F = P.F.filter(f => f.p && !f.i); if (F.length < 8) return sure ? false : 1; const leg = anMed(F.map(f => Math.max(anDist(f.p[23], f.p[27]), anDist(f.p[24], f.p[28])))), hx = f => (f.p[23][0] + f.p[24][0]) / 2, dt = F.at(-1).t - F[0].t, dx = Math.abs(hx(F.at(-1)) - hx(F[0])) / leg; if (!(dt > 0) || dx < 2) return sure ? false : 1;
  // Les pieds se croisent une fois par pas (l'écart, sans signe : une gauche et une droite échangées ne changent rien). Un creux ne compte qu'entre deux vrais écarts.
  const s = F.map(f => Math.abs(f.p[27][0] - f.p[28][0]) / leg), X = []; let m = null, up = false; F.forEach((f, i) => { if (s[i] > .75) { if (m && up) X.push(m[1]); m = null; up = true; } else if (s[i] < .3 && (!m || s[i] < m[0])) m = [s[i], f.t]; });
  const v = dx / dt, r = X.length > 1 ? (X.length - 1) / (X.at(-1) - X[0]) : 0; if (sure) return r > 2.9 && v > 3.4;   // v : en longueurs de jambe par seconde (un sprint : 5 à 12)
  if (r ? r > 2.9 && v > 3.4 : v > 4.6) return 1; const e = k => (r ? 1.2 * Math.abs(Math.log(r * k / 4.3)) : 0) + Math.abs(Math.log(v * k / 9)), k = [1, 2, 4, 8].sort((a, b) => e(a) - e(b))[0]; return k;
}
/* v264 : une seule personne, du début à la fin. Avant, plus on la perdait longtemps, plus on cherchait loin, et on finissait sur un coach ou un passant.
   Maintenant un corps ne compte que s'il est bien le sien, sur quatre signes qui ne dépendent pas de la pose :
   · sa taille (tronc + cuisse + jambe) : quelqu'un de plus près ou de plus loin n'a pas la même ;
   · la ligne de ses pieds au sol : son couloir ;
   · sa tenue ;
   · son chemin : il avance toujours dans le même sens, à peu près à sa vitesse.
   Sinon : personne. Quand il est caché ou sorti du champ, il n'y a pas de bonhomme. */
const lockK = p => anDist(anMid(p[11], p[12]), anMid(p[23], p[24])) + Math.max(anDist(p[23], p[25]), anDist(p[24], p[26])) + Math.max(anDist(p[25], p[27]), anDist(p[26], p[28]));
const lockC = p => [(p[11][0] + p[12][0] + p[23][0] + p[24][0]) / 4, (p[11][1] + p[12][1] + p[23][1] + p[24][1]) / 4];   // le milieu du tronc : les bras et les jambes ne le font pas bouger
const lineOf = Q => { const mt = anMean(Q.map(q => q[0])), mx = anMean(Q.map(q => q[1])); let u = 0, w = 0; for (const q of Q) { u += (q[0] - mt) * (q[1] - mx); w += (q[0] - mt) ** 2; } return w ? u / w : 0; };   // la vitesse : la pente de tous les points récents
function anaLock(B, T, W, i0, seed, mid, o) {
  const n = B.length, M = {k: lockK(seed.p), h: seed.b.h, lo: .72, hi: 1.38, line: null, D: 0, v: 0, c: .45}, kOf = x => x.k ??= lockK(x.p), cOf = x => x.c ??= lockC(x.p);
  const dev = x => M.line ? (x.b.foot - M.line(x.b.cx)) / M.h : 0, col = x => mid && x.g ? sigD(mid, x.g) : null;
  // Touché, et son trajet est connu : un corps loin de ce trajet n'est jamais lui.
  const loin = (x, i) => { if (!o.pick || !o.z || x === seed) return false; const e = Math.abs(x.b.cx - o.z(T[i])); return e > .75 * o.hh || (o.AU || []).some(g => { const u = g(T[i]); return u != null && Math.abs(x.b.cx - u) + .1 * o.hh < e; }); };
  const same = x => { const q = kOf(x) / M.k, d = dev(x), c = col(x); return q > M.lo && q < M.hi && d < .1 && d > -.24 && !(c != null && c > M.c); };
  let slow = o.slow || 1;
  const go = () => { const out = Array(n).fill(null); out[i0] = seed;
    for (const dir of [1, -1]) { let last = seed, tl = T[i0], Q = [[tl, cOf(seed)[0]]]; const D = M.D * dir;
      for (let i = i0 + dir; i >= 0 && i < n; i += dir) { const dt = Math.abs(T[i] - tl); let a = 0; while (a < Q.length - 8 && Math.abs(Q.at(-1)[0] - Q[a][0]) > .15 * slow) a++; if (a) Q = Q.slice(a);
        const v = Q.length > 5 ? dir * lineOf(Q) : 0, lc = cOf(last), px = lc[0] + v * dt;
        // Sorti du champ, ou perdu depuis plus de deux longueurs de corps : c'est fini de ce côté.
        if (px < -.1 * M.h || px > W + .1 * M.h || Math.abs(px - lc[0]) > 2.6 * M.h || dt > 2.5 * slow) break;
        let pick = null, pc = 1e9; for (const x of B[i]) { if (!same(x) || loin(x, i)) continue; const xc = cOf(x), dx = xc[0] - lc[0]; if (Math.abs(xc[1] - lc[1]) > (.2 + Math.min(.25, dt)) * M.h) continue;
          if (o.fix && D) { const u = dx * D; if (u < -.22 * M.h || u > .3 * M.h + (1.5 * Math.abs(v) + 1.2 * M.h / slow) * dt) continue; if (Q.length > 5 && Math.abs(dx - v * dt) > .2 * M.h + (.3 * Math.abs(v) + .8 * M.h / slow) * dt) continue; if (dt > .1 * slow && Math.abs(v) > .4 * M.v && u < .3 * Math.abs(v) * dt) continue; }
          else if (Math.abs(dx - v * dt) > (.35 + .6 * Math.min(1, 2 * dt / slow)) * M.h) continue;
          const c = Math.abs(dx - v * dt) / M.h + 1.5 * Math.abs(Math.log(kOf(x) / M.k)) + 1.5 * (col(x) ?? .2) + Math.max(0, Math.abs(dev(x)) - .08); if (c < pc) { pc = c; pick = x; } }
        if (pick) { out[i] = pick; last = pick; Q.push([T[i], cOf(pick)[0]]); tl = T[i]; } } }
    return out; };
  let out = go();
  // Son modèle, appris seulement pendant qu'il court (quelqu'un d'immobile n'y entre pas), puis on recommence avec lui.
  const learn = () => { const L = out.map((x, i) => x && [i, x]).filter(Boolean); if (L.length < 8) return false; const w = Math.max(2, L.filter(q => Math.abs(T[q[0]] - T[L[0][0]]) < .1 * slow).length), V = L.map((q, j) => { const a = L[Math.max(0, j - w)], b = L[Math.min(L.length - 1, j + w)]; return (cOf(b[1])[0] - cOf(a[1])[0]) / Math.max(1e-3, T[b[0]] - T[a[0]]); });
    const vm = V.map(Math.abs).sort((a, b) => a - b)[Math.floor(V.length * .8)], S = L.filter((q, j) => Math.abs(V[j]) > .45 * vm).map(q => q[1]); if (S.length < 6) return false;
    const X = S.map(x => x.b.cx), sp = Math.max(...X) - Math.min(...X); { const G = S.map(x => x.g).filter(Boolean); if (G.length > 5) { mid = sigMid(G.filter((_, j) => j % Math.ceil(G.length / 40) === 0)); M.c = clamp(spdPct(S.map(col).filter(c => c != null), .85) + .15, .45, .7); } }   // sa tenue, sur toute sa course : le décor derrière lui la brouille d'une image à l'autre
    M.k = anMed(S.map(kOf)); M.h = anMed(S.map(x => x.b.h)); if (sp < 1.2 * M.h) return false; M.lo = .8; M.hi = 1.24; M.v = vm; slow = Math.max(slow, clamp(4.5 * M.h / vm, 1, 10));   // le ralenti, même quand le fichier ne le dit pas : un coureur fait 4 à 6 fois sa taille par seconde
    if (o.fix) { M.D = Math.sign(anMed(V.filter(v => Math.abs(v) > .45 * vm))); const mx = anMean(X), my = anMean(S.map(x => x.b.foot)), sx = X.reduce((a, x) => a + (x - mx) ** 2, 0), m = sp > 2 * M.h ? clamp(S.reduce((a, x) => a + (x.b.cx - mx) * (x.b.foot - my), 0) / sx, -.12, .12) : 0, R = S.map(x => x.b.foot - my - m * (x.b.cx - mx)).sort((a, b) => a - b), q = R[Math.floor(R.length * .7)]; M.line = x => my + q + m * (x - mx); }
    return true; };
  /* Le trajet entier d'un coup : parmi tous les corps qui sont bien le sien, la plus longue suite qui avance à une allure possible. Un croisement ne casse plus la suite :
     les images mêlées sont sautées, et on le reprend de l'autre côté seulement s'il est là où sa vitesse le met. */
  const vAt = P => { const L = []; let a = 0, b = 0; for (const q of P) { while (P[a][0] < q[0] - .2 * slow) a++; while (b < P.length && P[b][0] <= q[0] + .2 * slow) b++; L.push([q[0], b - a > 5 ? lineOf(P.slice(a, b)) : null]); } return t => { let q = null, d = 1e9; for (const x of L) if (x[1] != null && Math.abs(x[0] - t) < d) { d = Math.abs(x[0] - t); q = x[1]; } return q; }; };
  const best = va => { const N = [], G = .5 * slow; for (let i = 0; i < n; i++) for (const x of B[i]) { if (o.pick && i === i0 && x !== seed) continue; if (x !== seed && (!same(x) || loin(x, i))) continue; N.push({i, t: T[i], x, c: cOf(x), s: Math.max(.15, 1 - 1.2 * Math.abs(Math.log(kOf(x) / M.k)) - (col(x) ?? .2) - 1.5 * Math.max(0, Math.abs(dev(x)) - .05)) + (o.z && Math.abs(x.b.cx - o.z(T[i])) < .5 * M.h ? .5 : 0) + (o.pick && x === seed ? 1e3 : 0), v: va ? va(T[i]) : null, p: null}); }
    let end = null; N.forEach((b, q) => { b.S = b.s; for (let z = q - 1, m = 0; z >= 0 && m < 90; z--) { const a = N[z]; if (a.i === b.i) continue; m++; const dt = b.t - a.t; if (dt > G) break; if (Math.abs(b.c[1] - a.c[1]) > (.2 + Math.min(.25, dt)) * M.h) continue; const dx = b.c[0] - a.c[0], u = dx * M.D; if (u < -.14 * M.h || u > .14 * M.h + 1.5 * M.v * dt) continue;
        const v = a.v != null && b.v != null ? (a.v + b.v) / 2 : null, e = v == null ? 0 : Math.abs(dx - v * dt); if (v != null && e > (.14 + .3 * dt / slow) * M.h + .25 * Math.abs(v) * dt) continue; const S = a.S + b.s - .6 * Math.max(0, e / M.h - .08); if (S > b.S) { b.S = S; b.p = a; } } if (!end || b.S > end.S) end = b; });
    const R = Array(n).fill(null); for (let q = end; q; q = q.p) R[q.i] = q.x; return R; };
  if (learn()) { out = go(); learn(); if (o.fix && M.D) for (let e = 0; e < 3; e++) { const P = out.map((x, i) => x && [T[i], cOf(x)[0]]).filter(Boolean); out = best(e && P.length > 8 ? vAt(P) : null); if (e < 2) learn(); } }
  // Entre deux images sûres très proches, un seul corps, exactement là où il doit être : c'est lui, même si le flou ou le décor change un peu sa taille ou sa tenue.
  if (M.line) { const I = out.map((x, i) => x ? i : -1).filter(i => i >= 0); I.slice(1).forEach((z, j) => { const y = I[j], A = cOf(out[y]), Z = cOf(out[z]), dt = T[z] - T[y]; if (z - y < 2 || dt > .14 * slow) return;
    for (let i = y + 1; i < z; i++) { const u = (T[i] - T[y]) / dt, px = A[0] + (Z[0] - A[0]) * u, py = A[1] + (Z[1] - A[1]) * u, d = x => Math.hypot(cOf(x)[0] - px, cOf(x)[1] - py) / M.h, L = B[i].filter(x => d(x) < .6), q = L.length === 1 ? kOf(L[0]) / M.k : 0; if (q > .7 && q < 1.4 && d(L[0]) < .15) out[i] = L[0]; } }); }
  const res = out.map(x => x && x.p); res.lock = {same: (p, g) => { const b = anBox(p); return !!b && same({p, b, g}); }, loin: (p, i) => { const b = anBox(p); return !b || loin({p, b}, i); }, M, slow}; return res;
}
function anaPick(C, W, H, seedBox, course, SG, ref, gm = 10, o = null) {
  const B = C.map((L, i) => L.map((p, j) => ({p, b: anBox(p), g: SG?.[i]?.[j] || null})).filter(x => x.b)), n = B.length, out = Array(n).fill(null);
  // v237 : à la course, l'athlète est celui qui traverse l'image, pas un coach ou un spectateur, même plus visible que lui.
  // v264 : le trajet repéré par le mouvement sert de guide : bon endroit, bonne taille.
  const near = q => !o?.z || (Math.abs(q[1].b.cx - o.z(o.T[q[0]])) < .6 * o.hh && q[1].b.h > .55 * o.hh && q[1].b.h < 1.6 * o.hh);
  const mover = () => { const Tk = [];
    B.forEach((L, i) => { const free = new Set(L); for (const t of Tk) { const g = i - t.i; if (g > gm || !free.size) continue; let p = null, pd = Math.max(.45 * t.l.h, 40) * (1 + (g - 1) * 5 / gm);
        for (const x of free) { const d = Math.hypot(x.b.cx - t.l.cx - t.vx * g, x.b.cy - t.l.cy), z = x.b.h / Math.max(1, t.l.h); if (d < pd && z > .5 && z < 2) { pd = d; p = x; } }
        if (p) { free.delete(p); t.vx = .5 * t.vx + .5 * (p.b.cx - t.l.cx) / g; t.l = p.b; t.i = i; t.L.push([i, p]); } }
      for (const x of free) Tk.push({i, l: x.b, vx: 0, L: [[i, x]]}); });
    // v252 : parmi ceux qui traversent, le plus près de la caméra (le plus grand, les pieds le plus bas), et celui qui porte sa tenue si on la connaît.
    let best = null, bs = -9; for (const t of Tk) { if (t.L.length < 5) continue; const X = t.L.map(q => q[1].b.cx), h = anMed(t.L.map(q => q[1].b.h)), on = t.L.filter(near).length / t.L.length, s = Math.abs(anMed(X.slice(-3)) - anMed(X.slice(0, 3))) / Math.max(1, h); if (s < 1.2) continue;
      const d = ref ? sigD(ref, sigMid(t.L.map(q => q[1].g))) : null, z = 2 * h / H + .8 * anMed(t.L.map(q => q[1].b.foot)) / H + .4 * Math.min(1, s / 3) + .3 * Math.min(1, t.L.length / 20) - (d == null ? 0 : 3 * d) - (on < .6 ? 3 : 0); if (z > bs) { bs = z; best = t; } }
    // Les autres personnes vues en même temps que lui ne sont jamais reprises à sa place (avant son entrée ou après sa sortie du champ).
    if (best && !o) { const on = new Set(best.L.map(q => q[0])); for (const t of Tk) if (t !== best && t.L.filter(q => on.has(q[0])).length >= 5) for (const [i, x] of t.L) B[i] = B[i].filter(z => z !== x); }
    return best; };
  // Le premier plan : grand et bas dans l'image ; on prend l'image où ce score est le plus haut comme point de départ.
  const fg = x => x.b.h / H + .5 * x.b.foot / H + .02 * x.b.n / 33;
  let i0 = -1, best = -1, seed = null;
  // Oscar a entouré la personne à analyser : on part d'elle (la plus grande part de son corps dans le cadre), image la plus proche.
  if (seedBox) { const ov = x => { const b = x.b; if (seedBox.px != null) return Math.max(0, 1 - Math.hypot((b.cx - seedBox.px) / Math.max(b.w, .4 * b.h), (b.cy - seedBox.py) / b.h)); const ix = Math.max(0, Math.min(b.cx + b.w / 2, seedBox.x1) - Math.max(b.cx - b.w / 2, seedBox.x0)), iy = Math.max(0, Math.min(b.cy + b.h / 2, seedBox.y1) - Math.max(b.cy - b.h / 2, seedBox.y0)); return ix * iy / Math.max(1, b.w * b.h); };
    // v264 : d'abord un corps bien sous le doigt, à quelques images près ; sinon un peu plus large. Jamais le voisin.
    for (const [m, e] of seedBox.px != null && course ? [[8, .55], [20, .3]] : [[20, .3]]) for (let d = 0; d <= m && !seed; d++) for (const i of [seedBox.i - d, seedBox.i + d]) { if (i < 0 || i >= n || seed) continue; const c = B[i].map(x => [x, ov(x)]).filter(z => z[1] > e && near([i, z[0]])).sort((a, b) => b[1] - a[1])[0]; if (c) { seed = c[0]; i0 = i; } } 
    if (!seed && course && o && !o.z && seedBox.px != null) return out; }
  // v264 : le trajet est déjà connu (repérage par le mouvement) : on part d'un corps qui est dessus, de la taille la plus courante sur ce trajet.
  if (!seed && course && o?.z) { const L = B.flatMap((b, i) => b.map(x => [i, x])).filter(near).map(q => [q[0], q[1], lockK(q[1].p)]); if (L.length > 7) { const km = anMed(L.map(q => q[2])), e = q => Math.abs(Math.log(q[2] / km)) + .5 * Math.abs(q[1].b.cx - o.z(o.T[q[0]])) / o.hh, q = L.reduce((m, x) => e(x) < e(m) ? x : m); i0 = q[0]; seed = q[1]; } }
  if (!seed && course) { const t = mover(); if (t) { // v264 : on part d'un moment où il court vraiment, en ligne droite : la suite peut avoir sauté un instant sur quelqu'un d'immobile à côté de lui.
    const X = t.L.map(q => lockC(q[1].p)[0]), I = t.L.map(q => q[0]), hm = anMed(t.L.map(q => q[1].b.h)), N = X.length;
    const sp = X.map((x, j) => { let b = j; while (b < N - 1 && Math.abs(X[b] - x) < .7 * hm) b++; if (b - j < 3 || Math.abs(X[b] - x) < .7 * hm) return 0; const v = (X[b] - x) / (I[b] - I[j]); for (let k = j; k < b; k++) if (Math.abs(X[k] - x - v * (I[k] - I[j])) > .16 * hm) return 0; return Math.abs(v); }), vs = sp.filter(v => v).sort((a, b) => a - b), R0 = t.L.filter((q, j) => vs.length && sp[j] > .6 * vs[vs.length >> 1]), R1 = R0.filter(near), R = R1.length ? R1 : R0, km = anMed((R.length ? R : t.L).map(q => lockK(q[1].p)));
    const off = x => Math.abs(Math.log(lockK(x[1].p) / km)), q = (R.length ? R : t.L).reduce((a, x) => (o ? off(x) < off(a) : fg(x[1]) > fg(a[1])) ? x : a); i0 = q[0]; seed = q[1]; } }
  if (!seed) { B.forEach((L, i) => L.forEach(x => { const s = fg(x) - (ref ? 1.5 * (sigD(ref, x.g) ?? .3) : 0); if (s > best) { best = s; i0 = i; } })); if (i0 < 0) return out; seed = B[i0].reduce((a, x) => { const q = y => fg(y) - (ref ? 1.5 * (sigD(ref, y.g) ?? .3) : 0); return q(x) > q(a) ? x : a; }); }
  out[i0] = seed.p; let me = [seed.g, ref].filter(Boolean), mid = sigMid(me); const gap0 = x => mid && x.g ? sigD(mid, x.g) : null;
  if (course && o) return anaLock(B, o.T, W, i0, seed, mid, o);
  const run = dir => { let last = seed.b, vx = 0, vy = 0, gap = 0;
    for (let i = i0 + dir; i >= 0 && i < n; i += dir) {
      // v252 : sorti du cadre (il touchait le bord en allant vers lui) : c'est fini, on ne prend personne d'autre à sa place.
      if (course && gap) { const e = .02 * W, r = vx > 0 ? last.cx + last.w / 2 > W - e : vx < 0 && last.cx - last.w / 2 < e, x = last.cx + vx * (gap + 1); if (r && Math.abs(vx) > .004 * last.h || x < -.1 * W || x > 1.1 * W) break; }
      const px = last.cx + vx * (gap + 1), py = last.cy + vy * (gap + 1), lim = Math.max(.35 * last.h, 40) * (1 + gap * .5);
      let pick = null, pd = 1e9;
      for (const x of B[i]) { const d = Math.hypot(x.b.cx - px, x.b.cy - py), sz = x.b.h / Math.max(1, last.h); const c = course || B[i].length > 1 ? gap0(x) : null, q = d * (1 + 2.5 * (c ?? .15)); if (d < lim && sz > .6 && sz < 1.6 && q < pd && !(course && c > .5 && B[i].length > 1)) { pd = q; pick = x; } }
      // Personne perdue longtemps (sortie puis retour dans le champ) : on la reprend si c'est de nouveau la plus au premier plan.
      if (course) { if (!pick && gap > 2 && gap < 45) for (const x of B[i]) { const c = gap0(x), z = x.b.h / Math.max(1, last.h); if (c != null && c < .22 && z > .75 && z < 1.35 && Math.abs(x.b.cx - px) < 1.2 * last.h + .5 * Math.abs(vx) * gap && (!pick || c < gap0(pick))) pick = x; } }
      else if (!pick && gap > 8 && B[i].length) { const c = B[i].reduce((a, x) => fg(x) > fg(a) ? x : a); if (c.b.h > .7 * seed.b.h) pick = c; }
      if (pick) { if (!gap) { vx = .6 * vx + .4 * (pick.b.cx - last.cx); vy = .6 * vy + .4 * (pick.b.cy - last.cy); } else { vx = (pick.b.cx - last.cx) / (gap + 1); vy = 0; }
        last = pick.b; gap = 0; out[i] = pick.p; if (pick.g && me.length < 40 && B[i].length < 2) { me.push(pick.g); if (me.length % 5 === 0) mid = sigMid(me); } } else gap++; } };
  run(1); run(-1);
  return out;
}
/* v237 : filmé à 8-15 m (ce que l'appli conseille), le coureur ne fait que 10 à 15 % de la largeur. Le modèle cherche les corps dans une image
   réduite à 224 points : il ne le voit pas. On repère donc d'abord ce qui bouge (3 images de suite, caméra posée), puis on ne montre au
   modèle qu'un carré autour du coureur. Renvoie t => {x, y, s} en points de la vidéo (null : personne à cet instant), ou null si la
   caméra bouge ou si la personne est déjà grande dans l'image. */
// Ce qui bouge sur une image, comparée à celle d'avant et à celle d'après : une tache par personne.
function mvBlobs(c, p, q, w, h, lim = 30) {
  const df = (u, v, o) => Math.max(Math.abs(u[o] - v[o]), Math.abs(u[o + 1] - v[o + 1]), Math.abs(u[o + 2] - v[o + 2])), col = new Uint16Array(w), top = new Int16Array(w).fill(h), bot = new Int16Array(w).fill(-1), L = []; let tot = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4; if (df(c, p, o) > lim && df(c, q, o) > lim) { col[x]++; tot++; if (y < top[x]) top[x] = y; if (y > bot[x]) bot[x] = y; } }
  for (let x = 0; x < w; x++) if (col[x] > 1) { let e = x, gap = 0, N = 0, y0 = h, y1 = -1; while (e < w && gap < 5) { if (col[e] > 1) { gap = 0; N += col[e]; y0 = Math.min(y0, top[e]); y1 = Math.max(y1, bot[e]); } else gap++; e++; } const x1 = e - gap; if (N >= 14 && y1 - y0 >= 6) L.push({x0: x, x1, y0, y1, N, cx: (x + x1) / 2}); x = e; }
  return {L, shake: tot > .16 * w * h};
}
// v265 : le modèle voit parfois deux fois le même corps (épaules et hanches au même endroit). Compté comme « quelqu'un d'autre », ce double faisait jeter
// la moitié des images d'un ralenti : le bonhomme était alors inventé entre deux, à côté du corps.
const anaTwin = (p, q) => { const b = anBox(p), c = b?.h || 1; return anDist(anMid(p[23], p[24]), anMid(q[23], q[24])) < .16 * c && anDist(anMid(p[11], p[12]), anMid(q[11], q[12])) < .16 * c; };
async function anaZoom(el, a, b, slow, W, H, pick, onp) {
  const w = 320, k = w / W, h = Math.max(8, Math.round(H * k)), cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d', {willReadFrequently: true}), n = Math.min(90, Math.max(10, Math.round((b - a) / slow / .05), slow > 1 ? Math.min(30, Math.round((b - a) / .1)) : 0)), st = (b - a) / n, G = [];
  for (let i = 0; i <= n; i++) { await anSeek(el, Math.min(a + i * st, (el.duration || b) - .001)); let D = null; const P = G.at(-1);
    // v264 : quand l'appareil est chargé, il rend parfois encore l'image d'avant (exactement la même) : on lui laisse un instant.
    for (let r = 0; r < 3; r++) { if (r) await new Promise(ok => setTimeout(ok, 30)); g.drawImage(el, 0, 0, w, h); D = g.getImageData(0, 0, w, h).data; if (!P) break; let q = 0; while (q < D.length && D[q] === P[q]) q += 41; if (q < D.length) break; }
    G.push(D); onp?.(i / n); }
  const S = []; let shake = 0; for (let i = 0; i <= n; i++) { const M = mvBlobs(G[i], G[i ? i - 1 : 1], G[i < n ? i + 1 : n - 1], w, h); if (M.shake) shake++; S.push(M.L); }
  ANA.pan = shake > .3 * n; if (ANA.pan) return null;
  return anaRoute(S, {n, st, a, w, h, k, W, H, pick});
}
// Le voisin est poussé hors du carré montré au modèle : il ne dessine souvent qu'un corps, et ce serait lui.
const mvOff = (AU, t, x0, hh) => { let dx = 0; for (const g of AU || []) { const x = g(t), e = x == null ? 9 : (x - x0) / hh; if (Math.abs(e) > .3 && Math.abs(e) < 1.25) dx = -Math.sign(e) * Math.min(.6, 1.25 - Math.abs(e)) * hh; } return dx; };
function anaRoute(S, {n, st, a, w, h, k, W, H, pick}) {
  // Le coureur : la plus grande tache qui bouge (ou celle que tu as touchée), suivie vers l'avant et vers l'arrière.
  let i0 = -1, best = null; if (pick) { const j = clamp(Math.round((pick.t - a) / st), 0, n); let m = .13 * w; for (let i = Math.max(0, j - 4); i <= Math.min(n, j + 4); i++) for (const c of S[i]) { if (c.y1 - c.y0 < 12) continue; const q = Math.abs(c.cx - pick.x * w) * (c.x0 <= pick.x * w && c.x1 >= pick.x * w ? .5 : 1) + .02 * w * Math.abs(i - j); if (q < m) { m = q; best = c; i0 = i; } } }   // v264 : la tache la plus proche du doigt, à quelques images près : à l'instant touché, il peut se confondre avec le décor, et on prenait son voisin.
  const trace = (i0, best) => { const path = Array(n + 1).fill(null); path[i0] = best;
    // v264 : il garde son sens et sa vitesse. Deux taches collées (il croise quelqu'un) : on garde le bord vers lequel il va, et cette tache n'apprend rien.
    const bh = best.y1 - best.y0, bw = clamp(best.x1 - best.x0, .45 * bh, .8 * bh);
    for (const d of [1, -1]) { let l = best, gap = 0, Q = [[i0, best.cx]], NN = [best.N], E = null; for (let i = i0 + d; i >= 0 && i <= n; i += d) { const U = Q.slice(-8), ui = anMean(U.map(q => q[0])), ux = anMean(U.map(q => q[1])), vx = U.length > 1 ? d * U.reduce((s, q) => s + (q[0] - ui) * (q[1] - ux), 0) / U.reduce((s, q) => s + (q[0] - ui) ** 2, 0) : 0, nn = anMed(NN.slice(-9)), px = l.cx + vx * (gap + 1), run = Q.length > 3 && Math.abs(vx) > .05 * bh, lim = Math.min(Math.max(14, 1.6 * bh, .12 * w), Math.max(14, (run ? .75 : 1.3) * bh) * (1 + gap * (run ? .12 : .4))); let c = null, cd = lim;
      for (const x of S[i]) { const wide = x.x1 - x.x0 > 1.25 * bh, cx = wide && run ? clamp(px, x.x0 + .4 * bw, x.x1 - .4 * bw) : x.cx; if (run && (cx - l.cx) * Math.sign(vx) < -.15 * bh) continue; const D = Math.abs(cx - px) - .15 * Math.min(40, x.N ** .5) + (x.y1 - x.y0 < .4 * bh ? .3 * bh : 0) + .9 * bh * Math.max(0, 1 - x.N / (.5 * nn)); if (D < cd) { cd = D; c = {...x, cx, wide}; } }
      // Collés depuis plus d'une longueur de corps : ce n'est pas un croisement, ils courent ensemble. On suit alors son bord à lui (sans savoir : celui de devant), et on réapprend sa vitesse.
      let two = false; if (c && c.wide && run) { E ??= {x: c.cx, s: i === i0 + d || l.x1 - l.x0 > 1.25 * bh ? (vx * d > 0 ? 1 : 0) : Math.abs(c.x0 + .5 * bw - l.cx) <= Math.abs(c.x1 - .5 * bw - l.cx) ? 0 : 1}; if (Math.abs(c.cx - E.x) > 1.3 * bh) { two = true; c.cx = E.s ? c.x1 - .5 * bw : c.x0 + .5 * bw; } } else if (c) E = null;
      if (c) { l = c; if (two) Q.push([i, c.cx]); if (!c.wide || !run) { Q.push([i, c.cx]); NN.push(c.N); } gap = 0; path[i] = c; } else if (++gap > 6) break; if (run && (vx > 0 ? l.x1 >= w - 2 && Math.max(px, l.cx) > w - .5 * bh : l.x0 <= 1 && Math.min(px, l.cx) < .5 * bh)) break; } } 
    return path; };
  // Sorti de l'image du côté où il va : la suite n'est plus lui. Pareil avant son entrée.
  const cut = path => { const J = path.map((c, i) => c ? i : -1).filter(i => i >= 0); if (J.length < 2) return path; const D = Math.sign(path[J.at(-1)].cx - path[J[0]].cx), bh = anMed(J.map(i => path[i].y1 - path[i].y0)), at0 = c => c.x0 <= 1 && c.cx < .6 * bh, at1 = c => c.x1 >= w - 2 && c.cx > w - .6 * bh;
    const far = Math.max(...J.map(i => path[i].cx)) - Math.min(...J.map(i => path[i].cx)) > 2 * bh, mi = J.reduce((m, i) => D * path[i].cx > D * path[m].cx ? i : m, J[0]), ma = J.reduce((m, i) => D * path[i].cx < D * path[m].cx ? i : m, J[0]);
    if (D && far) path.forEach((c, i) => { if (c && ((i > mi && (D < 0 ? at0 : at1)(path[mi])) || (i < ma && (D < 0 ? at1 : at0)(path[ma])))) path[i] = null; }); return path; };
  let path = null, AU = [];
  // v264 : on essaie plusieurs personnes et on garde celle qui traverse l'image. Avant : la plus grosse tache, même un passant tout près de la caméra.
  { const seen = new Set(), Z = S.flatMap((L, i) => L.map(c => [i, c])).sort((p, q) => q[1].N - p[1].N), R = []; if (best) Z.unshift([i0, best]); let tr = 0; for (const [i, c] of Z) { if (tr > 11 || seen.has(c)) continue; tr++; const q = cut(trace(i, c)), J = q.filter(Boolean); S.forEach((L, k) => { if (q[k]) for (const x of L) if (x.x0 === q[k].x0 && x.y0 === q[k].y0) seen.add(x); }); if (J.length < 4) continue; const X = J.map(x => x.cx), bh = anMed(J.map(x => x.y1 - x.y0)), go = Math.max(0, Math.abs(X.at(-1) - X[0]) - X.slice(1).reduce((s, x, j) => s + Math.max(0, Math.abs(x - X[j]) - 1.1 * bh), 0)), sc = Math.min(7, go / bh) * bh ** .6 * Math.min(1, J.length / 8); R.push({q, c, i, sc, bh, D: Math.sign(X.at(-1) - X[0])}); }
    // Deux qui courent ensemble dans le même sens : celui de devant. (Pour un autre : le toucher.)
    let m = R.reduce((x, y) => !x || y.sc > x.sc ? y : x, null); if (m) { const m0 = m; let lead = .35 * m0.bh; for (const y of R) { if (y === m0 || y.D !== m0.D || y.sc < .7 * m0.sc) continue; const L = y.q.map((x, k) => x && m0.q[k] ? (x.cx - m0.q[k].cx) * m0.D : null).filter(x => x != null); if (L.length > 7 && Math.max(...L) > 1.2 * m0.bh && anMean(L) > lead) { lead = anMean(L); m = y; } } }
    // Touché : le trajet qui passe sous le doigt à cet instant (sa ligne droite sur une seconde et demie, une tache isolée peut tromper). Personne dessous : aucun trajet.
    if (pick) { const j = clamp((pick.t - a) / st, 0, n), f = pick.x * w; m = null; let mc = 1.1; for (const y of R) { const I = y.q.map((x, k) => x ? k : -1).filter(k => k >= 0), e = clamp(j, I[0], I.at(-1)), L = I.filter(k => Math.abs(k - e) < 7).map(k => [k, y.q[k].cx]); if (!L.length || j > I.at(-1) + 3) continue; const x = L.length > 3 ? anMean(L.map(q => q[1])) + lineOf(L) * (e - anMean(L.map(q => q[0]))) : L[0][1], q = Math.abs(x - f) / y.bh - .06 * Math.min(5, y.sc / y.bh ** .6); if (q < mc) { mc = q; m = y; } } if (!m && best) m = {q: cut(trace(i0, best)), c: best, i: i0}; }
    if (m) { path = m.q; best = m.c; i0 = m.i; }
    // Touché : le trajet des autres, pour ne jamais prendre un voisin (ceux qui se confondent avec le sien ne comptent pas).
    if (pick && m) AU = R.filter(y => { if (y.q === m.q || y.sc < .25 * m.sc) return false; const L = y.q.map((x, k) => x && m.q[k] ? Math.abs(x.cx - m.q[k].cx) / y.bh : null).filter(x => x != null); return L.length > 5 && L.filter(x => x > .4).length > .25 * L.length; }).map(y => { const J = y.q.map((x, i) => x ? [a + i * st, x.cx / k] : null).filter(Boolean); return t => { if (t < J[0][0] - st || t > J.at(-1)[0] + st) return null; let j = 0; while (j < J.length - 1 && J[j + 1][0] < t) j++; const u = J[j], z = J[Math.min(J.length - 1, j + 1)]; return u[1] + (z[1] - u[1]) * (z[0] > u[0] ? clamp((t - u[0]) / (z[0] - u[0]), 0, 1) : 0); }; }); }
  if (!path) return null;
  const I = path.map((c, i) => c ? i : -1).filter(i => i >= 0); if (I.length < 4) return null;
  const hs = I.map(i => path[i].y1 - path[i].y0).sort((p, q) => p - q), hh = hs[Math.floor(hs.length * .8)] / k, X = I.map(i => path[i].cx);
  if (hh / Math.max(W, H) > .3 || Math.max(...X) - Math.min(...X) < .8 * hh * k) return null;
  // Le centre du carré : lissé, entre deux images de repérage. Avant le premier mouvement (position « prêt ») et après le dernier, il reste en place.
  const s = Math.max(120, 2.1 * hh), P = I.map((i, q) => { const m = f => anMed([I[q - 1], i, I[q + 1]].filter(j => j != null).map(j => f(path[j]))); return {t: a + i * st, x: m(c => c.cx) / k, y: (m(c => c.y1) / k) - .5 * hh, edge: path[i].x0 <= 1 || path[i].x1 >= w - 2}; });
  // v252 : les instants où un autre corps qui bouge le touche ou le croise (une tache voisine, ou deux taches qui n'en font plus qu'une).
  const wd = I.map(i => path[i].x1 - path[i].x0).sort((p, q) => p - q), w9 = wd[Math.floor(wd.length * .6)], nm = anMed(I.map(i => path[i].N)), cr = path.map((c, i) => !!c && (c.x1 - c.x0 > 1.75 * w9 || S[i].some(o => o !== c && o.N > .3 * nm && o.y1 - o.y0 > .4 * hh * k && Math.max(o.x0 - c.x1, c.x0 - o.x1) < .35 * hh * k)));
  // v265 : un maillot sombre sur un fond sombre coupe le corps en morceaux, et sa jambe passait pour un voisin. Quelqu'un qui croise s'éloigne vite ;
  // un morceau de lui reste collé à lui presque tout le long, sans jamais s'écarter.
  { const N = I.filter(i => cr[i]).length, off = I.flatMap(i => S[i].filter(o => o !== path[i] && o.N > .3 * nm && o.y1 - o.y0 > .4 * hh * k && Math.abs(o.cx - path[i].cx) < 2.5 * hh * k).map(o => Math.abs(o.cx - path[i].cx) / (hh * k))); if (N > .6 * I.length && off.filter(x => x > .85).length < .1 * I.length) cr.fill(false); }
  const cross = t => { const i = (t - a) / st; return !!(cr[Math.floor(i)] || cr[Math.ceil(i)]); };
  const at = t => { let q = null; if (t <= P[0].t) { if (P[0].edge && P[0].t - t > 1.5 * st) return null; q = P[0]; } else if (t >= P.at(-1).t) { if (P.at(-1).edge && t - P.at(-1).t > 1.5 * st) return null; q = P.at(-1); }
    else { let j = 1; while (P[j].t < t) j++; const u = P[j - 1], z = P[j], f = (t - u.t) / (z.t - u.t || 1); q = {x: u.x + (z.x - u.x) * f, y: u.y + (z.y - u.y) * f}; }
    const dx = mvOff(AU, t, q.x, hh);
    return {x: q.x + dx - s / 2, y: q.y - s / 2, s}; };
  at.cross = cross; at.P = P; at.hh = hh; at.AU = AU; return at;
}
async function anaPose(id, onp) {
  const v = vids().find(x => x.id === id), blob = await vdbGet(id); if (!v || !blob) throw new Error('La vidéo n\'est pas sur cet appareil.');
  let lm = await (typeof rcPoseMany === 'function' ? rcPoseMany() : rcPoseHeavy()); if (!lm) throw new Error('Le bonhomme ne se charge pas (connexion ?).');
  // v265 : une image à la fois, sans mémoire. Le modèle « vidéo » gardait la fin de la vidéo d'avant : la même course, analysée après une autre, changeait un peu.
  const lmM = vKind(v) === 'run' ? await rcPoseStill(true) : null, seeM = (s, l) => lmM ? lmM.detect(s) : l.detectForVideo(s, ANA.ts);
  const el = anVidEl(blob), url = el.src;
  let W = 1, H = 1, T = [], C = [], SG = [], step = 0, step2 = 0, a = 0, b = 0, fps = 30, exact = 0, cross = null, road = null, lmS = null, dupN = 0, SK = []; const DUB = [];
  const choose = () => { const bx = v.box, at0 = t0 => T.reduce((bi, t, k) => Math.abs(t - t0) < Math.abs(T[bi] - t0) ? k : bi, 0), sb = bx ? {i: at0(bx.t), x0: bx.x0 * W, y0: bx.y0 * H, x1: bx.x1 * W, y1: bx.y1 * H} : v.pick ? {i: at0(v.pick.t), px: v.pick.x * W, py: v.pick.y * H} : null;
    // v264 : le trajet repéré ne sert de guide que s'il passe bien sous le doigt.
    const on = road && !(sb?.px != null && Math.abs(road(T[sb.i]) - sb.px) > .45 * road.hh);
    const C2 = C.map(L => L.map(x => x.p)); return {C2, S1: anaPick(C2, W, H, sb, vKind(v) === 'run', SG, v.sig || null, Math.max(10, Math.round(.15 * (+v.slow || 1) / step)), {T, slow: +v.slow || 1, fix: !ANA.pan, pick: !!sb, z: on ? road : null, hh: road?.hh, AU: on ? road.AU : null})}; };
  /* v264 : il manque des images entre son arrivée et sa sortie (il a croisé quelqu'un, le carré était parti ailleurs) : on y retourne, le carré posé là où il
     doit être d'après sa vitesse, et on ne garde que lui. */
  const anaAgain = async () => { const {S1} = choose(), L = S1.lock; if (!L || !L.M.D) return; const M = L.M, slow = L.slow, K = S1.map((p, k) => p ? k : -1).filter(k => k >= 0); if (K.length < 8) return;
    const l2 = await rcPoseMany(); if (!l2) return; const N = 640, c = document.createElement('canvas'), g = (c.width = c.height = N, c.getContext('2d')), pos = new Map(K.map(k => { const b = lockC(S1[k]); return [k, [T[k], b[0], b[1]]]; })); let left = 420;
    const look = async (k, x, y) => { left--; const s = Math.max(120, 1.9 * M.h), X = x - s / 2 + mvOff(road?.AU, T[k], x, M.h), Y = y - s / 2; await anSeek(el, Math.min(SK[k], (el.duration || 1e9) - .001)); g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.drawImage(el, X, Y, s, s, 0, 0, N, N); ANA.ts += 60; let r = null; try { r = seeM(c, l2); } catch (e) {}
      let ok = null; (r?.landmarks || []).forEach((p, j) => { const q = p.map(z => [+(X + z.x * s).toFixed(1), +(Y + z.y * s).toFixed(1), +(z.visibility ?? 1).toFixed(2)]), sg = anaSig(c, q, N / s, X, Y), b = lockC(q); if (!L.same(q, sg) || L.loin(q, k) || Math.abs(b[0] - x) > .5 * M.h) return; C[k].push({p: q, w: r.worldLandmarks?.[j]?.map(z => [+z.x.toFixed(4), +z.y.toFixed(4), +z.z.toFixed(4)]) || null}); SG[k][C[k].length - 1] = sg; if (!ok || Math.abs(b[0] - x) < Math.abs(ok[1] - x)) ok = [T[k], b[0], b[1]]; }); if (ok) pos.set(k, ok); return ok; };
    for (let j = 1; j < K.length && left > 0; j++) { let a = pos.get(K[j - 1]); const z = pos.get(K[j]); for (let k = K[j - 1] + 1; k < K[j] && left > 0; k++) if (!DUB[k]) { const u = (T[k] - a[0]) / (z[0] - a[0]), q = await look(k, a[1] + (z[1] - a[1]) * u, a[2] + (z[2] - a[2]) * u); if (q) a = q; } }
    for (const d of [1, -1]) { let k = d > 0 ? K.at(-1) : K[0], Q = (d > 0 ? K.slice(-60) : K.slice(0, 60).reverse()).map(q => pos.get(q)); for (k += d; k >= 0 && k < T.length && left > 0; k += d) { if (DUB[k]) continue; const e = Q.at(-1), R = Q.filter(q => Math.abs(q[0] - e[0]) < .2 * slow), vx = R.length > 4 ? lineOf(R) : 0, x = e[1] + vx * (T[k] - e[0]);
        if (Math.abs(vx) < .25 * M.v || x < .1 * M.h || x > W - .1 * M.h || Math.abs(x - e[1]) > 2.6 * M.h) break; const o = await look(k, x, e[2]); if (o) Q.push(o); } } };
  try {
  await new Promise((ok, ko) => { el.onloadeddata = ok; el.onerror = () => ko(new Error('Vidéo illisible')); setTimeout(ok, 6000); });
  const m = v.m || {}, D = el.duration || 0, mk = m.t0 != null && m.t1 > m.t0; a = mk ? Math.max(0, m.t0 - .3) : 0; b = mk ? Math.min(D, m.t1 + .3) : D;
  if (v.clip) { a = Math.max(a, v.clip[0]); b = Math.min(b, v.clip[1]); }
  fps = +v.fps || 30; step = Math.max(1 / fps, (b - a) / 1800); step2 = Math.max(2 * step, (v.clip ? b - a : D) / 700); W = el.videoWidth || 1; H = el.videoHeight || 1;
  ANA.pan = bx0(v); const zoom = vKind(v) === 'run' && !bx0(v) ? await anaZoom(el, a, b, +v.slow || 1, W, H, v.pick || null, q => onp?.(q * .1)).catch(() => null) : null, zN = 640, zc = zoom ? document.createElement('canvas') : null, zg = zc ? (zc.width = zc.height = zN, zc.getContext('2d')) : null;
  // v241 : l'heure exacte de chaque image si le fichier la donne ; chaque image est lue une seule fois, au milieu de son affichage (au bord, le navigateur peut montrer la précédente).
  // v256 : au ralenti, une vidéo peut avoir plus de 1800 images. On les lit alors TOUTES pendant ton passage (repéré juste au-dessus) et moins autour ; avant, on en sautait partout.
  const M0 = await vidMeta(blob).catch(() => ({})); let X = vidTimes(M0.pts, D, a, b, 1800);
  if (X?.e > 1 && zoom && !mk) { const q = .35 * (+v.slow || 1), a2 = Math.max(a, zoom.P[0].t - q), b2 = Math.min(b, zoom.P.at(-1).t + q); if (b2 - a2 < .9 * (b - a)) { a = a2; b = b2; X = vidTimes(M0.pts, D, a, b, 1800); } }
  if (X?.L.length > 5) { exact = 1; step = X.md; step2 = Math.max(2 * step, D / 700); const eps = Math.min(.002, .25 * step), far = v.clip ? [] : vidTimes(M0.pts, D, 0, D, 1e9).L; let last = -9;
    const side = f => { for (const [x, m] of far) if (f(x) && x - last >= step2 - 1e-4) { last = x; T.push(x + eps); SK.push(m); } };
    side(x => x < a - 1e-4); for (const [x, m] of X.L) { T.push(x + eps); SK.push(m); } last = b; side(x => x > b + 1e-4);
  } else {
    for (let t = v.clip ? a : 0; t < a - 1e-6; t += step2) T.push(t);
    for (let t = a; t <= b + 1e-6; t += step) T.push(t);
    for (let t = b + step2; t < (v.clip ? b : D) - 1e-3; t += step2) T.push(t);
    for (const t of T) SK.push(t + .4 / fps); T = T.map(t => t + Math.min(.002, .25 / fps));
  }
  // v252 : y a-t-il quelqu'un d'autre dans le carré ? On regarde 8 images. Si oui, le modèle qui voit plusieurs corps reste : sinon il pourrait ne dessiner que l'autre.
  cross = zoom?.cross || null; if (zoom?.P) { const Z = zoom.P; road = t => { let j = 0; while (j < Z.length - 1 && Z[j + 1].t < t) j++; const p = Z[j], q = Z[Math.min(Z.length - 1, j + 1)]; return p.x + (q.x - p.x) * (q.t > p.t ? clamp((t - p.t) / (q.t - p.t), 0, 1) : 0); }; road.hh = zoom.hh; road.AU = zoom.AU; }
  if (zoom) { let two = 0; for (let q = 0; q < 8; q++) { const t = a + (b - a) * (q + .5) / 8, z = zoom(t); if (!z) continue; await anSeek(el, t); zg.fillStyle = '#000'; zg.fillRect(0, 0, zN, zN); zg.drawImage(el, z.x, z.y, z.s, z.s, 0, 0, zN, zN); ANA.ts = q ? ANA.ts + 60 : Math.max(performance.now(), ANA.ts + 2000); try { const Q = (seeM(zc, lm)?.landmarks || []).map(p => p.map(o => [o.x, o.y, o.visibility ?? 1])); if (Q.some((p, i) => i && !Q.slice(0, i).some(o => anaTwin(o, p)))) two++; } catch (e) {} } if (!two) lm = await rcPoseHeavy() || lm; lmS = await rcPoseStill(two > 0); }
  // v255 : l'attente avant le départ ne sert à rien au-delà d'une seconde (vraie) : on ne la lit pas, l'analyse d'un ralenti va presque deux fois plus vite.
  const zs = (+v.slow || 1) > 1 || v.capU || v.meta?.capFps ? +v.slow || 1 : 4, zA = zoom ? zoom.P[0].t - 1.1 * zs : -1, zB = zoom ? zoom.P.at(-1).t + .4 * zs : 1e9;
  const p0 = zoom || vKind(v) === 'run' ? .1 : 0;
  // v256 : une vidéo renvoyée par une messagerie peut contenir deux fois (ou huit fois) la même image. Une image identique à la précédente n'est pas une mesure de plus.
  const dc = document.createElement('canvas'), dg = (dc.width = dc.height = 64, dc.getContext('2d', {willReadFrequently: true})); let dl = null, k0 = 0;
  const same = q => { dg.drawImage(q, 0, 0, 64, 64); const n = dg.getImageData(0, 0, 64, 64).data; let d = 0, m = 0; if (dl) for (let i = 0; i < n.length; i++) { const e = Math.abs(n[i] - dl[i]); d += e; if (e > m) m = e; } const y = !!dl && d < 900 && m <= 12; dl = n; return y; };   // mesuré : doublon recompressé 0 à 42 (écart maxi 3), vraie image suivante à 240 par seconde 1834 au moins (écart maxi 35)
  for (let k = 0; k < T.length; k++) { const t = T[k], z = zoom && t >= zA && t <= zB ? zoom(t) : null;
    if (zoom && !z) { C.push([]); SG.push([]); DUB.push(0); dl = null; onp?.(p0 + (1 - p0) * k / Math.max(1, T.length - 1)); continue; }
    await anSeek(el, Math.min(SK[k], D - .001));
    ANA.ts = k0 ? ANA.ts + 60 : Math.max(performance.now(), ANA.ts + 2000); k0 = 1;   // v256 : un pas fixe. Avant, l'heure du téléphone entrait dans le modèle : la même vidéo donnait un résultat différent selon sa vitesse.
    if (z) { zg.fillStyle = '#000'; zg.fillRect(0, 0, zN, zN); zg.drawImage(el, z.x, z.y, z.s, z.s, 0, 0, zN, zN); }
    const dup = same(el); DUB.push(dup ? 1 : 0); if (dup) { C.push(C.at(-1)); SG.push(SG.at(-1)); continue; }
    let r = null; try { r = lmS ? lmS.detect(z ? zc : el) : lm.detectForVideo(z ? zc : el, ANA.ts); } catch (e) {}
    C.push((r?.landmarks || []).map((p, j) => ({p: p.map(q => [+(z ? z.x + q.x * z.s : q.x * W).toFixed(1), +(z ? z.y + q.y * z.s : q.y * H).toFixed(1), +(q.visibility ?? 1).toFixed(2)]),
      w: r.worldLandmarks?.[j]?.map(q => [+q.x.toFixed(4), +q.y.toFixed(4), +q.z.toFixed(4)]) || null})));
    { const L = C.at(-1); SG.push(vKind(v) === 'run' || L.length > 1 ? L.map(x => z ? anaSig(zc, x.p, zN / z.s, z.x, z.y) : anaSig(el, x.p)) : []); }
    onp?.(p0 + (1 - p0) * k / Math.max(1, T.length - 1)); }
  if (vKind(v) === 'run' && !ANA.pan) await anaAgain().catch(() => null);
  } finally { URL.revokeObjectURL(url); el.remove(); }
  // Beaucoup de doublons, à peu près réguliers : on ne garde que les vraies images, et la précision annoncée suit.
  { const I = T.map((t, k) => k).filter(k => T[k] >= a - 1e-4 && T[k] <= b + .01 && C[k].length), nd = I.filter(k => DUB[k]).length; if (I.length > 20 && nd > .4 * I.length) { const on = k => !DUB[k]; step /= 1 - nd / I.length; step2 = Math.max(step2, step); C = C.filter((_, k) => on(k)); SG = SG.filter((_, k) => on(k)); T = T.filter((_, k) => on(k)); dupN = nd / I.length; const W2 = T.filter(t => t >= a - 1e-4 && t <= b + .01); step = Math.max(step, anMed(W2.slice(1).map((t, i) => t - W2[i])) || 0); step2 = Math.max(step2, step); } }
  let sl1 = false;   // v256 : ralenti annoncé à tort par le fichier (tes pas vont déjà à la vitesse d'une vraie course). À savoir ici : sinon chaque pas a l'air d'un saut impossible, et les images sont rejetées.
  const {C2, S1} = choose(), F = T.map((t, k) => { const j = S1[k] ? C2[k].indexOf(S1[k]) : -1; return {t, p: S1[k], w: j >= 0 ? C[k][j].w : null}; });
  if (vKind(v) === 'run') { F.forEach((f, k) => { f.p0 = f.p; f.g = f.p ? SG[k]?.[C2[k].indexOf(f.p)] : null; }); sl1 = +v.slow > 1 && anaSlow({F}, true); anaMix(F, C2, sl1 ? 1 : +v.slow || 1, cross); }
  // v253 : à l'entrée et à la sortie, on ne voit qu'un bout du corps et le modèle invente le reste : un tronc d'un coup bien plus petit ou plus grand ne compte pas.
  if (vKind(v) === 'run') { const tr = f => anDist(anMid(f.p[11], f.p[12]), anMid(f.p[23], f.p[24])), th = f => Math.max(anDist(f.p[23], f.p[25]), anDist(f.p[24], f.p[26])), G = F.filter(f => f.p), a = anMed(G.map(tr)), b = anMed(G.map(th)); if (G.length > 9) for (const L of [G, G.slice().reverse()]) for (const f of L.slice(0, Math.round(G.length * .3))) { const bx = anBox(f.p), out = bx && (bx.cx - bx.w / 2 < .03 * W || bx.cx + bx.w / 2 > .97 * W); if (!out) break; if (tr(f) < .82 * a || tr(f) > 1.25 * a || th(f) < .72 * b) { f.p = null; f.w = null; } } }
  // v264 : un trou très court (7 centièmes de seconde de vraie course au plus, entre deux images sûres) : il est toujours là, ses points sont placés entre les deux. Le bonhomme ne clignote pas.
  if (vKind(v) === 'run') { const lim = .07 * (sl1 ? 1 : +v.slow || 1), I = F.map((f, i) => f.p ? i : -1).filter(i => i >= 0); I.slice(1).forEach((z, j) => { const y = I[j], A = F[y], Z = F[z], dt = Z.t - A.t; if (z - y < 2 || dt > lim) return;
    // Gauche et droite échangées d'une image à l'autre : on relie chaque jambe (et chaque bras) à la plus proche, sinon les pieds se croiseraient pour de faux.
    const B2 = Z.p.slice(); for (const L of [[25, 27, 29, 31], [13, 15, 17, 19, 21]]) { const D = o => L.reduce((n, k) => n + anDist(A.p[k], Z.p[k + o]) + anDist(A.p[k + 1], Z.p[k + 1 - o]), 0); if (D(1) < D(0)) for (const k of L) { B2[k] = Z.p[k + 1]; B2[k + 1] = Z.p[k]; } }
    for (let i = y + 1; i < z; i++) { const u = (F[i].t - A.t) / dt; F[i].i = 1; F[i].p = A.p.map((q, k) => [q[0] + (B2[k][0] - q[0]) * u, q[1] + (B2[k][1] - q[1]) * u, Math.min(q[2], B2[k][2])]); } }); }
  const mix = F.filter(f => f.x).length; for (const f of F) { delete f.p0; delete f.g; }
  const sg = sigMid(S1.map((p, k) => p ? SG[k]?.[C2[k].indexOf(p)] : null)), IN = F.filter((f, k) => S1[k]);
  const P = {W, H, step, step2, wa: a, wb: b, fps, F, v: 3, sig: sg?.slice(0, 6) || null, run: anaGait(F.filter(f => f.p).map(f => f.p)), mix, seg: IN.length ? [+IN[0].t.toFixed(3), +IN.at(-1).t.toFixed(3)] : null, ...(exact ? {x: 1} : {}), ...(dupN ? {dup: +dupN.toFixed(2)} : {}), ...(sl1 ? {sl1} : {})}; await vdbPut('p:' + id, P); ANA.cache[id] = P; return P;
}
// v256 : le lissage dure le même temps quelle que soit la cadence (environ 11 ms de chaque côté). Avant, toujours une image de chaque côté : à 240, il ne lissait presque plus.
const anRad = dtr => dtr > 0 ? clamp(Math.round(.011 / dtr), 1, 6) : 1;
function anaSmooth(F, dtr) {
  const n = F.length, R = anRad(dtr), out = F.map(f => f.p ? f.p.map(q => q.slice()) : null);
  for (let i = 0; i < n; i++) { if (!out[i]) { const a = F[i - 1]?.p, b = F[i + 1]?.p; if (a && b) out[i] = a.map((q, j) => [(q[0] + b[j][0]) / 2, (q[1] + b[j][1]) / 2, Math.min(q[2], b[j][2])]); continue; }
    let r = 0; while (r < R && F[i - r - 1]?.p && F[i + r + 1]?.p) r++; if (!r) continue;
    for (let j = 0; j < 33; j++) { let x = 0, y = 0, w = 0; for (let k = -r; k <= r; k++) { const g = r + 1 - Math.abs(k), q = F[i + k].p[j]; x += g * q[0]; y += g * q[1]; w += g; } out[i][j][0] = x / w; out[i][j][1] = y / w; } }
  return out;
}
const anLv = (x, good, warn, hi = false) => !Number.isFinite(x) ? null : hi ? (x >= good ? 'good' : x >= warn ? 'warn' : 'bad') : (x <= good ? 'good' : x <= warn ? 'warn' : 'bad');
// L'écart gauche / droite. À vitesse stable : la moyenne de chaque jambe. En accélération, chaque appui est plus court et chaque pas plus long que le
// précédent : la jambe qui part la première aurait l'air plus lente. On compare alors chaque appui à la moyenne de ses deux voisins (l'autre jambe).
function anSides(S, k, acc) {
  const V = S.map(x => x[k]), ok = i => Number.isFinite(V[i]), avg = L => L.reduce((a, b) => a + b, 0) / L.length, of = s => V.filter((x, i) => ok(i) && S[i].s === s); if (of('G').length < 2 || of('D').length < 2) return null; if (!acc) return {G: avg(of('G')), D: avg(of('D'))};
  const e = {G: [], D: []}; for (let i = 1; i < S.length - 1; i++) if (ok(i - 1) && ok(i) && ok(i + 1) && S[i - 1].s !== S[i].s && S[i + 1].s !== S[i].s) e[S[i].s]?.push(V[i] - (V[i - 1] + V[i + 1]) / 2); if (!e.G.length || !e.D.length) return null;
  const m = avg(V.filter((x, i) => ok(i))), d = (avg(e.G) - avg(e.D)) / 4; return {G: m + d, D: m - d};
}
const anRow = (k, n, val, txt, lvl, ref) => lvl ? {k, n, v: val, txt, lvl, ref, axe: K_AXE[k] || null} : null;
/* v237 : le départ. Prêt = le dernier moment immobile, une main au sol ; mouvement = la première image où le corps part ; sortie = le pied avant
   quitte sa place (fin de la poussée). Avant, « prêt » était cherché seulement dans le premier tiers de la vidéo, avec les mains sous les genoux :
   à genoux, ou dans les premiers appuis, l'appli croyait voir la position prêt, et les petits pas d'avant comptaient comme des appuis. */
function anaGo(L, ok, leg, dtr, dir, L0 = L, raw = null) {
  const n = L.length, ft = (i, s) => anMid(L[i][AN_SIDE[s].heel], L[i][AN_SIDE[s].toe]), hp = i => anMid(L[i][23], L[i][24]), sh = i => anMid(L[i][11], L[i][12]);
  // v241 : regardée aussi sur l'image brute : à 30 images par seconde, le lissage efface une main qui vient de quitter le sol.
  const onG = p => Math.max(p[15][1], p[16][1]) > Math.max(anMid(p[AN_SIDE.G.heel], p[AN_SIDE.G.toe])[1], anMid(p[AN_SIDE.D.heel], p[AN_SIDE.D.toe])[1]) - .22 * leg, hand = i => ok[i] && (onG(L[i]) || !!raw?.[i]?.p && onG(raw[i].p));
  // Les moments où une main est au sol (un trou de 2 images accepté). Un moment très court ne compte que si la vidéo commence là :
  // plus tard, c'est le bonhomme qui se trompe (athlète coupé par le bord de l'image).
  const HR = []; let run = null; for (let i = 0; i < n; i++) if (hand(i)) { if (run && i - run[1] <= 3) { run[1] = i; run[2]++; } else HR.push(run = [i, i, 1]); }
  const first = ok.indexOf(true), need = Math.max(2, Math.round(.06 / dtr)), long = Math.max(need, Math.round(.2 / dtr));
  // Il est vraiment parti : ses hanches ont avancé (on regarde aussi les images où il sort du cadre, coupé par le bord).
  const away = i => { const X = []; for (let j = i + 1; j < n; j++) if (L0[j]) X.push(anMid(L0[j][23], L0[j][24])[0] * dir); return X.length >= 3 && Math.max(...X) - hp(i)[0] * dir >= .7 * leg; };
  const HB = HR.filter(r => r[2] >= long || (r[2] >= need && (r[0] - first) * dtr < .3)).reverse().find(r => away(r[1])); if (!HB) return null; const iH = HB[1];
  const w = Math.max(1, Math.round(.04 / dtr)), sp = i => { const a = Math.max(0, i - w), b = Math.min(n - 1, i + w); if (!ok[a] || !ok[b] || !ok[i]) return 9; return (anDist(hp(a), hp(b)) + anDist(sh(a), sh(b))) / 2 / leg / ((b - a) * dtr); };
  let iS = -1, q = 0; for (let i = iH; i >= 0; i--) { if (sp(i) < .3) { if (++q >= Math.max(2, Math.round(.08 / dtr))) { iS = i + q - 1; break; } } else q = 0; }
  const i0 = iS < 0 ? iH : iS; let iM = i0; while (iM < n - 1 && sp(iM) < .3) iM++;
  const front = (ft(i0, 'G')[0] - ft(i0, 'D')[0]) * dir > 0 ? 'G' : 'D', F0 = ft(i0, front); let iT = i0, g = 0;
  // v274 : le bonhomme perd parfois le pied avant pendant quelques images ; à 240 par seconde, 3 images ne font que 12 ms, et la sortie tombait avant que les mains quittent le sol.
  for (let i = i0, no = Math.max(3, Math.round(.07 / dtr)); i < n && g < no; i++) { if (!ok[i]) { g++; continue; } const d = Math.min(anDist(ft(i, 'G'), F0), anDist(ft(i, 'D'), F0)); if (d < .16 * leg) { iT = i; g = 0; } else g++; }
  return {iH, iS: iS < 0 ? null : iS, iM: iS < 0 ? null : iM, iT, front};
}
/* v237 : l'athlète reste au même endroit de l'image (tapis, téléphone qui le suit). Le sol est la ligne la plus basse que touchent ses pieds ;
   un appui dure tant que le point le plus bas du pied y reste et que le pied recule sous le corps. */
function anaStay(P, leg, dir, dtr) {
  const n = P.F.length, X = {}, Y = {}, C = [], num = Number.isFinite;
  for (const s of ['G', 'D']) { const S = AN_SIDE[s]; X[s] = []; Y[s] = []; for (let i = 0; i < n; i++) { const p = P.F[i].p; X[s].push(p ? dir * ((p[S.heel][0] + p[S.toe][0]) / 2 - (p[23][0] + p[24][0]) / 2) / leg : NaN); Y[s].push(p ? Math.max(p[S.heel][1], p[S.toe][1]) / leg : NaN); } }
  // Les deux jambes lues au même endroit : celle qui a sauté n'a pas été vue, on relie ses voisines (0,16 s au plus).
  for (let i = 1; i < n; i++) { const p = P.F[i].p; if (!p || anDist(p[27], p[28]) > .17 * leg || anDist(p[25], p[26]) > .3 * leg) continue;
    const e = s => { let j = i - 1; while (j >= 0 && !num(X[s][j])) j--; return j < 0 ? 0 : Math.hypot(X[s][i] - X[s][j], Y[s][i] - Y[s][j]); }, k = e('G') > e('D') ? 'G' : 'D'; X[k][i] = Y[k][i] = NaN; }
  for (const s of ['G', 'D']) for (let i = 1; i < n; i++) if (!num(X[s][i])) { let j = i; while (j < n && !num(X[s][j])) j++; const a = i - 1; if (j < n && num(X[s][a]) && (j - a) * dtr < .16) for (let k = i; k < j; k++) { const u = (k - a) / (j - a); X[s][k] = X[s][a] + u * (X[s][j] - X[s][a]); Y[s][k] = Y[s][a] + u * (Y[s][j] - Y[s][a]); } i = j; }
  // La pente du sol dans l'image, puis sa hauteur à chaque instant (le téléphone bouge dans la main).
  const B = new Map(), pc = (a, q) => a.sort((x, y) => x - y)[Math.floor(q * (a.length - 1))]; for (const s of ['G', 'D']) for (let i = 0; i < n; i++) if (num(X[s][i]) && X[s][i] > -.65 && X[s][i] < .55) { const k = Math.round(X[s][i] * 10); (B.get(k) || B.set(k, []).get(k)).push(Y[s][i]); }
  const Q = [...B].filter(([, a]) => a.length > 8).map(([k, a]) => [k / 10, pc(a, .8)]), mx = anMean(Q.map(q => q[0])), my = anMean(Q.map(q => q[1])), sxx = Q.reduce((a, q) => a + (q[0] - mx) ** 2, 0), b = Q.length > 3 && sxx ? clamp(Q.reduce((a, q) => a + (q[0] - mx) * (q[1] - my), 0) / sxx, -.2, .2) : 0;
  const w = Math.max(4, Math.round(.6 / dtr)), st = Math.max(1, Math.round(.04 / dtr)), G = []; for (let i = 0; i < n; i += st) { const a = []; for (const s of ['G', 'D']) for (let j = Math.max(0, i - w); j <= Math.min(n - 1, i + w); j++) if (num(X[s][j])) a.push(Y[s][j] - b * X[s][j]); G.push(a.length > 6 ? pc(a, .85) : NaN); }
  const kv = Math.max(1, Math.round(.03 / dtr)), gap = Math.max(1, Math.round(.034 / dtr));
  for (const s of ['G', 'D']) { const on = X[s].map((x, i) => { if (!num(x)) return false; const a = Math.max(0, i - kv), c = Math.min(n - 1, i + kv), v = (X[s][c] - X[s][a]) / ((c - a) * dtr); return Y[s][i] - b * x > G[Math.min(G.length - 1, Math.round(i / st))] - .1 && !(v > .6); });
    for (let i = 0; i < n; i++) if (on[i]) { let j = i; for (let k = i + 1; k < n && k - j <= gap + 1; k++) if (on[k]) j = k; if (i > 1 && j < n - 2 && (j - i + 1) * dtr > .06) C.push({s, a: i, b: j}); i = j; } }
  return C;
}
/* v241 : le cycle reconstruit. En course, chaque foulée ressemble à la précédente et la jambe droite refait ce que la gauche a fait un demi-tour plus tôt.
   On superpose donc toutes les foulées de la vidéo sur un seul tour : 40 images à 30 par seconde donnent 80 points sur ce tour, au lieu de 13.
   Chaque angle devient une courbe continue (série de Fourier, Skejø 2021 : 5 paires suffisent à 0,5° près), ajustée au mieux : un point mal vu compte peu,
   une valeur impossible est écartée, et on sait à combien de degrés près on lit. */
// Pour chaque courbe : l'erreur d'une lecture, puis la taille habituelle de chaque harmonique (degrés, ou longueurs de jambe).
const CYC_S = {
  th: [2.5, [40, 50, 14, 8, 5, 3, 2, 1.2, .8]], sh: [3, [60, 60, 30, 16, 9, 5, 3.5, 2.5, 1.6]], ft: [5, [70, 60, 35, 20, 12, 8, 6, 4, 3]], ua: [4, [40, 50, 12, 6, 4, 2.5]], fa: [6, [90, 50, 16, 9, 5, 3]],
  hx: [.018, [.4, .7, .22, .11, .06, .035, .022, .014, .01]], hy: [.018, [1, .3, .2, .11, .06, .035, .022, .014, .01]], tx: [.02, [.5, .7, .22, .11, .06, .035, .022, .014, .01]], ty: [.02, [1, .3, .2, .11, .06, .035, .022, .014, .01]]};
// Résout (A + pénalité) x = b et rend aussi l'inverse (l'incertitude).
function cycSolve(A, b) {
  const n = b.length, L = Array.from({length: n}, () => new Float64Array(n));
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = A[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k]; if (i === j) { if (!(s > 0)) return null; L[i][i] = Math.sqrt(s); } else L[i][j] = s / L[j][j]; }
  const sv = v => { const y = new Float64Array(n); for (let i = 0; i < n; i++) { let s = v[i]; for (let k = 0; k < i; k++) s -= L[i][k] * y[k]; y[i] = s / L[i][i]; } for (let i = n - 1; i >= 0; i--) { let s = y[i]; for (let k = i + 1; k < n; k++) s -= L[k][i] * y[k]; y[i] = s / L[i][i]; } return y; };
  return {x: sv(b), inv: () => { const M = []; for (let i = 0; i < n; i++) { const e = new Float64Array(n); e[i] = 1; M.push(sv(e)); } return M; }};
}
// Moindres carrés avec tailles attendues ; les points trop loin de la courbe comptent de moins en moins (5 tours).
function cycFit(X, y, w0, pr, sg, tours = 5) {
  const n = y.length, p = pr.length; let w = Float64Array.from(w0), S = null, s2 = 1;
  for (let it = 0; it < tours; it++) {
    const A = Array.from({length: p}, () => new Float64Array(p)), b = new Float64Array(p);
    for (let i = 0; i < n; i++) { const q = w[i]; if (!(q > 0)) continue; const x = X[i]; for (let a = 0; a < p; a++) { const z = q * x[a]; if (!z) continue; b[a] += z * y[i]; for (let c = 0; c <= a; c++) A[a][c] += z * x[c]; } }
    for (let a = 0; a < p; a++) { A[a][a] += 1 / (pr[a] * pr[a]); for (let c = 0; c < a; c++) A[c][a] = A[a][c]; }
    S = cycSolve(A, b); if (!S) return null;
    const R = []; for (let i = 0; i < n; i++) { let s = 0; for (let a = 0; a < p; a++) s += X[i][a] * S.x[a]; R.push(y[i] - s); }
    const Z = R.map((r, i) => w0[i] > 0 ? Math.abs(r) * Math.sqrt(w0[i]) : NaN).filter(Number.isFinite), m = Math.max(.6, 1.4826 * anMed(Z)); s2 = m * m;
    w = w0.map((q, i) => { const z = Math.abs(R[i]) * Math.sqrt(q) / m; return z < 1.6 ? q : q * 1.6 / z / (z > 4 ? z - 3 : 1); }); S.R = R; }
  S.w = w; S.s2 = Math.max(1, s2); S.V = S.inv(); return S;
}
/* Ce que CE pas a de différent des autres. Autour de la courbe commune, l'écart d'une lecture mélange l'erreur du bonhomme (elle change au hasard d'une image à l'autre)
   et la vraie différence de ce pas (elle dure plusieurs images). Deux écarts voisins qui se ressemblent = une vraie différence : la vidéo dit donc elle-même combien
   on peut en garder. Presque rien à 30 images/s si les foulées sont régulières, presque tout au ralenti. */
const CYC_W = .11, cycK = d => { const r = Math.abs(d) / CYC_W; return r < 1 ? (1 - r) ** 4 * (4 * r + 1) : 0; };
function cycRest(T, R, w, s2, v0, dt, gr) {
  const n = T.length; let a = 0, q = 0, m = 0; for (let k = 1; k < n; k++) { const d = T[k] - T[k - 1]; if (d > 1.6 * dt) continue; const z = Math.min(w[k], w[k - 1]); a += z * R[k] * R[k - 1]; q += z; m++; }
  const v = clamp((m * (q ? a / q / cycK(dt) : 0) + 25 * v0) / (m + 25), .15 * v0, gr * v0), N = i => w[i] > 0 ? s2 / w[i] : 1e6;
  const B = Math.min(n - 1, Math.ceil(CYC_W / dt)), L = Array.from({length: n}, () => new Float64Array(B + 1)); // matrice en bande : L[i][j] = colonne i − B + j
  for (let i = 0; i < n; i++) for (let j = Math.max(0, i - B); j <= i; j++) { let s = v * cycK(T[i] - T[j]) + (i === j ? N(i) : 0); for (let k = Math.max(0, i - B, j - B); k < j; k++) s -= L[i][k - i + B] * L[j][k - j + B]; L[i][j - i + B] = i === j ? Math.sqrt(Math.max(1e-12, s)) : s / L[j][B]; }
  const y = new Float64Array(n); for (let i = 0; i < n; i++) { let s = R[i]; for (let k = Math.max(0, i - B); k < i; k++) s -= L[i][k - i + B] * y[k]; y[i] = s / L[i][B]; }
  for (let i = n - 1; i >= 0; i--) { let s = y[i]; for (let k = i + 1; k <= Math.min(n - 1, i + B); k++) s -= L[k][i - k + B] * y[k]; y[i] = s / L[i][B]; }
  const lo = t => { let a = 0, b = n; while (a < b) { const c = (a + b) >> 1; if (T[c] < t - CYC_W) a = c + 1; else b = c; } return a; };
  return {v, at: t => { let s = 0; for (let k = lo(t); k < n && T[k] < t + CYC_W; k++) s += cycK(T[k] - t) * y[k]; return s * v; }, sd: t => { let s = 0; for (let k = lo(t); k < n && T[k] < t + CYC_W; k++) s += cycK(T[k] - t) ** 2 / N(k); return Math.sqrt(v / (1 + v * s)); }};
}
/* L'horloge abîmée. Une vidéo convertie (envoyée par une messagerie, reprise sur un réseau) garde ses images mais pas leur heure : elles sont rangées à intervalles
   réguliers alors qu'elles ne l'étaient pas. Le corps, lui, avance sans à-coups : une image où il a « sauté » trop loin a été prise plus tard qu'écrit. X : le milieu du
   corps, en jambes. Une vraie accélération dure plusieurs images ; une heure fausse saute d'une image à l'autre : c'est ce saut qu'on mesure (j). Corrige T sur place
   s'il dépasse 6 ms (au-dessous, c'est l'imprécision du bonhomme) et rend ce qui reste d'incertitude. */
function cycClock(T, X, dt, f0) {
  const n = T.length, a = T[0], hw = (T[n - 1] - a) / 2, s = X.slice().sort((p, q) => p - q); if (n < 14 || hw < .25 || s[Math.floor(.85 * n)] - s[Math.floor(.15 * n)] < 1) return 0;
  const R = T.map(t => { const u = (t - a) / hw - 1, z = 2 * Math.PI * (f0 || 2.1) * (t - a); return [1, u, u * u, u ** 3, u ** 4, u ** 5, Math.cos(2 * z), Math.sin(2 * z), Math.cos(z), Math.sin(z)]; }), S = cycFit(R, X, X.map(() => 1 / .015 ** 2), [40, 40, 10, 5, 2, 1, .06, .06, .06, .06], 1); if (!S) return 0;
  const v = R.map(([, u]) => (S.x[1] + 2 * u * S.x[2] + 3 * u * u * S.x[3] + 4 * u ** 3 * S.x[4] + 5 * u ** 4 * S.x[5]) / hw), e = S.R.map((r, k) => v[k] > 1.5 ? r / v[k] : NaN), g = e.filter(Number.isFinite); if (g.length < .7 * n) return 0;
  const j = 1.21 * anMed(e.map((x, k) => Math.abs(x - (e[k - 1] + e[k + 1]) / 2)).filter(Number.isFinite)); if (!(j > .006)) return 0; const w = 1 - (.003 / j) ** 2, m = .75 * dt;
  for (let k = 0; k < n; k++) if (Number.isFinite(e[k])) T[k] += clamp(e[k] * w, -m, m); for (let k = 1; k < n; k++) if (T[k] < T[k - 1] + .15 * dt) T[k] = T[k - 1] + .15 * dt; return .004;
}
/* P : les points ; o : {slow, dir, leg, acc (départ ou accélération), f0 (foulées par seconde si on les connaît)}. Rend les courbes, ou null si la vidéo ne s'y prête pas. */
function anaCyc(P, o) {
  const F = P.F, slow = o.slow || 1, dir = o.dir || 1, leg = o.leg, I = []; F.forEach((f, i) => { const t = f.t / slow; if (f.p && !(t < o.lo) && !(t > o.hi)) I.push(i); }); if (I.length < 12 || !(leg > 0)) return null;
  const T = I.map(i => F[i].t / slow), n = I.length, pt = (k, j) => F[I[k]].p[j], C = (k, a, b) => anMid(pt(k, a), pt(k, b)), tj = cycClock(T, I.map((i, k) => (C(k, 11, 12)[0] + C(k, 23, 24)[0]) / 2 * dir / leg), P.step / slow, o.f0);
  const t0 = T[0], t1 = T[n - 1], tc = (t0 + t1) / 2, hw = (t1 - t0) / 2; if (hw < .25) return null;
  const vis = (k, L) => Math.min(...L.map(j => pt(k, j)[2] ?? 1)), nx = 2 * Math.PI;
  const seg = (a, b) => anDg(Math.atan2((b[0] - a[0]) * dir, b[1] - a[1]));
  // Les lectures, image par image et jambe par jambe.
  const Y = {}; for (const c in CYC_S) Y[c] = {G: [], D: []}; const W = {}; for (const c in CYC_S) W[c] = {G: [], D: []};
  for (let k = 0; k < n; k++) { const H = C(k, 23, 24); for (const s of ['G', 'D']) { const J = AN_SIDE[s], q = j => pt(k, j), v = (...L) => { const x = clamp(vis(k, L), 0, 1); return (.15 + .85 * x * x) ** 2; };
      const add = (c, y, w) => { Y[c][s].push(y); W[c][s].push(w / CYC_S[c][0] ** 2); };
      add('th', seg(q(J.hip), q(J.knee)), v(J.hip, J.knee)); add('sh', seg(q(J.knee), q(J.ank)), v(J.knee, J.ank)); add('ft', seg(q(J.ank), q(J.toe)), v(J.ank, J.toe)); add('ua', seg(q(J.sh), q(J.el)), v(J.sh, J.el)); add('fa', seg(q(J.el), q(J.wr)), v(J.el, J.wr));
      add('hx', (q(J.heel)[0] - H[0]) * dir / leg, v(J.heel, J.ank)); add('hy', (q(J.heel)[1] - H[1]) / leg, v(J.heel, J.ank)); add('tx', (q(J.toe)[0] - H[0]) * dir / leg, v(J.toe, J.ank)); add('ty', (q(J.toe)[1] - H[1]) / leg, v(J.toe, J.ank)); } }
  // 1. Le rythme : l'écart entre les deux cuisses est presque une sinusoïde. On cherche la fréquence (et son changement) qui la décrit le mieux.
  const st = Math.max(1, Math.floor(n / 160)), Z = []; for (let k = 0; k < n; k += st) { const z = Y.th.G[k] - Y.th.D[k]; Z.push([T[k] - tc, z, Math.min(W.th.G[k], W.th.D[k])]); }
  const cost = (f, g) => { const X = Z.map(([u]) => { const a = nx * (f * u + .5 * f * g * u * u / hw); return [1, Math.cos(a), Math.sin(a), Math.cos(3 * a), Math.sin(3 * a)]; }), S = cycFit(X, Z.map(q => q[1]), Z.map(q => q[2]), [20, 90, 90, 15, 15], 1, 3); if (!S) return 1e9;
    return S.R.reduce((a, r, i) => a + Math.min(400, r * r * Z[i][2]), 0) / Z.length + (g / (o.acc ? .35 : .08)) ** 2 * .05; };
  let best = [1e9, 0, 0]; const f0 = o.f0, lo = f0 ? .8 * f0 : 1.05, hi = f0 ? 1.25 * f0 : 3.0; for (let f = lo; f <= hi; f += .04) for (const g of o.acc ? [0, .15, .3] : [0]) { const c = cost(f, g); if (c < best[0]) best = [c, f, g]; }
  for (let d = .02, e = o.acc ? .08 : .03; d > .0004; d /= 2, e /= 2) { let mv = true, it = 0; while (mv && it++ < 12) { mv = false; for (const [a, b] of [[d, 0], [-d, 0], [0, e], [0, -e]]) { const c = cost(best[1] + a, best[2] + b); if (c < best[0]) { best = [c, best[1] + a, best[2] + b]; mv = true; } } } }
  const f = best[1], g = best[2], ph = (t, s) => nx * (f * (t - tc) + .5 * f * g * (t - tc) ** 2 / hw) + (s === 'D' ? Math.PI : 0), dph = t => nx * f * (1 + g * (t - tc) / hw);
  if ((t1 - t0) * f < 1.1) return null;
  // 2. Les courbes. Les images manquent entre deux harmoniques trop hautes : on n'en garde pas plus que la vidéo ne peut en montrer.
  const NS = 2 * n, cy = (t1 - t0) * f, H = c => Math.min(CYC_S[c][1].length - 1, Math.max(3, Math.floor(.22 * NS))), nt = o.acc ? 3 : 2;
  const base = (t, s, h) => { const a = ph(t, s), u = (t - tc) / hw, d = s === 'G' ? .5 : -.5, r = [1]; const cs = [], sn = []; for (let q = 1; q <= h; q++) { cs.push(Math.cos(q * a)); sn.push(Math.sin(q * a)); r.push(cs[q - 1], sn[q - 1]); } r.push(u); for (let q = 0; q < nt; q++) r.push(u * cs[q], u * sn[q]); r.push(d); for (let q = 0; q < 2; q++) r.push(d * cs[q], d * sn[q]); return r; };
  const prior = (c, h) => { const A = CYC_S[c][1], r = [A[0]]; for (let q = 1; q <= h; q++) r.push(A[q], A[q]); const k = o.acc ? .45 : .1; r.push((o.acc ? .5 : .12) * A[1]); for (let q = 1; q <= nt; q++) r.push(k * A[q], k * A[q]); r.push(.16 * A[1]); for (let q = 1; q <= 2; q++) r.push(.14 * A[q], .14 * A[q]); return r; };
  const M = {}; for (const c in CYC_S) { const h = H(c), X = [], y = [], w = []; for (const s of ['G', 'D']) for (let k = 0; k < n; k++) { X.push(base(T[k], s, h)); y.push(Y[c][s][k]); w.push(W[c][s][k]); }
    // Les angles font le tour (−180° = 180°) : on les ramène près du milieu, puis près de la courbe.
    if (c.length === 2 && !/[xy]$/.test(c)) { const m = anMed(y); for (let i = 0; i < y.length; i++) y[i] -= 360 * Math.round((y[i] - m) / 360); }
    let S = cycFit(X, y, w, prior(c, h), 1); if (!S) return null;
    if (!/[xy]$/.test(c)) { let ch = 0; for (let i = 0; i < y.length; i++) { const z = Math.round(S.R[i] / 360); if (z) { y[i] -= 360 * z; ch = 1; } } if (ch) S = cycFit(X, y, w, prior(c, h), 1); }
    M[c] = {S, h, y}; }
  const dt = P.step / slow; for (const c in M) { const S = M[c].S, ft0 = /[xy]$/.test(c), v0 = (ft0 ? .012 : 2) ** 2, gr = ft0 ? 1 : 12; M[c].D = {G: cycRest(T, S.R.slice(0, n), S.w.slice(0, n), S.s2, v0, dt, gr), D: cycRest(T, S.R.slice(n), S.w.slice(n), S.s2, v0, dt, gr)}; }
  const val = (c, t, s, raw) => { const x = base(t, s, M[c].h), b = M[c].S.x; let r = 0; for (let i = 0; i < x.length; i++) r += x[i] * b[i]; return raw ? r : r + M[c].D[s].at(t); };
  const err = (c, t, s) => { const x = base(t, s, M[c].h), V = M[c].S.V; let r = 0; for (let i = 0; i < x.length; i++) { let q = 0; for (let j = 0; j < x.length; j++) q += V[i][j] * x[j]; r += x[i] * q; } return Math.hypot(Math.sqrt(Math.max(0, r) * M[c].S.s2), M[c].D[s].sd(t)); };
  // Ce qui bouge deux fois par tour : la hanche dans l'image (la vitesse du pied par rapport au sol), le tronc, la tête.
  const h2 = t => { const u = (t - tc) / hw, a = 2 * ph(t, 'G'); return [1, u, u * u, u * u * u, Math.cos(a), Math.sin(a), Math.cos(2 * a), Math.sin(2 * a), Math.cos(a / 2), Math.sin(a / 2)]; }, B2 = T.map(h2);
  const two = (y, sg, pr) => cycFit(B2, y, y.map(() => 1 / sg ** 2), pr, 1), rd2 = (S, t) => h2(t).reduce((a, x, i) => a + x * S.x[i], 0);
  const er2 = (S, t) => { const x = h2(t); let r = 0; for (let i = 0; i < x.length; i++) for (let j = 0; j < x.length; j++) r += x[i] * S.V[i][j] * x[j]; return Math.sqrt(Math.max(0, r) * S.s2); };
  const pC = [30, 30, 6, 2, .06, .06, .02, .02, .03, .03], HX = two(I.map((i, k) => C(k, 23, 24)[0] * dir / leg), .02, pC), HY = two(I.map((i, k) => C(k, 23, 24)[1] / leg), .02, pC); if (!HX || !HY) return null;
  const pA = [60, 25, 12, 5, 5, 5, 2, 2, 4, 4], tkR = I.map((i, k) => { const h = C(k, 23, 24), c = C(k, 11, 12); return anVA((c[0] - h[0]) * dir, h[1] - c[1]); }), TK = two(tkR, 1.5, pA);
  const HD = two(I.map((i, k) => { const c = C(k, 11, 12), e = C(k, 7, 8); return anVA((e[0] - c[0]) * dir, c[1] - e[1]) - tkR[k]; }), 3, [40, 12, 6, 3, 5, 5, 2, 2, 4, 4]);
  const hip = t => rd2(HX, t), hipY = t => rd2(HY, t), X = I.map((i, k) => C(k, 23, 24)[0]).sort((a, b) => a - b), moving = X[Math.floor(.85 * n)] - X[Math.floor(.15 * n)] > leg;
  const wA = s => anMean(I.map((i, k) => clamp(vis(k, [AN_SIDE[s].sh, AN_SIDE[s].el]), .05, 1) ** 2));
  const p0 = F[I[0] - 1]?.p, pre = s => p0 ? anDist(p0[AN_SIDE[s].toe], pt(0, AN_SIDE[s].toe)) / leg : 0;
  const K = {pre: {G: pre('G'), D: pre('D')}, w: {G: wA('G'), D: wA('D')}, T, n, f, g, ph, dph, val, err, hip, hipY, M, t0, t1, tc, hw, cy, cost: best[0], dt, tj, slow, dir, leg, moving, trunk: t => rd2(TK, t), head: t => rd2(HD, t), eT: t => er2(TK, t), eH: t => er2(HD, t)};
  // La vitesse du sol sous le coureur : celle de ses hanches (téléphone posé). Tapis, ou téléphone qui suit : le plus grand recul du talon sous le corps
  // (mesuré à 1 % près sur deux vidéos).
  const e = .004, d1 = (c, t, s) => (val(c, t + e, s) - val(c, t - e, s)) / 2 / e; if (!moving) K.vb = anMean(['G', 'D'].map(s => { const w = .5 / f, L = []; for (let t = tc - w; t < tc + w; t += .008) L.push(-(val('hx', t + .018, s, 1) - val('hx', t - .018, s, 1)) / .036); return Math.max(...L); }));
  K.v = t => moving ? (hip(t + e) - hip(t - e)) / 2 / e : K.vb;
  K.foot = (c, t, s) => Math.hypot(d1(c + 'x', t, s) + K.v(t), d1(c + 'y', t, s) + (hipY(t + e) - hipY(t - e)) / 2 / e);
  return K;
}
/* L'appui autour de l'instant tm (jambe s) : le pied est posé tant que sa pointe ou son talon va à la vitesse du sol. V = la vitesse du coureur.
   On trouve d'abord le moment où le pied va à moins de la moitié de V, puis on suit la pente de chaque bord : la pose est là où elle passe à 0,30 V,
   le décollage à 0,35 V. Ces deux seuils donnent l'instant vu à l'œil, à ± 5 ms, sur deux vidéos très différentes filmées à 120 images/s. */
function cycStance(K, s, tm, again) {
  const T = 1 / (K.f * (1 + K.g * (tm - K.tc) / K.hw)), st = .002, a0 = Math.max(K.t0, tm - .4 * T), b0 = Math.min(K.t1, tm + .4 * T), V = K.v(tm); if (!(V > .5) || b0 - a0 < .1) return null;
  const Q = []; for (let t = a0; t <= b0 + 1e-9; t += st) { const p = K.foot('t', t, s), h = K.foot('h', t, s); Q.push([t, Math.min(p, h) / V, p / V]); }
  const n = Q.length, R = []; let r = null; for (let i = 0; i < n; i++) { if (Q[i][1] >= .5) continue; if (r && Q[i][0] - Q[r[1]][0] <= .025) r[1] = i; else R.push(r = [i, i]); } if (!R.length) return null;
  // Un pied ne quitte pas le sol pour y revenir au même endroit en moins de 0,08 s : un trou si court, au même endroit, est un point mal vu.
  const at = t => K.val('tx', t, s) + (K.moving ? K.hip(t) : K.vb * t); for (let i = 1; i < R.length; i++) { const u = Q[R[i - 1][1]][0], w = Q[R[i][0]][0]; if (w - u <= .08 && Math.abs(at(w) - at(u)) < .12) { R[i - 1][1] = R[i][1]; R.splice(i--, 1); } }
  const sc = r => { const a = Q[r[0]][0], b = Q[r[1]][0]; return Math.min(b, tm + .12 * T) - Math.max(a, tm - .12 * T) + .2 * (b - a); }; r = R.sort((x, y) => sc(y) - sc(x))[0];
  // Un bord : le passage à 0,5 V puis à 0,8 V en s'éloignant de l'appui ; la pente donne le passage au seuil.
  const edge = (i, d, c, to) => { const go = z => { let k = i; while (k + d >= 0 && k + d < n && Q[k][c] < z) k += d; const w = Q[k], u = Q[k - d]; return w && w[c] >= z ? (u ? w[0] + (u[0] - w[0]) * clamp((w[c] - z) / (w[c] - u[c] || 1), 0, 1) : w[0]) : null; }, x = go(.5); if (x == null) return null; const y = go(.8), m = y == null ? .012 * d : clamp(y - x, -.03, .03); return x - m * (.5 - to) / .3; };
  let q = r[1]; while (q > r[0] && Q[q][2] >= .5) q--; let a = edge(r[0], -1, 1, .3); const b = edge(q, 1, 2, .35);
  // L'appui dépasse de la fenêtre (le premier repérage tombait à côté) : on se recentre sur lui, une fois.
  if (!again && (a == null && a0 > K.t0 || b == null && b0 < K.t1)) { const z = cycStance(K, s, (Q[r[0]][0] + Q[r[1]][0]) / 2, 1); if (z && z.a != null && z.b != null) return z; }
  // Le 1er appui d'un départ commence avec la course : le pied volait encore juste avant, la pose est donc là où commence le tour.
  if (a == null && K.pre[s] > .12 && Q[r[0]][0] - K.t0 < .02) a = K.t0;
  return a == null && b == null ? null : {a, b, T, V};
}
/* Relit chaque appui sur les courbes : pose, décollage, angles à ces deux instants, plus haut de la cuisse, retour de la jambe, bras. L : les appuis trouvés par
   l'appli [{s, tm (milieu, en vraies secondes), ct}]. Rend la même liste, avec l'erreur attendue de chaque chiffre (e). */
function cycRead(K, L) {
  const flex = (t, s) => K.val('th', t, s) - K.val('sh', t, s), knee = (t, s) => 180 - Math.abs(flex(t, s)), D = (f, t) => (f(t + .004) - f(t - .004)) / .008, hyp = (...x) => Math.hypot(...x), other = s => s === 'G' ? 'D' : 'G';
  const R = L.map(c => { const z = cycStance(K, c.s, c.tm); if (!z || (z.a == null && z.b == null)) return null; let {a, b} = z; const W = c.ct > .06 && c.ct < .4 ? c.ct : .28 * z.T; const cut = a == null ? 'a' : b == null ? 'b' : null; if (a == null) a = b - W; if (b == null) b = a + W; return b - a > .05 && b - a < .5 ? {s: c.s, a, b, T: z.T, V: z.V, cut} : null; });
  const st = Math.hypot(Math.min(.006, .35 * K.dt + .0035), K.tj); // l'incertitude de l'instant : la lecture du pied, plus l'écart entre deux images
  return R.map((c, k) => { if (!c) return null; const s = c.s, o = other(s), nx = R[k + 1], end = Math.min(K.t1, nx && nx.a - c.a < .8 * c.T ? nx.a : c.a + .5 * c.T);
    const F = {shin: t => -K.val('sh', t, s), knee: t => knee(t, s), sep: t => Math.abs(K.val('th', t, s) - K.val('th', t, o)), trunk: K.trunk, head: K.head, ank: t => 180 - Math.abs(K.val('ft', t, s) - K.val('sh', t, s)), td: t => (K.val('hx', t, s) + K.val('tx', t, s)) / 2}, r = {}, e = {}, A = c.a, B = c.b;
    for (const q in F) r[q] = F[q](A); r.hipx = -K.val('th', B, s);
    const er = {shin: K.err('sh', A, s), knee: hyp(K.err('th', A, s), K.err('sh', A, s)), sep: hyp(K.err('th', A, s), K.err('th', A, o)), trunk: K.eT(A), head: K.eH(A), ank: hyp(K.err('ft', A, s), K.err('sh', A, s)), td: hyp(K.err('hx', A, s), K.err('tx', A, s)) / 2};
    for (const q in F) e[q] = hyp(er[q], D(F[q], A) * st); e.hipx = hyp(K.err('th', B, s), D(t => K.val('th', t, s), B) * st); e.ct = 1.4 * st;
    let tl = -90, tt = A, rk = 180, tr = A, hk = 180; for (let t = A; t <= end; t += .004) { const h = K.val('th', t, o), q = knee(t, o); if (h > tl) { tl = h; tt = t; } if (q < rk) { rk = q; tr = t; } if (t <= B && h < 10) hk = Math.min(hk, q); } Object.assign(r, {tl, rk, hk}); e.tl = K.err('th', tt, o); e.rk = e.hk = hyp(K.err('th', tr, o), K.err('sh', tr, o));
    // Les bras : un aller-retour complet, chaque bras à part (avant, l'écart se prenait d'un bras à l'autre).
    const t2 = Math.min(K.t1, Math.max(K.t0, A - .1 * c.T) + c.T), t1 = Math.max(K.t0, t2 - c.T), am = {}, eb = {}; for (const q of ['G', 'D']) { let x = -999, y = 999; const el = []; for (let t = t1; t <= t2; t += .008) { const u = K.val('ua', t, q, 1); x = Math.max(x, u); y = Math.min(y, u); el.push(180 - Math.abs(K.val('fa', t, q) - K.val('ua', t, q))); } am[q] = x - y; eb[q] = anMed(el); }
    // v256 : de côté, le bras du fond est caché par le corps, et le modèle l'invente (99° ou 110° d'une analyse à l'autre). Seul le bras bien vu compte.
    const wg = K.w.G, wd = K.w.D, one = Math.min(wg, wd) < .6 * Math.max(wg, wd) ? wg >= wd ? 'G' : 'D' : null; r.arm = one ? am[one] : (wg * am.G + wd * am.D) / (wg + wd); r.elb = one ? eb[one] : (eb.G + eb.D) / 2; e.arm = 1.4 * hyp(K.err('ua', tt, s), K.err('ua', tt, o)); e.elb = K.err('fa', A, s);
    return {...c, r, e}; });
}
// Le même tour sert plusieurs fois pour une vidéo (les appuis se cherchent en deux passages) : on le garde tant que les points n'ont pas changé.
const CYC_MEM = new WeakMap();
function cycOf(P, o) {
  const k = [o.slow, o.dir, Math.round(o.leg * 10), o.acc ? 1 : 0, o.f0?.toFixed(2), o.lo?.toFixed(2), o.hi?.toFixed(2), P.F.length].join('|'); let m = CYC_MEM.get(P.F); if (!m) CYC_MEM.set(P.F, m = {});
  if (!(k in m)) { try { m[k] = anaCyc(P, o); } catch (e) { m[k] = null; } } return m[k];
}
/* Les appuis trouvés par l'appli, relus sur le tour reconstruit : S reçoit la pose, le contact et les angles exacts, avec leur erreur (e).
   Rend la précision du contact en ms, ou null si la vidéo ne s'y prête pas (moins de 3 appuis, rythme introuvable, points trop faux) : l'ancien calcul reste. */
function cycSteps(P, C, S, o) {
  const n = S.length, slow = o.slow, dt = P.step / slow; if (n < 3) return null;
  const mid = C.map((c, k) => (c.t0 != null ? c.t0 / slow : S[k].t - dt / 2) + S[k].ct / 2), gap = mid.slice(1).map((t, k) => t - mid[k]), g = gap.filter(d => d > .14 && d < .45), d = anMed(g); if (!(d > 0) || g.length < 2) return null;
  const O = {slow, dir: o.dir, leg: o.leg, acc: o.acc, f0: .5 / d, lo: Math.max(o.from ?? -1, mid[0] - 1.2 * d), hi: mid.at(-1) + 1.2 * d}; let K = cycOf(P, O); if (!K) return null;
  // Le rythme lu sur les cuisses est plus sûr que celui des premiers appuis trouvés : s'ils diffèrent, on refait le tour avec lui.
  if (Math.abs(K.f / O.f0 - 1) > .02) K = cycOf(P, {...O, f0: K.f}) || K;
  const q = c => Math.sqrt(K.M[c].S.s2) * CYC_S[c][0]; if (q('th') > 9 || q('sh') > 14) return null;
  // Le modèle peut avoir échangé gauche et droite : la bonne jambe est celle qui est au sol à ce moment-là.
  const fit = (s, t) => { const z = cycStance(K, s, t); if (!z || z.a == null && z.b == null) return 9; const m = z.a == null ? z.b - S[0].ct / 2 : z.b == null ? z.a + S[0].ct / 2 : (z.a + z.b) / 2; return Math.abs(m - t) / z.T; }, ot = s => s === 'G' ? 'D' : 'G';
  const M = C.map((c, k) => [fit(c.s, mid[k]), fit(ot(c.s), mid[k])]), sum = j => M.reduce((a, m) => a + Math.min(.3, m[j]), 0), sw = P.sw == null && sum(1) < sum(0) - .02 * n ? 1 : 0;
  const Y = cycRead(K, C.map((c, k) => ({s: sw ? ot(c.s) : c.s, tm: mid[k], ct: S[k].ct}))).map((y, k) => y && M[k][sw] < .24 ? y : null); if (Y.filter(Boolean).length < Math.max(3, .6 * n)) return null;
  // Les appuis marqués à la main gardent leurs temps : seuls les angles sont relus.
  S.forEach((x, k) => { const y = Y[k]; if (y) Object.assign(x, y.r, o.man ? {e: {...y.e, ct: dt}} : C[k].fe != null ? {t: C[k].t0 / slow, e: {...y.e, ct: C[k].fe}, s: y.s} : {t: y.a, ct: y.b - y.a, e: y.e, s: y.s, cut: y.cut}); });
  const E1 = C.map(c => c.fe).filter(Number.isFinite); return {K, ms: o.man ? Math.round(dt * 1000) : E1.length >= .6 * n ? Math.max(4, Math.round(1000 * anMed(E1))) : Math.max(4, Math.round(1000 * anMed(Y.filter(Boolean).map(y => y.e.ct))))};
}
function anaRun(v, P) {
  const L = anaSmooth(P.F, P.step / (+v.slow || 1)), n = L.length, slow = +v.slow || 1, dtr = P.step / slow, ok = L.map(Boolean);
  const pt = (i, j) => L[i][j], hipC = i => anMid(pt(i, 23), pt(i, 24)), shC = i => anMid(pt(i, 11), pt(i, 12));
  const idx = [...Array(n).keys()].filter(i => ok[i]); if (idx.length < 8) return {err: 'Le corps n\'est pas assez visible sur la vidéo.'};
  const leg = anMed(idx.flatMap(i => [anDist(pt(i, 23), pt(i, 27)), anDist(pt(i, 24), pt(i, 28))]));
  // v222 : la longueur de jambe des repères (pied devant la hanche « en % de la jambe ») est celle de la jambe TENDUE ;
  // la médiane (genou plié la plupart du temps) la sous-estimait d'environ 30 % et gonflait le pourcentage.
  const legT = (() => { const a = idx.flatMap(i => [anDist(pt(i, 23), pt(i, 27)), anDist(pt(i, 24), pt(i, 28))]).sort((x, y) => x - y); return a[Math.floor(a.length * .9)] || leg; })();
  const hxs = idx.map(i => hipC(i)[0]).sort((a, b) => a - b), moving = hxs[Math.floor(hxs.length * .85)] - hxs[Math.floor(hxs.length * .15)] > leg;
  const vmed = anMed(idx.slice(1).map((i, k) => (hipC(i)[0] - hipC(idx[k])[0]) / (i - idx[k])));
  const toeh = anMean(idx.flatMap(i => [pt(i, 31)[0] - pt(i, 29)[0], pt(i, 32)[0] - pt(i, 30)[0]]));
  const nose = anMean(idx.map(i => pt(i, 0)[0] - (pt(i, 7)[0] + pt(i, 8)[0]) / 2)); const dX = hipC(idx.at(-1))[0] - hipC(idx[0])[0]; let dir = moving && Math.abs(dX) > leg ? Math.sign(dX) : moving && vmed ? Math.sign(vmed) : Math.abs(toeh) > .04 * leg ? Math.sign(toeh) : (nose >= 0 ? 1 : -1);
  const foot = (i, s) => anMid(pt(i, AN_SIDE[s].heel), pt(i, AN_SIDE[s].toe));
  const hnd = idx.filter(i => Math.max(pt(i, 15)[1], pt(i, 16)[1]) > Math.max(pt(i, 29)[1], pt(i, 30)[1], pt(i, 31)[1], pt(i, 32)[1]) - .22 * leg), lean = hnd.length * dtr > .25 ? anMed(hnd.map(i => shC(i)[0] - hipC(i)[0])) : 0;
  if (Math.abs(lean) > .3 * leg) dir = Math.sign(lean);
  const trunk = i => { const h = hipC(i), s = shC(i); return anVA((s[0] - h[0]) * dir, h[1] - s[1]); };
  const thigh = (i, s) => { const h = pt(i, AN_SIDE[s].hip), k = pt(i, AN_SIDE[s].knee); return anVA((k[0] - h[0]) * dir, k[1] - h[1]); };
  const shin = (i, s) => { const a = pt(i, AN_SIDE[s].ank), k = pt(i, AN_SIDE[s].knee); return anVA((k[0] - a[0]) * dir, a[1] - k[1]); };
  const Wp = i => P.F[i]?.w, J3 = (i, s, k) => Wp(i)?.[AN_SIDE[s][k]];
  // v237 : le genou et le coude se lisent dans l'image quand on filme de côté. La 3D de MediaPipe s'y trompe de 15 à 20° (vérifié sur de vraies vidéos) ;
  // elle ne sert que de biais, où l'angle vu dans l'image est écrasé.
  const shR = anMed(idx.map(i => Math.abs(pt(i, 11)[0] - pt(i, 12)[0]) / (anDist(shC(i), hipC(i)) || 1)));
  const ang3 = (i, s, a, b, c) => { const q = shR > .45 ? anA3w(J3(i, s, a), J3(i, s, b), J3(i, s, c)) : NaN; return Number.isFinite(q) ? q : anA3(pt(i, AN_SIDE[s][a]), pt(i, AN_SIDE[s][b]), pt(i, AN_SIDE[s][c])); };
  const knee = (i, s) => ang3(i, s, 'hip', 'knee', 'ank'), elbA = (i, s) => ang3(i, s, 'sh', 'el', 'wr');
  const ankA = (i, s) => anA3(pt(i, AN_SIDE[s].knee), pt(i, AN_SIDE[s].ank), pt(i, AN_SIDE[s].toe));
  const armA = (i, s) => { const h = pt(i, AN_SIDE[s].sh), e = pt(i, AN_SIDE[s].el); return anVA((e[0] - h[0]) * dir, e[1] - h[1]); };
  const head = i => { const s = shC(i), h = hipC(i), e = anMid(pt(i, 7), pt(i, 8)); return anVA((e[0] - s[0]) * dir, s[1] - e[1]) - anVA((s[0] - h[0]) * dir, h[1] - s[1]); };
  // Les appuis : le pied au plus bas de sa trajectoire, presque immobile (caméra fixe : aussi immobile de côté).
  const win = Math.max(2, Math.ceil(.35 / dtr)), tol = .05 * leg, RD = anRad(dtr), C = [];
  if (!moving) C.push(...anaStay(P, leg, dir, dtr)); else for (const s of ['G', 'D']) {
    const y = L.map((p, i) => p ? foot(i, s)[1] : NaN), x = L.map((p, i) => p ? foot(i, s)[0] : NaN), hxs = L.map((p, i) => p ? hipC(i)[0] : NaN), st = [];
    // v256 : les vitesses se prennent sur la même durée à toutes les cadences (à 240, d'une image à l'autre, le tremblement du bonhomme dépasse le mouvement).
    for (let i = 1; i < n - 1; i++) { if (!ok[i] || !ok[i - 1] || !ok[i + 1]) { st.push(false); continue; } let D = 1; while (D < RD && ok[i - D - 1] && ok[i + D + 1]) D++;
      let g = -1e9; for (let j = Math.max(0, i - win); j <= Math.min(n - 1, i + win); j++) if (Number.isFinite(y[j])) g = Math.max(g, y[j]);
      const vy = Math.abs(y[i + D] - y[i - D]) / 2 / D / leg / dtr, vx = Math.abs(x[i + D] - x[i - D]) / 2, vh = Math.abs(hxs[i + D] - hxs[i - D]) / 2;
      st.push(y[i] >= g - tol && vy < 2.2 && (!moving || vx < .45 * vh + .01 * leg)); }
    st.unshift(false); st.push(false);
    for (let i = 1; i < n - 1; i++) if (!st[i] && st[i - 1]) { let j = i; while (j < n && !st[j]) j++; if (j < n && j - i <= RD) for (let q = i; q < j; q++) st[q] = true; }
    for (let i = 0; i < n; i++) if (st[i]) { let j = i; while (j + 1 < n && st[j + 1]) j++; if (i > 1 && j < n - 2 && (dtr > .02 || (j - i + 1) * dtr >= .045)) C.push({s, a: i, b: j}); i = j; }
  }
  // Les appuis marqués à la main (Pose du pied / Le pied décolle) remplacent ceux trouvés seuls.
  const M = v.m || {}, near = t => { let bi = 0, bd = 1e9; L.forEach((p, i) => { const d = Math.abs(P.F[i].t - t); if (d < bd) { bd = d; bi = i; } }); return bi; };
  let manual = false;
  if ((M.poses || []).length >= 2) { const O = (M.offs || []).slice().sort((a, b) => a - b), Cm = [];
    // v222 : avec la position du pied au sol (M.sx, trouvée sur la silhouette), la jambe d'appui est celle dont le pied
    // est le plus près de ce point (MediaPipe inverse parfois gauche et droite de côté) ; sinon, le pied le plus bas.
    // Appuis de la silhouette : chaque pose a son propre décollage (au traîneau, les deux pieds sont parfois au sol ensemble).
    for (const [t, sx, of, side, tm, t0, mx, fe] of M.poses.map((t, k) => [t, M.sx?.[k], M.sx ? M.offs?.[k] : null, M.ss?.[k], M.tm?.[k], M.t0?.[k], M.mx?.[k], M.fe?.[k]]).sort((a, b) => a[0] - b[0])) { const o = of > t && (of - t) / slow < .7 ? of : O.find(x => x > t && (x - t) / slow < .5); if (o == null) continue; let a = near(t), noA = false; const b = Math.max(a, near(o) - 1);
      // v256 : le pied était déjà posé quand le bonhomme a été trouvé. La pose et le décollage sont lus sur l'image : l'appui compte et sa durée est vraie. Ses angles à la pose, eux, ne se lisent pas.
      if (!ok[a]) { if (fe == null) continue; while (a < b && !ok[a]) a++; if (!ok[a]) continue; noA = true; }
      const hasX = Number.isFinite(sx); Cm.push({s: side || (hasX ? (Math.abs(foot(a, 'G')[0] - sx) <= Math.abs(foot(a, 'D')[0] - sx) ? 'G' : 'D') : foot(a, 'G')[1] > foot(a, 'D')[1] ? 'G' : 'D'), a, b, tm: tm ?? (o - t) / slow, t0, mx, fe, noA, sx: hasX ? sx : null}); }
    if (Cm.length >= 2) { C.length = 0; C.push(...Cm); manual = true; } }
  C.sort((p, q) => p.a - q.a);
  const go = moving || lean ? anaGo(L, ok, leg, dtr, dir, P.F0 ? anaSmooth(P.F0, dtr) : L, P.F) : null, iGo = go ? Math.max(go.iT ?? -1, go.iH) : -1;
  { const keep = C.filter(c => (c.tm ?? (c.b - c.a + 1) * dtr) <= (c.sx != null ? .65 : .45) && (manual && !M.sx || (c.a + c.b) / 2 > iGo)); C.length = 0; C.push(...keep); }
  const real = i => P.F[i].t / slow, prec = Math.round(dtr * 1000);
  // Les hanches à l'instant de la pose, estimé entre deux images (à 30 images/s elles avancent de 20 cm d'une image à l'autre).
  const hipT = (i, t0) => { const h = hipC(i)[0]; if (t0 == null || !i || !ok[i - 1]) return h; const f = clamp((P.F[i].t - t0) / (P.F[i].t - P.F[i - 1].t || 1), 0, 1); return h + (hipC(i - 1)[0] - h) * f; };
  const S = C.map((c, k) => { const o = c.s === 'G' ? 'D' : 'G', nx = C[k + 1], i = c.a, end = nx ? nx.a : Math.min(n - 1, c.b + win);
    let tl = -90, hk = 180, rk = 180, amx = -180, amn = 180, el = []; for (let j = c.a; j <= end; j++) if (ok[j]) { tl = Math.max(tl, thigh(j, o)); if (j <= c.b && thigh(j, o) < 10) hk = Math.min(hk, knee(j, o)); rk = Math.min(rk, knee(j, o));
      for (const sd of ['G', 'D']) { const a = armA(j, sd); amx = Math.max(amx, a); amn = Math.min(amn, a); el.push(elbA(j, sd)); } }
    if (c.noA) return {n: k + 1, s: c.s, t: c.t0 / slow, ct: c.tm, td: NaN, shin: NaN, knee: NaN, sep: NaN, trunk: NaN, head: NaN, tl, hk, rk, ank: NaN, hipx: ok[c.b] ? -thigh(c.b, c.s) : NaN, arm: amx - amn, elb: anMed(el)};
    return {n: k + 1, s: c.s, t: real(i), ct: c.tm ?? (c.b - c.a + 1) * dtr, td: ((c.mx ?? c.sx ?? foot(i, c.s)[0]) - hipT(i, c.t0)) * dir / legT, shin: shin(i, c.s), knee: knee(i, c.s),
      sep: Math.abs(thigh(i, c.s) - thigh(i, o)), trunk: trunk(i), head: head(i), tl, hk, rk, ank: ankA(i, c.s), hipx: ok[c.b] ? -thigh(c.b, c.s) : NaN, arm: amx - amn, elb: anMed(el)}; });
  // v241 : chaque appui relu sur toutes les foulées superposées (pose et décollage entre deux images, angles à ces instants exacts).
  const acc0 = v.phase && v.phase !== 'auto' ? v.phase === 'depart' || v.phase === 'acc' : !!go || anMed(S.map(x => x.trunk)) > 22;
  const FI = cycSteps(P, C, S, {slow, dir, leg: legT, acc: acc0, man: manual && !M.sx, from: iGo >= 0 ? P.F[Math.min(n - 1, iGo)].t / slow : null}), fine = L => { const q = FI ? L.filter(x => x.e) : L; return q.length >= 3 ? q : L; };
  // Un appui coupé (le coureur entre dans l'image ou en sort, pied au sol) : ses angles se lisent, pas sa durée. Avant, elle faussait la moyenne.
  if (!manual || M.sx) { const a = P.F[idx[0]].t + .1 * P.step, b = P.F[idx.at(-1)].t - .1 * P.step, X = S.filter((x, k) => { const c = C[k]; return !!x.cut || c.fe == null && (c.t0 != null ? c.t0 < a || c.t0 + c.tm * slow > b : c.a <= idx[0] || c.b >= idx.at(-1)); }); if (S.length - X.length >= 2) X.forEach(x => { x.ct = NaN; }); }
  // La position « prêt » (dernier moment immobile, une main au sol) et la sortie.
  let set = null, G = null; if (go) { const R3 = x => Number.isFinite(x) ? +x.toFixed(3) : null; G = {h: R3(real(go.iH)), t: R3(real(go.iT))};
    if (go.iS != null) { const i = go.iS, f = go.front, o = f === 'G' ? 'D' : 'G', low = pt(i, 15)[1] > pt(i, 16)[1] ? 15 : 16, w = pt(i, low), s = shC(i), arm = anDist(pt(i, low - 4), pt(i, low)) || leg / 2; set = {i, off: (s[0] - w[0]) * dir / arm};
      const e = go.iT, toe = pt(e, AN_SIDE[f].toe), q = [toe, pt(e, AN_SIDE[o].toe)].sort((p, r) => (p[0] - r[0]) * dir)[0], se = shC(e);
      const Z = []; for (let j = i; j >= 0 && (i - j) * dtr <= .4; j--) if (ok[j] && anDist(hipC(j), hipC(i)) < .03 * leg && anDist(shC(j), shC(i)) < .04 * leg) Z.push(j); const zm = fn => anMed(Z.map(fn));
      set.off = zm(j => (shC(j)[0] - pt(j, low)[0]) * dir / (anDist(pt(j, low - 4), pt(j, low)) || arm)) || set.off;
      Object.assign(G, {s: R3(real(i)), m: R3(real(go.iM)), t: R3(real(e)), front: f, kf: Math.round(zm(j => knee(j, f))), kr: Math.round(zm(j => knee(j, o))), sh: Math.round(set.off * 100), tr: Math.round(zm(j => Math.atan2(shC(j)[1] - hipC(j)[1], (shC(j)[0] - hipC(j)[0]) * dir) * 180 / Math.PI)),
        push: +((e - go.iM + 1) * dtr).toFixed(3), line: Math.round(90 - anVA((se[0] - q[0]) * dir, q[1] - se[1])), trunk: Math.round(trunk(e))}); } }
  // Échelle image par image : la jambe tendue la plus longue autour de l'image (≈ 0,49 × taille). Si Oscar s'approche ou
  // s'éloigne de la caméra (parallaxe, couloir pas parallèle à l'image), l'échelle suit, et les distances restent justes.
  const w2 = Math.max(2, Math.ceil(.5 / dtr)), legPx = L.map((p, i) => p ? Math.max(anDist(pt(i, 23), pt(i, 27)), anDist(pt(i, 24), pt(i, 28))) : NaN);
  const ppm = i => { let m = 0; for (let j = Math.max(0, i - w2); j <= Math.min(n - 1, i + w2); j++) if (Number.isFinite(legPx[j])) m = Math.max(m, legPx[j]); return m / (.49 * anH()); };
  const lens = []; for (let k = 0; k + 1 < S.length; k++) { const a = C[k], b = C[k + 1], dt = S[k + 1].t - S[k].t; if (!moving || dt < .15 || dt > .7) continue;
    const s = (ppm(a.a) + ppm(b.a)) / 2; if (s > 0) lens.push(((b.sx ?? foot(b.a, b.s)[0]) - (a.sx ?? foot(a.a, a.s)[0])) * dir / s); }
  const dts = S.slice(1).map((x, k) => x.t - S[k].t).filter(d => d >= .15 && d <= .7), len = anMed(lens.filter(x => x > .3 && x < 3.2));
  const drift = S.length >= 2 && ppm(C[0].a) ? Math.abs(ppm(C.at(-1).a) / ppm(C[0].a) - 1) : 0;
  // Les appuis tout au bord de l'image sont vus de biais par l'objectif : on les écarte des moyennes s'il en reste assez.
  const Sc = S.filter((x, k) => { const fx0 = C[k].sx ?? foot(C[k].a, C[k].s)[0]; return fx0 > .08 * P.W && fx0 < .92 * P.W; }), SS = fine(Sc.length >= 3 ? Sc : S);
  const view = {q: shR > .45 || drift > .15 ? 'biais' : shR > .3 || drift > .08 ? 'moyenne' : 'bonne', sh: +shR.toFixed(2), drift: +drift.toFixed(2), edge: S.length - SS.length};
  const tr = anMed(SS.map(x => x.trunk)), ph = v.phase && v.phase !== 'auto' ? v.phase : go ? 'depart' : tr > 22 ? 'acc' : 'vmax', acc = ph === 'depart' || ph === 'acc';
  const R = [], T = L => L.filter(Boolean), cts = fine(S).map(x => x.ct).filter(Number.isFinite), fq = dts.length >= 2 ? 1 / anMed(dts) : NaN;
  const pr = FI ? dtr > .006 ? ` · précision ± ${FI.ms} ms` : '' : dtr > .02 ? ` · précision ± ${prec} ms (filme au ralenti pour mieux)` : '';
  if (set) R.push(anRow('set', 'Épaules au-dessus des mains', set.off, `${set.off > 0 ? 'devant' : 'derrière'} de ${Math.round(Math.abs(set.off) * 100)} % du bras`, set.off >= -.03 && set.off <= .15 ? 'good' : 'warn', 'juste au-dessus, au plus 15 % du bras devant'));
  if (S.length) {
    const ctm = anMean(cts);
    R.push(acc ? anRow('ct', 'Temps de contact (premiers appuis)', ctm, Math.round(ctm * 1000) + ' ms' + pr, anLv(ctm, .2, .25), '0,17 à 0,23 s au départ') : anRow('ct', 'Temps de contact', ctm, Math.round(ctm * 1000) + ' ms' + pr, anLv(ctm, .11, .13), 'moins de 0,11 s à vitesse max (meilleurs : 0,08 à 0,10)'));
    if (Number.isFinite(fq)) R.push(anRow('fq', 'Fréquence de foulée', fq, fx(fq, 2) + ' pas/s', acc ? anLv(fq, 4.0, 3.6, true) : anLv(fq, 4.4, 4.1, true), acc ? '3,8 à 4,4 pas/s en accélération' : '4,3 à 4,7 pas/s (bon national)'));
    const S3 = ph === 'depart' && FI && SS.length >= 3 ? SS.slice(0, 3) : SS, td = anMed(S3.map(x => x.td)); R.push(acc ? anRow('td', 'Pied posé par rapport à la hanche', td, `${td > 0 ? 'devant' : 'derrière'}, ${Math.round(Math.abs(td) * 100)} % de la jambe`, anLv(td, .05, .15), 'sous ou derrière la hanche au départ')
      : anRow('td', 'Pied posé devant la hanche', td, `${Math.round(td * 100)} % de la longueur de jambe`, anLv(td, .3, .4), 'au plus 30 % de la jambe (≈ 25 à 35 cm)'));
    const sh = anMed(S3.map(x => x.shin)); R.push(acc ? anRow('shin', 'Tibia à la pose', sh, `${Math.round(sh)}° vers l'avant`, anLv(sh, 35, 20, true), '40 à 50° vers l\'avant au 1er appui') : anRow('shin', 'Tibia à la pose', sh, `${sh >= 0 ? Math.round(sh) + '° vers l\'avant' : Math.round(-sh) + '° vers l\'arrière (cheville devant le genou)'}`, anLv(sh, -5, -12, true), 'proche de la verticale'));
    if (!acc) { const kn = anMed(SS.map(x => x.knee)); R.push(anRow('knee', 'Genou à la pose', kn, Math.round(kn) + '°', kn >= 145 && kn <= 168 ? 'good' : kn >= 138 && kn <= 175 ? 'warn' : 'bad', '150 à 160°'));
      const sp = anMed(SS.map(x => x.sep)); R.push(anRow('sep', 'Écart des cuisses à la pose', sp, Math.round(sp) + '°', anLv(sp, 20, 35), 'genou libre à côté du genou d\'appui (≤ 20°)'));
      const tl = anMed(SS.map(x => x.tl)); R.push(anRow('thigh', 'Cuisse libre au plus haut', tl, `${Math.round(90 - tl)}° sous l'horizontale`, anLv(90 - tl, 20, 35), 'presque horizontale (≤ 20° dessous)'));
      R.push(anRow('trunk', 'Tronc à vitesse max', tr, Math.round(tr) + '° vers l\'avant', tr >= -3 && tr <= 12 ? 'good' : tr <= 20 ? 'warn' : 'bad', '0 à 10°, stable')); }
    if (acc) { const t1 = S[0].trunk; if (ph === 'depart' && Number.isFinite(t1)) R.push(anRow('trunk1', 'Tronc au 1er appui', t1, Math.round(t1) + '° (par rapport à la verticale)', t1 >= 40 && t1 <= 60 ? 'good' : t1 >= 30 && t1 <= 70 ? 'warn' : 'bad', '40 à 50°'));
      const k4 = S.filter(x => Number.isFinite(x.trunk)).slice(0, 5); if (k4.length >= 3) { const drop = FI ? -anSlope(k4.map(x => x.trunk)) : (k4[0].trunk - k4.at(-1).trunk) / (k4.length - 1); R.push(anRow('rise', 'Redressement du tronc', drop, `${fx(drop, 1)}° par appui (${Math.round(k4[0].trunk)}° → ${Math.round(k4.at(-1).trunk)}°)`, drop < 1 ? 'none' : anLv(drop, 5, 8), '2 à 4° par appui, régulier')); }
      const hk = S.slice(0, 4).filter(x => x.hk < 180).map(x => x.hk); if (hk.length >= 2) { const m = anMed(hk); R.push(anRow('heel', 'Talon de la jambe libre', m, `genou fermé à ${Math.round(m)}°${m < 45 ? ' : talon vers la fesse' : ''}`, anLv(m, 0, 0) && (m >= 55 ? 'good' : m >= 45 ? 'warn' : 'bad'), 'talon bas, genou qui avance (≥ 55°)')); } }
    // Les autres articulations : cheville, hanche à la poussée, retour de la jambe, bras et coudes.
    const ak = anMed(SS.map(x => x.ank)); if (Number.isFinite(ak)) R.push(anRow('ank', 'Cheville à la pose', ak, `${Math.round(ak)}° entre tibia et pied`, anLv(ak, 110, 120), 'pied « armé », pointe relevée : 95 à 110°'));
    const hx = anMed(SS.map(x => x.hipx)); if (Number.isFinite(hx)) R.push(acc ? anRow('hipx', 'Hanche à la fin de la poussée', hx, `cuisse ${Math.abs(Math.round(hx))}° ${hx < 0 ? 'devant' : 'derrière'} la verticale`, anLv(hx, 25, 15, true), 'poussée complète : 25° ou plus derrière')
      : anRow('hipx', 'Hanche à la fin de la poussée', hx, `cuisse ${Math.abs(Math.round(hx))}° ${hx < 0 ? 'devant' : 'derrière'} la verticale`, anLv(hx, 22, 30), 'à vitesse max : pied qui quitte vite le sol, 22° au plus'));
    if (!acc) { const rk = anMed(SS.map(x => x.rk).filter(x => x < 180)); if (Number.isFinite(rk)) R.push(anRow('rk', 'Retour de la jambe libre', rk, `genou fermé à ${Math.round(rk)}°`, anLv(rk, 45, 60), 'talon près de la fesse : 45° ou moins (jambe courte = retour rapide)')); }
    const am = anMed(fine(S).map(x => x.arm)); if (Number.isFinite(am)) R.push(anRow('arm', 'Amplitude des bras', am, `${Math.round(am)}° d'avant en arrière`, anLv(am, 90, 70, true), '90° ou plus, mains du menton à la hanche'));
    const eb = anMed(fine(S).map(x => x.elb)); if (Number.isFinite(eb)) R.push(anRow('elb', 'Coudes', eb, `${Math.round(eb)}° en moyenne`, eb >= 70 && eb <= 115 ? 'good' : acc ? 'none' : eb >= 55 && eb <= 135 ? 'warn' : 'bad', acc ? 'au départ : 90° devant, ouvert derrière' : 'fléchis autour de 90° (70 à 115°)'));
    const hd = anMed(S.slice(0, acc ? 4 : 99).map(x => x.head)); R.push(anRow('head', 'Tête', hd, hd < -10 ? `relevée de ${Math.round(-hd)}° par rapport au dos` : 'dans l\'alignement du dos', hd >= -20 ? 'good' : hd >= -32 ? 'warn' : 'bad', 'alignée avec le tronc'));
    const gd = dtr <= .02 ? anSides(S, 'ct', acc) : null;
    if (gd) { const a = gd.G, b = gd.D, gap = Math.abs(a - b) / Math.max(a, b) * 100; R.push(anRow('sym', 'Contact gauche / droite', gap, `G ${Math.round(a * 1000)} · D ${Math.round(b * 1000)} ms (${Math.round(gap)} %)`, anLv(gap, 8, 15), 'moins de 8 % d\'écart')); }
  }
  return {at: Date.now(), kind: 'run', ph, manual, prec, ...(FI ? {pct: FI.ms, fine: 1} : {}), view, ...(G ? {go: G} : {}), dir, key: {ct: S.length ? +anMean(cts).toFixed(3) : null, fq: Number.isFinite(fq) ? +fq.toFixed(2) : null, len: Number.isFinite(len) ? +len.toFixed(2) : null, spd: Number.isFinite(len) && Number.isFinite(fq) ? +(len * fq).toFixed(2) : null}, steps: S.map(x => ({n: x.n, s: x.s, t: +x.t.toFixed(3), ct: Number.isFinite(x.ct) ? +x.ct.toFixed(3) : null, td: +x.td.toFixed(2), shin: Math.round(x.shin), knee: Math.round(x.knee), sep: Math.round(x.sep), trunk: Math.round(x.trunk), ank: Math.round(x.ank), hipx: Math.round(x.hipx), elb: Math.round(x.elb)})), rows: T(R).map(r => { const E2 = {thigh: 'tl', heel: 'hk', trunk1: 'trunk'}, e = FI ? r.k === 'fq' ? .1 : r.k === 'rise' ? 1.5 : r.k === 'sym' ? 100 * .006 * Math.sqrt(1 / Math.max(1, S.filter(x => x.s === 'G').length) + 1 / Math.max(1, S.filter(x => x.s === 'D').length)) / Math.max(.05, anMean(cts)) : anMed(fine(S).map(x => x.e?.[E2[r.k] || r.k])) : NaN; return Number.isFinite(e) ? {...r, e: +e.toFixed(r.k === 'td' || r.k === 'ct' ? 3 : 1)} : r; }).map(r => { const m = RUN_LIM[r.k]; return m && Number.isFinite(r.v) && (r.v < m[0] || r.v > m[1]) ? {...r, u: 1} : r; }), err: S.length ? '' : 'Aucun appui trouvé : filme de côté, caméra fixe, ou marque les appuis à la main.'};
}
function anaLift(v, P) {
  const L = anaSmooth(P.F), n = L.length, slow = +v.slow || 1, dtr = P.step / slow, ok = L.map(Boolean), ex = v.ex || 'squat', front = v.view === 'front';
  const idx = [...Array(n).keys()].filter(i => ok[i]); if (idx.length < 8) return {err: 'Le corps n\'est pas assez visible sur la vidéo.'};
  const vis = s => anMean(idx.map(i => L[i][AN_SIDE[s].knee][2] + L[i][AN_SIDE[s].hip][2] + L[i][AN_SIDE[s].ank][2])), s = vis('G') >= vis('D') ? 'G' : 'D', J = AN_SIDE[s];
  const pt = (i, j) => L[i][j], leg = anMed(idx.map(i => anDist(pt(i, J.hip), pt(i, J.ank)))), thighL = anMed(idx.map(i => anDist(pt(i, J.hip), pt(i, J.knee))));
  const toeAhead = anMean(idx.map(i => pt(i, J.toe)[0] - pt(i, J.heel)[0])), dir = toeAhead >= 0 ? 1 : -1;
  const trunk = i => anVA((pt(i, J.sh)[0] - pt(i, J.hip)[0]) * dir, pt(i, J.hip)[1] - pt(i, J.sh)[1]);
  const shin = i => anVA((pt(i, J.knee)[0] - pt(i, J.ank)[0]) * dir, pt(i, J.ank)[1] - pt(i, J.knee)[1]);
  const knee = i => anA3(pt(i, J.hip), pt(i, J.knee), pt(i, J.ank)), hipA = i => anA3(pt(i, J.sh), pt(i, J.hip), pt(i, J.knee));
  const hy = L.map((p, i) => p ? (pt(i, 23)[1] + pt(i, 24)[1]) / 2 : NaN), sy = L.map((p, i) => p ? (pt(i, 11)[1] + pt(i, 12)[1]) / 2 : NaN);
  const w = Math.max(2, Math.ceil(.35 / dtr)), prom = (ex === 'jump' ? .15 : .2) * leg, up = ex === 'hipthrust';
  const sig = hy.map(y => up ? -y : y), ext = [];
  for (const i of idx) { let isMax = true, lo = Infinity; for (let j = Math.max(0, i - w); j <= Math.min(n - 1, i + w); j++) if (Number.isFinite(sig[j]) && sig[j] > sig[i]) isMax = false;
    for (let j = Math.max(0, i - 4 * w); j <= Math.min(n - 1, i + 4 * w); j++) if (Number.isFinite(sig[j])) lo = Math.min(lo, sig[j]);
    if (isMax && sig[i] - lo > prom && !ext.some(e => Math.abs(e - i) < w)) ext.push(i); }
  const R = [], reps = [];
  const topAfter = (i, lim) => { let b = i; for (let j = i; j <= Math.min(n - 1, lim); j++) if (Number.isFinite(sig[j]) && sig[j] < sig[b]) b = j; return b; };
  const topBefore = (i, lim) => { let b = i; for (let j = i; j >= Math.max(0, lim); j--) if (Number.isFinite(sig[j]) && sig[j] < sig[b]) b = j; return b; };
  // La barre suivie donne les vraies répétitions (le bas, le début de la descente, la fin de la montée) : le bonhomme s'y cale.
  // Sans barre, on les cherche sur la hanche.
  const tOf = i => P.F[i].t / slow, near = t => { let b = -1; for (const i of idx) if (b < 0 || Math.abs(tOf(i) - t) < Math.abs(tOf(b) - t)) b = i; return b; };
  if (Array.isArray(v.bot) && v.bot.length) for (const q of v.bot) { const i = near(q.tl), t0 = near(q.t0), t1 = near(q.tb); if (i < 0) continue;
    reps.push({i, t0, t1, asc: q.tb - q.ta, desc: q.tl - q.t0, vel: q.tb > q.ta ? Math.abs(hy[i] - hy[t1]) / leg / (q.tb - q.ta) : NaN, gap: Math.abs(tOf(i) - q.tl)}); }
  else ext.forEach((i, k) => { const t0 = topBefore(i, k ? ext[k - 1] : 0), t1 = topAfter(i, k + 1 < ext.length ? ext[k + 1] : n - 1);
    const rise = Math.abs(hy[i] - hy[t1]) / leg, asc = (t1 - i) * dtr, desc = (i - t0) * dtr; reps.push({i, t0, t1, asc, desc, vel: asc > 0 ? rise / asc : NaN}); });
  if (front) {
    const valg = i => { const mx = (pt(i, 23)[0] + pt(i, 24)[0]) / 2, hw = Math.abs(pt(i, 23)[0] - pt(i, 24)[0]) || leg / 3, out = {};
      for (const q of ['G', 'D']) { const Q = AN_SIDE[q], h = pt(i, Q.hip), a = pt(i, Q.ank), k = pt(i, Q.knee), f = (k[1] - h[1]) / ((a[1] - h[1]) || 1), lx = h[0] + (a[0] - h[0]) * f;
        out[q] = (Math.abs(lx - mx) - Math.abs(k[0] - mx)) / hw; } return out; };
    // Par répétition : la valeur médiane du bas jusqu'à mi-montée (un point mal repéré ne fait pas l'alerte), puis la pire répétition.
    const worst = {G: -9, D: -9}, visOk = j => [23, 24, 25, 26, 27, 28].every(q => L[j][q][2] > .5);
    for (const r of reps) { const fr = []; for (let j = r.i; j <= r.i + Math.ceil((r.t1 - r.i) / 2); j++) if (ok[j] && visOk(j)) fr.push(valg(j)); if (fr.length < 2) continue;
      for (const q of ['G', 'D']) worst[q] = Math.max(worst[q], anMed(fr.map(o => o[q]))); }
    if (reps.length) for (const q of ['G', 'D']) R.push(anRow('valgus', `Genou ${q === 'G' ? 'gauche' : 'droit'} qui rentre`, worst[q], worst[q] > .04 ? `rentre de ${Math.round(worst[q] * 100)} % de la largeur du bassin` : 'reste dans l\'axe', anLv(worst[q], .08, .15), 'au-dessus du pied (≤ 8 %)'));
  } else if (ex === 'clean') {
    let pk = idx[0]; for (const i of idx) if (hy[i] < hy[pk]) pk = i;
    let kx = 0, hx = 0; for (let j = Math.max(0, pk - 3); j <= Math.min(n - 1, pk + 1); j++) if (ok[j]) { kx = Math.max(kx, knee(j)); hx = Math.max(hx, hipA(j)); }
    R.push(anRow('ext', 'Extension du genou au 2e tirage', kx, Math.round(kx) + '°', anLv(kx, 165, 155, true), '165° ou plus'), anRow('exth', 'Extension de la hanche', hx, Math.round(hx) + '°', anLv(hx, 172, 162, true), '175° ou plus'));
    let ct = pk; for (let j = pk; j < Math.min(n, pk + Math.ceil(1 / dtr)); j++) if (ok[j] && hy[j] > hy[ct]) ct = j;
    const kc = knee(ct); R.push(anRow('catch', 'Réception', kc, `genou à ${Math.round(kc)}°, ${fx((ct - pk) * dtr, 2)} s après l'extension`, kc <= 130 ? 'good' : kc <= 150 ? 'warn' : 'bad', 'demi-squat stable (genou ≤ 130°)'));
  } else if (ex === 'hipthrust') {
    if (reps.length) { const hA = anMed(reps.map(r => hipA(r.i))), sh = anMed(reps.map(r => shin(r.i)));
      R.push(anRow('ext', 'Hanche en haut', hA, Math.round(hA) + '°', hA >= 168 && hA <= 192 ? 'good' : hA >= 160 ? 'warn' : 'bad', '180° : tronc et cuisse alignés, sans cambrer'), anRow('shin', 'Tibia en haut', sh, Math.round(Math.abs(sh)) + '° de la verticale', anLv(Math.abs(sh), 10, 18), 'vertical')); }
  } else if (ex === 'jump') {
    if (reps.length) { const r = reps[0], kc = knee(r.i); R.push(anRow('depth', 'Contre-mouvement', kc, `genou à ${Math.round(kc)}°`, kc >= 80 && kc <= 120 ? 'good' : kc >= 65 ? 'warn' : 'bad', '90 à 110°, rapide'), anRow('desc', 'Durée de la descente', r.desc, fx(r.desc, 2) + ' s', anLv(r.desc, .5, .7), 'moins de 0,5 s'));
      const fy = L.map((p, i) => p ? Math.max(pt(i, 31)[1], pt(i, 32)[1]) : NaN), g = Math.max(...fy.filter(Number.isFinite)); let a = -1, b = -1;
      for (let j = r.i; j < n; j++) { if (fy[j] < g - .06 * leg) { if (a < 0) a = j; b = j; } else if (a >= 0) break; }
      if (a > 0) { const tf = (b - a + 1) * dtr, h = 9.81 * tf * tf / 8 * 100; R.push(anRow('fly', 'Hauteur (temps de vol)', h, `${fx(h, 1)} cm (vol ${Math.round(tf * 1000)} ms)`, 'good', 'précision ± ' + Math.round(dtr * 1000) + ' ms')); } }
  } else if (reps.length) {
    const B = reps.map(r => r.i), kn = anMed(B.map(knee)), tr = anMed(B.map(trunk)), sh = anMed(B.map(shin));
    if (/squat/.test(ex) || ex === 'lunge') {
      const dp = anMed(B.map(i => (pt(i, J.hip)[1] - pt(i, J.knee)[1]) / thighL));
      if (ex === 'halfsquat') R.push(anRow('depth', 'Profondeur (genou au bas)', kn, Math.round(kn) + '°', kn >= 85 && kn <= 115 ? 'good' : kn >= 75 && kn <= 125 ? 'warn' : 'bad', '90 à 110° pour le sprint'));
      else if (ex !== 'lunge') R.push(anRow('depth', 'Profondeur', dp, dp >= -.02 ? 'hanche sous le genou' : `hanche ${Math.round(-dp * 100)} % de cuisse au-dessus du genou`, anLv(-dp, .02, .15), 'pli de hanche sous le haut du genou'));
      R.push(anRow('par', 'Tronc et tibia', Math.abs(tr - sh), `tronc ${Math.round(tr)}° · tibia ${Math.round(sh)}° (écart ${Math.round(Math.abs(tr - sh))}°)`, anLv(Math.abs(tr - sh), 15, 25), 'parallèles (écart ≤ 15°)'));
      R.push(anRow('shin', 'Avancée du genou (tibia)', sh, Math.round(sh) + '° vers l\'avant', ex === 'lunge' ? (sh <= 32 ? 'good' : 'warn') : anLv(sh, 20, 12, true), ex === 'lunge' ? '10 à 30°' : '25 à 40° : sinon cheville raide ?'));
      const hl = anMed(reps.map(r => (pt(r.t0, J.heel)[1] - pt(r.i, J.heel)[1]) / leg)); R.push(anRow('heel', 'Talons', hl, hl > .03 ? 'le talon décolle' : 'au sol', anLv(hl, .03, .06), 'au sol'));
    } else {
      if (ex === 'deadlift') { const hf = anMean(reps.map(r => { const tot = hy[r.i] - hy[r.t1]; if (tot <= 0) return NaN; let j = r.i; while (j < r.t1 && hy[r.i] - hy[j] < .3 * tot) j++; const s0 = sy[r.i] - sy[j]; return s0 / ((hy[r.i] - hy[j]) || 1); }));
        R.push(anRow('hipfirst', 'Hanches et épaules au décollage', hf, hf >= .75 ? 'montent ensemble' : `les épaules montent ${Math.round(hf * 100)} % de la hanche : les hanches partent d'abord`, anLv(hf, .75, .5, true), 'montent au même rythme')); }
      if (ex === 'rdl') R.push(anRow('knee', 'Genou pendant la bascule', kn, Math.round(kn) + '°', kn >= 145 ? 'good' : kn >= 130 ? 'warn' : 'bad', '150 à 170°, fixe'));
      R.push(anRow('trunk', 'Tronc au bas', tr, Math.round(tr) + '° vers l\'avant', 'good', 'selon la souplesse des ischios'));
    }
  }
  if (reps.length >= 2 && !['clean', 'jump'].includes(ex)) { const V = reps.map(r => r.vel).filter(Number.isFinite), loss = V.length >= 2 ? (1 - V.at(-1) / Math.max(...V)) * 100 : NaN;
    if (Number.isFinite(loss)) R.push(anRow('vloss', 'Perte de vitesse (dernière répétition)', loss, `${Math.round(loss)} % plus lente que la plus rapide`, anLv(loss, 15, 25), 'moins de 20 % en force et puissance'));
    R.push(anRow('tempo', 'Tempo moyen', anMean(reps.map(r => r.asc)), `descente ${fx(anMean(reps.map(r => r.desc)), 1)} s · montée ${fx(anMean(reps.map(r => r.asc)), 2)} s`, 'good', 'montée la plus rapide possible')); }
  // « À confirmer » : une mesure qui dépend d'un point du corps mal vu au bas de la répétition (genou caché, filmé de dos…),
  // ou un bas de répétition sans image du bonhomme à moins de 0,1 s.
  const NEED = {depth: ['hip', 'knee'], par: ['sh', 'hip', 'knee', 'ank'], shin: ['knee', 'ank'], heel: ['heel'], knee: ['hip', 'knee', 'ank'], trunk: ['sh', 'hip'], hipfirst: ['sh', 'hip'], ext: ['hip', 'knee', 'ank'], exth: ['sh', 'hip', 'knee'], catch: ['hip', 'knee', 'ank']};
  const seen = js => reps.length ? anMed(reps.map(r => r.gap > .1 ? 0 : Math.min(...js.map(j => L[r.i][J[j]][2])))) >= .5 : true;
  for (const r of R) if (r && NEED[r.k] && !seen(NEED[r.k])) r.u = 1;
  return {at: Date.now(), kind: 'lift', ex, side: s, bar: Array.isArray(v.bot) && v.bot.length ? 1 : 0, reps: reps.map((r, k) => ({n: k + 1, t: +(P.F[r.i].t / slow).toFixed(2), desc: +r.desc.toFixed(2), asc: +r.asc.toFixed(2), knee: Math.round(knee(r.i)), trunk: Math.round(trunk(r.i))})), rows: R.filter(Boolean),
    err: reps.length || ex === 'clean' ? '' : 'Aucune répétition trouvée : filme tout le corps, de côté, caméra fixe.'};
}
// Un chiffre qu'aucun coureur ne peut faire vient d'une image mal lue : « à confirmer », jamais un point fort ni faible.
const RUN_LIM = {ct: [.075, .45], fq: [2.4, 5.6], td: [-.45, .5], shin: [-30, 75], trunk1: [10, 80], rise: [-3, 14], trunk: [-15, 45], heel: [20, 125], knee: [105, 180], rk: [15, 120], ank: [60, 150], elb: [30, 172], hipx: [-20, 65], sym: [0, 40], arm: [45, 190], sep: [0, 95], thigh: [20, 120], head: [-60, 45]};
const anSlope = L => { const n = L.length, m = (n - 1) / 2, a = anMean(L); let u = 0, w = 0; L.forEach((y, i) => { u += (i - m) * (y - a); w += (i - m) ** 2; }); return w ? u / w : 0; };
const anaCompute = (v, P) => { let Q = P.wa != null ? {...P, F: P.F.filter(f => f.t >= P.wa - 1e-6 && f.t <= P.wb + 1e-6)} : P;
  const U = typeof anaUsable === 'function' ? anaUsable(v, Q) : null; if (U) Q = U.Q;
  const A = vKind(v) === 'lift' ? anaLift(v, Q) : anaRun(v, Q); return typeof anaRely === 'function' ? anaRely(v, Q, A, U) : A; };
const LV_SC = {good: 2, warn: 1, bad: 0}, LV_N = {good: 'Point fort', warn: 'À affiner', bad: 'Point faible'};
const LIFT_CUE = {bardev: 'Barre au-dessus du milieu du pied', barfwd: 'Ramène la barre vers toi', bloop: 'Barre collée au corps', bdrop: 'Passe vite sous la barre', vbar: 'Finis le tirage, vite et haut', depth: 'Hanches sous les genoux', par: 'Poitrine et tibias parallèles', shin: 'Genoux vers l\'avant', heel: 'Talons vissés au sol', valgus: 'Genoux au-dessus des pieds', hipfirst: 'Poitrine et hanches ensemble', knee: 'Genoux souples et fixes', ext: 'Grandis-toi jusqu\'au bout', exth: 'Hanches à fond devant', catch: 'Reçois bas et solide', vloss: 'Chaque répétition à fond', desc: 'Descends vite, repars vite', trunk: 'Dos plat, poitrine fière', fly: 'Pousse le sol, vite'};
const RUN_CUE = {sym: 'Mêmes appuis à gauche et à droite', elb: 'Coudes à 90°, mains près du corps', arm: 'Les mains vont de la poche à la joue', align: 'Corps en ligne, pousse derrière'};
const anCue = (kind, k, axe) => kind === 'run' ? (RUN_CUE[k] ? RUN_CUE[k] : AXE_CUE[axe || K_AXE[k]] || 'Vite et relâché') : LIFT_CUE[k] || 'Vite et propre';
// Le point le plus important de la vidéo : c'est lui qui donne la consigne.
function anaTop(kind, rows) {
  const c = kind === 'run' && typeof capGet === 'function' ? capGet() : null, ax = c ? capAxes(c) : [], pr = r => { const a = ax.find(x => x.id === (r.axe || K_AXE[r.k])); return a ? capPrio(a) : 0; };
  const bad = rows.filter(r => r.lvl === 'bad' || r.lvl === 'warn').sort((a, b) => (b.lvl === 'bad') - (a.lvl === 'bad') || pr(b) - pr(a) || anImp(b) - anImp(a)); return bad[0] || null;
}
function anaIntent(kind, rows, coach) {
  if (coach?.cue) return coach.cue; const r = anaTop(kind, rows);
  return r ? anCue(kind, r.k, r.axe) : kind === 'run' ? 'Garde ça : vite et relâché' : 'Garde ça : vite et propre';
}
const AN_IMP = {ank: 6, hipx: 6, rk: 5, arm: 5, elb: 3, fq: 10, ct: 10, td: 9, sym: 7, trunk1: 7, rise: 7, shin: 6, thigh: 6, knee: 5, sep: 5, trunk: 4, heel: 4, set: 3, head: 3,
  vloss: 8, depth: 6, ext: 7, exth: 7, catch: 5, fly: 9, par: 6, valgus: 8, hipfirst: 6, desc: 4, tempo: 3};
const anImp = x => x.prio ? Math.max(1, 12 - x.prio) : AN_IMP[x.k] ?? 4;
function anaFrameAt(P, t) { if (!P?.F?.length) return null; const F = P.F; let lo = 0, hi = F.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (F[m].t <= t) lo = m; else hi = m; }
  let a = null, b = null; for (let i = lo; i >= Math.max(0, lo - 4); i--) if (F[i].p && F[i].t <= t + 1e-6) { a = F[i]; break; } for (let i = hi; i <= Math.min(F.length - 1, hi + 4); i++) if (F[i].p && F[i].t >= t - 1e-6) { b = F[i]; break; }
  const tol = (P.step2 || P.step) * 4; if (a && b && b.t - a.t <= tol && b !== a) { const k = (t - a.t) / (b.t - a.t); return a.p.map((q, j) => [q[0] + (b.p[j][0] - q[0]) * k, q[1] + (b.p[j][1] - q[1]) * k, Math.min(q[2], b.p[j][2])]); }
  const c = a && (!b || t - a.t <= b.t - t) ? a : b; return c && Math.abs(c.t - t) <= tol ? c.p : null; }
/* ---- one-vid2.js ---- */
const OLY = ['clean', 'snatch', 'jerk', 'pull'];
LIFT_EX.splice(LIFT_EX.findIndex(x => x[0] === 'clean'), 1, ['clean', 'Épaulé'], ['snatch', 'Arraché'], ['jerk', 'Jeté'], ['pull', 'Tirage (haltérophilie)']);
const CAM = [['side', 'Profil'], ['front', 'Face'], ['free', 'Téléphone libre']];
const vCam = v => v.cam || (v.view === 'front' ? 'front' : 'side');
const AN_KEYJ = [11, 12, 23, 24, 25, 26, 27, 28];
function anaUsable(v, Q) {
  const n = Q.F.length; if (!n) return null;
  const good = Q.F.map(f => { const p = f.p; if (!p) return false; const vis = AN_KEYJ.reduce((a, j) => a + (p[j]?.[2] || 0), 0) / AN_KEYJ.length;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const j of AN_KEYJ) { x0 = Math.min(x0, p[j][0]); x1 = Math.max(x1, p[j][0]); y0 = Math.min(y0, p[j][1]); y1 = Math.max(y1, p[j][1]); }
    const inside = x0 > .01 * Q.W && x1 < .99 * Q.W && y1 < .995 * Q.H; return vis >= .5 && inside; });
  // Les morceaux exploitables (on bouche les trous d'une ou deux images, 35 ms au plus aux hautes cadences) ; on garde ceux d'au moins 0,4 s.
  // v256 : en temps réel. Avant, à 240 images par seconde, un trou de 12 ms coupait la course en deux et les appuis d'après étaient perdus.
  const dtr = Q.step / (+v.slow || 1), hole = Math.max(2, Math.round(.035 / dtr)), lo = dtr < .012 ? .15 * (+v.slow || 1) : .4;
  for (let i = 1; i < n - 1; i++) if (!good[i] && good[i - 1]) { let j = i; while (j < n && !good[j]) j++; if (j < n && j - i <= hole) for (let q = i; q < j; q++) good[q] = true; else i = j; }
  const segs = []; for (let i = 0; i < n; i++) if (good[i]) { let j = i; while (j + 1 < n && good[j + 1]) j++; segs.push([i, j]); i = j; }
  const dt = Q.step, keep = segs.filter(([a, b]) => (b - a + 1) * dt >= lo), useT = keep.reduce((s, [a, b]) => s + (b - a + 1) * dt, 0), allT = n * dt;
  const F = Q.F.map((f, i) => keep.some(([a, b]) => i >= a && i <= b) ? f : {...f, p: null, w: null});
  return {Q: {...Q, F, F0: Q.F}, useT, allT, segs: keep.length, vis: Q.F.filter(f => f.p).length / n};
}
function anaRely(v, Q, A, U) {
  let lent = false; const why = [], tips = [], cam = vCam(v), kind = vKind(v), slow = +v.slow || 1, fps = (+v.fps || 30) * 1;
  if (U) { if (U.useT / slow < (kind === 'run' ? .6 : 1)) { why.push(`le corps n'est entier et bien visible que ${fx(U.useT / slow, 1)} s sur ${fx(U.allT / slow, 1)} s`); tips.push('tout le corps dans l\'image du début à la fin, de la tête aux pieds'); }
    if (U.vis < .5) { why.push('la personne n\'est trouvée que sur ' + Math.round(U.vis * 100) + ' % des images'); tips.push('une seule personne bien visible, ou entoure-toi avant l\'analyse'); } }
  if (kind === 'run' && cam === 'front') { why.push('de face, les angles de course (tronc, tibia, pied sous la hanche) ne se mesurent pas'); tips.push('filme de profil, à 5 à 10 m'); }
  if (kind === 'run' && A.kind === 'run' && (A.steps?.length || 0) < 3) { why.push(`${A.steps?.length || 0} appui${(A.steps?.length || 0) > 1 ? 's' : ''} exploitable${(A.steps?.length || 0) > 1 ? 's' : ''} seulement (il en faut 3)`); tips.push('filme plus de foulées, ou plus loin pour en voir davantage'); }
  if (kind === 'run' && A.read != null && A.read < .6) { why.push('les appuis se lisent mal : pieds coupés, cachés ou trop flous'); tips.push('les pieds entiers dans l\'image, du premier au dernier appui'); }
  else if (kind === 'run' && A.ph === 'vmax' && !A.sled && (A.steps?.length || 0) >= 3 && A.chrono?.rate && A.chrono.rate < 3.4) { lent = true; why.push(`${fx(A.chrono.rate, 1)} pas par seconde : c'est une course lente, les repères du sprint ne s'appliquent pas`); tips.push('filme un passage à fond, ou au moins à 90 %'); }
  if (kind === 'run' && A.chrono?.still) tips.push('téléphone posé, sans le tourner pour suivre l\'athlète : sinon ni vitesse ni longueur de pas');
  if (kind === 'run' && fps * slow < 100) tips.push('filme au ralenti (120 ou 240 images/s) pour des temps de contact justes');
  if (A.view?.q === 'biais') { why.push('filmé de biais (épaules vues de trois quarts) : les angles sont faussés'); tips.push('caméra perpendiculaire à la course, à hauteur de hanche'); }
  if (cam === 'free') tips.push('téléphone libre : les distances (longueur de pas, vitesse) ne sont pas mesurées, seuls les angles et les temps le sont');
  if (A.err && !A.rows?.length) why.push(A.err.replace(/\.$/, ''));
  const ok = !why.length || (why.length === 1 && A.view?.q === 'biais' && (A.rows || []).length >= 4 && cam !== 'front');
  const out = {...A, rel: {ok, why, lent: lent && why.length === 1 || undefined, tips: [...new Set(tips)], useT: U ? +(U.useT / slow).toFixed(2) : null, allT: U ? +(U.allT / slow).toFixed(2) : null}};
  if (cam === 'free' && out.key) { out.key = {...out.key, len: null, spd: null}; }
  if (cam === 'free') out.view = {...(out.view || {}), q: 'biais'}; // téléphone libre : chaque angle passe en « à vérifier »
  return out;
}
function anaBar(P, slow = 1) {
  if (!P?.F?.length) return null; const F = P.F.filter(f => f.p), pts = F.map(f => { const a = f.p[15], b = f.p[16], va = a[2] > .3, vb = b[2] > .3;
    return {t: f.t, x: va && vb ? (a[0] + b[0]) / 2 : va ? a[0] : b[0], y: va && vb ? (a[1] + b[1]) / 2 : va ? a[1] : b[1], leg: Math.max(anDist(f.p[23], f.p[27]), anDist(f.p[24], f.p[28]))}; });
  if (pts.length < 6) return null;
  const sm = pts.map((p, i) => { const L = pts.slice(Math.max(0, i - 2), i + 3); return {...p, x: L.reduce((a, q) => a + q.x, 0) / L.length, y: L.reduce((a, q) => a + q.y, 0) / L.length}; });
  const ppm = anMed(pts.map(p => p.leg)) / (.49 * anH());
  for (let i = 1; i < sm.length - 1; i++) { const a = sm[i - 1], b = sm[i + 1], dt = (b.t - a.t) / slow || 1e-3; sm[i].vx = (b.x - a.x) / dt / ppm; sm[i].vy = -(b.y - a.y) / dt / ppm; }
  for (let i = 2; i < sm.length - 2; i++) { const a = sm[i - 1], b = sm[i + 1], dt = (b.t - a.t) / slow || 1e-3; if (a.vx == null || b.vx == null) continue; sm[i].ax = (b.vx - a.vx) / dt; sm[i].ay = (b.vy - a.vy) / dt; }
  return {pts: sm, ppm};
}
const anaLift0 = anaLift;
anaLift = function (v, P) {
  const oly = OLY.includes(v.ex), A = anaLift0(oly && v.ex !== 'clean' ? {...v, ex: 'clean'} : v, P); if (!oly) return A;
  return {...A, ex: v.ex};
};
Object.assign(AN_IMP, {bardev: 7, vbar: 8, hbar: 3});
/* ---- one-pose.js ---- */
const RCP = {lm: null, loading: null, hv: null, hvLoading: null, err: '', ts: 0, hts: 0, live: false, lastLive: 0, off: null, oe: null, n: 0, t0: 0};
const MP_V = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14', MP_M = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/';
let MP_MOD = null, MP_FS = null;
async function rcMk(model, many, seg, still) {
  if (!MP_MOD) { MP_MOD = await import(MP_V + '/vision_bundle.mjs'); MP_FS = await MP_MOD.FilesetResolver.forVisionTasks(MP_V + '/wasm'); }
  const opt = d => ({baseOptions: {modelAssetPath: `${MP_M}pose_landmarker_${model}/float16/1/pose_landmarker_${model}.task`, delegate: d},
    outputSegmentationMasks: !!seg, runningMode: still ? 'IMAGE' : 'VIDEO', numPoses: many ? 4 : 1, minPoseDetectionConfidence: many ? .45 : .6, minPosePresenceConfidence: many ? .45 : .6, minTrackingConfidence: many ? .45 : .6});
  try { return await MP_MOD.PoseLandmarker.createFromOptions(MP_FS, opt('GPU')); } catch (e) { return await MP_MOD.PoseLandmarker.createFromOptions(MP_FS, opt('CPU')); }
}
function rcPoseLoad() {
  if (RCP.lm) return Promise.resolve(RCP.lm); if (RCP.loading) return RCP.loading;
  RCP.loading = rcMk('full').then(l => { RCP.lm = l; RCP.err = ''; return l; }).catch(() => { RCP.err = 'Bonhomme indisponible (pas de connexion ?)'; return null; }).finally(() => { RCP.loading = null; rcPoseStat(); });
  rcPoseStat(); return RCP.loading;
}
function rcPoseHeavy() {
  if (RCP.hv) return Promise.resolve(RCP.hv); if (RCP.hvLoading) return RCP.hvLoading;
  RCP.hvLoading = rcMk('heavy').catch(() => rcMk('full')).then(l => { RCP.hv = l; return l; }).catch(() => null).finally(() => { RCP.hvLoading = null; });
  return RCP.hvLoading;
}
// v261 : le même modèle, qui rend aussi la forme du corps : le contour de l'athlète qu'on touche.
let RC_SG = null; const rcPoseSeg = () => RC_SG ||= rcMk('full', true, true).catch(() => { RC_SG = null; return null; });
function rcPoseMany() {
  if (RCP.mn) return Promise.resolve(RCP.mn); if (RCP.mnLoading) return RCP.mnLoading;
  RCP.mnLoading = rcMk('heavy', true).catch(() => rcMk('full', true)).then(l => { RCP.mn = l; return l; }).catch(() => null).finally(() => { RCP.mnLoading = null; });
  return RCP.mnLoading;
}
// v265 : chaque image lue pour elle-même. En mode « vidéo », le modèle lisse avec les images d'avant : à pleine vitesse, le bonhomme traînait derrière le corps.
const RC_ST = {}; const rcPoseStill = many => RC_ST[many ? 1 : 0] ||= rcMk('heavy', many, false, true).catch(() => { RC_ST[many ? 1 : 0] = null; return null; });
const RC_SEG = [[11, 12, 't'], [11, 23, 't'], [12, 24, 't'], [23, 24, 't'], [11, 13, 'l'], [13, 15, 'l'], [12, 14, 'r'], [14, 16, 'r'],
  [23, 25, 'l'], [25, 27, 'l'], [27, 29, 'l'], [29, 31, 'l'], [27, 31, 'l'], [24, 26, 'r'], [26, 28, 'r'], [28, 30, 'r'], [30, 32, 'r'], [28, 32, 'r']];
const RC_COL = {l: '#64D2FF', r: '#FF9F0A', t: '#FFFFFF'};
function rcDrawPose(g, lm, X, Y, s = 1) {
  if (!lm) return;
  const vis = i => (lm[i]?.visibility ?? 1) > .5, P = i => [X(lm[i].x), Y(lm[i].y)];
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  const line = (a, b, c) => { g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 6 * s; g.stroke(); g.strokeStyle = c; g.lineWidth = 3.2 * s; g.stroke(); };
  for (const [a, b, k] of RC_SEG) if (vis(a) && vis(b)) line(P(a), P(b), RC_COL[k]);
  if (vis(11) && vis(12) && vis(0)) {
    const sh = [(X(lm[11].x) + X(lm[12].x)) / 2, (Y(lm[11].y) + Y(lm[12].y)) / 2], nz = P(0), e7 = vis(7), e8 = vis(8);
    // Le centre de la tête : entre les oreilles (de profil, l'oreille est au milieu du crâne) ; le rayon : de l'oreille au nez.
    const ear = e7 && e8 ? [(X(lm[7].x) + X(lm[8].x)) / 2, (Y(lm[7].y) + Y(lm[8].y)) / 2] : e7 ? P(7) : e8 ? P(8) : null, h = ear ? [ear[0] + (nz[0] - ear[0]) * .25, ear[1] + (nz[1] - ear[1]) * .25] : nz;
    const r = Math.max(7 * s, ear ? Math.hypot(nz[0] - ear[0], nz[1] - ear[1]) * 1.05 : Math.hypot(h[0] - sh[0], h[1] - sh[1]) * .32);
    line(sh, h, RC_COL.t);
    g.beginPath(); g.arc(h[0], h[1], r, 0, 7); g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 6 * s; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 3 * s; g.stroke();
  }
  for (const i of [13, 14, 15, 16, 25, 26, 27, 28, 23, 24, 11, 12]) if (vis(i)) { const [x, y] = P(i); g.beginPath(); g.arc(x, y, 3.4 * s, 0, 7); g.fillStyle = i % 2 ? RC_COL.l : RC_COL.r; g.fill(); }
  g.restore();
}
/* ---- one-speed.js ---- */
const SPD = {cal: null, tab: 'sum', raf: 0, drag: null};
const spdPct = (L, q) => { const s = L.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(q * (s.length - 1)))] : NaN; };
const spdSd = L => { const s = L.filter(Number.isFinite); if (s.length < 2) return NaN; const m = s.reduce((a, b) => a + b, 0) / s.length; return Math.sqrt(s.reduce((a, b) => a + (b - m) ** 2, 0) / (s.length - 1)); };
const spdKm = v => fx(v * 3.6, 1);
function spdFit(ts, ss, deg = 2) {
  const n = ts.length, tm = ts.reduce((x, y) => x + y, 0) / Math.max(1, n); let w = ts.map(() => 1), co = [ss[0] || 0, 0, 0];
  if (n < 3) return {s: () => co[0], v: () => 0};
  if (deg === 1) { for (let it = 0; it < 6; it++) { let S0 = 0, S1 = 0, S2 = 0, Y0 = 0, Y1 = 0;
      for (let k = 0; k < n; k++) { const t = ts[k] - tm, q = w[k]; S0 += q; S1 += q * t; S2 += q * t * t; Y0 += q * ss[k]; Y1 += q * ss[k] * t; }
      const de = S0 * S2 - S1 * S1; if (Math.abs(de) < 1e-12) break; co = [(Y0 * S2 - Y1 * S1) / de, (S0 * Y1 - S1 * Y0) / de, 0];
      const res = ts.map((t, k) => ss[k] - co[0] - co[1] * (t - tm)), sc = 1.4826 * (anMed(res.map(Math.abs)) || 1e-3);
      w = res.map(r => Math.abs(r) <= 1.5 * sc ? 1 : 1.5 * sc / Math.abs(r)); }
    return {s: t => co[0] + co[1] * (t - tm), v: () => co[1]}; }
  for (let it = 0; it < 6; it++) {
    let S0 = 0, S1 = 0, S2 = 0, S3 = 0, S4 = 0, Y0 = 0, Y1 = 0, Y2 = 0;
    for (let k = 0; k < n; k++) { const t = ts[k] - tm, y = ss[k], q = w[k]; S0 += q; S1 += q * t; S2 += q * t * t; S3 += q * t ** 3; S4 += q * t ** 4; Y0 += q * y; Y1 += q * y * t; Y2 += q * y * t * t; }
    const M = [[S0, S1, S2, Y0], [S1, S2, S3, Y1], [S2, S3, S4, Y2]];
    for (let i = 0; i < 3; i++) { let p = i; for (let r = i + 1; r < 3; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r; [M[i], M[p]] = [M[p], M[i]]; if (Math.abs(M[i][i]) < 1e-12) return {s: t => co[0] + co[1] * (t - tm), v: () => co[1]};
      for (let r = 0; r < 3; r++) if (r !== i) { const f = M[r][i] / M[i][i]; for (let c = i; c < 4; c++) M[r][c] -= f * M[i][c]; } }
    co = [M[0][3] / M[0][0], M[1][3] / M[1][1], M[2][3] / M[2][2]];
    const res = ts.map((t, k) => ss[k] - (co[0] + co[1] * (t - tm) + co[2] * (t - tm) ** 2)), sc = 1.4826 * (anMed(res.map(Math.abs)) || 1e-3);
    w = res.map(r => Math.abs(r) <= 1.5 * sc ? 1 : 1.5 * sc / Math.abs(r)); }
  return {s: t => co[0] + co[1] * (t - tm) + co[2] * (t - tm) ** 2, v: t => co[1] + 2 * co[2] * (t - tm)};
}
function spdCalc(v, P, A) {
  const L = anaSmooth(P.F, P.step / (+v.slow || 1)), n = L.length, slow = +v.slow || 1, dtr = P.step / slow, W = P.W, H = P.H;
  const T = P.F.map(f => f.t / slow), hipX = i => (L[i][23][0] + L[i][24][0]) / 2;
  // Une image compte si tout le corps est dans le cadre (le bonhomme coupé au bord fausse la position des hanches).
  const inside = i => { if (!L[i]) return false; let x0 = 1e9, x1 = -1e9; for (const q of L[i]) if (q[2] > .3) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); } return x0 > .01 * W && x1 < .99 * W; };
  const tGo = A?.go?.m ?? A?.go?.h, I = [...Array(n).keys()].filter(i => inside(i) && !(tGo > T[i]) && !(P.mv > T[i])); if (I.length < 6) return {err: 'Pas assez d\'images avec tout le corps dans le cadre.'};
  const dir = Math.sign(hipX(I.at(-1)) - hipX(I[0])) || 1;
  const legPx = I.map(i => Math.max(anDist(L[i][23], L[i][27]), anDist(L[i][24], L[i][28])));
  // v260 : distance oubliée (v.cal.est). L'écart entre les plots se lit avec ta taille ; il ne sert donc jamais d'échelle, sinon la vitesse aurait l'air mesurée alors qu'elle ne l'est pas.
  const cal = v.cal && !v.cal.est && v.cal.d > 0 && Math.abs(v.cal.b[0] - v.cal.a[0]) * W > 20 ? v.cal : null;
  const ppm = cal ? Math.abs(v.cal.b[0] - v.cal.a[0]) * W / cal.d : spdPct(legPx, .9) / (.49 * anH());
  if (!(ppm > 0)) return {err: 'Échelle introuvable.'};
  // Le zéro : le premier plot rencontré (avec les plots), sinon la première image où tout le corps est visible.
  const x0 = cal ? (dir > 0 ? Math.min(cal.a[0], cal.b[0]) : Math.max(cal.a[0], cal.b[0])) * W : hipX(I[0]);
  const s = i => (hipX(i) - x0) * dir / ppm;
  // La vitesse : une droite ajustée sur la position des hanches (robuste aux images où MediaPipe les place mal).
  // Passage court (moins de 1,3 s, 3 à 5 appuis) : une seule vitesse, la moyenne ; une « vitesse max » sur si peu
  // serait inventée. Passage long : une droite sur chaque fenêtre de 2 pas (le va-et-vient d'un appui s'annule) ;
  // la plus rapide = la vitesse max.
  const a = I[0], b = I.at(-1), span = T[b] - T[a], sel = (lo, hi) => I.filter(j => T[j] >= lo - 1e-6 && T[j] <= hi + 1e-6), fit = (lo, hi) => { const J = sel(lo, hi); return spdFit(J.map(j => T[j]), J.map(s), 1); };
  const fqA = A?.key?.fq, half = Math.max(.25, fqA ? 1 / fqA : .25), G = fit(T[a], T[b]), V = [], long = span >= 1.3;
  // v256 : au ralenti, la vitesse moyenne va du premier au dernier appui : un pied posé ne bouge plus, et ces instants sont lus sur l'image. Avant, elle partait de la
  // première image où le bonhomme était trouvé : la même course donnait 6,1 ou 7,1 m/s d'une analyse à l'autre. Ainsi, longueur de pas × fréquence = vitesse.
  const gA = dtr < .0105 && tGo == null ? A?.gc || [] : [], g0 = gA[0], g1 = gA.at(-1), foot2 = gA.length >= 4 && g0.fe != null && g1.fe != null ? {d: Math.abs(g1.x - g0.x) / ppm, t: (g1.t0 - g0.t0) / slow} : null, vG = foot2 && foot2.t > 0 ? foot2.d / foot2.t : G.v(0);
  if (!long) { for (let t = T[a]; t <= T[b] + 1e-6; t += dtr) V.push({t, s: G.s(t), v: vG}); }
  else for (let c = T[a] + half; c <= T[b] - half + 1e-6; c += .05) { const F = fit(c - half, c + half); V.push({t: c, s: F.s(c), v: F.v(c)}); }
  const top = long ? V.reduce((m, x) => x.v > m.v ? x : m, {v: -1}) : null, avg = vG, pos = t => long && V.length ? (() => { let k = 0; while (k + 1 < V.length && V[k + 1].t <= t) k++; return V[k].s + (t - V[k].t) * V[k].v; })() : G.s(t);
  // Les temps de passage (avec les plots) : l'instant où les hanches passent chaque ligne, tous les 5 m.
  const cross = d => { for (let k = 1; k < V.length; k++) { const p = V[k - 1], q = V[k]; if ((p.s - d) * (q.s - d) <= 0 && q.s !== p.s) return p.t + (d - p.s) / (q.s - p.s) * (q.t - p.t); } return null; };
  const splits = []; if (cal) { const marks = [...new Set([0, ...[...Array(Math.floor(cal.d / 5) + 1).keys()].map(k => k * 5), cal.d])].filter(d => d <= cal.d + 1e-9).sort((x, y) => x - y);
    const t0 = cross(0); if (t0 != null) for (const d of marks) { const t = cross(d); if (t != null) splits.push({d, t: t - t0}); } }
  // Les appuis : contact (anaRun), vol, longueur du pas (pied à pied), vitesse du pas.
  const near = t => { let bi = 0, bd = 1e9; for (let i = 0; i < n; i++) { const d = Math.abs(T[i] - t); if (L[i] && d < bd) { bd = d; bi = i; } } return bi; };
  const foot = (i, sd) => anMid(L[i][AN_SIDE[sd].heel], L[i][AN_SIDE[sd].toe]);
  const gcR = (A?.gc || P.gc || []).map(c => ({...c, tr: c.t0 / slow}));
  // v241 : la place du pied au sol = celle de l'appui trouvé au même moment (les deux durées se recouvrent), même si sa pose a été relue plus tôt ou plus tard.
  const onGc = x => { let b = null, m = 0; for (const z of gcR) { const o = Math.min(z.t1 / slow, x.t + (x.ct || .1)) - Math.max(z.tr, x.t); if (o > m) { m = o; b = z; } } return b || gcR.find(z => Math.abs(z.tr - x.t) < .06); };
  const St = (A?.steps || []).map(x => { const i = near(x.t), f = foot(i, x.s), c = onGc(x);
    return {n: x.n, s: x.s, t: x.t, ct: x.ct, fx: (c ? c.x : f[0]) / W, fy: (c ? c.y : f[1]) / H, at: c ? (c.x - x0) * dir / ppm : s(i), sil: !!c}; });
  // Pied gauche, pied droit : en sprint ils alternent toujours (MediaPipe les inverse parfois de côté).
  anaAlt(St.map(x => ({t: x.t, s: x.s}))).forEach((s, k) => { St[k].s = s; });
  St.forEach((x, k) => { const y = St[k + 1]; if (!y) return; const dt = y.t - x.t; if (dt < .15 || dt > .7) return;
    x.len = Math.abs(y.fx - x.fx) * W / ppm; if (x.ct != null) x.air = Math.max(0, dt - x.ct); x.v = x.len / dt; if (!(x.len > .3 && x.len < 3.2)) { x.len = x.v = undefined; } });
  const lens = St.map(x => x.len).filter(Number.isFinite), airs = St.map(x => x.air).filter(Number.isFinite), cts = St.map(x => x.ct).filter(Number.isFinite);
  // La fréquence : 1 / temps d'un pas (d'une pose à la suivante), sinon celle de l'analyse de course.
  let dts = St.slice(1).map((y, k) => y.t - St[k].t).filter(d => d >= .15 && d <= .7);
  // v256 : le dernier appui, coupé par le bord de l'image, a une pose mal lue. S'il arrive bien trop tard, il ne compte pas dans la fréquence.
  if (dts.length >= 3 && St.length === dts.length + 1 && St.at(-1).ct == null && dts.at(-1) > 1.3 * anMed(dts.slice(0, -1))) dts = dts.slice(0, -1);
  const fq = dts.length ? 1 / anMean(dts) : A?.key?.fq;
  // Moins de 80 cm par pas à cette fréquence : le corps n'avance pas dans l'image (tapis, téléphone qui suit) ou vient vers le téléphone. Ni vitesse ni longueur.
  const still = !cal && v.phase !== RUN_SLED && !A?.sled && St.length >= 3 && fq >= 2.2 && Number.isFinite(avg) && avg / fq < .8; if (still) { splits.length = 0; lens.length = 0; V.length = 0; St.forEach(x => { x.len = x.v = undefined; }); }
  return {v: 1, still: still || undefined, ar: +(W / H).toFixed(3), cal: cal ? {d: cal.d} : null, est: v.cal?.est ? solGap(v.cal.a, v.cal.b, W, H, ppm, anMed(St.map(x => x.fy)) * H) : undefined, fy: +(anMed(St.map(x => x.fy)) || 0).toFixed(4) || undefined, ppm: +ppm.toFixed(2), dir, prec: Math.round(dtr * 1000), fps: Math.round(1 / dtr),
    top: !still && top && top.v > 0 ? {v: +Math.max(top.v, avg).toFixed(2), at: +top.s.toFixed(1), t: +top.t.toFixed(3)} : null, avg: !still && Number.isFinite(avg) && avg > 0 ? {v: +avg.toFixed(2), over: +(foot2 ? foot2.d : avg * span).toFixed(1), t: +(foot2 ? foot2.t : span).toFixed(2)} : null,
    span: [+T[a].toFixed(3), +T[b].toFixed(3)], tz: +((cal ? cross(0) : null) ?? T[a]).toFixed(3), curve: V.map(x => [+x.t.toFixed(3), +x.s.toFixed(2), +x.v.toFixed(2)]), splits,
    rate: fq ? +fq.toFixed(2) : null, ct: cts.length ? {m: +anMean(cts).toFixed(3), sd: +(spdSd(cts) || 0).toFixed(3)} : null,
    len: lens.length ? {m: +anMean(lens).toFixed(2), lo: +Math.min(...lens).toFixed(2), hi: +Math.max(...lens).toFixed(2)} : null,
    air: airs.length ? +anMean(airs).toFixed(3) : null,
    steps: St.map(x => ({n: x.n, s: x.s, t: +x.t.toFixed(3), ct: x.ct != null ? +x.ct.toFixed(3) : null, air: x.air != null ? +x.air.toFixed(3) : null, len: x.len != null ? +x.len.toFixed(2) : null, v: x.v != null ? +x.v.toFixed(2) : null, fx: +x.fx.toFixed(4), fy: +x.fy.toFixed(4), at: +x.at.toFixed(2)}))};
}
const RUN_SLED = 'sled';
function spdDiag(p) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const q of p) if (q[2] > .3) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); } return x1 > x0 ? Math.hypot(x1 - x0, y1 - y0) : NaN; }
function spdMain(P, v) {
  const D = P.F.map(f => f.p ? spdDiag(f.p) : NaN), b = v?.box; let ref = NaN;
  if (b) { let bi = -1, bd = 1e9; P.F.forEach((f, i) => { const d = Math.abs(f.t - b.t); if (Number.isFinite(D[i]) && d < bd) { bd = d; bi = i; } }); if (bi >= 0 && bd < .5) ref = D[bi]; }
  if (!(ref > 0)) ref = spdPct(D, .9); if (!(ref > 0)) return P;
  let drop = 0; const F = P.F.map((f, i) => { if (!f.p || (D[i] >= .5 * ref && D[i] <= 2 * ref)) return f; drop++; return {...f, p: null, w: null}; });
  return drop ? {...P, F, F0: P.F0 || P.F, main: {ref: Math.round(ref), drop}} : P;
}
function spdSled(P) {
  const I = P.F.map((f, i) => f.p ? i : -1).filter(i => i >= 0); if (I.length < 8) return false;
  const pp = i => P.F[i].p, leg = spdPct(I.map(i => Math.max(anDist(pp(i)[23], pp(i)[27]), anDist(pp(i)[24], pp(i)[28]))), .9); if (!(leg > 0)) return false;
  const hx = I.map(i => (pp(i)[23][0] + pp(i)[24][0]) / 2); if (Math.max(...hx) - Math.min(...hx) < leg) return false;
  const dir = Math.sign(hx.at(-1) - hx[0]) || 1; let n = 0; const rel = [];
  let nb = 0; for (const i of I) { const p = pp(i), h = anMid(p[15], p[16]), sh = anMid(p[11], p[12]), ky = (p[25][1] + p[26][1]) / 2, fw = (h[0] - sh[0]) * dir / leg;
    if (Math.max(p[15][1], p[16][1]) > Math.max(p[29][1], p[30][1], p[31][1], p[32][1]) - .22 * leg) continue; nb++; // une main au sol : un départ, pas un traîneau
    rel.push(fw); if (h[1] > ky - .1 * leg || fw > .25) n++; }
  return nb >= Math.max(8, .5 * I.length) && n / nb >= .6 && spdSd(rel) < .25;
}
function spdSledRows(A, v, P) {
  const keep = ['td', 'shin', 'ank', 'hipx', 'head'], R = (A.rows || []).filter(r => keep.includes(r.k)), C = A.chrono;
  const vref = Math.max(0, ...vids().filter(x => vKind(x) === 'run' && x.id !== v.id && x.an?.chrono && !x.an.sled).map(x => x.an.chrono.top?.v || x.an.chrono.avg?.v || 0));
  if (C?.avg?.v && vref > C.avg.v) { const loss = 1 - C.avg.v / vref, pc = Math.round(loss * 100);
    R.unshift({k: 'vloss', n: 'Perte de vitesse (traîneau)', v: pc, txt: `${pc} % plus lent que ton sprint (${fx(vref, 1)} m/s)${loss > .6 ? ' : très lourd, surtout de la force' : loss < .1 ? ' : très léger' : ''}`,
      lvl: loss > .6 || loss < .1 ? 'warn' : 'good', ref: 'léger ≤ 20 % : vitesse · lourd 40 à 60 % : accélération', axe: null}); }
  // À la fin de chaque appui : l'angle cheville-hanche-épaule de la jambe qui pousse (180° = une seule ligne).
  const near = t => { let bi = -1, bd = 1e9; P.F.forEach((f, i) => { const d = Math.abs(f.t / (+v.slow || 1) - t); if (f.p && d < bd) { bd = d; bi = i; } }); return bi; };
  const al = (A.steps || []).map(x => { const i = near(x.t + x.ct - P.step / (+v.slow || 1) / 2); if (i < 0) return NaN; const p = P.F[i].p, S2 = AN_SIDE[x.s]; return anA3(p[S2.sh], p[S2.hip], p[S2.ank]); }).filter(Number.isFinite);
  if (al.length >= 2) { const m = anMed(al); R.push({k: 'align', n: 'Corps aligné à la poussée', v: m, txt: `${Math.round(m)}° cheville-hanche-épaule`, lvl: m >= 160 ? 'good' : m >= 145 ? 'warn' : 'bad', ref: 'presque droit : 160° ou plus (hanche ni cassée ni creusée)', axe: 'releve'}); }
  return {...A, ph: RUN_SLED, sled: true, rows: R};
}
if (typeof AN_IMP !== 'undefined') AN_IMP.align = AN_IMP.align || 8;
const spdIntent0 = anaIntent;
anaIntent = function (kind, rows, coach) { const c = spdIntent0.apply(this, arguments); return kind === 'run' && !coach?.cue && (rows || []).some(r => r.k === 'align' || r.k === 'vloss') && !(rows || []).some(r => r.lvl === 'bad') ? 'Pousse derrière' : c; };
async function spdGround(id, P0, v) {
  if (vCam(v || {}) !== 'side') return null;
  const P = spdMain(P0, v), I = P.F.map((f, i) => f.p ? i : -1).filter(i => i >= 0); if (I.length < 6) return null;
  const a = Math.max(0, I[0] - 3), b = Math.min(P.F.length - 1, I.at(-1) + 3), sk = Math.max(1, Math.ceil((b - a + 1) / 420)); // v255 : à 240 images/s, une image sur 2 à 4 suffit ici (avant, au-delà de 420 images, rien n'était lu) ; les bords sont relus ensuite (spdEdges)
  const slow = +v?.slow || 1, G0 = anaToes(P, slow, spdLeg(P)), sl0 = []; G0.forEach((p, i) => G0.slice(i + 1).forEach(q => { if (Math.abs(p.x - q.x) > .8 * spdLeg(P)) sl0.push((q.y - p.y) / (q.x - p.x)); })); const mG = G0.length >= 3 ? clamp(anMed(sl0) || 0, -.12, .12) : 0; // le téléphone penche : la pente du sol, d'après les pointes immobiles
  const legs = I.map(i => Math.max(anDist(P.F[i].p[23], P.F[i].p[27]), anDist(P.F[i].p[24], P.F[i].p[28]))), leg = spdPct(legs, .9);
  const fy = I.flatMap(i => [29, 30, 31, 32].map(j => P.F[i].p[j][1])), yg = spdPct(fy, .95); if (!(leg > 20) || !Number.isFinite(yg)) return null;
  // Sur place (tapis), la silhouette n'apprend rien : comme avant.
  const hx = I.map(i => P.F[i].p[23][0]); if (b - a > 420 && spdPct(hx, .9) - spdPct(hx, .1) < 1.5 * leg) return null;
  const blob = await vdbGet(id); if (!blob) return null;
  const el = anVidEl(blob), url = el.src;
  try {
    await new Promise((ok, ko) => { el.onloadeddata = ok; el.onerror = () => ko(new Error('Vidéo illisible')); setTimeout(ok, 6000); });
    const W = P.W, k = Math.min(1, 1280 / W), w2 = Math.round(W * k), gx = G0.length >= 3 ? anMed(G0.map(q => q.x)) : W / 2, gy = G0.length >= 3 ? anMed(G0.map(q => q.y - mG * (q.x - gx))) : yg, xx = I.map(i => (P.F[i].p[23][0] + P.F[i].p[24][0]) / 2), yA = mG ? gy + Math.min(mG * (Math.min(...xx) - gx), mG * (Math.max(...xx) - gx)) : yg, yB = mG ? gy + Math.max(mG * (Math.min(...xx) - gx), mG * (Math.max(...xx) - gx)) : yg;
    const y0 = Math.max(0, Math.round(Math.min(yg, yA) - .3 * leg)), y1 = Math.min(P.H, Math.round(Math.max(yg, yB) + .12 * leg)), bh = Math.max(4, Math.round((y1 - y0) * k));
    const cv = document.createElement('canvas'); cv.width = w2; cv.height = bh; const g = cv.getContext('2d', {willReadFrequently: true});
    const grab = async t => { await anSeek(el, Math.min(t, (el.duration || t) - .001)); g.drawImage(el, 0, y0, W, y1 - y0, 0, 0, w2, bh); return g.getImageData(0, 0, w2, bh).data; };
    // Le fond : la médiane de 25 images prises sur toute la vidéo (le coureur ne reste jamais au même endroit).
    const NB = Math.min(25, P.F.length), BG = []; for (let q = 0; q < NB; q++) BG.push(await grab(P.F[Math.round(q * (P.F.length - 1) / Math.max(1, NB - 1))].t));
    const N = w2 * bh * 4, bg = new Uint8ClampedArray(N), tmp = new Array(NB);
    for (let p = 0; p < N; p++) { if ((p & 3) === 3) { bg[p] = 255; continue; } for (let q = 0; q < NB; q++) tmp[q] = BG[q][p]; tmp.sort((x, y) => x - y); bg[p] = tmp[NB >> 1]; }
    // Chaque image de la course : les colonnes « au sol » (premier plan dans la bande du bas).
    const lowest = [], FR = [], pf = new Map(I.map(i => [i, P.F[i].p]));
    for (let i = a; i <= b; i += sk) { const d = await grab(P.F[i].t), m = new Uint8Array(w2 * bh);
      for (let y = 0; y < bh; y++) for (let x = 0; x < w2; x++) { const o = (y * w2 + x) * 4; if (Math.max(Math.abs(d[o] - bg[o]), Math.abs(d[o + 1] - bg[o + 1]), Math.abs(d[o + 2] - bg[o + 2])) > 42) m[y * w2 + x] = 1; }
      FR.push({i, t: P.F[i].t, m});
      // Sous chaque pied du bonhomme : la semelle la plus basse (colonne avec au moins 2 points du premier plan).
      const p = pf.get(i); if (p) for (const j of [31, 32]) { const cx = p[j][0] * k; for (let x = Math.max(0, Math.round(cx - .4 * leg * k)); x <= Math.min(w2 - 1, Math.round(cx + .4 * leg * k)); x++) { let c = 0; for (let y = bh - 1; y >= 0; y--) if (m[y * w2 + x] && ++c >= 2) { lowest.push(y + 1 - mG * (x - w2 / 2)); break; } } } }
    // La ligne du sol : là où descendent les semelles (presque le plus bas du premier plan).
    const yS0 = spdPct(lowest, .9), yL = x => Math.max(0, Math.min(bh - 1, Math.round(yS0 + mG * (x - w2 / 2)))), band = Math.max(3, Math.round(.07 * leg * k)), legk = leg * k;
    const C = FR.map(f => { const cols = []; for (let x = 0; x < w2; x++) { let c = 0; const yS = yL(x); for (let y = Math.max(0, yS - band); y <= Math.min(bh - 1, yS + 1); y++) c += f.m[y * w2 + x]; cols.push(c >= 2); }
      const cl = []; for (let x = 0; x < w2; x++) if (cols[x]) { let e = x, gap = 0; while (e + 1 < w2 && (cols[e + 1] || gap < 3)) { e++; gap = cols[e] ? 0 : gap + 1; } e -= gap; const wd = e - x + 1;
        if (wd >= .05 * legk && wd <= .75 * legk && x > .02 * w2 && e < .98 * w2) cl.push((x + e) / 2); x = e + 1; }
      return {t: f.t, i: f.i, cl}; });
    // Les taches immobiles d'une image à l'autre (un trou d'une image accepté) = les appuis.
    const tr = [], open = [], dt = P.step * sk, hold = Math.max(2, Math.round(.02 * slow / dt));
    C.forEach((f, n) => { for (const x of f.cl) { let best = null, bd = .12 * legk; for (const o of open) { const d = Math.abs(o.x.at(-1) - x); if (n - o.n1 <= hold && d <= bd && o.n1 !== n) { bd = d; best = o; } }
        if (best) { best.x.push(x); best.f.push(n); best.n1 = n; } else open.push({n0: n, n1: n, x: [x], f: [n]}); }
      for (let q = open.length - 1; q >= 0; q--) if (n - open[q].n1 > hold) tr.push(...open.splice(q, 1)); });
    tr.push(...open);
    // Chaque tache : on garde le plus long moment où elle reste à sa place (le pied qui se pose ou qui décolle glisse un peu).
    const runs = tr.map(o => { const m = anMed(o.x); let b0 = -1, b1 = -2, c0 = 0; for (let q = 0; q <= o.x.length; q++) { if (q < o.x.length && Math.abs(o.x[q] - m) <= .12 * legk) continue; if (q - 1 - c0 > b1 - b0) { b0 = c0; b1 = q - 1; } c0 = q + 1; }
      return b1 > b0 ? {n0: o.f[b0], n1: o.f[b1], x: o.x.slice(b0, b1 + 1)} : null; }).filter(Boolean);
    // Un pied posé est près des hanches (à une jambe au plus) : une tache plus loin, c'est le traîneau, une main ou un objet.
    const hipAt = n => { const p = pf.get(C[n].i); return p ? (p[23][0] + p[24][0]) / 2 * k : NaN; };
    const G = runs.filter(o => (o.n1 - o.n0 + 1) * dt <= .6 * slow && o.x.length >= 2 && (dt / slow > .02 || (o.n1 - o.n0 + 1) * dt / slow >= .045))
      .filter(o => { const h = anMed([o.n0, o.n1, (o.n0 + o.n1) >> 1].map(hipAt).filter(Number.isFinite)); return !Number.isFinite(h) || Math.abs(anMed(o.x) - h) <= 1.1 * legk; })
      // … et plus près d'un pied que d'une main (mains posées sur les poignées d'un traîneau bas).
      .filter(o => { const p = pf.get(C[(o.n0 + o.n1) >> 1].i); if (!p) return true; const b = [anMed(o.x) / k, y0 + yL(anMed(o.x)) / k], d = j => Math.hypot(p[j][0] - b[0], p[j][1] - b[1]);
        return Math.min(d(29), d(30), d(31), d(32)) <= Math.min(d(15), d(16)); })
      .map(o => ({t0: (C[o.n0].t - dt / 2), t1: (C[o.n1].t + dt / 2), x: +(anMed(o.x) / k).toFixed(1), y: +(y0 + yL(anMed(o.x)) / k).toFixed(1), n: o.n1 - o.n0 + 1}))
      .sort((p, q) => p.t0 - q.t0);
    // Deux taches au même moment et presque au même endroit (pointe et talon) : un seul appui.
    const out = []; for (const c of G) { const l = out.at(-1); if (l && c.t0 < l.t1 && Math.abs(c.x - l.x) < .35 * leg) { l.t0 = Math.min(l.t0, c.t0); l.t1 = Math.max(l.t1, c.t1); l.x = (l.x + c.x) / 2; continue; } out.push(c); }
    return out.map(c => ({t0: +c.t0.toFixed(4), t1: +c.t1.toFixed(4), x: c.x, y: c.y}));
  } finally { URL.revokeObjectURL(url); el.remove(); }
}
/* v255 : la pose et le décollage lus sur l'image elle-même (ralenti, téléphone posé). Juste avant l'appui la semelle descend, puis elle s'arrête net ; au
   décollage elle repart. On suit son bord le plus bas, image par image : l'instant cherché est le coude de cette courbe. Contrôlé à l'œil, image par image,
   sur un vrai départ à 240 images/s. L : les appuis trouvés [{t0, t1, x, y}] ; rend [{x, t0, t1, e}] (e : l'erreur attendue, en vraies secondes). */
async function spdEdges(id, P, v, L, onp) {
  const slow = +v.slow || 1, dt = P.step, leg = spdLeg(P), F = P.F, dir = v.dir || 1; if (!(leg > 30) || !L.length || dt / slow > .0105) return null;
  const blob = await vdbGet(id); if (!blob) return null; const el = anVidEl(blob), url = el.src;
  try {
    await new Promise((ok, ko) => { el.onloadeddata = ok; el.onerror = () => ko(new Error('Vidéo illisible')); setTimeout(ok, 6000); });
    const k = Math.min(1, 260 / leg), lk = leg * k, hip = i => F[i]?.p ? (F[i].p[23][0] + F[i].p[24][0]) / 2 : NaN, near = t => { let b = 0; for (let i = 0; i < F.length; i++) if (Math.abs(F[i].t - t) < Math.abs(F[b].t - t)) b = i; return b; };
    const yA = Math.max(0, Math.min(...L.map(c => c.y)) - .3 * leg), yB = Math.min(P.H, Math.max(...L.map(c => c.y)) + .12 * leg), cv = document.createElement('canvas'), g = cv.getContext('2d', {willReadFrequently: true});
    const crop = (x, y, w, h) => { const cw = Math.round(w * k), ch = Math.round(h * k); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; } g.drawImage(el, x, y, w, h, 0, 0, cw, ch); return g.getImageData(0, 0, cw, ch).data; };
    const go = i => anSeek(el, Math.min(F[i].t + .4 / (P.fps || 30), (el.duration || F[i].t) - .001));
    // Le sol sans le coureur : des images prises quand il est loin de cet appui.
    const NB = 22, bw = Math.round(P.W * k), bh = Math.round((yB - yA) * k), BI = [], BD = []; for (let q = 0; q < NB; q++) { const i = Math.round(q * (F.length - 1) / (NB - 1)); await go(i); BI.push(i); BD.push(crop(0, yA, P.W, yB - yA)); }
    const w0 = Math.ceil(.05 * slow / dt), w1 = Math.ceil(.034 * slow / dt), out = [], sl = []; L.forEach((a, i) => L.slice(i + 1).forEach(b => { if (Math.abs(a.x - b.x) > .8 * leg) sl.push((b.y - a.y) / (b.x - a.x)); })); const m = clamp(anMed(sl) || 0, -.12, .12);
    for (const [n, c] of L.entries()) {
      onp?.(n / L.length); const i0 = near(c.t0 + dt / 2), i1 = near(c.t1 - dt / 2); if (i1 - i0 < 6) continue;
      const X0 = Math.max(0, Math.round((c.x - (dir > 0 ? .34 : .16) * leg) * k)), X1 = Math.min(bw - 1, Math.round((c.x + (dir > 0 ? .16 : .34) * leg) * k)), Y0 = Math.max(0, Math.round((c.y - yA - .26 * leg) * k)), Y1 = Math.min(bh - 1, Math.round((c.y - yA + .11 * leg) * k)), w = X1 - X0 + 1, h = Y1 - Y0 + 1; if (w < 12 || h < 10) continue;
      let B = BI.map((i, q) => q).filter(q => { const x = hip(BI[q]); return !(Math.abs(x - c.x) < 1.3 * leg) && (BI[q] < i0 - w0 || BI[q] > i1 + w0); }); if (B.length < 5) B = BI.map((i, q) => q);
      const bg = new Float32Array(w * h * 3), tmp = [], nz = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let u = 0; u < 3; u++) { tmp.length = 0; for (const q of B) tmp.push(BD[q][((y + Y0) * bw + x + X0) * 4 + u]); tmp.sort((p, q) => p - q); const z = tmp[tmp.length >> 1]; bg[(y * w + x) * 3 + u] = z; if (!((x + y) % 5)) nz.push(Math.abs(tmp[Math.floor(tmp.length * .75)] - z)); }
      const lo = Math.max(10, 4 * (anMed(nz) || 1)), D = new Map(), load = async (a, b, e = 1) => { for (let i = Math.max(0, a); i <= Math.min(F.length - 1, b); i += e) if (!D.has(i)) { await go(i); D.set(i, crop(X0 / k, yA + Y0 / k, w / k, h / k)); } };
      await load(i0 - w0, i0 + w1); await load(i0 + w1 + 1, i1 - w1 - 1, Math.max(1, Math.ceil((i1 - i0) / 7))); await load(i1 - w1, i1 + w0);
      // L'ombre du pied n'est pas le pied : même couleur que le sol, juste plus sombre. (Une chaussure sombre lui ressemble : dans ce cas on garde tout.)
      // Une chaussure claire : seul ce qui est plus clair que le sol compte, l'ombre disparaît d'elle-même.
      const fg = (d, sh) => { const W2 = new Float32Array(w * h); let N = 0; for (let p = 0; p < w * h; p++) { let z = 0, r0 = 9, r1 = 0; for (let u = 0; u < 3; u++) { const a = d[p * 4 + u], b = bg[p * 3 + u], r = a / Math.max(8, b); z = Math.max(z, sh === 2 ? a - b : Math.abs(a - b)); r0 = Math.min(r0, r); r1 = Math.max(r1, r); } if (sh === 1 && r1 < 1.03 && r1 - r0 < .14 && r0 > .35) continue; W2[p] = clamp((z - lo) / 26, 0, 1); if (W2[p] > .5) N++; } return [W2, N]; };
      const im = Math.round((i0 + i1) / 2), dm = D.get([...D.keys()].reduce((a, b) => Math.abs(b - im) < Math.abs(a - im) ? b : a)), n0 = fg(dm, 0)[1], sh = fg(dm, 2)[1] > .55 * n0 ? 2 : fg(dm, 1)[1] > .45 * n0 ? 1 : 0, tx = c.x * k - X0;
      // Le bas de la semelle à chaque image : dans chaque colonne le point le plus bas (deux d'affilée), puis le 3e rang environ (un point isolé ne compte pas).
      const low = (i, a, b) => { const d = D.get(i); if (!d) return NaN; const W2 = d.w ||= fg(d, sh)[0], Q = []; for (let x = Math.max(0, a); x <= Math.min(w - 1, b); x++) for (let y = h - 1; y > 0; y--) { const u = W2[y * w + x]; if (u < .5 || W2[(y - 1) * w + x] < .5) continue; const z = y + 1 < h ? W2[(y + 1) * w + x] : 0; Q.push(y + (z < .5 ? (u - .5) / Math.max(1e-3, u - z) : 0) - m * (x - tx)); break; } const nq = Math.max(2, Math.round(.055 * (b - a + 1))); return Q.length < nq ? NaN : Q.sort((p, q) => q - p)[nq - 1]; };
      const edge = (ia, ib, a, b, sg) => { const mid = []; for (const i of D.keys()) if (i > i0 + 1 && i < i1 - 1) mid.push(low(i, a, b)); const near4 = []; for (let j = 1; j <= w1; j++) near4.push(low(sg > 0 ? i0 + j : i1 - j, a, b)); const g0 = anMed([...mid, ...near4]); if (!Number.isFinite(g0)) return null; const fl = (sg > 0 ? [ia, ia + 1, ia + 2] : [ib, ib - 1, ib - 2]).map(i => (low(i, a, b) - g0) / lk); if (fl.every(y => Math.abs(y) < .014)) return {on: 1};
        const S = []; for (let i = ia; i <= ib; i++) { const y = (low(i, a, b) - g0) / lk; if (Number.isFinite(y) && y > -.07) S.push([i, Math.min(y, .02)]); } return bend(S, ia, ib, sg, .35, .02, .0125); };
      // Le coude d'une courbe : une droite qui monte jusqu'à l'instant z, puis plat (0). Moindres écarts, plafonnés pour qu'une image fausse ne pèse pas.
      const bend = (S, ia, ib, sg, vmin, cap, tol) => { if (S.length < 8) return null;
        let best = null; for (let z = ia + 2; z <= ib - 2; z += .1) { let p = 0, q = 0, nv = 0; for (const [i, y] of S) { const d = (z - i) * sg; if (d > 0) { p += d * -y; q += d * d; nv++; } } if (nv < 2 || S.length - nv < 3) continue; const V = p / q, vr = V * slow / dt; if (vr < vmin || vr > 14) continue; let e = 0; for (const [i, y] of S) e += Math.min(cap, Math.abs(y + V * Math.max(0, (z - i) * sg))); if (!best || e < best.e) best = {e, z, V}; }
        if (!best || best.e / S.length > tol) return null; return {z: best.z, e: (.5 + Math.min(3, best.e / S.length / best.V)) * dt / slow}; };
      // Le 1er appui après les blocs rase le sol avant de se poser : le bas de la semelle ne dit plus rien, c'est l'avant du pied qui s'arrête.
      const toe = i => { const d = D.get(i); if (!d) return NaN; const W2 = d.w ||= fg(d, sh)[0], g0 = Math.round((c.y - yA) * k - Y0), Q = []; for (let x = 0; x < w; x++) { let n = 0; const yb = g0 + m * (x - tx); for (let y = Math.max(0, Math.round(yb - .1 * lk)); y <= Math.min(h - 1, Math.round(yb + .05 * lk)); y++) if (W2[y * w + x] > .5) n++; if (n >= 2) Q.push(x); } return Q.length < 4 ? NaN : dir > 0 ? Q.at(-2) : Q[1]; };
      const slide = (ia, ib) => { const f0 = anMed([1, 2, 3, 4, 5, 6, 7, 8].map(j => toe(Math.min(ib, i0 + j)))); if (!Number.isFinite(f0)) return null; const S = []; for (let i = ia; i <= ib; i++) { const x = (toe(i) - f0) * dir / lk; if (Number.isFinite(x) && x > -.3) S.push([i, Math.min(x, .03)]); } return bend(S, ia, ib, 1, 1.5, .04, .02); };
      // Le pied est encore posé au bord de la fenêtre (le bonhomme était caché, ou perdu) : on continue de reculer, ou d'avancer.
      let A = null, Z = null; for (let r = 0; r < 5; r++) { const a = Math.max(0, i0 - w0 * (1 + r)); await load(a, i0); A = edge(a, i0 - w0 * r + w1, 0, w - 1, 1); if (!A?.on) { const x = slide(a, i0 + w1); if (x && (!A || x.z > A.z + 2)) A = x; break; } A = null; if (!a) break; }
      for (let r = 0; r < 5; r++) { const b = Math.min(F.length - 1, i1 + w0 * (1 + r)); await load(i1, b); Z = edge(i1 + w0 * r - w1, b, Math.round(tx - .16 * lk), Math.round(tx + .16 * lk), -1); if (!Z?.on) break; Z = null; if (b === F.length - 1) break; }
      const T = z => { const i = Math.floor(z); return F[i].t + (z - i) * ((F[i + 1]?.t ?? F[i].t + dt) - F[i].t); };
      if (A || Z) out.push({x: c.x, t0: A ? +T(A.z).toFixed(4) : null, t1: Z ? +T(Z.z).toFixed(4) : null, e: +Math.hypot(A ? A.e : .008, Z ? Z.e : .008).toFixed(4)});
    }
    return out;
  } finally { URL.revokeObjectURL(url); el.remove(); }
}
const spdPose0 = anaPose;
anaPose = async function (id, onp) {
  const P = await spdPose0.apply(this, arguments); const v = vids().find(x => x.id === id);
  if (v && vKind(v) === 'run') { const e = document.querySelector('[data-anaprog]'), w = {...v, slow: (+v.slow || 1) > 1 || v.capU || v.meta?.capFps ? +v.slow || 1 : anaSlow(P)};
    try { if (e) e.textContent = 'Recherche des appuis au sol…'; P.gc = await spdGround(id, P, w); } catch (e) { P.gc = null; } anaSides(P);
    try { if (vCam(v) === 'side' && P.step / w.slow < .0105) { const M = spdGo(P, w.slow), X = M.F.filter(f => f.p).map(f => (f.p[23][0] + f.p[24][0]) / 2), dir = Math.sign(X.at(-1) - X[0]) || 1, L = anaChain(M, dir, w.slow, null), leg = spdLeg(M), over = (a, b) => Math.min(a.t1, b.t1) - Math.max(a.t0, b.t0) > .02 * w.slow;
      // Les appuis que le bonhomme n'a vus qu'à moitié (caché, ou déjà au bord de l'image) : sur la ligne du sol des autres, relus eux aussi.
      if (L.length >= 3) { const mx = anMean(L.map(c => c.x)), my = anMean(L.map(c => c.y)), sxx = L.reduce((a, c) => a + (c.x - mx) ** 2, 0), m = sxx ? L.reduce((a, c) => a + (c.x - mx) * (c.y - my), 0) / sxx : 0; for (const c of anaToes(M, w.slow, leg)) if (Math.abs(c.y - my - m * (c.x - mx)) < .11 * leg && !L.some(q => over(q, c)) && !L.some(q => Math.abs(q.x - c.x) < .4 * leg)) L.push({...c, more: 1}); }
      if (L.length >= 2) { if (e) e.textContent = 'La pose et le décollage, à l\'image près…'; P.ge = await spdEdges(id, P, {...w, dir}, L); } } } catch (e) { P.ge = null; }
    await vdbPut('p:' + id, P); }
  return P;
};
/* v255 : ce qui précède la course ne compte pas : l'attente dans les blocs (elle faisait croire que l'athlète reste sur place), et le début où le suivi
   regardait quelqu'un d'autre (les hanches ne sautent pas de plus de 14 jambes par seconde). Garde 1,2 s avant le premier mouvement ; P.mv : ce moment. */
function spdEnd(P, slow) {
  // Le suivi finit sur quelqu'un d'immobile (le coach devant qui il passe) : un coureur lancé ne s'arrête pas net. On coupe là.
  const I = P.F.map((f, i) => f.p ? i : -1).filter(i => i >= 0), n = I.length, leg = anMed(I.map(i => Math.max(anDist(P.F[i].p[23], P.F[i].p[27]), anDist(P.F[i].p[24], P.F[i].p[28])))); if (n < 20 || !(leg > 0)) return P;
  const T = I.map(i => P.F[i].t / slow), X0 = I.map(i => (P.F[i].p[23][0] + P.F[i].p[24][0]) / 2 / leg), X = X0.map((x, q) => anMed(X0.slice(Math.max(0, q - 2), q + 3))), W = .1, V = X.map((x, q) => { let a = q; while (a > 0 && T[q] - T[a] < W) a--; return T[q] - T[a] >= .6 * W ? Math.abs(x - X[a]) / (T[q] - T[a]) : NaN; });
  const run = V.filter(v => v > 1.5), Vm = run.length >= 8 ? spdPct(run, .6) : 0; if (Vm < 2.5) return P;
  let q0 = n - 1, lo = X[n - 1], hi = lo; while (q0 > 0) { const x = X[q0 - 1], a = Math.min(lo, x), b = Math.max(hi, x); if (b - a > .8) break; lo = a; hi = b; q0--; }
  for (let q = q0; q < n && T[n - 1] - T[q] >= .15; q++) { let b = q; while (b < n - 1 && T[b] - T[q] < W) b++; if (Math.abs(X[b] - X[q]) / Math.max(.01, T[b] - T[q]) > .2 * Vm) continue; if (!(V[q] > .5 * Vm) || Math.abs(X[q] - X[0]) < 2) return P;
    let c = q; for (let k = q; k > 3 && T[q] - T[k] < W; k--) if (Math.abs(X0[k] - X0[k - 3]) / Math.max(.004, T[k] - T[k - 3]) > 1.5 * Vm) c = k - 2; const te = T[c] - (c === q ? .02 : .002); return {...P, F: P.F.map(f => f.p && f.t / slow > te ? {...f, p: null, w: null} : f), F0: P.F0 || P.F, fin: +te.toFixed(3)}; }
  return P;
}
function spdGo(P1, slow) {
  if (P1.mv != null || P1.fin != null) return P1; const P = spdEnd(P1, slow);
  const I = P.F.map((f, i) => f.p ? i : -1).filter(i => i >= 0), leg = spdLeg(P), n = I.length; if (n < 12 || !(leg > 0)) return P;
  const T = I.map(i => P.F[i].t / slow), X0 = I.map(i => (P.F[i].p[23][0] + P.F[i].p[24][0]) / 2 / leg), X = X0.map((x, q) => anMed(X0.slice(Math.max(0, q - 2), q + 3))), dir = Math.sign(X.at(-1) - X[0]); if (Math.abs(X.at(-1) - X[0]) < 2) return P;
  let cut = 0; for (let q = 1; q < n; q++) { const d = Math.abs(X0[q] - X0[q - 1]), t = Math.max(1e-3, T[q] - T[q - 1]); if (d < .35 || !((X.at(-1) - X0[q]) * dir > 1.5)) continue;
    let a = q, b = q - 1; while (a < n - 1 && T[a] < T[q] + .12) a++; while (b > 0 && T[b] > T[q - 1] - .12) b--; const va = (X[a] - X[q]) * dir / Math.max(.02, T[a] - T[q]), vb = (X[q - 1] - X[b]) * dir / Math.max(.02, T[q - 1] - T[b]);
    // Un saut bien plus long que ce qu'il a pu courir pendant ce temps.
    if (d > .45 && d / t > 14 && d - Math.abs(va) * t > .45 && Math.abs(X0[Math.min(n - 1, q + 2)] - X0[q - 1]) > .45) cut = q;
    // Un trou dans le suivi, immobile avant, et bien plus de chemin dans ce trou que sa vitesse d'après ne le permet : c'était quelqu'un d'autre.
    else if (t > Math.max(.03, 2.5 * P.step / slow) && va > 1 && Math.abs(vb) < .4 * va && (X0[q] - X0[q - 1]) * dir - va * t > .35) cut = q; }
  let m = -1, b = cut; for (let q = cut; q < n; q++) { while (b < n - 1 && T[b] < T[q] + .15) b++; if (T[b] - T[q] < .1) break; if ((X[b] - X[q]) * dir / (T[b] - T[q]) < .8 && (X.at(-1) - X[q]) * dir > 1.5) m = q; }
  if (!cut && m < 0) return P; const mv = m >= 0 ? T[m] + .06 : T[cut], lim = Math.max(T[cut], mv - 1.2), F = P.F.map(f => f.p && f.t / slow < lim - 1e-6 ? {...f, p: null, w: null} : f); return {...P, F, F0: P.F0 || P.F, mv};
}
/* v237 : les appuis. Caméra posée, un pied au sol ne bouge plus : sa pointe reste au même endroit. On cherche ces moments immobiles sur le bonhomme,
   on les croise avec les taches au sol de la silhouette, puis on garde la suite la plus complète : chaque pied plus loin que le précédent,
   0,14 à 0,45 s entre deux poses, un rythme régulier. Vérifié à l'œil image par image sur un vrai départ : avant, 76 ms de contact au lieu de 190. */
const spdLeg = P => spdPct(P.F.filter(f => f.p).map(f => Math.max(anDist(f.p[23], f.p[27]), anDist(f.p[24], f.p[28]))), .9);
function anaToes(P, slow, leg) {
  const F = P.F, dt = P.step, hold = Math.max(2, Math.round(.05 * slow / dt)), open = [], done = [], r = .15 * leg;
  F.forEach((f, i) => { if (!f.p) return; for (const s of ['G', 'D']) { const q = f.p[AN_SIDE[s].toe]; let o = null, bd = 1e9;
      for (const c of open) { if (i - c.i1 > hold || c.i1 === i) continue; const d = Math.hypot(q[0] - c.x, q[1] - c.y); if (d < r && d < bd) { bd = d; o = c; } }
      if (o) { o.L.push([i, q[0], q[1], s]); o.i1 = i; o.x = anMed(o.L.map(z => z[1])); o.y = anMed(o.L.map(z => z[2])); } else open.push({i1: i, x: q[0], y: q[1], L: [[i, q[0], q[1], s]]}); }
    for (let k = open.length - 1; k >= 0; k--) if (i - open[k].i1 > hold) done.push(...open.splice(k, 1)); });
  done.push(...open); const out = [];
  for (const o of done) { const y = spdPct(o.L.map(z => z[2]), .7), x = anMed(o.L.map(z => z[1])); let b0 = -1, b1 = -2, c0 = 0;
    // Le plus long moment où la pointe est à sa place et en bas (le pied qui arrive ou qui repart est au-dessus).
    // v255 : au ralenti, un appui fait 25 à 50 images : une ou deux images mal lues ne le coupent plus en morceaux.
    const TL = Math.floor(.012 * slow / dt), on = q => q < o.L.length && Math.abs(o.L[q][1] - x) <= .13 * leg && o.L[q][2] >= y - .065 * leg; for (let q = 0; q <= o.L.length; q++) { if (on(q)) continue; if (q < o.L.length && q > c0) { let h = 1; while (h <= TL && !on(q + h)) h++; if (h <= TL) { q += h - 1; continue; } } if (q - 1 - c0 > b1 - b0) { b0 = c0; b1 = q - 1; } c0 = q + 1; }
    if (b1 <= b0) continue; const K = o.L.slice(b0, b1 + 1), t0 = F[K[0][0]].t - dt / 2, t1 = F[K.at(-1)[0]].t + dt / 2, d = (t1 - t0) / slow; if (d < .045 || d > .6) continue;
    out.push({t0, t1, ti: F[K[0][0]].t, x: anMed(K.map(z => z[1])), mx: anMed(K.slice(0, Math.ceil(K.length / 2)).map(z => (F[z[0]].p[AN_SIDE[z[3]].heel][0] + z[1]) / 2)), y: spdPct(K.map(z => z[2]), .7), s: K.filter(z => z[3] === 'G').length * 2 >= K.length ? 'G' : 'D', toe: 1}); }
  // v256 : le même pied au même endroit, coupé en deux parce que le modèle a échangé gauche et droite : un seul appui.
  out.sort((p, q) => p.t0 - q.t0); for (let i = 1; i < out.length; i++) for (let k = i - 1; k >= 0; k--) { const p = out[k], q = out[i], g = (q.t0 - p.t1) / slow; if (Math.abs(p.x - q.x) > .08 * leg || g < -.01 || g > .03 || (q.t1 - p.t0) / slow > .3) continue; p.t1 = q.t1; if (p.s !== q.s) p.w = .9; out.splice(i--, 1); break; }
  // La ligne du sol (la caméra peut pencher un peu) : une pointe immobile bien au-dessus n'est pas un appui.
  if (out.length >= 4) { const sl = []; out.forEach((a, i) => out.slice(i + 1).forEach(b => { if (Math.abs(a.x - b.x) > .8 * leg) sl.push((b.y - a.y) / (b.x - a.x)); })); const m = clamp(anMed(sl) || 0, -.15, .15), c = spdPct(out.map(o => o.y - m * o.x), .6); return out.filter(o => o.y > c + m * o.x - .2 * leg); }
  return out;
}
// Gauche, droite : en course elles alternent. Un appui manqué ou en trop coupe la suite, et elle se recale toute seule deux appuis plus loin.
function anaAlt(L) {
  const n = L.length; if (n < 2) return L.map(x => x.s || 'G'); const C = ['G', 'D'], dt = L.slice(1).map((x, i) => x.t - L[i].t), md = anMed(dt) || .25, cost = (i, q) => L[i].s && L[i].s !== C[q] ? L[i].w ?? 1 : 0, bk = []; let D = [cost(0, 0), cost(0, 1)];
  for (let i = 1; i < n; i++) { const r = dt[i - 1] / md, same = r < 1.45 ? 1.6 : 0, alt = r < 1.45 || r > 2.6 ? 0 : .6, N = [], B = []; for (const q of [0, 1]) { const a = D[q] + same, b = D[1 - q] + alt; B[q] = a < b ? q : 1 - q; N[q] = Math.min(a, b) + cost(i, q); } bk.push(B); D = N; }
  let q = D[1] < D[0] ? 1 : 0; const S = [q]; for (let i = n - 2; i >= 0; i--) { q = bk[i][q]; S.unshift(q); } return S.map(x => C[x]);
}
// Un vrai appui : le pied au sol recule sous le corps, de la pose au décollage. Rend la part des appuis bien lus (null : impossible à dire).
function anaReadable(P, St, dir, slow) {
  const L = anaSmooth(P.F, P.step / slow), leg = spdLeg(P), I = L.map((p, i) => p ? i : -1).filter(i => i >= 0); if (!(leg > 0) || !I.length || St.length < 3) return null;
  const near = t => { let b = I[0]; for (const i of I) if (Math.abs(P.F[i].t - t) < Math.abs(P.F[b].t - t)) b = i; return b; }, rel = (i, s) => ((L[i][AN_SIDE[s].heel][0] + L[i][AN_SIDE[s].toe][0]) - (L[i][23][0] + L[i][24][0])) / 2 * dir / leg, R = [];
  for (const x of St) { const f = near(x.t * slow), z = near((x.t + (x.ct || .1)) * slow - P.step); if (z <= f) continue; R.push(['G', 'D'].some(s => rel(f, s) - rel(z, s) >= .1 && rel(f, s) > -.5 && L[f][AN_SIDE[s].toe][1] > L[f][AN_SIDE[s === 'G' ? 'D' : 'G'].toe][1] - .12 * leg)); }
  return R.length >= 3 ? R.filter(Boolean).length / R.length : null;
}
/* v255 : au ralenti, on connaît l'endroit et les instants de chaque appui. La jambe au sol est celle dont le pied est à cet endroit ; entre deux appuis, c'est
   celle qui reste derrière. Le modèle échangeait les deux jambes au milieu d'un appui, quand elles se croisent : les angles étaient ceux de l'autre jambe. */
function anaLegs(P, gc, dir, slow) {
  const PR = [[23, 24], [25, 26], [27, 28], [29, 30], [31, 32]], h = P.step / 2, sw = L => { const Q = L.slice(); for (const [a, b] of PR) { Q[a] = L[b]; Q[b] = L[a]; } return Q; }; let n = 0;
  const F = P.F.map(f => { if (!f.p) return f; let k = -1; while (k < gc.length - 1 && gc[k + 1].t0 <= f.t + h) k++;
    const q = f.p, X = s => (q[AN_SIDE[s].heel][0] + q[AN_SIDE[s].toe][0]) * dir, far = (s, c) => Math.hypot(q[AN_SIDE[s].toe][0] - c.x, q[AN_SIDE[s].toe][1] - c.y); let s = null;
    if (k < 0) { if (gc[0].t0 - f.t < .12 * slow) s = X('G') > X('D') ? gc[0].s : gc[0].s === 'G' ? 'D' : 'G'; }
    else { const c = gc[k], o = c.s === 'G' ? 'D' : 'G'; if (f.t <= c.t1 + h) s = far('G', c) <= far('D', c) ? c.s : o; else if (f.t - c.t1 < .16 * slow) s = X('G') <= X('D') ? c.s : o; }
    // s : le vrai nom de la jambe que le modèle appelle « G ».
    if (s == null || s === 'G') return f; n++; return {...f, p: sw(f.p), w: f.w ? sw(f.w) : f.w}; });
  return {...P, F, sw: n};
}
function anaChain(P, dir, slow, tMin) {
  const leg = spdLeg(P); if (!(leg > 0)) return [];
  const T = anaToes(P, slow, leg), G = (P.gc || []).slice(), lim = Math.max(1.6 * P.step, .035 * slow), used = new Set();
  // La silhouette et la pointe du pied disent la même chose : la moyenne des deux instants, plus juste que chacun seul.
  const N = T.map(c => { const g = G.map((q, i) => [q, i]).filter(([q]) => Math.abs(q.x - c.x) < .45 * leg && Math.min(q.t1, c.t1) - Math.max(q.t0, c.t0) > .4 * Math.min(q.t1 - q.t0, c.t1 - c.t0)).sort((a, b) => Math.abs(a[0].x - c.x) - Math.abs(b[0].x - c.x))[0]; if (!g) return {...c}; used.add(g[1]); const q = g[0];
    return {...c, t0: Math.abs(q.t0 - c.t0) <= lim ? (q.t0 + c.t0) / 2 : c.t0, t1: Math.abs(q.t1 - c.t1) <= lim ? (q.t1 + c.t1) / 2 : c.t1, both: 1}; });
  const I = P.F.map((f, i) => f.p ? i : -1).filter(i => i >= 0), at = t => { let b = I[0]; for (const i of I) if (Math.abs(P.F[i].t - t) < Math.abs(P.F[b].t - t)) b = i; return P.F[b].p; };
  G.forEach((c, i) => { if (used.has(i)) return; const p = at((c.t0 + c.t1) / 2); if (Math.min(...[29, 30, 31, 32].map(j => Math.hypot(p[j][0] - c.x, p[j][1] - c.y))) < .3 * leg) N.push({...c, ti: c.t0 + P.step / 2, w: .6}); });
  // v255 : les bords relus sur l'image (spdEdges) remplacent ceux du bonhomme, avant de choisir la suite.
  if (P.ge?.length) { const seen = new Map(); for (const c of N) { const g = P.ge.find(q => Math.abs(q.x - c.x) < .3 * leg && Math.min(q.t1 ?? c.t1, c.t1) > Math.max(q.t0 ?? c.t0, c.t0)); if (!g) continue; const a = g.t0 ?? c.t0, b = g.t1 ?? c.t1, d = (b - a) / slow; if (d < .07 || d > .6) continue; c.t0 = a; c.t1 = b; c.ti = a + P.step / 2; if (g.t0 != null && g.t1 != null) c.fe = g.e; if (seen.has(g)) c.dup = 1; else seen.set(g, c); } }
  // Au ralenti, un appui de moins de 70 ms n'existe pas (80 à 85 ms chez les plus rapides du monde) : c'est un pied qui passe, ou un appui coupé.
  const M = N.filter(c => !c.dup && (P.step / slow > .0105 || (c.t1 - c.t0) / slow >= .07) && (tMin == null || (P.step / slow < .0105 ? c.t0 + .03 * slow > tMin : (c.t0 + c.t1) / 2 > tMin))).sort((a, b) => a.t0 - b.t0), n = M.length;
  const w = M.map(c => { const d = (c.t1 - c.t0) / slow; return ((c.both ? .1 : .06) + (d <= .26 ? d : Math.max(0, .26 - 2 * (d - .26)))) * (c.w || 1); }), ok = (a, b) => { const dt = (b.t0 - a.t0) / slow, dx = (b.x - a.x) * dir / leg; return dt >= .14 && dt <= .45 && dx > .3 && dx < 4.5 && (a.t1 - b.t0) / slow <= .05; };
  const B = M.map(() => []); let best = null;
  for (let j = 0; j < n; j++) { B[j].push({s: w[j], i: -1, q: null, dt: null}); for (let i = 0; i < j; i++) if (ok(M[i], M[j])) { const dt = (M[j].t0 - M[i].t0) / slow; let z = null; for (const q of B[i]) { const s = q.s + w[j] - (q.dt != null ? .6 * Math.abs(q.dt - dt) : 0); if (!z || s > z.s) z = {s, i, q, dt}; } B[j].push(z); }
    for (const q of B[j]) if (!best || q.s > best.s) best = {...q, j}; }
  const out = []; for (let q = best; q; q = q.q ? {...q.q, j: q.i} : null) out.unshift({...M[q.j]});
  // v255 : au ralenti, avant le premier et après le dernier appui vraiment lus sur l'image, ce sont des pieds qui glissent ou des appuis coupés.
  const sur = c => c.fe != null && c.fe < .012; if (P.ge?.length && out.filter(sur).length >= Math.max(3, .5 * out.length)) { while (!sur(out[0])) out.shift(); while (!sur(out.at(-1))) out.pop(); }
  anaAlt(out.map(c => ({t: c.t0 / slow, s: c.s}))).forEach((s, i) => { out[i].s = s; });
  return out.map(c => ({t0: +c.t0.toFixed(4), t1: +c.t1.toFixed(4), ti: +c.ti.toFixed(4), x: +c.x.toFixed(1), mx: +(c.mx ?? c.x).toFixed(1), y: +c.y.toFixed(1), s: c.s, ...(c.fe != null ? {fe: c.fe} : {})}));
}
/* v237 : gauche et droite. De côté, le modèle confond parfois les deux jambes (ou les deux bras) d'une image à l'autre. On garde le chemin le plus
   régulier pour chacune, puis les noms que le modèle a donnés le plus souvent. */
// Au ralenti, une jambe ne peut pas sauter : un point loin du chemin de ses voisins (21 ms de chaque côté) est remis sur ce chemin.
function anaLimb(P, slow, leg) {
  const F = P.F, r = Math.max(3, Math.round(.021 / (P.step / slow))), O = F.map(f => f.p), N = O.map(p => p ? p.map(q => q.slice()) : null); let n = 0;
  for (const j of [13, 14, 15, 16, 25, 26, 27, 28, 29, 30, 31, 32]) for (let i = 0; i < F.length; i++) { if (!O[i]) continue; const Q = []; for (let k = Math.max(0, i - r); k <= Math.min(F.length - 1, i + r); k++) if (O[k] && k !== i) Q.push([k - i, O[k][j][0], O[k][j][1]]); if (Q.length < r) continue;
    // Le chemin : une courbe du second degré, refaite trois fois en écartant à chaque fois les points qui n'y sont pas.
    let W = Q.map(() => 1), c = null; for (let it = 0; it < 4; it++) { c = [1, 2].map(a => anFit2(Q, a, W)); if (!c[0] || !c[1]) break; const e = Q.map(q => Math.hypot(q[1] - (c[0][0] + c[0][1] * q[0] + c[0][2] * q[0] * q[0]), q[2] - (c[1][0] + c[1][1] * q[0] + c[1][2] * q[0] * q[0]))), s = Math.max(.025 * leg, 2.5 * anMed(e)); W = e.map(x => x < s ? (1 - (x / s) ** 2) ** 2 : 0); }
    if (!c?.[0] || !c[1] || W.filter(x => x > .3).length < .5 * Q.length) continue; if (Math.hypot(O[i][j][0] - c[0][0], O[i][j][1] - c[1][0]) > .16 * leg) { N[i][j][0] = +c[0][0].toFixed(1); N[i][j][1] = +c[1][0].toFixed(1); n++; } }
  F.forEach((f, i) => { if (N[i]) f.p = N[i]; }); return n;
}
function anFit2(Q, a, W) { let s0 = 0, s1 = 0, s2 = 0, s3 = 0, s4 = 0, t0 = 0, t1 = 0, t2 = 0; Q.forEach((q, i) => { const w = W[i], x = q[0], x2 = x * x, y = q[a]; s0 += w; s1 += w * x; s2 += w * x2; s3 += w * x2 * x; s4 += w * x2 * x2; t0 += w * y; t1 += w * x * y; t2 += w * x2 * y; });
  const D = s0 * (s2 * s4 - s3 * s3) - s1 * (s1 * s4 - s3 * s2) + s2 * (s1 * s3 - s2 * s2); if (Math.abs(D) < 1e-9) return null;
  return [(t0 * (s2 * s4 - s3 * s3) - s1 * (t1 * s4 - s3 * t2) + s2 * (t1 * s3 - s2 * t2)) / D, (s0 * (t1 * s4 - t2 * s3) - t0 * (s1 * s4 - s3 * s2) + s2 * (s1 * t2 - t1 * s2)) / D, (s0 * (s2 * t2 - s3 * t1) - s1 * (s1 * t2 - t1 * s2) + t0 * (s1 * s3 - s2 * s2)) / D]; }
function anaSides(P, slow = IO.cur?.slow) {
  if (!P?.F || P.lr) return P; const F = P.F, I = F.map((f, i) => f.p ? i : -1).filter(i => i >= 0); if (I.length < 6) return P; const leg = spdLeg(P) || 100;
  // v265 : à 240 images par seconde, deux images de suite sont presque pareilles : un échange gauche / droite ne se voyait pas dans l'accélération. On suit
  // d'abord les jambes sur une image tous les 1/60 s (vrai temps), puis chaque image entre deux prend le côté le plus proche de ce chemin.
  const sl = P.sl1 ? 1 : slow || 1, sp = Math.max(1, Math.round(1 / 60 / (P.step / sl)));
  const near2 = (pairs, use, K, S) => { const at = (k, j, q) => F[I[K[k]]].p[pairs[j][S[k] ? 1 - q : q]]; for (let k = 0; k < K.length - 1; k++) for (let m = K[k] + 1; m < K[k + 1]; m++) { const u = (F[I[m]].t - F[I[K[k]]].t) / (F[I[K[k + 1]]].t - F[I[K[k]]].t), d = o => use.reduce((s, j) => s + [0, 1].reduce((z, q) => { const a = at(k, j, q), b = at(k + 1, j, q), c = F[I[m]].p[pairs[j][o ? 1 - q : q]]; return z + Math.hypot(a[0] + (b[0] - a[0]) * u - c[0], a[1] + (b[1] - a[1]) * u - c[1]); }, 0), 0); out[m] = d(1) < d(0) ? 1 : 0; } };
  let out = [];
  const fix = (pairs, use) => {
    if (sp > 1 && I.length > 6 * sp) { const all = I.slice(), K = all.map((_, k) => k).filter(k => k % sp === 0 || k === all.length - 1), S0 = path(pairs, use, K.map(k => all[k])); out = Array(all.length).fill(0); K.forEach((k, j) => { out[k] = S0[j]; }); near2(pairs, use, K, S0); return turn(pairs, out); }
    return turn(pairs, path(pairs, use, I)); };
  const turn = (pairs, S) => { const flip = S.filter(Boolean).length * 2 > I.length; let n = 0;
    I.forEach((i, k) => { if (!!S[k] === flip) return; n++; for (const L of [F[i].p, F[i].w]) if (L) for (const [a, b] of pairs) { const t = L[a]; L[a] = L[b]; L[b] = t; } }); return n; };
  const path = (pairs, use, I) => {
    const pos = (i, s, j, q) => F[i].p[pairs[j][s ? 1 - q : q]], c3 = (a, b, c, sa, sb, sc) => { let t = 0; for (const j of use) for (const q of [0, 1]) { const u = pos(a, sa, j, q), v = pos(b, sb, j, q), w = pos(c, sc, j, q); t += Math.min(1.2, Math.hypot(w[0] - 2 * v[0] + u[0], w[1] - 2 * v[1] + u[1]) / leg); } return t; };
    let D = [0, .02, .02, .04]; const bk = [null, null];
    for (let k = 2; k < I.length; k++) { const N = [1e9, 1e9, 1e9, 1e9], from = [0, 0, 0, 0], cut = I[k] - I[k - 2] > 6 * sp;
      for (let sa = 0; sa < 2; sa++) for (let sb = 0; sb < 2; sb++) for (let sc = 0; sc < 2; sc++) { const s = D[sa * 2 + sb] + (cut ? 0 : c3(I[k - 2], I[k - 1], I[k], sa, sb, sc)) + sc * .02; if (s < N[sb * 2 + sc]) { N[sb * 2 + sc] = s; from[sb * 2 + sc] = sa; } }
      bk.push(from); D = N; }
    let st = D.indexOf(Math.min(...D)); const S = Array(I.length).fill(0); S[I.length - 1] = st & 1; S[I.length - 2] = st >> 1;
    for (let k = I.length - 1; k >= 2; k--) { const sa = bk[k][st]; S[k - 2] = sa; st = sa * 2 + (st >> 1); }
    return S; };
  const n1 = fix([[23, 24], [25, 26], [27, 28], [29, 30], [31, 32]], [1, 2, 4]), n2 = fix([[11, 12], [13, 14], [15, 16], [17, 18], [19, 20], [21, 22]], [1, 2]);
  P.lr = {legs: n1, arms: n2}; if (sp > 1) P.lr.fix = anaLimb(P, sl, leg); return P;
}
/* v262 : la phase trouvée toute seule. Trois signes, qui ne dépendent ni du ralenti ni des plots :
   · le départ se voit : une main au sol, ou immobile puis parti ;
   · le tronc : 45° aux premiers appuis, 10° ou moins vers 30 m (Nagahara 2014, von Lieres und Wilkau 2020) ;
   · la vitesse qui monte encore : k = part de vitesse gagnée par mètre (environ 9 % à 5 m, 3 % à 10 m, 1 % à 20 m, presque 0 après 30 m).
   pr : la phase du bloc prévu, elle ne tranche que quand la vidéo hésite. S : [{t, p}] ; W : largeur de l'image. */
function phaseRead(S, W, pr) {
  let L = S.filter(f => f.p); if (L.length < 4) return null;
  const hp = p => anMid(p[23], p[24]), sh = p => anMid(p[11], p[12]), lg = p => Math.max(anDist(p[23], p[25]) + anDist(p[25], p[27]), anDist(p[24], p[26]) + anDist(p[26], p[28]));
  const leg = spdPct(L.map(f => lg(f.p)), .8); if (!(leg > 0)) return null;
  const M = L.filter(f => { const b = anBox(f.p); return b && b.cx - b.w / 2 > .015 * W && b.cx + b.w / 2 < .985 * W; }); if (M.length >= 4) L = M;
  const n = L.length, X = L.map(f => hp(f.p)[0]), T = L.map(f => f.t), span = Math.max(...X) - Math.min(...X), mv = span > 1.5 * leg, face = Math.sign(anMed(L.map(f => ['G', 'D'].reduce((a, s) => a + f.p[AN_SIDE[s].toe][0] - f.p[AN_SIDE[s].heel][0], 0)))) || 1, dir = mv ? Math.sign(X.at(-1) - X[0]) || face : face;
  const lean = f => { const h = hp(f.p), q = sh(f.p); return Math.atan2((q[0] - h[0]) * dir, h[1] - q[1]) * 180 / Math.PI; }, A = L.map(lean);
  const low = f => { const p = f.p; return Math.max(p[15][1], p[16][1]) > Math.max(p[29][1], p[30][1], p[31][1], p[32][1]) - .2 * leg; };
  // Le départ : une main au sol au début, ou les hanches immobiles, puis il part d'au moins une jambe.
  let hand = -1, still = -1; if (mv) for (let i = 0; i < n - 2; i++) { const go = Math.abs(X.at(-1) - X[i]) > .7 * leg; if (go && low(L[i]) && A[i] > 45) hand = i; if (go && i && Math.abs(X[i] - X[0]) < .12 * leg && T[i] - T[0] > .12 * (T.at(-1) - T[0])) still = i; }
  if (hand > .6 * n && still < 0) hand = -1;
  const i0 = Math.max(hand, still, -1), B = A.slice(i0 + 1), tr = anMed(B.length > 2 ? B : A);
  // La vitesse : une courbe du second degré sur le trajet des hanches.
  let k = NaN, ks = NaN; const Q = L.slice(i0 + 1), sc = Q.length > 3 ? spdPct(Q.slice(0, Q.length >> 1).map(f => lg(f.p)), .8) / spdPct(Q.slice(Q.length >> 1).map(f => lg(f.p)), .8) : 1;
  if (mv && Q.length >= 7 && Math.abs(sc - 1) < .16) { const a = Q[0].t, b = Q.at(-1).t, u = Q.map(f => 2 * (f.t - a) / (b - a) - 1), y = Q.map(f => hp(f.p)[0] * dir / leg), m = u.length, E = j => u.reduce((q, z) => q + z ** j, 0), F = j => u.reduce((q, z, i) => q + y[i] * z ** j, 0);
    const s0 = m, s1 = E(1), s2 = E(2), s3 = E(3), s4 = E(4), D = s0 * (s2 * s4 - s3 * s3) - s1 * (s1 * s4 - s2 * s3) + s2 * (s1 * s3 - s2 * s2), f0 = F(0), f1 = F(1), f2 = F(2);
    const c2 = (s0 * (s2 * f2 - s3 * f1) - s1 * (s1 * f2 - s2 * f1) + f0 * (s1 * s3 - s2 * s2)) / D, c1 = (s0 * (f1 * s4 - f2 * s3) - f0 * (s1 * s4 - s2 * s3) + s2 * (s1 * f2 - s2 * f1)) / D, c0 = (f0 - s1 * c1 - s2 * c2) / s0;
    const e = Math.sqrt(u.reduce((q, z, i) => q + (y[i] - c0 - c1 * z - c2 * z * z) ** 2, 0) / Math.max(1, m - 3)), dv = c1 > 0 ? 2 * c2 / (c1 * c1) : NaN; if (c1 > .5) { k = dv / (.49 * anH()); ks = 2 * e / Math.sqrt(m * .09) / (c1 * c1) / (.49 * anH()); } }
  let sc2 = (tr - 12) / 3; if (Number.isFinite(k)) sc2 += clamp((k - .0075) / Math.max(.003, .7 * ks), -2.5, 2.5) * (ks < .02 ? 1 : .4);
  const st = hand >= 0 || still >= 0, first = anMed(A.slice(0, Math.max(2, Math.round(n * .3)))); let ph, sure, why;
  if (st) { ph = 'depart'; sure = true; why = hand >= 0 ? 'une main au sol au début' : 'immobile, puis parti'; }
  else if (k > .065 && k > 4 * ks) { ph = 'depart'; sure = k > .08; why = 'vitesse qui monte très vite'; }
  else if (first > 42 && !(k < .03)) { ph = 'depart'; sure = first > 48; why = `tronc penché à ${Math.round(first)}° dès le début`; }
  else { ph = sc2 > 0 ? 'acc' : 'vmax'; sure = Math.abs(sc2) >= 1; why = ph === 'acc' ? `tronc penché à ${Math.round(tr)}°${k > .0075 ? ', vitesse qui monte encore' : ''}` : `tronc à ${Math.round(tr)}°${Number.isFinite(k) && Math.abs(k) < .0075 ? ', vitesse stable' : ''}`; }
  if (!sure && ['depart', 'acc', 'vmax'].includes(pr)) { ph = pr; sure = true; why = 'le bloc de ta séance'; }
  return {ph, sure, why, tr: Math.round(tr), first: Math.round(first), k: Number.isFinite(k) ? +k.toFixed(4) : null, ks: Number.isFinite(ks) ? +ks.toFixed(4) : null, n};
}
// Avant l'analyse : on suit le coureur par le mouvement, puis on lit 16 images de son passage. Quelques secondes. stop() : une vraie analyse commence, on s'arrête.
async function phaseLook(v, stop) {
  const blob = await vdbGet(v.id); if (!blob) return null; const lm = await rcPoseMany(); if (!lm || stop()) return null; const el = anVidEl(blob), url = el.src;
  try {
    await new Promise(ok => { el.onloadeddata = ok; el.onerror = ok; setTimeout(ok, 6000); }); const W = el.videoWidth, H = el.videoHeight, D = el.duration || 0; if (!W || !D) return null;
    const a = v.clip ? v.clip[0] : 0, b = v.clip ? Math.min(D, v.clip[1]) : D, z = await anaZoom(el, a, b, +v.slow || 1, W, H, v.pick || null, () => { if (stop()) throw new Error('stop'); }).catch(() => null); if (stop()) return null;
    const pad = z && !z.P[0].edge ? .12 * (z.P.at(-1).t - z.P[0].t) : 0, t0 = z ? Math.max(a, z.P[0].t - pad) : a, t1 = z ? z.P.at(-1).t : b, N = 16, cv = document.createElement('canvas'), g = (cv.width = cv.height = 640, cv.getContext('2d')), S = [];
    for (let i = 0; i < N; i++) { if (stop()) return null; const t = t0 + (t1 - t0) * (i + .5) / N, q = z ? z(t) : null; if (z && !q) continue; await anSeek(el, t); if (q) { g.fillStyle = '#000'; g.fillRect(0, 0, 640, 640); g.drawImage(el, q.x, q.y, q.s, q.s, 0, 0, 640, 640); }
      ANA.ts = Math.max(performance.now(), ANA.ts + 2000); let r = null; try { r = lm.detectForVideo(q ? cv : el, ANA.ts); } catch (e) {}
      const C = (r?.landmarks || []).map(p => p.map(o => [q ? q.x + o.x * q.s : o.x * W, q ? q.y + o.y * q.s : o.y * H, o.visibility ?? 1])); if (!C.length) continue;
      const c = q ? [q.x + q.s / 2, q.y + q.s / 2] : S.length ? anMid(S.at(-1).p[23], S.at(-1).p[24]) : [W / 2, H / 2]; C.sort((m, o) => anDist(anMid(m[23], m[24]), c) - anDist(anMid(o[23], o[24]), c)); S.push({t, p: C[0]}); }
    if (S.length < 4) return null; const P = {F: S, W, H, step: (t1 - t0) / N, step2: (t1 - t0) / N}; if (spdSled(P)) return {ph: 'sled', sure: true, why: 'les bras tenus devant, comme au traîneau'}; return phaseRead(S, W, v.phB);
  } finally { URL.revokeObjectURL(url); el.remove(); }
}
const spdRun0 = anaRun;
anaRun = function (v0, P0) {
  let P = spdGo(spdMain(anaSides(P0, +v0.slow), v0), +v0.slow || 1); const sled = !v0.phase || v0.phase === 'auto' ? spdSled(P) : v0.phase === RUN_SLED, AU = !sled && (!v0.phase || v0.phase === 'auto'); let v = sled ? {...v0, phase: 'acc'} : v0;
  let A = spdRun0.call(this, v, P), pq = null;
  // v262 : la phase vient du départ vu, du tronc et de la vitesse qui monte, plus du tronc seul.
  if (AU && A?.kind === 'run') { pq = phaseRead(P.F, P.W, v0.phB); const w = A.go ? 'depart' : pq?.ph; if (A.go) pq = {...pq, ph: 'depart', sure: true, why: 'une main au sol au début'}; if (w) { v = {...v0, phase: w}; if (w !== A.ph) { const B = spdRun0.call(this, v, P); if (B?.kind === 'run') A = B; else v = v0; } } }
  // Les appuis de la silhouette sont préférés s'ils avancent bien dans le sens de la course (un pied plus loin à chaque appui).
  const L0 = P.F.filter(f => f.p), dirS = A?.dir || (L0.length >= 2 ? Math.sign((L0.at(-1).p[23][0] + L0.at(-1).p[24][0]) - (L0[0].p[23][0] + L0[0].p[24][0])) || 1 : 1);
  const tOut = A?.go ? Math.max(A.go.t ?? -1, A.go.h ?? -1) * (+v.slow || 1) : null, gc = vCam(v) === 'side' ? anaChain(P, dirS, +v.slow || 1, tOut) : [];
  if (gc.length >= 3 && P.step / (+v.slow || 1) < .0105) P = anaLegs(P, gc, dirS, +v.slow || 1);
  // v255 : au ralenti, l'ancien repérage coupe chaque appui en morceaux (12 bouts pour 8 appuis) : on ne compte que les vrais appuis (70 ms ou plus, 0,14 s d'écart).
  const mono = gc.length >= 3, nA = P.step / (+v.slow || 1) > .0105 ? A.steps?.length || 0 : (A.steps || []).reduce((a, x) => x.ct >= .07 && x.ct < .45 && !(x.t - a.t < .14) ? {n: a.n + 1, t: x.t} : a, {n: 0, t: -9}).n;
  if (A?.kind === 'run' && (nA < 3 || (mono && gc.length >= .6 * nA)) && gc.length >= 3 && !((v.m?.poses || []).length >= 2)) {
    const B = spdRun0.call(this, {...v, m: {...(v.m || {}), poses: gc.map(c => c.ti), offs: gc.map(c => c.t1 + P.step * .1), sx: gc.map(c => c.x), mx: gc.map(c => c.mx), ss: gc.map(c => c.s), t0: gc.map(c => c.t0), tm: gc.map(c => (c.t1 - c.t0) / (+v.slow || 1)), fe: gc.map(c => c.fe)}}, P);
    if ((B.steps?.length || 0) >= Math.min(3, nA) && (B.steps?.length || 0) >= 3 || (B.steps?.length || 0) > (A.steps?.length || 0)) A = {...B, manual: false, sil: true};
  }
  if (A?.kind === 'run') { try { A.gc = gc; A.chrono = spdCalc(v, P, A); } catch (e) { A.chrono = {err: String(e?.message || e)}; } delete A.gc; }
  // La phase d'après la vitesse : au-delà de 8,8 m/s (plus de 90 % de sa vitesse max, 9,6 à 10,3 m/s à son niveau d'après
  // coach-sprint), Oscar n'est plus dans ses premiers appuis. Les repères du départ (tronc à 45°, pied derrière la hanche)
  // seraient faux ; ceux de la vitesse max s'appliquent.
  const C = A?.chrono, vm = C?.avg?.v || 0;
  if (A?.kind === 'run' && AU && !A.go && A.ph !== 'vmax' && vm >= 8.8) {
    const g2 = (A.sil && gc.length >= 3) ? {...(v.m || {}), poses: gc.map(c => c.ti), offs: gc.map(c => c.t1 + P.step * .1), sx: gc.map(c => c.x), mx: gc.map(c => c.mx), ss: gc.map(c => c.s), t0: gc.map(c => c.t0), tm: gc.map(c => (c.t1 - c.t0) / (+v.slow || 1)), fe: gc.map(c => c.fe)} : v.m;
    const B = spdRun0.call(this, {...v, phase: 'vmax', m: g2}, P); if (B?.kind === 'run' && (B.steps?.length || 0) >= (A.steps?.length || 0)) A = {...B, sil: A.sil, manual: A.manual, chrono: C, phWhy: 'vitesse'}; if (A.phWhy) pq = {...pq, ph: 'vmax', sure: true, why: `${fx(vm, 1)} m/s`};
  }
  if (pq && A?.kind === 'run') A.phQ = {ph: A.ph, sure: !!pq.sure, why: pq.why, tr: pq.tr, k: pq.k};
  if (A?.kind === 'run' && C && !C.err && C.rate) {
    // Une seule fréquence à l'écran : (appuis − 1) / (dernière pose − première), comme le protocole coach-sprint.
    const acc = A.ph === 'depart' || A.ph === 'acc', fq = C.rate, lv = acc ? anLv(fq, 4.0, 3.6, true) : anLv(fq, 4.4, 4.1, true);
    A.rows = (A.rows || []).map(r => r.k === 'fq' ? {...r, v: fq, txt: fx(fq, 2) + ' pas/s', lvl: lv} : r); A.key = {...(A.key || {}), fq};
  }
  if (A?.kind === 'run' && (A.steps?.length || 0) >= 3) {
    // Un angle qui change beaucoup d'un appui à l'autre (bonhomme mal placé sur une image floue) ne peut pas être un
    // « point faible » : il passe en « à vérifier », avec la raison.
    const SD = {trunk: 12, knee: 15, shin: 12, ank: 15, hipx: 12, td: .15}, va = {};
    for (const k in SD) { const L2 = A.steps.map(x => x[k]).filter(Number.isFinite), sl = A.fine && (A.ph === 'depart' || A.ph === 'acc') && L2.length >= 4 ? anSlope(L2) : 0; if (L2.length >= 3 && spdSd(L2.map((y, i) => y - sl * i)) > SD[k]) va[k] = 1; }
    if (Object.keys(va).length) A.rows = (A.rows || []).map(r => va[r.k] && r.lvl === 'bad' ? {...r, lvl: 'warn', txt: r.txt + ' · très variable d\'un appui à l\'autre'} : r);
    A.vary = Object.keys(va);
  }
  if (A?.kind === 'run' && (A.prec || 0) > 20 && !A.fine) {
    // À 30 images/s, une image = 33 ms : le contact se mesure à ± 33 ms, et la première image au sol arrive jusqu'à
    // 33 ms après la vraie pose (genou, tibia, cheville et cuisses bougent de 10 à 20° pendant ce temps ; les hanches
    // avancent de 30 cm à 9 m/s). Ces mesures ne peuvent pas être un « point faible » : elles passent « à vérifier »,
    // sauf le pied devant la hanche s'il dépasse le repère même avec cette marge.
    const legM = .49 * anH(), mg = C?.avg?.v ? C.avg.v * A.prec / 2000 / legM : .15, acc = A.ph === 'depart' || A.ph === 'acc', tdBad = acc ? .15 : .4;
    const chk = ' · à vérifier au ralenti';
    A.rows = (A.rows || []).map(r => r.lvl !== 'bad' ? r : r.k === 'ct' ? {...r, lvl: 'warn', txt: r.txt.replace(/ · précision.*$/, '') + chk}
      : r.k === 'td' ? (r.v - mg > tdBad ? r : {...r, lvl: 'warn', txt: r.txt + chk}) : ['knee', 'shin', 'ank', 'sep', 'hipx'].includes(r.k) ? {...r, lvl: 'warn', txt: r.txt + chk} : r);
  }
  if (A?.kind === 'run') {
    if (C && !C.err) A.key = C.still ? {...(A.key || {}), len: null, spd: null} : {...(A.key || {}), len: C.len?.m ?? A.key?.len ?? null, spd: C.avg?.v ?? A.key?.spd ?? null};
    const rd = anaReadable(P, C?.steps || A.steps || [], A.dir || C?.dir || 1, +v.slow || 1); if (rd != null) A.read = +rd.toFixed(2);
  }
  if (A?.kind === 'run' && sled) A = spdSledRows(A, v0, P);
  return A;
};
const spdRely0 = anaRely;
anaRely = function (v, Q, A, U) {
  const out = spdRely0.apply(this, arguments), R = out?.rel;
  if (!R || vKind(v) !== 'run' || vCam(v) !== 'side' || !U || U.useT / (+v.slow || 1) < .6) return out;
  const why = R.why.filter(x => !/n'est trouvée que sur/.test(x)); if (why.length === R.why.length) return out;
  const ok = !why.length || (why.length === 1 && out.view?.q === 'biais' && (out.rows || []).length >= 4);
  return {...out, rel: {...R, ok, why, tips: R.tips.filter(x => !/une seule personne/.test(x))}};
};
const spdMs = x => Number.isFinite(x) ? Math.round(x * 1000) + ' ms' : '–';
/* ---- one-bar.js ---- */
const BAR = {mark: null, busy: false}; ANA.showPath = true;
const barOf = v => v?.bar || null;
const BAR_OLY = ['clean', 'snatch', 'jerk', 'pull'];
const barNum = (x, d) => Number.isFinite(x) ? fx(x, d) : '–';
function barEngine(R) {
  const RG = [.14, .28, .42, .56, .7, .82, .9], NA = 36, NE = 64;
  const ring = RG.map((f, i) => Array.from({length: NA}, (_, j) => { const a = (j + i / RG.length) / NA * 2 * Math.PI; return [Math.cos(a) * f * R, Math.sin(a) * f * R]; }));
  const edge = Array.from({length: NE}, (_, j) => [Math.cos(j / NE * 2 * Math.PI), Math.sin(j / NE * 2 * Math.PI)]);
  let D = null, W = 0, H = 0;
  const at = (x, y) => { x = Math.round(x); y = Math.round(y); return x < 0 || y < 0 || x >= W || y >= H ? -1 : (y * W + x) * 4; };
  const med = a => { a.sort((p, q) => p - q); return a.length ? a[a.length >> 1] : 0; };
  function cerr(col, x, y, k, q) { let s = 0, n = 0;
    for (let i = 0; i < ring.length; i++) { const c = col[i]; if (!c) continue;
      for (let j = 0; j < NA; j++) { const p = at(x + ring[i][j][0] * k * q, y + ring[i][j][1] * k); if (p < 0) continue;
        s += Math.min(150, Math.abs(D[p] - c[0]) + Math.abs(D[p + 1] - c[1]) + Math.abs(D[p + 2] - c[2])); n++; } }
    return n > ring.length * NA * .3 ? s / n : 150; }
  function edg(x, y, k, q) { let s = 0, n = 0; const ry = R * k, rx = ry * q;
    for (const [c, sn] of edge) { const a = at(x + c * (rx - 1.6), y + sn * (ry - 1.6)), b = at(x + c * (rx + 1.6), y + sn * (ry + 1.6)); if (a < 0 || b < 0) continue;
      n++; s += Math.min(1, (Math.abs(D[a] - D[b]) + Math.abs(D[a + 1] - D[b + 1]) + Math.abs(D[a + 2] - D[b + 2])) / 60); }
    return n > NE * .3 ? s / n : 0; }
  function tpl(x, y, k, q) {
    const col = ring.map(r => { const ch = [[], [], []]; for (const o of r) { const p = at(x + o[0] * k * q, y + o[1] * k); if (p >= 0) { ch[0].push(D[p]); ch[1].push(D[p + 1]); ch[2].push(D[p + 2]); } }
      return ch[0].length > NA * .25 ? ch.map(med) : null; });
    return {col, err: cerr(col, x, y, k, q), e: Math.max(.15, edg(x, y, k, q))}; }
  const parts = (T, x, y, k, q) => ({c: Math.exp(-Math.max(0, cerr(T.col, x, y, k, q) - T.err) / 30), e: edg(x, y, k, q) / T.e});
  const score = (T, x, y, k, q) => { const p = parts(T, x, y, k, q); return .55 * p.c + .45 * Math.min(1, p.e); };
  // Autour de la position prévue : grille de 2 px, puis le pixel. Un léger coût pour les sauts loin de la prévision.
  function search(Ts, px, py, range, k, q) { let best = null;
    const test = (x, y) => { let s = -2; for (const o of Ts) s = Math.max(s, score(o.t, x, y, k, q) - o.pen); const z = Math.hypot(x - px, y - py) / range, v = s - .06 * z * z; if (!best || v > best.v) best = {v, s, x, y}; };
    const cx = Math.round(px), cy = Math.round(py);
    for (let y = cy - range; y <= cy + range; y += 2) for (let x = cx - range; x <= cx + range; x += 2) test(x, y);
    const bx = best.x, by = best.y; for (let y = by - 1; y <= by + 1; y++) for (let x = bx - 1; x <= bx + 1; x++) test(x, y);
    return best; }
  const para = (a, b, c) => { const z = a - 2 * b + c; return z < 0 ? Math.max(-.5, Math.min(.5, .5 * (a - c) / z)) : 0; };
  // Taille et ovale ajustés autour de la position trouvée, puis le dixième de pixel.
  function refine(T, x, y, k, q, hold) { let best = null; const sp = hold ? 0 : 1;
    for (let dk = -sp; dk <= sp; dk++) for (let dq = -sp; dq <= sp; dq++) { const k2 = Math.max(.7, Math.min(1.35, k + dk * .025)), q2 = Math.max(.7, Math.min(1.15, q + dq * .025));
      for (let oy = -2; oy <= 2; oy++) for (let ox = -2; ox <= 2; ox++) { const p = parts(T, x + ox, y + oy, k2, q2), v = p.c + Math.min(1.5, p.e) - .004 * (Math.abs(dk) + Math.abs(dq)) - .002 * (ox * ox + oy * oy);
        if (!best || v > best.v) best = {v, x: x + ox, y: y + oy, k: k2, q: q2}; } }
    const nk = k + (best.k - k) * .5, nq = q + (best.q - q) * .5, f = (a, b) => score(T, a, b, nk, nq), s0 = f(best.x, best.y);
    return {k: nk, q: nq, x: best.x + para(f(best.x - 1, best.y), s0, f(best.x + 1, best.y)), y: best.y + para(f(best.x, best.y - 1), s0, f(best.x, best.y + 1))}; }
  function everywhere(T, k, q) { let b = {s: -1};
    for (let y = 0; y < H; y += 4) for (let x = 0; x < W; x += 4) { const v = score(T, x, y, k, q); if (v > b.s) b = {s: v, x, y}; }
    return b.s < .6 ? b : search([{t: T, pen: 0}], b.x, b.y, 4, k, q); }
  return {R, set: (d, w, h) => { D = d; W = w; H = h; }, tpl, search, refine, everywhere, size: () => [W, H]};
}
function barWin(src, vw, vh, N, hs) {
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', {willReadFrequently: true}), gray = new Float32Array(N * N), o = {x: 0, y: 0, hs, N};
  o.grab = (px, py) => { const side = N / hs, f = (src.videoWidth || src.width) / vw; o.x = px - side / 2; o.y = py - side / 2; g.fillStyle = '#000'; g.fillRect(0, 0, N, N);
    g.drawImage(src, o.x * f, o.y * f, side * f, side * f, 0, 0, N, N); const d = g.getImageData(0, 0, N, N).data; for (let i = 0; i < N * N; i++) gray[i] = .299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2]; };
  o.px = (x, y) => { if (x < 0 || y < 0 || x >= N - 1 || y >= N - 1) return 0; const x0 = x | 0, y0 = y | 0, fx_ = x - x0, fy = y - y0, i = y0 * N + x0;
    return gray[i] * (1 - fx_) * (1 - fy) + gray[i + 1] * fx_ * (1 - fy) + gray[i + N] * (1 - fx_) * fy + gray[i + N + 1] * fx_ * fy; };
  return o;
}
const barPeak = (a, b, c) => { const d = a - 2 * b + c; return d < 0 ? Math.max(-.5, Math.min(.5, .5 * (a - c) / d)) : 0; };
function barCenter(src, vw, vh, sel) {
  const hs = Math.min(1.5, 90 / sel.r), R = sel.r * hs, reach = Math.max(4, Math.round(R * .15)), N = Math.ceil((R * 1.32 + reach + 4) * 2), win = barWin(src, vw, vh, N, hs), NA = 72;
  const dir = Array.from({length: NA}, (_, a) => [Math.cos(a / NA * 2 * Math.PI), Math.sin(a / NA * 2 * Math.PI)]);
  win.grab(sel.x, sel.y); const cx = (sel.x - win.x) * hs, cy = (sel.y - win.y) * hs; let best = {v: -1};
  const sc = (x, y, q) => { let tot = 0; for (let rho = R * .1; rho <= R * 1.15; rho += 1.5) { let m = 0; for (const [ux0, uy] of dir) { const ux = ux0 * q; m += win.px(x + ux * (rho + 1), y + uy * (rho + 1)) - win.px(x + ux * (rho - 1), y + uy * (rho - 1)); } m /= NA; tot += m * m; } return tot; };
  const test = (dx, dy, q) => { const raw = sc(cx + dx, cy + dy, q), v = raw * (1 - .35 * (dx * dx + dy * dy) / (reach * reach)); if (v > best.v) best = {v, s: raw, x: dx, y: dy, q}; };
  for (let q = .8; q <= 1.081; q += .04) for (let dy = -reach; dy <= reach; dy += 2) for (let dx = -reach; dx <= reach; dx += 2) test(dx, dy, q);
  const b = best; for (let q = b.q - .02; q <= b.q + .021; q += .01) for (let dy = b.y - 2; dy <= b.y + 2; dy++) for (let dx = b.x - 2; dx <= b.x + 2; dx++) test(dx, dy, q);
  let X = cx + best.x, Y = cy + best.y; const s0 = best.s;
  X += barPeak(sc(X - 1, Y, best.q), s0, sc(X + 1, Y, best.q)); Y += barPeak(sc(cx + best.x, Y - 1, best.q), s0, sc(cx + best.x, Y + 1, best.q));
  return {x: win.x + X / hs, y: win.y + Y / hs, q: best.q};
}
function barRim(src, vw, vh, r) {
  const hs = Math.min(1.5, 150 / r), N = Math.ceil(r * 1.45 * 2 * hs) + 8, win = barWin(src, vw, vh, N, hs), NR = 120;
  return {fit(c) {
    win.grab(c.cx, c.cy); const cx0 = (c.cx - win.x) * hs, cy0 = (c.cy - win.y) * hs, rx0 = c.rx * hs, ry0 = c.ry * hs, e = {cx: cx0, cy: cy0, rx: rx0, ry: ry0}; let span = Math.max(5, ry0 * .07), used = 0;
    for (let it = 0; it < 3; it++) { const pts = [];
      for (let a = 0; a < NR; a++) { const co = Math.cos(a / NR * 2 * Math.PI), si = Math.sin(a / NR * 2 * Math.PI), bx = e.cx + e.rx * co, by = e.cy + e.ry * si; let nx = co / e.rx, ny = si / e.ry; const nl = Math.hypot(nx, ny); nx /= nl; ny /= nl;
        const gr = []; let mx = 0; for (let t = -span; t <= span; t++) { const v = Math.abs(win.px(bx + nx * (t + 1), by + ny * (t + 1)) - win.px(bx + nx * (t - 1), by + ny * (t - 1))); gr.push(v); if (v > mx) mx = v; }
        if (mx < 18) continue;
        // Le contraste net le plus à l'extérieur : le bord du disque, pas celui de la face peinte.
        for (let t = gr.length - 2; t > 0; t--) if (gr[t] >= mx * .6 && gr[t] >= gr[t - 1] && gr[t] >= gr[t + 1]) { const off = -span + t + barPeak(gr[t - 1], gr[t], gr[t + 1]); pts.push([bx + nx * off, by + ny * off]); break; } }
      if (pts.length < NR * .35) return null;
      for (let s = 0; s < 4; s++) { const A = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], B = [0, 0, 0, 0]; used = 0; const cut = Math.max(1.5, 4 - s);
        for (const p of pts) { const dx = p[0] - e.cx, dy = p[1] - e.cy, len = Math.hypot(dx, dy) || 1, d = Math.hypot(dx / e.rx, dy / e.ry) || 1, res = len - len / d; if (Math.abs(res) > cut) continue;
          const w = (1 - (res / cut) ** 2) ** 2, ca = dx / len, sa = dy / len, J = [ca, sa, ca * ca, sa * sa]; used++;
          for (let m = 0; m < 4; m++) { B[m] += w * J[m] * res; for (let n = 0; n < 4; n++) A[m][n] += w * J[m] * J[n]; } }
        if (used < NR * .25) return null;
        const X = barSolve4(A, B); e.cx += X[0]; e.cy += X[1]; e.rx += X[2]; e.ry += X[3]; }
      span = Math.max(3, span * .6); }
    if (Math.abs(e.ry / ry0 - 1) > .08 || Math.abs(e.rx / rx0 - 1) > .1 || Math.hypot(e.cx - cx0, e.cy - cy0) > ry0 * .1) return null;
    return {cx: win.x + e.cx / hs, cy: win.y + e.cy / hs, rx: e.rx / hs, ry: e.ry / hs, support: used / NR}; }};
}
function barSolve4(A, B) { A = A.map(r => r.slice()); B = B.slice(); for (let m = 0; m < 4; m++) A[m][m] += 1e-3;
  for (let k = 0; k < 4; k++) for (let m = k + 1; m < 4; m++) { const f = A[m][k] / A[k][k]; for (let n = k; n < 4; n++) A[m][n] -= f * A[k][n]; B[m] -= f * B[k]; }
  const X = [0, 0, 0, 0]; for (let k = 3; k >= 0; k--) { let s = B[k]; for (let n = k + 1; n < 4; n++) s -= A[k][n] * X[n]; X[k] = s / A[k][k]; } return X; }
function barCam(src, vw, vh, r) {
  const sc = Math.min(1, 360 / vw), W = Math.round(vw * sc), H = Math.round(vh * sc), c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', {willReadFrequently: true}), T = 10; let pat = null, last = {x: 0, y: 0}, base = {x: 0, y: 0}, vel = {x: 0, y: 0}, bx = 0;
  const grab = () => { g.drawImage(src, 0, 0, W, H); const d = g.getImageData(0, 0, W, H).data, a = new Float32Array(W * H); for (let i = 0; i < W * H; i++) a[i] = .299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2]; return a; };
  const cut = (a, x, y) => { const v = new Float32Array((2 * T + 1) ** 2); let k = 0, m = 0; for (let j = -T; j <= T; j++) for (let i = -T; i <= T; i++) { v[k] = a[(y + j) * W + x + i]; m += v[k++]; } m /= k; let s = 0; for (let i = 0; i < k; i++) { v[i] -= m; s += v[i] * v[i]; } const n = Math.sqrt(s) || 1; for (let i = 0; i < k; i++) v[i] /= n; return v; };
  function choose(a) { const cand = [];
    for (let y = T + 14; y < H - T - 14; y += 14) for (let x = T + 14; x < W - T - 14; x += 14) { if (Math.abs(x - bx * sc) < r * sc * 1.6) continue;
      // Un coin : du contraste dans les deux directions (sinon le repère glisse le long d'un bord).
      let gx = 0, gy = 0, gxy = 0; for (let j = -T; j < T; j += 2) for (let i = -T; i < T; i += 2) { const o = (y + j) * W + x + i, dx = a[o + 1] - a[o], dy = a[o + W] - a[o]; gx += dx * dx; gy += dy * dy; gxy += dx * dy; }
      const cn = (gx + gy - Math.sqrt((gx - gy) ** 2 + 4 * gxy * gxy)) / 2; if (cn > 3000) cand.push({x, y, c: cn}); }
    cand.sort((u, v) => v.c - u.c); const out = [], cell = {};
    for (const p of cand) { const key = Math.floor(p.x / W * 5) + '_' + Math.floor(p.y / H * 8); if ((cell[key] || 0) < 2 && out.length < 40 && out.every(o => Math.hypot(o.x - p.x, o.y - p.y) > 22)) { cell[key] = (cell[key] || 0) + 1; p.t = cut(a, p.x, p.y); out.push(p); } }
    return out; }
  function locate(a, p) { const cx = Math.round(p.x + last.x + vel.x), cy = Math.round(p.y + last.y + vel.y); let b = {s: -2};
    // Corrélation normalisée sans copie : le motif est déjà centré, donc Σ(v − m)·t = Σ v·t.
    const nc = (x, y) => { if (x < T || y < T || x >= W - T || y >= H - T) return -2; let s = 0, m = 0, q = 0, k = 0;
      for (let j = -T; j <= T; j++) { const o = (y + j) * W + x; for (let i = -T; i <= T; i++) { const v = a[o + i]; s += v * p.t[k++]; m += v; q += v * v; } }
      m /= k; return s / Math.sqrt(Math.max(1e-6, q - k * m * m)); };
    for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) { const s = nc(cx + dx, cy + dy); if (s > b.s) b = {s, x: cx + dx, y: cy + dy}; }
    if (b.s < .85) return null; return {x: b.x + barPeak(nc(b.x - 1, b.y), b.s, nc(b.x + 1, b.y)) - p.x, y: b.y + barPeak(nc(b.x, b.y - 1), b.s, nc(b.x, b.y + 1)) - p.y}; }
  const total = () => ({x: (base.x + last.x) / sc, y: (base.y + last.y) / sc});
  return {step(nx) { if (nx !== undefined) bx = nx; const a = grab(); if (!pat) { pat = choose(a); return total(); }
    const d = pat.map(p => locate(a, p)).filter(Boolean), ex = last.x + vel.x, ey = last.y + vel.y; let near = [], most = 0;
    // Le déplacement retenu : celui sur lequel le plus de repères s'accordent (l'athlète qui bouge est mis de côté).
    for (const c of d) { const grp = d.filter(m => Math.hypot(m.x - c.x, m.y - c.y) < 1.2), v = grp.length + (Math.hypot(c.x - ex, c.y - ey) < 2 ? 1.5 : 0); if (v > most) { most = v; near = grp; } }
    if (near.length >= 3) { const now = {x: anMean(near.map(m => m.x)), y: anMean(near.map(m => m.y))}; vel = {x: now.x - last.x, y: now.y - last.y}; last = now; } else vel = {x: 0, y: 0};
    if (near.length < Math.max(5, pat.length * .35) || Math.hypot(last.x, last.y) > 45) { const fr = choose(a); if (fr.length >= 3) { base = {x: base.x + last.x, y: base.y + last.y}; last = {x: 0, y: 0}; pat = fr; } }
    return total(); }};
}
/* v237 : le disque filmé de biais, ou une pile de disques, n'a pas un bord rond et net. On suit alors sa FACE telle qu'on la voit : l'image du disque prise
   au départ est recalée à chaque image (déplacement, taille, inclinaison, rotation), en 3 tailles d'image. Quand l'aspect change trop, on reprend une
   nouvelle image de la même face : l'erreur ne s'ajoute qu'à ce moment-là. */
function barFace(src, vw, vh, r) {
  const R = 44, sc = Math.min(1, R / r), Rr = r * sc, W0 = Math.round(vw * sc), H0 = Math.round(vh * sc), c = document.createElement('canvas'); c.width = W0; c.height = H0; const g = c.getContext('2d', {willReadFrequently: true}), LV = [];
  const grid = [0, 1, 2].map(l => { const st = 2 ** l, m = Math.floor(.78 * Rr / st), O = []; for (let v = -m; v <= m; v++) for (let u = -m; u <= m; u++) if (Math.hypot(u, v) * st <= .78 * Rr) O.push([u * st, v * st]); return O; });
  function grab() { g.drawImage(src, 0, 0, W0, H0); const d = g.getImageData(0, 0, W0, H0).data; let w = W0, h = H0, a = new Float32Array(w * h); for (let i = 0; i < w * h; i++) a[i] = .299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2]; LV[0] = {a, w, h};
    for (let l = 1; l < 3; l++) { const p = LV[l - 1], w2 = p.w >> 1, h2 = p.h >> 1, b = new Float32Array(w2 * h2); for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) { const i = 2 * y * p.w + 2 * x; b[y * w2 + x] = (p.a[i] + p.a[i + 1] + p.a[i + p.w] + p.a[i + p.w + 1]) / 4; } LV[l] = {a: b, w: w2, h: h2}; } }
  const px = (L, l, x, y) => { const s = 2 ** l; x = (x + .5) / s - .5; y = (y + .5) / s - .5; if (!(x >= 0 && y >= 0 && x < L.w - 1 && y < L.h - 1)) return NaN; const x0 = x | 0, y0 = y | 0, fx_ = x - x0, fy = y - y0, i = y0 * L.w + x0; return (L.a[i] * (1 - fx_) + L.a[i + 1] * fx_) * (1 - fy) + (L.a[i + L.w] * (1 - fx_) + L.a[i + L.w + 1] * fx_) * fy; };
  // m = [a, b, x, c, d, y] : point de la face (u, v) → image (a·u + b·v + x, c·u + d·v + y).
  const put = (m, u, v) => [m[0] * u + m[1] * v + m[2], m[3] * u + m[4] * v + m[5]];
  function face(m) { const L = grid.map((O, l) => { const e = 2 ** l, n = O.length, t = new Float32Array(n), gu = new Float32Array(n), gv = new Float32Array(n), ok = new Uint8Array(n); let s = 0, q = 0, k = 0;
      O.forEach(([u, v], i) => { const f = (a, b) => { const z = put(m, a, b); return px(LV[l], l, z[0], z[1]); }, x = f(u, v), a = f(u + e, v), b = f(u - e, v), d = f(u, v + e), h = f(u, v - e); if (![x, a, b, d, h].every(Number.isFinite)) return; ok[i] = 1; t[i] = x; gu[i] = (a - b) / 2 / e; gv[i] = (d - h) / 2 / e; s += x; q += x * x; k++; });
      const mean = s / (k || 1), sd = Math.sqrt(Math.max(1e-3, q / (k || 1) - mean * mean)); for (let i = 0; i < n; i++) { t[i] = (t[i] - mean) / sd; gu[i] /= sd; gv[i] /= sd; } return {t, gu, gv, ok, k}; }); return {L, m: m.slice()}; }
  // La ressemblance entre la face gardée et l'image, à la position m (1 = pareil).
  function same(F, l, m) { const O = grid[l], T = F.L[l]; let s = 0, q = 0, k = 0, c0 = 0, st = 0, sq = 0; for (let i = 0; i < O.length; i++) { if (!T.ok[i]) continue; const z = put(m, O[i][0], O[i][1]), v = px(LV[l], l, z[0], z[1]); if (v !== v) continue; s += v; q += v * v; c0 += v * T.t[i]; st += T.t[i]; sq += T.t[i] * T.t[i]; k++; } if (k < .5 * T.k || k < 40) return -1; return (c0 - s * st / k) / Math.sqrt(Math.max(1e-6, (q - s * s / k) * (sq - st * st / k))); }
  function align(F, m0, lv0 = 2) { let m = m0.slice(); const I = new Float32Array(grid[0].length);
    for (let l = lv0; l >= 0; l--) { const O = grid[l], T = F.L[l], n = O.length;
      for (let it = 0; it < (l ? 10 : 7); it++) { let s = 0, q = 0, k = 0; for (let i = 0; i < n; i++) { if (!T.ok[i]) { I[i] = NaN; continue; } const u = O[i][0], v = O[i][1], x = px(LV[l], l, m[0] * u + m[1] * v + m[2], m[3] * u + m[4] * v + m[5]); I[i] = x; if (x === x) { s += x; q += x * x; k++; } }
        if (k < .5 * T.k || k < 40) return null; const mean = s / k, sd = Math.sqrt(Math.max(1e-3, q / k - mean * mean)), np = l === 2 && it < 4 ? 2 : 6, H = Array.from({length: np}, () => new Float64Array(np)), B = new Float64Array(np), J = new Float64Array(6);
        for (let i = 0; i < n; i++) { const x = I[i]; if (x !== x) continue; const e = (x - mean) / sd - T.t[i], w = 1 / (1 + (e / .6) ** 2), u = O[i][0] / Rr, v = O[i][1] / Rr, a = T.gu[i], b = T.gv[i]; J[0] = a; J[1] = b; J[2] = a * u; J[3] = a * v; J[4] = b * u; J[5] = b * v;
          for (let p = 0; p < np; p++) { B[p] += w * J[p] * e; for (let z = p; z < np; z++) H[p][z] += w * J[p] * J[z]; } }
        for (let p = 0; p < np; p++) { for (let z = 0; z < p; z++) H[p][z] = H[z][p]; H[p][p] += p < 2 ? 1e-3 : k < .9 * T.k ? .5 * n : .002 * n / 60 + 1e-3; }
        const X = solve(H, B, np); if (!X) return null; const A = np === 6 ? [X[2] / Rr, X[3] / Rr, X[4] / Rr, X[5] / Rr] : [0, 0, 0, 0], det = (1 + A[0]) * (1 + A[3]) - A[1] * A[2]; if (!(det > .3 && det < 3)) return null;
        // m ← m ∘ (petit écart)⁻¹
        const i0 = (1 + A[3]) / det, i1 = -A[1] / det, i2 = -A[2] / det, i3 = (1 + A[0]) / det, M = [m[0] * i0 + m[1] * i2, m[0] * i1 + m[1] * i3, 0, m[3] * i0 + m[4] * i2, m[3] * i1 + m[4] * i3, 0]; M[2] = m[2] - M[0] * X[0] - M[1] * X[1]; M[5] = m[5] - M[3] * X[0] - M[4] * X[1]; m = M;
        if (Math.hypot(X[0], X[1]) < .02 * 2 ** l && Math.abs(A[0]) + Math.abs(A[1]) + Math.abs(A[2]) + Math.abs(A[3]) < .002) { if (np === 6) break; it = 3; } } }
    return m; }
  function solve(H, B, n) { const A = H.map((r, i) => [...r, B[i]]); for (let k = 0; k < n; k++) { let p = k; for (let i = k + 1; i < n; i++) if (Math.abs(A[i][k]) > Math.abs(A[p][k])) p = i; if (Math.abs(A[p][k]) < 1e-12) return null; [A[k], A[p]] = [A[p], A[k]]; for (let i = k + 1; i < n; i++) { const f = A[i][k] / A[k][k]; for (let j = k; j <= n; j++) A[i][j] -= f * A[k][j]; } }
    const X = new Float64Array(n); for (let k = n - 1; k >= 0; k--) { let s = A[k][n]; for (let j = k + 1; j < n; j++) s -= A[k][j] * X[j]; X[k] = s / A[k][k]; } return X; }
  // Perdue : on la cherche autour de la position prévue, en petite image.
  function around(F, m, far) { let b = {s: -2, m}; const st = 4; for (let dy = -far; dy <= far; dy += st) for (let dx = -far; dx <= far; dx += st) { const q = m.slice(); q[2] += dx; q[5] += dy; const s = same(F, 2, q); if (s > b.s) b = {s, m: q}; } return b; }
  return {sc, Rr, grab, face, same, align, around, size: () => [W0, H0]};
}
async function barTrackFace(o) {
  const {src, vw, vh, n, i0, fps, init, getFrame, onp, keep} = o, r = init.r, E = barFace(src, vw, vh, r), tOf = o.tOf || (i => (i + .5) / fps), out = keep || [], m0 = [1, 0, init.x * E.sc, 0, 1, init.y * E.sc]; await getFrame(i0); E.grab(); const first = E.face(m0);
  const pass = async (dir, start, cam0) => { let m = m0.slice(), vx = 0, vy = 0, lost = 0; const K = [first]; let cur = first, dull = 0; await getFrame(i0); const cam = barCam(src, vw, vh, r), c0 = cam.step(init.x);
    if (dir > 0) out.push([+tOf(i0).toFixed(4), +init.x.toFixed(2), +init.y.toFixed(2), 1, 1, 1, +(c0.x + cam0.x).toFixed(2), +(c0.y + cam0.y).toFixed(2), 1]);
    for (let i = start; i >= 0 && i < n; i += dir) { if (BAR.cancel) break; await getFrame(i); E.grab();
      const pre = m.slice(); pre[2] += vx; pre[5] += vy; let best = null;
      const tryF = (F, from, lv) => { const q = E.align(F, from, lv); if (!q) return; const s = E.same(F, 0, q), a = Math.hypot(q[0], q[3]), b = Math.hypot(q[1], q[4]), a0 = Math.hypot(m[0], m[3]), b0 = Math.hypot(m[1], m[4]); if (a / a0 > 1.25 || a / a0 < .8 || b / b0 > 1.25 || b / b0 < .8 || a < .5 || b < .5 || a > 2 || b > 2) return; if (!best || s > best.s) best = {s, m: q, F}; };
      tryF(cur, pre, 1); if (!best || best.s < .8) tryF(cur, m, 2); if (!best || best.s < .72) for (const F of K.slice(-3).concat(first)) if (F !== cur) tryF(F, pre, 2);
      if (!best || best.s < .6) { const far = Math.round(E.Rr * Math.min(2, .7 + .3 * lost)); for (const F of [cur, first]) { const a = E.around(F, pre, far); if (a.s > .5) tryF(F, a.m, 2); } }
      if (best && best.F !== first && best.s >= .55) { const keep = best; best = null; tryF(first, keep.m, 1); const A = best?.m, B = keep.m, ar = A ? Math.abs((A[0] * A[4] - A[1] * A[3]) / (B[0] * B[4] - B[1] * B[3])) : 0; if (!A || best.s < Math.max(.72, keep.s - .15) || Math.hypot(A[2] - B[2], A[5] - B[5]) > .1 * E.Rr || ar < .85 || ar > 1.18 || Math.abs(Math.atan2(A[3] - A[1], A[0] + A[4]) - Math.atan2(B[3] - B[1], B[0] + B[4])) > .2) best = keep; }
      const ok = !!best && best.s >= .55; if (ok) { vx = best.m[2] - m[2]; vy = best.m[5] - m[5]; m = best.m; cur = best.F; lost = 0; dull = best.s < .8 ? dull + 1 : 0; if (best.s > .62 && (dull >= 4 || best.s < .84 && (Math.hypot(vx, vy) > .1 * E.Rr || Math.abs(m[1] - m[3]) > .3))) { cur = E.face(m); K.push(cur); dull = 0; } }
      else { lost++; m = pre; vx *= .6; vy *= .6; if (lost > 20) break; }
      const x = m[2] / E.sc, y = m[5] / E.sc, k = Math.sqrt(Math.abs(m[0] * m[4] - m[1] * m[3])), q = clamp(Math.hypot(m[0], m[1]) / Math.hypot(m[3], m[4]), .6, 1.6), cm = cam.step(x);
      out.push([+tOf(i).toFixed(4), +x.toFixed(2), +y.toFixed(2), +(ok ? best.s : 0).toFixed(3), ok ? 1 : 0, +k.toFixed(4), +(cm.x + cam0.x).toFixed(2), +(cm.y + cam0.y).toFixed(2), +q.toFixed(3)]); onp?.(i, x, y, r * k, q, ok); } };
  const cam0 = o.cam0 || {x: 0, y: 0}; await pass(1, i0 + 1, cam0); if (!keep) await pass(-1, i0 - 1, cam0); return out.sort((a, b) => a[0] - b[0]);
}
async function barTrack(o) {
  if (o.init.face) return barTrackFace(o);
  const {src, vw, vh, n, i0, fps, init, getFrame, onp, keep} = o, r = init.r, sc = Math.min(1, 40 / r), W = Math.round(vw * sc), H = Math.round(vh * sc);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', {willReadFrequently: true}), E = barEngine(r * sc), R = E.R;
  const rim = barRim(src, vw, vh, r), tOf = o.tOf || (i => (i + .5) / fps), out = keep || [];
  const pic = () => { g.drawImage(src, 0, 0, W, H); E.set(g.getImageData(0, 0, W, H).data, W, H); };
  await getFrame(i0); pic();
  const k0 = init.k || 1, q0 = init.q || 1, anchor = E.tpl(init.x * sc, init.y * sc, k0, q0);
  const pass = async (dir, start, cam0) => {
    let x = init.x * sc, y = init.y * sc, k = k0, q = q0, vx = 0, vy = 0, lost = 0, adapt = anchor, bias = {x: 0, y: 0}, size = k0;
    await getFrame(i0); pic(); const cam = barCam(src, vw, vh, r), c0 = cam.step(init.x);
    if (dir > 0) out.push([+tOf(i0).toFixed(4), +init.x.toFixed(2), +init.y.toFixed(2), 1, 1, +k0.toFixed(4), +(c0.x + cam0.x).toFixed(2), +(c0.y + cam0.y).toFixed(2), +q0.toFixed(3)]);
    for (let i = start; i >= 0 && i < n; i += dir) { if (BAR.cancel) break;
      await getFrame(i); pic();
      const range = Math.round(R * (.75 + Math.min(lost, 4) * .25)) + Math.round(R * 3 / fps), Ts = [{t: anchor, pen: 0}, {t: adapt, pen: .04}];
      let m = E.search(Ts, x + vx, y + vy, range, k, q), ok = m.s >= .55, cutoff = false;
      if (!ok && lost >= 3) { const w = E.everywhere(anchor, k0, q0); if (w.s >= .8) { m = w; ok = true; k = k0; q = q0; vx = vy = 0; } }
      if (ok) { const ry = r * k, rx = ry * q, mx = m.x / sc, my = m.y / sc, ou = r * .03;
        // Disque coupé par le bord de l'image : sa taille et sa forme ne se mesurent plus, on les garde.
        cutoff = mx - rx < -ou || mx + rx > vw + ou || my - ry < -ou || my + ry > vh + ou;
        const z = E.refine(anchor, m.x, m.y, k, q, cutoff); k = z.k; q = z.q; vx = z.x - x; vy = z.y - y; x = z.x; y = z.y; lost = 0;
        if (m.s > .68 && !cutoff) adapt = E.tpl(x, y, k, q); }
      else { lost++; x = Math.max(0, Math.min(W - 1, x + vx)); y = Math.max(0, Math.min(H - 1, y + vy)); vx *= .6; vy *= .6; if (lost > 20) break; }
      size = k;
      // Le bord mesuré sous le pixel recale le centre : « bias » = ce que le bord dit de plus que le suivi.
      if (ok && !cutoff) { const e = rim.fit({cx: x / sc + bias.x, cy: y / sc + bias.y, rx: r * k * q, ry: r * k});
        if (e) { size = e.ry / r; const gx = e.cx - x / sc - bias.x, gy = e.cy - y / sc - bias.y, gn = Math.hypot(gx, gy) < r * .04 ? .5 : .08; bias.x += gx * gn; bias.y += gy * gn;
          const far = Math.hypot(bias.x, bias.y), lim = r * .1; if (far > lim) { bias.x *= lim / far; bias.y *= lim / far; } } }
      const px = x / sc + bias.x, py = y / sc + bias.y, cm = cam.step(px);
      out.push([+tOf(i).toFixed(4), +px.toFixed(2), +py.toFixed(2), +m.s.toFixed(3), ok ? 1 : 0, +size.toFixed(4), +(cm.x + cam0.x).toFixed(2), +(cm.y + cam0.y).toFixed(2), +q.toFixed(3)]);
      onp?.(i, px, py, r * size, q, ok); } };
  const cam0 = o.cam0 || {x: 0, y: 0};
  await pass(1, i0 + 1, cam0); if (!keep) await pass(-1, i0 - 1, cam0);
  return out.sort((a, b) => a[0] - b[0]);
}
function barFit(a, w, i, half, dt) { const n = a.length; let lo = Math.max(0, i - half), hi = Math.min(n - 1, i + half);
  while (hi - lo < 2 * half && hi - lo < n - 1) { if (lo > 0) lo--; else hi++; }
  const sp = Math.max(i - lo, hi - i) + 1; let s0 = 0, s1 = 0, s2 = 0, s3 = 0, s4 = 0, t0 = 0, t1 = 0, t2 = 0;
  for (let j = lo; j <= hi; j++) { const t = j - i, c = w[j] * (1 - (Math.abs(t) / sp) ** 3) ** 3, tt = t * t; s0 += c; s1 += c * t; s2 += c * tt; s3 += c * tt * t; s4 += c * tt * tt; t0 += c * a[j]; t1 += c * a[j] * t; t2 += c * a[j] * tt; }
  const det = s0 * (s2 * s4 - s3 * s3) - s1 * (s1 * s4 - s3 * s2) + s2 * (s1 * s3 - s2 * s2); if (Math.abs(det) < 1e-12) return {v: a[i], d: 0, c: 0};
  const c0 = (t0 * (s2 * s4 - s3 * s3) - s1 * (t1 * s4 - s3 * t2) + s2 * (t1 * s3 - s2 * t2)) / det, c1 = (s0 * (t1 * s4 - t2 * s3) - t0 * (s1 * s4 - s3 * s2) + s2 * (s1 * t2 - t1 * s2)) / det,
    c2 = (s0 * (s2 * t2 - s3 * t1) - s1 * (s1 * t2 - s3 * t0) + t0 * (s1 * s3 - s2 * s2)) / det;
  return {v: c0, d: c1 / dt, c: 2 * c2 / (dt * dt)}; }
function barKin(B, pts) {
  const L = pts.filter(p => p && Number.isFinite(p[1])); if (L.length < 8) return null;
  const n = L.length, slow = B.slow || 1, t = L.map(p => p[0] / slow), dt = (t.at(-1) - t[0]) / (n - 1), fs = 1 / dt;
  const ok = L.map(p => p[4] == null ? (p[3] >= .55 ? 1 : 0) : p[4]), w = ok.map(k => k ? 1 : .15);
  const big = L.some(p => Math.hypot(p[6] || 0, p[7] || 0) > 2), gx = L.map(p => p[1] - (big ? p[6] || 0 : 0)), gy = L.map(p => p[2] - (big ? p[7] || 0 : 0));
  // De profil, le disque garde la même taille : une seule échelle évite d'ajouter du bruit. Sinon, image par image.
  const sp = Math.max(3, Math.round(fs / 5)), raw = L.map(p => p[5] || 1), sz = raw.map((_, i) => anMed(raw.slice(Math.max(0, i - sp), i + sp + 1))), srt = sz.slice().sort((a, b) => a - b);
  const one = srt[Math.floor(n * .95)] / srt[Math.floor(n * .05)] < 1.06, m1 = anMed(sz), mpp = (one ? sz.map(() => m1) : sz).map(k => B.dcm / 100 / (2 * B.r * k));
  const rx = [0], ry = [0]; for (let i = 1; i < n; i++) { const c = (mpp[i] + mpp[i - 1]) / 2; rx.push(rx[i - 1] + (gx[i] - gx[i - 1]) * c); ry.push(ry[i - 1] - (gy[i] - gy[i - 1]) * c); }
  const hp = Math.max(2, Math.round(.05 / dt)), hv = Math.max(2, Math.round(.035 / dt)), ha = Math.max(3, Math.round(.07 / dt)), F = (a, h) => a.map((_, i) => barFit(a, w, i, h, dt));
  const fx_ = F(rx, hp), fy = F(ry, hp), vX = F(rx, hv), vY = F(ry, hv), aX = F(rx, ha), aY = F(ry, ha), qx = F(L.map(p => p[1]), hp), qy = F(L.map(p => p[2]), hp);
  // La vitesse lissée sur ± 0,1 s, après avoir enlevé les sauts d'une seule image (médiane sur 5 images) : c'est elle qui donne
  // la vitesse max de la muscu, le point dur et la courbe (image par image, le bruit du suivi la gonfle).
  const ryM = ry.map((_, i) => anMed(ry.slice(Math.max(0, i - 2), i + 3))), vS = F(ryM, Math.max(3, Math.round(.1 / dt)));
  return {L, t, dt, fs, ok, X: fx_.map(o => o.v), Y: fy.map(o => o.v), vx: vX.map(o => o.d), vy: vY.map(o => o.d), vs: vS.map(o => o.d), ax: aX.map(o => o.c), ay: aY.map(o => o.c), px: qx.map(o => o.v), py: qy.map(o => o.v),
    sz: L.map(p => p[5] || 1), oq: L.map(p => p[8] || B.q || 1), mpp: anMed(mpp), cam: big};
}
// Les montées de 15 cm ou plus : [bas, haut], la barre redescendant ensuite de 5 cm.
function barUps(K, s, e) { const y = i => K.Y[i] * 100, out = []; let lo = s, hi = s, up = false;
  for (let i = s + 1; i <= e; i++) { if (!up) { if (y(i) < y(lo)) lo = i; if (y(i) - y(lo) >= 15) { up = true; hi = i; } } else { if (y(i) > y(hi)) hi = i; if (y(hi) - y(i) >= 5) { out.push([lo, hi]); up = false; lo = i; } } }
  if (up) out.push([lo, hi]);
  return out; }
// Muscu (squat, soulevé, développé…) : la répétition entière. Vitesse moyenne = hauteur ÷ durée, comme un capteur de barre.
// Début de la montée : le bas, à 1 cm près. Fin : le retour à la hauteur de départ, à 1 cm près (squat, développé : le rebond
// des disques en haut, quand la barre fléchit, n'est pas compté) ; sans descente avant (soulevé du sol) : l'arrêt de la barre en haut.
// Début de la descente : le dernier instant à 2 cm du haut, dans les 3 s avant le bas (la sortie du rack n'est pas comptée).
function barReps(K, s, e) { const V = K.vs || K.vy, Y = K.Y, t = K.t; let prev = s; const U = barUps(K, s, e), top = Math.max(0, ...U.map(([lo, hi]) => Y[hi] - Y[lo]));
  return U.filter(([lo, hi]) => Y[hi] - Y[lo] >= .6 * top).map(([lo, hi]) => {
    const H = Y[hi] - Y[lo]; let a = lo; for (let i = lo; i < hi; i++) if (Y[i] <= Y[lo] + .01) a = i;
    const dm = Math.max(prev, lo - Math.round(3 / K.dt)); let yt = -Infinity; for (let i = dm; i <= lo; i++) yt = Math.max(yt, Y[i]);
    let d = lo; while (d > dm && Y[d - 1] < yt - .02) d--;
    const ecc = Y[d] - Y[lo] >= .8 * H; let b = a;
    if (ecc) while (b < hi && Y[b] < Y[d] - .01) b++;
    else { while (b < hi && Y[b] < Y[lo] + .8 * H) b++; while (b < hi && V[b + 1] > .05) b++; }
    let vp = 0; for (let i = a; i <= b; i++) vp = Math.max(vp, V[i]);
    let x0 = Infinity, x1 = -Infinity; for (let i = ecc ? d : a; i <= b; i++) { x0 = Math.min(x0, K.X[i]); x1 = Math.max(x1, K.X[i]); }
    prev = b;
    return {a, b, lo, d: ecc ? d : a, h: Y[b] - Y[lo], vp, vm: b > a ? (Y[b] - Y[a]) / (t[b] - t[a]) : 0, dx: x1 - x0, de: ecc ? t[lo] - t[d] : 0, as: t[b] - t[a]}; }); }
// Haltérophilie : la montée « utile » (comme les capteurs de barre) : de part et d'autre de la vitesse max, tant que la barre monte à plus de 10 % de celle-ci.
function barRises(K, s, e) { const y = i => K.Y[i] * 100;
  return barUps(K, s, e).map(([a0, b0]) => { let ip = a0; for (let i = a0; i <= b0; i++) if (K.vy[i] > K.vy[ip]) ip = i; const vp = Math.max(0, K.vy[ip]);
    let a = ip, b = ip; while (a > a0 && K.vy[a - 1] > vp * .1) a--; while (b < b0 && K.vy[b + 1] > vp * .1) b++;
    return {a, b, h: (y(b0) - y(a0)) / 100, vp, vm: b > a ? (K.Y[b] - K.Y[a]) / (K.t[b] - K.t[a]) : 0}; }); }
function barSegs(K, ex) { const n = K.t.length, all = [{s: 0, e: n - 1}]; if (!BAR_OLY.includes(ex) || ex === 'jerk') return all;
  const h = [], dt = K.dt; let lastH = 0; K.Y.forEach((v, i) => { if (K.ok[i]) lastH = (v - K.Y[0]) * 100; h.push(lastH); });
  const srt = h.slice().sort((a, b) => a - b), floor = srt[Math.floor(n * .05)], low = floor + 25, jump = 600 * dt, out = []; let prev = -1;
  for (let c = 1; c < n; c++) { if (c <= prev || !(h[c - 1] < low && h[c] >= low)) continue;
    let a = c - 1; const back = Math.max(prev + 1, c - Math.round(3 / dt)); while (a > back && (h[a] > floor + 3 || h[a - 1] < h[a] - .2)) a--;
    let e = c, mx = h[c], lost = 0, bad = 0, broken = false;
    while (e < n - 1) { const v = h[e + 1]; lost = K.ok[e + 1] ? 0 : lost + 1; if (v < low || mx - v > 60 || lost > 2) break; if (Math.abs(v - h[e]) > jump) { if (mx - h[a] < 50) broken = true; break; } e++; mx = Math.max(mx, v); if (lost) bad++; }
    // Un saut impossible pendant la montée : le suivi a rattrapé une barre lâchée, pas un essai.
    for (let j = a + 1; j <= e && h[j - 1] < h[a] + 50; j++) if (Math.abs(h[j] - h[j - 1]) > jump) broken = true;
    // La barre doit être posée avant le départ : sinon c'est le rebond d'une barre lâchée.
    const w0 = Math.max(0, c - Math.round(.8 / dt)), w1 = c - Math.round(.4 / dt); if (w1 > w0) { const p = h.slice(w0, w1 + 1); if (Math.max(...p) > floor + 15 || Math.max(...p) - Math.min(...p) > 12) broken = true; }
    if (broken || h[a] < floor - 25 || mx - h[a] < 50 || bad > (e - a) * .2 || (e - c) * dt < .3) continue;
    while (e > c && !K.ok[e]) e--; out.push({s: Math.max(prev + 1, a - Math.round(.5 / dt)), e}); prev = e; }
  return out.length ? out : all; }
function barStats(K, ex, facing, sel) {
  const segs = barSegs(K, ex), si = Math.max(0, Math.min(segs.length - 1, sel || 0)), {s, e} = segs[si], isO = BAR_OLY.includes(ex), R = isO ? barRises(K, s, e) : barReps(K, s, e), oly = isO && R.length;
  const dir = facing || 1, st = {segs: segs.map(g => [g.s, g.e, +K.t[g.s].toFixed(2)]), sel: si, s, e, facing: !!facing, oly: !!oly, unsure: K.ok.slice(s, e + 1).filter(k => !k).length, fs: K.fs};
  const r2 = x => +(+x).toFixed(2);
  st.reps = R.map(r => ({h: +r.h.toFixed(3), vm: +r.vm.toFixed(3), vp: +r.vp.toFixed(3), a: r.a, b: r.b, ...(isO ? {} : {lo: r.lo, d: r.d, dx: +r.dx.toFixed(3), de: r2(r.de), as: r2(r.as), t0: r2(K.t[r.d]), tl: r2(K.t[r.lo]), ta: r2(K.t[r.a]), tb: r2(K.t[r.b])})}));
  if (oly) { const p = R[0]; let fast = p.a; for (let i = p.a; i <= p.b; i++) if (K.vy[i] > K.vy[fast]) fast = i;
    // Vrai décollage : le dernier instant où la barre est encore presque immobile avant sa vitesse maximale.
    let off = fast; while (off > p.a && (K.vy[off] > .1 || K.Y[off] - K.Y[p.a] > .08)) off--;
    let top = fast; while (top < p.b && K.vy[top] > .08) top++; const ah = Math.min(p.b, top + Math.round(.15 / K.dt)); for (let i = top + 1; i <= ah; i++) if (K.Y[i] > K.Y[top]) top = i;
    let ct = top; for (let i = top + 1; i <= e; i++) { if (K.Y[i] < K.Y[ct]) ct = i; else if (K.Y[i] - K.Y[ct] > .02) break; }
    const H = K.Y[top] - K.Y[off], rel = i => (K.X[i] - K.X[off]) * dir;
    let loop = 0; for (let j = off; j <= top; j++) if (K.Y[j] - K.Y[off] >= H * .5) loop = Math.max(loop, Math.abs(K.X[j] - K.X[ct]));
    Object.assign(st, {off, top, ct, h: H, vmax: p.vp, tv: K.t[fast] - K.t[off], vmean: top > off ? H / (K.t[top] - K.t[off]) : 0,
      drop: K.Y[top] - K.Y[ct] >= .02 ? K.Y[top] - K.Y[ct] : 0, loop, shift: rel(ct), range: Math.max(...K.X.slice(off, ct + 1)) - Math.min(...K.X.slice(off, ct + 1)),
      fwd: Math.max(0, ...K.X.slice(off, ct + 1).map((_, j) => rel(off + j))), back: -Math.min(0, ...K.X.slice(off, top + 1).map((_, j) => rel(off + j)))}); }
  else { const Ys = K.Y.slice(s, e + 1), Xs = K.X.slice(s, e + 1), best = R.length ? Math.max(...R.map(r => r.vm)) : 0;
    Object.assign(st, {h: R.length ? Math.max(...R.map(r => r.h)) : Math.max(...Ys) - Math.min(...Ys), range: R.length ? Math.max(...R.map(r => r.dx)) : Math.max(...Xs) - Math.min(...Xs), vmax: R.length ? Math.max(...R.map(r => r.vp)) : Math.max(...(K.vs || K.vy).slice(s, e + 1)), vbest: best,
      loss: R.length >= 3 && best > 0 ? (best - R.at(-1).vm) / best : null}); }
  return st;
}
function barRadius(src, vw, vh, c, r0) {
  const hs = Math.min(1.5, 120 / r0), N = Math.ceil(r0 * 1.45 * 2 * hs) + 8, win = barWin(src, vw, vh, N, hs), NA = 96, R0 = r0 * hs, L = [];
  win.grab(c.x, c.y); const cx = (c.x - win.x) * hs, cy = (c.y - win.y) * hs;
  for (let rho = R0 * .7; rho <= R0 * 1.35; rho += .5) { let m = 0, k = 0; for (let a = 0; a < NA; a++) { const ux = Math.cos(a / NA * 2 * Math.PI) * c.q, uy = Math.sin(a / NA * 2 * Math.PI), v = Math.abs(win.px(cx + ux * (rho + 1), cy + uy * (rho + 1)) - win.px(cx + ux * (rho - 1), cy + uy * (rho - 1))); if (v) { m += v; k++; } } L.push([rho, k ? m / k : 0]); }
  const mx = Math.max(...L.map(x => x[1])); for (let i = L.length - 2; i > 0; i--) if (L[i][1] >= mx * .6 && L[i][1] >= L[i - 1][1] && L[i][1] >= L[i + 1][1]) return (L[i][0] + barPeak(L[i - 1][1], L[i][1], L[i + 1][1]) * .5) / hs;
  return r0; }
function barSettle(src, vw, vh, init) {
  const c = barCenter(src, vw, vh, init); let x = c.x, y = c.y, r = barRadius(src, vw, vh, c, init.r), q = c.q;
  const e = barRim(src, vw, vh, r).fit({cx: x, cy: y, rx: r * q, ry: r}); if (e) { x = e.cx; y = e.cy; r = e.ry; q = e.rx / e.ry; }
  if (!e && init.calm) return {...init, q: 1, k: 1, rim: false, face: true};
  return {...init, x, y, r, q, k: 1, rim: !!e};
}
function barFacing(P) { if (!P?.F) return 0; const d = P.F.filter(f => f.p && f.p[0][2] > .5).map(f => f.p[0][0] - ((f.p[7][2] > f.p[8][2] ? f.p[7] : f.p[8])[0])); if (!d.length) return 0; const m = anMed(d); return Math.abs(m) > 2 ? Math.sign(m) : 0; }
function barRows(v, B) {
  const s = B.st, R = (v.an?.rows || []).filter(r => !['bardev', 'vbar', 'hbar', 'barfwd', 'bdrop', 'bloop', 'vloss'].includes(r.k) && !(r.k === 'tempo' && s && !s.oly && s.reps?.length)); if (!s) return R;
  const cm = x => Math.round(x * 100);
  if (s.oly) { const sn = v.ex === 'snatch', jk = v.ex === 'jerk';
    R.push(anRow('vbar', 'Vitesse max de la barre', s.vmax, `${fx(s.vmax, 2)} m/s`, sn ? anLv(s.vmax, 1.8, 1.55, true) : jk ? anLv(s.vmax, 1.5, 1.3, true) : anLv(s.vmax, 1.45, 1.25, true), sn ? '1,8 à 2,1 m/s à l\'arraché (meilleurs)' : jk ? '1,5 à 1,9 m/s à l\'impulsion du jeté' : '1,45 à 1,8 m/s à l\'épaulé'));
    R.push(anRow('hbar', 'Hauteur de la barre au plus haut', s.h, `${cm(s.h)} cm de montée`, 'good', 'selon ta taille et le mouvement'));
    if (s.drop && !jk) R.push(anRow('bdrop', 'Descente sous la barre', s.drop, `${cm(s.drop)} cm`, anLv(cm(s.drop), sn ? 15 : 18, sn ? 22 : 25), 'peu : tu passes vite dessous (Gourgoulis 2002, Stone 1998)'));
    if (s.facing) { R.push(anRow('bardev', 'Barre qui part devant', s.fwd, `${cm(s.fwd)} cm devant sa ligne de départ`, anLv(cm(s.fwd), 3, 8), '3 cm devant au plus : c\'est la marge de la mesure (Garhammer : la barre recule vers l\'athlète)'));
      R.push(anRow('barfwd', 'Recul vers toi au 2e tirage', s.back, `${cm(s.back)} cm`, cm(s.back) <= 15 ? 'good' : cm(s.back) <= 22 ? 'warn' : 'bad', '5 à 15 cm vers l\'athlète, sans boucle trop large')); }
    else R.push(anRow('bloop', 'Courbe de la barre en haut du tirage', s.loop, `${cm(s.loop)} cm d'avant en arrière`, anLv(cm(s.loop), 12, 18), 'une courbe en S serrée : 12 cm au plus')); }
  else { R.push(anRow('bardev', 'Écart avant-arrière de la barre', s.range, `${cm(s.range)} cm d'un bout à l'autre${s.reps?.length > 1 ? ' (la pire répétition)' : ''}`, anLv(cm(s.range), 8, 15), 'barre au-dessus du milieu du pied : 8 cm au plus'));
    if (s.reps?.length && s.reps[0].as != null) { const m = k => s.reps.reduce((x, r) => x + (r[k] || 0), 0) / s.reps.length;
      R.push(anRow('tempo', 'Tempo moyen (barre)', m('as'), `descente ${fx(m('de'), 1)} s · montée ${fx(m('as'), 2)} s`, 'good', 'montée la plus rapide possible')); }
    if (s.loss != null) R.push(anRow('vloss', 'Perte de vitesse dans la série', s.loss, `${Math.round(s.loss * 100)} % entre ta meilleure et ta dernière`, anLv(s.loss * 100, 20, 30), '20 % au plus pour la vitesse et les sauts (Pareja-Blanco 2017)')); }
  return R.filter(Boolean);
}
Object.assign(AN_IMP, {vbar: 8, bardev: 8, barfwd: 7, bdrop: 6, bloop: 6, vloss: 6, hbar: 3});
  /* v265 : une longue vidéo, même une séance entière. Oscar : « les seules vidéos qu'il en a tirées de moi, c'est quand je suis plus proche de la caméra […]
     il est censé me prendre en train de courir ». Avant, les gens étaient comparés entre eux : le plus grand à l'image gagnait, même en marchant.
     1. On lit une image par demi-seconde environ (les images clés du fichier : 1 h se parcourt en quelques minutes).
     2. Une tache qui n'est ni là avant ni là après est regardée de plus près : combien de fois sa propre taille avance-t-elle en une seconde ?
        Marche : moins de 1. Footing : 1,5 à 2. Sprint : 4 à 6. Un premier appui : plus de 2. La taille à l'image ne compte donc plus.
     3. La tenue de chaque coureur est lue ; vdPass ne suit ensuite que les bons passages, du début à la fin. */
  const SPRINT_V = 2.3, vdShot = c => new Promise(ok => { const t = document.createElement('canvas'); t.width = t.height = 320; t.getContext('2d').drawImage(c, 0, 0, 320, 320); t.toBlob(ok, 'image/jpeg', .84); });
  async function vdOpen(id) { const blob = await vdbGet(id), el = anVidEl(blob); await new Promise((ok, ko) => { el.onloadeddata = ok; el.onerror = () => ko(new Error('Vidéo illisible')); setTimeout(ok, 15000); }); if (!el.duration || !el.videoWidth) throw new Error('Vidéo illisible'); return {el, blob, D: el.duration, W: el.videoWidth, H: el.videoHeight, end: () => { URL.revokeObjectURL(el.src); el.remove(); }}; }
  async function vdScan(id, slow, onp, from = 0, had = []) {
    const O = await vdOpen(id), {el, D, W, H} = O, out = had.slice(); try {
      const w = 320, h = Math.max(8, Math.round(H * w / W)), cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d', {willReadFrequently: true}), M = await vidMeta(O.blob).catch(() => ({}));
      // Les instants à lire : les images clés, ni plus serrées que 0,4 s ni plus écartées que 0,75 s (temps réel).
      const T = [], add = t => { if (!T.length || t - T.at(-1) >= .4 * slow) T.push(t); }, K = M.kf?.length > 3 ? M.kf : null;
      if (K) for (let i = 0; i < K.length; i++) { const a = K[i], b = K[i + 1] ?? D, m = Math.max(1, Math.ceil((b - a) / (.75 * slow) - .01)); for (let q = 0; q < m; q++) add(a + (b - a) * q / m + .004); } else for (let t = .02; t < D - .02; t += .5 * slow) T.push(t);
      const grab = async t => { await anSeek(el, clamp(t, 0, D - .02)); g.drawImage(el, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; }, tall = b => b.y1 - b.y0;
      const lm = await rcPoseStill(true), zc = document.createElement('canvas'); zc.width = zc.height = 384; const zg = zc.getContext('2d', {willReadFrequently: true}); if (!lm) throw new Error('Le bonhomme ne se charge pas (connexion ?).');
      // Le corps lu là où est la tache, sur l'image affichée : sa tenue, et s'il est vraiment entier.
      const body = b => { const s = Math.max(60, 2.4 * tall(b) * W / w), x = b.cx * W / w - s / 2, y = b.y0 * W / w - .22 * s; zg.fillStyle = '#000'; zg.fillRect(0, 0, 384, 384); zg.drawImage(el, x, y, s, s, 0, 0, 384, 384); ANA.ts = Math.max(performance.now(), ANA.ts + 2000); let r = null; try { r = lm.detect(zc); } catch (e) {}
        const L = (r?.landmarks || []).map(p => p.map(q => [q.x * 384, q.y * 384, q.visibility ?? 1])).map(p => [p, anBox(p)]).filter(z => z[1] && z[1].h > 90).sort((p, q) => Math.abs(p[1].cx - 192) - Math.abs(q[1].cx - 192))[0]; if (!L || Math.abs(L[1].cx - 192) > 100) return null; const q = anaSig(zc, L[0]); return q ? {sig: q.slice(0, 6), h: L[1].h / 384 * s} : null; };
      const snap = () => vdShot(zc);
      const R = [], bg = new Uint8ClampedArray(w * h * 4), dl = .12 * slow; let i = Math.max(0, T.findIndex(t => t >= from)); const i00 = i; const seen = b => out.some(o => Math.abs(o.t - b.t) < 2.6 * slow && Math.abs(o.x + o.vx * (b.t - o.t) - b.x) < .9 * o.h * H / W);
      if (from > D) i = T.length; for (; i < T.length; i++) {
        R.push([T[i], await grab(T[i])]); if (R.length > 3) R.shift(); onp?.(i / T.length, T[i], out); if (VDX.stop) throw new Error('cancel'); if (R.length < 3 && i < T.length - 1) continue; if (R.length < 3) break;
        const last = i === T.length - 1, mids = i - i00 === 2 ? [0, 1] : [1]; if (last) mids.push(2);
        for (const m of mids) { const [t, c] = R[m], p = R[m ? m - 1 : 2][1], q = R[m < 2 ? m + 1 : 0][1], B = mvBlobs(c, p, q, w, h, 20); if (B.shake) continue;
          const C = B.L.filter(b => tall(b) >= 11 && tall(b) < .8 * h && b.x1 - b.x0 < 3 * tall(b)); if (!C.length) continue; let done = 0;
          for (const b of C) { if (seen({t, x: b.cx / w}) || done > 5) continue;
            if (!done++) for (let o = 0; o < bg.length; o++) { const x = R[0][1][o], y = R[1][1][o], z = R[2][1][o]; bg[o] = x > y ? (y > z ? y : x > z ? z : x) : (x > z ? x : y > z ? z : y); }
            // Un peu plus tard (ou plus tôt, s'il sort de l'image) : de combien de fois sa taille a-t-il avancé ?
            let v = 0, hit = null, dt = 0; for (const e of [dl, -dl]) { if (t + e < 0 || t + e > D) continue; const N = mvBlobs(await grab(t + e), bg, bg, w, h, 20).L.filter(x => tall(x) > .4 * tall(b) && tall(x) < 2.5 * tall(b) && Math.abs(x.y0 - b.y0) < .35 * Math.max(tall(b), tall(x))); let z = null; for (const x of N) { const d = Math.abs(x.cx - b.cx) / Math.max(tall(b), tall(x));   // des jambes nues sur un sol clair se voient mal : le haut du corps suffit
              if (d < 1.3 && d > .12 && (!z || Math.abs(d - .6) < Math.abs(z.d - .6))) z = {d, x}; } if (z) { hit = z.x; v = z.d / .12; dt = e; break; } }
            if (!hit || v < SPRINT_V * .8) continue; const s2 = hit.cx > 0 ? body(hit) : null, th = s2 ? await snap() : null; await anSeek(el, t); const s1 = body(b); if (!s1 && !s2) continue; const hb = Math.max(s1?.h || 0, s2?.h || 0) / W * w; v = Math.abs(hit.cx - b.cx) / hb / .12; if (v < SPRINT_V) continue;
            out.push({t: +t.toFixed(3), x: +(b.cx / w).toFixed(4), y: +((b.y0 + b.y1) / 2 / h).toFixed(4), vx: +((hit.cx - b.cx) / w / dt).toFixed(4), h: +(Math.max(s1?.h || 0, s2?.h || 0) / H).toFixed(4), v: +v.toFixed(2), sig: sigMid([s1?.sig, s2?.sig]), th: th || await snap()}); } } }
      onp?.(1, D, out); return {L: out.sort((a, b) => a.t - b.t), D};
    } finally { O.end(); }
  }
  // Un passage, suivi de son entrée à sa sortie. Trop lent sur tout le trajet : ce n'est pas un sprint (null).
  async function vdPass(id, slow, o, ref) {
    const O = await vdOpen(id), {el, D, W, H} = O; try { const a = Math.max(0, o.t - 1.7 * slow), b = Math.min(D, o.t + 1.7 * slow), z = await anaZoom(el, a, b, slow, W, H, {t: o.t, x: o.x, y: o.y}).catch(() => null); if (!z) return null;
      const P = z.P, u = .25 * slow; let top = 0; for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const dt = P[j].t - P[i].t; if (dt < u) continue; top = Math.max(top, Math.abs(P[j].x - P[i].x) / z.hh / dt * slow); break; }
      if (Math.abs(P.at(-1).x - P[0].x) < 1.2 * z.hh || top < SPRINT_V) return null; 
      // Sa tenue relue sur 5 images du passage, et une image de lui en pleine course.
      const lm = await rcPoseStill(true), zc = document.createElement('canvas'); zc.width = zc.height = 512; const zg = zc.getContext('2d', {willReadFrequently: true}), sg = [], bc = document.createElement('canvas'); bc.width = bc.height = 420; let th = null, bs = -9; const GP = [];
      for (const f of [.15, .25, .33, .4, .45, .5, .55, .6, .67, .75, .85]) { const five = [.25, .4, .5, .6, .75].includes(f); const t = P[0].t + (P.at(-1).t - P[0].t) * f, c = z(t); if (!c) continue; await anSeek(el, t); zg.fillStyle = '#000'; zg.fillRect(0, 0, 512, 512); zg.drawImage(el, c.x, c.y, c.s, c.s, 0, 0, 512, 512); if (f === .5) th = await vdShot(zc);
        ANA.ts = Math.max(performance.now(), ANA.ts + 2000); let r = null; try { r = lm.detect(zc); } catch (e) {} const B = (r?.landmarks || []).map(p => p.map(q => [q.x * 512, q.y * 512, q.visibility ?? 1])).map(p => [p, anBox(p)]).filter(x => x[1] && x[1].h > 150).sort((p, q) => Math.abs(p[1].cx - 256) - Math.abs(q[1].cx - 256))[0]; if (!B) continue; const q = five && anaSig(zc, B[0]); if (q) sg.push(q.slice(0, 6));
        // v273 : l'image de la mosaïque, celle où on le voit le mieux : entier, rien ni personne devant lui, loin des bords.
        // Celui qu'on suit a la taille de la tache et reste au milieu du carré : un homme assis derrière lui n'est ni l'un ni l'autre.
        const e = c.s / 512, far = o => Math.abs(o.cx - 256) * e / z.hh + Math.abs((o.y1 ?? o.cy + o.h / 2) * e + c.y - (c.y + c.s / 2 + z.hh / 2)) / z.hh + .8 * Math.abs(Math.log(o.h * e / z.hh)), [p, bx] = (r.landmarks || []).map(l => l.map(o => [o.x * 512, o.y * 512, o.visibility ?? 1])).map(l => [l, anBox(l)]).filter(o => o[1] && o[1].h > 100).sort((m, o) => far(m[1]) - far(o[1]))[0] || B; GP.push(p); const V = [[0, 0], [11, 12], [13, 14], [15, 16], [23, 24], [25, 26], [27, 28], [31, 32]].map(([i, j]) => Math.max(p[i][2], p[j][2])), G = p.filter((_, i) => [0, 11, 12, 15, 16, 23, 24, 25, 26, 27, 28, 31, 32].includes(i)).map(o => [c.x + o[0] * e, c.y + o[1] * e]);
        const out = G.filter(([x, y]) => x < .01 * W || x > .99 * W || y < 0 || y > H).length, near = (r?.landmarks || []).map(l => anBox(l.map(o => [o.x * 512, o.y * 512, o.visibility ?? 1]))).filter(o => o && o.h > .45 * bx.h && Math.abs(o.cx - bx.cx) > .22 * bx.h).reduce((m, o) => Math.max(m, 1 - Math.abs(o.cx - bx.cx) / (.9 * bx.h)), 0);
        const sc = Math.min(...V) + V.reduce((m, o) => m + o, 0) / V.length - .5 * out - 1.2 * near - (z.cross?.(t) ? .5 : 0) - 1.5 * far(bx) - .2 * Math.abs(f - .5); if (sc <= bs) continue; bs = sc;
        const mx = c.x + c.s / 2, my = c.y + c.s / 2, X = [...G.map(o => o[0]), mx - .25 * z.hh, mx + .25 * z.hh], Y = [...G.map(o => o[1]), my - .4 * z.hh, my + .45 * z.hh], x0 = Math.min(...X), x1 = Math.max(...X), y1 = Math.max(...Y), y0 = Math.min(...Y) - .1 * (y1 - Math.min(...Y)), s = Math.min(Math.max((y1 - y0) / .66, (x1 - x0) / .8), W, H), cl = (m, M) => clamp(m - s / 2, 0, Math.max(0, M - s));
        bc.getContext('2d').drawImage(el, cl((x0 + x1) / 2, W), cl((y0 + y1) / 2, H), s, s, 0, 0, 420, 420); }
      if (bs > -9) th = await new Promise(ok => bc.toBlob(ok, 'image/jpeg', .86)) || th;
      const sig = sigMid(sg), still = !P[0].edge && P[0].x > .8 * z.hh && P[0].x < W - .8 * z.hh;   // parti dans l'image : on garde la position « prêt »
      // Le point de repère du passage : au plus près du milieu de l'image. À l'entrée, on ne voit qu'un bout de lui et le suivi décroche.
      const c0 = P.slice().sort((p, q) => Math.abs(p.x - W / 2) - Math.abs(q.x - W / 2))[0], c1 = z(c0.t), pk = c1 ? {t: +c0.t.toFixed(3), x: +(c0.x / W).toFixed(4), y: +((c1.y + c1.s / 2) / H).toFixed(4)} : null;
      return {pk, a: +Math.max(0, P[0].t - (still ? 1.6 : .2) * slow).toFixed(3), b: +Math.min(D, P.at(-1).t + .25 * slow).toFixed(3), dir: Math.sign(P.at(-1).x - P[0].x), gait: anaGait(GP), v: +top.toFixed(2), h: +(z.hh / H).toFixed(4), sig, d: sigD(ref, sig), th};
    } finally { O.end(); }
  }
  // Les coureurs d'une vidéo rangés par personne (même tenue). ref : ta tenue si elle est déjà connue ce jour-là.
  function vdWho(L, ref) {
    const G = []; for (const o of L.filter(o => o.sig)) { let g = null, d = .3; for (const q of G) { const e = sigD(q.sig, o.sig); if (e != null && e < d) { d = e; g = q; } } if (g) { g.L.push(o); g.sig = sigMid(g.L.map(x => x.sig)); } else G.push({sig: o.sig, L: [o]}); }
    for (const g of G) { g.d = sigD(ref, g.sig); g.th = g.L.slice().sort((a, b) => b.h - a.h)[g.L.length >> 1].th; } return G.sort((a, b) => ref ? (a.d ?? 9) - (b.d ?? 9) : b.L.length - a.L.length);
  }
  // Ta tenue du jour : une petite vidéo de toi, de face puis de profil. Une couleur par partie du corps.
  async function vdLook(blob) {
    const el = anVidEl(blob), url = el.src; try { await new Promise((ok, ko) => { el.onloadeddata = ok; el.onerror = () => ko(new Error('Vidéo illisible')); setTimeout(ok, 8000); });
      const D = Math.min(90, el.duration || 0), H = el.videoHeight, lm = await rcPoseStill(), sg = [];   // v272 : image par image, et toute la vidéo (un ralenti étiré dure 8 fois plus)
      if (!lm) throw new Error('Le bonhomme ne se charge pas (connexion ?).');
      for (let i = 0; i < 14; i++) { await anSeek(el, D * (i + .5) / 14); ANA.ts = Math.max(performance.now(), ANA.ts + 1); let r = null; try { r = lm.detect(el); } catch (e) {} const p = r?.landmarks?.[0]?.map(q => [q.x * el.videoWidth, q.y * H, q.visibility ?? 1]), b = p && anBox(p); if (b && b.h > .3 * H) { const s = anaSig(el, p); if (s) sg.push(s.slice(0, 6)); } }
      return sg.length >= 4 ? {sig: sigMid(sg), n: sg.length} : null;
    } finally { URL.revokeObjectURL(url); el.remove(); }
  }
  const VDX = {stop: false};
  return {phaseRead, phaseLook, IO, VDX, vdScan, vdPass, vdWho, vdLook, vdbGet, vdbPut, vdbDel, vidMeta, vidTimes, capSnap, vidDayOf, vidHour, anaPose, anaPick, anaSig, sigArm, anaGait, rcPoseStill, sigD, sigMid, anaSlow, anaLegs, anaCompute, anaIntent, anaTop, anaSmooth, anaFrameAt, AXE_CUE, K_AXE, AN_SIDE, AN_IMP, anImp, anCue, LIFT_EX, OLY, BAR_OLY, anSeek, anVidEl, anMed, anMean, anDist, anA3, vCam, vKind, barSettle, barTrack, barKin, barStats, barRows, barFacing, barSegs, rcDrawPose, RC_SEG, RC_COL, rcPoseLoad, rcPoseMany, rcPoseSeg, ANA, anH, spdCalc, spdGround, spdMain, spdSled, anaUsable, anaRely, anaChain, anaToes, anaSides, spdLeg, anaGo, anSides, anaCyc, cycStance, cycRead, anVA, anDg, anMid};
};
const veLoad = async () => (VE ||= mkVE());

/* ================= la page vidéo ================= */
const vlist = () => (D.app?.videos || []).filter(v => v && v.id && !D.app.vDel?.[v.id]).slice().sort((a, b) => (b.taken || b.at || 0) - (a.taken || a.at || 0));
const vById = id => VP.cur?.id === id ? VP.cur : (D.app?.videos || []).find(v => v.id === id);
const LIFTS = [['squat', 'Squat'], ['frontsquat', 'Squat avant'], ['halfsquat', 'Demi-squat'], ['deadlift', 'Soulevé de terre'], ['snatch', 'Arraché'], ['clean', 'Épaulé'], ['jerk', 'Jeté'], ['pull', 'Tirage'], ['hipthrust', 'Hip thrust'], ['lunge', 'Fente'], ['jump', 'Saut']];
const liftName = ex => (LIFTS.find(x => x[0] === ex) || [])[1] || 'Muscu';
const PHASES = [['auto', 'Je ne sais pas'], ['depart', 'Départ'], ['acc', 'Accélération'], ['vmax', 'Vitesse max']];
const CAPS = [30, 60, 120, 240];
const vCap = v => { const c = (+v.fps || 30) * (+v.slow || 1); return [24, 25, 30, 50, 60, 120, 240, 480, 960].find(k => Math.abs(c / k - 1) < .06) || Math.round(c); };
// v256 : la cadence se relit dans le fichier juste avant l'analyse (une vidéo ajoutée avec une ancienne version pouvait garder « 30 » par défaut)…
async function vFpsRe(E, v) { if (v.capU) return {}; const b = await E.vdbGet(v.id), M = b ? await E.vidMeta(b) : {}; if (!M.fps) return {}; const o = {fps: M.fps, meta: {...(v.meta || {}), fps: M.fps, capFps: M.capFps || null}, ...(M.capFps && !v.slowA ? {slow: M.slow} : {})}; Object.assign(v, o); return o; }
// … puis se vérifie sur la course : un ralenti annoncé où il fait 3 pas par seconde est en fait à vitesse réelle ; un fichier sans étiquette où il en fait moins de 1,5 est un ralenti.
function vSlowFix(E, v, P) { if (v.capU) return {}; const s0 = +v.slow || 1; let s = s0; if (s0 > 1) { if (vRun(v) && (P.sl1 || E.anaSlow(P, true))) s = 1; } else if (!v.meta?.capFps || P.dup) s = E.anaSlow(P); if (s === s0) return {}; const o = {slow: s, slowA: 1}; Object.assign(v, o); return o; }
/* v274, ses mots : « le titre de ce que la vidéo analyse. Si c'est du bloc, du départ, de l'accélération, de la vitesse max, du retenu, et sur combien de mètres.
   Toujours ça ». Les mètres de la série courue ; sinon ceux qu'on voit sur la vidéo, comptés avec ses pas (≈). Jamais un chiffre au hasard. */
const VT_N = {depart: 'Départ', acc: 'Accélération', vmax: 'Vitesse max', sled: 'Retenu'};
function vMet(v) {
  const num = s => +(/(\d+(?:[.,]\d+)?) m(?![a-z/])/.exec(s || '') || [])[1]?.replace(',', '.') || 0, ph = vPhT(v), sure = m => m ? {m, e: 0} : null; let r = sure(num(v.ses?.n)); if (r) return r;
  try { const l = v.ses?.id && globalThis.vsSes?.(v.ses.id); if (l) { const it = l.items?.[v.ses.i], d = +it?.reps?.[v.ses.r]?.dist || +it?.tg?.dist || +it?.reps?.[0]?.dist || 0; if (d) return sure(d); const B = [...new Set(flmBlocks(l.items, l.id).filter(s => s.ph === ph).map(s => num(s.lb)).filter(Boolean))]; if (B.length === 1) return sure(B[0]); } } catch (e) {}
  if (Array.isArray(v.zn) && v.zn[1] > v.zn[0]) return sure(v.zn[1] - v.zn[0]);
  const n = v.an?.steps?.length || 0, len = +v.an?.key?.len, m = v.dm > 2 ? v.dm : len > .5 && len < 3 && n > 1 ? len * n : n ? n * ({depart: 1.4, acc: 1.8, sled: 1.1}[ph] || 2.1) : 0; return m >= 1 ? {m: Math.max(1, Math.round(m)), e: 1} : null;
}
const vPhT = v => v.an?.sled || v.phase === 'sled' ? 'sled' : v.an?.ph || (v.phase !== 'auto' && v.phase) || v.phB || '';
function vTitle(v) { if (v.kind === 'lift') return liftName(v.ex) + (+v.kg ? ' · ' + kgTxt(+v.kg) + ' kg' : ''); const m = vMet(v); return (VT_N[vPhT(v)] || 'Sprint') + (m ? ` · ${m.e ? '≈ ' : ''}${fx(m.m, m.m % 1 ? 1 : 0)} m` : ''); }
async function vidSave(v) {
  // v271 : une analyse finit parfois après que tu as validé la vidéo : la coche rangée gagne toujours.
  // v274 : une vidéo supprimée ne revient jamais, même si une analyse ou une note se termine après.
  if (D.app?.vDel?.[v.id]) return;
  const o = (D.app?.videos || []).find(x => x.id === v.id), L = (D.app?.videos || []).filter(x => x.id !== v.id); if (o) v = {...v, vu: o.vu || 0};
  await dbSet('settings/app', {...D.app, videos: [v, ...L].slice(0, 120)});
}

// La phase d'une vidéo de course : on ne compare jamais un départ, un lancé et un traîneau entre eux.
const vPh = v => v.an?.sled || v.an?.ph === 'sled' ? 'sled' : ['depart', 'acc', 'vmax'].includes(v.an?.ph) ? v.an.ph : ['depart', 'acc', 'vmax'].includes(v.phase) ? v.phase : v.phB || 'run';
// Une course dont les appuis se lisent : seule elle se compare et entre dans la progression.
const runOk = v => vStepsOf(v).length >= 3 && !(v.an?.read < .6);
const PH_N = {depart: 'Départ', acc: 'Accélération', vmax: 'Vitesse max', sled: 'Traîneau', run: 'Course'};
// Vitesse sûre : mesurée avec 2 plots, ou filmée bien de côté (de biais, elle paraît plus faible qu'elle n'est).
const spdSure = v => !!v.an?.chrono?.cal || v.an?.view?.q !== 'biais';
function vSpeed(v) { const C = v.an?.chrono; return C && !C.err ? (C.top?.v || C.avg?.v || null) : v.an?.key?.spd || null; }
const bestByDay = (L, f) => { const m = {}; for (const v of L) { const x = f(v); if (x && (!m[v.d] || x > m[v.d])) m[v.d] = x; } return Object.keys(m).sort().map(k => ({k, v: m[k]})); };
function progHtml(runs, lifts) {
  let h = '';
  const byPh = {}; for (const v of runs) (byPh[vPh(v)] ||= []).push(v);
  for (const [ph, R] of Object.entries(byPh)) { const pts = bestByDay(R, vSpeed); if (pts.length < 2) continue; h += `<p class="small muted" style="margin:${h ? 12 : 0}px 0 4px">${PH_N[ph]} : vitesse sur tes vidéos (m/s)</p>` + lineChart(pts, {h: 110, c: 'var(--T)', fmt: x => fx(x, 2), label: PH_N[ph]}); }
  const by = {}; for (const v of lifts) (by[v.ex] ||= []).push(v);
  for (const [ex, L] of Object.entries(by)) { const pts = bestByDay(L, v => v.bar.st.oly ? v.bar.st.vmax : v.bar.st.vbest || v.bar.st.vmax); if (pts.length < 2) continue; h += `<p class="small muted" style="margin:12px 0 4px">${esc(liftName(ex))} : vitesse de barre (m/s)</p>` + lineChart(pts, {h: 100, c: 'var(--T)', fmt: x => fx(x, 2), label: liftName(ex)}); }
  return h || empty('Il faut 2 vidéos du même type, sur 2 jours différents.');
}
/* ---------- importer ---------- */
const VP = {id: null, cur: null, el: null, box: null, url: null, st: 'view', prog: 0, msg: '', cancel: false, mark: false, cal: null, P: null, pts: null, K: null, tab: 'sum', S: null};
const vidNew = (kind, ph) => {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'video/*';
  inp.onchange = () => { const f = inp.files?.[0]; if (f) vidImport(f, kind, ph); };
  inp.click();
};
// L'exercice et la charge : ceux de la séance du jour où la vidéo a été filmée (jamais ceux d'un autre jour).
function liftGuess(d) {
  const day = [...logsOn(d), ...(d === TODAY && S.live ? [S.live] : [])];
  for (const l of day) for (const it of l.items || []) { const id = it.ex || ''; const m = LIFTS.find(([k]) => id === k || (k === 'squat' && /^(squat|backsquat)$/.test(id)) || (k === 'snatch' && /snatch/.test(id)) || (k === 'clean' && /clean/.test(id)) || (k === 'deadlift' && /deadlift|hbdl/.test(id)) || (k === 'hipthrust' && /hipthrust/.test(id)));
    if (m) { const kg = (it.sets || []).map(s => +s.kg || +s.ph || 0).reduce((a, b) => Math.max(a, b), 0); return {ex: m[0], kg: kg || ''}; } }
  return {ex: 'squat', kg: ''};
}
// x : le bloc de la séance d'où elle vient (ses), l'écart de ses plots (pl).
async function vidImport(f, kind, ph, x) {
  toast('Lecture de la vidéo…', {ms: 1400});
  let E; try { E = await veLoad(); } catch (e) { toast(e.message); return; }
  { const d = await vTwin(f, kind).catch(() => null); if (d) { toast('Déjà dans tes vidéos : la voici'); vidOpen(d.id); return; } }
  const LK = D.app?.vLook, M = await E.vidMeta(f), ms = M.taken || f.lastModified || Date.now(), id = 'v' + uid();
  const v = {id, d: E.vidDayOf(ms), taken: ms, at: Date.now(), kind, axes: [], slow: M.slow || 1, fps: M.fps || 30, cam: 'side', m: {},
    meta: {fps: M.fps || null, capFps: M.capFps || null, date: M.taken ? 'video' : 'fichier'}, title: (kind === 'lift' ? 'Muscu' : 'Course') + ' du ' + fmtShort(E.vidDayOf(ms)), ...(kind === 'lift' ? liftGuess(E.vidDayOf(ms)) : {phase: ph === 'sled' ? ph : 'auto', ...(ph && ph !== 'sled' && ph !== 'auto' ? {phB: ph} : {})}), ...(M.clip ? {clip: M.clip} : {}), ...(x || {})}; if (kind !== 'lift' && LK?.[v.d]) v.sig = LK[v.d];
  try { await E.vdbPut(id, f); } catch (e) { toast('Pas assez de place sur le téléphone pour garder la vidéo'); return; }
  vidThumb(f).then(async th => { if (!th) return; await E.vdbPut('t:' + id, th); VTH[id] = URL.createObjectURL(th); }).catch(() => {});
  VP.cur = v; E.IO.cur = v; VP.st = 'setup';
  vidSheet(id); phLook();
}
const vidOpen = (id, k) => { VP.df = k || null; const v = (D.app?.videos || []).find(x => x.id === id); if (!v) return; VP.cur = {...v}; VP.st = v.an || v.bar ? 'done' : 'setup'; vidSheet(v.id); };

/* ---------- la feuille de la vidéo ---------- */
function vidSheet(id) {
  vidStop(); vxReset();
  VP.id = id; VP.mt = null; VP.P = null; VP.pts = null; VP.K = null; VP.mark = false; VP.cal = null; VP.tab = 'sum';
  VP.S = openSheet({title: vTitle(VP.cur), full: true, noAuto: true, render: () => vidView(), after: (S, sb) => vidAttach(sb), onClose: vidStop});
  vidLoad(id);
}
const vidRe = () => { if (VP.S && SH.includes(VP.S)) { VP.S.title = vTitle(VP.cur); sheetRender(VP.S); } };
function vidStop() { const el = VP.el; if (el) { el.pause(); el.removeAttribute('src'); el.load?.(); } if (VP.url) URL.revokeObjectURL(VP.url); VP.el = VP.box = VP.url = null; VP.cancel = true; VP.S = null; }
async function vidLoad(id) {
  let E; try { E = await veLoad(); } catch (e) { VP.msg = e.message; vidRe(); return; }
  E.IO.cur = VP.cur;
  const blob = await E.vdbGet(id);
  if (VP.id !== id) return;
  const box = document.createElement('div'); box.className = 'vwrap'; box.dataset.noswipe = '';
  if (!blob) { box.innerHTML = '<p class="small muted" style="padding:16px;margin:0;color:#ccc">La vidéo n\'est pas sur cet appareil' + (TV.old(VP.cur) ? '.' : ' : les résultats restent.') + '</p>'; VP.box = box; vidRe(); if (VP.st === 'done' && runOld(VP.cur)) vidData(); return; }
  const el = document.createElement('video'); el.playsInline = true; el.muted = true; el.preload = 'auto'; el.disablePictureInPicture = true;
  VP.url = URL.createObjectURL(blob); el.src = VP.url;
  const cv = document.createElement('canvas'); box.append(el, cv); VP.el = el; VP.box = box;
  el.addEventListener('loadedmetadata', () => { if (VP.cur?.clip && VP.st !== 'done') el.currentTime = VP.cur.clip[0]; if (vFirst()) vidRe(); vidDraw(); });
  ['seeked', 'pause', 'ended'].forEach(e => el.addEventListener(e, () => { VP.mt = null; vidDraw(); playIc(); }));
  // Pendant la lecture : le bonhomme suit l'image vraiment affichée (mediaTime), pas l'horloge de la vidéo, un peu en avance.
  el.addEventListener('play', () => { playIc(); const loop = (_, m) => { if (VP.el !== el || el.paused) return; VP.mt = m?.mediaTime ?? null; vidDraw(); const s = vSegOf(); if (s && (VP.mt ?? el.currentTime) > s[1] + .1) { el.pause(); return; } el.requestVideoFrameCallback ? el.requestVideoFrameCallback(loop) : requestAnimationFrame(() => loop()); }; loop(); });
  new ResizeObserver(() => vidDraw()).observe(box);
  vidRe();
  if (VP.st === 'done') vidData();
}
function vidAttach(sb) {
  const slot = sb.querySelector('[data-vslot]'); if (slot && VP.box && VP.box.parentNode !== slot) slot.replaceChildren(VP.box); if (slot && VP.mark) markOn(); if (!VP.el) return;
  if (VX.msr) msrOn(); if (VX.pick) pickOn(); frizOn(sb); playIc(); frizCur(vNow()); keyFill();
}
// Les points du corps et le trajet de la barre restent sur le téléphone : on les relit pour le dessin et la courbe.
async function vidData() {
  const E = await veLoad(), v = VP.cur; if (!v) return;
  VP.P = await E.vdbGet('p:' + v.id); VP.pts = v.bar ? await E.vdbGet('b:' + v.id) : null;
  if (VP.pts && v.bar) VP.K = E.barKin(v.bar, VP.pts);
  try { await barUpgrade(E, v); await runUpgrade(E, v); } catch (e) { if (runOld(v)) VP.old = v.id; }
  if (VP.cur?.id !== v.id) return; vFirst(); if (VP.df) { const k = VP.df, el = VP.el, go = () => { if (VP.el === el && dfGo(k)) { vidRe(); vTop(); } }; VP.df = null; if (el?.videoWidth) go(); else el?.addEventListener('loadedmetadata', () => setTimeout(go, 30), {once: true}); } vidRe(); vidDraw(); runRest(E);
}

/* ---------- le dessin sur la vidéo : bonhomme, plots, trajet de la barre ---------- */
function vRect(el) { const a = el.videoWidth / el.videoHeight, ew = el.clientWidth, eh = el.clientHeight, w = ew / eh > a ? eh * a : ew, h = ew / eh > a ? eh : ew / a; return {ox: (ew - w) / 2, oy: (eh - h) / 2, w, h}; }
const SEG = [[11, 12], [11, 23], [12, 24], [23, 24], [11, 13], [13, 15], [12, 14], [14, 16], [23, 25], [25, 27], [27, 29], [29, 31], [27, 31], [24, 26], [26, 28], [28, 30], [30, 32], [28, 32]];
const SEGC = j => [11, 13, 15, 23, 25, 27, 29, 31].includes(j) ? '#64D2FF' : '#FF9F0A';
function vidDraw() {
  const el = VP.el, box = VP.box, cv = box?.querySelector('canvas'); if (!el || !cv || !el.videoWidth || !box.clientWidth) return;
  const near = zOn(); box.classList.toggle('zoom', near); box.style.height = near && !vFull() ? (zFull() + (zNear() - zFull()) * VX.z).toFixed(1) + 'px' : '';
  const dpr = Math.min(2, devicePixelRatio || 1), W = box.clientWidth, H = near ? box.clientHeight : el.clientHeight; if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  const m = vMap(), k = m.k, X = m.X, Y = m.Y, t = VP.mt ?? el.currentTime, v = VP.cur;
  // De près : l'image elle-même est dessinée ici, resserrée sur l'athlète.
  if (m.z) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); if (el.readyState >= 2) { g.imageSmoothingQuality = 'high'; g.drawImage(el, m.z.x, m.z.y, m.z.w, m.z.h, 0, 0, W, H); } }
  // Le bonhomme à cet instant.
  if (VP.P && typeof VE !== 'undefined') { const p = VE.anaFrameAt(VP.P, t); if (p) { g.lineWidth = 3; g.lineCap = 'round';
    for (const [a, b] of SEG) { if (p[a][2] < .3 || p[b][2] < .3) continue; g.strokeStyle = SEGC(b); g.globalAlpha = .9; g.beginPath(); g.moveTo(X(p[a][0]), Y(p[a][1])); g.lineTo(X(p[b][0]), Y(p[b][1])); g.stroke(); }
    g.globalAlpha = 1; } }
  // Les plots.
  const cal = VP.cal?.pts?.length ? {a: VP.cal.pts[0], b: VP.cal.pts[1]} : v?.cal;
  for (const q of [cal?.a, cal?.b].filter(Boolean)) louTarget(g, X(q[0] * el.videoWidth), Y(q[1] * el.videoHeight));   // v261 : 3 traits, le centre vide ; avant, un gros rond cachait le plot
  // Le trajet de la barre jusqu'à cet instant (en rouge : les images douteuses), et le disque.
  if (VP.pts?.length) { const pts = VP.pts, big = VP.K?.cam, upto = pts.filter(p => p[0] <= t + 1e-3);
    g.lineWidth = 3; g.lineJoin = 'round';
    for (let i = 1; i < upto.length; i++) { const a = upto[i - 1], b = upto[i]; g.strokeStyle = b[4] ? '#ffd60a' : '#ff453a'; g.beginPath(); g.moveTo(X(a[1] - (big ? a[6] : 0)), Y(a[2] - (big ? a[7] : 0))); g.lineTo(X(b[1] - (big ? b[6] : 0)), Y(b[2] - (big ? b[7] : 0))); g.stroke(); }
    const c = upto.at(-1); if (c && v?.bar) { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2; g.beginPath(); g.ellipse(X(c[1]), Y(c[2]), v.bar.r * (c[5] || 1) * (c[8] || 1) * k, v.bar.r * (c[5] || 1) * k, 0, 0, 7); g.stroke(); } }
  // L'athlète touché avant l'analyse ; les angles ; la mesure à 3 points.
  if (VP.st === 'setup' && v?.pick && Math.abs(t - v.pick.t) < .6) { const q = VX.pk?.p === v.pick ? VX.pk : null;
    if (q?.cv) { if (Math.abs(el.currentTime - v.pick.t) < .012) g.drawImage(q.cv, X(q.x), Y(q.y), q.s * k, q.s * k); }
    else { const x = X(v.pick.x * el.videoWidth), y = Y(v.pick.y * el.videoHeight); g.setLineDash(q?.no ? [] : [7, 6]); for (const [w, c] of [[5, 'rgba(0,0,0,.5)'], [3, PICKC]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, 22, 0, 7); g.stroke(); } g.setLineDash([]); } }
  if (VP.st === 'done') { if (VX.df) dfDraw(g, m, t, W, H); if (VX.ang) angDraw(g, m, t, W, H); if (VX.msr) msrDraw(g, m, W, H); }
  if (VX.want == null) frizCur(t);
}

// v271 : « Valider » sous la vidéo : je l'ai regardée, elle est bien. Retoucher enlève la coche. Lu dans la fiche rangée, jamais dans la copie ouverte.
const okOf = id => !!(D.app?.videos || []).find(x => x.id === id)?.vu;
const okRow = v => { if (VP.st === 'run' || VP.st === 'mark' || VP.cal || !(D.app?.videos || []).some(x => x.id === v.id)) return ''; const on = okOf(v.id); return `<button type="button" class="btn vokb${on ? ' on' : ''}" data-act="vOk" aria-pressed="${on}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12.500 4 4 8-9"/></svg>${on ? 'Validée' : 'Valider'}</button>`; };
ACT.vOk = async () => { const id = VP.cur?.id, L = D.app?.videos || [], on = !okOf(id); if (!L.some(x => x.id === id)) return; if (await dbSet('settings/app', {...D.app, videos: L.map(x => x.id === id ? {...x, vu: on ? Date.now() : 0} : x)}) === false) return; hap(on ? 'ok' : 'tick'); vidRe(); };
/* ---------- ce que montre la feuille ---------- */
function vidView() {
  const v = VP.cur; if (!v) return '';
  const fr = VP.el ? frizHtml(v) : '', head = `<div data-vslot data-own style="margin:0 0 10px">${VP.box ? '' : '<div class="vwrap" style="height:220px;display:grid;place-items:center"><span class="small" style="color:#bbb">Chargement de la vidéo…</span></div>'}</div>
    ${VP.el ? `${fr || '<div class="tbr"><div class="tbar" data-tbar aria-hidden="true"><i></i><b></b></div><span class="num vt" data-vt data-own></span></div>'}<div class="vctl"><button type="button" class="prs" data-act="vStep" data-arg="-1" aria-label="Image précédente">${vi('prev')}</button><button type="button" class="prs pl" data-act="vPlay" aria-label="Lire">${vi('play')}</button><button type="button" class="prs" data-act="vStep" data-arg="1" aria-label="Image suivante">${vi('next')}</button><span class="grow"></span><div class="seg" style="width:auto" role="group" aria-label="Vitesse de lecture">${[[.25, '¼'], [1, '1×']].map(([r, l]) => `<button type="button" data-act="vRate" data-arg="${r}" aria-pressed="${(VP.el.playbackRate || 1) === r}" style="min-width:44px">${l}</button>`).join('')}</div><button type="button" class="prs" data-act="vFull" aria-label="Plein écran">${vi('full')}</button></div>${toolRow(v)}` : ''}${okRow(v)}`;
  const pg = b => `<div class="vpg"><div class="vpl">${head}</div><div class="vpr">${b}</div></div>`;
  if (VP.msg && !VP.box) return pg(`<div class="card alert"><p class="t" style="margin:0">${esc(VP.msg)}</p></div>`);
  if (VP.st === 'run') return pg(runView());
  if (VP.st === 'setup' || VP.st === 'mark') return pg(setupView(v));
  return pg(doneView(v));
}
addEventListener('keydown', e => { const Z = SH.at(-1); if (!Z || Z.view !== P.stack.at(-1) || e.ctrlKey || e.metaKey || e.altKey || !['ArrowLeft', 'ArrowRight', ' '].includes(e.key)) return; const f = ROOT?.activeElement || document.activeElement; if (f && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName)) return;
  const d = e.key === ' ' ? 0 : e.key === 'ArrowLeft' ? -1 : 1, q = {dataset: {arg: d}}; if (Z === VC.Z) { if (!VC.A) return; e.preventDefault(); if (d) ACT.cStep(q); else if (!e.repeat) ACT.cPlay(); return; } if (!VP.el || !ROOT?.querySelector('.vctl')) return; e.preventDefault(); if (d) ACT.vStep(q); else if (!e.repeat) ACT.vPlay(); });
ACT.vStep = el => { const e = VP.el; if (!e) return; const d = +el.dataset.arg, t = vNow(), i = vIdx(t); e.pause(); hap('tick'); vGo(i < 0 ? (Math.floor(t * (+VP.cur?.fps || 30) + .02) + d + .5) / (+VP.cur?.fps || 30) : VP.P.F[clamp(i + d, 0, VP.P.F.length - 1)].t); };
ACT.vRate = el => { if (!VP.el) return; VP.el.playbackRate = +el.dataset.arg; hap('tick'); vidRe(); };
function setupView(v) {
  const lift = v.kind === 'lift', cap = vCap(v), auto = v.meta?.capFps || v.meta?.fps;
  return `${card('Réglages', `
    ${lift ? `<p class="lbl" style="margin-top:0">Exercice</p><div class="chips">${LIFTS.map(([k, n]) => `<button type="button" class="chip" data-act="vEx" data-arg="${k}" aria-pressed="${v.ex === k}">${n}</button>`).join('')}</div>
      <p class="lbl">Charge</p><div class="hstack"><input class="field" style="max-width:120px" inputmode="decimal" data-vkg value="${esc(v.kg ?? '')}" placeholder="kg" aria-label="Charge en kg"><span class="muted">kg sur la barre</span></div>` : `<p class="lbl" style="margin-top:0">Phase</p>${phRow(v, 'vPh')}`}
    <p class="lbl">Images par seconde</p>${VX.cap ? `<div class="chips">${CAPS.filter(c => c >= (+v.fps || 30) * .8).map(c => `<button type="button" class="chip" data-act="vCap" data-arg="${c}" aria-pressed="${cap === c}">${c} i/s</button>`).join('')}</div>` : `<div class="hstack"><span class="grow">${auto || v.capU || v.slowA ? cap + ' i/s' + (v.slow > 1 ? ', ralenti × ' + v.slow : '') : 'Trouvées pendant l\'analyse'}</span><button type="button" class="btn ghost sm" data-act="vCapO">Changer</button></div>`}
    ${lift ? '' : `<p class="lbl">Plots</p><div class="hstack">${v.cal ? `<span class="grow">${v.cal.est ? (calEstD(v) ? `2 plots à environ ${fx(calEstD(v), 1)} m (estimé)` : '2 plots, distance estimée pendant l\'analyse') : `2 plots à ${fx(v.cal.d, 1)} m`}</span><button type="button" class="btn ghost sm" data-act="vCal"${VP.el ? '' : ' disabled'}>Changer</button><button type="button" class="btn ghost sm" data-act="vCalX">Enlever</button>` : `<span class="grow muted">Sans plots : échelle par ta taille (± 5 %)</span><button type="button" class="btn ghost sm" data-act="vCal"${VP.el ? '' : ' disabled'}>Poser</button>`}</div>${calRow()}${pickRow(v)}`}`)}${lift ? '' : filmCard()}
    ${VP.mark ? `<div class="card acc"><p class="t" style="margin:0">Doigt au centre du disque, glisse jusqu'à son bord.</p><div class="btns"><button type="button" class="btn ghost" data-act="vMarkX">Annuler</button></div></div>`
      : `<div class="btns"><button type="button" class="btn" data-act="${lift && v.ex !== 'jump' ? 'vMark' : 'vRun'}" ${VP.el ? '' : 'disabled'}>${ic('play')}${lift && v.ex !== 'jump' ? 'Poser le disque et analyser' : 'Analyser la course'}</button></div>
        ${lift && v.ex !== 'jump' ? '<p class="small muted center" style="margin:8px 0 0">Mets d\'abord la vidéo sur une image où le disque est net.</p>' : ''}`}`;
}
function calRow() {
  if (!VP.cal) return '';
  const n = VP.cal.pts.length;
  return `<div class="card flat" style="margin:10px 0 0"><p class="t" style="margin:0">${n === 0 ? '1er plot : reste appuyé, vise avec la loupe.' : n === 1 ? '2e plot : pareil.' : 'Distance entre les plots :'}</p>
    ${n === 2 ? `<div class="hstack" style="margin-top:8px"><input class="field" style="max-width:110px" inputmode="decimal" data-vcald value="${VP.cal.d ? esc(String(VP.cal.d).replace('.', ',')) : ''}" placeholder="?" aria-label="Distance en mètres"><span class="muted grow">m</span><button type="button" class="btn sm" data-act="vCalOk">Valider</button></div><p class="small muted" style="margin:8px 0 0">${VP.cal.look ? 'J\'estime la distance…' : VP.cal.g ? `Estimé d'après ta taille : environ ${fx(VP.cal.g, 1)} m. Corrige si tu connais la vraie distance.` : 'Tu ne sais plus ? Laisse vide : l\'appli l\'estime pendant l\'analyse.'}</p>` : ''}
    <div class="btns"><button type="button" class="btn ghost sm" data-act="vCalCancel">Annuler</button>${n ? '<button type="button" class="btn ghost sm" data-act="vCalRe">Reposer</button>' : ''}</div></div>`;
}
// v262 : la phase, trouvée dès l'envoi. phQ : ce que l'appli a trouvé (jamais écrit comme ton choix) ; phase : ton choix, s'il y en a un.
const phNow = v => v.phase && v.phase !== 'auto' ? v.phase : v.an?.ph ? (v.an.sled ? 'sled' : v.an.ph) : v.phQ?.ph || 'auto';
const phQOf = v => v.an?.phQ || v.phQ;
function phRow(v, act) {
  const now = phNow(v), my = v.phase && v.phase !== 'auto', q = phQOf(v), look = VP.phl?.id === v.id && !my && !v.an, L = PHASES.filter(x => x[0] !== 'auto').concat(now === 'sled' ? [['sled', 'Traîneau']] : []);
  return `<div class="chips">${L.map(([k, n]) => `<button type="button" class="chip" data-act="${act}" data-arg="${k}" aria-pressed="${now === k}">${n}</button>`).join('')}</div>
    <p class="small muted" style="margin:6px 0 0" data-phq>${look ? 'Je regarde la vidéo…' : my ? 'Choisie par toi.' : now === 'auto' ? 'Trouvée pendant l\'analyse.' : q ? `${q.sure ? 'Trouvée toute seule' : 'Pas sûr, regarde'} : ${esc(q.why)}.` : 'Trouvée toute seule.'}</p>`;
}
async function phLook() {
  const v = VP.cur; if (!v || v.kind === 'lift' || v.phase !== 'auto' || v.an) return; const J = VP.phl = {id: v.id}; let q = null;
  J.p = (async () => { try { const E = await veLoad(); q = await E.phaseLook(v, () => J.off || VP.id !== v.id || !VP.S); } catch (e) {} finally { if (VP.phl === J) VP.phl = null; } })(); await J.p;
  if (VP.cur?.id !== v.id) return; if (q && !VP.cur.an) vUp({phQ: q}); if (VP.st === 'setup' && ROOT?.activeElement?.tagName !== 'INPUT') vidRe();
}
const vUp = patch => { VP.cur = {...VP.cur, ...patch}; if (typeof VE !== 'undefined') VE.IO.cur = VP.cur; };
ACT.vEx = el => { vUp({ex: el.dataset.arg}); hap('tick'); vidRe(); };
ACT.vPhD = async el => { if (phNow(VP.cur) === el.dataset.arg) return; vUp({phase: el.dataset.arg}); hap('tick'); vidRe(); await recompute(); };
ACT.vPh = el => { vUp({phase: el.dataset.arg}); hap('tick'); vidRe(); };
ACT.vCapO = () => { VX.cap = true; vidRe(); };
ACT.vCap = el => { const c = +el.dataset.arg, f = +VP.cur.fps || 30; vUp({capU: 1, slow: f >= c * .8 ? 1 : Math.max(1, Math.round(c / f))}); hap('tick'); vidRe(); };
const onInput = e => { if (e.target.matches?.('[data-tvnote]')) { noteSave(e.target.value); return; } if (e.target.matches?.('[data-tvpaste]')) { coachPaste(e.target); return; } if (e.target.matches?.('[data-vkg]')) vUp({kg: e.target.value.replace(',', '.')}); if (e.target.matches?.('[data-vcald]') && VP.cal) { VP.cal.d = +e.target.value.replace(',', '.') || null; VP.cal.own = !!VP.cal.d; } };
// Les plots : 2 touchers sur la vidéo, puis la distance (le plus juste pour la vitesse et les temps de passage).
ACT.vCal = () => { if (!VP.el) return; VP.el.pause(); VX.pick = false; pickOff(); const k = VP.cur.cal; VP.cal = {pts: [], d: (k && !k.est ? k.d : null) || null}; VP.cal.own = !!VP.cal.d; vidRe(); calOn(); };   // v261 : jamais la distance conseillée pour le bloc (« 5 m » au départ) : elle avait l'air mesurée
ACT.vCalCancel = () => { VP.cal = null; calOff(); vidRe(); vidDraw(); };
ACT.vCalRe = () => { if (!VP.cal) return; VP.cal.pts = []; VP.cal.g = null; if (!VP.cal.own) VP.cal.d = null; calOff(); vidRe(); vidDraw(); calOn(); };
ACT.vCalX = async () => { const c = VP.cur.cal; vUp({cal: null}); vidRe(); vidDraw(); if (VP.st === 'done') await recompute(); toast('Plots enlevés', {undo: async () => { vUp({cal: c}); vidRe(); vidDraw(); if (VP.st === 'done') await recompute(); }}); };
ACT.vCalOk = async () => {
  const c = VP.cal; if (!c || c.pts.length < 2 || c.own && !(c.d > 0 && c.d <= 100)) { toast('Une distance entre 1 et 100 m'); return; }
  vUp({cal: {a: c.pts[0], b: c.pts[1], ...(c.own ? {d: c.d} : {d: null, est: 1, ...(c.g ? {g: c.g} : {})})}}); VP.cal = null; calOff(); hap('ok'); vidRe(); vidDraw();
  if (VP.st === 'done') await recompute();
};
function calOn() {
  const box = VP.box; if (!box || box.querySelector('.vtap')) return;
  const ov = document.createElement('div'); ov.className = 'vtap'; ov.dataset.nodrag = ''; box.appendChild(ov);
  // v261 : on reste appuyé, la loupe montre l'image sous le doigt, on glisse ; le plot se pose quand on lève le doigt. Toucher un plot déjà posé le déplace.
  let i = -1, off = [0, 0];
  const at = e => { const el = VP.el, b = box.getBoundingClientRect(), r = vRect(el); return {x: clamp((e.clientX + off[0] - b.left - r.ox) / r.w, 0, 1), y: clamp((e.clientY + off[1] - b.top - r.oy) / r.h, 0, 1), r, b, el}; };
  const mv = e => { const p = at(e); VP.cal.pts[i] = [+p.x.toFixed(4), +p.y.toFixed(4)]; louShow(p.el, p.x * p.el.videoWidth, p.y * p.el.videoHeight, p.el.videoWidth / p.r.w, e.clientX, e.clientY); vidDraw(); };
  ov.addEventListener('pointerdown', e => { e.preventDefault(); if (!VP.cal || i >= 0) return; off = [0, 0]; const p = at(e), px = q => [p.b.left + p.r.ox + q[0] * p.r.w, p.b.top + p.r.oy + q[1] * p.r.h], D = VP.cal.pts.map(q => { const z = px(q); return Math.hypot(z[0] - e.clientX, z[1] - e.clientY); }), n = D.indexOf(Math.min(...D));
    if (D.length && (D[n] < 30 || D.length > 1)) { i = n; if (D[n] < 30) { const z = px(VP.cal.pts[n]); off = [z[0] - e.clientX, z[1] - e.clientY]; } } else i = VP.cal.pts.length;
    try { ov.setPointerCapture(e.pointerId); } catch (er) {} hap('tick'); mv(e); });
  ov.addEventListener('pointermove', e => { if (i >= 0 && VP.cal) mv(e); });
  const up = () => { if (i < 0) return; i = -1; louHide(); if (!VP.cal) return; hap('tick'); if (VP.cal.pts.length >= 2) calGuess(); vidRe(); vidDraw(); };
  ov.addEventListener('pointerup', up); ov.addEventListener('pointercancel', up);
}
// v260 : la distance entre les plots, d'après l'échelle de ta taille. Seulement si la vidéo est analysée, et si son échelle ne vient pas déjà d'une distance écrite à la main.
const calPx = (a, b) => { const C = VP.cur?.an?.chrono, el = VP.el; if (!el?.videoWidth || !(C?.ppm > 0) || C.cal) return null; const F = C.fy || anMid2((C.steps || []).map(x => x.fy)); return solGap(a, b, el.videoWidth, el.videoHeight, C.ppm, F ? F * el.videoHeight : 0); };
const anMid2 = L => { const s = L.filter(x => x > 0).sort((p, q) => p - q); return s[s.length >> 1] || 0; };
const calEstD = v => v?.cal?.est ? calPx(v.cal.a, v.cal.b) || v.cal.g || null : null;
function calGuess() { const c = VP.cal; c.g = calPx(...c.pts); if (c.own) return; c.d = c.g; if (!c.g) calLook(); }
// v261 : vidéo pas encore analysée : 14 images suffisent pour trouver un corps debout près des plots, et donc l'échelle. La distance s'affiche en quelques secondes.
async function calLook() {
  const c = VP.cal, v = VP.cur; if (!c || c.look) return; c.look = 1; if (VP.phl) await VP.phl.p; let el = null, url = '';
  try {
    const E = await veLoad(), B = c.B || (await (async () => {
      const blob = await E.vdbGet(v.id), lm = blob && await E.rcPoseMany(); if (!lm) return null; el = E.anVidEl(blob); url = el.src; await new Promise(ok => { el.onloadeddata = ok; el.onerror = ok; setTimeout(ok, 6000); });
      const W = el.videoWidth, H = el.videoHeight, D = el.duration, O = []; if (!W || !(D > 0)) return null;
      for (let k = 0; k < 14 && VP.cal === c; k++) { await E.anSeek(el, D * (k + .5) / 14); E.ANA.ts = Math.max(performance.now(), E.ANA.ts + 2000); let r = null; try { r = lm.detectForVideo(el, E.ANA.ts); } catch (e) {}
        for (const p of r?.landmarks || []) { const g = i => [p[i].x * W, p[i].y * H], see = i => (p[i].visibility ?? 1) > .55; if (![11, 12, 23, 24].every(see)) continue;
          const leg = Math.max(...[[23, 25, 27], [24, 26, 28]].map(([h, n, a]) => see(n) && see(a) ? Math.hypot(g(h)[0] - g(a)[0], g(h)[1] - g(a)[1]) : 0)), fy = Math.max(...[27, 28, 29, 30, 31, 32].map(i => g(i)[1])); if (leg > .04 * H && fy < .995 * H) O.push({m: leg / (.49 * E.anH()), x: g(23)[0] / W, fy}); } }
      return {O, W, H}; })());
    c.B = B; if (B?.O.length && c.pts.length > 1) {
      // Les corps dont les pieds sont sur la même ligne du sol que les plots comptent le plus ; une jambe pliée raccourcit : on garde les plus grandes.
      const ym = (c.pts[0][1] + c.pts[1][1]) / 2 * B.H, L = B.O.map(o => ({...o, s: o.m + (ym - o.fy), off: Math.abs(o.fy - ym) / o.m})).sort((p, q) => p.off - q.off), N = L.filter(o => o.off < .8), U = (N.length >= 2 ? N : L.slice(0, 4)).map(o => o.m + (ym - o.fy)).filter(s => s > 0).sort((p, q) => p - q);
      if (U.length) c.g = solGap(c.pts[0], c.pts[1], B.W, B.H, U[Math.min(U.length - 1, Math.floor(U.length * .85))], ym); if (!c.own) c.d = c.g; }
  } catch (e) {} finally { if (url) URL.revokeObjectURL(url); el?.remove(); c.look = 0; if (VP.cal === c) { c.done = 1; const f = ROOT.activeElement?.matches?.('[data-vcald]'); if (!f) vidRe(); } }
}
function calOff() { VP.box?.querySelector('.vtap')?.remove(); louHide(); }

/* ---------- poser le disque (muscu) : doigt au centre, glisser jusqu'au bord ---------- */
ACT.vMark = () => { if (!VP.el) return; VP.el.pause(); VP.mark = true; vidRe(); };
ACT.vMarkX = () => { VP.mark = false; markOff(); vidRe(); };
function markOn() {
  const box = VP.box; if (!box || box.querySelector('.vmark')) return;
  const ov = document.createElement('div'); ov.className = 'vmark'; ov.dataset.nodrag = ''; ov.innerHTML = '<b></b>'; box.appendChild(ov);
  const ring = ov.querySelector('b'); let c = null;
  const pos = e => { const b = box.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  ov.onpointerdown = e => { e.preventDefault(); ov.setPointerCapture(e.pointerId); c = pos(e); ring.style.cssText = `left:${c[0]}px;top:${c[1]}px;width:0;height:0;display:block`; };
  ov.onpointermove = e => { if (!c) return; const p = pos(e), r = Math.hypot(p[0] - c[0], p[1] - c[1]); ring.style.left = c[0] - r + 'px'; ring.style.top = c[1] - r + 'px'; ring.style.width = ring.style.height = 2 * r + 'px'; };
  ov.onpointerup = e => { if (!c) return; const el = VP.el, p = pos(e), g = vRect(el), k = el.videoWidth / g.w, r = Math.hypot(p[0] - c[0], p[1] - c[1]) * k, cx = (c[0] - g.ox) * k, cy = (c[1] - g.oy) * k; c = null;
    if (r < 8) { toast('Glisse du centre jusqu\'au bord du disque'); ring.style.display = 'none'; return; }
    hap('ok'); VP.mark = false; markOff(); runLift({t: el.currentTime, x: cx, y: cy, r}); };
}
function markOff() { VP.box?.querySelector('.vmark')?.remove(); }

/* ---------- l'analyse ---------- */
function runView() {
  return card('Analyse en cours', `<div class="prog" style="height:10px"><i data-vprog style="width:${Math.round(VP.prog * 100)}%"></i></div>
    <p class="small muted" style="margin:10px 0 0" data-anaprog>${esc(VP.msg || 'Préparation…')}</p>
    <p class="tiny dim" style="margin:6px 0 0">Tout se calcule sur le téléphone. Garde l'appli ouverte.</p>
    <div class="btns"><button type="button" class="btn ghost" data-act="vCancel">Annuler</button></div>`);
}
const vProg = (f, msg) => { if (VP.cancel) throw new Error('cancel'); VP.prog = clamp(f, 0, 1); if (msg) VP.msg = msg; const b = $('[data-vprog]'); if (b) b.style.width = Math.round(VP.prog * 100) + '%'; const m = $('[data-anaprog]'); if (m && msg) m.textContent = msg; };
ACT.vCancel = () => { VP.cancel = true; };
async function vBegin() { const E = await veLoad(); if (VP.phl) { VP.phl.off = 1; await VP.phl.p; } VP.cancel = false; VP.st = 'run'; VP.prog = 0; VP.msg = 'Chargement du bonhomme (la 1re fois : environ 30 Mo, mieux en wifi)…'; E.IO.cur = VP.cur; wakeOn(); vidRe(); return E; }
function vFail(e) {
  wakeOff(); VP.st = 'setup';
  if (e?.message !== 'cancel') { VP.msg = ''; toast('L\'analyse a échoué : ' + (e?.message || e)); } else toast('Analyse annulée');
  vidRe();
}
ACT.vRun = async () => {
  let E; try { E = await vBegin(); } catch (e) { vFail(e); return; }
  try {
    const v = VP.cur; vUp(await vFpsRe(E, v)); E.IO.cur = v; const P = await E.anaPose(v.id, p => vProg(p * .9, 'Le bonhomme, image par image… ' + Math.round(p * 100) + ' %'));
    vProg(.93, 'Les appuis et le chrono…');
    vUp(vSlowFix(E, v, P));
    if (P.seg) v.seg = P.seg; v.mix = P.mix || 0;
    const A = E.anaCompute({...v, phase: v.phase === 'auto' ? undefined : v.phase}, P);
    VP.P = P; await vDone({...v, an: slimAn(A)});
  } catch (e) { vFail(e); }
};
// v253 : une vidéo analysée sans ouvrir sa fiche (les vidéos d'une séance, l'une après l'autre).
// v273 : pourquoi une vidéo ne peut pas servir, en mots simples ; '' si tout va bien. Oscar : « que ça soit la bonne personne, et que ça soit un passage de
// course et pas autre chose », « les passages où la vidéo est pas assez fiable, supprime-la », « tu mets pourquoi ».
function vBad(E, v, P, A) {
  const n = P.F.filter(f => f.p).length, g = P.run, w = (A.rel?.why || []).join(' '), r = +A.chrono?.rate || 0, d = E.sigD(v.sig, P.sig), a = E.sigArm(P.sig, 1), b = E.sigArm(v.sig) ?? 0;
  if (n < 8 || !g) return 'On ne te voit pas assez'; if (g.knee > 122 && g.split < 60) return 'Tu marches, tu ne sprintes pas';
  if (v.sig && !v.pickU && !v.box && !(v.pick && !v.src) && (d > .42 || a === 1 && !b)) return a === 1 && !b ? 'En débardeur : ce n\'est pas toi' : 'Ce n\'est pas ta tenue';
  if (A.rel?.lent || r && r < 3.1 && g.split < 75 && (A.steps || []).length > 2) return 'Tu trottines, tu ne sprintes pas'; if (A.rel?.ok !== false) return '';
  return /de face/.test(w) ? 'Filmé de face : il faut être de côté' : /de biais/.test(w) ? 'Filmé de biais : les angles sont faux' : /se lisent mal/.test(w) ? 'Tes pieds sont coupés, cachés ou flous' : /appuis? exploitable/.test(w) ? 'Pas assez d\'appuis visibles : il en faut 3' : /entier|trouvée/.test(w) ? 'Ton corps n\'est pas assez visible' : 'Les mesures ne sont pas fiables';
}
async function vAuto(v, onp, off) {
  const E = await veLoad(), old = E.IO.cur; E.IO.cur = v;
  try { await vFpsRe(E, v); const P = await E.anaPose(v.id, onp); vSlowFix(E, v, P); if (P.seg) v.seg = P.seg; if (P.mix) v.mix = P.mix;
    const A = E.anaCompute({...v, phase: v.phase === 'auto' ? undefined : v.phase}, P); v = {...v, an: slimAn(A)}; if (off?.()) return null; const bad = off && v.kind !== 'lift' ? vBad(E, v, P, A) : ''; if (bad) return {bad}; if (D.app?.vDel?.[v.id]) return null; v = vMark(v, P); if (off && vSameIn(v)) return {bad: 'Déjà dans tes vidéos'}; await vidSave(v); vShot(v.id, 1); return v; } finally { E.IO.cur = old; }
}
async function runLift(init) {
  let E; try { E = await vBegin(); } catch (e) { vFail(e); return; }
  const v = VP.cur, blob = await E.vdbGet(v.id);
  if (!blob) { vFail(new Error('La vidéo n\'est pas sur ce téléphone')); return; }
  let el = null;
  try {
    // 1) le corps (profondeur, tronc, genoux), 2) le disque suivi image par image.
    vUp(await vFpsRe(E, v)); E.IO.cur = v;
    const P = await E.anaPose(v.id, p => vProg(p * .45, 'Le corps, image par image… ' + Math.round(p * 100) + ' %'));
    const A = E.anaCompute(v, P);
    el = E.anVidEl(blob); await new Promise(ok => { el.onloadeddata = ok; setTimeout(ok, 6000); });
    // v256 : chaque image à son heure exacte, et la série entière (avant : la lecture s'arrêtait à 1800 images, soit 7,5 s à 240 par seconde).
    const Du = el.duration || 0, X = E.vidTimes((await E.vidMeta(blob)).pts, Du, 0, Du, 2400), ff = +v.fps || 30, sk = Math.max(1, Math.ceil(Du * ff / 2400)), fps = X ? 1 / X.md : ff / sk, n = X ? X.L.length : Math.floor(Du * fps), vw = el.videoWidth, vh = el.videoHeight;
    const i0 = X ? X.L.reduce((b, q, i) => q[0] <= init.t + 1e-4 ? i : b, 0) : clamp(Math.floor(init.t * fps), 0, n - 1), tOf = X ? i => X.L[i][0] : i => (i + .5) / fps;
    const getFrame = i => E.anSeek(el, X ? X.L[i][1] : Math.min(Du - .001, (i + .5) / fps));
    await getFrame(i0); const it = E.barSettle(el, vw, vh, {...init, calm: !E.BAR_OLY.includes(v.ex)});
    let done = 0;
    const pts = await E.barTrack({src: el, vw, vh, n, i0, fps, tOf, init: it, getFrame, onp: () => { done++; if (done % 4 === 0) vProg(.45 + .5 * done / n, 'Le disque, image par image… ' + Math.round(done / n * 100) + ' %'); }});
    if (VP.cancel) throw new Error('cancel');
    await E.vdbPut('b:' + v.id, pts);
    const B = {r: +it.r.toFixed(2), q: +(it.q || 1).toFixed(3), dcm: 45, slow: +v.slow || 1, t0: init.t, n: pts.length, at: Date.now(), sel: 0, ver: BAR_VER, ...(it.face ? {face: 1} : {})};
    const K = E.barKin(B, pts); if (K) B.st = E.barStats(K, v.ex, E.barFacing(P), 0);
    const A2 = barAlign(E, v, P, B); if (A2) Object.assign(A, A2);
    const shake = K ? pts.filter((p, i) => { const a = pts.slice(Math.max(0, i - 2), i + 3).map(q => q[2]).sort((x, y) => x - y); return Math.abs(p[2] - a[a.length >> 1]) * K.mpp > .012; }).length / Math.max(1, pts.length) : 0, sure = pts.filter(p => p[4]).length / Math.max(1, pts.length);
    B.sure = +Math.min(sure, shake > .06 ? .7 : 1).toFixed(2);
    VP.P = P; VP.pts = pts; VP.K = K;
    const v2 = {...v, bar: B}; await vDone({...v2, an: slimAn({...A, rows: E.barRows({...v2, an: A}, B)})});
  } catch (e) { vFail(e); }
  finally { if (el) { URL.revokeObjectURL(el.src); el.remove(); } }
}
// Muscu : le bonhomme se cale sur les répétitions de la barre (le bas, la descente, la montée), plus sûres que la hanche seule.
const BAR_VER = 6;
// Une vidéo de muscu analysée avec la version d'essai (calcul de barre d'avant) et pas encore relue : ses chiffres étaient faux
// (sortie du rack comptée, vitesse sur quelques images, arraché lu comme un squat). On ne les montre pas, on ne les compare pas.
const barOld = v => v.kind === 'lift' && !!v.bar && (v.bar.ver || 0) < 5;
const barSt = v => v.bar?.st && !barOld(v) ? v.bar.st : null;
function barAlign(E, v, P, B) {
  const s = B?.st; if (!s || s.oly || !s.reps?.length || s.reps[0].tl == null || !P) return null;
  const A = E.anaCompute({...v, bot: s.reps}, P); return A && !A.err ? A : null;
}
// Une vidéo de muscu analysée avec l'ancien calcul : on relit la barre et le bonhomme gardés sur le téléphone, sans refaire l'analyse.
async function barUpgrade(E, v) {
  if (v.kind !== 'lift' || !v.bar || (v.bar.ver || 0) >= BAR_VER || !VP.K || !VP.P) return;
  E.IO.cur = v;
  const pts = VP.pts || [], B = {...v.bar, ver: BAR_VER, st: E.barStats(VP.K, v.ex, E.barFacing(VP.P), v.bar.sel || 0), ...(pts.length ? {sure: +(pts.filter(p => p[4]).length / pts.length).toFixed(2)} : {})};
  const A0 = barAlign(E, v, VP.P, B) || E.anaCompute(v, VP.P), A = A0 && !A0.err ? A0 : v.an;
  const v2 = {...v, bar: B, an: slimAn({...A, rows: E.barRows({...v, an: A}, B)})};
  if (VP.cur?.id !== v.id) return;
  VP.cur = v2; await vidSave(v2);
}
/* v237, v241 : un sprint analysé avec un ancien calcul (une seule image par appui) se recalcule tout seul à partir du bonhomme
   gardé sur le téléphone, sans refaire l'analyse : la vidéo ouverte d'abord, puis les autres, pour ne jamais comparer un ancien chiffre à un nouveau. */
// v256 : au ralenti, les appuis étaient mal comptés (pas toutes les images, pas le bord de la semelle) : il faut relire la vidéo, le bonhomme gardé ne suffit pas.
const RUN_VER = 4, runOld = v => v?.kind !== 'lift' && !!v?.an && (v.an.ver || 0) < (+v.slow > 1 ? 4 : 3);
function runCalc(E, v, P) {
  if (+v.slow > 1 && !P.ge) return null;
  const c = E.IO.cur; E.IO.cur = v;
  try { const A = E.anaCompute({...v, phase: v.phase === 'auto' ? undefined : v.phase}, P); return A?.rows?.length ? {...v, an: slimAn(A)} : null; } catch (e) { return null; } finally { E.IO.cur = c; }
}
async function runUpgrade(E, v) {
  if (!runOld(v)) return; const v2 = VP.P ? runCalc(E, v, VP.P) : null; if (VP.cur?.id !== v.id) return;
  if (!v2) { VP.old = v.id; return; }
  VP.cur = v2; E.IO.cur = v2; VX.kits.clear(); await vidSave(v2);
}
async function runRest(E) {
  if (VP.rest) return; VP.rest = 1; const N = {};
  for (const x of vlist().filter(runOld)) { await new Promise(ok => window.requestIdleCallback ? requestIdleCallback(ok, {timeout: 1500}) : setTimeout(ok, 150)); if (x.id === VP.id) continue; const P = await E.vdbGet('p:' + x.id), y = P && runCalc(E, x, P); if (y) N[x.id] = y.an; }
  const L = D.app?.videos || []; if (L.some(x => N[x.id] && runOld(x))) { await dbSet('settings/app', {...D.app, videos: L.map(x => N[x.id] && runOld(x) ? {...x, an: N[x.id]} : x)}); vidRe(); }
}
// Ce qui va dans la fiche partagée : les résultats, pas les courbes longues (elles restent sur le téléphone).
function slimAn(A) {
  const C = A.chrono ? {...A.chrono, curve: (A.chrono.curve || []).filter((_, i, L) => L.length <= 80 || i % Math.ceil(L.length / 80) === 0)} : undefined;
  return JSON.parse(JSON.stringify({...A, ...(A.kind === 'run' ? {ver: RUN_VER} : {}), ...(C ? {chrono: C} : {})}));
}
async function vDone(v) {
  wakeOff(); VP.cur = v; VP.st = 'done'; VP.tab = 'sum'; VE.IO.cur = v; hap('done'); Object.assign(VX, {im: {}, sel: null, k: null, ang: false, first: null}); VX.kits.clear();
  if (vRun(v)) { VP.cur = v = vMark(v, VP.P || await VE.vdbGet('p:' + v.id)); const d = (D.app?.videos || []).some(x => x.id === v.id) ? null : vSameIn(v); if (d) { closePane(); vPurge(v.id); toast('Déjà dans tes vidéos : la voici'); vidOpen(d.id); return; } }
  await vidSave(v); if (vRun(v)) vShot(v.id, 1); if (VP.el && VP.cur?.id === v.id) { zoomTo(false, true); vFirst(true); vidRe(); }
  toast(v.an?.rel && !v.an.rel.ok ? 'Analyse faite : vidéo peu fiable' : 'Analyse faite');
}
async function recompute() {
  const E = await veLoad(), v = VP.cur, P = VP.P || await E.vdbGet('p:' + v.id); if (!P) { toast('Les points du corps ne sont pas sur ce téléphone : relance l\'analyse'); return; }
  E.IO.cur = v; const A = E.anaCompute({...v, phase: v.phase === 'auto' ? undefined : v.phase}, P);
  const an = slimAn(v.kind === 'lift' && v.bar ? {...A, rows: E.barRows({...v, an: A}, v.bar)} : A);
  VP.cur = {...v, an}; Object.assign(VX, {im: {}, sel: null, k: null}); VX.kits.clear(); await vidSave(VP.cur); vidRe(); toast('Chiffres recalculés');
}
ACT.vRedo = () => { VX.df = null; VX.msr = null; msrOff(); VP.st = 'setup'; vidRe(); vidDraw(); vTop(); };

/* ---------- les résultats : 2 forts, 2 faibles, 1 consigne, les exercices ---------- */
// Un chiffre est « à confirmer » si la vidéo ne permet pas de le mesurer juste : contact et vol sous 100 i/s, angles filmés
// de biais, cheville et jambe cachée (moins bien vues par le bonhomme). Jamais de point faible avec un tel chiffre.
// La position « prêt » varie d'un bon sprinteur à l'autre : dans le repère = point fort ; en dehors = « à revoir » sur la fiche du départ, jamais un point faible.
const anRowsOf = v => (v.an?.rows || []).filter(Boolean).map(r => r.k === 'set' && r.lvl === 'bad' ? {...r, lvl: 'warn'} : r.k === 'ct' && !ctOk(v) ? {...r, txt: CT_NO} : r), setOut = r => r.k === 'set' && r.lvl !== 'good';
const TIME_K = new Set(['ct', 'sym', 'air', 'fly']), SOFT_K = new Set(['ank', 'rk']);
// v241 : l'erreur la plus grande acceptée pour un chiffre « sûr » (degrés ; secondes pour le contact ; part de la jambe pour le pied devant la hanche).
const SURE_E = {ct: .01, td: .06, shin: 6, knee: 7, sep: 9, thigh: 5, trunk: 4, trunk1: 6, rise: 3, hipx: 5.5, heel: 8, arm: 16, elb: 14, head: 6, sym: 5};
const ctMs = v => +v?.an?.pct || +v?.an?.prec || +v?.an?.chrono?.prec || 33, ctOk = v => ctMs(v) <= 10, CT_NO = 'à filmer en 240';   // v261 : au-delà de 10 ms d'erreur, pas de chiffre du tout
function rowSure(v, r) {
  const A = v.an || {}, prec = +A.prec || +A.chrono?.prec || 33;
  if (r.u) return false;
  if (/très variable|à vérifier/.test(r.txt || '')) return false;
  // Les chiffres relus sur toutes les foulées connaissent leur erreur : elle décide, avec ou sans ralenti (la cheville et la jambe cachée restent à confirmer).
  if (A.fine && r.e != null) return !SOFT_K.has(r.k) && A.view?.q !== 'biais' && r.e <= (SURE_E[r.k] ?? 99);
  if (v.kind !== 'lift' && prec > 20 && (['knee', 'shin', 'sep', 'hipx'].includes(r.k) || (r.k === 'td' && r.lvl !== 'bad'))) return false;
  if (TIME_K.has(r.k) && prec > 10) return false;
  if (SOFT_K.has(r.k)) return false;
  if (A.view?.q === 'biais' && !['vbar', 'hbar', 'bdrop', 'bardev', 'barfwd', 'bloop', 'vloss'].includes(r.k)) return false;
  if (['vbar', 'hbar', 'bdrop', 'bardev', 'barfwd', 'bloop', 'vloss'].includes(r.k) && (v.bar?.sure ?? 1) < .8) return false;
  return true;
}
// Les exercices de la prochaine séance, pour chaque point faible (skills coach-sprint et prepa-physique).
const EXO = {
  ct: [['wickets', 'Course sur lattes (1,80 à 2,10 m)'], ['askip', 'A-skip rapide']], td: [['askip', 'A-skip rapide'], ['fly', 'Sprints lancés courts, 20 m']], shin: [['hill', 'Côte, 15 à 20 m'], ['start3', 'Départ 3 appuis, 5 appuis bas']],
  fq: [['wickets', 'Lattes rapprochées (1,60 à 1,80 m)'], ['highknees', 'Montées de genoux rapides, 10 m']], rk: [['bskip', 'B-skip'], ['buttkicks', 'Talons-fesses, genou devant']], thigh: [['highknees', 'Montées de genoux'], ['wallmarch', 'Marche du mur, corps à 45°']],
  sep: [['wallmarch', 'Marche du mur, corps à 45°'], ['askip', 'A-skip rapide']], hipx: [['hill', 'Côte, 15 à 20 m'], ['sled', 'Traîneau léger, 20 m']], rise: [['start3', 'Départ 3 appuis, 5 appuis bas'], ['hill', 'Côte, 15 à 20 m']],
  trunk1: [['hill', 'Côte, 15 à 20 m'], ['wallmarch', 'Marche du mur, corps à 45°']], trunk: [['techrelax', 'Course relâchée à 85-90 %'], ['plank', 'Gainage']], head: [[null, 'Départs avec un repère au sol à 3 m']],
  arm: [['techrelax', 'Course relâchée à 85-90 %'], [null, 'Bras assis, 3 × 10 s']], elb: [[null, 'Bras assis, coudes à 90°, 3 × 10 s'], ['techrelax', 'Course relâchée à 85-90 %']], heel: [['wallmarch', 'Marche du mur, pied qui rase le sol'], ['start3', 'Départ 3 appuis, pied bas']],
  set: [[null, 'Départs : « prêt » tenu 2 s, puis coup']], align: [['sled', 'Traîneau : corps en ligne, pousse derrière']],
  vloss: [[null, 'Arrête la série à 20 % de perte de vitesse']], depth: [['pausesquat', 'Squat, 2 s d\'arrêt en bas'], [null, 'Mobilité de cheville']], bardev: [['squat', 'Squat, descente en 3 s'], ['pausesquat', 'Squat pause']], barfwd: [[null, 'Tirage avec arrêt aux genoux']], bloop: [[null, 'Tirage d\'arraché']],
  bdrop: [[null, 'Arraché en suspension'], [null, 'Développé en position basse de squat']], vbar: [[null, 'Épaulé en suspension'], ['boxjump', 'Saut sur box']], valgus: [[null, 'Squat, élastique autour des genoux'], ['lunge', 'Fentes lentes']], hipfirst: [['squat', 'Squat, descente en 3 s, poitrine haute']],
  ext: [[null, 'Tirage explosif jusqu\'aux orteils']], exth: [['hipthrust', 'Hip thrust']], catch: [['fsquat', 'Squat avant']]};
const exoOf = k => (EXO[k] || []).filter(([id]) => !id || typeof painFor !== 'function' || !painFor(id)).map(x => x[1]);
// Le mot propre à un point précis, quand l'image de l'axe ne le dit pas.
const K_MOT = {sym: 'Équilibre', align: 'Pousse loin', elb: 'Bras courts', arm: 'Grands bras'};
function sw(v) {
  const rows = anRowsOf(v).filter(r => !setOut(r)), imp = r => (typeof VE !== 'undefined' ? VE.anImp(r) : 4);
  // Une mesure d'information (tempo, hauteur de barre, hauteur de saut, tronc selon la souplesse) n'est jamais un « point fort ».
  const info = r => ['tempo', 'hbar', 'fly'].includes(r.k) || (v.kind === 'lift' && r.k === 'trunk');
  const sure = rows.filter(r => rowSure(v, r)), good = sure.filter(r => r.lvl === 'good' && !info(r)).sort((a, b) => imp(b) - imp(a));
  const bad = sure.filter(r => r.lvl === 'bad').sort((a, b) => imp(b) - imp(a)), warn = sure.filter(r => r.lvl === 'warn').sort((a, b) => imp(b) - imp(a));
  const weak = [...bad, ...warn].slice(0, 2);
  const run = v.kind !== 'lift', cue = VE ? VE.anaIntent(run ? 'run' : 'lift', weak, v.an?.coach) : '', top = VE && run ? VE.anaTop('run', weak) : null;
  // En course : un mot (deux au plus), comme dans ses séances. L'explication est écrite dessous, en petit.
  const mot = !run ? '' : v.an?.coach?.cue ? motCut(v.an.coach.cue) : !top ? v.an?.sled ? 'Pousse loin' : 'Relâché' : K_MOT[top.k] || AXE_MOT[top.axe || VE.K_AXE[top.k]] || 'Relâché';
  const exo = [...new Set(weak.flatMap(r => exoOf(r.k)))].slice(0, 3);
  return {good: good.slice(0, 2), weak, cue, mot, exo, unsure: rows.filter(r => !rowSure(v, r))};
}
function doneView(v) {
  const A = v.an || {}, R = A.rel, run = v.kind !== 'lift';
  if (!A || (!A.rows && !A.chrono && !v.bar)) return `${card('', `<p class="t" style="margin:0">Pas encore analysée.</p><div class="btns"><button type="button" class="btn" data-act="vRedo">Analyser</button></div>`)}`;
  if (run && runOld(v) && VP.old !== v.id) return card('', '<p class="small muted" style="margin:0">Mise à jour des chiffres…</p>');
  if (barOld(v) || (run && runOld(v))) return card('Ancienne analyse', `<p class="t" style="margin:0">Faite avec l'ancien calcul, qui ${run ? 'comptait mal les appuis et lisait mal les angles' : 'comptait mal les répétitions et la vitesse de la barre'}. Ses chiffres ne sont pas montrés : ils seraient faux.</p>
    <p class="small muted" style="margin:8px 0 0">${VP.el ? run ? 'La vidéo est sur ce téléphone : refais l\'analyse.' : 'La vidéo est sur ce téléphone : refais l\'analyse (2 à 4 min).' : 'Ouvre cette vidéo sur le téléphone qui l\'a filmée : elle y sera relue toute seule avec le nouveau calcul. Sinon, importe-la de nouveau.'}</p>`, {cls: 'warnc'})
    + `<div class="btns">${VP.el ? '<button type="button" class="btn" data-act="vRedo">Refaire l\'analyse</button>' : ''}<button type="button" class="btn danger" data-act="vDel">Supprimer</button></div>`;
  const TB = [['sum', 'Résumé'], ...(run ? [['imgs', 'Images']] : []), ['detail', run ? 'Appuis' : v.bar?.st?.oly ? 'Phases' : 'Répétitions'], ['more', 'Tout']];
  const tabs = `<div class="seg" role="tablist" style="margin:0 0 12px"><span class="thumb" style="width:calc((100% - 6px)/${TB.length});transform:translateX(${TB.findIndex(x => x[0] === VP.tab) * 100}%)"></span>${TB.map(([k, l]) => `<button type="button" role="tab" data-act="vTab" data-arg="${k}" aria-pressed="${VP.tab === k}" aria-selected="${VP.tab === k}">${l}</button>`).join('')}</div>`;
  let body = '';
  if (VP.tab === 'sum') {
    // Un départ filmé de près : la position « prêt » et la sortie se lisent même si on ne voit pas trois appuis.
    const st0 = run ? startCard(v) : '', few = run && vStepsOf(v).length < 3; body += st0;
    if (st0 && few) body += card('', `<p class="t" style="margin:0">${vStepsOf(v).length ? 'Trop peu d\'appuis visibles' : 'Aucun appui visible'} après la sortie : recule le téléphone, ou place-le plus loin devant, pour voir les premiers pas.</p>`);
    else if (R?.lent) body += card('Course lente', `<p class="t" style="margin:0">${esc(cap(R.why[0]))}. Filme un passage à fond pour avoir tes points forts et faibles.</p>`);
    else if (R && !R.ok) body += card('Vidéo pas assez fiable', `<p class="t" style="margin:0">Aucun point fort ni faible n'est tiré de cette vidéo.</p>
      <p class="lbl">Pourquoi</p><ul class="pts">${R.why.map(x => `<li class="bad">${esc(cap(x))}.</li>`).join('')}</ul>${R.tips.length ? `<p class="lbl">La prochaine fois</p><ul class="pts">${R.tips.map(x => `<li>${esc(cap(x))}.</li>`).join('')}</ul>` : ''}`, {cls: 'alert'});
    if (!(st0 && few)) body += run ? runHero(v) : liftHero(v);
    const s0 = !R || R.ok ? sw(v) : null;
    if (s0 && !s0.good.length && !s0.weak.length) {
      // Rien de sûr : on ne dit rien de faux, on dit comment refilmer.
      const tips = run ? [vCap(v) < 120 ? 'Filme en ralenti, 240 images/s : un appui dure 0,1 s.' : '', v.an?.view?.q === 'biais' ? 'Mets-toi bien de côté, face au couloir, à 8–12 m : de biais, les angles sont faux.' : '', 'Téléphone posé, pas tenu à la main, et 2 plots à 10 m d\'écart dans l\'image.']
        : ['Filme de côté, à 3–4 m, téléphone posé à hauteur de hanche.', 'Le disque entier dans l\'image, du début à la fin de la série.'];
      body += card('Rien de sûr sur cette vidéo', `<p class="t" style="margin:0">Les mesures sont trop imprécises pour juger ce qui est fort ou faible : l'appli ne te dit rien de faux.</p><p class="lbl">Pour la prochaine vidéo</p><ul class="pts">${tips.filter(Boolean).map(x => `<li>${esc(x)}</li>`).join('')}</ul>`, {cls: 'warnc'});
    } else if (s0) {
      const s = s0;
      body += `<div class="two">${card('Points forts' + iB(run ? 'angles' : 'reps'), s.good.length ? `<ul class="pts">${(run ? s.good.map(r => dfLi(v, r)) : s.good.map(r => `<li class="ok"><b>${esc(r.n)}</b> · ${esc(r.txt.split(' · ')[0])}<br><span class="small muted">repère : ${esc(r.ref)}</span></li>`)).join('')}</ul>` : '<p class="small muted" style="margin:0">Pas de point fort sûr sur cette vidéo.</p>')}
        ${card('Points faibles', s.weak.length ? `<ul class="pts">${(run ? s.weak.map(r => dfLi(v, r)) : s.weak.map(r => `<li class="${r.lvl === 'bad' ? 'bad' : 'fix'}"><b>${esc(r.n)}</b> · ${esc(r.txt.split(' · ')[0])}<br><span class="small muted">repère : ${esc(r.ref)}</span></li>`)).join('')}</ul>` : '<p class="small muted" style="margin:0">Pas de point faible sûr : garde ça.</p>')}</div>`;
      body += card(s.mot ? 'Ton mot' : 'La consigne', `<p class="big" style="margin:0">« ${esc(s.mot || s.cue || 'Garde ça')} »</p><p class="small muted" style="margin:6px 0 0">${s.mot ? esc(cap(s.cue.toLowerCase().startsWith(s.mot.toLowerCase()) ? s.cue.slice(s.mot.length).replace(/^[\s,:.]+/, '') || 'Une seule chose à garder en tête' : s.cue)) + '.' : 'Une seule, pour ta prochaine séance.'}</p>
        ${s.exo.length ? `<p class="lbl">À mettre dans ta prochaine séance</p><ul class="pts">${s.exo.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}`, {cls: 'acc'});
      if (s.unsure.length) body += `<p class="tiny dim" style="margin:0 4px 12px">À confirmer (pas assez précis sur cette vidéo, donc ni fort ni faible) : ${esc(s.unsure.map(r => r.n.toLowerCase()).join(', '))}.</p>`;
    }
    if (run && !few) body += card('Phase', phRow(v, 'vPhD'));
    body += cmpCard(v);
    if (run) body += refCard(v);
  } else if (VP.tab === 'imgs') body += imgsView(v);
  else if (VP.tab === 'detail') body += run ? stepsView(v) : v.bar?.st?.oly ? olyView(v) : repsView(v);
  else body += allView(v);
  return dfCard(v) + tabs + body + `<div class="btns"><button type="button" class="btn ghost" data-act="vRedo">Refaire l'analyse</button><button type="button" class="btn danger" data-act="vDel">Supprimer</button></div>`;
}
ACT.vTab = el => { if (VP.tab === el.dataset.arg) return; VP.tab = el.dataset.arg; hap('tick'); if (VP.tab === 'imgs') keySel(); else if (VX.angA) { VX.ang = VX.angA = false; } vidRe(); vidDraw(); if (VP.tab === 'imgs') vTop(); };
const msTxt = x => Number.isFinite(x) ? Math.round(x * 1000) + ' ms' : '–';
// v252 : la force au plus fort de l'appui, d'après le temps au sol et le temps en l'air (modèle de Morin, 2005). Seulement avec un contact mesuré juste.
function forceTx(v, ok) { const S = (v.an?.steps || []).filter(x => x.ct > .06 && x.air > .03); if (!ok || S.length < 3) return ''; const q = Math.PI / 2 * (S.reduce((a, x) => a + x.air / x.ct, 0) / S.length + 1); return q > 2 && q < 6 ? `<p class="t" style="margin:12px 0 0">À chaque appui, tu pousses <b>${fx(q, 1)} fois ton poids</b>.</p>` : ''; }
function runHero(v) {
  const C = v.an?.chrono, K = v.an?.key || {}, prec = ctMs(v), ctSure = prec <= 10, biais = v.an?.view?.q === 'biais', ctP = v.an?.fine ? prec : Math.max(Math.round((C?.ct?.sd || 0) * 1000), prec);   // mesure fine : la même précision que dans « Tout »
  if (v.an?.read < .6) return ''; // appuis mal lus : aucun chiffre à montrer
  if (C && !C.err && (C.still || !(C.top || C.avg))) return card('', `<p class="small muted" style="margin:0">Fréquence${iB('freq')}</p><p class="huge" style="margin:2px 0 0">${C.rate ? fx(C.rate, 2) : '–'}<span class="mid muted"> pas/s</span></p>
      <div class="st3" style="margin-top:12px">${C.ct && ctSure ? stat(Math.round(C.ct.m * 1000), 'ms', 'contact ± ' + ctP) : ''}${C.air != null && ctSure ? stat(Math.round(C.air * 1000), 'ms', 'vol') : ''}${stat((C.steps || []).length, '', 'appuis')}</div>
      <p class="tiny dim" style="margin:8px 0 0">${ctSure ? 'contact ' + rel(true) : 'contact au sol : ' + CT_NO}${iB(ctSure ? 'ct' : 'ct30')}</p>${C.still ? `<p class="small muted" style="margin:10px 0 0">Vitesse et longueur de pas : pas mesurées. ${biais ? 'La course vient vers le téléphone, ou il tourne pour suivre.' : 'Tu restes à la même place dans l\'image : tapis, ou téléphone qui suit.'}</p>` : ''}`);
  if (C && !C.err) {
    const spSure = !!C.cal || !biais;
    const top = v.an?.rel?.lent ? null : C.top, avg = C.avg || C.top, cal = C.cal, last = C.splits?.length >= 2 ? C.splits.at(-1) : null;
    return card('', `<div class="hstack" style="align-items:flex-end"><div class="grow"><p class="small muted" style="margin:0">${top ? 'Vitesse max' : v.an?.sled ? 'Vitesse de poussée' : 'Vitesse sur le passage'}${iB(cal ? 'vitP' : 'vit')}</p>
        <p class="huge" style="margin:2px 0 0">${fx((top || avg).v, 2)}<span class="mid muted"> m/s</span></p><p class="small muted" style="margin:2px 0 0">${fx((top || avg).v * 3.6, 1)} km/h${top ? (cal && top.at >= 0 ? ' · à ' + fx(top.at, 1) + ' m du 1er plot' : '') : avg ? ' · ' + fx(avg.over, 1) + ' m en ' + fx(avg.t, 2) + ' s' : ''}</p></div>
        ${last && cal ? `<div class="right"><p class="small muted" style="margin:0">${fx(last.d, 0)} m</p><p class="big" style="margin:0">${fx(last.t, 2)} s</p></div>` : ''}</div>
      <div class="st3" style="margin-top:12px">${C.rate ? stat(fx(C.rate, 2), 'pas/s', 'fréquence') : K.fq ? stat(fx(K.fq, 2), 'pas/s', 'fréquence') : ''}${C.ct && ctSure ? stat(Math.round(C.ct.m * 1000), 'ms', 'contact ± ' + ctP) : ''}${C.len ? stat(fx(C.len.m, 2), 'm', 'pas moyen') : ''}</div>${forceTx(v, ctSure)}
      <p class="tiny dim" style="margin:8px 0 0">vitesse et pas ${rel(spSure)}${cal ? ' (plots)' : biais ? ' (filmé de biais : la vitesse paraît plus faible qu\'elle n\'est)' : ' (échelle : ta taille, ± 5 %)'}${C.est ? ` · plots à environ ${fx(C.est, 1)} m` : ''} · ${ctSure ? 'contact ' + rel(true) : 'contact au sol : ' + CT_NO}${iB(ctSure ? 'ct' : 'ct30')}</p>`);
  }
  return card('', `<div class="st3">${stat(K.spd ? fx(K.spd, 2) : '–', 'm/s', 'vitesse')}${stat(K.fq ? fx(K.fq, 2) : '–', 'pas/s', 'fréquence')}${ctSure && K.ct ? stat(Math.round(K.ct * 1000), 'ms', 'contact') : ''}</div>
    <p class="tiny dim" style="margin:8px 0 0">${ctSure ? 'contact ' + rel(true) : 'contact au sol : ' + CT_NO}${iB(ctSure ? 'ct' : 'ct30')}${C?.err ? ' · ' + esc(C.err) : ''}</p>`);
}
function liftHero(v) {
  const s = v.bar?.st; if (!s) return card('', `<p class="t" style="margin:0">${v.ex === 'jump' ? 'Saut : le corps seulement.' : 'La barre n\'a pas été suivie.'}</p>`);
  const cm = x => Math.round(x * 100), rm = rmOf(v.ex === 'frontsquat' ? 'fsquat' : v.ex), pc = rm && +v.kg ? Math.round(+v.kg / rm.kg * 100) : null;
  if (s.oly) return card('', `<div class="st3">${stat(fx(s.vmax, 2), 'm/s', 'vitesse max')}${stat(cm(s.h), 'cm', 'hauteur')}${s.drop ? stat(cm(s.drop), 'cm', 'chute sous la barre') : stat(cm(s.loop || 0), 'cm', 'courbe')}</div>
    <p class="tiny dim" style="margin:8px 0 0">${+v.kg ? kgTxt(+v.kg) + ' kg' + (pc ? ' · ' + pc + ' % de ton max' : '') + ' · ' : ''}disque suivi ${rel((v.bar.sure ?? 1) >= .8)}${iB('barre')}${v.bar.face ? ' · filmé de biais : vitesses à ± 10 %' : ` · ${Math.round((v.bar.sure ?? 1) * 100)} % des images`}</p>`);
  const hard = stick(v);
  return card('', `<div class="st3">${stat(s.reps.length, '', plural(s.reps.length, 'répétition'))}${stat(fx(s.vbest || s.vmax, 2), 'm/s', 'vitesse moyenne (meilleure)')}${s.loss != null ? stat(Math.round(s.loss * 100), '%', 'perte de vitesse') : stat(cm(s.range), 'cm', 'écart avant-arrière')}</div>
    ${hard ? `<p class="small" style="margin:10px 0 0">Point dur : ${hard.cm} cm au-dessus du bas (${hard.pct} % de la montée), la barre tombe à ${hard.v} m/s.</p>` : ''}
    ${s.loss != null && s.loss >= .2 ? `<p class="small bad" style="margin:6px 0 0">Plus de 20 % de perte : la série aurait pu s'arrêter avant.</p>` : ''}
    <p class="tiny dim" style="margin:8px 0 0">${+v.kg ? kgTxt(+v.kg) + ' kg' + (pc ? ' · ' + pc + ' % de ton max' : '') + ' · ' : ''}disque suivi ${rel((v.bar.sure ?? 1) >= .8)}${iB('barre')}${v.bar.face ? ' · filmé de biais : vitesses à ± 10 %' : ` · ${Math.round((v.bar.sure ?? 1) * 100)} % des images`}</p>`);
}
// Le point dur : après la 1re poussée (1re vitesse max), le creux de vitesse avant que la barre reparte (courbe lissée, sur la répétition la plus lente).
function stick(v) {
  const K = VP.K, s = v.bar?.st; if (!K || !s?.reps?.length || s.oly) return null;
  const V = K.vs || K.vy, r = s.reps.reduce((a, b) => b.vm < a.vm ? b : a), a = r.a, b = r.b; if (b - a < 8) return null;
  let p1 = -1, m = -1, again = false;
  for (let i = a + 1; i < b; i++) {
    if (p1 < 0) { if (V[i] > .05 && V[i] >= V[i - 1] && V[i] >= V[i + 1]) p1 = i; continue; }
    if (m < 0 || V[i] < V[m]) m = i;
    if (V[i] > V[m] + .05) { again = true; break; }
  }
  if (p1 < 0 || m < 0 || !again || V[p1] - V[m] < .04) return null;
  const pct = Math.round((K.Y[m] - K.Y[a]) / Math.max(.01, K.Y[b] - K.Y[a]) * 100);
  return pct > 5 && pct < 90 ? {pct, cm: Math.round((K.Y[m] - K.Y[a]) * 100), v: fx(Math.max(0, V[m]), 2)} : null;
}
function stepsView(v) {
  const C = v.an?.chrono, S2 = C?.steps || v.an?.steps || [];
  if (!S2.length) return card('', '<p class="t" style="margin:0">Aucun appui trouvé : filme plus près, ou au ralenti.</p>');
  const ln = S2.some(x => Number.isFinite(x.len)), ok = ctOk(v);   // sans ralenti : ni contact ni vol, ce serait deviné
  return (v.an?.read < .6 ? card('Appuis mal lus', '<p class="t" style="margin:0">Ces temps ne sont pas fiables : les pieds sont coupés, cachés ou trop flous.</p>', {cls: 'warnc'}) : '') + card('Les appuis', `<table class="tbl"><tr><th>#</th><th>Pied</th>${ok ? '<th class="n">Contact</th><th class="n">Vol</th>' : ''}${ln ? '<th class="n">Pas</th>' : ''}</tr>
    ${(S2.length > 16 && !VP.allSt ? S2.slice(0, 12) : S2).map((x, i) => `<tr data-act="vSeek" data-arg="${x.t}" style="cursor:pointer"><td>${i + 1}</td><td>${x.s === 'G' ? 'gauche' : 'droit'}</td>${ok ? `<td class="n">${msTxt(x.ct)}</td><td class="n">${msTxt(x.air ?? x.fl)}</td>` : ''}${ln ? `<td class="n">${Number.isFinite(x.len) ? fx(x.len, 2) + ' m' : '–'}</td>` : ''}</tr>`).join('')}</table>
    <p class="tiny dim" style="margin:8px 0 0">Touche une ligne pour voir l'appui sur la vidéo.${ok ? '' : ' Contact au sol : ' + CT_NO + '.'}</p>${S2.length > 16 ? `<div class="btns"><button type="button" class="btn ghost sm" data-act="vAllSt">${VP.allSt ? 'Montrer moins' : `Voir les ${S2.length} appuis`}</button></div>` : ''}`) + sideCard(v);
}
ACT.vAllSt = () => { VP.allSt = !VP.allSt; hap('tick'); vidRe(); };
ACT.vSeek = el => { const e = VP.el; if (!e) return; e.pause(); hap('tick'); vGo(+el.dataset.arg * vSl(VP.cur)); vTop(); };
// Haltérophilie : un essai = un mouvement, lu phase par phase (pas des « répétitions » : se relever après la réception n'en est pas une).
function olyView(v) {
  const s = v.bar.st, K = VP.K, cm = x => Math.round(x * 100), sn = v.ex === 'snatch', jk = v.ex === 'jerk', hb = (D.profile?.height || 0) / 100;
  const at = i => K && Number.isFinite(i) && K.t[i] != null ? K.t[i] * (+v.bar.slow || 1) : null, cat = (v.an?.rows || []).find(r => r && r.k === 'catch');
  const L = [
    ['Tirage', `${fx(s.tv, 2)} s du décollage à la vitesse max`, at(s.off)],
    ['Vitesse max', `${fx(s.vmax, 2)} m/s (repère : ${sn ? '1,8 à 2,1' : jk ? '1,5 à 1,9' : '1,45 à 1,8'})`, null],
    ['Vitesse moyenne', `${fx(s.vmean, 2)} m/s du décollage au plus haut`, null],
    ['Hauteur max', `${cm(s.h)} cm${hb > 1.2 ? ` · ${Math.round(s.h / hb * 100)} % de ta taille` : ''}`, at(s.top)],
    ...(jk ? [] : [['Passage sous la barre', s.drop ? `${cm(s.drop)} cm de chute (repère : ${sn ? '15' : '18'} cm ou moins)` : 'la barre ne redescend pas avant la réception', at(s.ct)]]),
    ...(cat ? [['Réception', cat.txt + (rowSure(v, cat) ? '' : ' (à confirmer)'), at(s.ct)]] : []),
    ...(s.facing ? [['Trajet de la barre', `${cm(s.back)} cm de recul vers toi · ${cm(s.fwd)} cm devant la ligne de départ`, null]] : [['Trajet de la barre', `courbe de ${cm(s.loop || 0)} cm d'avant en arrière`, null]])];
  const curve = K ? (() => { const pad = Math.round(.6 / K.dt), a = Math.max(s.s, s.off - pad), b = Math.min(s.e, s.ct + pad), V = K.vs || K.vy, pts = [];
    for (let i = a; i <= b; i += Math.max(1, Math.round((b - a) / 90))) pts.push({k: K.t[i] * (+v.bar.slow || 1), v: V[i]});
    return `<p class="small muted" style="margin:12px 0 4px">Vitesse de la barre (m/s) : sous le 0, elle descend ; au-dessus, elle monte</p>` + lineChart(pts, {h: 110, c: 'var(--T)', fmt: x => fx(x, 2), xfmt: x => fx(x, 1) + ' s', label: 'Vitesse de la barre', zero: true}); })() : '';
  return card('Les phases', `<table class="tbl">${L.map(([n, t, sk]) => `<tr${sk != null ? ` data-act="vSeek" data-arg="${sk}" style="cursor:pointer"` : ''}><td><b>${n}</b></td><td>${esc(t)}</td></tr>`).join('')}</table>${curve}
    <p class="tiny dim" style="margin:8px 0 0">Disque suivi ${rel((v.bar.sure ?? 1) >= .8)}. Touche une phase pour la voir sur la vidéo.${s.segs?.length > 1 ? ` ${s.segs.length} essais sur la vidéo : celui-ci est le n° ${s.sel + 1}.` : ''}</p>`);
}
function repsView(v) {
  const s = v.bar?.st; if (!s?.reps?.length) return card('', '<p class="t" style="margin:0">Pas de répétition trouvée.</p>');
  const best = Math.max(...s.reps.map(r => r.vm));
  const curve = VP.K ? (() => { const K = VP.K, pad = Math.round(.5 / K.dt), R0 = s.reps[0], R1 = s.reps.at(-1), a = Math.max(s.s, (R0.d ?? R0.a) - pad), b = Math.min(s.e, R1.b + pad), pts = [];
    // Pour l'œil seulement : une moyenne glissante de plus (± 0,1 s), les chiffres du tableau ne changent pas.
    const V = K.vs || K.vy, hw = Math.max(1, Math.round(.1 / K.dt)), mv = i => { let t = 0, c = 0; for (let j = Math.max(0, i - hw); j <= Math.min(V.length - 1, i + hw); j++) { t += V[j]; c++; } return t / c; };
    for (let i = a; i <= b; i += Math.max(1, Math.round((b - a) / 90))) pts.push({k: K.t[i] * (+v.bar.slow || 1), v: mv(i)});
    return `<p class="small muted" style="margin:12px 0 4px">Vitesse de la barre (m/s) : sous le 0, elle descend ; au-dessus, elle monte</p>` + lineChart(pts, {h: 110, c: 'var(--T)', fmt: x => fx(x, 2), xfmt: x => fx(x, 1) + ' s', label: 'Vitesse de la barre', zero: true}); })() : '';
  const str = !s.oly && s.reps[0].as != null;
  return card('Répétitions', `<table class="tbl"><tr><th>#</th><th class="n">Moyenne</th><th class="n">${str ? 'Durée' : 'Max'}</th><th class="n">Montée</th><th class="n">Perte</th></tr>
    ${s.reps.map((r, i) => `<tr${str ? ` data-act="vSeek" data-arg="${r.t0}" style="cursor:pointer"` : ''}><td>${i + 1}</td><td class="n">${fx(r.vm, 2)} m/s</td><td class="n">${str ? fx(r.as, 1) + ' s' : fx(r.vp, 2)}</td><td class="n">${Math.round(r.h * 100)} cm</td><td class="n ${best > 0 && (best - r.vm) / best >= .2 ? 'bad' : ''}">${best > 0 && s.reps.length > 1 ? Math.round((best - r.vm) / best * 100) + ' %' : '–'}</td></tr>`).join('')}</table>${curve}
    <p class="tiny dim" style="margin:8px 0 0">${s.oly ? 'Vitesse moyenne de la montée utile' : 'Vitesse moyenne de toute la montée, du bas jusqu\'en haut'}, comme un capteur de barre ${rel((v.bar.sure ?? 1) >= .8)}.${str ? ' Touche une ligne pour la revoir.' : ''} Arrêt conseillé à 20 % de perte (Pareja-Blanco 2017).</p>`);
}
function allView(v) {
  const rows = anRowsOf(v), dot = l => `<span class="vdot ${l === 'good' ? '' : l === 'none' ? 'none' : l === 'warn' ? 'light' : 'flash'}" style="margin-top:6px"></span>`;
  return card('Tout le détail', rows.length ? `<div class="pf">${rows.map(r => `<div class="pt">${dot(r.lvl)}<div class="grow"><b>${esc(r.n)}</b> ${rel(rowSure(v, r))}<p class="small" style="margin:2px 0 0">${esc(r.txt)}</p><p class="tiny dim" style="margin:2px 0 0">Repère : ${esc(r.ref)}</p></div></div>`).join('')}</div>` : empty('Pas de mesure.')) + moreCards(v);
}
// Comparé à ta vidéo d'avant du même type : tu vois si ça progresse.
function cmpCard(v) {
  const prev = vlist().filter(x => x.id !== v.id && x.kind === v.kind && (v.kind !== 'lift' ? vPh(x) === vPh(v) : x.ex === v.ex && !barOld(x)) && (x.taken || 0) < (v.taken || Infinity) && (x.an || x.bar) && (v.kind === 'lift' || (runOk(x) && runOld(x) === runOld(v)))).sort((a, b) => (b.taken || 0) - (a.taken || 0))[0];
  if (!prev || (v.kind !== 'lift' && !runOk(v))) return ''; // sans 3 appuis : ni vitesse ni contact à comparer
  const L = [];
  const add = (n, a, b, u, d, hi = true, sure = true, mg = 0) => { if (!Number.isFinite(a) || !Number.isFinite(b)) return; const df = a - b, good = hi ? df > 0 : df < 0; L.push(`<tr><td>${n}${sure ? '' : ' ' + rel(false)}</td><td class="n">${fx(b, d)}${u}</td><td class="n">${fx(a, d)}${u}</td><td class="n ${Math.abs(df) < Math.max(mg, Math.pow(10, -d)) ? 'dim' : good ? 'ok' : 'bad'}">${df > 0 ? '+' : df < 0 ? '−' : ''}${fx(Math.abs(df), d)}</td></tr>`); };
  if (v.kind === 'lift') { const s = v.bar?.st, p = prev.bar?.st; if (s && p) { add('Vitesse', s.oly ? s.vmax : s.vbest, p.oly ? p.vmax : p.vbest, '', 2); if (+v.kg && +prev.kg) add('Charge', +v.kg, +prev.kg, ' kg', 1); } }
  // Vitesse à l'échelle de la taille : ± 5 % ; avec les plots : ± 1 %. Fréquence : une image sur toute la course. Contact : une image.
  else { const pr = ctMs, a = v.an?.key || {}, b = prev.an?.key || {}, p = Math.max(pr(v), pr(prev)), sv = vSpeed(v), fm = x => (x.an?.key?.fq || 4) ** 2 * pr(x) / 1000 / Math.max(1, vStepsOf(x).length - 1); add('Vitesse', sv, vSpeed(prev), '', 2, true, spdSure(v) && spdSure(prev), (v.an?.chrono?.cal && prev.an?.chrono?.cal ? .01 : .05) * sv); add('Fréquence', a.fq, b.fq, '', 2, true, true, fm(v) + fm(prev)); if (p <= 10) add('Contact', a.ct * 1000, b.ct * 1000, ' ms', 0, false, true, p); }
  return L.length ? card('Par rapport à ta vidéo du ' + fmtDM(prev.d), `<table class="tbl"><tr><th></th><th class="n">avant</th><th class="n">là</th><th class="n">écart</th></tr>${L.join('')}</table>${L.some(x => x.includes('n dim')) ? '<p class="tiny dim" style="margin:8px 0 0">Écart sans couleur : plus petit que la précision de la mesure.</p>' : ''}${vRun(v) && VP.el && kitNow() && cmpList(v).some(x => x.id === prev.id) ? `<div class="btns"><button type="button" class="btn ghost sm" data-act="vCmpP" data-arg="${prev.id}">${vi('cmp')}Comparer les images</button></div>` : ''}`) : '';
}
ACT.vCmpP = el => cmpOpen(el.dataset.arg);
// Les repères de la phase filmée (skill coach-sprint, biomecanique.md) : départ, accélération ou vitesse max.
function refCard(v) {
  const A = v.an || {}, ph = A.ph, K = A.key || {}, C = A.chrono, row = k => (A.rows || []).find(r => r?.k === k); if (vStepsOf(v).length < 2 || v.an?.read < .6 || v.an?.rel?.lent) return ''; // rien à mettre en face des repères
  const me = k => { const r = row(k); return k === 'ct' && !ctOk(v) ? CT_NO : r ? esc(r.txt.split(' · ')[0]) + (rowSure(v, r) ? '' : ' ' + rel(false)) : '–'; };
  const T = (head, L, src) => `<table class="tbl wr${head.length > 3 ? ' t4' : ''}"><tr>${head.map((h, i) => `<th${i ? ' class="n"' : ''}>${h}</th>`).join('')}</tr>${L.map(r => `<tr>${r.map((c, i) => `<td${i ? ' class="n"' : ''}>${i ? c.replace(/\d+(?:,\d+)?–\d+(?:,\d+)?(?: ?(?:m|s|\/s))?/g, x => `<span class="nw">${x}</span>`) : c}</td>`).join('')}</tr>`).join('')}</table><p class="tiny dim" style="margin:8px 0 0">${src}</p>`;
  const sure = ctMs(v) <= 10, ct1 = A.steps?.[0]?.ct, ct2 = A.steps?.[1]?.ct, tr4 = A.steps?.[3]?.trunk;
  if (ph === 'depart') return card('Les repères, au départ', T(['', 'repère', 'toi'], [
    ['Contact au 1er appui', '0,17–0,20 s (meilleurs)<br>0,19–0,23 s (national)', !sure ? CT_NO : Number.isFinite(ct1) ? fx(ct1, 2) + ' s' + (!(ct1 < .9 * ct2) ? '' : ' ' + rel(false)) : '–'],
    ['Tronc au 1er appui', '40 à 50°', me('trunk1')],
    ['Tronc au 4e appui', '30 à 40°', Number.isFinite(tr4) ? fx(tr4) + '°' + (A.view?.q === 'biais' ? ' ' + rel(false) : '') : '–'],
    ['Pied au 1er appui', 'sous ou derrière la hanche', me('td')]], 'Bissas 2021 · Nagahara 2014 · Bezodis 2017'));
  if (ph === 'acc') return card('Les repères, en accélération', T(['', 'repère', 'toi'], [
    ['Contact', 'de 0,20 s au 1er appui à 0,12 s vers 20 m', me('ct')],
    ['Tronc', 'se redresse de 2 à 4° par appui, pas d\'un coup', me('rise')],
    ['Pied', 'sous la hanche, puis juste devant vers les appuis 6 à 10', me('td')],
    ['Fréquence', 'monte jusqu\'au 7e–10e appui, puis stable', me('fq')]], 'Nagahara 2014 et 2018 · von Lieres und Wilkau 2020'));
  if (ph !== 'vmax') return '';
  const f = C?.rate || K.fq, l = C?.len?.m || K.len, td = row('td');
  return card('Les repères, à vitesse max', T(['', 'meilleurs', 'national', 'toi'], [
    ['Contact', '0,08–0,10 s', '0,10–0,11 s', !sure ? CT_NO : K.ct ? fx(K.ct, 2) + ' s' : '–'],
    ['Fréquence', '4,5–5,0 /s', '4,3–4,7 /s', f ? fx(f, 2) : '–'],
    ['Pas', '2,4–2,7 m', '2,2–2,4 m', l ? fx(l, 2) + ' m' : '–'],
    ['Pied devant la hanche', '0,25–0,35 m', '0,30–0,38 m', td && Number.isFinite(+td.v) ? fx(td.v * .49 * (D.profile?.height || 177) / 100, 2) + ' m' + (rowSure(v, td) ? '' : ' ' + rel(false)) : td ? me('td') : '–']], 'Haugen 2019 · Mann 2011 · Hunter 2004 · ta jambe ≈ 49 % de ta taille'));
}

// Supprimer : un toucher (« Annuler » la remet), puis la vidéo, son image et ses points partent du téléphone et de la liste.
ACT.vDel = async el => {
  const v = VP.cur; if (!v) return; clearTimeout(noteT); closePane(); await vidDel(v.id);
};
/* v274, ses mots : « j'arrive pas à supprimer les vidéos ». Il fallait toucher deux fois la croix en 4 s, et la page qui se redessinait oubliait le premier toucher.
   Un seul toucher : elle part tout de suite. « Annuler » la remet pendant 7 s ; ses fichiers ne s'effacent qu'après. Son numéro reste noté (app.vDel) :
   ni une analyse en cours, ni un autre appareil ne peut la faire revenir. */
let UND = null;
const vShow = () => { renderMod(true); if (P.stack.length) paneRender(); };
async function vPurge(id, src) { const E = await veLoad(); for (const k of ['', 't:', 't2:', 'p:', 'b:', 'c:']) await E.vdbDel(k + id); if (src && !vlist().some(x => x.src === src)) await E.vdbDel(src); }
const vTomb = (add, rm) => { const T = {...(D.app?.vDel || {})}; for (const i of add || []) T[i] = Date.now(); for (const i of rm || []) delete T[i]; return Object.fromEntries(Object.entries(T).sort((a, b) => b[1] - a[1]).slice(0, 300)); };
async function vidDel(id) {
  const v = vlist().find(x => x.id === id); if (!v) { vShow(); return; } globalThis.vsOutQ?.(id); if (globalThis.VS) VS.mos = VS.mos.filter(m => m.v.id !== id);
  (globalThis.VDEL ||= []).push(id); vsOutSet([...vsOutL().filter(x => x.id !== id), {id, src: v.src}]);
  const w = dbSet('settings/app', {...D.app, vDel: vTomb([id]), videos: (D.app.videos || []).filter(x => x.id !== id)}); vShow(); hap('tap'); undBar(v);
  if (await w === false) { undDrop([v]); await undBack([v]); }
}
async function undBack(L) { const I = L.map(v => v.id); VDEL = VDEL.filter(i => !I.includes(i)); vsOutSet(vsOutL().filter(x => !I.includes(x.id))); const w = dbSet('settings/app', {...D.app, vDel: vTomb(null, I), videos: [...L, ...(D.app.videos || []).filter(x => !I.includes(x.id))]}); vShow(); await w; }
function undDrop(L) { if (!UND) return; UND.L = UND.L.filter(v => !L.includes(v)); if (!UND.L.length) undEnd(); }
function undEnd() { const u = UND; if (!u) return; UND = null; clearTimeout(u.t); u.el.classList.remove('on'); setTimeout(() => u.el.remove(), 250); VDEL = VDEL.filter(i => !u.L.some(v => v.id === i)); globalThis.vsSweep?.(); }
function undBar(v) {
  if (!UND) { const el = document.createElement('div'); el.className = 'vundo'; el.setAttribute('role', 'status'); el.innerHTML = '<span></span><button type="button">Annuler</button>'; document.body.append(el); UND = {el, L: []}; requestAnimationFrame(() => el.classList.add('on'));
    el.lastChild.addEventListener('click', e => { e.stopPropagation(); const L = UND?.L || []; if (!UND) return; UND.L = []; undEnd(); undBack(L); }); }
  UND.L.push(v); const n = UND.L.length; UND.el.firstChild.textContent = n > 1 ? `${n} vidéos supprimées` : 'Vidéo supprimée'; clearTimeout(UND.t); UND.t = setTimeout(undEnd, 7000);
}
/* v274 : jamais deux fois le même passage. « au millimètre près […] si tu colles ces deux vidéos ensemble, c'est exactement les mêmes ».
   Même fichier : reconnu avant de le ranger. Même passage dans deux fichiers : filmé au même moment, et le corps au même endroit de l'image à chaque appui.
   Deux départs qui se ressemblent ne sont jamais pris pour des doubles : ils n'ont pas eu lieu au même moment. */
async function vFp(b) { const n = b.size, k = 65536, B = await new Blob([b.slice(0, k), b.slice(Math.max(0, (n >> 1) - k / 2), (n >> 1) + k / 2), b.slice(Math.max(0, n - k))]).arrayBuffer(); let h = 2166136261, g = 5381; for (const x of new Uint8Array(B)) { h = Math.imul(h ^ x, 16777619); g = (Math.imul(g, 33) + x) | 0; } return `${n}.${h >>> 0}.${g >>> 0}`; }
// La vidéo déjà rangée qui vient du même fichier. long : on cherche parmi les vidéos de toute une séance (rend le fichier partagé).
async function vTwin(f, kind, long) {
  const E = await veLoad(), seen = new Set(); let fp = null;
  for (const v of vlist()) { if ((v.kind === 'lift') !== (kind === 'lift') || !!v.src !== !!long) continue; const k = v.src || v.id; if (seen.has(k)) continue; seen.add(k); const b = await E.vdbGet(k).catch(() => null); if (!b?.size || b.size !== f.size) continue; if (await vFp(b) === (fp ||= await vFp(f))) return v; } return null;
}
const vT0 = v => (+v.taken || 0) - (v.src && v.clip ? v.clip[0] / vSl(v) * 1000 : 0);
function vSame(a, b) {
  if (a.id === b.id || a.kind === 'lift' || b.kind === 'lift') return false; const near = (x, y, e) => Math.abs(x - y) <= e, sl = vSl(a);
  if (a.src && a.src === b.src) return !!a.clip && !!b.clip && Math.min(a.clip[1], b.clip[1]) - Math.max(a.clip[0], b.clip[0]) > .6 * Math.min(a.clip[1] - a.clip[0], b.clip[1] - b.clip[0]);
  const A = vStepsOf(a).map(x => x.t), B = vStepsOf(b).map(x => x.t), ok = a.meta?.date === 'video' && b.meta?.date === 'video'; if (Math.min(A.length, B.length) < 3) return ok && a.taken === b.taken && !!a.seg && !!b.seg && sl === vSl(b) && near(a.seg[0], b.seg[0], .1) && near(a.seg[1], b.seg[1], .1);
  // Mêmes appuis, au même instant de la journée.
  if (ok && near(vT0(a), vT0(b), 1500)) { const n = A.filter(t => B.some(u => near(t, u, .03))).length; if (n >= 3 && n >= .7 * Math.min(A.length, B.length)) return true; }
  // Un morceau recoupé du même film : décalé dans le temps, mais le corps est au même endroit de l'image à chaque appui.
  const X = a.tr, Y = b.tr; if (!X?.length || !Y?.length || ok && !near(+a.taken, +b.taken, 60000)) return false; const ed = ok ? .012 : .005, et = ok ? .03 : .014, need = ok ? 3 : 4;
  for (const p of X) for (const q of Y) { const d = q[0] - p[0]; let n = 0; for (const x of X) if (Y.some(y => near(y[0] - x[0], d, et) && near(x[1], y[1], ed) && near(x[2], y[2], ed))) n++; if (n >= need && n >= .7 * Math.min(X.length, Y.length)) return true; } return false;
}
const vSameIn = v => vlist().find(x => x.an && vSame(v, x)) || null;
// Ce qui sert à la reconnaître plus tard (où est la hanche à chaque appui), et les mètres qu'on voit.
function vMark(v, P) {
  if (!vRun(v) || !v.an || !P) return v; try { const K = bodyKit(v, P); if (!K) return v; const r = x => +x.toFixed(4), L = keySteps(v, K).slice(0, 12).map(x => { const h = K.hip(x.f); return [+x.t.toFixed(3), r(h[0] / P.W), r(h[1] / P.H)]; }), X = K.I.map(i => K.hip(i)[0]).sort((a, b) => a - b), d = (X[Math.floor(.98 * (X.length - 1))] - X[Math.ceil(.02 * (X.length - 1))]) / K.leg * .49 * (D.profile?.height || 177) / 100;
    return {...v, tr: L, tk: 1, ...((v.an.view?.drift ?? 0) < .05 && d > 2 && d < 60 ? {dm: +d.toFixed(1)} : {})}; } catch (e) { return v; }
}
// Une fois par ouverture de la page : les repères manquants, la sortie des blocs relue, puis les doubles retirés. Garde celle qui a son film ici, validée ou notée.
let TIDY = 0;
async function vTidy() {
  if (TIDY || globalThis.VS?.on || !Array.isArray(D.app?.videos)) return; TIDY = 1;
  try { const E = await veLoad(), U = {}, idle = () => new Promise(ok => window.requestIdleCallback ? requestIdleCallback(ok, {timeout: 800}) : setTimeout(ok, 60));
    for (const v of vlist()) { if (!vRun(v) || !v.an || v.tk || VP.cur?.id === v.id && VP.S) continue; await idle(); const P = await E.vdbGet('p:' + v.id); if (!P) continue; const y = v.an.go?.s != null && !runOld(v) ? runCalc(E, v, P) : null, w = vMark(y || v, P); U[v.id] = {w, at: v.an.at}; if (globalThis.VS?.on) break; }
    const R = {}, here = {}; for (const v of vlist()) if (vRun(v)) here[v.id] = !!await E.vdbGet(v.id).catch(() => null);
    const cur = x => { const u = U[x.id]; return u && x.an && u.at === x.an.at ? {...x, an: u.w.an, tr: u.w.tr, tk: u.w.tk, ...(u.w.dm ? {dm: u.w.dm} : {})} : x; }, L = vlist().map(cur), sc = v => (here[v.id] ? 100 : 0) + (v.vu ? 20 : 0) + (v.note ? 8 : 0) + (v.coach ? 8 : 0) + (v.cal && !v.cal.est ? 4 : 0) + (v.an ? 2 : 0) + (v.at || 0) / 1e14;
    L.forEach((a, i) => { for (const b of L.slice(i + 1)) if (!R[a.id] && !R[b.id] && (here[a.id] || here[b.id]) && VP.cur?.id !== a.id && VP.cur?.id !== b.id && vSame(a, b)) { const [k, x] = sc(a) >= sc(b) ? [a, b] : [b, a]; R[x.id] = k.id; } });
    const G = Object.keys(R); if (!G.length && !Object.keys(U).length) return; const old = (D.app.videos || []).filter(x => R[x.id]);
    if (G.length) { try { localStorage.setItem('tnr-vdoubles', JSON.stringify([...JSON.parse(localStorage.getItem('tnr-vdoubles') || '[]'), ...old].slice(-20))); } catch (e) {} vsOutSet([...vsOutL(), ...old.map(x => ({id: x.id, src: x.src}))]); }
    const w = await dbSet('settings/app', {...D.app, ...(G.length ? {vDel: vTomb(G)} : {}), videos: (D.app.videos || []).filter(x => !R[x.id]).map(x => { let y = cur(x); for (const o of old) if (R[o.id] === x.id) y = {...y, ...(!y.note && o.note ? {note: o.note} : {}), ...(!y.coach && o.coach ? {coach: o.coach} : {}), ...(!y.ses && o.ses ? {ses: o.ses} : {})}; return y; })});
    if (w !== false && G.length) { await globalThis.vsSweep?.(); toast(G.length > 1 ? `${G.length} vidéos en double retirées` : '1 vidéo en double retirée', {ms: 4000}); } vShow();
  } catch (e) { console.error(e); } finally { TIDY = 0; }
}
/* v274, ses mots : « on voit tout mon corps […] moi dans l'image qui prend presque toute la taille […] un petit espace en haut, en bas et sur les côtés […] et si possible
   en action ». L'image de la carte : la pose la plus ouverte de la course (au départ, la sortie ou les premiers pas), cadrée sur lui. Une par une, sous « t2: ». */
let SHQ = Promise.resolve(); const SHN = new Set();
function vShot(id, again) { if (SHN.has(id) && !again) return; SHN.add(id); SHQ = SHQ.then(() => vShot1(id)).catch(e => console.warn('image', e)); }
async function vShot1(id) {
  const v = vlist().find(x => x.id === id); if (!v || !vRun(v) || !v.an || globalThis.VS?.on && VS.cur?.id === id) return; const E = await veLoad(), P = await E.vdbGet('p:' + id), blob = P && await E.vdbGet(id); if (!blob) return; const K = bodyKit(v, P); if (!K) return;
  const sl = vSl(v), St = keySteps(v, K), dep = v.an.ph === 'depart', ex = dep ? vExit(v, K) : null, t0 = ex != null ? P.F[ex].t : -1, t1 = dep ? (St[2]?.t ?? 1e9) * sl : 1e9, box = i => { const p = K.L[i], X = p.map(z => z[0]), Y = p.map(z => z[1]); return [Math.min(...X) - .06 * K.leg, Math.min(Math.min(...Y), (p[7][1] + p[8][1]) / 2 - .17 * K.leg), Math.max(...X) + .06 * K.leg, Math.max(...Y) + .05 * K.leg]; };
  let b = null; for (const i of K.I) { const t = P.F[i].t, p = P.F[i].p; if (!p || t < t0 - .001 || t > t1) continue; const q = box(i), h = q[3] - q[1], cut = q[0] < 2 || q[1] < 2 || q[2] > P.W - 2 || q[3] > P.H - 2; const s = Math.min(110, Math.abs(K.thigh(i, 'G') - K.thigh(i, 'D'))) / 110 + .5 * h / P.H - (cut ? 2 : 0); if (!b || s > b.s) b = {s, i, q}; } if (!b) return;
  // 16 sur 10, le corps à 86 % de la hauteur ou de la largeur ; on décale plutôt que de sortir de l'image.
  const [x0, y0, x1, y1] = b.q; let h = Math.max((y1 - y0) / .86, (x1 - x0) / .86 / 1.6), w; h = Math.min(h, P.H, P.W / 1.6); w = h * 1.6; const X = clamp((x0 + x1) / 2 - w / 2, 0, P.W - w), Y = clamp((y0 + y1) / 2 - h / 2, 0, P.H - h);
  const el = E.anVidEl(blob), url = el.src; try { await new Promise(ok => { if (el.readyState >= 2) return ok(); el.onloadeddata = ok; setTimeout(ok, 6000); }); if (el.readyState < 2) return; await E.anSeek(el, P.F[b.i].t); const k = el.videoWidth / P.W, c = document.createElement('canvas'); c.width = 560; c.height = 350; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(el, X * k, Y * k, w * k, h * k, 0, 0, 560, 350);
    const bl = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .84)); if (!bl || D.app?.vDel?.[id]) return; await E.vdbPut('t2:' + id, bl); VTH[id] = URL.createObjectURL(bl); globalThis.vidThNew?.(id); } finally { URL.revokeObjectURL(url); el.remove(); }
}
// La sortie des blocs : le moment où la jambe qui pousse est le plus tendue derrière lui, après que les mains ont quitté le sol.
function vExit(v, K) {
  const G = v.an?.go, sl = vSl(v); if (!G || G.t == null && G.h == null) return null; const S0 = vStepsOf(v)[0]?.t, a = Math.max(G.h ?? 0, G.m ?? 0), b = Math.min(S0 != null ? S0 + .06 : 1e9, Math.max(G.t ?? 0, a) + .25); let m = null;
  for (const i of K.I) { const t = K.P.F[i].t / sl; if (t < a || t > b) continue; const h = K.hip(i); for (const j of [27, 28]) { const p = K.L[i][j], e = Math.hypot(p[0] - h[0], p[1] - h[1]); if ((h[0] - p[0]) * K.dir > .35 * K.leg && (!m || e > m.e)) m = {e, i}; } } return m ? m.i : null;
}
// Ce qui revient sur tes vidéos : seulement les mesures sûres des vidéos fiables, vues au moins 2 fois.
function points(kind) {
  const N = {};
  for (const v of vlist()) { if ((v.kind === 'lift') !== (kind === 'lift') || !v.an?.rows || barOld(v) || runOld(v) || (v.an.rel && !v.an.rel.ok)) continue;
    for (const r of v.an.rows) if (r && r.lvl !== 'none' && !setOut(r) && rowSure(v, r) && !['tempo', 'hbar', 'fly'].includes(r.k)) (N[r.k] ||= []).push({r, v}); }
  const out = {good: [], bad: []};
  for (const L of Object.values(N)) for (const lvl of ['good', 'bad']) { const M = L.filter(x => lvl === 'good' ? x.r.lvl === 'good' : x.r.lvl !== 'good'); if (M.length >= 2 && M.length > L.length / 2) out[lvl].push({n: M[0].r.n, txt: M[0].r.txt.split(' · ')[0], cnt: M.length, id: M[0].v.id}); }
  for (const k in out) out[k].sort((a, b) => b.cnt - a.cnt); return out;
}
function line(v) {
  if (runOld(v)) return 'ancienne analyse'; const s = barSt(v), sp = runOk(v) ? vSpeed(v) : null, fq = runOk(v) ? v.an?.chrono?.rate : null;
  return v.kind === 'lift' ? (s ? fx(s.oly ? s.vmax : s.vbest || s.vmax, 2) + ' m/s' : barOld(v) ? 'à refaire' : v.an ? 'analysée' : 'pas encore analysée') : sp ? (spdSure(v) ? '' : '≈ ') + fx(sp, 2) + ' m/s' : fq ? fx(fq, 2) + ' pas/s' : v.an?.go?.s != null ? 'position « prêt »' : v.an ? 'analysée' : 'pas encore analysée';
}
function progress(kind) {
  const L = vlist(), runs = L.filter(v => v.kind !== 'lift' && !runOld(v) && runOk(v) && vSpeed(v) && spdSure(v) && !(v.an?.rel && !v.an.rel.ok)), lifts = L.filter(v => v.kind === 'lift' && barSt(v)), h = progHtml(kind === 'lift' ? [] : runs, kind === 'run' ? [] : lifts);
  return h.includes('<svg') ? h : '';
}
/* ================= v237 : voir de près, images clés, angles, mesurer, comparer =================
   Les fonctions les plus utiles des meilleures applis de sprint payantes (décembre 2026), refaites ici : rien ne sort du téléphone.
   Repères des images clés : méthode ALTIS (5 images, lue sur simplifaster.com), et les mêmes repères que le reste de l'appli. */
const VX = {zoom: false, z: 0, zr: 0, ang: false, msr: null, pick: false, k: null, sel: null, kits: new Map(), im: {}, job: 0, want: null, sk: false, first: null, angA: false};
const vxReset = () => { msrOff(); pickOff(); VX.im = {}; VX.kits.clear(); Object.assign(VX, {cap: false, zoom: false, z: 0, ang: false, msr: null, pick: false, k: null, sel: null, job: VX.job + 1, want: null, sk: false, first: null, angA: false, df: null}); };
const VI = {zoom: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.500 4.500M11 8.500v5M8.500 11h5"/>', ang: '<path d="M5 19h14M5 19 15 6"/><path d="M13 19a8 8 0 0 0-3.200-6.300"/>', msr: '<circle cx="5" cy="18" r="1.800"/><circle cx="12" cy="6" r="1.800"/><circle cx="19" cy="18" r="1.800"/><path d="m6 16.300 5-8.700M13 7.600l5 8.700"/>',
  cmp: '<rect x="3.500" y="5" width="7" height="14" rx="2"/><rect x="13.500" y="5" width="7" height="14" rx="2"/>', play: '<path d="M8 5.500v13l10.500-6.500Z" fill="currentColor" stroke="none"/>', pause: '<path d="M8 5.500v13M16 5.500v13" stroke-width="3.200"/>', prev: '<path d="m14.500 6-6 6 6 6"/>', next: '<path d="m9.500 6 6 6-6 6"/>', full: '<path d="M4 9V5.500A1.500 1.500 0 0 1 5.500 4H9M15 4h3.500A1.500 1.500 0 0 1 20 5.500V9M20 15v3.500a1.500 1.500 0 0 1-1.500 1.500H15M9 20H5.500A1.500 1.500 0 0 1 4 18.500V15"/>', share: '<path d="M12 15V4m0 0L8 8m4-4 4 4M5 13v5.500A1.500 1.500 0 0 0 6.500 20h11a1.500 1.500 0 0 0 1.500-1.500V13"/>', hand: '<circle cx="12" cy="8" r="3"/><path d="M6 20c0-4 2.500-6.500 6-6.500s6 2.500 6 6.500"/>'};
const vi = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${VI[n]}</svg>`;
const vRun = v => v?.kind !== 'lift', vSl = v => +v?.slow || 1, vStepsOf = v => v?.an?.chrono?.steps?.length ? v.an.chrono.steps : v?.an?.steps || [];

/* ---------- le corps, image par image : mêmes angles que l'analyse ---------- */
function bodyKit(v, P) {
  if (!P?.F?.length || !VE) return null; const kept = VX.kits.get(v.id); if (kept?.P === P) return kept;
  const E = VE; if (vRun(v)) { E.anaSides(P, +v.slow);
    // v265 : les appuis disent quelle jambe est la gauche. Le bonhomme prend le même nom d'un bout à l'autre, jamais au milieu d'un pas.
    const C = v.an?.chrono?.steps, sl = vSl(v); if (!P.nm && C?.length > 2 && C[0].fx != null) { P.nm = 1; const R = E.anaLegs(P, C.map(x => ({t0: x.t * sl, t1: (x.t + (x.ct || .1)) * sl, x: x.fx * P.W, y: x.fy * P.H, s: x.s})), v.an.dir || v.an.chrono.dir || 1, sl), n = P.F.filter(f => f.p).length; if (R.sw > .6 * n) P.F.forEach(f => { for (const L of [f.p, f.w]) if (L) for (const a of [23, 25, 27, 29, 31]) { const t = L[a]; L[a] = L[a + 1]; L[a + 1] = t; } }); } }
  const L = E.anaSmooth(P.F), I = L.map((p, i) => p ? i : -1).filter(i => i >= 0); if (I.length < 4) return null;
  const dir = v.an?.dir || v.an?.chrono?.dir || Math.sign(((L[I.at(-1)][23][0] + L[I.at(-1)][24][0]) - (L[I[0]][23][0] + L[I[0]][24][0]))) || 1, leg = E.spdLeg(P), S2 = E.AN_SIDE, dg = Math.atan2, R = 180 / Math.PI;
  const mid = (i, a, b) => [(L[i][a][0] + L[i][b][0]) / 2, (L[i][a][1] + L[i][b][1]) / 2], hip = i => mid(i, 23, 24), sho = i => mid(i, 11, 12), foot = (i, s) => mid(i, S2[s].heel, S2[s].toe), va = (dx, up) => dg(dx, up) * R;
  const near = t => { let b = I[0]; for (const i of I) if (Math.abs(P.F[i].t - t) < Math.abs(P.F[b].t - t)) b = i; return b; };
  const a3w = (i, s) => { const w = P.F[i].w; if (!w) return NaN; const a = w[S2[s].hip], b = w[S2[s].knee], c = w[S2[s].ank]; if (!a || !b || !c) return NaN; const u = [0, 1, 2].map(q => a[q] - b[q]), z = [0, 1, 2].map(q => c[q] - b[q]), n = Math.hypot(...u) * Math.hypot(...z); return n ? Math.acos(clamp(u.reduce((q, x, j) => q + x * z[j], 0) / n, -1, 1)) * R : NaN; };
  const K = {id: v.id, P, L, I, dir, leg, near, hip, sho, foot,
    trunk: i => { const h = hip(i), s = sho(i); return va((s[0] - h[0]) * dir, h[1] - s[1]); },
    thigh: (i, s) => { const h = L[i][S2[s].hip], k = L[i][S2[s].knee]; return va((k[0] - h[0]) * dir, k[1] - h[1]); },
    shin: (i, s) => { const a = L[i][S2[s].ank], k = L[i][S2[s].knee]; return va((k[0] - a[0]) * dir, a[1] - k[1]); },
    knee: (i, s) => { const a = (v.an?.view?.sh ?? 0) > .45 ? a3w(i, s) : NaN; return Number.isFinite(a) ? a : E.anA3(L[i][S2[s].hip], L[i][S2[s].knee], L[i][S2[s].ank]); },
    hipA: (i, s) => E.anA3(L[i][S2[s].sh], L[i][S2[s].hip], L[i][S2[s].knee]), line: (i, s) => E.anA3(L[i][S2[s].sh], L[i][S2[s].hip], L[i][S2[s].ank])};
  K.gap = i => Math.abs(K.thigh(i, 'G') - K.thigh(i, 'D')); K.far = s => s === 'G' ? 'D' : 'G';
  // Le chemin de la caméra qui suit l'athlète : lisse, sans rebond ; un trou dans la vidéo garde la dernière place.
  const n = L.length, sm = (f, w) => { const y = Array(n).fill(NaN); for (const i of I) y[i] = f(i); let l = y[I[0]]; for (let i = 0; i < n; i++) { if (Number.isFinite(y[i])) l = y[i]; else y[i] = l; } for (let r = 0; r < 2; r++) { const c = [0]; for (let i = 0; i < n; i++) c.push(c[i] + y[i]); for (let i = 0; i < n; i++) { const h = Math.min(w, i, n - 1 - i); y[i] = (c[i + h + 1] - c[i - h]) / (2 * h + 1); } } return y; };
  const w = Math.max(1, Math.round(.12 * vSl(v) / P.step)), box = i => { let y0 = 1e9, y1 = -1e9, x0 = 1e9, x1 = -1e9; for (const j of [0, 11, 12, 15, 16, 23, 24, 25, 26, 27, 28, 31, 32]) { const q = L[i][j]; y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); } return [x0, y0, x1, y1]; };
  const cx = sm(i => { const b = box(i); return .5 * hip(i)[0] + .25 * (b[0] + b[2]); }, w), cy = sm(i => { const b = box(i); return (b[1] + b[3]) / 2; }, 3 * w);
  K.box = box; K.cam = t => { const f = clamp((t - P.F[0].t) / (P.F[n - 1].t - P.F[0].t || 1), 0, 1) * (n - 1); let i = clamp(Math.floor(f), 0, n - 1); while (i > 0 && P.F[i].t > t) i--; while (i < n - 1 && P.F[i + 1].t <= t) i++; const j = Math.min(n - 1, i + 1), q = j > i ? clamp((t - P.F[i].t) / (P.F[j].t - P.F[i].t || 1), 0, 1) : 0; return [cx[i] + (cx[j] - cx[i]) * q, cy[i] + (cy[j] - cy[i]) * q]; };
  K.tall = (() => { const h = I.map(i => { const b = box(i); return b[3] - b[1]; }).sort((a, b) => a - b); return h[Math.floor(h.length * .85)]; })();
  K.wide = (() => { const h = I.map(i => { const b = box(i); return b[2] - b[0]; }).sort((a, b) => a - b); return h[Math.floor(h.length * .9)]; })();
  VX.kits.set(v.id, K); return K;
}
const kitNow = () => VP.P && VP.cur ? bodyKit(VP.cur, VP.P) : null;
// Petit dans l'image (filmé à 8-12 m) : la vue de près s'ouvre toute seule.
const zoomWorth = K => !!K && !!VP.el?.videoWidth && K.tall / VP.el.videoHeight < .62 && K.tall / VP.el.videoWidth < .42;

// La première fois que la vidéo et l'analyse sont là : de près si besoin, et au bon endroit (le départ, ou juste avant le 1er appui) plutôt que sur une image vide.
function vFirst(soft) {
  const el = VP.el, v = VP.cur, K = kitNow(); if (VX.first === VP.id || VP.st !== 'done' || !vRun(v) || !K || !el?.videoWidth) return false; VX.first = VP.id; zoomTo(zoomWorth(K), !soft);
  const G = v.an?.go, L = vStepsOf(v), t = G?.s ?? G?.h ?? (L.length ? Math.max(0, L[0].t - .1) : null); if (t != null) vGo(t * vSl(v)); return true;
}
/* ---------- aller à un instant : le doigt commande, l'image suit aussi vite qu'elle peut ---------- */
// Toujours une image de l'analyse : le bonhomme est pile sur le corps, jamais entre deux.
const vIdx = t => { const F = VP.P?.F; if (!F?.length) return -1; let a = 0, b = F.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (F[m].t <= t) a = m; else b = m; } return Math.abs(F[a].t - t) <= Math.abs(F[b].t - t) ? a : b; };
const vSnap = t => { const i = vIdx(t); return i < 0 ? t : VP.P.F[i].t; }, vNow = () => VX.want ?? VP.mt ?? VP.el.currentTime;
function vGo(t) {
  const el = VP.el; if (!el) return; VX.want = clamp(vSnap(t), 0, Math.max(0, (el.duration || 0) - .001)); VP.mt = null; frizCur(VX.want); if (VX.sk) return;
  const run = () => { if (VP.el !== el || VX.want == null) { VX.sk = false; if (VP.el === el) vidDraw(); return; } const w = VX.want; VX.want = null; if (Math.abs(el.currentTime - w) < 1e-4) { VX.sk = false; vidDraw(); return; }
    VX.sk = true; let ok = false; const nx = () => { if (ok) return; ok = true; run(); }; el.addEventListener('seeked', nx, {once: true}); setTimeout(nx, 900); el.currentTime = w; };
  run();
}
/* ---------- la frise : les appuis dans le temps, on la fait glisser pour avancer image par image ---------- */
function frizHtml(v) {
  const L = vStepsOf(v); if (!vRun(v) || L.length < 2 || !VP.el) return ''; const G = v.an?.go, a = Math.max(0, (G?.s ?? G?.h ?? L[0].t) - .15), b = Math.max(L.at(-1).t + (L.at(-1).ct || .1) + .15, a + .4), X = t => ((t - a) / (b - a) * 100).toFixed(2);
  const push = G && G.t > (G.m ?? G.h) ? `<i class="p" style="left:${X(G.m ?? G.h)}%;width:${(X(G.t) - X(G.m ?? G.h)).toFixed(2)}%"></i>` : '';
  return `<div class="friz" data-friz data-a="${a}" data-b="${b}" aria-hidden="true">${push}${L.map((x, i) => `<i class="${x.s === 'G' ? 'g' : 'd'}" style="left:${X(x.t)}%;width:${Math.max(1, (x.ct || .1) / (b - a) * 100).toFixed(2)}%"><em>${L.length < 16 ? i + 1 : ''}</em></i>`).join('')}<b data-frizc></b></div><div class="frizl" aria-hidden="true"><span class="g">gauche</span><span class="d">droite</span>${push ? '<span class="p">poussée</span>' : ''}<span class="r">${typeof isPC === 'function' && isPC() ? 'flèches : image par image · espace : lire' : 'glisse le doigt sur la frise'}</span></div>`;
}
function frizCur(t) {
  const D0 = VP.el?.duration || 0, b0 = $('[data-tbar]'); if (b0 && D0) { const x = clamp(t / D0, 0, 1); b0.children[0].style.transform = `scaleX(${x.toFixed(4)})`; b0.children[1].style.transform = `translateX(${(x * b0.clientWidth).toFixed(1)}px)`; const tx = $('[data-vt]'), s = fx(t / vSl(VP.cur), 2) + ' s'; if (tx && tx.textContent !== s) tx.textContent = s; }
  const f = $('[data-friz]'), c = f?.querySelector('[data-frizc]'); if (!c) return; const a = +f.dataset.a, b = +f.dataset.b, x = clamp((t / vSl(VP.cur) - a) / (b - a), 0, 1); c.style.transform = `translateX(${(x * (f.clientWidth - 2)).toFixed(1)}px)`; }
function frizOn(sb) {
  const el = VP.el, f = sb.querySelector('[data-friz]'), b = sb.querySelector('[data-tbar]'); if (!el) return; const go = t => { el.pause(); vGo(t); }, s = vSl(VP.cur), t0 = +f?.dataset.a, t1 = +f?.dataset.b;
  if (f) scrubOn(f, () => (vNow() / s - t0) / (t1 - t0), x => go((t0 + x * (t1 - t0)) * s));
  scrubOn(b, () => vNow() / (el.duration || 1), x => go(x * (el.duration || 0)));
  // Sur la vidéo elle-même : glisser de côté avance ou recule, toucher lit ou met en pause.
  const w = f ? (t1 - t0) * s : Math.min(el.duration || 3, 3 * s); if (VP.box) scrubOn(VP.box, () => vNow() / w, x => go(x * w), () => ACT.vPlay(), (el.duration || w) / w);
}

/* ---------- la barre d'outils sous la vidéo ---------- */
function toolRow(v) {
  if (!VP.el || VP.st !== 'done') return ''; const run = vRun(v), K = kitNow(), n = vStepsOf(v).length, B = [];
  if (K && run) B.push(['zoom', 'De près', VX.zoom]); if (K) B.push(['ang', 'Angles', VX.ang]); B.push(['msr', 'Mesurer', !!VX.msr]); if (K && run && (n >= 2 || cmpList(v).length)) B.push(['cmp', 'Comparer', false]);
  return `<div class="vtb" style="grid-template-columns:repeat(${B.length},1fr)">${B.map(([k, l, on]) => `<button type="button" class="prs" data-act="vx_${k}" aria-pressed="${on}">${vi(k)}<span>${l}</span></button>`).join('')}</div>`;
}
const vSegOf = () => { const s = VP.st === 'done' && vRun(VP.cur) ? VP.cur.seg || VP.P?.seg || VP.cur.clip : VP.cur?.clip || null; return s && s[1] - s[0] > .3 ? s : null; };
ACT.vPlay = () => { const e = VP.el; if (!e) return; if (e.paused) { const s = vSegOf(); if (e.currentTime >= (s ? s[1] : e.duration || 0) - .05) e.currentTime = s ? Math.max(0, s[0] - .1) : 0; e.play().catch(() => {}); } else e.pause(); };
const playIc = () => { const b = $('[data-act="vPlay"]'); if (b && VP.el) { b.innerHTML = vi(VP.el.paused ? 'play' : 'pause'); b.setAttribute('aria-label', VP.el.paused ? 'Lire' : 'Pause'); } };
ACT.vx_zoom = () => { hap('tick'); zoomTo(!VX.zoom); vidRe(); };
ACT.vx_ang = () => { hap('tick'); if (VX.ang) VX.ang = false; else angOn(); VX.angA = false; vidRe(); vidDraw(); };
ACT.vx_msr = () => { hap('tick'); if (VX.msr) { VX.msr = null; msrOff(); } else { VP.el?.pause(); VX.msr = msrStart(); msrOn(); vTop(); } vidRe(); vidDraw(); };
ACT.vx_cmp = () => cmpOpen();

/* ---------- la vue de près : l'image centrée sur l'athlète ---------- */
// On passe de la vue entière à la vue de près sans saut : le cadre se resserre en un quart de seconde, et peut repartir dans l'autre sens.
function zoomTo(on, now) {
  const el = VP.el; VX.zoom = on; cancelAnimationFrame(VX.zr); if (!el) return; const a = VX.z, b = on ? 1 : 0; if (now || a === b || (typeof oneCalm === 'function' && oneCalm())) { VX.z = b; vidDraw(); return; } const t0 = performance.now();
  const f = t => { if (VP.el !== el) return; const q = clamp((t - t0) / 280, 0, 1); VX.z = a + (b - a) * (1 - (1 - q) ** 3); vidDraw(); if (q < 1) VX.zr = requestAnimationFrame(f); }; VX.zr = requestAnimationFrame(f);
}
const vFull = () => !!VP.box && ROOT?.fullscreenElement === VP.box;
const zFull = () => { const el = VP.el, W = VP.box.clientWidth; return vFull() ? VP.box.clientHeight : Math.min(W * el.videoHeight / el.videoWidth, .6 * innerHeight); }, zNear = () => vFull() ? VP.box.clientHeight : Math.min(VP.box.clientWidth, .52 * innerHeight);
ACT.vFull = () => { const b = VP.box; if (!b) return; if (vFull()) document.exitFullscreen?.(); else b.requestFullscreen?.().catch(() => toast('Plein écran impossible ici')); };
const zOn = () => VP.st === 'done' && VX.z > 0 && !!kitNow();
// Où est un point de l'image à l'écran, et l'inverse (vue entière ou de près).
function vMap() {
  const el = VP.el, W = VP.box.clientWidth, vw = el.videoWidth, vh = el.videoHeight;
  if (zOn()) { const K = kitNow(), H = VP.box.clientHeight, H0 = zFull(), k0 = Math.min(W / vw, H0 / vh), c = K.cam(VP.mt ?? el.currentTime), h1 = Math.max(1.32 * K.tall, 2.35 * K.leg, 1.3 * K.wide * H / W), z = VX.z, h = H0 / k0 * (1 - z) + h1 * z, k = H / h, w = W / k, fit = (p, s, full) => s >= full ? (full - s) / 2 : clamp(p - s / 2, 0, full - s), x = fit(vw / 2 * (1 - z) + c[0] * z, w, vw), y = fit(vh / 2 * (1 - z) + c[1] * z, h, vh);
    return {k, X: q => (q - x) * k, Y: q => (q - y) * k, ix: q => q / k + x, iy: q => q / k + y, z: {x, y, w: W / k, h}}; }
  const r = vRect(el), k = r.w / vw; return {k, X: x => r.ox + x * k, Y: y => r.oy + y * k, ix: X => (X - r.ox) / k, iy: Y => (Y - r.oy) / k, z: null};
}
// L'image touchée plus bas dans la page se voit en haut : on y remonte si elle est cachée.
function vTop() { const sc = document.getElementById('pane-scroll'), b = VP.box?.getBoundingClientRect(), s = sc?.getBoundingClientRect(); if (!b || !s || !sc) return; if (b.top < s.top - .25 * b.height || b.bottom > s.bottom) sc.scrollTo({top: Math.max(0, sc.scrollTop + b.top - s.top - 12), behavior: typeof oneCalm === 'function' && oneCalm() ? 'auto' : 'smooth'}); }

/* ---------- les angles écrits sur l'image ---------- */
// Des étiquettes qui s'écartent toutes seules ; un trait fin les relie à leur articulation quand elles ont dû s'éloigner.
const cvT = t => window.tnrEn?.(t) || t;
function pills(g, L, W, H) {
  g.font = '700 13px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif'; const h = 22, fit = p => { p.x = clamp(p.x, p.w / 2 + 3, W - p.w / 2 - 3); p.y = clamp(p.y, h / 2 + 3, H - h / 2 - 3); };
  for (const p of L) { p.t = cvT(p.t); p.w = g.measureText(p.t).width + 14; fit(p); }
  for (let r = 0; r < 14; r++) { let mv = false; for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) { const p = L[a], q = L[b], dx = (p.w + q.w) / 2 + 3 - Math.abs(p.x - q.x), dy = h + 3 - Math.abs(p.y - q.y); if (dx <= 0 || dy <= 0) continue; mv = true; const s = p.y <= q.y ? -1 : 1; p.y += s * dy / 2; q.y -= s * dy / 2; fit(p); fit(q); if (Math.abs(p.y - q.y) < h) { const z = p.x <= q.x ? -1 : 1; p.x += z * dx / 2; q.x -= z * dx / 2; fit(p); fit(q); } } if (!mv) break; }
  g.globalAlpha = 1; for (const p of L) if (p.ax != null && Math.hypot(p.ax - p.x, p.ay - p.y) > 40) { g.strokeStyle = p.c; g.globalAlpha = .6; g.lineWidth = 1.5; g.beginPath(); g.moveTo(p.ax, p.ay); g.lineTo(p.x, p.y); g.stroke(); g.globalAlpha = 1; }
  for (const p of L) { g.fillStyle = 'rgba(12,14,18,.84)'; g.beginPath(); g.roundRect(p.x - p.w / 2, p.y - h / 2, p.w, h, 11); g.fill(); g.fillStyle = p.c; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.t, p.x, p.y + .5); }
}
function angDraw(g, m, t, W, H) {
  const K = kitNow(), v = VP.cur; if (!K) return; const i = K.near(t); if (Math.abs(K.P.F[i].t - t) > 2.5 * K.P.step) return; const p = K.L[i], S2 = VE.AN_SIDE, d = K.dir, dg = x => Math.round(x) + '°', L = [], at = (q, dx, dy, txt, c) => L.push({ax: m.X(q[0]), ay: m.Y(q[1]), x: m.X(q[0]) + dx, y: m.Y(q[1]) + dy, t: txt, c});
  if (vRun(v)) { const G = v.an?.go, sl = vSl(v), set = G?.s != null && t <= (G.m ?? G.t) * sl + 1e-3 && t >= (G.s - .6) * sl, f = set && G.front ? G.front : K.thigh(i, 'G') >= K.thigh(i, 'D') ? 'G' : 'D', b = K.far(f), C = {G: '#64D2FF', D: '#FF9F0A'}, h = K.hip(i), s = K.sho(i);
    at(p[S2[f].knee], d * 34, 0, dg(K.knee(i, f)), C[f]); at(p[S2[b].knee], -d * 34, 0, dg(K.knee(i, b)), C[b]);
    // En position « prêt » : la hauteur des hanches. Ensuite : le dos, et l'écart des cuisses.
    if (set) { const tr = Math.atan2(s[1] - h[1], (s[0] - h[0]) * d) * 180 / Math.PI; at(h, -d * 20, -24, `hanches ${tr >= 0 ? '+' : '−'}${Math.round(Math.abs(tr))}°`, '#fff'); }
    else { at(s, -d * 46, 8, 'dos ' + dg(K.trunk(i)), '#fff'); at(h, -d * 58, 2, 'cuisses ' + dg(K.gap(i)), '#fff'); } }
  else { const see = q => [S2[q].hip, S2[q].knee, S2[q].ank].reduce((a, j) => a + (p[j][2] || 0), 0), q = see('G') >= see('D') ? 'G' : 'D', o = d * 44;
    at(p[S2[q].sh], -o, 0, 'dos ' + dg(Math.abs(K.trunk(i))), '#fff'); at(p[S2[q].hip], -o, 0, dg(K.hipA(i, q)), '#fff'); at(p[S2[q].knee], o, 0, dg(K.knee(i, q)), '#fff'); at(p[S2[q].ank], o, -12, 'tibia ' + dg(Math.abs(K.shin(i, q))), '#fff'); }
  pills(g, L, W, H);
}
// Les angles allumés : de près si l'athlète est petit, sinon les chiffres le cachent. « auto » : allumés par l'onglet Images, ils s'éteignent quand on en sort.
function angOn(auto) { if (!VX.ang) { VX.ang = true; VX.angA = !!auto; } if (!VX.zoom && vRun(VP.cur) && zoomWorth(kitNow())) zoomTo(true); }

/* ---------- mesurer un angle : 3 points à faire glisser ---------- */
function msrStart() {
  const K = kitNow(), el = VP.el, t = VP.mt ?? el.currentTime, m = vMap(), W = VP.box.clientWidth, H = VP.box.clientHeight;
  // Sur la jambe d'appui, si ses trois points sont bien dans l'image : dehors, on ne pourrait pas les attraper.
  if (K) { const i = K.near(t); if (Math.abs(K.P.F[i].t - t) < 3 * K.P.step) { const S2 = VE.AN_SIDE, s = K.foot(i, 'G')[1] >= K.foot(i, 'D')[1] ? 'G' : 'D', p = K.L[i], q = [S2[s].hip, S2[s].knee, S2[s].ank].map(j => [p[j][0], p[j][1]]); if (q.every(([x, y]) => m.X(x) > 8 && m.X(x) < W - 8 && m.Y(y) > 8 && m.Y(y) < H - 8)) return q; } }
  return [[.36, .66], [.5, .4], [.64, .66]].map(([x, y]) => [m.ix(x * W), m.iy(y * H)]);
}
const msrDeg = q => { const u = [q[0][0] - q[1][0], q[0][1] - q[1][1]], w = [q[2][0] - q[1][0], q[2][1] - q[1][1]], n = Math.hypot(...u) * Math.hypot(...w); return n ? Math.acos(clamp((u[0] * w[0] + u[1] * w[1]) / n, -1, 1)) * 180 / Math.PI : 0; };
function msrDraw(g, m, W, H) {
  const Q = VX.msr; if (!Q) return; const q = Q.map(a => [m.X(a[0]), m.Y(a[1])]); g.globalAlpha = 1; g.lineWidth = 3; g.strokeStyle = '#FFD60A'; g.lineCap = 'round'; g.beginPath(); g.moveTo(...q[0]); g.lineTo(...q[1]); g.lineTo(...q[2]); g.stroke();
  const a0 = Math.atan2(q[0][1] - q[1][1], q[0][0] - q[1][0]), a1 = Math.atan2(q[2][1] - q[1][1], q[2][0] - q[1][0]); let d = a1 - a0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; g.fillStyle = 'rgba(255,214,10,.22)'; g.beginPath(); g.moveTo(...q[1]); g.arc(q[1][0], q[1][1], 30, a0, a0 + d, d < 0); g.fill();
  for (const [x, y] of q) { g.fillStyle = 'rgba(255,214,10,.25)'; g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill(); g.fillStyle = '#FFD60A'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 1.500; g.stroke(); }
  const am = a0 + d / 2; pills(g, [{x: q[1][0] + Math.cos(am) * 52, y: q[1][1] + Math.sin(am) * 52, t: Math.round(msrDeg(Q)) + '°', c: '#FFD60A'}], W, H);
}
function msrOn() {
  const box = VP.box; if (!box || box.querySelector('.vmsr')) return; const ov = document.createElement('div'); ov.className = 'vmsr'; ov.dataset.nodrag = ''; box.appendChild(ov); let j = -1, off = [0, 0];
  const pos = e => { const b = box.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  ov.onpointerdown = e => { if (!VX.msr) return; e.preventDefault(); const [x, y] = pos(e), m = vMap(); let bd = 60; j = -1; VX.msr.forEach((a, i) => { const d = Math.hypot(m.X(a[0]) - x, m.Y(a[1]) - y); if (d < bd) { bd = d; j = i; } }); if (j < 0) return; ov.setPointerCapture(e.pointerId); off = [m.X(VX.msr[j][0]) - x, m.Y(VX.msr[j][1]) - y]; hap('tick'); };
  ov.onpointermove = e => { if (j < 0 || !VX.msr) return; const [x, y] = pos(e), m = vMap(); VX.msr[j] = [m.ix(clamp(x + off[0], 0, box.clientWidth)), m.iy(clamp(y + off[1], 0, box.clientHeight))]; vidDraw(); };
  ov.onpointerup = ov.onpointercancel = () => { j = -1; };
}
function msrOff() { VP.box?.querySelector('.vmsr')?.remove(); }

/* ---------- toucher l'athlète avant l'analyse (plusieurs personnes dans l'image) ---------- */
ACT.vPick = () => { if (!VP.el) return; VP.el.pause(); VX.pick = true; vidRe(); pickOn(); };
ACT.vPickX = () => { VX.pick = false; pickOff(); vUp({pick: null}); vidRe(); vidDraw(); };
function pickOn() {
  const box = VP.box; if (!box || box.querySelector('.vtap')) return; const ov = document.createElement('div'); ov.className = 'vtap'; ov.dataset.nodrag = ''; if (RING === VP.cur?.id) ov.innerHTML = '<span class="vtme">Touche-toi</span>'; box.appendChild(ov);
  ov.addEventListener('pointerdown', e => { e.preventDefault(); const el = VP.el, b = box.getBoundingClientRect(), r = vRect(el), x = (e.clientX - b.left - r.ox) / r.w, y = (e.clientY - b.top - r.oy) / r.h; if (x < 0 || x > 1 || y < 0 || y > 1) return;
    vUp({pick: {t: +el.currentTime.toFixed(3), x: +x.toFixed(4), y: +y.toFixed(4)}}); VX.pick = false; hap('ok'); pickOff(); vidRe(); vidDraw(); pickEdge(VP.cur.pick); ringBack(); });
}
/* v261 : l'athlète touché est détouré (Oscar : « ça l'entoure comme un détourage »). Un premier regard autour du doigt trouve son corps, un second, serré sur lui, donne sa forme.
   Le contour ne vaut que pour cette image : dès que la vidéo avance, il s'efface. Corps introuvable : le rond reste. */
const PICKC = '#ff9500';
async function pickEdge(pk) {
  const el = VP.el, W = el?.videoWidth, H = el?.videoHeight, q = VX.pk = {p: pk}; if (!W) return;
  try {
    const E = await veLoad(), lm = await E.rcPoseSeg(); if (!lm) throw 0; const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', {willReadFrequently: true}), tx = pk.x * W, ty = pk.y * H;
    const src = document.createElement('canvas'); src.width = W; src.height = H; src.getContext('2d').drawImage(el, 0, 0, W, H);
    const look = (x, y, s) => { g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.drawImage(src, x, y, s, s, 0, 0, N, N); let best = null; E.ANA.ts = Math.max(performance.now(), E.ANA.ts + 2000); const R = lm.detectForVideo(c, E.ANA.ts);
      R.landmarks.forEach((p, i) => { const P = p.map(z => [x + z.x * s, y + z.y * s, z.visibility ?? 1]), B = E.anMid(E.anMid(P[11], P[12]), E.anMid(P[23], P[24])), xs = P.map(z => z[0]), ys = P.map(z => z[1]), h = Math.max(...ys) - Math.min(...ys), d = Math.min(...[B, ...P].map(z => Math.hypot(z[0] - tx, z[1] - ty))) / h; if (d < .35 && (!best || d < best.d)) best = {d, h, cx: (Math.max(...xs) + Math.min(...xs)) / 2, cy: (Math.max(...ys) + Math.min(...ys)) / 2, m: R.segmentationMasks?.[i]}; });
      if (best?.m) best.m = {w: best.m.width, h: best.m.height, a: best.m.getAsFloat32Array().slice()}; R.close?.(); return best && {...best, x, y, s}; };
    let b = null; for (const f of [.45, .9, .25]) { const s = f * H; b = look(tx - s / 2, ty - s / 2, s); if (b) break; }
    if (b) { const s = Math.max(b.h * 1.45, 40), z = look(b.cx - s / 2, b.cy - s / 2, s); if (z?.m) b = z; }
    if (VX.pk !== q) return; if (!b?.m) throw 0;
    const m = b.m, a = document.createElement('canvas'); a.width = m.w; a.height = m.h; const ag = a.getContext('2d'), im = ag.createImageData(m.w, m.h); let n = 0; for (let i = 0; i < m.a.length; i++) if (m.a[i] > .5) { im.data[i * 4 + 3] = 255; n++; } if (n < .01 * m.a.length) throw 0; ag.putImageData(im, 0, 0);
    // Le trait : la forme élargie dans toutes les directions, moins la forme elle-même. Un filet sombre dehors pour rester lisible sur un fond clair.
    const O = document.createElement('canvas'); O.width = O.height = N; const og = O.getContext('2d'), k = N / (b.s * vRect(el).w / W), ring = (w, col) => { const t = document.createElement('canvas'); t.width = t.height = N; const G = t.getContext('2d'); for (let i = 0; i < 24; i++) G.drawImage(a, Math.cos(i * Math.PI / 12) * w, Math.sin(i * Math.PI / 12) * w, N, N); G.globalCompositeOperation = 'source-in'; G.fillStyle = col; G.fillRect(0, 0, N, N); og.drawImage(t, 0, 0); };
    ring(3.6 * k, 'rgba(0,0,0,.55)'); ring(2.6 * k, PICKC); og.globalCompositeOperation = 'destination-out'; og.drawImage(a, 0, 0, N, N);
    Object.assign(q, {cv: O, x: b.x, y: b.y, s: b.s});
  } catch (e) { q.no = 1; } vidDraw();
}
// v272 : s'entourer depuis « Importer ». La vidéo s'ouvre prête à être touchée ; une fois touché, c'est rangé et on revient à la liste.
let RING = null;
async function ring(id) { RING = id; vidOpen(id); for (let i = 0; i < 100 && RING === id && VP.id === id; i++) { await new Promise(r => setTimeout(r, 100)); if (VP.el?.readyState >= 2 && VP.box) { ACT.vPick(); return; } } }
function ringBack() { const id = VP.cur?.id; if (!(D.app?.videos || []).some(x => x.id === id)) return; const S0 = VP.S, me = RING === id; RING = null; setTimeout(async () => { if (VP.cur?.id !== id) return; await vidSave(VP.cur); if (me && VP.S === S0 && P.stack.at(-1) === S0?.view) panePop(); }, 900); }
function pickOff() { VP.box?.querySelector('.vtap')?.remove(); }
const pickRow = v => `<p class="lbl">L'athlète</p>${VX.pick ? '<div class="card flat" style="margin:0"><p class="t" style="margin:0">Touche-le sur la vidéo.</p><div class="btns"><button type="button" class="btn ghost sm" data-act="vPickX">Annuler</button></div></div>'
  : `<div class="hstack">${v.pick ? '<span class="grow">Celui que tu as touché</span><button type="button" class="btn ghost sm" data-act="vPick">Changer</button><button type="button" class="btn ghost sm" data-act="vPickX">Enlever</button>' : `<span class="grow muted">Celui qui court est trouvé tout seul</span><button type="button" class="btn ghost sm" data-act="vPick" ${VP.el ? '' : 'disabled'}>Le toucher</button>`}</div>`}`;
const filmCard = () => `<details class="card film"><summary>Comment bien filmer${vi('next')}</summary><table class="tbl">${[['Où', 'de côté : 6 m pour un départ, 10 m pour le reste'], ['Hauteur', 'à la hanche'], ['Téléphone', 'posé, il ne bouge pas'], ['Images', 'ralenti, 240 images/s'], ['Départ', 'garde 2 s sans bouger au « prêt »'], ['Vitesse max', 'en face des 40 m'], ['Distances', '2 plots dans l\'image : 5 m d\'écart au départ, 10 m après']].map(([a, b]) => `<tr><td><b>${a}</b></td><td>${b}</td></tr>`).join('')}</table></details>`;

/* ================= v265 : les poses de sa course, découpées dans la vidéo =================
   Pour l'image « 0 à 100 m » : la pose et le décollage de chaque appui (et « prêt », puis la sortie, au départ). Tout est ramené à la longueur de sa jambe,
   au même sol, dans le même sens (vers la droite). Gardé dans la réserve sous « c: », refait seulement si l'analyse change. */
async function vCuts(v) {
  const E = await veLoad(), old = await E.vdbGet('c:' + v.id); if (old && old.at === v.an?.at && old.v === 4) return old; const P = await E.vdbGet('p:' + v.id); if (!P) return null; const K = bodyKit(v, P); if (!K) return null;
  const St = keySteps(v, K), sl = vSl(v), G = v.an?.go, gy = i => { const n = St.length ? St.reduce((a, x) => Math.min(Math.abs(x.f - i), Math.abs(x.e - i)) < Math.min(Math.abs(a.f - i), Math.abs(a.e - i)) ? x : a) : null; return n?.fy != null ? n.fy * P.H : K.box(i)[3]; }, L = [];
  const put = (i, k, s, n = -1) => { const p = K.P.F[i]?.p || K.L[i]; if (!p) return; const b = K.box(i); if (b[0] < .02 * P.W || b[2] > .98 * P.W) return; const h = K.hip(i), y = k === 'set' || k === 'exit' ? Math.max(gy(i), b[3]) : gy(i); L.push({i, t: P.F[i].t, k, s, n, h: h[0], y, p: p.map(z => [+((z[0] - h[0]) * K.dir / K.leg).toFixed(3), +((z[1] - y) / K.leg).toFixed(3)])}); };
  const ex = vExit(v, K); if (G?.s != null) put(K.near(G.s * sl), 'set', ''); if (ex != null) { put(ex, 'exit', ''); const q = L.at(-1), z = L.find(x => x.k === 'set'); if (q?.k === 'exit' && z && globalThis.chrGap?.(z.p, q.p) < 14) L.pop(); } for (const x of St) { put(x.f, 'td', x.s, x.i); if (x.e > x.f) put(x.e, 'off', x.s, x.i); }
  // v275 : une image ratée par le modèle a droit à ses voisines, à 12 millièmes de seconde au plus (rien ne bouge en si peu de temps).
  { const st = K.P.step / sl; if (st < .0105) for (const q of L) { const A = []; for (const d of [1, -1, 2, -2, 3, -3]) { const j = q.i + d, f = K.P.F[j], p = f?.p; if (!p || Math.abs(d) * st > .0125) continue; const h = K.hip(j)[0]; A.push({t: f.t, h, p: p.map(z => [+((z[0] - h) * K.dir / K.leg).toFixed(3), +((z[1] - q.y) / K.leg).toFixed(3)])}); } q.nb = A.slice(0, 4); } }
  const o = {v: 4, N: St.length, at: v.an?.at, leg: K.leg, dir: K.dir, tall: K.tall, L}; await E.vdbPut('c:' + v.id, o); return o;
}
// La découpe : un carré autour de lui, sa forme lue par le modèle, tout le reste transparent. on(pose, image) rend false pour arrêter.
// v266 : des pieds et des casquettes manquaient. Le corps est lu à trois distances et on garde tout ce qui est vu ; un trou sur un os (tibia, pied, tête) est
// rebouché le long de l'os ; puis le bord se cale sur les vraies couleurs de l'image (filtre guidé).
function cutBox(a, N, r) { const o = new Float32Array(N * N), t = new Float32Array(N * N); for (let y = 0; y < N; y++) { let s = 0; for (let x = -r; x < N; x++) { if (x + r < N) s += a[y * N + x + r]; if (x - r - 1 >= 0) s -= a[y * N + x - r - 1]; if (x >= 0) t[y * N + x] = s / (Math.min(N - 1, x + r) - Math.max(0, x - r) + 1); } }
  for (let x = 0; x < N; x++) { let s = 0; for (let y = -r; y < N; y++) { if (y + r < N) s += t[(y + r) * N + x]; if (y - r - 1 >= 0) s -= t[(y - r - 1) * N + x]; if (y >= 0) o[y * N + x] = s / (Math.min(N - 1, y + r) - Math.max(0, y - r) + 1); } } return o; }
function cutEdge(px, m, N) {
  const r = 7, mp = cutBox(m, N, r), out = new Float32Array(N * N), n = N * N; let den = null; const w = new Float32Array(n), q = [];
  for (let c = 0; c < 3; c++) { const I = new Float32Array(n), II = new Float32Array(n), IP = new Float32Array(n); for (let i = 0; i < n; i++) { const x = px[i * 4 + c] / 255; I[i] = x; II[i] = x * x; IP[i] = x * m[i]; } const mi = cutBox(I, N, r), mii = cutBox(II, N, r), mip = cutBox(IP, N, r), A = new Float32Array(n), B = new Float32Array(n), S = new Float32Array(n);
    for (let i = 0; i < n; i++) { const vr = mii[i] - mi[i] * mi[i]; A[i] = (mip[i] - mi[i] * mp[i]) / (vr + 4e-4); B[i] = mp[i] - A[i] * mi[i]; S[i] = vr + 1e-5; } const a = cutBox(A, N, r), b = cutBox(B, N, r); for (let i = 0; i < n; i++) { out[i] += S[i] * (a[i] * I[i] + b[i]); w[i] += S[i]; } }
  for (let i = 0; i < n; i++) out[i] = clamp((out[i] / w[i] - .32) / .36, 0, 1); return out;
}
// Seulement le morceau du corps : un bout de décor détaché s'en va.
function cutOne(a, N, seed) { const L = new Uint8Array(N * N), st = []; for (const i of seed) if (i >= 0 && i < N * N && a[i] > .3 && !L[i]) { L[i] = 1; st.push(i); } while (st.length) { const i = st.pop(), x = i % N; for (const j of [x ? i - 1 : -1, x < N - 1 ? i + 1 : -1, i - N, i + N]) if (j >= 0 && j < N * N && !L[j] && a[j] > .12) { L[j] = 1; st.push(j); } } for (let i = 0; i < a.length; i++) if (!L[i]) a[i] = 0; }
/* v275, ses mots : « la colonne, c'est plusieurs os […] elle peut être incurvée ». Aucun modèle ne donne les vertèbres de profil : on lit la ligne de son dos sur la silhouette, du bassin
   aux épaules, tous les 5 %. Là où un bras passe devant ou derrière, on ne lit pas. Rend l'écart du dos à une ligne droite, au tiers et aux deux tiers (en part du buste). */
function cutBack(M, T, U, at, dir) {
  const md = (i, j) => { const A = at(i), B = at(j); return [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; }, H = md(23, 24), S = md(11, 12), dx = S[0] - H[0], dy = S[1] - H[1], tl = Math.hypot(dx, dy); if (tl < 20) return null; const u = [dx / tl, dy / tl], n = dir > 0 ? [u[1], -u[0]] : [-u[1], u[0]], L = [];
  const dS = (p, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], s = clamp(((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / (vx * vx + vy * vy || 1), 0, 1); return Math.hypot(p[0] - a[0] - s * vx, p[1] - a[1] - s * vy); };
  for (let t = .05; t <= 1.001; t += .05) { const c = [H[0] + dx * t, H[1] + dy * t]; let d = 0, e = null; for (; d < .45 * U; d++) { const x = Math.round(c[0] + n[0] * d), y = Math.round(c[1] + n[1] * d); if (x < 1 || y < 1 || x > T - 2 || y > T - 2) break; if (M[y * T + x] < .5) { e = [x, y]; break; } }
    if (!e || d < .03 * U) continue; if ([0, 1].some(o => dS(e, at(13 + o), at(15 + o)) < .085 * U || t < .8 && dS(e, at(11 + o), at(13 + o)) < .1 * U || dS(e, at(23 + o), at(25 + o)) < .06 * U)) continue; L.push([t, d / tl]); }
  const w = (a, b) => { const Q = L.filter(x => x[0] >= a && x[0] <= b); return Q.length < 2 ? null : [Q.reduce((s, x) => s + x[0], 0) / Q.length, Q.reduce((s, x) => s + x[1], 0) / Q.length]; }, a = w(.04, .21), b = w(.88, 1.01), l = w(.24, .43), h = w(.57, .77); if (!a || !b || !l && !h) return null;
  const off = (x, lo, hi) => x ? +clamp(x[1] - a[1] - (b[1] - a[1]) * (x[0] - a[0]) / (b[0] - a[0]), lo, hi).toFixed(3) : 0; return [off(l, -.08, .08), off(h, -.04, .12)];
}
/* ================= v275 : le reconnaître, lui =================
   Oscar : « s'il y a plusieurs personnes qui partent au même top, derrière moi, dans la même couleur, ça porte à confusion […] vraiment rechercher mon corps à moi ».
   Dans chaque vidéo, les images où il est seul apprennent qui il est : la couleur de ses avant-bras, de ses mollets et de ses chaussures, et la longueur de ses membres.
   Ensuite chaque image est vérifiée, membre par membre. Un avant-bras noir, une chaussure jaune, une tête trop loin des épaules : ce membre est à l'autre. On reprend alors le même
   membre lu autrement (le modèle relit l'image à plusieurs distances), sinon une image voisine, sinon rien : jamais une image avec le bras d'un autre. */
function meCol(px, T, A, B, a, b) { const R = [[], [], []]; for (let k = 0; k <= 10; k++) { const s = a + (b - a) * k / 10, x = Math.round(A[0] + (B[0] - A[0]) * s), y = Math.round(A[1] + (B[1] - A[1]) * s); if (x < 1 || y < 1 || x > T - 2 || y > T - 2) continue; for (const o of [0, 1, -1]) { const i = 4 * (y * T + x + o); for (let c = 0; c < 3; c++) R[c].push(px[i + c]); } } return R[0].length < 9 ? null : R.map(z => z.sort((x, y) => x - y)[z.length >> 1]); }
// L'écart de deux couleurs : la clarté (en rapport, pour supporter l'ombre) et la teinte.
function meDif(a, b) { const l = c => Math.log((c[0] + c[1] + c[2]) / 3 + 8), s = (c, i) => (c[i] + 4) / (c[0] + c[1] + c[2] + 12); return Math.hypot(.9 * Math.max(0, Math.abs(l(a) - l(b)) - .25), 7 * (s(a, 0) - s(b, 0)), 7 * (s(a, 2) - s(b, 2))); }
function meRead(px, T, U, p, cx, cy, dir) {
  const at = j => [T / 2 + dir * (p[j][0] - cx) * U, T / 2 + (p[j][1] - cy) * U], ds = (a, b) => Math.hypot(p[a][0] - p[b][0], p[a][1] - p[b][1]), md = (a, b) => [(p[a][0] + p[b][0]) / 2, (p[a][1] + p[b][1]) / 2], E = md(7, 8), S0 = md(11, 12), H = md(23, 24);
  // Un avant-bras passé derrière son propre buste ne se lit pas.
  const hid = (a, b) => { const m = md(a, b), vx = S0[0] - H[0], vy = S0[1] - H[1], s = clamp(((m[0] - H[0]) * vx + (m[1] - H[1]) * vy) / (vx * vx + vy * vy || 1), 0, 1); return Math.hypot(m[0] - H[0] - s * vx, m[1] - H[1] - s * vy) < .17; };
  return {A: [0, 1].map(o => ({c: hid(13 + o, 15 + o) ? null : meCol(px, T, at(13 + o), at(15 + o), .25, .8), s: hid(13 + o, 15 + o) ? [] : [.1, .2, .3, .4, .5, .6, .7].map(k => meCol(px, T, at(13 + o), at(15 + o), k, k + .1)).filter(Boolean), l: [ds(11 + o, 13 + o), ds(13 + o, 15 + o)]})), L: [0, 1].map(o => ({c: meCol(px, T, at(25 + o), at(27 + o), .25, .8), f: meCol(px, T, at(27 + o), at(31 + o), .3, .9), l: [ds(23 + o, 25 + o), ds(25 + o, 27 + o)]})), h: Math.hypot(E[0] - S0[0], E[1] - S0[1])};
}
function meRef(L) {
  const ok = L.filter(q => q.im && q.me), one = ok.filter(q => q.mx < .05 && !(q.ov > .01)), G = one.length >= 3 ? one : ok; if (G.length < 3) return null; const mid = A => { const a = A.filter(Number.isFinite).sort((x, y) => x - y); return a.length ? a[a.length >> 1] : null; }, col = f => { const A = G.flatMap(f).filter(Boolean); return A.length < 4 ? null : [0, 1, 2].map(i => mid(A.map(c => c[i]))); };
  return {n: one.length, arm: col(q => q.me.A.map(a => a.c)), calf: col(q => q.me.L.map(a => a.c)), shoe: col(q => q.me.L.map(a => a.f)), la: [0, 1].map(i => mid(G.flatMap(q => q.me.A.map(a => a.l[i])))), ll: [0, 1].map(i => mid(G.flatMap(q => q.me.L.map(a => a.l[i])))), h: mid(G.filter(q => q.k !== 'set').map(q => q.me.h))};
}
// Les membres qui ne sont pas à lui : 'A0' 'A1' (bras), 'L0' 'L1' (jambes), 'H' (tête).
function meBad(m, R, k) {
  if (!m || !R) return []; const B = [], far = (c, r, t) => c && r && meDif(c, r) > t; for (const o of [0, 1]) { const a = m.A[o], l = m.L[o]; if (far(a.c, R.arm, .95) || a.s?.length > 4 && R.arm && a.s.filter(c => meDif(c, R.arm) > .8).length > .4 * a.s.length || a.l.some((z, i) => z > 1.45 * R.la[i])) B.push('A' + o); if (far(l.c, R.calf, .95) || far(l.f, R.shoe, 1.25) || l.l.some((z, i) => z > 1.35 * R.ll[i])) B.push('L' + o); } if (m.h > (k === 'set' ? 1.5 : 1.4) * R.h) B.push('H'); return B;
}
// Le plus grand écart entre deux lectures du même corps (coudes, poignets, genoux, chevilles, tête), gauche et droite échangeables.
function meGap(p, c) { const d = (i, j) => Math.hypot(p[i][0] - c[j][0], p[i][1] - c[j][1]), g = (a, b) => Math.min(Math.max(d(a, a), d(a + 1, a + 1), d(b, b), d(b + 1, b + 1)), Math.max(d(a, a + 1), d(a + 1, a), d(b, b + 1), d(b + 1, b))); return Math.max(g(13, 15), g(25, 27), Math.hypot((p[7][0] + p[8][0] - c[7][0] - c[8][0]) / 2, (p[7][1] + p[8][1] - c[7][1] - c[8][1]) / 2)); }
async function vCut(v, L, on) {
  const E = await veLoad(), C = await vCuts(v); if (!C) return; const todo = []; for (const p of L) { const q = C.L.find(x => x.i === p.i && x.k === p.k); if (!q) continue; if (q.im) { Object.assign(p, q); if (await on(p, q.im) === false) return; } else if (!q.no) todo.push([p, q]); } if (!todo.length) return;
  const blob = await E.vdbGet(v.id), lm = blob && await E.rcPoseSeg(); if (!lm) return; const el = E.anVidEl(blob), url = el.src, N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', {willReadFrequently: true});
  try { await new Promise(ok => { if (el.readyState >= 2) return ok(); el.onloadeddata = ok; setTimeout(ok, 6000); });
    const one = async q => { const xs = q.p.map(z => z[0]), ys = q.p.map(z => z[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 - .05; let w, b = null; await E.anSeek(el, q.t);
      const T = 384, W = Math.max(x1 - x0, y1 - y0) * 1.3 + .1, U = T / W, X0 = q.h + C.dir * cx * C.leg, Y0 = q.y + cy * C.leg, M = new Float32Array(T * T), M2 = new Float32Array(T * T), tc = document.createElement('canvas'); tc.width = tc.height = T; const tg = tc.getContext('2d', {willReadFrequently: true}); w = W; let ok = 0, bd = 9;
      const OT = [], CD = []; let tr = 0; for (const k of [1.3, 1.75, 1.12, 1.5, 1.2, 2]) { if (++tr > 3 && ok && bd <= .17) break; const z = Math.max(x1 - x0, y1 - y0) * k + .1, s = z * C.leg; g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.drawImage(el, X0 - s / 2, Y0 - s / 2, s, s, 0, 0, N, N); E.ANA.ts = Math.max(performance.now(), E.ANA.ts + 2000); const R = lm.detectForVideo(c, E.ANA.ts); b = null;
        R.landmarks.forEach((u, i) => { let d = 9; for (const w of [0, 1]) { let e = 0; for (const j of [11, 12, 23, 24, 25, 26, 27, 28]) { const m = w ? (j % 2 ? j + 1 : j - 1) : j; e += Math.hypot(u[m].x * z - z / 2 - C.dir * (q.p[j][0] - cx), u[m].y * z - z / 2 - (q.p[j][1] - cy)); } d = Math.min(d, e / 8); } if (!b || d < b.d) b = {d, i, m: R.segmentationMasks?.[i]}; });
        // v275 : chaque corps vu dans l'image, ramené au même repère. Le sien sert à corriger un membre pris chez un autre ; ceux des autres disent où ne pas découper.
        R.landmarks.forEach((u, i) => { const Q = u.map(o => [o.x * z - z / 2, o.y * z - z / 2]); if (b && i === b.i) { if (b.d <= .4) CD.push(Q); } else OT.push(Q); });
        if (b) bd = Math.min(bd, b.d); if (b?.m && b.d <= .4) { const mw = b.m.width, mh = b.m.height, a = b.m.getAsFloat32Array(), mc = document.createElement('canvas'); mc.width = mw; mc.height = mh; const mg = mc.getContext('2d'), im = mg.createImageData(mw, mh); for (let i = 0; i < a.length; i++) im.data[i * 4 + 3] = 255 * a[i]; mg.putImageData(im, 0, 0); tg.clearRect(0, 0, T, T); const e = T * z / W; tg.imageSmoothingQuality = 'high'; tg.drawImage(mc, (T - e) / 2, (T - e) / 2, e, e); const D = tg.getImageData(0, 0, T, T).data; for (let i = 0; i < M.length; i++) { const x = D[i * 4 + 3] / 255; if (x > M[i]) { M2[i] = M[i]; M[i] = x; } else if (x > M2[i]) M2[i] = x; } ok++; } R.close?.(); }
      { const rc = document.createElement('canvas'); rc.width = rc.height = T; const rg = rc.getContext('2d', {willReadFrequently: true}); rg.drawImage(el, X0 - W * C.leg / 2, Y0 - W * C.leg / 2, W * C.leg, W * C.leg, 0, 0, T, T); const px = rg.getImageData(0, 0, T, T).data, to = Q => Q.map(z => [cx + C.dir * z[0], cy + z[1]]);
        q.me = meRead(px, T, U, q.p, cx, cy, C.dir); q.cd = CD.slice(0, 6).map(Q => { const p = to(Q).map(z => [+z[0].toFixed(3), +z[1].toFixed(3)]); return {p, me: meRead(px, T, U, p, cx, cy, C.dir)}; }); }
      if (!ok || bd > .17) return null;
      // Le long des os, là où le modèle a laissé un trou.
      const at0 = j => [T / 2 + C.dir * (q.p[j][0] - cx) * U, T / 2 + (q.p[j][1] - cy) * U], at = at0, md = (i, j) => { const A = at(i), B = at(j); return [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; }; tg.clearRect(0, 0, T, T); tg.lineCap = tg.lineJoin = 'round'; tg.strokeStyle = tg.fillStyle = '#000'; const ln = (l, ...P) => { tg.lineWidth = l * U; tg.beginPath(); P.forEach((z, i) => i ? tg.lineTo(...z) : tg.moveTo(...z)); tg.stroke(); };
      // v275, ses mots : « tu me mets plus fin que je ne le suis […] je préfère un peu plus large […] on voit pas ma main ». De vraies largeurs de corps, du haut de la cuisse à la
      // cheville, les mains jusqu'au bout des doigts, le dos et les fesses. e : la marge autour. (unité : sa jambe, 87 cm pour 1,77 m)
      const full = (e, at = at0) => { const md = (i, j) => { const A = at(i), B = at(j); return [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; }; tg.clearRect(0, 0, T, T); const dot = (z, r) => { tg.beginPath(); tg.arc(z[0], z[1], (r + e) * U, 0, 7); tg.fill(); }, limb = (A, B, a, b, c) => { for (let k = 0; k <= 14; k++) { const s = k / 14; dot([A[0] + (B[0] - A[0]) * s, A[1] + (B[1] - A[1]) * s], s < .4 ? a + (b - a) * s / .4 : b + (c - b) * (s - .4) / .6); } }, far = (A, B, f) => [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f];
        for (const o of [0, 1]) { limb(at(23 + o), at(25 + o), .125, .11, .08); limb(at(25 + o), at(27 + o), .08, .085, .055); limb(at(27 + o), at(29 + o), .05, .05, .045); limb(at(27 + o), far(at(27 + o), at(31 + o), 1.15), .055, .05, .045); limb(at(29 + o), at(31 + o), .045, .045, .045); limb(at(11 + o), at(13 + o), .085, .075, .06); limb(at(13 + o), at(15 + o), .06, .06, .045); limb(at(15 + o), far(at(15 + o), md(17 + o, 19 + o), 2.1), .045, .06, .05); }
        const hd = md(7, 8), sh = md(11, 12), hp = md(23, 24); limb(hp, sh, .165, .15, .13); limb(sh, hd, .09, .08, .09); const hu = [hd[0] - sh[0], hd[1] - sh[1]], hl = Math.hypot(...hu) || 1; dot([hd[0] + hu[0] / hl * .03 * U, hd[1] + hu[1] / hl * .03 * U], .14); return tg.getImageData(0, 0, T, T).data; };
      // Vu à une seule distance et loin d'un os : c'est du décor (un filet entre les jambes, une barre).
      const body = e => { tg.clearRect(0, 0, T, T); for (const o of [0, 1]) { ln(.1 + e, at(23 + o), at(25 + o)); ln(.07 + e, at(25 + o), at(27 + o)); ln(.055 + e, at(27 + o), at(29 + o), at(31 + o), at(27 + o)); ln(.05 + e, at(11 + o), at(13 + o), at(15 + o)); } const hd = md(7, 8), sh = md(11, 12), hu = [hd[0] - sh[0], hd[1] - sh[1]], hl = Math.hypot(...hu) || 1; tg.beginPath(); tg.arc(hd[0] + hu[0] / hl * .05 * U, hd[1] + hu[1] / hl * .05 * U, (.115 + e / 2) * U, 0, 7); tg.fill(); return tg.getImageData(0, 0, T, T).data; }, B2 = full(.04), D = body(0);
      // v274 : un os posé sur du décor (le modèle a mélangé deux coureurs) : l'image n'est pas gardée, plutôt qu'une jambe qui n'existe pas.
      { let m = 0, a = 0; for (let i = 0; i < M.length; i++) if (D[i * 4 + 3] > 127) { a++; if (M[i] < .2) m++; } q.hl = +(m / (a || 1)).toFixed(3); if (q.hl > .06) return null; }
      for (let i = 0; i < M.length; i++) M[i] = Math.max(clamp(((ok < 2 || B2[i * 4 + 3] > 127 ? M[i] : M2[i]) - .2) / .6, 0, 1), D[i * 4 + 3] / 255);
      const O = document.createElement('canvas'); O.width = O.height = T; const og = O.getContext('2d', {willReadFrequently: true}); og.imageSmoothingQuality = 'high'; og.drawImage(el, X0 - W * C.leg / 2, Y0 - W * C.leg / 2, W * C.leg, W * C.leg, 0, 0, T, T);
      const im = og.getImageData(0, 0, T, T);
      // v274 : « une image collée juste derrière » : c'était le coureur d'à côté, pris dans la même forme. Beaucoup de matière loin de ses os : on ne garde que ce qui l'entoure.
      { const Z = full(.05); let far = 0, all = 0; for (let i = 0; i < M.length; i++) if (M[i] > .5) { all++; if (Z[i * 4 + 3] < 128) far++; } // Les autres corps reconnus dans l'image : ce qui est à eux et pas à lui s'en va. Il est au premier plan : là où les deux se croisent, c'est lui.
        const me0 = full(0); let ov = 0; for (const Q of OT) { const a2 = j => [T / 2 + Q[j][0] * U, T / 2 + Q[j][1] * U]; if ([11, 12, 23, 24].reduce((s, j) => s + Math.hypot(a2(j)[0] - at(j)[0], a2(j)[1] - at(j)[1]), 0) < .5 * U) continue; const D2 = full(.03, a2); for (let i = 0; i < M.length; i++) if (D2[i * 4 + 3] > 127 && M[i] > .5 && me0[i * 4 + 3] < 128) { M[i] = 0; ov++; } }
        q.ov = +(ov / (all || 1)).toFixed(3);
        if (q.mx = +(far / (all || 1)).toFixed(3), far > .05 * all || ov > .01 * all) { const Q = full(.012), R1 = new Float32Array(M.length); for (let i = 0; i < M.length; i++) R1[i] = Q[i * 4 + 3] / 255; const S1 = cutBox(R1, T, 3); for (let i = 0; i < M.length; i++) M[i] = Math.min(M[i], S1[i]); } }
      // Collé à un autre coureur : en position « prêt » on ne sait plus à qui est la tête ; et un avant-bras tout noir à côté d'un avant-bras clair est celui de l'autre. Pas d'image.
      if (q.mx > .1 && q.k === 'set') return null;
      // Collé à quelqu'un : au bord d'un avant-bras ou d'un mollet, un morceau d'une tout autre couleur que le membre est à l'autre (un collant noir derrière un mollet nu).
      if (q.mx > .03 || q.ov > .01) for (const [a, b, r] of [[13, 15, .06], [14, 16, .06], [25, 27, .085], [26, 28, .085]]) { const A = at(a), B = at(b), vx = B[0] - A[0], vy = B[1] - A[1], l2 = vx * vx + vy * vy || 1, c = meCol(im.data, T, A, B, .2, .85); if (!c) continue; const R = (r + .03) * U, x0 = Math.max(0, Math.floor(Math.min(A[0], B[0]) - R)), x1 = Math.min(T - 1, Math.ceil(Math.max(A[0], B[0]) + R)), y0 = Math.max(0, Math.floor(Math.min(A[1], B[1]) - R)), y1 = Math.min(T - 1, Math.ceil(Math.max(A[1], B[1]) + R));
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const s = ((x - A[0]) * vx + (y - A[1]) * vy) / l2; if (s < .15 || s > .9) continue; const d = Math.hypot(x - A[0] - s * vx, y - A[1] - s * vy); if (d < .6 * r * U || d > R) continue; const i = y * T + x; if (M[i] > 0 && meDif([im.data[i * 4], im.data[i * 4 + 1], im.data[i * 4 + 2]], c) > 1.1) M[i] = 0; } }
      const A = cutEdge(im.data, M, T);
      // v275 : le filtre de bord ne travaille que sur le bord. Dedans, rien n'est percé ; dehors, il garde un fin contour plutôt que d'entamer le corps.
      { const B1 = new Float32Array(M.length); for (let i = 0; i < M.length; i++) B1[i] = M[i] > .5 ? 1 : 0; const I = cutBox(B1, T, 3); for (let i = 0; i < A.length; i++) A[i] = Math.max(Math.min(A[i], clamp(I[i] * 6, 0, 1)), clamp((I[i] - .55) / .3, 0, 1)); }
      q.sp = q.mx > .05 ? null : cutBack(M, T, U, at, C.dir); cutOne(A, T, [23, 24, 11, 12, 25, 26, 27, 28].map(j => { const z = at(j); return Math.round(z[1]) * T + Math.round(z[0]); })); for (let i = 0; i < A.length; i++) im.data[i * 4 + 3] = Math.min(im.data[i * 4 + 3], 255 * A[i]); og.putImageData(im, 0, 0);
      if (C.dir < 0) { tg.globalCompositeOperation = 'source-over'; tg.clearRect(0, 0, T, T); tg.save(); tg.translate(T, 0); tg.scale(-1, 1); tg.drawImage(O, 0, 0); tg.restore(); og.clearRect(0, 0, T, T); og.drawImage(tc, 0, 0); }
      const bl = await new Promise(ok => O.toBlob(ok, 'image/webp', .86)); Object.assign(q, {im: bl, x0: cx - w / 2, y0: cy - w / 2, w}); return bl; };
    const near = async (q, R) => { let bl = await one(q); if (bl && R && meBad(q.me, R, q.k).length) bl = null; for (const a of bl ? [] : q.nb || []) { const z = {...q, ...a}; if (globalThis.chrSane && !chrSane(z.p, q.k, '')) continue; bl = await one(z); if (bl && R && meBad(z.me, R, q.k).length) bl = null; if (bl) { Object.assign(q, z); break; } } return bl; };
    let cn = 0, stop = false; for (const [p, q] of todo) { const bl = await near(q); if (!bl) q.no = 1; Object.assign(p, q); if (++cn % 4 === 0) await E.vdbPut('c:' + v.id, C); if (await on(p, bl) === false) { stop = true; break; } }
    // Tout est découpé une fois : on sait maintenant à quoi il ressemble dans cette vidéo. Chaque image est vérifiée, et refaite si un membre n'est pas le sien.
    if (!C.me && !C.L.some(q => !q.im && !q.no)) { const R = meRef(C.L); if (R) for (const q of C.L) { const mix = q.mx > .06 || q.ov > .02, cd = q.cd || [], bad = meBad(q.me, R, q.k); if (mix && cd.length > 1 && !cd.some(c => meGap(q.p, c.p) < .26)) bad.push('?'); q.wb = bad.join(''); if (!bad.length && q.im) continue;
          // Une position entière relue par le modèle, qui lui ressemble membre par membre, et que deux lectures au moins donnent pareil.
          const keep = q.p, nb = q.nb, good = cd.find(c => !meBad(c.me, R, q.k).length && cd.filter(x => x !== c && meGap(x.p, c.p) < .1).length >= (mix ? 2 : 1)); q.im = null; let bl = null;
          if (good && globalThis.chrSane?.(good.p, q.k, '')) { q.p = good.p; q.nb = []; bl = await near(q, R); q.nb = nb; if (bl) q.fx = 1; } if (!bl && !bad.includes('?')) { q.p = keep; bl = await near(q, R); } if (bl) delete q.no; else { q.p = keep; q.no = 1; delete q.im; } }
      C.me = R || 1; for (const q of C.L) { delete q.nb; delete q.cd; delete q.me; } }
    await E.vdbPut('c:' + v.id, C);
  } finally { URL.revokeObjectURL(url); el.remove(); }
}

/* ================= v265 : un défaut, son image, et la position à avoir =================
   Oscar : « que ce soit plus clair, quelques mots […] quand je clique, ça vient directement sur l'image en pause de l'endroit où il a vu ça, qu'il
   puisse entourer […] un bouton pour voir la position que je devrais avoir, par rapport à ma morphologie, ça dépend du moment de la course aussi ».
   · SAY : le défaut en quelques mots, sa valeur, celle à viser (la même limite que le calcul), et pourquoi.
   · dfAt : l'image où ça se voit, sur l'appui le plus proche de la valeur annoncée (jamais le pire, jamais le meilleur).
   · dfFix : son corps à cet instant, ses longueurs de cuisse, de tibia et de tronc ; seul l'angle en cause change, jusqu'au bord du bon repère de cette
     phase. Le pied au sol reste où il est. Ce n'est donc pas la course d'un autre. */
const isAcc = v => ['depart', 'acc'].includes(v.an?.ph) || !!v.an?.sled, cmLeg = x => Math.round(Math.abs(x) * .49 * (D.profile?.height || 177));
const SAY = {   // k : (valeur, départ ou accélération, bon ?) => [en quelques mots, toi, à viser, pourquoi]
  ct: (x, a, g) => [g ? 'Pied qui quitte vite le sol' : 'Pied trop longtemps au sol', Math.round(x * 1000) + ' ms', a ? '200 ms ou moins' : '110 ms ou moins', a ? 'Au départ, tu pousses fort, mais vite.' : 'À pleine vitesse, plus ton pied reste au sol, plus tu freines.'],
  fq: (x, a, g) => [g ? 'Beaucoup de pas par seconde' : 'Pas assez de pas par seconde', fx(x, 2) + ' pas/s', fx(a ? 4 : 4.4, 1) + ' ou plus', 'Des jambes plus rapides, sans raccourcir ton pas.'],
  td: (x, a, g) => a ? [g ? 'Pied posé sous toi' : 'Pied posé devant toi', cmLeg(x) + ' cm ' + (x > 0 ? 'devant la hanche' : 'derrière la hanche'), 'sous la hanche ou derrière', 'Devant la hanche, ton pied freine au lieu de pousser.'] : [g ? 'Pied posé près de toi' : 'Pied posé trop loin devant', cmLeg(x) + ' cm devant la hanche', cmLeg(.3) + ' cm ou moins', 'Trop loin devant, ton pied te freine à chaque pas.'],
  shin: (x, a, g) => a ? [g ? 'Tibia bien penché' : 'Tibia trop droit', Math.round(x) + '° vers l\'avant', '35° ou plus', 'Un tibia penché pousse vers l\'avant, pas vers le haut.'] : [g ? 'Tibia droit à la pose' : 'Pied devant le genou à la pose', x >= 0 ? Math.round(x) + '° vers l\'avant' : Math.round(-x) + '° vers l\'arrière', 'presque vertical', 'La cheville devant le genou freine et tire sur les ischios.'],
  knee: (x, a, g) => [g ? 'Genou solide à la pose' : x < 145 ? 'Genou trop plié à la pose' : 'Genou trop tendu à la pose', Math.round(x) + '°', '145 à 168°', x < 145 ? 'Un genou qui s\'écrase perd ton rebond.' : 'Une jambe raide devant toi freine et charge les ischios.'],
  sep: (x, a, g) => [g ? 'Genoux ensemble à la pose' : 'Jambe libre en retard', Math.round(x) + '° entre les cuisses', '20° ou moins', 'Quand ton pied se pose, l\'autre genou doit déjà être revenu.'],
  thigh: (x, a, g) => [g ? 'Genou haut' : 'Genou pas assez haut', Math.round(90 - x) + '° sous l\'horizontale', '20° ou moins', 'Un genou haut te laisse le temps de frapper le sol.'],
  trunk: (x, a, g) => [g ? 'Dos droit' : x > 0 ? 'Dos trop penché' : 'Dos trop en arrière', Math.round(Math.abs(x)) + '° vers l\'' + (x >= 0 ? 'avant' : 'arrière'), '0 à 10° vers l\'avant', x > 0 ? 'Trop penché, tes genoux ne montent plus.' : 'En arrière, ton pied se pose trop loin devant.'],
  trunk1: (x, a, g) => [g ? 'Corps bien penché à la sortie' : x < 40 ? 'Trop redressé à la sortie' : 'Trop couché à la sortie', Math.round(x) + '°', '40 à 60°', x < 40 ? 'Redressé, tu pousses vers le haut.' : 'Trop couché, ton pied n\'a plus le temps de passer.'],
  rise: (x, a, g) => [g ? 'Tu te redresses doucement' : 'Tu te redresses trop vite', fx(x, 1) + '° par appui', '2 à 4° par appui', 'Rester penché laisse plus d\'appuis pour accélérer.'],
  heel: (x, a, g) => [g ? 'Talon qui rase le sol' : 'Talon qui monte trop', 'genou fermé à ' + Math.round(x) + '°', '55° ou plus', 'Au départ, un pied bas revient plus vite devant.'],
  ank: (x, a, g) => [g ? 'Pointe de pied relevée' : 'Pointe de pied qui tombe', Math.round(x) + '°', '95 à 110°', 'Un pied armé rebondit au lieu de s\'écraser.'],
  hipx: (x, a, g) => a ? [g ? 'Poussée complète' : 'Poussée pas finie', Math.round(Math.abs(x)) + '° ' + (x < 0 ? 'devant' : 'derrière'), '25° ou plus derrière', 'Finis de pousser derrière toi avant de ramener la jambe.'] : [g ? 'Pied qui repart vite' : 'Pied qui traîne derrière', Math.round(Math.abs(x)) + '° ' + (x < 0 ? 'devant' : 'derrière'), '22° ou moins derrière', 'À pleine vitesse, pousser trop longtemps met ta jambe en retard.'],
  rk: (x, a, g) => [g ? 'Talon près de la fesse' : 'Talon trop loin de la fesse', 'genou fermé à ' + Math.round(x) + '°', '45° ou moins', 'Une jambe courte revient plus vite.'],
  arm: (x, a, g) => [g ? 'Grands mouvements de bras' : 'Bras trop courts', Math.round(x) + '°', '90° ou plus', 'Tes bras équilibrent tes jambes.'],
  elb: (x, a, g) => [g ? 'Coudes bien pliés' : x > 100 ? 'Coudes trop ouverts' : 'Coudes trop fermés', Math.round(x) + '°', '70 à 115°', 'Autour de 90°, tes bras vont vite sans se crisper.'],
  head: (x, a, g) => [g ? 'Tête dans l\'axe du dos' : 'Tête relevée', x > -20 ? 'alignée' : 'relevée de ' + Math.round(-x) + '°', 'dans l\'axe du dos', 'La tête relevée redresse tout le corps.'],
  sym: (x, a, g, r) => { const m = /G (\d+) · D (\d+)/.exec(r.txt) || [], l = +m[1] > +m[2]; return [g ? 'Gauche et droite pareils' : `Pied ${l ? 'gauche' : 'droit'} plus longtemps au sol`, m[1] ? `gauche ${m[1]} ms, droite ${m[2]} ms` : Math.round(x) + ' % d\'écart', '8 % d\'écart au plus', 'Une jambe travaille moins que l\'autre.']; },
  set: (x, a, g) => [g ? 'Épaules bien placées' : 'Épaules à replacer', Math.round(Math.abs(x) * 100) + ' % du bras ' + (x > 0 ? 'devant' : 'derrière'), 'juste au-dessus des mains', 'Tes bras portent, tes jambes poussent.']};
function say(v, r) { const x = +r.v, f = v?.kind !== 'lift' && SAY[r.k]; if (!f || !Number.isFinite(x)) return {t: r.n, me: String(r.txt).split(' · ')[0], but: r.ref || '', why: ''}; const o = f(x, isAcc(v), r.lvl === 'good', r); return {t: o[0], me: o[1], but: o[2], why: o[3]}; }
// L'image et l'endroit. J : les points du corps à entourer.
function dfAt(v, K, r) {
  const St = keySteps(v, K).filter(x => x.i != null), k = r.k, S2 = VE.AN_SIDE, x0 = +r.v; if (!St.length) return null; const G = v.an?.go, sl = vSl(v), W = K.P.W;
  if (k === 'set') { if (G?.s == null) return null; const i = K.near(G.s * sl); return {i, s: 'G', J: [11, 12, 15, 16]}; }
  const inn = St.filter(x => { const c = K.hip(x.f)[0]; return c > .1 * W && c < .9 * W; }), Q = inn.length ? inn : St, by = f => Q.reduce((a, b) => Math.abs(f(b) - x0) < Math.abs(f(a) - x0) ? b : a), rng = x => { const n = St[x.i + 1], e = n ? n.f : Math.min(K.L.length - 1, x.e + Math.round(.12 * sl / K.P.step)); return K.I.filter(i => i >= x.f && i <= e); }, top = (R, f) => R.length ? R.reduce((a, b) => f(b) > f(a) ? b : a) : null;
  const pose = (x, J) => ({i: x.f, s: x.s, x, J}), leg = (s, ...n) => n.map(j => S2[s][j]);
  if (k === 'td' || k === 'ank') { const x = by(z => z[k] ?? 99); return pose(x, leg(x.s, 'ank', 'toe', 'heel')); }
  if (k === 'shin') { const x = by(z => z.shin ?? 99); return pose(x, leg(x.s, 'knee', 'ank')); }
  if (k === 'knee') { const x = by(z => z.knee ?? 999); return pose(x, leg(x.s, 'knee')); }
  if (k === 'sep') { const x = by(z => z.sep ?? 999); return pose(x, leg(K.far(x.s), 'knee')); }
  if (k === 'trunk') { const x = by(z => z.trunk ?? 99); return pose(x, [11, 12, 23, 24]); }
  if (k === 'trunk1') return pose(St[0], [11, 12, 23, 24]);
  if (k === 'rise') return pose(St[Math.min(3, St.length - 1)], [11, 12, 23, 24]);
  if (k === 'hipx') { const x = by(z => z.hipx ?? 99); return {i: x.e, s: x.s, x, J: leg(x.s, 'hip', 'knee')}; }
  if (k === 'ct') { const x = by(z => z.ct ?? 9); return {i: x.e, s: x.s, x, J: leg(x.s, 'ank', 'toe', 'heel')}; }
  if (k === 'sym') { const m = /G (\d+) · D (\d+)/.exec(r.txt) || [], s = +m[1] > +m[2] ? 'G' : 'D', T = Q.filter(z => z.s === s); if (!T.length) return null; const x = T.reduce((a, b) => Math.abs((b.ct || 9) * 1000 - (s === 'G' ? m[1] : m[2])) < Math.abs((a.ct || 9) * 1000 - (s === 'G' ? m[1] : m[2])) ? b : a); return {i: x.e, s, x, J: leg(s, 'ank', 'toe', 'heel')}; }
  if (k === 'thigh' || k === 'rk' || k === 'heel') { const f = k === 'thigh' ? (i, o) => K.thigh(i, o) : (i, o) => -K.knee(i, o), want = k === 'thigh' ? x0 : -x0; let b = null; for (const x of Q) { const o = K.far(x.s), i = top(rng(x), z => f(z, o)); if (i == null) continue; const e = Math.abs(f(i, o) - want); if (!b || e < b.e) b = {e, i, s: o, x, J: k === 'thigh' ? leg(o, 'knee') : leg(o, 'heel', 'ank')}; } return b; }
  if (k === 'arm' || k === 'elb') { const x = by(z => z.elb ?? 999), s = K.L[x.f][13][2] >= K.L[x.f][14][2] ? 'G' : 'D'; return {i: x.f, s, x, J: leg(s, 'el', 'wr')}; }
  if (k === 'head') { const x = Q[0]; return pose(x, [0, 7, 8]); }
  if (k === 'fq') { const x = Q[Q.length >> 1]; return {i: x.f, s: x.s, x, J: [27, 28, 31, 32]}; }
  return pose(Q[Q.length >> 1], [23, 24]);
}
// Son corps, avec le seul angle à changer. null : rien à montrer (la fréquence n'est pas une position).
function dfFix(v, K, r, m) {
  const p = K.P.F[m.i].p || K.L[m.i]; if (!p || r.lvl === 'good') return null; const q = p.map(z => z.slice()), d = K.dir, S2 = VE.AN_SIDE, k = r.k, a = isAcc(v), R = Math.PI / 180, vec = (l, t) => [Math.sin(t * R) * d * l, Math.cos(t * R) * l], len = (i, j) => Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]);
  const Z = S2[m.s], O = S2[K.far(m.s)], mv = (J, dx, dy) => { for (const j of J) { q[j][0] += dx; q[j][1] += dy; } }, foot = z => [z.heel, z.toe], turn = (J, c, g) => { const A = g * R * d, co = Math.cos(A), si = Math.sin(A); for (const j of J) { const x = q[j][0] - c[0], y = q[j][1] - c[1]; q[j][0] = c[0] + x * co - y * si; q[j][1] = c[1] + x * si + y * co; } };
  // Lus sur l'image montrée, sans lissage : la position dessinée part exactement de la sienne.
  const ang = (x, y) => Math.atan2(x * d, y) / R, tOf = z => ang(p[z.knee][0] - p[z.hip][0], p[z.knee][1] - p[z.hip][1]), sOf = z => ang(p[z.knee][0] - p[z.ank][0], p[z.ank][1] - p[z.knee][1]), hpt = [(p[23][0] + p[24][0]) / 2, (p[23][1] + p[24][1]) / 2], spt = [(p[11][0] + p[12][0]) / 2, (p[11][1] + p[12][1]) / 2], tk = ang(spt[0] - hpt[0], hpt[1] - spt[1]);
  const th = tOf(Z), sh = sOf(Z), UP = [...Array(23).keys()];
  // La jambe d'un côté, posée depuis la hanche (cuisse t, tibia b, comptés depuis la verticale vers l'avant).
  const down = (z, t, b) => { const kn = vec(len(z.hip, z.knee), t), an = vec(len(z.knee, z.ank), b), ax = q[z.ank][0], ay = q[z.ank][1]; q[z.knee][0] = q[z.hip][0] + kn[0]; q[z.knee][1] = q[z.hip][1] + kn[1]; q[z.ank][0] = q[z.knee][0] + an[0]; q[z.ank][1] = q[z.knee][1] + an[1]; mv(foot(z), q[z.ank][0] - ax, q[z.ank][1] - ay); };
  // La même, depuis le pied au sol : c'est le corps qui se place au-dessus.
  const up = (z, t, b) => { const kn = vec(len(z.hip, z.knee), t), an = vec(len(z.knee, z.ank), b), hx = q[z.ank][0] - an[0] - kn[0] - q[z.hip][0], hy = q[z.ank][1] - an[1] - kn[1] - q[z.hip][1], o = z === Z ? O : Z; q[z.knee][0] = q[z.ank][0] - an[0]; q[z.knee][1] = q[z.ank][1] - an[1]; mv([...UP, z.hip, o.hip, o.knee, o.ank, ...foot(o)], hx, hy); };
  const reach = (z, dx) => { const l1 = len(z.hip, z.knee), l2 = len(z.knee, z.ank), fx1 = (q[z.heel][0] + q[z.toe][0]) / 2 - q[z.ank][0], X = q[z.hip][0] + dx * d - fx1, Y = q[z.ank][1], D2 = Math.min(.998 * (l1 + l2), Math.hypot(X - q[z.hip][0], Y - q[z.hip][1])), g = Math.atan2((X - q[z.hip][0]) * d, Y - q[z.hip][1]) / R, A = Math.acos(clamp((l1 * l1 + D2 * D2 - l2 * l2) / (2 * l1 * D2), -1, 1)) / R, B = Math.acos(clamp((l1 * l1 + l2 * l2 - D2 * D2) / (2 * l1 * l2), -1, 1)) / R; down(z, g + A, g + A - (180 - B)); };
  if (k === 'td') reach(Z, (a ? .02 : .27) * K.leg);
  else if (k === 'shin') up(Z, th, a ? -38 : 0);
  else if (k === 'knee') { const f = 180 - clamp(+r.v, 150, 163); up(Z, f - sh, -sh); }
  else if (k === 'sep') { const s0 = th, o0 = tOf(O), g = s0 + Math.sign(o0 - s0 || -1) * 14 - o0; turn([O.knee, O.ank, ...foot(O)], q[O.hip], -g); }
  else if (k === 'thigh') down(Z, 74, -sh);
  else if (k === 'trunk') turn(UP, hpt, clamp(tk, 2, 8) - tk);
  else if (k === 'trunk1') turn(UP, hpt, 45 - tk);
  else if (k === 'rise') { const s0 = K.trunk(keySteps(v, K)[0].f), w = s0 - 3 * m.x.i; if (w - tk < 2) return null; turn(UP, hpt, w - tk); }
  else if (k === 'heel' || k === 'rk') { const w = k === 'heel' ? 65 : 40; down(Z, th, th - (180 - w)); }
  else if (k === 'ank') turn(foot(Z), q[Z.ank], clamp(+r.v, 95, 108) - +r.v);
  else if (k === 'hipx' || k === 'ct' || k === 'sym') { const w = a ? -28 : -18; if (a) down(Z, Math.min(th, w), Math.min(th, w) - 12); else { const g = Math.max(th, w); down(Z, g, g - Math.max(20, th + sh)); } }
  else if (k === 'elb' || k === 'arm') { const e = q[Z.el], s = q[Z.sh], w = q[Z.wr], u = Math.atan2(s[1] - e[1], s[0] - e[0]), y = Math.atan2(w[1] - e[1], w[0] - e[0]); let t = y - u; while (t > Math.PI) t -= 2 * Math.PI; while (t < -Math.PI) t += 2 * Math.PI; const l = len(Z.el, Z.wr), n = u + Math.sign(t || 1) * Math.PI / 2; w[0] = e[0] + Math.cos(n) * l; w[1] = e[1] + Math.sin(n) * l; }
  else if (k === 'head') turn([...Array(11).keys()], spt, Math.min(25, -(+r.v)) - 6);
  else return null;
  return q.flat().every(Number.isFinite) ? q : null;
}
const dfRow = k => VP.cur && anRowsOf(VP.cur).find(r => r.k === k);
// On y va : l'image en pause, de près, l'endroit entouré.
function dfGo(k) {
  const v = VP.cur, K = kitNow(), r = dfRow(k); if (!v || !K || !VP.el || !r) return false; const m = dfNear(v, K, r, dfAt(v, K, r)); if (!m || m.i == null) return false;
  if (VX.msr) { VX.msr = null; msrOff(); } VX.ang = VX.angA = false; VX.df = {k, m, t: K.P.F[m.i].t, on: false, fix: dfFix(v, K, r, m), r}; VP.el.pause(); if (k === 'fq') zoomTo(false); else if (zoomWorth(K) || VX.zoom) zoomTo(true); vGo(VX.df.t); return true;
}
ACT.vDf = el => { hap('tick'); if (!dfGo(el.dataset.arg)) { toast(VP.el ? 'Pas d\'image pour ce point' : 'La vidéo n\'est pas sur ce téléphone'); return; } vidRe(); vTop(); };
ACT.vDfX = () => { hap('tick'); VX.df = null; vidRe(); vidDraw(); };
ACT.vDfI = () => { const f = VX.df; if (!f) return; hap('tick'); f.on = !f.on; VP.el?.pause(); vGo(f.t); vidRe(); vidDraw(); };
const DFC = '#30D158';
function dfDraw(g, m, t, W, H) {
  const f = VX.df, K = kitNow(); if (!f || !K || Math.abs(t - f.t) > .6 * K.P.step) return; const p = f.on && f.fix ? f.fix : K.P.F[f.m.i].p || K.L[f.m.i], J = f.m.J.map(j => p[j]).filter(Boolean); if (!J.length) return;
  if (f.on && f.fix) { g.lineCap = 'round'; for (const [w, c] of [[8, 'rgba(0,0,0,.55)'], [5, DFC]]) { g.strokeStyle = c; g.lineWidth = w; for (const [a, b] of SEG) { g.beginPath(); g.moveTo(m.X(f.fix[a][0]), m.Y(f.fix[a][1])); g.lineTo(m.X(f.fix[b][0]), m.Y(f.fix[b][1])); g.stroke(); } } }
  const s = say(VP.cur, f.r), c = f.r.lvl === 'good' || f.on ? DFC : '#FF453A', M = dfMark(f, K, p, z => [m.X(z[0]), m.Y(z[1])], K.tall * m.k), two = (w, d) => { for (const [e, z] of [[w + 3, 'rgba(0,0,0,.5)'], [w, c]]) { g.strokeStyle = z; g.lineWidth = e; d(); g.stroke(); } }; let T = null; g.lineCap = g.lineJoin = 'round';
  for (const o of M || []) {
    if (o.dash) { g.setLineDash([6, 7]); g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(...o.dash[0]); g.lineTo(...o.dash[1]); g.stroke(); g.setLineDash([]); }
    if (o.ln) two(4, () => { g.beginPath(); o.ln.forEach((z, i) => i ? g.lineTo(...z) : g.moveTo(...z)); });
    // Une distance : un trait, un petit arrêt à chaque bout.
    if (o.len) { const [A, B] = o.len, L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, nx = -(B[1] - A[1]) / L * 8, ny = (B[0] - A[0]) / L * 8; two(4, () => { g.beginPath(); g.moveTo(...A); g.lineTo(...B); for (const z of [A, B]) { g.moveTo(z[0] - nx, z[1] - ny); g.lineTo(z[0] + nx, z[1] + ny); } }); T = T || {x: (A[0] + B[0]) / 2, y: Math.max(A[1], B[1]) + 26}; }
    // Un angle : la part entre les deux traits.
    if (o.arc) { const [C, A, B, R] = o.arc, a0 = Math.atan2(A[1] - C[1], A[0] - C[0]); let d = Math.atan2(B[1] - C[1], B[0] - C[0]) - a0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; g.fillStyle = c; g.globalAlpha = .35; g.beginPath(); g.moveTo(...C); g.arc(C[0], C[1], R, a0, a0 + d, d < 0); g.closePath(); g.fill(); g.globalAlpha = 1; two(3, () => { g.beginPath(); g.arc(C[0], C[1], R, a0, a0 + d, d < 0); }); T = T || {C, h: a0 + d / 2, R}; }
  }
  if (!M) { const xs = J.map(z => m.X(z[0])), ys = J.map(z => m.Y(z[1])), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, R = Math.max(26, Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2 + .09 * K.tall * m.k), up = cy - R - 18 > 12; two(4, () => { g.beginPath(); g.arc(cx, cy, R, 0, 7); }); T = {x: cx, y: up ? cy - R - 18 : cy + R + 18}; }
  const tx = f.on ? s.but : M?.lab || s.me; if (T.C) { g.font = '700 13px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif'; const cs = Math.cos(T.h), r = T.R + 20 + Math.abs(cs) * (g.measureText(cvT(tx)).width / 2 + 7); T = {x: T.C[0] + cs * r, y: T.C[1] + Math.sin(T.h) * r}; }
  pills(g, [{...T, t: tx, c}], W, H);
}
// v266, ses mots : « des longueurs de foulée : un trait avec la distance […] soit des ronds, soit des lignes, des tout petits schémas très simples ».
// Une distance se montre par un trait, un angle par ses deux côtés, le reste par un rond (rien : le rond). S : du corps vers l'écran, h : sa taille à l'écran.
// L'angle tel qu'il est sur l'image, dans le même sens que la valeur annoncée. null : ce point n'est pas un angle.
function dfAng(k, K, p, s) {
  const Z = VE.AN_SIDE[s], O = VE.AN_SIDE[K.far(s)], d = K.dir, R = 180 / Math.PI, A = VE.anA3, dn = (a, b) => Math.atan2((p[b][0] - p[a][0]) * d, p[b][1] - p[a][1]) * R, md = (a, b) => [(p[a][0] + p[b][0]) / 2, (p[a][1] + p[b][1]) / 2]; if (!Z) return null;
  if (k === 'shin') return Math.atan2((p[Z.knee][0] - p[Z.ank][0]) * d, p[Z.ank][1] - p[Z.knee][1]) * R; if (k === 'trunk' || k === 'trunk1') { const h = md(23, 24), t = md(11, 12); return Math.atan2((t[0] - h[0]) * d, h[1] - t[1]) * R; }
  if (k === 'thigh' || k === 'hipx') return dn(Z.hip, Z.knee); if (k === 'knee' || k === 'heel' || k === 'rk') return A(p[Z.hip], p[Z.knee], p[Z.ank]); if (k === 'sep') return Math.abs(dn(Z.hip, Z.knee) - dn(O.hip, O.knee)); if (k === 'ank') return A(p[Z.knee], p[Z.ank], p[Z.toe]); if (k === 'elb') return A(p[Z.sh], p[Z.el], p[Z.wr]); return null;
}
// v266 : l'image doit montrer le chiffre écrit. Autour de l'appui (2 images de chaque côté), puis sur les autres appuis, on prend celle où l'angle se voit tel quel.
function dfNear(v, K, r, m) {
  if (!m || m.i == null || !m.x) return m; const e = (i, s) => { const p = K.P.F[i]?.p; if (!p) return 1e9; const a = dfAng(r.k, K, p, s); return a == null ? null : Math.abs(a - (r.k === 'hipx' ? -Math.abs(+r.v) * (+r.v < 0 ? -1 : 1) : +r.v)); }, e0 = e(m.i, m.s); if (e0 == null || e0 <= 5) return m;
  const St = keySteps(v, K).filter(x => x.i != null), one = r.k === 'trunk1', W = K.P.W; let b = {e: e0, i: m.i, s: m.s, x: m.x};
  for (const x of one ? [m.x] : St) { const c = K.hip(x.f)[0]; if (c < .08 * W || c > .92 * W) continue; const s = m.s === m.x.s ? x.s : K.far(x.s), i0 = x.f + (m.i - m.x.f); for (let q = -2; q <= 2; q++) { const z = e(i0 + q, s); if (z != null && z + Math.abs(q) * 1.5 + (x === m.x ? 0 : 1) < b.e) b = {e: z + Math.abs(q) * 1.5, i: i0 + q, s, x}; } }
  const Z = VE.AN_SIDE, J = m.s === b.s ? m.J : m.J.map(j => { for (const s of ['G', 'D']) { const k = Object.keys(Z[s]).find(q => Z[s][q] === j); if (k) return Z[K.far(s)][k]; } return j; }); return {...m, i: b.i, s: b.s, x: b.x, J};
}
function dfMark(f, K, p, S, h) {
  // Le dessin ne montre pas ce chiffre (jambe cachée, valeur moyenne) : un rond, jamais un angle faux.
  if (!f.on) { const a = dfAng(f.k, K, p, f.m.s); if (a != null && Math.abs(Math.abs(a) - Math.abs(+f.r.v)) > 9) return null; }
  const k = f.k, x = f.m.x, Z = VE.AN_SIDE[f.m.s], O = VE.AN_SIDE[K.far(f.m.s)], d = K.dir, md = (a, b) => [(p[a][0] + p[b][0]) / 2, (p[a][1] + p[b][1]) / 2], hp = md(23, 24), sh = md(11, 12), R = clamp(.13 * h, 24, 60), l = K.leg, up = (z, q) => [z[0], z[1] - q * l], P = j => S(p[j]);
  if (k === 'td' && Z) { const ft = md(Z.heel, Z.toe), y = Math.max(p[Z.heel][1], p[Z.toe][1]) + .05 * l; return [{dash: [S(hp), S([hp[0], y + .04 * l])]}, {len: [S([hp[0], y]), S([ft[0], y])]}]; }
  if (k === 'fq' && !f.on) { // De la pose d'un pied à la pose du suivant, quand la caméra ne bouge pas.
    const St = keySteps(VP.cur, K), n = St[x.i + 1], len = +VP.cur.an?.key?.len, q = z => K.foot(z.f, z.s); if (!n) return null; const A = q(x), B = q(n), D = (B[0] - A[0]) * d / l; if (!(D > .9 && D < 3.4) || x.fx == null || n.fx == null) return null; const y = Math.max(A[1], B[1]) + .07 * l, M = [{len: [S([A[0], y]), S([B[0], y])]}]; if (len > .5) M.lab = `1 pas : ${fx(len, 2)} m`; return M; }
  if (k === 'shin' && Z) { const a = p[Z.ank]; return [{dash: [S(a), S(up(a, .62))]}, {ln: [S(a), P(Z.knee)]}, {arc: [S(a), S(up(a, .5)), P(Z.knee), R]}]; }
  if (k === 'trunk' || k === 'trunk1') return [{dash: [S(hp), S(up(hp, .75))]}, {ln: [S(hp), S(sh)]}, {arc: [S(hp), S(up(hp, .5)), S(sh), 1.3 * R]}];
  if (k === 'thigh' && Z) { const a = p[Z.hip], e = [a[0] + d * .6 * l, a[1]]; return [{dash: [S(a), S(e)]}, {ln: [S(a), P(Z.knee)]}, {arc: [S(a), S(e), P(Z.knee), 1.2 * R]}]; }
  if ((k === 'knee' || k === 'heel' || k === 'rk') && Z) return [{ln: [P(Z.hip), P(Z.knee), P(Z.ank)]}, {arc: [P(Z.knee), P(Z.hip), P(Z.ank), .8 * R]}];
  if (k === 'sep' && Z && O) return [{ln: [P(Z.knee), S(hp), P(O.knee)]}, {arc: [S(hp), P(Z.knee), P(O.knee), 1.2 * R]}];
  if (k === 'hipx' && Z) { const a = p[Z.hip], e = up(a, -.6); return [{dash: [S(a), S(e)]}, {ln: [S(a), P(Z.knee)]}, {arc: [S(a), S(e), P(Z.knee), 1.1 * R]}]; }
  if (k === 'ank' && Z) return [{ln: [P(Z.knee), P(Z.ank), P(Z.toe)]}, {arc: [P(Z.ank), P(Z.knee), P(Z.toe), .7 * R]}];
  if (k === 'elb' && Z) return [{ln: [P(Z.sh), P(Z.el), P(Z.wr)]}, {arc: [P(Z.el), P(Z.sh), P(Z.wr), .7 * R]}];
  return null;
}
// Ce qui ne se voit pas sur une image arrêtée (un temps, un rythme) : deux barres, la sienne et celle à viser.
function dfBars(v, r) {
  const a = isAcc(v), x = +r.v, m = r.k === 'sym' ? /G (\d+) · D (\d+)/.exec(r.txt) : null, B = r.k === 'ct' ? [['Toi', x * 1000, Math.round(x * 1000) + ' ms'], ['À viser', a ? 200 : 110, (a ? 200 : 110) + ' ms']] : r.k === 'fq' ? [['Toi', x, fx(x, 2)], ['À viser', a ? 4 : 4.4, fx(a ? 4 : 4.4, 1)]] : m ? [['Gauche', +m[1], m[1] + ' ms'], ['Droite', +m[2], m[2] + ' ms']] : null; if (!B || !B.every(b => b[1] > 0)) return '';
  const mx = Math.max(B[0][1], B[1][1]), g = r.lvl === 'good', worse = m ? (B[0][1] > B[1][1] ? 0 : 1) : 0; return `<div class="dfs">${B.map((b, i) => `<div><span>${b[0]}</span><i><u class="${!g && i === worse ? 'no' : ''}" style="width:${Math.round(100 * b[1] / mx)}%"></u></i><b>${b[2]}</b></div>`).join('')}</div>`;
}
// La carte sous la vidéo : le défaut, toi, à viser, pourquoi, et le bouton.
function dfCard(v) {
  const f = VX.df; if (!f) return ''; const s = say(v, f.r), ok = f.r.lvl === 'good', X = typeof VS_SALLE !== 'undefined' && !ok ? VS_SALLE[f.k] : null, ex = ok ? [] : exoOf(f.k).slice(0, 2);
  return `<section class="card dfc${ok ? ' dfok' : ''}"><div class="dft"><h3>${esc(s.t)}</h3><button type="button" class="vcx in" data-act="vDfX" aria-label="Fermer">${'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg>'}</button></div>
    <div class="dfv"><span><small>Toi</small><b>${esc(s.me)}</b></span><span><small>${ok ? 'Le repère' : 'À viser'}</small><b>${esc(s.but)}</b></span></div>${dfBars(v, f.r)}${s.why && !ok ? `<p>${esc(s.why)}</p>` : ''}
    ${f.fix ? `<button type="button" class="btn${f.on ? ' ghost' : ''}" data-act="vDfI" aria-pressed="${f.on}">${f.on ? 'Revoir ma position' : 'Voir la bonne position'}</button>${f.on ? '<small class="dfn"><i></i>Ton corps, à cet instant de ta course : seul ce point change.</small>' : ''}` : ''}
    ${ex.length || X ? `<dl>${ex.length ? `<dt>Sur la piste</dt><dd>${ex.map(esc).join('<br>')}</dd>` : ''}${X ? `<dt>En salle</dt><dd>${esc(X[0])}</dd>` : ''}</dl>` : ''}</section>`;
}
const dfLi = (v, r) => { const s = say(v, r); return `<li class="${r.lvl === 'good' ? 'ok' : r.lvl === 'bad' ? 'bad' : 'fix'}"><button type="button" class="dfb" data-act="vDf" data-arg="${r.k}" aria-pressed="${VX.df?.k === r.k}"><span><b>${esc(s.t)}</b><small>${esc(s.me)}${r.lvl === 'good' ? '' : ` · vise ${esc(s.but)}`}</small></span>${vi('next')}</button></li>`; };

/* ---------- les images clés : départ, appuis, une foulée en 5 images ---------- */
const sureK = v => (+v.an?.prec || 33) <= 20 && v.an?.view?.q !== 'biais';
const kLv = (x, g, w, hi) => !Number.isFinite(x) ? null : hi ? (x >= g ? 'good' : x >= w ? 'warn' : 'bad') : (x <= g ? 'good' : x <= w ? 'warn' : 'bad');
const inR = (x, a, b, m = 8) => !Number.isFinite(x) ? null : x >= a && x <= b ? 'good' : x >= a - m && x <= b + m ? 'warn' : 'bad';
const deg = x => Number.isFinite(x) ? Math.round(x) + '°' : '–';
// Les appuis avec leurs instants (temps de la vidéo) : dernière image au sol, pose.
function keySteps(v, K) { const sl = vSl(v), A = v.an?.steps || []; return vStepsOf(v).map((x, i) => { const f = K.near(x.t * sl), e = Math.max(f, K.near((x.t + (x.ct || .1)) * sl - K.P.step)), q = x.fx != null ? [x.fx * K.P.W, x.fy * K.P.H] : null, d = s => q ? Math.hypot(K.foot(f, s)[0] - q[0], K.foot(f, s)[1] - q[1]) : 0, s = q && Math.abs(d('G') - d('D')) > .12 * K.leg ? (d('G') < d('D') ? 'G' : 'D') : x.s; return {...(A[i] || {}), ...x, i, s, f, e}; }); }
function keyBoard(v, K) {
  const ph = v.an?.sled ? 'acc' : v.an?.ph || 'vmax', St = keySteps(v, K), F = K.P.F, L = [], G = v.an?.go, sl = vSl(v), at = i => F[i].t;
  const pose = (x, id) => L.push({id, n: 'Pose ' + (x.i + 1), i: x.f, t: at(x.f), k: 'td', x}), decol = (x, id) => L.push({id, n: 'Décollage ' + (x.i + 1), i: x.e, t: at(x.e), k: 'off', x});
  if (ph === 'depart' && G) {
    if (G.s != null) { const i = K.near(G.s * sl); L.push({id: 'pret', n: 'Prêt', i, t: at(i), k: 'pret'}); }
    if (G.t != null) { const i = K.near(G.t * sl); L.push({id: 'sortie', n: 'Sortie', i, t: at(i), k: 'sortie'}); }
    const room = 6 - L.length, nb = room === 4 ? 2 : room, top = Math.max(0, St.length - nb), a = clamp(VX.k ?? 0, 0, top); if (room === 4) for (const x of St.slice(a, a + 2)) { pose(x, 'td' + x.i); decol(x, 'of' + x.i); } else for (const x of St.slice(a, a + room)) pose(x, 'td' + x.i);
    return {ph, title: 'Le départ, image par image', L, grid: 3, St, a, max: top, lab: top ? `appuis ${a + 1} ${nb === 2 ? 'et' : 'à'} ${a + nb}` : ''};
  }
  if (ph !== 'vmax') { const a = clamp(VX.k ?? 0, 0, Math.max(0, St.length - 3)), Q = St.slice(a, a + 3); Q.forEach(x => pose(x, 'td' + x.i)); Q.forEach(x => decol(x, 'of' + x.i)); return {ph: 'acc', title: 'Les appuis, image par image', L, grid: 3, St, a, max: Math.max(0, St.length - 3), lab: Q.length ? `appuis ${a + 1} à ${a + Q.length}` : ''}; }
  // Une foulée : du décollage d'un appui au soutien de l'appui suivant.
  const ok = St.map((x, i) => i + 1 < St.length && St[i + 1].t - x.t > .14 && St[i + 1].t - x.t < .7 ? i : -1).filter(i => i >= 0); if (!ok.length) return {ph, title: 'Une foulée', L, grid: 5, St, a: 0, max: 0, lab: ''};
  const cx = K.P.W / 2, cm = St.map(x => x.ct || 0).sort((a, b) => a - b)[St.length >> 1] || .1, dc = x => Math.min(1, Math.abs((x.ct || 0) - cm) / cm), bad = i => Math.abs(K.hip(St[i].f)[0] - cx) / K.P.W + dc(St[i]) + dc(St[i + 1]) + (K.thigh(St[i].e, St[i].s) > 5 ? 1 : 0);
  const j = VX.k != null && ok[clamp(VX.k, 0, ok.length - 1)] != null ? clamp(VX.k, 0, ok.length - 1) : ok.indexOf(ok.reduce((a, b) => bad(b) < bad(a) ? b : a)), x = St[ok[j]], y = St[ok[j] + 1];
  const rng = (a, b) => K.I.filter(i => i >= a && i <= b), best = (R, f) => R.length ? R.reduce((a, b) => f(b) < f(a) ? b : a) : null, i1 = x.e, i4 = Math.max(y.f, i1 + 1), air = rng(i1 + 1, i4 - 1), i2 = best(air, i => K.hip(i)[1]) ?? i1, i3 = best(air.filter(i => i >= i2), i => Math.abs(K.thigh(i, x.s))) ?? Math.max(i1, i4 - 1), i5 = best(rng(i4, Math.max(i4, y.e)), i => Math.abs(K.foot(i, y.s)[0] - K.hip(i)[0])) ?? i4;
  [['off', 'Décollage', i1, x], ['fly', 'Vol', i2, x], ['griff', 'Griffé', i3, y], ['td', 'Pose', i4, y], ['mid', 'Soutien', i5, y]].forEach(([k, n, i, s]) => L.push({id: k + ok[j], n, i, t: at(i), k, x: s, y: x}));
  return {ph, title: 'Ta foulée en 5 images', L, grid: 5, St, a: j, max: ok.length - 1, lab: `appui ${ok[j] + 1} puis ${ok[j] + 2}`};
}
// La position « prêt » : les 4 mêmes repères, les mêmes marges et la même consigne que l'outil « Position dans les blocs ». Repères discutés
// d'un auteur à l'autre (surtout le genou arrière) : à revoir, jamais « faux ».
function pretRead(G) {
  if (!G || G.kf == null) return []; const q = POS_R, one = (n, x, k, t, ref) => Number.isFinite(x) ? {n, t, ref, l: x >= q[k][0] && x <= q[k][1] ? 'good' : 'warn'} : null, r = k => q[k].join(' à ') + '°';
  return [one('Genou avant', G.kf, 'kF', deg(G.kf), r('kF')), one('Genou arrière', G.kr, 'kR', deg(G.kr), r('kR')), one('Épaules', G.sh, 'sh', `${Math.round(Math.abs(G.sh))} % du bras ${G.sh >= 0 ? 'devant les mains' : 'derrière les mains'}`, `jusqu'à ${q.sh[1]} % devant`),
    one('Hanches', G.tr, 'tr', G.tr >= 0 ? `${deg(G.tr)} plus hautes que les épaules` : `${deg(-G.tr)} plus basses que les épaules`, r('tr'))].filter(Boolean);
}
const dotOf = (ok, l) => `<span class="vdot ${ok && l ? (l === 'good' ? '' : l === 'warn' ? 'light' : 'flash') : 'none'}"></span>`;
const readRows = (R, ok) => R.map(r => `<div class="kfr">${dotOf(ok, r.l)}<span class="grow"><b>${r.n}</b> ${r.t}</span><span class="rf">${r.ref}</span></div>`).join('');
// Le départ, dans le résumé : la position « prêt », une seule consigne, puis la sortie.
function startCard(v) {
  const G = v.an?.go; if (!G || G.s == null) return ''; const R = pretRead(G), ok = v.an?.view?.q !== 'biais', a = ok && R.length === 4 ? posAdvice({sh: G.sh, tr: G.tr, kF: G.kf, kR: G.kr}) : null, slow = (+v.an?.prec || 33) > 20;
  return card('Ta position « prêt »', `${a != null ? `<p class="mid" style="margin:0 0 8px">${esc(a || 'Bonne position, garde-la')}</p>` : ''}${readRows(R, ok)}
    ${G.push ? `<div class="kfr"><span class="vdot none"></span><span class="grow"><b>Sortie</b> poussée de ${fx(G.push, 2)} s${slow ? ' environ' : ''}, corps à ${deg(G.line)} du sol</span><span class="rf">0,32 à 0,38 s · 45°</span></div>` : ''}
    ${ok ? '' : '<p class="tiny dim" style="margin:8px 0 0">Filmé de biais : les angles sont approchés, donc sans couleur.</p>'}
    ${VP.el && kitNow() ? `<div class="btns"><button type="button" class="btn ghost sm" data-act="vPret">Voir les images du départ</button></div>` : ''}`);
}
ACT.vPret = () => { VP.tab = 'imgs'; VX.sel = null; keySel(); vidRe(); vTop(); };
// Ce qu'on lit sur chaque image : 2 à 4 mesures, chacune avec son repère. Couleur seulement si la vidéo permet de juger.
function keyRead(v, K, o, ph) {
  const i = o.i, x = o.x, s = x?.s, G = v.an?.go, R = [], add = (n, t, ref, l) => R.push({n, t, ref, l: l || null}), acc = ph !== 'vmax', r = (a, b) => `${a} à ${b}`;
  if (o.k === 'pret') return pretRead(G);
  if (o.k === 'sortie') { const l = K.line(i, G.front || (K.foot(i, 'G')[1] > K.foot(i, 'D')[1] ? 'G' : 'D')); add('Corps aligné', deg(l), '160° ou plus', kLv(l, 160, 145, true)); if (G.line != null) add('Poussée vers l\'avant', deg(G.line) + ' du sol', 'environ 45°', null); if (G.push) add('Temps de poussée', fx(G.push, 2) + ' s', 'dans les blocs : 0,32 à 0,38 s', (+v.an.prec || 33) <= 20 ? kLv(G.push, .38, .42) : null); }
  else if (o.k === 'off') { const hx = -K.thigh(i, s), l = K.line(i, s); add('Cuisse arrière', deg(Math.abs(hx)) + (hx >= 0 ? ' derrière' : ' devant'), acc ? '25° ou plus' : '22° au plus', acc ? kLv(hx, 25, 15, true) : kLv(hx, 22, 30)); if (acc) add('Corps aligné', deg(l), '160° ou plus', kLv(l, 160, 145, true)); else add('Écart des cuisses', deg(K.gap(i)), 'environ 90°', null); }
  else if (o.k === 'fly') { const f = K.far(o.y.s), kn = K.knee(i, f); add('Genou avant', deg(kn), 'plus de 110°', kLv(kn, 110, 100, true)); add('Écart des cuisses', deg(K.gap(i)), 'environ 90°', null); }
  else if (o.k === 'griff') { const g = K.gap(i); add('Écart des cuisses', deg(g), '20 à 40°', inR(g, 20, 40, 12)); add('Dos', deg(K.trunk(i)) + ' vers l\'avant', '0 à 10°', inR(K.trunk(i), -3, 12)); }
  else if (o.k === 'td') { const td = x.td; if (acc) { const n = x.i + 1; add('Tibia', deg(x.shin ?? K.shin(i, s)) + ' vers l\'avant', n === 1 ? '40 à 50°' : n <= 3 ? '35° ou plus' : 'de moins en moins penché', n <= 3 ? kLv(x.shin, 35, 20, true) : null); add('Dos', deg(x.trunk) + ' vers l\'avant', n === 1 ? '40 à 50°' : n === 4 ? '30 à 40°' : '2 à 4° de moins à chaque appui', n === 1 ? kLv(x.trunk, 40, 30, true) : null); }
    else add('Écart des cuisses', deg(x.sep), '20° au plus', kLv(x.sep, 20, 35)); if (Number.isFinite(td)) add('Pied', `${Math.round(Math.abs(td) * 100)} % de la jambe ${td >= 0 ? 'devant la hanche' : 'derrière la hanche'}`, acc ? 'sous ou derrière la hanche' : '30 % au plus', acc ? kLv(td, .05, .15) : kLv(td, .3, .4)); }
  else if (o.k === 'mid') { const kn = K.knee(i, K.far(s)); add('Talon arrière', 'genou fermé à ' + deg(kn), '45° ou moins', kLv(kn, 45, 60)); add('Dos', deg(K.trunk(i)) + ' vers l\'avant', '0 à 10°', inR(K.trunk(i), -3, 12)); }
  return R;
}
const KEY_LOOK = {pret: 'Immobile, prêt à pousser sur les deux jambes.', sortie: 'Une seule ligne de la cheville à l\'épaule.', off: 'Finis ta poussée, le genou libre part devant.', fly: 'Le genou avant est haut, le pied reste sous lui.', griff: 'La jambe avant redescend vite vers l\'arrière.', td: 'Les deux genoux se rejoignent quand le pied touche.', mid: 'La hanche est au-dessus du pied, elle ne s\'écrase pas.'};
const keyOk = (v, k) => k === 'pret' ? v.an?.view?.q !== 'biais' : sureK(v);
const keyLv = (v, L, k) => { if (!keyOk(v, k)) return ''; const a = L.map(x => x.l).filter(Boolean); return a.includes('bad') ? 'bad' : a.includes('warn') ? 'warn' : a.length ? 'good' : ''; };
function imgsView(v) {
  const K = kitNow(); if (!K || !VP.el) return card('', `<p class="t" style="margin:0">${VP.el ? 'Refais l\'analyse pour voir les images clés.' : 'La vidéo n\'est pas sur ce téléphone : pas d\'images.'}</p>`);
  const B = keyBoard(v, K); if (!B.L.length) return card('', '<p class="t" style="margin:0">Pas assez d\'appuis trouvés sur cette vidéo.</p>');
  const sel = B.L.find(o => o.id === VX.sel), R = sel ? keyRead(v, K, sel, B.ph) : [], ok = sureK(v);
  const nav = B.max > 0 ? `<div class="kfn"><button type="button" class="prs" data-act="vKn" data-arg="-1" aria-label="Avant" ${B.a <= 0 ? 'disabled' : ''}>${vi('prev')}</button><span>${B.lab}</span><button type="button" class="prs" data-act="vKn" data-arg="1" aria-label="Après" ${B.a >= B.max ? 'disabled' : ''}>${vi('next')}</button></div>` : '';
  return (sel ? card('', `<p class="mid" style="margin:0 0 2px">${sel.n}</p><p class="small muted" style="margin:0 0 8px">${KEY_LOOK[sel.k]}</p>${readRows(R, keyOk(v, sel.k))}`, {cls: 'kfd'}) : '') + card(B.title, `${nav}<div class="kfs g${B.grid}">${B.L.map(o => { const l = keyLv(v, keyRead(v, K, o, B.ph), o.k); return `<button type="button" class="kf prs" data-act="vKf" data-arg="${o.id}" data-t="${o.t}" aria-pressed="${VX.sel === o.id}"><span class="ph"><img alt="" decoding="sync" data-kf="${o.id}"${VX.im[o.id] ? ` src="${VX.im[o.id]}"` : ' hidden'}></span><b>${l ? `<i class="${l}"></i>` : ''}${o.n}</b></button>`; }).join('')}</div>
    ${ok ? '' : `<p class="tiny dim" style="margin:10px 0 0">${v.an?.view?.q === 'biais' ? 'Filmé de biais : les angles sont approchés, donc sans couleur.' : `Filmé à ${Math.round(1000 / (+v.an?.prec || 33))} images/s : un angle peut bouger de 10 à 20° entre deux images, donc sans couleur. Au ralenti (240), tout devient juste.`}</p>`}
    <div class="btns"><button type="button" class="btn ghost sm" data-act="vKsh">${vi('share')}Garder la planche</button>${B.St.length >= 2 ? `<button type="button" class="btn ghost sm" data-act="vx_cmp">${vi('cmp')}Comparer</button>` : ''}</div>`);
}
ACT.vKf = el => { const id = el.dataset.arg, t = +el.dataset.t; if (!VP.el) return; VP.el.pause(); hap('tick'); if (VX.sel !== id) { VX.sel = id; angOn(true); } vGo(t); vidRe(); vTop(); };
// En ouvrant « Images », la première est déjà choisie : la vidéo s'y place, avec ses angles.
function keySel() { const v = VP.cur, K = kitNow(); if (!v || !K || !VP.el) return; const B = keyBoard(v, K); if (!B.L.length) return; const o = B.L.find(x => x.id === VX.sel) || B.L[0]; VX.sel = o.id; angOn(true); VP.el.pause(); vGo(o.t); }
ACT.vKn = el => { const B = keyBoard(VP.cur, kitNow()); VX.k = clamp(B.a + +el.dataset.arg, 0, B.max); VX.sel = null; hap('tick'); keySel(); vidRe(); };
// Découper les images dans la vidéo : même échelle, même ligne de sol, l'athlète au milieu.
function keyCrop(v, K, o, B) {
  const tall = B.grid === 5, h = tall ? Math.max(1.2 * K.tall, 2.2 * K.leg) : 2.3 * K.leg, w = tall ? h * .74 : h, b = K.box(o.i), St = B.St, near = St.length ? St.reduce((a, x) => Math.abs(x.f - o.i) < Math.abs(a.f - o.i) ? x : a) : null, gy = near?.fy != null ? near.fy * K.P.H : b[3];
  const s = Math.min(1, K.P.W / w, K.P.H / h), W = w * s, H = h * s; return {x: clamp((b[0] + b[2]) / 2 - W / 2, 0, K.P.W - W), y: clamp(Math.max(gy, tall ? 0 : b[3]) + .07 * h - H, 0, K.P.H - H), w: W, h: H};
}
async function keyFill() {
  const v = VP.cur, K = kitNow(); if (VP.tab !== 'imgs' || VP.st !== 'done' || !K || !VP.el || !v) return; const B = keyBoard(v, K), need = B.L.filter(o => !VX.im[o.id]); if (!need.length) return;
  const job = ++VX.job, E = VE, blob = await E.vdbGet(v.id); if (!blob || job !== VX.job) return; const el = E.anVidEl(blob), url = el.src;
  try { await new Promise(ok => { el.onloadeddata = ok; setTimeout(ok, 6000); });
    for (const o of need) { await E.anSeek(el, o.t); if (job !== VX.job || VP.cur?.id !== v.id) return; const c = keyCrop(v, K, o, B), cv = document.createElement('canvas'), H = B.grid === 5 ? 420 : 360; cv.height = H; cv.width = Math.round(H * c.w / c.h); const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, H); g.imageSmoothingQuality = 'high'; g.drawImage(el, c.x, c.y, c.w, c.h, 0, 0, cv.width, H);
      VX.im[o.id] = cv.toDataURL('image/jpeg', .86); const im = $(`[data-kf="${o.id}"]`); if (im) { im.src = VX.im[o.id]; im.hidden = false; } }
  } finally { URL.revokeObjectURL(url); el.remove(); }
}
// La planche en une seule image : les vues côte à côte, leur nom et leurs mesures.
ACT.vKsh = async () => {
  const v = VP.cur, K = kitNow(); if (!K) return; const B = keyBoard(v, K); if (B.L.some(o => !VX.im[o.id])) { toast('Les images arrivent, encore une seconde'); return; }
  const I = await Promise.all(B.L.map(o => new Promise(ok => { const m = new Image(); m.onload = () => ok(m); m.onerror = () => ok(null); m.src = VX.im[o.id]; }))), n = B.grid, cw = B.grid === 5 ? 300 : 400, rows = Math.ceil(B.L.length / n), ih = B.grid === 5 ? Math.round(cw / .74) : cw, M = B.L.map(o => keyRead(v, K, o, B.ph)), tx = 30 + 24 * Math.max(...M.map(m => m.length)) + 18, pad = 28, W = n * cw + 2 * pad, H = 96 + rows * (ih + 16 + tx) + 24, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), ft = (w, s) => { g.font = `${w} ${s}px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif`; };
  g.fillStyle = '#0B0D12'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; ft(800, 32); g.fillText(cvT(B.title), pad, 52); g.fillStyle = '#B4B4BC'; ft(600, 20); g.fillText([vTitle(v), fmtDM(v.d), B.lab].filter(Boolean).map(cvT).join(' · '), pad, 80);
  B.L.forEach((o, q) => { const x = pad + (q % n) * cw, y = 100 + Math.floor(q / n) * (ih + 16 + tx); if (I[q]) g.drawImage(I[q], x + 4, y, cw - 8, ih); g.fillStyle = '#fff'; ft(750, 22); g.fillText(cvT(o.n), x + 8, y + ih + 28); M[q].forEach((m, z) => { g.fillStyle = '#B4B4BC'; const t = `${cvT(m.n)} ${cvT(m.t)}`; let s = 16; do ft(500, s); while (g.measureText(t).width > cw - 20 && (s -= .5) > 10); g.fillText(t, x + 8, y + ih + 54 + z * 24); }); });
  const b = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', .92)), f = new File([b], `foulee-${v.d}.jpg`, {type: 'image/jpeg'});
  if (navigator.canShare?.({files: [f]}) && !(typeof isPC === 'function' && isPC())) { try { await navigator.share({files: [f]}); return; } catch (e) { if (e?.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('Planche enregistrée');
};

/* ---------- gauche et droite ---------- */
function sideCard(v) {
  const L = vStepsOf(v), A = v.an?.steps || [], g = L.map((x, i) => ({...(A[i] || {}), ...x})), S2 = s => g.filter(x => x.s === s), a = S2('G'), b = S2('D'); if (a.length < 2 || b.length < 2 || !VE || v.an?.read < .6) return ''; const acc = v.an?.ph !== 'vmax', fin = ctMs(v) <= 10;
  const pr = ctMs(v) / 1000, row = (n, k, f, lim, ms) => { const q = VE.anSides(g, k, acc); if (!q) return ''; const x = Math.max(0, q.G), y = Math.max(0, q.D), d = Math.abs(x - y), z = d / Math.max(x, y, 1e-6) * 100; return `<tr><td>${n}</td><td class="n">${f(x)}</td><td class="n">${f(y)}</td><td class="n ${d < lim ? 'dim' : k === 'ct' && fin ? (z <= 8 ? 'ok' : z <= 15 ? 'fix' : 'bad') : ''}">${d < lim ? 'égal' : ms ? f(d) : Math.round(z) + ' %'}</td></tr>`; };
  return card('Gauche et droite', `<table class="tbl"><tr><th></th><th class="n">gauche</th><th class="n">droite</th><th class="n">écart</th></tr>${row('Contact', 'ct', msTxt, pr)}${row('Vol', 'air', msTxt, pr, true)}${row('Pas', 'len', x => fx(x, 2) + ' m', .05)}</table>
    <p class="tiny dim" style="margin:8px 0 0">${fin ? 'Contact : moins de 8 % d\'écart, c\'est équilibré.' : `« Égal » : l'écart est plus petit que la précision (${ctMs(v)} ms à ${Math.round(1000 / (+v.an?.prec || 33))} images/s).`}${acc ? ' En accélération, chaque appui est comparé à ses deux voisins.' : ''}</p>
    ${kitNow() && VP.el ? `<div class="btns"><button type="button" class="btn ghost sm" data-act="vGD">${vi('cmp')}Voir les deux jambes</button></div>` : ''}`);
}
ACT.vGD = () => cmpOpen('GD');

/* ---------- comparer deux foulées : le même instant, à la même taille, côte à côte ou l'une sur l'autre ---------- */
const VC = {Z: null, mode: 'side', A: null, B: null, gd: false, p: 0, n: 0, pre: 0, play: 0, job: 0, busy: Promise.resolve(), msg: '', id: ''};
const cCol = X => VC.gd ? (X.side === 'G' ? '#64D2FF' : '#FF9F0A') : X === VC.A ? '#FF5A4E' : '#F2F2F7';
const cName = X => VC.gd ? (X.side === 'G' ? 'gauche' : 'droite') : VC.A.v.d === VC.B.v.d ? vTitle(X.v) : fmtDM(X.v.d);
const goOk = v => v?.an?.go?.s != null && v.an.go.t != null, // v252 : on ne compare que ce qui se compare : la même partie de course, le même départ, le même nombre d'images par seconde.
  cmpCap = (a, b) => Math.max(vCap(a), vCap(b)) / Math.min(vCap(a), vCap(b)) < 1.15, cmpBl = v => /^Blocs/.test(v.ses?.n || '') || goOk(v), cmpList = v => vlist().filter(x => x.id !== v.id && vRun(x) && x.an && !runOld(x) && vPh(x) === vPh(v) && cmpCap(x, v) && (vPh(v) !== 'depart' || cmpBl(x) === cmpBl(v)) && (vStepsOf(v).length && vStepsOf(x).length || goOk(v) && goOk(x))).sort((a, b) => (b.taken || 0) - (a.taken || 0));
async function cmpOpen(w) {
  const v = VP.cur; if (!v || !VP.P || !kitNow()) { toast('Refais l\'analyse pour comparer'); return; } VP.el?.pause(); hap('tick');
  Object.assign(VC, {A: null, B: null, gd: false, p: 0, play: 0, msg: 'Préparation…', id: ''});
  VC.Z = openSheet({title: 'Comparer', full: true, render: cmpView, after: cmpAfter, onClose: cmpStop}); const Z = VC.Z;
  const St = keySteps(v, kitNow()), gd = St.some(x => x.s === 'G') && St.some(x => x.s === 'D');
  VC.pick = !w; if (w) { VC.pick = !(await cmpWith(w)); if (VC.pick) cmpRe(); return; }
  // Il choisit la vidéo : la première image, son nom, sa date.
  VC.th = {}; VC.gdOk = gd; cmpRe(); for (const x of cmpList(v)) { const t = await VE.vdbGet('t:' + x.id).catch(() => null); if (VC.Z !== Z) return; if (t) { VC.th[x.id] = URL.createObjectURL(t); cmpRe(); } }
}
function cmpPickView(v) {
  const L = cmpList(v), n = `${PH_N[vPh(v)].toLowerCase()}, ${vCap(v)} images par seconde`;
  return `${VC.gdOk ? '<button type="button" class="btn ghost" data-act="cWith" data-arg="GD" style="margin:0 0 14px">Ma gauche et ma droite</button>' : ''}<p class="lbl" style="margin:0 0 8px">Tes vidéos pareilles : ${n}</p>${L.length ? `<div class="cpk">${L.map(x => `<button type="button" class="prs" data-act="cWith" data-arg="${x.id}"><i style="${VC.th?.[x.id] ? `background-image:url(${VC.th[x.id]})` : ''}"></i><b>${esc(vTitle(x))}</b><small>${fmtDM(x.d)} · ${esc(line(x))}</small></button>`).join('')}</div>` : card('', '<p class="t" style="margin:0">Pas encore d\'autre vidéo pareille.</p>')}`;
}
ACT.cPick = () => { VC.play = 0; VC.pick = true; if (!VC.th) VC.th = {}; cmpRe(); (async () => { for (const x of cmpList(VP.cur)) if (!VC.th[x.id]) { const t = await VE.vdbGet('t:' + x.id).catch(() => null); if (t && VC.Z) { VC.th[x.id] = URL.createObjectURL(t); cmpRe(); } } })(); };
const cmpRe = () => { if (VC.Z) sheetRender(VC.Z); };
async function cmpWith(id, quiet) {
  const v = VP.cur, Z = VC.Z, E = VE; let B = null, P2 = null, blob = null; const mk = (x, P, o) => { const K = bodyKit(x, P); return K && {v: x, K, St: keySteps(x, K), a: 0, im: new Map(), ...o}; };
  if (id === 'GD') { const A = mk(v, VP.P, {side: 'G'}); if (!A) return false; B = {...A, side: 'D'}; cmpFree(); Object.assign(VC, {gd: true, A, B, id}); }
  else { const x = vById(id); if (!x) return false; [P2, blob] = [await E.vdbGet('p:' + id), await E.vdbGet(id)]; if (VC.Z !== Z) return false; if (!P2 || !blob) { if (!quiet) toast('Cette vidéo n\'est pas sur ce téléphone'); return false; }
    const A = mk(v, VP.P, {}); B = mk(x, P2, {}); if (!A || !B || !(A.St.length && B.St.length || goOk(v) && goOk(x))) { if (!quiet) toast('Pas assez d\'appuis sur ces deux vidéos'); return false; } cmpFree(); Object.assign(VC, {gd: false, A, B, id}); }
  VC.p = 0; VC.msg = ''; cmpSeq(); cmpRe(); cmpFill(); return true;
}
// Les instants qui se correspondent : (prêt, sortie), puis pose et décollage de chaque appui. Entre deux, on avance au même rythme.
function cmpSeq() {
  const {A, B} = VC, Q = X => VC.gd ? X.St.filter(x => x.s === X.side) : X.St; for (const X of [A, B]) { X.Q = Q(X); X.a = clamp(X.a, 0, Math.max(0, X.Q.length - 1)); }
  const n = VC.gd ? 1 : Math.min(3, A.Q.length - A.a, B.Q.length - B.a); for (const X of [A, B]) { X.T = []; for (let j = 0; j < n; j++) { const x = X.Q[X.a + j]; X.T.push(x.f, x.e); } }
  const nx = X => n ? X.St[X.Q[X.a + n - 1].i + 1] : null; if (nx(A) && nx(B)) for (const X of [A, B]) X.T.push(nx(X).f);
  const go = X => !X.a && goOk(X.v); VC.pre = !VC.gd && go(A) && go(B) ? 2 : 0; if (VC.pre) for (const X of [A, B]) X.T.unshift(X.K.near(X.v.an.go.s * vSl(X.v)), X.K.near(X.v.an.go.t * vSl(X.v)));
  VC.n = A.T.length - 1; VC.p = clamp(VC.p, 0, VC.n);
}
const cIdx = (X, p) => { const j = clamp(Math.floor(p), 0, X.T.length - 1), F = X.K.P.F, a = F[X.T[j]].t, b = F[X.T[Math.min(j + 1, X.T.length - 1)]].t; return X.K.near(a + (b - a) * (p - j)); };
// L'appui en cours : la jambe qui pousse, l'autre, et le nom de l'instant.
function cLeg(X, p) {
  const j = Math.floor(p + 1e-6) - VC.pre; if (j < 0) { const f = X.v.an.go.front; return {s: f, o: X.K.far(f), air: 0, pre: 1, x: X.Q[X.a] || null}; }
  if (!X.Q.length) { const f = X.v.an.go.front; return {s: f, o: X.K.far(f), air: 1, x: null}; } const m = (X.T.length - VC.pre) >> 1, x0 = X.Q[X.a + Math.min(j >> 1, m - 1)], x = (j >> 1) >= m ? X.St[x0.i + 1] || x0 : x0; return {s: x.s, o: X.K.far(x.s), air: j % 2, x};
}
function cWhen(p) { const j = Math.round(p) - VC.pre, on = Math.abs(p - Math.round(p)) < .06, k = Math.floor(p + 1e-6) - VC.pre; if (on) return j === -2 ? 'Prêt' : j === -1 ? 'Sortie' : j % 2 ? 'Décollage' : 'Pose'; return k < -1 ? 'La poussée' : k < 0 ? 'Le 1er pas' : k % 2 ? 'En vol' : 'Au sol'; }
const cStepN = () => VC.n * 5;
function cmpView() {
  const {A, B} = VC, v = VP.cur; if (VC.pick && v) return cmpPickView(v);
  const nm = X => `<span><i style="background:${cCol(X)}"></i><b>${esc(VC.gd ? cap(cName(X)) : vTitle(X.v))}</b>${VC.gd ? '' : `<small>${fmtDM(X.v.d)}</small>`}</span>`, who = A && B ? `<div class="cwho">${nm(A)}${nm(B)}<button type="button" class="btn ghost sm" data-act="cPick">Changer</button></div>` : '';
  if (!A || !B) return card('', `<p class="t" style="margin:0">${esc(VC.msg || 'Préparation…')}</p>`);
  const sh = X => { const x = X.Q[X.a], one = X.Q.length < 2; return `<div class="csh"><i style="background:${cCol(X)}"></i>${one ? '' : `<button type="button" class="prs" data-act="cShift" data-arg="${X === A ? 'A' : 'B'},-1" aria-label="Appui d'avant" ${X.a <= 0 ? 'disabled' : ''}>${vi('prev')}</button>`}<span data-cap="${X === A ? 'A' : 'B'}">appui ${x.i + 1}</span>${one ? '' : `<button type="button" class="prs" data-act="cShift" data-arg="${X === A ? 'A' : 'B'},1" aria-label="Appui d'après" ${X.a >= X.Q.length - 1 ? 'disabled' : ''}>${vi('next')}</button>`}</div>`; };
  const seg = [...Array(VC.n).keys()].map(j => { const k = j - VC.pre; return `<i class="${k < 0 ? 'p' : k % 2 ? 'v' : 'c'}" style="left:${j / VC.n * 100}%;width:${100 / VC.n}%"></i>`; }).join('');
  const ok = sureK(A.v) && sureK(B.v);
  return `<div class="cg"><div class="cg-a">${who}<div class="seg" role="group" aria-label="Affichage" style="margin:0 0 12px"><span class="thumb" style="width:calc((100% - 6px)/2);transform:translateX(${VC.mode === 'side' ? 0 : 100}%)"></span>${[['side', 'Côte à côte'], ['over', 'L\'un sur l\'autre']].map(([k, l]) => `<button type="button" data-act="cMode" data-arg="${k}" aria-pressed="${VC.mode === k}">${l}</button>`).join('')}</div>
    </div><div class="cg-v"><div class="cbox ${VC.mode}" data-cbox><canvas data-own></canvas><div class="cpg" data-cpg data-own hidden><i></i></div></div>
    <div class="friz cf" data-cfriz aria-hidden="true">${seg}<b data-frizc></b></div>
    <div class="vctl"><button type="button" class="prs" data-act="cStep" data-arg="-1" aria-label="Avant">${vi('prev')}</button><button type="button" class="prs pl" data-act="cPlay" aria-label="Lire">${vi('play')}</button><button type="button" class="prs" data-act="cStep" data-arg="1" aria-label="Après">${vi('next')}</button><span class="grow"></span><b data-cwhen data-own></b></div>
    ${A.Q.length && B.Q.length ? `<div class="cshs">${sh(A)}${sh(B)}</div>` : ''}
    </div><div class="cg-t">${card('', `<table class="tbl" data-ctab data-own></table>${ok ? '' : `<p class="tiny dim" style="margin:8px 0 0">${A.v.an?.view?.q === 'biais' || B.v.an?.view?.q === 'biais' ? 'Une vidéo est filmée de biais : compare la forme du mouvement, pas les degrés.' : 'Filmé à moins de 50 images/s : un écart sous 15° ne veut rien dire.'}</p>`}`)}</div></div>`;
}
function cmpAfter(Z, sb) {
  const bx = sb.querySelector('[data-cbox]'); if (!bx) return; if (!bx._ro) { bx._ro = 1; new ResizeObserver(() => cmpDraw()).observe(bx); }
  scrubOn(sb.querySelector('[data-cfriz]'), () => VC.p / VC.n, x => cSet(x * VC.n)); scrubOn(bx, () => VC.p / VC.n, x => cSet(x * VC.n), () => ACT.cPlay()); cmpDraw();
  sb.querySelector('.chips.hs [aria-pressed="true"]')?.scrollIntoView({block: 'nearest', inline: 'center'});
}
const cSet = p => { VC.play = 0; VC.p = clamp(p, 0, VC.n); cmpDraw(); };
ACT.cWith = async el => { hap('tick'); VC.play = 0; const id = el.dataset.arg; if (id === VC.id && VC.A) { VC.pick = false; cmpRe(); return; } if (await cmpWith(id)) { VC.pick = false; cmpRe(); cmpDraw(); } };
ACT.cMode = el => { if (VC.mode === el.dataset.arg) return; VC.mode = el.dataset.arg; hap('tick'); cmpRe(); };
ACT.cStep = el => { hap('tick'); const u = VC.n / cStepN(); cSet((Math.round(VC.p / u) + +el.dataset.arg) * u); };
ACT.cShift = el => { const [w, d] = el.dataset.arg.split(','), X = VC[w]; X.a = clamp(X.a + +d, 0, X.Q.length - 1); hap('tick'); VC.play = 0; cmpSeq(); cmpRe(); cmpFill(); };
ACT.cPlay = () => { if (VC.play) { VC.play = 0; cmpDraw(); return; } hap('tick'); const me = VC.play = Math.random() + 1; let l = performance.now(), hold = 0; if (VC.p >= VC.n - .01) VC.p = 0; cmpDraw();
  const f = t => { if (VC.play !== me || !VC.Z || SH.at(-1) !== VC.Z) return; const dt = Math.min(60, t - l) / 1000; l = t; if (hold > 0) { hold -= dt; if (hold <= 0) VC.p = 0; } else { VC.p += dt / .55; if (VC.p >= VC.n) { VC.p = VC.n; hold = .6; } } cmpDraw(); requestAnimationFrame(f); }; requestAnimationFrame(f); };
// La fenêtre autour de l'athlète : même taille de corps des deux côtés, même hauteur de sol.
function cCrop(X, i) { const K = X.K, h = 2.35 * K.leg, w = h * .8, near = X.St.length ? X.St.reduce((a, x) => Math.abs(x.f - i) < Math.abs(a.f - i) ? x : a) : null, gy = near?.fy != null ? near.fy * K.P.H : K.box(i)[3]; return {x: K.cam(K.P.F[i].t)[0] - w / 2, y: Math.max(gy, K.box(i)[3] - .1 * K.leg) + .1 * K.leg - h, w, h}; }
async function cmpFill() {
  const job = ++VC.job, before = VC.busy; let free; VC.busy = new Promise(ok => { free = ok; }); await before; const E = VE;
  try { const S2 = VC.gd ? [VC.A] : [VC.A, VC.B]; if (job !== VC.job || !VC.A) return;
    for (const X of S2) if (!X.el) { const b = await E.vdbGet(X.v.id); if (job !== VC.job || !b) return; X.el = E.anVidEl(b); X.url = X.el.src; await new Promise(ok => { if (X.el.readyState >= 2) return ok(); X.el.onloadeddata = ok; setTimeout(ok, 6000); }); if (VC.gd) VC.B.el = X.el; }
    // D'abord les poses et les décollages, puis de plus en plus fin : on peut déjà regarder pendant que ça se charge.
    const N = cStepN(), L = [...Array(N + 1).keys()], P2 = [...L.filter(k => k % 5 === 0), ...L.filter(k => k % 5 === 2), ...L.filter(k => k % 5 === 3), ...L.filter(k => k % 5 === 1 || k % 5 === 4)].map(k => k / 5), todo = []; for (const p of P2) for (const X of [VC.A, VC.B]) { const i = cIdx(X, p); if (!X.im.has(i) && !todo.some(z => z[1] === i && z[0].im === X.im)) todo.push([X, i]); }
    let q = 0; for (const [X, i] of todo) { const c = cCrop(X, i); await E.anSeek(X.el, Math.min(X.K.P.F[i].t, (X.el.duration || 1e9) - .001)); if (job !== VC.job) return; const cv = document.createElement('canvas'); cv.width = 352; cv.height = 440; const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 352, 440); g.imageSmoothingQuality = 'high'; g.drawImage(X.el, c.x, c.y, c.w, c.h, 0, 0, 352, 440); X.im.set(i, cv);
      const pg = $('[data-cpg]'); if (pg) { pg.hidden = ++q >= todo.length; pg.firstElementChild.style.width = q / todo.length * 100 + '%'; } if (!VC.play) cmpDraw(); }
    // On ne garde pas des centaines d'images : au-delà de 120, celles des appuis déjà passés partent.
    for (const X of S2) if (X.im.size > 120) { const use = new Set(L.map(k => cIdx(X, k / 5))); for (const i of X.im.keys()) if (!use.has(i)) X.im.delete(i); }
  } catch (e) { console.error(e); } finally { free(); }
}
const cImg = (X, i) => { if (X.im.has(i)) return i; let b = null; for (const j of X.im.keys()) if (b == null || Math.abs(j - i) < Math.abs(b - i)) b = j; return b; };
// Le bonhomme en traits : la jambe de l'appui en gras, l'autre plus fine.
function cBody(g, X, i, L, col, f, thin) {
  const p = X.K.L[i], S2 = VE.AN_SIDE; if (!p) return; const q = j => f(p[j]), mid = (a, b) => f([(p[a][0] + p[b][0]) / 2, (p[a][1] + p[b][1]) / 2]), ln = (P2, w, al) => { g.globalAlpha = al; g.beginPath(); P2.forEach((z, k) => k ? g.lineTo(...z) : g.moveTo(...z)); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = w + 2; g.stroke(); g.strokeStyle = col; g.lineWidth = w; g.stroke(); }; g.lineCap = g.lineJoin = 'round'; const w = thin ? .8 : 1;
  for (const s of [L.o, L.s]) { const Z = S2[s], on = s === L.s; ln([q(Z.sh), q(Z.el), q(Z.wr)], (on ? 2.2 : 1.8) * w, on ? .7 : .5); ln([mid(23, 24), q(Z.knee), q(Z.ank), q(Z.toe)], (on ? 4 : 2.6) * w, on ? 1 : .75); }
  const a = mid(23, 24), b = mid(11, 12), hd = mid(7, 8); ln([a, b], 4 * w, 1); g.globalAlpha = .9; g.beginPath(); g.arc(hd[0], hd[1], Math.max(4, Math.hypot(a[0] - b[0], a[1] - b[1]) * .2), 0, 7); g.strokeStyle = col; g.lineWidth = 2.4 * w; g.stroke(); g.globalAlpha = 1;
}
function cmpDraw() {
  const bx = $('[data-cbox]'), cv = bx?.querySelector('canvas'), {A, B} = VC; if (!cv || !A?.T || !B?.T) return; const W = bx.clientWidth, side = VC.mode === 'side'; if (!W) return; const w1 = side ? (W - 6) / 2 : W, H = Math.round(w1 / .8), dpr = Math.min(2, devicePixelRatio || 1);
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.height = H + 'px'; }
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); const iA = cIdx(A, VC.p), iB = cIdx(B, VC.p), LA = cLeg(A, VC.p), LB = cLeg(B, VC.p), mir = A.K.dir !== B.K.dir;
  const half = (X, i0, L, x0, flip) => { const i = cImg(X, i0); g.save(); g.beginPath(); g.roundRect(x0, 0, w1, H, 16); g.clip(); g.fillStyle = '#101216'; g.fillRect(x0, 0, w1, H); const c = cCrop(X, i ?? i0), k = w1 / c.w, mx = x => flip ? x0 + w1 - x : x0 + x;
    if (i != null) { if (flip) { g.save(); g.translate(2 * x0 + w1, 0); g.scale(-1, 1); g.drawImage(X.im.get(i), x0, 0, w1, H); g.restore(); } else g.drawImage(X.im.get(i), x0, 0, w1, H); }
    const f = z => [mx((z[0] - c.x) * k), (z[1] - c.y) * k]; cBody(g, X, i ?? i0, L, cCol(X), f, side); g.restore(); return {c, k, i: i ?? i0, f}; };
  if (side) { half(A, iA, LA, 0, false); half(B, iB, LB, w1 + 6, mir); }
  else { // v252 : les deux bonshommes seuls, sur le même sol, hanches l'une sur l'autre, à la même taille de jambe. Sans photo derrière, l'écart se lit tout de suite.
    g.save(); g.beginPath(); g.roundRect(0, 0, W, H, 16); g.clip(); g.fillStyle = '#101216'; g.fillRect(0, 0, W, H); const gd = H * 2.25 / 2.35; g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, gd); g.lineTo(W, gd); g.stroke();
    const put = (X, i, flip) => { const c = cCrop(X, i), k = W / c.w, hx = X.K.hip(i)[0]; return z => [W / 2 + (z[0] - hx) * k * (flip ? -1 : 1), (z[1] - c.y) * k]; };
    cBody(g, B, iB, LB, cCol(B), put(B, iB, mir), false); cBody(g, A, iA, LA, cCol(A), put(A, iA, false), false); g.restore(); }
  g.textBaseline = 'middle'; g.textAlign = 'left'; const lab = (X, x) => { g.font = '700 13px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif'; const t = cvT(cName(X)), w = g.measureText(t).width + 26; g.fillStyle = 'rgba(12,14,18,.78)'; g.beginPath(); g.roundRect(x + 8, 8, w, 24, 12); g.fill(); g.fillStyle = cCol(X); g.beginPath(); g.arc(x + 19, 20, 4, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillText(t, x + 28, 20.5); return w; };
  const wA = lab(A, 0); if (side) lab(B, w1 + 6); else lab(B, wA + 6);
  const cur = $('[data-cfriz] [data-frizc]'); if (cur) cur.style.transform = `translateX(${(VC.p / VC.n * (cur.parentNode.clientWidth - 2)).toFixed(1)}px)`; const wh = $('[data-cwhen]'), t = cWhen(VC.p); if (wh && wh.textContent !== t) wh.textContent = t;
  const pl = $('[data-act="cPlay"]'); if (pl && pl._p !== !!VC.play) { pl._p = !!VC.play; pl.innerHTML = vi(VC.play ? 'pause' : 'play'); pl.setAttribute('aria-label', VC.play ? 'Pause' : 'Lire'); }
  for (const [w, L] of [['A', LA], ['B', LB]]) { const e = $(`[data-cap="${w}"]`), s = L.x ? 'appui ' + (L.x.i + 1) : ''; if (e && e.textContent !== s) e.textContent = s; }
  // Les angles du moment.
  const tb = $('[data-ctab]'); if (tb) { const nm = LA.pre ? ['Genou avant', 'Genou arrière'] : LA.air ? ['Genou arrière', 'Genou avant'] : ['Genou d\'appui', 'Genou libre'], R = [['Dos vers l\'avant', X => X.K.trunk(X === A ? iA : iB)], ['Écart des cuisses', X => X.K.gap(X === A ? iA : iB)], [nm[0], X => X === A ? A.K.knee(iA, LA.s) : B.K.knee(iB, LB.s)], [nm[1], X => X === A ? A.K.knee(iA, LA.o) : B.K.knee(iB, LB.o)]];
    const h = `<tr><th></th><th class="n">${esc(cName(A))}</th><th class="n">${esc(cName(B))}</th><th class="n">écart</th></tr>` + R.map(([n, f]) => { const x = Math.round(f(A)), y = Math.round(f(B)); return `<tr><td>${n}</td><td class="n">${x}°</td><td class="n">${y}°</td><td class="n">${Math.abs(x - y)}°</td></tr>`; }).join(''); if (tb._h !== h) { tb._h = h; tb.innerHTML = h; } }
}
function cmpFree() { VC.job++; for (const X of [VC.A, VC.B]) { if (!X) continue; if (X.url) { URL.revokeObjectURL(X.url); X.el?.remove(); } X.im?.clear(); X.el = X.url = null; } }
function cmpStop() { VC.play = 0; cmpFree(); Object.assign(VC, {Z: null, A: null, B: null}); }
// Glisser le doigt de côté pour avancer : la valeur suit le doigt depuis l'endroit où il s'est posé ; un simple toucher fait « tap ».
// Dès que le geste part de côté, la fenêtre ne descend plus (PANE_LOCK) ; s'il part vers le bas, c'est la page qui bouge.
function scrubOn(el, get, set, tap, max = 1) {
  if (!el) return; Object.assign(el._sb ||= {id: null, x0: 0, y0: 0, v0: 0, mv: false}, {get, set, tap, max}); if (el._sbOn) return; el._sbOn = true; const g = el._sb, own = e => e.target.closest?.('.vtap, .vmark, .vmsr');
  el.addEventListener('pointerdown', e => { if (e.button > 0 || own(e)) return; Object.assign(g, {id: e.pointerId, mv: false, x0: e.clientX, y0: e.clientY}); });
  el.addEventListener('pointermove', e => { if (e.pointerId !== g.id) return; const dx = e.clientX - g.x0; if (!g.mv) { if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(e.clientY - g.y0)) return; g.mv = true; g.x0 = e.clientX; g.v0 = g.get(); PANE_LOCK = true; try { el.setPointerCapture(g.id); } catch (er) {} return; } g.set(clamp(g.v0 + dx / el.clientWidth, 0, g.max)); });
  const end = e => { if (e.pointerId !== g.id) return false; g.id = null; PANE_LOCK = false; return true; };
  el.addEventListener('pointerup', e => { const mv = g.mv; if (!end(e) || mv || Math.hypot(e.clientX - g.x0, e.clientY - g.y0) > 10) return; if (g.tap) g.tap(e); else { const r = el.getBoundingClientRect(); hap('tick'); g.set(clamp((e.clientX - r.left) / r.width, 0, 1) * g.max); } });
  el.addEventListener('pointercancel', end);
}

// On quitte tout d'un coup : la vidéo ne continue pas toute seule derrière.
// Les anciennes analyses de course sont refaites une seule fois, au calme, sur le téléphone qui a gardé les repères du corps.
const fresh = async () => { if (VP.rest || VP.st === 'run' || !vlist().some(runOld)) return; runRest(await veLoad()); };
const still = () => { VC.play = 0; try { VP.el?.pause(); } catch (e) {} };
return {still, fresh, bad: vBad, del: vidDel, twin: vTwin, tidy: vTidy, shot: vShot, same: vSame, met: vMet, exit: vExit, kit: bodyKit, old: v => barOld(v) || runOld(v), sure: rowSure, add: vidNew, take: vidImport, auto: vAuto, save: vidSave, say, cuts: vCuts, cut: vCut, thumb: vidThumb, setThumb: (id, b) => { VTH[id] = URL.createObjectURL(b); }, rows: anRowsOf, kinds: vPh, cap: vCap, runOk, speed: vSpeed, exo: k => EXO[k] || [], open: vidOpen, ring, list: vlist, title: vTitle, line, points, progress, get state() { return VP; }, get engine() { return veLoad(); }};
})();
(function calme(n) { setTimeout(() => { if (S.rd?.app && !S.live && !document.hidden && !P.stack.length) TV.fresh(); else if (n < 8) calme(n + 1); }, 15000); })(0);
const tvCloseAll0 = closeAllPanes; closeAllPanes = function (...a) { TV.still(); return tvCloseAll0.apply(this, a); };
