/* hero — the tile field: curated composition, a diagonal wave every ~4 s, hover flips, a soft push near the cursor */
(() => {
  'use strict';
  const K = window.K, KD = window.KD || {};
  const hero = document.querySelector('.hero');
  if (!K || !hero) return;

  /* facts come from KD */
  const F = KD.forum || {};
  const put = (key, v) => { const el = hero.querySelector(`[data-kd="${key}"]`); if (el && v) el.textContent = v; };
  put('full', F.full); put('n', F.n); put('when', F.when); put('city', F.city); put('note', F.datesNote);
  const vk = hero.querySelector('[data-kd="vk"]');
  if (vk && F.vk) vk.href = F.vk;

  const title = hero.querySelector('.hero__title');
  const vii = hero.querySelector('.hero__vii'), name = hero.querySelector('.hero__name');
  const root = document.documentElement;

  /* weighted alphabet: the banner's signature shapes come up most */
  const WEIGHTS = { ring: 4, ddisc: 3, half: 3, dframe: 2, disc: 2, corner: 2, play: 1, bow: 1, roof: 1, fade: 1 };
  const BAG = Object.entries(WEIGHTS).flatMap(([k, n]) => Array(n).fill(k));
  const INKABLE = ['disc', 'ddisc', 'dframe', 'play'];
  const SEED = 'kofto-vii';
  const h = (...a) => K.hash(SEED + a.join(':'));
  const u = (...a) => (h(...a) % 10007) / 10007;
  // fill density by distance (in modules) from the title rectangle: airy next to the type, dense at the far edge
  const DENS = [0.3, 0.55, 0.7, 0.8, 0.86, 0.9];
  const dens = (d) => DENS[Math.min(d, DENS.length - 1)];

  function svgFor(c, r, k) {
    const type = BAG[h(c, r, k, 't') % BAG.length];
    const a = K.ANGLES[h(c, r, k, 'a') % 8];
    const rot = h(c, r, k, 'r') % 4;
    let svg = K.motif(type, { a, rot });
    const ink = INKABLE.includes(type) && u(c, r, k, 'i') < 0.09;
    if (ink) svg = svg.replaceAll('#e10102', '#0f0f12');
    return { svg, ink };
  }

  let L = null, cells = [];

  function topPx() { return parseFloat(getComputedStyle(root).getPropertyValue('--top')) || 64; }

  function plan() {
    const { cols, m } = K.grid;
    const avail = innerHeight - topPx();
    let rows = Math.max(4, Math.floor(avail / m + 0.35));
    let tc, tr;
    if (cols >= 12) { tc = 6; rows = Math.max(rows, 5); tr = rows; }
    else if (cols >= 8) {
      tc = 6;
      if (rows >= 8) { tr = 5; } else { rows = Math.max(rows, 5); tr = rows; }
    } else { tc = 4; tr = 6; rows = Math.max(rows, tr + 2); }
    return { cols, m, rows, tc, tr };
  }

  function dist(c, r) {
    if (L.cols <= 4) return r - L.tr + 2; // only two rows of field on phones: keep them full
    if (r < L.tr) return c - L.tc;
    if (c < L.tc) return r - L.tr;
    return Math.min(c - L.tc, r - L.tr);
  }

  function paint(cell, k, filled) {
    cell.filled = filled;
    if (!filled) { cell.t.innerHTML = ''; cell.el.classList.remove('is-ink'); return; }
    const { svg, ink } = svgFor(cell.c, cell.r, k);
    K.face(cell.t, svg);
    cell.el.classList.toggle('is-ink', ink);
  }

  function build() {
    L = plan();
    hero.style.setProperty('--rows', L.rows);
    hero.style.setProperty('--tc', L.tc);
    hero.style.setProperty('--tr', L.tr);
    cells.forEach((c) => c.el.remove());
    cells = [];
    const frag = document.createDocumentFragment();
    for (let r = 0; r < L.rows; r++) {
      for (let c = 0; c < L.cols; c++) {
        if (c < L.tc && r < L.tr) continue;
        const el = document.createElement('div');
        el.className = 'hero__c';
        el.setAttribute('aria-hidden', 'true');
        el.style.gridArea = `${r + 1} / ${c + 1}`;
        const d = dist(c, r);
        el.style.setProperty('--d', `${120 + (d + r) * 70}ms`);
        const t = document.createElement('span');
        t.className = 'hero__t';
        el.appendChild(t);
        const cell = { el, t, c, r, d, filled: false };
        paint(cell, 0, u(c, r, 0, 'p') < dens(d));
        frag.appendChild(el);
        cells.push(cell);
      }
    }
    hero.appendChild(frag);
    L.c0 = cells.reduce((a, x) => Math.min(a, x.c), L.cols);
    fit();
  }

  /* type: «КОФТО» fills the rectangle's width, «VII» is the big one, both capped by the height */
  function fit() {
    const m = K.grid.m;
    const cs = getComputedStyle(title);
    const pad = parseFloat(cs.paddingLeft) || 20;
    const w = L.tc * m - pad * 2;
    name.style.setProperty('font-size', '100px');
    vii.style.setProperty('font-size', '100px');
    const nw = name.getBoundingClientRect().width, vw = vii.getBoundingClientRect().width;
    name.style.removeProperty('font-size'); vii.style.removeProperty('font-size');
    const fsName = Math.min(w / nw * 100 * 0.98, m * 1.6);
    // VII takes whatever height is left once kicker, meta and buttons are placed
    const kick = hero.querySelector('.hero__kicker').offsetHeight;
    const foot = hero.querySelector('.hero__foot').offsetHeight;
    const gaps = m * 0.3 + m * 0.08 + m * 0.5;
    const H = L.tr * m - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const byH = (H - kick - foot - gaps - fsName * 0.8) / 0.78;
    const byW = w / vw * 100 * (L.cols >= 12 ? 0.62 : L.cols >= 8 ? 0.7 : 0.84);
    const fsVii = Math.max(fsName * 1.15, Math.min(byH, byW));
    title.style.setProperty('--fs-name', fsName.toFixed(1) + 'px');
    title.style.setProperty('--fs-vii', fsVii.toFixed(1) + 'px');
  }

  /* ---------- choreography ---------- */
  let k = 0, timer = 0, vis = false;
  const running = () => vis && !document.hidden && !K.reduce;

  function sweep() {
    k++;
    const flipDir = k % 2; // 0: top-left → bottom-right, 1: bottom-left → top-right
    cells.forEach((cell) => {
      if (u(cell.c, cell.r, k, 'f') > 0.42) return;
      const next = u(cell.c, cell.r, k, 'p') < dens(cell.d);
      if (!next && !cell.filled) return;
      const step = (cell.c - L.c0) + (flipDir ? (L.rows - 1 - cell.r) : cell.r);
      const { svg, ink } = next ? svgFor(cell.c, cell.r, k) : { svg: '', ink: false };
      if (K.swap(cell.t, svg, Math.max(0, step) * 85)) {
        cell.filled = next;
        setTimeout(() => cell.el.classList.toggle('is-ink', ink), Math.max(0, step) * 85 + 260);
      }
    });
  }
  function loop() {
    clearTimeout(timer);
    if (!running()) return;
    timer = setTimeout(() => { if (running()) sweep(); loop(); }, 4000);
  }
  function sync() { if (running()) { if (!timer) loop(); } else { clearTimeout(timer); timer = 0; } }

  K.visible(hero, (v) => { vis = v; sync(); });
  document.addEventListener('visibilitychange', sync);

  /* hover flips a tile (empty cells fill in) */
  let hk = 1000;
  hero.addEventListener('pointerover', (e) => {
    if (K.reduce) return;
    const el = e.target.closest('.hero__c');
    if (!el) return;
    const cell = cells.find((x) => x.el === el);
    if (!cell) return;
    const { svg, ink } = svgFor(cell.c, cell.r, ++hk);
    if (K.swap(cell.t, svg)) { cell.filled = true; setTimeout(() => el.classList.toggle('is-ink', ink), 260); }
  });

  /* cursor proximity: nearby tiles ease back and turn a little, like pressed cards */
  if (!K.reduce && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let px = -1e4, py = -1e4, raf = 0, touched = [];
    const apply = () => {
      raf = 0;
      touched.forEach((t) => { t.style.transform = ''; });
      touched = [];
      const m = K.grid.m, R = m * 1.7;
      const box = hero.getBoundingClientRect();
      cells.forEach((cell) => {
        if (!cell.filled) return;
        const cx = box.left + (cell.c + 0.5) * m, cy = box.top + (cell.r + 0.5) * m;
        const dx = cx - px, dy = cy - py, dd = Math.hypot(dx, dy);
        if (dd > R) return;
        const s = 1 - dd / R, e = s * s;
        const rot = (dx >= 0 ? 1 : -1) * e * 9;
        cell.t.style.transform = `scale(${(1 - e * 0.14).toFixed(3)}) rotate(${rot.toFixed(2)}deg)`;
        touched.push(cell.t);
      });
    };
    hero.addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; if (!raf) raf = requestAnimationFrame(apply); });
    hero.addEventListener('pointerleave', () => { px = py = -1e4; if (!raf) raf = requestAnimationFrame(apply); });
  }

  build();
  if (K.reduce) hero.classList.add('is-in');
  else requestAnimationFrame(() => requestAnimationFrame(() => { hero.classList.add('is-in'); }));

  K.onResize(() => build());
  let lastH = innerHeight, rT;
  addEventListener('resize', () => {
    clearTimeout(rT);
    rT = setTimeout(() => {
      if (Math.abs(innerHeight - lastH) < 60) return; // ignore mobile toolbar jitter
      lastH = innerHeight;
      const p = plan();
      if (p.rows !== L.rows || p.tr !== L.tr) build();
    }, 200);
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => L && fit());
})();
