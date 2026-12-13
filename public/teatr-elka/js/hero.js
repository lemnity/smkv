/* hero — swelling title lockup with a letter-by-letter entrance, and the countdown to midnight
   1 January 2027, Tyumen time (UTC+5). The 3D square lives in journey.module.js. */
(() => {
  'use strict';
  // title: TE.swell splits it into letters; each letter gets its entrance order (--i)
  const title = document.querySelector('[data-hero-title]');
  const hero = document.querySelector('[data-hero]');
  if (title && hero && window.TE && TE.swell && !TE.reduce) {
    TE.swell(title);
    let i = 0;
    for (const s of title.querySelectorAll('.hero__t1 .sw-l, .hero__t2 .sw-l')) s.style.setProperty('--i', i++);
    for (const s of title.querySelectorAll('.hero__t2 .sw-l')) s.dataset.ch = s.textContent;
    hero.classList.add('hero--split');
  }
  // snow depth on «Ёлка» follows the type size (SVG filter offsets are in px)
  const t2 = document.querySelector('.hero__t2'), depth = document.querySelector('[data-frost-depth]'), lump = document.querySelector('[data-frost-lump]');
  if (t2 && depth) {
    const fit = () => { const fs = parseFloat(getComputedStyle(t2).fontSize) || 160;
      depth.setAttribute('dy', (fs * 0.055).toFixed(1)); if (lump) lump.setAttribute('scale', (fs * 0.045).toFixed(1));
      const fat = document.querySelector('[data-frost-fat]'); if (fat) fat.setAttribute('radius', Math.max(0.8, fs * 0.0075).toFixed(2)); };
    fit(); addEventListener('resize', fit);
  }
  const box = document.querySelector('[data-hero-count]');
  if (!box) return;
  const TARGET = Date.UTC(2026, 11, 31, 19, 0, 0);
  const forms = { d: ['день', 'дня', 'дней'], h: ['час', 'часа', 'часов'], m: ['минута', 'минуты', 'минут'], s: ['секунда', 'секунды', 'секунд'] };
  const plural = (n, f) => { const a = n % 100, b = n % 10; return f[(a > 10 && a < 20) ? 2 : b === 1 ? 0 : (b > 1 && b < 5) ? 1 : 2]; };
  const num = {}, lab = {};
  for (const k of 'dhms') { num[k] = box.querySelector(`[data-u="${k}"]`); lab[k] = box.querySelector(`[data-l="${k}"]`); }
  const row = box.querySelector('[data-hero-count-row]'), done = box.querySelector('[data-hero-done]');
  let timer = 0;
  function tick() {
    let left = Math.max(0, TARGET - Date.now());
    if (!left) { row.hidden = true; done.hidden = false; clearInterval(timer); return; }
    const v = { d: Math.floor(left / 864e5) };
    left -= v.d * 864e5; v.h = Math.floor(left / 36e5);
    left -= v.h * 36e5; v.m = Math.floor(left / 6e4);
    v.s = Math.floor((left - v.m * 6e4) / 1e3);
    for (const k of 'dhms') {
      const t = String(v[k]).padStart(2, '0');
      if (num[k].textContent !== t) num[k].textContent = t;
      lab[k].textContent = plural(v[k], forms[k]);
    }
  }
  tick();
  timer = setInterval(tick, 1000);
})();
