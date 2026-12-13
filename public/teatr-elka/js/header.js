/* header — glass bar once you travel, mobile menu, active location (journey:location, IntersectionObserver fallback). */
(() => {
  'use strict';
  const hdr = document.querySelector('[data-hdr]');
  if (!hdr) return;
  const btn = hdr.querySelector('[data-hdr-burger]');
  const menu = hdr.querySelector('[data-hdr-menu]');
  const links = [...hdr.querySelectorAll('[data-hdr-link]')];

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
  const IDS = ['hero', 'afisha', 'pushka', 'team', 'partner', 'contact'];   // same order as LOCS in journey.module.js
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
