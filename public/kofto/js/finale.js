/* finale — the numeral «VII» assembles from solid tiles while the stage is pinned */
(() => {
  'use strict';
  const K = window.K, KD = window.KD;
  const sec = document.querySelector('.finale');
  if (!sec || !K || !KD) return;
  const stage = sec.querySelector('.finale__stage');
  const num = sec.querySelector('.finale__num');
  const text = sec.querySelector('.finale__text');
  sec.querySelectorAll('[data-kd-href]').forEach((a) => {
    const v = a.dataset.kdHref.split('.').reduce((o, k) => (o == null ? o : o[k]), KD);
    if (v) a.href = v;
  });

  /* the numeral as a pixel mask, 14×8: V with 2-cell strokes, two I of 2 cells, 1-cell gaps */
  const V8 = ['XX....XX', 'XX....XX', '.XX..XX.', '.XX..XX.', '..XXXX..', '..XXXX..', '...XX...', '...XX...'];
  const MASK = V8.map((r) => r + '.XX.XX');
  // solid motifs only, weighted towards the fullest shapes so the numeral reads
  const SET = ['ddisc', 'disc', 'fade', 'dframe', 'ddisc', 'disc', 'fade', 'disc'].filter((m) => K.SOLID.includes(m));

  let tiles = [], side = true, lastP = -1;

  /* one mask, two cell sizes (½ or ¼ module), two layouts:
     12 cols — ½-module cells (7×4 modules) beside the text;
      8 cols — ½-module cells above the text if the screen is tall enough, else ¼-module cells (3.5×2) beside it;
      4 cols — ¼-module cells (3.5×2 modules) above the text. */
  function layout() {
    const c = K.grid.cols, m = K.grid.m, stageH = innerHeight - 64;
    if (c >= 12) return { q: false, side: true, ns: 7 };
    if (c <= 4) return { q: true, side: false };
    return stageH >= m * 4 + m * 1.5 + m * 1.8 + 200 ? { q: false, side: false } : { q: true, side: true, ns: 4 };
  }
  function build() {
    const L = layout(), rows = MASK;
    sec.classList.toggle('is-side', L.side);
    sec.classList.toggle('is-q', L.q);
    if (L.ns) sec.style.setProperty('--ns', L.ns); else sec.style.removeProperty('--ns');
    const W = rows[0].length, H = rows.length;
    num.style.setProperty('--nw', W);
    num.style.setProperty('--nh', H);
    num.textContent = '';
    tiles = [];
    rows.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch !== 'X') return;
      const h = K.hash('vii·' + x + '·' + y);
      const el = document.createElement('span');
      el.className = 'finale__t';
      const o = (x + y) / (W + H - 2); // diagonal order, top-left → bottom-right
      el.style.cssText = `--x:${x};--y:${y};--o:${o.toFixed(3)}`;
      K.face(el, K.motif(SET[h % SET.length], { a: 135, rot: (h >>> 7) % 4 }));
      num.appendChild(el);
      tiles.push({ el, x, y, o, h });
    }));
    measure();
  }

  /* scattered start positions: deterministic, inside the free zone (never where the text is) */
  function measure() {
    side = sec.classList.contains('is-side');
    const s = stage.getBoundingClientRect(), n = num.getBoundingClientRect(), t = text.getBoundingClientRect();
    const cell = K.grid.m / (sec.classList.contains('is-q') ? 4 : 2);
    const zone = side
      ? { x: 0, y: 0, w: Math.max(cell, t.left - s.left - cell * .5), h: s.height }
      : { x: 0, y: 0, w: s.width, h: Math.max(cell, n.bottom - s.top + cell) };
    tiles.forEach((tl) => {
      const u = ((tl.h >>> 3) % 1000) / 999, v = ((tl.h >>> 13) % 1000) / 999;
      const sx = zone.x + u * (zone.w - cell), sy = zone.y + v * (zone.h - cell);
      const fx = n.left - s.left + tl.x * cell, fy = n.top - s.top + tl.y * cell;
      tl.dx = sx - fx; tl.dy = sy - fy;
      tl.r = (((tl.h >>> 21) % 7) - 3) * 45;
    });
    lastP = -1;
  }

  const A0 = .04, SPREAD = .3, DUR = .28, BUILT = .64, TEXT = .66;
  function render(p) {
    if (Math.abs(p - lastP) < .0008) return;
    lastP = p;
    for (const tl of tiles) {
      const e = K.easeOut(K.clamp((p - A0 - tl.o * SPREAD) / DUR)), k = 1 - e;
      tl.el.style.transform = k < .001 ? '' : `translate3d(${(tl.dx * k).toFixed(1)}px,${(tl.dy * k).toFixed(1)}px,0) rotate(${(tl.r * k).toFixed(1)}deg) scale(${(.55 + .45 * e).toFixed(3)})`;
      tl.el.style.opacity = (.22 + .78 * e).toFixed(3);
    }
    if (p >= BUILT) sec.classList.add('is-built'); else if (p < BUILT - .12) sec.classList.remove('is-built');
    if (p >= TEXT) sec.classList.add('is-text'); else if (p < TEXT - .12) sec.classList.remove('is-text');
  }

  build();
  if (K.reduce) {
    sec.classList.add('is-static', 'is-built', 'is-text');
    return;
  }
  K.onScroll(() => { if (K.inView(sec, 200)) render(K.progress(sec)); });
  let hT;
  addEventListener('resize', () => { clearTimeout(hT); hT = setTimeout(() => { build(); render(K.progress(sec)); }, 200); });
  addEventListener('load', () => { measure(); render(K.progress(sec)); });
})();
