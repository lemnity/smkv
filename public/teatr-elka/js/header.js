/* header — glass bar + garland once you travel, mobile menu, active location (journey:location, IntersectionObserver fallback).
   Also owns the shared confetti burst: window.TEConfetti(x, y) and any [data-confetti] click. */
(() => {
  'use strict';
  const hdr = document.querySelector('[data-hdr]');
  if (!hdr) return;
  const btn = hdr.querySelector('[data-hdr-burger]');
  const menu = hdr.querySelector('[data-hdr-menu]');
  const links = [...hdr.querySelectorAll('[data-hdr-link]')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- garland: a twisted green wire sagging between hooks, glass bulbs hanging from sockets ---------- */
  const garland = hdr.querySelector('[data-hdr-garland]');
  const COLORS = ['#FFD27A', '#FF3B4E', '#22C27A', '#FFB02E', '#4C9BFF', '#FF6FB0'];
  let gw = 0;
  function buildGarland() {
    if (!garland) return;
    const W = garland.clientWidth;
    if (!W || Math.abs(W - gw) < 2) return;
    gw = W;
    const n = Math.max(3, Math.round(W / 190)), sw = W / n, top = 2, sag = 15;
    const cy = top + sag * 2; // quadratic control point → mid sag = sag
    let d = `M0 ${top}`;
    for (let i = 0; i < n; i++) d += ` Q${(i + 0.5) * sw} ${cy} ${(i + 1) * sw} ${top}`;
    const per = Math.max(4, Math.round(sw / 36));
    const rnd = (k) => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
    const frag = [], hooks = [];
    let k = 0;
    for (let i = 0; i <= n; i++) hooks.push(`<circle cx="${(i * sw).toFixed(1)}" cy="${top}" r="2.2"/>`);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < per; j++) {
        const t = (j + 0.5) / per;
        const x = i * sw + t * sw;
        const y = top + 2 * (1 - t) * t * (cy - top);
        const slope = (2 * (1 - 2 * t) * (cy - top)) / sw; // dy/dx along the swag
        const ang = Math.atan(slope) * 57.3 * 0.45 + (rnd(k) - 0.5) * 14; // bulbs hang mostly down, tipped by the wire and a little at random
        frag.push(`<i class="hdr__bulb" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;--c:${COLORS[(k * 5 + i) % COLORS.length]};--r:${ang.toFixed(1)}deg;--d:${(-rnd(k + 9) * 6).toFixed(2)}s;--s:${(3.2 + rnd(k + 3) * 2.4).toFixed(2)}s"><b></b></i>`);
        k++;
      }
    }
    garland.innerHTML = `<svg class="hdr__wire" viewBox="0 0 ${W.toFixed(0)} 40" preserveAspectRatio="none">`
      + `<path class="w1" d="${d}"/><path class="w2" d="${d}"/><path class="w3" d="${d}"/><g class="hk">${hooks.join('')}</g></svg>${frag.join('')}`;
  }
  buildGarland();
  if ('ResizeObserver' in window && garland) new ResizeObserver(buildGarland).observe(garland);
  else addEventListener('resize', buildGarland);

  /* ---------- confetti: one short burst from a point, then the canvas goes away ---------- */
  const CONF = ['#FFC94D', '#E8384F', '#1FA36B', '#FFE7B0', '#5AA8FF'];
  let cv = null, ctx = null, bits = [], raf = 0;
  function tick() {
    const w = innerWidth, h = innerHeight;
    ctx.clearRect(0, 0, w, h);
    bits = bits.filter((b) => b.life > 0 && b.y < h + 20);
    for (const b of bits) {
      b.vx *= 0.985; b.vy = b.vy * 0.985 + 0.32; b.x += b.vx; b.y += b.vy; b.r += b.vr; b.life -= 1;
      ctx.save();
      ctx.globalAlpha = Math.min(1, b.life / 30);
      ctx.translate(b.x, b.y); ctx.rotate(b.r); ctx.scale(1, Math.cos(b.r * 2.2));
      ctx.fillStyle = b.c;
      if (b.round) { ctx.beginPath(); ctx.arc(0, 0, b.s / 2, 0, 6.283); ctx.fill(); } else ctx.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2);
      ctx.restore();
    }
    if (bits.length) raf = requestAnimationFrame(tick);
    else { raf = 0; cv.remove(); cv = null; }
  }
  window.TEConfetti = (x, y) => {
    if (reduce) return;
    if (!cv) {
      cv = document.createElement('canvas');
      cv.setAttribute('aria-hidden', 'true');
      cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:90;pointer-events:none';
      const dpr = Math.min(2, devicePixelRatio || 1);
      cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
      document.body.appendChild(cv);
      ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
    }
    for (let i = 0; i < 90; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, v = 6 + Math.random() * 9;
      bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4,
        s: 6 + Math.random() * 7, c: CONF[i % CONF.length], round: Math.random() < 0.25, life: 90 + Math.random() * 50 });
    }
    if (!raf) raf = requestAnimationFrame(tick);
  };
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-confetti]');
    if (!el) return;
    const r = el.getBoundingClientRect();
    window.TEConfetti(r.left + r.width / 2, r.top + r.height / 2);
  });

  const setSolid = (y) => hdr.classList.toggle('is-solid', y > 24 || hdr.classList.contains('is-open'));
  if (window.TE) TE.onScroll(setSolid);
  else { addEventListener('scroll', () => setSolid(scrollY), { passive: true }); setSolid(scrollY); }

  function setOpen(open, focusFirst) {
    hdr.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    menu.inert = !open;
    document.documentElement.style.overflow = open ? 'hidden' : '';
    setSolid(scrollY);
    if (open && focusFirst) menu.querySelector('a')?.focus({ preventScroll: true });
  }
  btn.addEventListener('click', (e) => setOpen(!hdr.classList.contains('is-open'), e.detail === 0));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && hdr.classList.contains('is-open')) { setOpen(false); btn.focus(); } });
  matchMedia('(min-width: 1101px)').addEventListener('change', (m) => { if (m.matches) setOpen(false); });

  /* active item: the 3D journey tells us where the camera is; sections are the fallback */
  const IDS = ['hero', 'pushka', 'afisha', 'team', 'partner', 'contact'];
  let current = '';
  const mark = (id) => {
    if (id === current) return;
    current = id;
    links.forEach((a) => {
      const on = a.getAttribute('href') === '#' + id;
      a.classList.toggle('is-active', on);
      if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
    });
  };
  let fromJourney = false;
  addEventListener('journey:location', (e) => {
    const i = Number(e.detail && e.detail.index);
    if (!Number.isInteger(i) || !IDS[i]) return;
    fromJourney = true;
    mark(IDS[i]);
  });
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((ents) => {
    if (fromJourney) return;
    for (const e of ents) if (e.isIntersecting) mark(e.target.id);
  }, { rootMargin: '-45% 0px -50% 0px' });
  IDS.map((id) => document.getElementById(id)).filter(Boolean).forEach((s) => io.observe(s));
})();
