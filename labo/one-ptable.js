/* ================= Une séance, en tableau (lecture seule) =================
   Oscar lit plus facilement un tableau qu'un texte (il est dyslexique) : quand il ouvre une séance, chaque exercice
   s'affiche comme pendant la séance en direct (une ligne par série : répétitions, charge, récup), sans rien à cocher.
   Sous le nom : la note du coach en muscu, le mot du bloc en sprint (labo/one-note.js). */
function planTable(p, day = TODAY) {
  if (!p.src) p = sesOf(p);
  const L = itemLabels(p.items), trk = p.kind === 'track', src = p.src, MW = trk ? motsOf(p) : [], CB = trk && typeof sp4Of === 'function' ? sp4Of(p, day) : null;
  // La forme du jour ne baisse que la séance d'aujourd'hui. Les charges et les max sont ceux de la salle de CETTE séance.
  const fk = trk ? null : day === TODAY ? recFactor(p.items) : FK_ONE;
  const FO = trk && day >= TODAY && typeof flmOn === 'function' ? flmOn(p.items, day, xTestOf(src.kind ? src : p), CB?.by) : null, SH = trk && day >= TODAY && typeof shoePlan === 'function' ? shoePlan(p, day, CB) : [];
  const cell = v => `<span>${v == null || v === '' ? '–' : v}</span>`;
  // sesOf : la séance telle qu'il la fera dans la salle choisie (hip thrust guidé à Decathlon Marcq…), avec la charge du max de cette variante.
  const gy = p.gym;
  // Sa propre séance (pas une séance de l'appli) : une poignée en bas à droite de chaque carte pour la déplacer.
  const own = S.plans?.[src.id] === src && !BUILTIN.includes(src) && (!p.ver || p.ver === 'full') && typeof GRIP_BTN === 'string';
  const box = (it, i) => {
    const e = exOf(it.ex), lab = L[i] ? `<span class="exlbl">${L[i]}</span>` : '';
    const rAt = j => { const R = Array.isArray(it.rests) && it.rests.length ? it.rests : null; return R ? R[Math.min(j, R.length - 1)] : it.rest; };
    let head = '', rows = '';
    if (e.t === 'test') { head = e.test === '5rm' ? '<span>#</span><span>Charge</span><span>Rép.</span><span>Récup</span>' : '<span>#</span><span>Essai</span><span></span><span>Récup</span>'; rows = txPlanRows(it, gy).map(r => `<div class="ptbr${e.test === '5rm' ? '' : ' ptj'}"><span class="n">${r[0]}</span>${cell(esc(String(r[1])))}${e.test === '5rm' ? cell(String(r[2])) : ''}${cell(r[3])}</div>`).join(''); }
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
      const sg = atGym(gy, () => suggest(it, fk)), k = sg?.kg ? +sg.kg : +it.kg > 0 ? +it.kg : 0, kg = k ? fx(k, k % 1 ? 1 : 0) + ' kg' : it.pct ? it.pct + ' %' : e.u === 'kg' ? '' : 'corps';
      const reps = uVal(it, it.reps);
      head = '<span>Série</span><span>Répétitions</span><span>Charge</span><span>Récup</span>';
      const nx = p.items[i + 1]?.link; // enchaîné avec le suivant : « X » = tout de suite, pas de récup
      rows = Array.from({length: +it.sets || 1}, (_, j) => `<div class="ptbr"><span class="n">${j + 1}</span>${cell(reps)}${cell(kg)}${nx ? '<span class="supx" title="Enchaîne tout de suite">X</span>' : cell(rAt(j) ? fmtRest(rAt(j)) : '')}</div>`).join('');
    }
    const no = it.from && gy && !gymHas(gy, it.from); // matériel absent : dit en couleur ; simple variante de la salle : en gris
    const sub = [it.from && !no ? 'à la place de : ' + exLow(it.from) : '', it.rpct ? 'retenu à ' + it.rpct + ' %' : '', it.pct && !(e.t === 'track' || trk) ? it.pct + ' % du max' : '', it.ct && it.ct !== 'iso' ? ctName(it.ct) : it.ct === 'iso' ? 'isométrique' : '', it.link ? 'enchaîné avec le précédent' : '', !trk && it.shoe && it.shoe !== 'carbon' && typeof shoeTxt === 'function' ? shoeTxt(it.shoe) : '', typeof planAim === 'function' ? planAim(it, trk, true) : ''].filter(Boolean).join(' · ');
    // Le bloc conseillé pour la vidéo : où poser le téléphone se regarde avant d'y aller.
    const cam = FO?.i !== i ? '' : FO.cel ? `<button type="button" class="flb on" data-xo="cel">${xIc('cell')}<b>Cellule photo</b></button>` : `<button type="button" class="flb on" data-flblk="${esc('|' + day + '|' + (flmSpec(it)?.lb || ''))}">${FLM_CAM}<b>À filmer</b></button>`;
    return `<div class="ptab${it.link ? ' plink' : ''}"><button type="button" class="ptab-h" data-tex="${it.ex}">${lab}<b>${esc(e.t === 'test' ? txName(it) : e.n)}</b><span class="ptab-go" aria-hidden="true">›</span></button>
      ${SH[i] || cam ? `<div class="ptab-x">${shoeBlkP(p, i, SH[i], day)}${cam}</div>` : ''}${trk ? motHtml(MW[i], p, i) + (it.note ? `<p class="cn">${esc(it.note)}</p>` : '') : cnHtml(it, p, day)}${sub ? `<p class="ptab-s">${esc(sub)}${trk && /Temps visé/.test(sub) ? iB('vise') : ''}</p>` : ''}${no ? `<p class="ptab-s no">à la place de : ${esc(exLow(it.from))}</p>` : gy && gymNo(it, gy) ? '<p class="ptab-s no">pas de matériel ici</p>' : ''}
      <div class="ptbr hd${head.split('<span').length - 1 === 2 ? ' p2' : ''}">${head}</div>${rows}
      ${own ? GRIP_BTN : ''}</div>`;
  };
  return `<div class="ptabs"${own ? ` data-ptid="${esc(p.id)}"` : ''}>${p.items.map(box).join('')}</div>`;
}
