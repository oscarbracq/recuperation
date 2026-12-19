/* ================= Une séance, en tableau (lecture seule) =================
   Oscar lit plus facilement un tableau qu'un texte (il est dyslexique) : quand il ouvre une séance, chaque exercice
   s'affiche comme pendant la séance en direct (une ligne par série : répétitions, charge, récup), sans rien à cocher.
   La consigne de l'exercice reste à portée, repliée sous « Consigne ». */
function planTable(p) {
  const L = itemLabels(p.items), trk = p.kind === 'track';
  const cell = v => `<span>${v == null || v === '' ? '–' : v}</span>`;
  // In the gym chosen for this session, an exercise shows as he does it there (guided hip thrust at Decathlon Marcq),
  // with the load from that variant's own max. planFix catches the slips of a plan (isometric reps, 1 m of sled).
  const gy = !trk ? GYM_CTX : null;
  // Sa propre séance (pas une séance de l'appli) : une poignée en bas à droite de chaque carte pour la déplacer.
  const own = S.plans?.[p.id] === p && !BUILTIN.includes(p) && !p.ver && typeof GRIP_BTN === 'string';
  const box = (it0, i) => {
    const it = planFix(gy ? gymItem(it0, gy) : it0), e = exOf(it.ex), lab = L[i] ? `<span class="exlbl">${L[i]}</span>` : '';
    const rAt = j => { const R = Array.isArray(it.rests) && it.rests.length ? it.rests : null; return R ? R[Math.min(j, R.length - 1)] : it.rest; };
    let head = '', rows = '';
    if (e.t === 'test') { head = '<span>#</span><span>Essai</span>'; rows = Array.from({length: it.reps || 3}, (_, j) => `<div class="ptbr p2"><span class="n">${j + 1}</span>${cell('essai')}</div>`).join(''); }
    else if (it.min || e.u === 'min') { head = '<span></span><span>Durée</span>'; rows = `<div class="ptbr p2"><span class="n">1</span>${cell((it.min || it.reps || '') + ' min')}</div>`; }
    else if (it.seq) {
      // Comme en muscu : une ligne par course (4 × 100 m = 4 lignes). Si une série enchaîne plusieurs distances
      // (50 m + 150 m), chaque course a sa ligne, rangée sous « Série 1, 2… ». Récup : entre les courses, puis entre les séries.
      head = '<span>#</span><span>Distance</span><span>Intensité</span><span>Récup</span>';
      const B = Math.max(1, +it.blocks || 1), sq = it.seq, multi = sq.length > 1, inten = it.pct ? it.pct + ' %' : it.rpct ? it.rpct + ' %' : '';
      let n = 0;
      rows = Array.from({length: B}, (_, b) => (multi && B > 1 ? `<div class="ptbs">Série ${b + 1}</div>` : '') + sq.map((d, j) => {
        const r = j < sq.length - 1 ? it.rest : b < B - 1 ? (multi ? it.brest || it.rest : it.rest || it.brest) : null;
        return `<div class="ptbr"><span class="n">${++n}</span>${cell(d + ' m')}${cell(inten)}${cell(r ? fmtRest(r) : '')}</div>`; }).join('')).join('');
    } else if (e.t === 'track' || trk) {
      head = '<span>#</span><span>Distance</span><span>Intensité</span><span>Récup</span>';
      rows = Array.from({length: +it.reps || 1}, (_, j) => `<div class="ptbr"><span class="n">${j + 1}</span>${cell((it.dist || '') + ' m')}${cell(it.pct ? it.pct + ' %' : '')}${cell(it.rest ? fmtRest(it.rest) : '')}</div>`).join('');
    } else {
      const sg = suggest(it), k = +it.kg > 0 ? +it.kg : sg?.kg ? +sg.kg : 0, kg = k ? fx(k, k % 1 ? 1 : 0) + ' kg' : it.pct ? it.pct + ' %' : e.u === 'kg' ? '' : 'corps';
      const reps = uVal(it, it.reps);
      head = '<span>Série</span><span>Répétitions</span><span>Charge</span><span>Récup</span>';
      const nx = p.items[i + 1]?.link; // enchaîné avec le suivant : « X » = tout de suite, pas de récup
      rows = Array.from({length: +it.sets || 1}, (_, j) => `<div class="ptbr"><span class="n">${j + 1}</span>${cell(reps)}${cell(kg)}${nx ? '<span class="supx" title="Enchaîne tout de suite">X</span>' : cell(rAt(j) ? fmtRest(rAt(j)) : '')}</div>`).join('');
    }
    const sub = [it.from ? 'à ' + gymName(gy) + ', à la place de ' + exOf(it.from).n.toLowerCase() : '', it.rpct ? 'retenu à ' + it.rpct + ' %' : '', it.pct && !(e.t === 'track' || trk) ? it.pct + ' % du max' : '', it.ct && it.ct !== 'iso' ? ctName(it.ct) : it.ct === 'iso' ? 'isométrique' : '', it.link ? 'enchaîné avec le précédent' : '', it.shoe && typeof shoeTxt === 'function' ? shoeTxt(it.shoe) : ''].filter(Boolean).join(' · ');
    return `<div class="ptab${it.link ? ' plink' : ''}"><button type="button" class="ptab-h" data-tex="${it.ex}">${lab}<b>${esc(e.n)}</b><span class="ptab-go" aria-hidden="true">›</span></button>
      ${sub ? `<p class="ptab-s">${esc(sub)}</p>` : ''}${typeof planAim === 'function' ? planAim(it, trk) : ''}
      <div class="ptbr hd${head.split('<span').length - 1 === 2 ? ' p2' : ''}">${head}</div>${rows}
      ${it.note ? `<details class="ptab-why"><summary>Consigne</summary><p>${esc(it.note)}</p></details>` : ''}${own ? GRIP_BTN : ''}</div>`;
  };
  return `<div class="ptabs"${own ? ` data-ptid="${esc(p.id)}"` : ''}>${p.items.map(box).join('')}</div>`;
}
