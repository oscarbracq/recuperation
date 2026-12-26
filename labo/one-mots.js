/* ================= Les mots de la séance (v241) =================
   Oscar, le 26 décembre : « le but c'est que ces mots-là ils soient impactants […] facilement reproduisibles en séance.
   Et pas que je dois me creuser la tête pour comprendre ».
   · Un mot touché : ce qu'il fait faire, en une ligne, et d'autres mots au choix (ou le sien).
   · Son choix remplace ce mot partout, dans toutes ses séances : settings/app.mots = {mot de l'appli: le sien}.
   · Les listes : les défauts et les types de course sont dans labo/one-note.js. */
var MOTS = {
  'Explose': 'Pars d\'un coup, à fond dès le premier appui.', 'Pousse fort': 'Toute ta force dans le sol, à chaque appui.', 'Pousse loin': 'Envoie la piste loin derrière toi.',
  'Pousse longtemps': 'Pousse encore jusqu\'à 20 m. Tu montes tout seul.', 'Pousse vite': 'Des poussées rapides, l\'une après l\'autre.', 'Grimpe': 'Avale la côte jusqu\'en haut.',
  'Grandis': 'Monte petit à petit, jusqu\'à courir grand.', 'Grand': 'Cours haut, comme tiré par un fil.', 'Rapide': 'Le plus de pas possible.', 'Vite': 'Cherche la vitesse, pas la force.',
  'Frappe': 'Tape le sol juste sous toi, d\'un coup sec.', 'Rebondis': 'Comme un ballon bien gonflé.', 'Sol brûlant': 'Le sol brûle : quitte-le tout de suite.',
  'Relâché': 'À fond, sans te crisper.', 'Fluide': 'Comme si la piste descendait.', 'Sans bruit': 'On ne doit pas t\'entendre courir.', 'Léger': 'Comme si tu pesais moitié moins.',
  'Fixe le sol': 'Regarde la piste 3 m devant, pas l\'arrivée.', 'Rase le sol': 'Tes pieds frôlent la piste au départ.', 'Sur la ligne': 'Au « prêt », épaules juste au-dessus de la ligne.'
};
// Les autres mots proposés, selon la course.
var MOT_ALT = {go: ['Explose', 'Pousse longtemps', 'Pousse loin', 'Pousse fort', 'Pousse vite', 'Grandis'], top: ['Rebondis', 'Frappe', 'Sol brûlant', 'Fluide', 'Relâché', 'Grand', 'Rapide'], calm: ['Sans bruit', 'Relâché', 'Léger', 'Fluide', 'Grand']};
function motSay(w) { return MOTS[w] || ''; }
function motPane(raw, type) {
  const G = MOT_ALT[/^(fly|se)$/.test(type) ? 'top' : /^(easy|tech)$/.test(type) ? 'calm' : 'go'];
  openPane({title: 'Le mot', render: () => {
    const w = motMy(raw), L = [...new Set([raw, ...G])].filter(x => x !== w), own = !MOTS[w];
    return `<div class="card cuec one big"><b class="cuet">${esc(w)}</b><small>${esc(motSay(w) || 'Ton mot à toi.')}</small></div>
      <div class="sec-label">Un autre te parle plus ?</div><div class="list motch">${L.map(x => `<button type="button" class="rowbtn" data-motp="${esc(raw + '|' + x)}"><span class="l">${esc(x)}<small>${esc(motSay(x))}</small></span></button>`).join('')}</div>
      <label class="motown"><span>Le tien</span><input class="mini-in" data-motown="${esc(raw)}" maxlength="18" value="${own ? esc(w) : ''}" placeholder="Un mot, deux au plus" autocomplete="off"></label>
      <details class="reu-d"><summary>Pourquoi ces mots</summary><p>Un seul mot à la fois, court (<a href="https://www.nsca.com/contentassets/149a04fefb5340d4914290480580b1d6/coaching-instructions-and-cues-for-enhancing-sprint-performance.pdf" target="_blank" rel="noopener">Benz 2016</a>).</p><p>Une sensation, ou un but loin de toi : mieux que penser à ton genou ou à tes bras (<a href="https://doi.org/10.1016/j.psychsport.2026.103215" target="_blank" rel="noopener">Peng 2026</a>, 87 études).</p><p>En sprint, le gain est petit (<a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC9140706" target="_blank" rel="noopener">Li 2022</a>). Le bon mot, c'est celui que tu comprends tout de suite.</p></details>`;
  }});
}
function motSet(raw, w) {
  const M = {...(S.app?.mots || {})}; if (!w || w === raw) delete M[raw]; else M[raw] = w;
  S.app = {...(S.app || {}), mots: M}; dbSet('settings/app', {...S.app, updatedAt: new Date().toISOString()}).catch(() => {}); oneHap(10); paneRender();
  const sc = $('#pane-scroll'); if (sc) sc.scrollTop = 0; if (!oneCalm()) document.querySelector('#pane-body .cuec.big .cuet')?.animate([{opacity: 0, transform: 'scale(.94)'}, {opacity: 1, transform: 'none'}], {duration: 260, easing: 'cubic-bezier(.32,.72,0,1)'});
}
document.addEventListener('click', function (e) {
  const at = q => e.target.closest?.(q); let b;
  if ((b = at('[data-mot]'))) { e.preventDefault(); e.stopPropagation(); const [r, t] = b.dataset.mot.split('|'); if (r) motPane(r, t); return; }
  if ((b = at('[data-motp]'))) { const [r, w] = b.dataset.motp.split('|'); motSet(r, w); }
}, true);
document.addEventListener('change', function (e) { const r = e.target.dataset?.motown; if (r) { const w = motTrim(e.target.value); motSet(r, w ? cnUp(w) : ''); } });
