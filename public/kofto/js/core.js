/* VII КОФТО — shared core: the module grid, the tile alphabet, one scroll loop, reveals.
   Exposes window.K. Loaded in <head> (not deferred); DOM work waits for DOMContentLoaded. */
(() => {
  'use strict';
  const RED = '#e10102';
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const rnd = (n) => Math.floor(Math.random() * n);
  const pick = (a) => a[rnd(a.length)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);

  /* ---------- module grid ---------- */
  const grid = { cols: 12, vw: 0, m: 0 };
  const resizeFns = [];
  function measure() {
    const vw = root.clientWidth;
    root.style.setProperty('--vw', vw + 'px');
    const cols = parseInt(getComputedStyle(root).getPropertyValue('--cols'), 10) || 12;
    const changed = cols !== grid.cols || vw !== grid.vw;
    grid.cols = cols; grid.vw = vw; grid.m = vw / cols;
    return changed;
  }
  measure();
  let rT;
  addEventListener('resize', () => {
    clearTimeout(rT);
    rT = setTimeout(() => { if (measure()) resizeFns.forEach((f) => f(grid)); }, 150);
  });

  /* ---------- the tile alphabet (shapes from the forum banner) ---------- */
  const MOTIFS = ['ring', 'disc', 'dframe', 'ddisc', 'play', 'half', 'bow', 'corner', 'roof', 'fade'];
  const SOLID = ['disc', 'dframe', 'ddisc', 'play', 'fade', 'roof'];
  const ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];
  let uid = 0;

  function grad(id, a, live) {
    const spin = live && !reduce
      ? `<animateTransform attributeName="gradientTransform" type="rotate" values="${a} .5 .5;${a + 360} .5 .5" dur="${live}s" repeatCount="indefinite"/>` : '';
    return `<linearGradient id="${id}" gradientTransform="rotate(${a} .5 .5)">` +
      `<stop offset="0" stop-color="${RED}"/><stop offset=".5" stop-color="${RED}" stop-opacity=".8"/>` +
      `<stop offset="1" stop-color="${RED}" stop-opacity=".04"/>${spin}</linearGradient>`;
  }

  /** SVG for one tile. opts: a (gradient angle, deg), rot (quarter turns), live (seconds per gradient turn, 0 = still) */
  function motif(type, opts = {}) {
    const a = opts.a ?? pick(ANGLES), rot = opts.rot ?? 0, live = opts.live || 0;
    const g = 'kg' + (++uid), h = 'kg' + (++uid);
    const G = `url(#${g})`, H = `url(#${h})`;
    let b;
    switch (type) {
      case 'ring': {
        const m = 'kg' + (++uid);
        b = `<mask id="${m}"><path fill="#fff" d="M0 0H100V100Z"/><circle fill="#fff" cx="50" cy="50" r="36"/></mask>` +
          `<rect width="100" height="100" fill="${G}" mask="url(#${m})"/><circle class="p" cx="50" cy="50" r="29"/><circle fill="${H}" cx="50" cy="50" r="23"/>`;
        break;
      }
      case 'disc': b = `<rect width="100" height="100" fill="${G}"/><circle class="p" cx="50" cy="50" r="34"/>`; break;
      case 'dframe': b = `<rect width="100" height="100" fill="${G}"/><path class="p" d="M50 3 97 50 50 97 3 50Z"/><path fill="${H}" d="M50 16 84 50 50 84 16 50Z"/><path class="p" d="M50 33 67 50 50 67 33 50Z"/>`; break;
      case 'ddisc': b = `<rect width="100" height="100" fill="${G}"/><path class="p" d="M50 0 100 50 50 100 0 50Z"/><circle fill="${H}" cx="50" cy="50" r="23"/>`; break;
      case 'play': b = `<rect width="100" height="100" fill="${G}"/><path class="p" d="M0 0 100 50 0 100Z"/>`; break;
      case 'half': b = `<path fill="${G}" d="M0 0H100V100Z"/>`; break;
      case 'bow': b = `<path fill="${G}" d="M0 0 50 50 0 100Z"/><path fill="${H}" d="M100 0 50 50 100 100Z"/>`; break;
      case 'corner': b = `<path fill="${G}" d="M0 0H100L0 100Z"/><path fill="${H}" d="M100 100V52L52 100Z"/>`; break;
      case 'roof': b = `<rect width="100" height="50" fill="${G}"/><path class="p" d="M0 50 50 3 100 50Z"/><rect y="50" width="100" height="50" fill="${H}" opacity=".35"/>`; break;
      default: b = `<rect width="100" height="100" fill="${G}"/>`;
    }
    return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">` +
      `<defs>${grad(g, a, live)}${grad(h, a + 180, live)}</defs><g transform="rotate(${rot * 90} 50 50)">${b}</g></svg>`;
  }
  const random = (opts = {}) => motif(pick(opts.set || MOTIFS), { rot: rnd(4), ...opts });

  /** put an svg into an element as its tile face */
  function face(el, svg) {
    el.classList.add('tl');
    let f = el.querySelector(':scope > .f');
    if (!f) { f = document.createElement('span'); f.className = 'f'; f.setAttribute('aria-hidden', 'true'); el.prepend(f); }
    f.innerHTML = svg;
    if (svg.includes('animateTransform')) watchLive(f);
  }
  /** flip edge-on, change the face, flip back. Returns false if the tile was busy. */
  function swap(el, svg, delay = 0) {
    if (el._busy) return false;
    el._busy = true;
    setTimeout(() => {
      if (reduce) { face(el, svg); el._busy = false; return; }
      el.classList.add('is-flip');
      setTimeout(() => {
        face(el, svg);
        el.classList.remove('is-flip');
        setTimeout(() => { el._busy = false; }, 340);
      }, 260);
    }, delay);
    return true;
  }

  /* a name always gives the same four tiles */
  function hash(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function sign(name, live = 0) {
    const set = MOTIFS.filter((m) => m !== 'fade');
    return [0, 1, 2, 3].map((i) => {
      const h = hash(name + '·' + i);
      return motif(set[h % set.length], { a: ANGLES[(h >>> 5) % 8], rot: (h >>> 9) % 4, live });
    });
  }

  /* live gradients only run while visible */
  const liveIO = 'IntersectionObserver' in window ? new IntersectionObserver((ens) => ens.forEach((en) => {
    const svg = en.target.querySelector('svg');
    if (!svg || !svg.pauseAnimations) return;
    if (en.isIntersecting) svg.unpauseAnimations(); else svg.pauseAnimations();
  }), { rootMargin: '120px' }) : null;
  function watchLive(f) { if (liveIO) liveIO.observe(f); }

  /* ---------- one scroll loop ---------- */
  const scrollFns = [];
  let lastY = scrollY, vel = 0, ticking = false;
  function tick() {
    ticking = false;
    const y = scrollY;
    vel = vel * .8 + (y - lastY) * .2;
    lastY = y;
    const st = { y, vel, vh: innerHeight };
    scrollFns.forEach((f) => f(st));
  }
  const queue = () => { if (!ticking) { ticking = true; requestAnimationFrame(tick); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  function onScroll(fn) { scrollFns.push(fn); queue(); }
  /** 0..1 progress of the viewport through a (tall, sticky) element */
  function progress(el) {
    const r = el.getBoundingClientRect();
    return clamp(-r.top / Math.max(1, r.height - innerHeight));
  }
  function inView(el, margin = 0) {
    const r = el.getBoundingClientRect();
    return r.bottom > -margin && r.top < innerHeight + margin;
  }

  /* ---------- reveal ---------- */
  let revealIO;
  function reveal(scope = document) {
    if (reduce || !('IntersectionObserver' in window)) { scope.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('is-in')); return; }
    revealIO = revealIO || new IntersectionObserver((ens) => ens.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('is-in'); revealIO.unobserve(en.target); }
    }), { rootMargin: '0px 0px -10% 0px' });
    scope.querySelectorAll('[data-reveal]:not(.is-in)').forEach((el) => revealIO.observe(el));
  }
  /** call fn(visible) whenever el enters/leaves the viewport */
  function visible(el, fn, margin = '0px') {
    if (!('IntersectionObserver' in window)) { fn(true); return; }
    new IntersectionObserver(([en]) => fn(en.isIntersecting), { rootMargin: margin }).observe(el);
  }

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /** keep initials and short words with the next word: «Д. И. Менделеева», «им. Словцова» */
  const nb = (s) => String(s).replace(/(^|\s)((?:[А-ЯЁA-Z]\.|им\.|г\.|и|в|на|с|к|о|у|по|для))\s/g, '$1$2 ').replace(/([А-ЯЁ]\.)\s(?=[А-ЯЁ])/g, '$1 ');

  /* ---------- digital headings: letters decode from digits and noise, left to right ----------
     Each letter is wrapped in .dg; while it is still «encoded» it stays in place but transparent (so the line never moves)
     and a glyph from GLYPHS is drawn over it; a block cursor runs ahead of the decoded part. Afterwards the markup is restored. */
  const GLYPHS = '0123456789010110#%/<>_=+▓▒░';
  function scramble(el, opts = {}) {
    if (reduce || !el || el._dg) return;
    const html = el.innerHTML;
    const label = el.textContent.replace(/\s+/g, ' ').trim();
    const chars = [];
    const walk = (n) => [...n.childNodes].forEach((c) => {
      if (c.nodeType === 3) {
        const frag = document.createDocumentFragment();
        [...c.nodeValue].forEach((ch) => {
          if (/\s/.test(ch)) { frag.append(ch); return; }
          const sp = document.createElement('span');
          sp.className = 'dg is-on'; sp.textContent = ch; frag.append(sp); chars.push(sp);
        });
        c.replaceWith(frag);
      } else if (c.nodeType === 1) walk(c);
    });
    walk(el);
    if (!chars.length) { el.innerHTML = html; return; }
    el._dg = true;
    el.setAttribute('aria-label', label);
    el.style.setProperty('--dgc', getComputedStyle(el).color);
    const dur = opts.dur || 1500, n = chars.length, step = Math.min(70, dur / n);
    const at = chars.map((_, i) => 200 + i * step + Math.random() * step * 1.5);
    const t0 = performance.now() + (opts.delay || 0);
    let last = 0;
    const frame = (now) => {
      const t = now - t0, swap = now - last > 110;
      if (swap) last = now;
      let left = 0, cursor = true;
      chars.forEach((c, i) => {
        if (t >= at[i]) { if (c.classList.contains('is-on')) c.classList.remove('is-on', 'is-cur'); return; }
        left++;
        if (t < 0) { if (swap) c.dataset.g = pick(GLYPHS); return; }
        if (cursor) { cursor = false; c.classList.add('is-cur'); c.dataset.g = '█'; return; }
        c.classList.remove('is-cur');
        if (swap) c.dataset.g = pick(GLYPHS);
      });
      if (left) requestAnimationFrame(frame);
      else setTimeout(() => { if (chars[0].isConnected) el.innerHTML = html; el.removeAttribute('aria-label'); el._dg = false; }, 650); // after the last cross-fade; text replaced meanwhile → leave it
    };
    requestAnimationFrame(frame);
  }
  /** decode every big heading once when it comes into view, and again (shorter) on hover */
  function digitalHeads(scope = document) {
    if (reduce) return;
    const heads = [...scope.querySelectorAll('.t-h2')];
    const io = 'IntersectionObserver' in window && new IntersectionObserver((ens) => ens.forEach((en) => {
      if (!en.isIntersecting) return;
      io.unobserve(en.target);
      scramble(en.target, { delay: 120 });
    }), { rootMargin: '0px 0px -12% 0px' });
    heads.forEach((h) => {
      if (io) io.observe(h);
      h.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') scramble(h, { dur: 900 }); });
    });
  }

  window.K = { reduce, grid, MOTIFS, SOLID, ANGLES, motif, random, face, swap, hash, sign, onScroll, onResize: (f) => resizeFns.push(f),
    progress, inView, reveal, visible, scramble, rnd, pick, clamp, easeOut, esc, nb };

  document.addEventListener('DOMContentLoaded', () => {
    // static marks in markup: <span data-motif="ddisc"></span>
    document.querySelectorAll('[data-motif]').forEach((el) => face(el, motif(el.dataset.motif, { a: +el.dataset.a || 0 })));
    // deferred part scripts have already run by now, so reveal also sees the markup they generated
    reveal();
    digitalHeads();
  });
})();
