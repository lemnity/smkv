/* loader — counts 000→100 from what really loads (fonts, images, the window's load event),
   never faster than a short minimum so the screen does not flash; then slides away and is removed.
   A hard timeout lets the page through whatever happens. */
(() => {
  'use strict';
  const ld = document.querySelector('[data-ld]');
  if (!ld) return;
  const root = document.documentElement;
  const num = ld.querySelector('[data-ld-n]'), bar = ld.querySelector('[data-ld-bar]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let again = false;
  try { again = sessionStorage.getItem('kofto-ld') === '1'; sessionStorage.setItem('kofto-ld', '1'); } catch (e) { /* storage off */ }
  const MIN = reduce ? 0 : again ? 450 : 1100;
  const t0 = performance.now();
  root.classList.add('is-loading');

  const imgs = [...document.images];
  let fonts = !document.fonts, loaded = document.readyState === 'complete';
  if (document.fonts) document.fonts.ready.then(() => { fonts = true; });
  addEventListener('load', () => { loaded = true; }, { once: true });

  let shown = 0, over = false;
  const frame = (now) => {
    if (over) return;
    const parts = imgs.filter((i) => i.complete).length + (fonts ? 1 : 0) + (loaded ? 1 : 0);
    const real = parts / (imgs.length + 2);
    const time = Math.min(.9, (now - t0) / (MIN * 1.6 || 1));
    const ready = loaded && fonts && now - t0 >= MIN;
    const goal = ready ? 100 : Math.min(99, 100 * Math.min(real, time));
    shown += (goal - shown) * (ready ? .25 : .08);
    if (ready && goal - shown < .6) shown = 100;
    const v = Math.floor(shown);
    num.textContent = String(v).padStart(3, '0');
    bar.style.transform = `scaleX(${shown / 100})`;
    ld.setAttribute('aria-valuenow', v);
    if (v >= 100) finish(); else requestAnimationFrame(frame);
  };
  function finish() {
    if (over) return;
    over = true;
    num.textContent = '100';
    ld.classList.add('is-done');
    root.classList.remove('is-loading');
    dispatchEvent(new Event('kofto:ready'));
    setTimeout(() => ld.remove(), 1300);
  }
  setTimeout(finish, 7000);
  requestAnimationFrame(frame);
})();
