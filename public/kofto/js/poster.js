/* poster — the press wall from KD.poster: wipe-in in reading order, a slow ripple of flips over the plain tiles, hover flip. */
(() => {
  'use strict';
  const K = window.K, KD = window.KD;
  const sec = document.getElementById('poster');
  if (!K || !KD || !sec) return;
  const wall = sec.querySelector('[data-wall]');
  const box = sec.querySelector('[data-poster]');
  const { esc, ANGLES } = K;

  /* a stable gradient angle per cell: no randomness on the wall */
  const angleOf = (i, m) => ANGLES[K.hash('poster·' + i + m) % 8];

  /* ---------- the wall ---------- */
  const plain = [];
  KD.poster.forEach((c, i) => {
    const el = document.createElement('div');
    el.className = 'pc pc--' + c.k + (c.span ? ' pc--' + c.span : '');
    if (c.k === 'list') {
      const list = c.list.slice(0, 6); // one module tall: 6 words keep the type ≥ 13px
      const rows = list.length + (c.head ? 1.4 : 0);
      el.style.setProperty('--rows', rows);
      el.innerHTML = (c.vert ? `<span class="pc__vert">${esc(c.vert)}</span>` : '') +
        `<div class="pc__stack">${c.head ? `<b class="pc__head">${esc(c.head)}</b>` : ''}` +
        `<ul class="pc__ul">${list.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></div>`;
    } else if (c.k === 'big') {
      el.innerHTML = c.lines.map((l) => `<span>${esc(l)}</span>`).join('');
    } else {
      const words = c.circ || (c.word && !c.diag ? [c.word] : null);
      const st = { m: c.m, a: c.a ?? angleOf(i, c.m), rot: c.rot || 0 };
      K.face(el, K.motif(st.m, st));
      if (c.diag && c.word) el.insertAdjacentHTML('beforeend', `<span class="pc__diag">${esc(c.word)}</span>`);
      else if (words) el.insertAdjacentHTML('beforeend', `<span class="pc__circ">${words.map((w) => `<span>${esc(w)}</span>`).join('')}</span>`);
      else { el.classList.add('pc--plain'); el.setAttribute('aria-hidden', 'true'); el._st = st; plain.push(el); }
    }
    wall.append(el);
  });

  /* ---------- rhythm modules either side of the wall (desktop: 12 cols) ---------- */
  const RHYTHM = [
    [1, 3, 'fade', 0, 90], [2, 2, 'half', 2, 315], [2, 4, 'play', 2, 180], [1, 5, 'corner', 0, 45], [2, 5, 'fade', 0, 270],
    [11, 2, 'fade', 0, 0], [12, 3, 'ddisc', 0, 225], [11, 4, 'half', 0, 135], [12, 5, 'fade', 0, 180],
  ];
  RHYTHM.forEach(([col, row, m, rot, a]) => {
    const el = document.createElement('span');
    el.className = 'pr';
    el.setAttribute('aria-hidden', 'true');
    el.style.gridColumn = col;
    el.style.gridRow = row;
    el.style.setProperty('--fo', col === 1 || col === 12 ? .35 : .7);
    el._st = { m, a, rot };
    K.face(el, K.motif(m, el._st));
    box.append(el);
    plain.push(el);
  });

  /* ---------- order of the wipe: row, then column, as the grid really falls ---------- */
  function order() {
    const m = K.grid.m || 1, r0 = box.getBoundingClientRect();
    sec.querySelectorAll('.pc, .pr').forEach((el) => {
      if (!el.offsetParent) return;
      const r = el.getBoundingClientRect();
      const col = Math.round((r.left - r0.left) / m), row = Math.round((r.top - r0.top) / m);
      el._pos = [col, row];
      el.style.setProperty('--o', (col + row * 2.2).toFixed(1));
    });
  }

  /* ---------- nothing overflows its cell: shrink type with --fit if it would ---------- */
  function fit() {
    wall.querySelectorAll('.pc--list, .pc--big, .pc__diag, .pc__circ').forEach((el) => {
      el.style.removeProperty('--fit');
      const cell = el.closest('.pc');
      const over = () => {
        if (el.classList.contains('pc--list')) {
          const st = el.querySelector('.pc__stack'), v = el.querySelector('.pc__vert');
          return el.scrollWidth > el.clientWidth + .5 || st.offsetHeight > el.clientHeight - 2 ||
            (v && v.offsetHeight > el.clientHeight - 2);
        }
        if (el.classList.contains('pc--big')) return el.scrollWidth > el.clientWidth + .5 || el.scrollHeight > el.clientHeight + .5;
        if (el.classList.contains('pc__diag')) return el.offsetWidth > cell.clientWidth * .78;
        return el.scrollWidth > el.clientWidth + .5 || el.scrollHeight > el.clientHeight + .5;
      };
      let f = 1;
      while (over() && f > .5) { f -= .04; el.style.setProperty('--fit', f.toFixed(2)); }
    });
  }

  function layout() { fit(); order(); }
  layout();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
  K.onResize(layout);

  /* ---------- enter: wipe ---------- */
  if (K.reduce) { sec.classList.add('is-in'); return; }
  sec.classList.add('js-wipe');
  let shown = false, onScreen = false;
  K.visible(sec, (v) => {
    onScreen = v;
    if (v && !shown) { shown = true; requestAnimationFrame(() => sec.classList.add('is-in')); }
  }, '0px 0px -15% 0px');

  /* ---------- hover: a plain tile turns a quarter ---------- */
  plain.forEach((el) => el.addEventListener('pointerenter', () => {
    const st = el._st;
    if (K.swap(el, K.motif(st.m, { a: st.a, rot: st.rot + 1 }))) st.rot += 1;
  }));

  /* ---------- the slow ripple: from one plain tile outwards, gradients turn by 90° ---------- */
  let k = 0;
  setInterval(() => {
    if (!onScreen || !shown || document.hidden) return;
    const live = plain.filter((el) => el.offsetParent && el._pos);
    if (!live.length) return;
    const o = live[(k++ * 5) % live.length]._pos;
    live.forEach((el) => {
      const d = Math.abs(el._pos[0] - o[0]) + Math.abs(el._pos[1] - o[1]);
      const st = el._st;
      if (K.swap(el, K.motif(st.m, { a: st.a + 90, rot: st.rot }), d * 120)) st.a += 90;
    });
  }, 7000);
})();
