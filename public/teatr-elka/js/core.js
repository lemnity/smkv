/* Театральная Ёлка 2027 — v3 shared runtime: window.TE */
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const pointer = { x: innerWidth / 2, y: innerHeight / 2 };
  addEventListener('pointermove', (e) => { pointer.x = e.clientX; pointer.y = e.clientY; }, { passive: true });

  const scrollFns = [];
  let ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => { ticking = false; for (const f of scrollFns) f(scrollY); });
  }, { passive: true });
  const onScroll = (fn) => { scrollFns.push(fn); fn(scrollY); };

  const cbs = new WeakMap();
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((ents) => {
    for (const e of ents) if (e.isIntersecting) {
      e.target.classList.add('is-in'); io.unobserve(e.target);
      const cb = cbs.get(e.target); if (cb) cb(e.target);
    }
  }, { threshold: 0.2, rootMargin: '0px 0px -8% 0px' }) : null;
  function reveal(el, cb) {
    if (!el) return;
    if (cb) cbs.set(el, cb);
    if (!io || reduce) { el.classList.add('is-in'); if (cb) cb(el); return; }
    io.observe(el);
  }

  window.TE = { reduce, fine, rand, clamp, lerp, pointer, onScroll, reveal };
})();
