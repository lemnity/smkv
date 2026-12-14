/* header — reading progress, active section, mobile menu */
(() => {
  'use strict';
  const K = window.K, KD = window.KD;
  const hdr = document.querySelector('.hdr');
  if (!hdr || !K || !KD) return;

  const get = (path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), KD);
  hdr.querySelectorAll('[data-kd-href]').forEach((a) => { const v = get(a.dataset.kdHref); if (v) a.href = v; });

  /* reading progress */
  const bar = hdr.querySelector('.hdr__progress');
  const doc = document.documentElement;
  let lastP = -1;
  K.onScroll(({ y, vh }) => {
    const max = doc.scrollHeight - vh;
    const p = max > 0 ? K.clamp(y / max) : 0;
    if (Math.abs(p - lastP) < .0005) return;
    lastP = p;
    bar.style.transform = `scaleX(${p.toFixed(4)})`;
  });

  /* active section: a thin band at 40% of the viewport */
  const links = [...hdr.querySelectorAll('.hdr__link, .hdr__item')];
  const ids = [...new Set(links.map((a) => a.hash.slice(1)))];
  const secs = ids.map((id) => document.getElementById(id)).filter(Boolean);
  const setActive = (id) => links.forEach((a) => {
    if (id && a.hash === '#' + id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  });
  if ('IntersectionObserver' in window && secs.length) {
    const on = new Set();
    const io = new IntersectionObserver((ens) => {
      ens.forEach((en) => { if (en.isIntersecting) on.add(en.target.id); else on.delete(en.target.id); });
      const cur = ids.filter((id) => on.has(id)).pop();
      setActive(cur || null);
    }, { rootMargin: '-40% 0px -59% 0px' });
    secs.forEach((s) => io.observe(s));
  }

  /* mobile menu */
  const burger = hdr.querySelector('.hdr__burger');
  const menu = hdr.querySelector('.hdr__menu');
  const label = burger.querySelector('.vh');
  const mq = matchMedia('(max-width: 980px)');
  let isOpen = false;
  const focusables = () => [burger, ...menu.querySelectorAll('a[href]')];

  function open() {
    if (isOpen) return;
    isOpen = true;
    hdr.classList.add('is-open');
    burger.setAttribute('aria-expanded', 'true');
    label.textContent = 'Закрыть меню';
    doc.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    const first = menu.querySelector('a[href]');
    setTimeout(() => first && first.focus({ preventScroll: true }), 60);
  }
  function close(returnFocus) {
    if (!isOpen) return;
    isOpen = false;
    hdr.classList.remove('is-open');
    burger.setAttribute('aria-expanded', 'false');
    label.textContent = 'Открыть меню';
    doc.style.overflow = '';
    document.body.style.overflow = '';
    if (returnFocus) burger.focus({ preventScroll: true });
  }

  burger.addEventListener('click', () => (isOpen ? close(true) : open()));
  menu.addEventListener('click', (e) => { if (e.target.closest('a[href^="#"]')) close(false); });
  document.addEventListener('keydown', (e) => {
    if (!isOpen) return;
    if (e.key === 'Escape') { e.preventDefault(); close(true); return; }
    if (e.key === 'Tab') {
      const f = focusables(), i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });
  const onMq = () => { if (!mq.matches) close(false); };
  mq.addEventListener ? mq.addEventListener('change', onMq) : mq.addListener(onMq);
})();
