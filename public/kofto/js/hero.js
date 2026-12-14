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
    return K.motif(type, { a, rot });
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
      tc = 5;
      if (avail / m >= 8) { tr = 5; rows = Math.max(Math.ceil(avail / m), 7); } // tall tablet: title on top, field around and below
      // landscape: the title keeps whole rows inside the first screen, the field runs one row lower to the fold
      else { tr = Math.max(5, Math.floor(avail / m)); rows = Math.max(tr, Math.ceil(avail / m)); }
    } else { tc = 4; tr = 6; rows = Math.max(rows, tr + 2); }
    return { cols, m, rows, tc, tr };
  }

  function dist(c, r) {
    if (L.cols <= 4) return r - L.tr + 2; // only two rows of field on phones: keep them full
    const o = L.cols >= 12 ? 0 : 1; // a 3-column field starts one step denser, so it reads as the same wall
    if (r < L.tr) return c - L.tc + o;
    if (c < L.tc) return r - L.tr + o;
    return Math.min(c - L.tc, r - L.tr) + o;
  }

  function paint(cell, k, filled) {
    cell.filled = filled;
    if (!filled) { cell.t.innerHTML = ''; return; }
    K.face(cell.t, svgFor(cell.c, cell.r, k));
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
      const svg = next ? svgFor(cell.c, cell.r, k) : '';
      if (K.swap(cell.t, svg, Math.max(0, step) * 85)) cell.filled = next;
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
    if (K.swap(cell.t, svgFor(cell.c, cell.r, ++hk))) cell.filled = true;
  });

  /* cursor proximity: nearby tiles ease back a little, like pressed cards — they stay straight, never tilt */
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
        cell.t.style.transform = `scale(${(1 - e * 0.1).toFixed(3)})`;
        touched.push(cell.t);
      });
    };
    hero.addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; if (!raf) raf = requestAnimationFrame(apply); });
    hero.addEventListener('pointerleave', () => { px = py = -1e4; if (!raf) raf = requestAnimationFrame(apply); });
  }

  /* ---------- the title letters inflate like balloons under the cursor ----------
     Each letter gets its own SVG filter: dilate + blur + threshold rounds and fattens the glyph,
     a blurred copy of that shape is the height map for diffuse and specular light (volume, gloss),
     and a soft shadow drops under it. A springy value v (0 flat → 1 inflated, overshooting) drives it all.
     The letters only grow and lift; they never tilt. */
  function balloons() {
    const NS = 'http://www.w3.org/2000/svg';
    const defs = document.createElementNS(NS, 'svg');
    defs.setAttribute('aria-hidden', 'true');
    defs.setAttribute('width', '0'); defs.setAttribute('height', '0');
    defs.style.position = 'absolute';
    hero.prepend(defs);
    const letters = [];
    [vii, name].forEach((word, w) => {
      const text = word.textContent.trim();
      word.textContent = '';
      const sr = document.createElement('span'); sr.className = 'vh'; sr.textContent = text;
      const vis = document.createElement('span'); vis.className = 'bl-word'; vis.setAttribute('aria-hidden', 'true');
      [...text].forEach((ch, i) => {
        const id = `bl-${w}-${i}`;
        const s = document.createElement('span');
        s.className = 'bl'; s.textContent = ch;
        vis.append(s);
        defs.insertAdjacentHTML('beforeend',
          `<filter id="${id}" x="-30%" y="-30%" width="160%" height="175%" color-interpolation-filters="sRGB">` +
          '<feMorphology in="SourceAlpha" operator="dilate" radius="0" result="fat"/>' +
          '<feGaussianBlur in="fat" stdDeviation="1" result="soft"/>' +
          '<feComponentTransfer in="soft" result="shape"><feFuncA type="linear" slope="14" intercept="-6"/></feComponentTransfer>' +
          '<feGaussianBlur in="shape" stdDeviation="4" result="bump"/>' +
          '<feDiffuseLighting in="bump" surfaceScale="8" diffuseConstant="1.25" lighting-color="#fff" result="diffr"><feDistantLight azimuth="235" elevation="52"/></feDiffuseLighting>' +
          '<feGaussianBlur in="diffr" stdDeviation="2" result="diff0"/>' +
          '<feComponentTransfer in="diff0" result="diff"><feFuncR type="linear" slope=".55" intercept=".47"/><feFuncG type="linear" slope=".55" intercept=".47"/><feFuncB type="linear" slope=".55" intercept=".47"/></feComponentTransfer>' +
          '<feSpecularLighting in="bump" surfaceScale="8" specularConstant=".75" specularExponent="18" lighting-color="#fff" result="specr"><feDistantLight azimuth="235" elevation="48"/></feSpecularLighting>' +
          '<feGaussianBlur in="specr" stdDeviation="2" result="spec"/>' +
          '<feFlood flood-color="#e10102" result="red"/>' +
          '<feBlend in="red" in2="diff" mode="multiply" result="lit"/>' +
          '<feComposite in="spec" in2="lit" operator="arithmetic" k2="1" k3="1" result="glow"/>' +
          '<feComposite in="glow" in2="shape" operator="in" result="body"/>' +
          '<feGaussianBlur in="shape" stdDeviation="6" result="sb"/>' +
          '<feOffset in="sb" dy="10" result="so"/>' +
          '<feComponentTransfer in="so" result="shadow"><feFuncA type="linear" slope=".28"/></feComponentTransfer>' +
          '<feMerge><feMergeNode in="shadow"/><feMergeNode in="body"/></feMerge></filter>');
        const f = defs.lastElementChild;
        letters.push({ el: s, id, word, v: 0, vel: 0, goal: 0,
          dil: f.querySelector('feMorphology'), blur: f.querySelector('[result="soft"]'), bump: f.querySelector('[result="bump"]'),
          lights: f.querySelectorAll('feDiffuseLighting, feSpecularLighting'), smooth: f.querySelectorAll('[result="diff0"], [result="spec"]'), sb: f.querySelector('[result="sb"]'), off: f.querySelector('feOffset') });
      });
      word.append(sr, vis);
    });

    let raf = 0, last = 0;
    const set = (L, on) => { L.goal = on ? 1 : 0; if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } };
    function step(t) {
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
      let busy = false;
      letters.forEach((L) => {
        // an underdamped spring: overshoots, then settles — the rubber of a balloon
        const k = L.goal ? 210 : 150, c = L.goal ? 11 : 14;
        for (let i = 0; i < n; i++) { L.vel += (k * (L.goal - L.v) - c * L.vel) * h; L.v += L.vel * h; }
        if (Math.abs(L.goal - L.v) < 0.002 && Math.abs(L.vel) < 0.01) { L.v = L.goal; L.vel = 0; } else busy = true;
        paint(L);
      });
      raf = busy ? requestAnimationFrame(step) : 0;
    }
    function paint(L) {
      const v = L.v, a = Math.max(0, v);
      if (a < 0.003) { if (L.el.style.filter) { L.el.style.filter = ''; L.el.style.transform = ''; L.el.classList.remove('is-up'); } return; }
      const fs = parseFloat(getComputedStyle(L.word).fontSize) || 100;
      L.dil.setAttribute('radius', (a * fs * 0.013).toFixed(2));
      L.blur.setAttribute('stdDeviation', (0.4 + a * fs * 0.02).toFixed(2));
      const g = Math.max(0.5, a * fs * 0.06);
      L.bump.setAttribute('stdDeviation', g.toFixed(2));
      L.lights.forEach((n) => n.setAttribute('surfaceScale', (g * 1.15).toFixed(2)));
      L.smooth.forEach((n) => n.setAttribute('stdDeviation', Math.max(0.6, fs * 0.012).toFixed(2)));
      L.sb.setAttribute('stdDeviation', (a * fs * 0.035).toFixed(2));
      L.off.setAttribute('dy', (a * fs * 0.06).toFixed(2));
      L.el.style.filter = `url(#${L.id})`;
      L.el.style.transform = `translateY(${(-v * 0.025).toFixed(4)}em) scale(${(1 + v * 0.05).toFixed(4)}, ${(1 + v * 0.07).toFixed(4)})`;
      L.el.classList.add('is-up');
    }
    letters.forEach((L) => {
      L.el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') set(L, true); });
      L.el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') set(L, false); });
      // touch: a tap puffs it up, then it lets the air out
      L.el.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { set(L, true); setTimeout(() => set(L, false), 700); } });
    });
  }
  if (!K.reduce) balloons();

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
