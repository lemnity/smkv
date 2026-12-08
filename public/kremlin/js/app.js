(() => {
  'use strict';

  const SRC = 'https://kremlinorchestra.ru/';
  const VENUES = {
    mgk:   'Большой зал консерватории',
    dom:   'Колонный зал Дома Союзов',
    sobor: 'Собор Святых Петра и Павла',
    tver:  'Тверская филармония'
  };

  // Moscow time (UTC+3), as listed on kremlinorchestra.ru/afisha/
  const CONCERTS = [
    ['2026-12-08T18:30', 'Времена года', 'tver', '6+', 'p-08-12', 'vremena-goda.html'],
    ['2026-12-11T21:00', 'Орган-оркестр. Симфонические хиты', 'sobor', '12+', 'p-11-12', 'organ-orkestr.-simfonicheskie-xityi.html'],
    ['2026-12-13T19:00', 'Шехеразада. Половецкие пляски. Ночь на Лысой горе', 'mgk', '6+', 'p-13-12', 'shexerazada.-poloveczkie-plyaski.-noch-na-lyisoj-gore.-shedevryi-russkoj-simfonicheskoj-muzyiki.html'],
    ['2026-12-14T19:00', 'Чайковский. Рахманинов', 'mgk', '6+', 'p-14-12', 'p.-chajkovskij.-s.-raxmaninov.html'],
    ['2026-12-16T19:00', 'Новогодний концерт. Чайковский. Великие балеты', 'dom', '6+', 'p-16-12-2', 'novogodnij-konczert.-p.i.chajkovskij.-velikie-baletyi.html'],
    ['2026-12-16T20:00', 'Звуки и свечи. Новый год в Нью-Йорке', 'sobor', '12+', 'p-16-12', 'zvuki-i-svechi.-novyij-god.html'],
    ['2026-12-19T12:00', 'Любимый Щелкунчик', 'dom', '6+', 'p-19-20-12', 'lyubimyij-shhelkunchik.html'],
    ['2026-12-19T14:00', 'Новый год в консерватории. Моцарт, Кальман, Пуччини, Оффенбах', 'mgk', '6+', 'p-19-12', 'novyij-god-v-konservatorii-moczart.-kalman.-puchchini.-offenbax.html'],
    ['2026-12-20T12:00', 'Любимый Щелкунчик', 'dom', '6+', 'p-19-20-12', 'lyubimyij-shhelkunchik20.html'],
    ['2026-12-26T18:00', 'Рождество в соборе. Щелкунчик, Лебединое озеро, Спящая красавица', 'sobor', '12+', 'p-26-12', 'rozhdestvo-v-sobore.-shhelkunchik-lebedinoe-ozero-spyashhaya-krasavicza.html'],
    ['2026-12-26T19:00', 'Большая опера. Гала-концерт', 'mgk', '6+', 'p-26-12-2', 'gala-konczert-bolshaya-opera.-opera-deti.html']
  ].map(([iso, title, venue, age, poster, path]) => ({
    date: new Date(iso + ':00+03:00'), title, venue, age,
    poster: 'assets/img/' + poster + '.jpg',
    url: SRC + path
  }));

  const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const WEEKDAYS = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
  const pad = (n) => String(n).padStart(2, '0');
  const msk = (d) => {
    const m = new Date(d.getTime() + 3 * 3600e3);
    return { day: m.getUTCDate(), month: MONTHS[m.getUTCMonth()], wd: WEEKDAYS[m.getUTCDay()], time: pad(m.getUTCHours()) + ':' + pad(m.getUTCMinutes()) };
  };
  const esc = (s) => s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  // a concert counts as past once it has ended (about 2.5 hours after the start)
  const now = Date.now();
  const isPast = (c) => c.date.getTime() + 2.5 * 3600e3 < now;

  /* ---------- afisha rail ---------- */
  const rail = document.getElementById('rail');
  rail.innerHTML = CONCERTS.map((c) => {
    const p = msk(c.date);
    return `<article class="card${isPast(c) ? ' is-past' : ''}" data-venue="${c.venue}">
      <a class="card__link" href="${c.url}" draggable="false">
        <span class="card__poster">
          <img src="${c.poster}" alt="" width="509" height="720" loading="lazy" draggable="false">
          <span class="card__date"><b>${p.day}</b><small>${p.month.slice(0, 3)}</small></span>
          <span class="card__age">${c.age}</span>
        </span>
        <div class="card__meta">
          <span class="card__when">${p.wd}, ${p.time}${isPast(c) ? ', прошёл' : ''}</span>
          <h3 class="card__title">${esc(c.title)}</h3>
          <span class="card__venue">${VENUES[c.venue]}</span>
        </div>
      </a>
    </article>`;
  }).join('');

  const cards = [...rail.querySelectorAll('.card')];
  const empty = document.getElementById('afisha-empty');
  const tabs = document.querySelectorAll('.tab');
  const [prev, next] = document.querySelectorAll('.arrow');

  const updateArrows = () => {
    const max = rail.scrollWidth - rail.clientWidth - 2;
    prev.disabled = rail.scrollLeft <= 2;
    next.disabled = rail.scrollLeft >= max;
  };

  tabs.forEach((tab) => tab.addEventListener('click', () => {
    const f = tab.dataset.f;
    tabs.forEach((t) => { const on = t === tab; t.classList.toggle('is-on', on); t.setAttribute('aria-pressed', String(on)); });
    let shown = 0;
    cards.forEach((c) => { const ok = f === 'all' || c.dataset.venue === f; c.hidden = !ok; shown += ok; });
    empty.hidden = shown > 0;
    rail.scrollTo({ left: 0, behavior: 'auto' });
    updateArrows();
  }));

  const step = () => {
    const card = cards.find((c) => !c.hidden);
    return card ? (card.getBoundingClientRect().width + 20) * Math.max(1, Math.floor(rail.clientWidth / (card.getBoundingClientRect().width + 20)) - 1) : rail.clientWidth * .8;
  };
  [prev, next].forEach((btn) => btn.addEventListener('click', () => rail.scrollBy({ left: step() * Number(btn.dataset.dir), behavior: 'smooth' })));
  rail.addEventListener('scroll', updateArrows, { passive: true });
  window.addEventListener('resize', updateArrows);
  updateArrows();

  // drag to scroll with a mouse; a drag never fires the link click
  let dragX = 0, startLeft = 0, dragging = false, moved = false;
  rail.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    dragging = true; moved = false; dragX = e.clientX; startLeft = rail.scrollLeft;
  });
  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - dragX;
    if (!moved && Math.abs(dx) > 6) { moved = true; rail.style.scrollSnapType = 'none'; rail.style.cursor = 'grabbing'; }
    if (moved) rail.scrollLeft = startLeft - dx;
  });
  window.addEventListener('pointerup', () => {
    if (!dragging) return;
    dragging = false; rail.style.cursor = '';
    if (moved) {
      const keep = rail.scrollLeft;
      rail.style.scrollSnapType = '';
      rail.scrollLeft = keep;
    }
  });
  rail.addEventListener('click', (e) => { if (moved) { e.preventDefault(); moved = false; } }, true);

  /* ---------- next concert in hero ---------- */
  const upcoming = CONCERTS.find((c) => !isPast(c)) || CONCERTS[CONCERTS.length - 1];
  if (upcoming) {
    const p = msk(upcoming.date);
    document.getElementById('next').href = upcoming.url;
    const img = document.getElementById('next-img');
    img.src = upcoming.poster;
    img.alt = 'Афиша концерта «' + upcoming.title + '»';
    document.getElementById('next-date').textContent = `${p.day} ${p.month}, ${p.time}`;
    document.getElementById('next-title').textContent = upcoming.title;
  }

  /* ---------- hero slider ---------- */
  const hero = document.querySelector('.hero');
  const slides = [...hero.querySelectorAll('.hero__slide')];
  const SLIDE_MS = 7000;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cur = 0, timer = 0;

  // the new photo fades in on top; the previous one stays fully visible underneath until covered
  const go = (i) => {
    const next = (i + slides.length) % slides.length;
    if (next === cur) return;
    slides.forEach((sl) => sl.classList.remove('is-prev'));
    slides[cur].classList.add('is-prev');
    slides[cur].classList.remove('is-active');
    cur = next;
    slides[cur].classList.add('is-active');
    clearTimeout(go.t);
    go.t = setTimeout(() => slides.forEach((sl, k) => { if (k !== cur) sl.classList.remove('is-prev'); }), 1700);
  };
  // first photo also gets the slow zoom: it starts enlarged until the hero goes live
  requestAnimationFrame(() => requestAnimationFrame(() => hero.classList.add('is-live')));
  const play = () => { clearInterval(timer); if (!reduceMotion && !document.hidden) timer = setInterval(() => go(cur + 1), SLIDE_MS); };
  document.addEventListener('visibilitychange', play);
  play();

  /* ---------- scroll-driven intro ---------- */
  // p runs 0 → 1 while the pinned first screen is scrolled through
  const parts = [...hero.querySelectorAll('[data-h]')].map((el) => {
    const [a, b] = el.dataset.h.split(',').map(Number);
    return { el, a, b };
  });
  const heroRow = hero.querySelector('.hero__row');
  const span = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  let ticking = false;

  const paint = () => {
    ticking = false;
    const total = hero.offsetHeight - window.innerHeight;
    const p = total > 0 ? Math.min(1, Math.max(0, -hero.getBoundingClientRect().top / total)) : 1;
    const sh = span(p, 0.02, 0.58);
    hero.style.setProperty('--shade', (sh * sh * (3 - 2 * sh)).toFixed(4)); // smoothstep: the dark visibly rises
    hero.style.setProperty('--hint', (1 - span(p, 0, 0.12)).toFixed(3));
    parts.forEach(({ el, a, b }) => {
      const o = easeOut(span(p, a, b));
      el.style.setProperty('--o', o.toFixed(4));
      if (el === heroRow) heroRow.style.pointerEvents = o > 0.6 ? '' : 'none';
    });
  };
  if (!reduceMotion) {
    paint();
    const onScrollPaint = () => { if (!ticking) { ticking = true; requestAnimationFrame(paint); } };
    window.addEventListener('scroll', onScrollPaint, { passive: true });
    window.addEventListener('resize', onScrollPaint);
    // a keyboard user tabbing into the hidden text gets it scrolled into view
    hero.addEventListener('focusin', () => {
      const end = hero.offsetTop + (hero.offsetHeight - window.innerHeight) * 0.8;
      if (window.scrollY < end) window.scrollTo({ top: end, behavior: 'auto' });
    });
  }

  // swipe between photos on touch screens
  let tx0 = null, ty0 = 0;
  hero.addEventListener('touchstart', (e) => { tx0 = e.touches[0].clientX; ty0 = e.touches[0].clientY; }, { passive: true });
  hero.addEventListener('touchend', (e) => {
    if (tx0 === null) return;
    const dx = e.changedTouches[0].clientX - tx0, dy = e.changedTouches[0].clientY - ty0;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { go(cur + (dx < 0 ? 1 : -1)); play(); }
    tx0 = null;
  }, { passive: true });

  /* ---------- header & menu ---------- */
  const hdr = document.querySelector('.hdr');
  const onScroll = () => hdr.classList.toggle('is-scrolled', window.scrollY > 24);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const burger = document.querySelector('.burger');
  const nav = document.getElementById('nav');
  const setMenu = (open) => {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    nav.classList.toggle('is-open', open);
    hdr.classList.toggle('menu-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); burger.focus(); } });
  window.matchMedia('(min-width: 961px)').addEventListener('change', (m) => { if (m.matches) setMenu(false); });

  const links = [...nav.querySelectorAll('a[href^="#"]')];
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) links.forEach((a) => a.classList.toggle('is-current', a.getAttribute('href') === '#' + en.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  links.forEach((a) => { const s = document.querySelector(a.getAttribute('href')); if (s) spy.observe(s); });

  /* ---------- odometer numbers ---------- */
  // each digit rolls through a full 0–9 loop and stops on its value when the number scrolls into view
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const nums = [...document.querySelectorAll('.facts dt, .bento__year')];
    nums.forEach((el) => {
      const text = el.textContent.trim();
      if (!/^\d+$/.test(text)) return;
      const digits = [...text].map((d, k) => {
        const rows = Array.from({ length: 20 }, (_, n) => `<span>${n % 10}</span>`).join('') + `<span>${d}</span>`;
        // later digits travel further and start a little later, like a mechanical counter
        return `<span class="odo__d"><span class="odo__col" style="--idx:${20};--dd:${k * 90}ms">${rows}</span></span>`;
      }).join('');
      el.innerHTML = `<span class="visually-hidden">${text}</span><span class="odo" aria-hidden="true">${digits}</span>`;
    });
    const counter = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-counted'); counter.unobserve(en.target); } });
    }, { threshold: .6 });
    nums.forEach((el) => counter.observe(el));
  }

  /* ---------- reveal ---------- */
  // siblings revealed together get a short stagger
  document.querySelectorAll('[data-r]').forEach((el) => {
    const group = [...el.parentElement.children].filter((c) => c.hasAttribute('data-r'));
    el.style.setProperty('--d', Math.min(group.indexOf(el), 5) * 80 + 'ms');
  });
  const reveal = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); reveal.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
  document.querySelectorAll('[data-r]').forEach((el) => reveal.observe(el));

})();
