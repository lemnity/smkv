/* venues — the five venues of the V forum. Tiles are whole modules; text never sits on a tile. */
(() => {
  'use strict';
  const K = window.K, KD = window.KD;
  const root = document.getElementById('venues');
  if (!K || !KD || !root) return;

  const pad2 = (n) => String(n).padStart(2, '0');
  const txt = (s) => K.nb(K.esc(s));
  const A = [315, 45, 135, 225, 0]; // gradient angle per venue, a calm 90° rhythm

  const [main, ...rest] = KD.venues;
  const total = KD.venues.length;

  /* each tile keeps its motif and angle; hover turns it a quarter, clockwise */
  function tile(el, v, i) {
    el._v = { m: v.motif, a: A[i % A.length], rot: 0 };
    K.face(el, K.motif(v.motif, { a: el._v.a, rot: 0 }));
  }
  function turn(el) {
    if (K.reduce || el._busy) return;
    const v = el._v;
    v.rot = (v.rot + 1) % 4;
    K.swap(el, K.motif(v.m, { a: v.a, rot: v.rot }));
  }

  /* ---------- main venue ---------- */
  const box = root.querySelector('[data-main]');
  box.innerHTML =
    `<span class="vn-main__tile" aria-hidden="true"></span>` +
    `<p class="t-label vn-main__kind" data-reveal>${txt(main.kind)}</p>` +
    `<h3 class="vn-main__name" data-reveal style="--i:1">${txt(main.name)}</h3>` +
    `<span class="t-label vn-main__n" aria-hidden="true">01 / ${pad2(total)}</span>`;
  const mainTile = box.querySelector('.vn-main__tile');
  tile(mainTile, main, 0);
  box.addEventListener('mouseenter', () => turn(mainTile));

  /* ---------- the other four ---------- */
  const list = root.querySelector('[data-list]');
  rest.forEach((v, k) => {
    const li = document.createElement('li');
    li.className = 'vn';
    li.setAttribute('data-reveal', '');
    li.style.setProperty('--i', k);
    li.innerHTML =
      `<span class="vn__tile" aria-hidden="true"></span>` +
      `<span class="t-label vn__n" aria-hidden="true">${pad2(k + 2)}</span>` +
      `<div class="vn__txt"><p class="t-label vn__kind">${txt(v.kind)}</p><h3 class="vn__name">${txt(v.name)}</h3></div>`;
    tile(li.querySelector('.vn__tile'), v, k + 1);
    li.addEventListener('mouseenter', () => turn(li.querySelector('.vn__tile')));
    list.append(li);
  });

  /* ---------- blocks snap to whole modules ---------- */
  const snapped = [root.querySelector('.venues__head'), ...list.children];
  function snap() {
    const m = K.grid.m;
    snapped.forEach((el, i) => {
      el.style.minHeight = '0px';
      if (i === 0 && K.grid.cols <= 4) { el.style.minHeight = ''; return; } // no gridlines on phones: the heading keeps its own height
      const h = el.offsetHeight;
      el.style.minHeight = Math.max(1, Math.ceil(h / m - 0.02)) * m + 'px';
    });
  }
  snap();
  K.onResize(snap);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(snap);
  addEventListener('load', snap);
})();
