/* speakers — organizers and speakers of the V forum as sign cards (K.sign), first 12 + «Показать всех». */
(() => {
  'use strict';
  const K = window.K, KD = window.KD;
  const root = document.getElementById('speakers');
  if (!K || !KD || !root) return;

  const FIRST = 12;
  const pad2 = (n) => String(n).padStart(2, '0');
  const txt = (s) => K.nb(K.esc(s));

  /* the sign, rotated a quarter turn: same four tiles, each turned once more */
  const turned = (svg) => svg.replace(/<g transform="rotate\((\d+) 50 50\)">/, (_, d) => `<g transform="rotate(${(+d + 90) % 360} 50 50)">`);

  function signEl(name, big) {
    const el = document.createElement('div');
    el.className = 'sg' + (big ? ' sg--big' : '');
    el.setAttribute('aria-hidden', 'true');
    K.sign(name).forEach((svg) => { const t = document.createElement('span'); el.append(t); K.face(t, svg); });
    return el;
  }

  /* hover: the four tiles flip clockwise to the turned sign, then back */
  const ORDER = [0, 1, 3, 2];
  function play(card) {
    if (card._run || K.reduce) return;
    card._run = true;
    const name = card.dataset.name;
    const tiles = card.querySelectorAll('.sg > span');
    const there = K.sign(name).map(turned);
    ORDER.forEach((i, k) => K.swap(tiles[i], there[i], k * 90));
    setTimeout(() => {
      const back = K.sign(name);
      ORDER.forEach((i, k) => K.swap(tiles[i], back[i], k * 90));
      setTimeout(() => { card._run = false; }, 3 * 90 + 700);
    }, 3 * 90 + 600 + 650);
  }

  /* ---------- organizers ---------- */
  const team = root.querySelector('[data-team]');
  KD.team.forEach((p, i) => {
    const li = document.createElement('li');
    li.className = 'sp-lead';
    li.dataset.name = p.name;
    li.setAttribute('data-reveal', '');
    li.style.setProperty('--i', i);
    li.innerHTML =
      `<span class="t-label sp-lead__n" aria-hidden="true">${pad2(i + 1)}</span>` +
      `<div class="sp-lead__txt"><h4 class="sp-lead__name">${txt(p.name)}</h4><p class="sp-lead__role">${txt(p.role)}</p></div>` +
      (p.more ? `<p class="sp-lead__more">${txt(p.more)}</p>` : '');
    li.prepend(signEl(p.name, true));
    team.append(li);
  });
  root.querySelector('[data-team-count]').textContent = pad2(KD.team.length);

  /* ---------- speakers ---------- */
  const list = root.querySelector('[data-list]');
  const all = KD.speakers;
  const TRACK = { k: 'КОФТО', y: 'КОФТО_Ю' };
  all.forEach((p, i) => {
    const li = document.createElement('li');
    li.className = 'sp';
    li.dataset.name = p.n;
    if (i < FIRST) { li.setAttribute('data-reveal', ''); li.style.setProperty('--i', i % 3); } else li.hidden = true;
    li.innerHTML =
      `<div class="sp__txt"><div class="sp__top"><h4 class="sp__name">${txt(p.n)}</h4>` +
      (p.d ? `<span class="t-label sp__when" title="${TRACK[p.t]}, ${p.d} апреля 2025"><span class="vh">Выступал(а) </span>${p.d}.04</span>` : '') + `</div>` +
      `<p class="sp__role" title="${K.esc(p.r)}">${txt(p.r)}</p></div>`;
    li.prepend(signEl(p.n, false));
    list.append(li);
  });
  root.querySelector('[data-sp-count]').textContent = pad2(all.length);

  [team, list].forEach((ul) => ul.addEventListener('mouseover', (e) => {
    const card = e.target.closest('.sp, .sp-lead');
    if (card && !card.contains(e.relatedTarget)) play(card);
  }));

  /* ---------- rows snap to half modules ---------- */
  function snap() {
    const step = K.grid.m / 2;
    const head = root.querySelector('.speakers__head');
    head.style.minHeight = '0px';
    if (K.grid.cols > 4) head.style.minHeight = Math.ceil(head.offsetHeight / K.grid.m - 0.02) * K.grid.m + 'px';
    let spH = 0;
    const cards = [...root.querySelectorAll('.sp, .sp-lead')];
    cards.forEach((card) => card.style.removeProperty('--h'));
    cards.forEach((card) => {
      if (card.hidden) return;
      let bottom = 0;
      for (const c of card.children) bottom = Math.max(bottom, c.offsetTop + c.offsetHeight);
      const padB = card.classList.contains('sp-lead') ? parseFloat(getComputedStyle(card.lastElementChild).paddingLeft) || 20 : 0;
      const min = card.classList.contains('sp-lead') ? 4 : 2;
      const h = Math.max(min, Math.ceil((bottom + padB - 1) / step)) / 2;
      if (card.classList.contains('sp')) spH = Math.max(spH, h); else card.style.setProperty('--h', h);
    });
    root.querySelector('[data-list]').style.setProperty('--h', spH || 1);
  }

  /* ---------- show all ---------- */
  const btn = root.querySelector('[data-more]');
  const label = root.querySelector('[data-more-text]');
  const rest = [...list.children].slice(FIRST);
  function setBtn(open) {
    btn.setAttribute('aria-expanded', String(open));
    label.textContent = open ? 'Свернуть' : 'Показать всех · ' + all.length;
  }
  if (rest.length) {
    btn.hidden = false;
    setBtn(false);
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      if (open) {
        const per = Math.max(1, Math.floor(K.grid.cols / 4));
        rest.forEach((li, k) => {
          li.hidden = false;
          li.classList.remove('is-wave');
          void li.offsetWidth;
          const n = FIRST + k, row = Math.floor(n / per) - Math.floor(FIRST / per), col = n % per;
          li.style.setProperty('--d', (row + col) * 70 + 'ms');
          li.querySelectorAll('.sg > span').forEach((t, j) => t.style.setProperty('--t', [0, 1, 3, 2].indexOf(j) * 60 + 'ms'));
          li.classList.add('is-wave');
        });
        snap();
      } else {
        rest.forEach((li) => { li.hidden = true; li.classList.remove('is-wave'); });
        // bring the head of the list back: the page just got ~20 cards shorter
        const head = list.previousElementSibling;
        const top = head.getBoundingClientRect().top;
        const topbar = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
        if (top < topbar || top > innerHeight * .5) head.scrollIntoView({ block: 'start', behavior: K.reduce ? 'auto' : 'smooth' });
      }
      setBtn(open);
    });
  }

  snap();
  K.onResize(snap);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(snap);
  addEventListener('load', snap);
})();
