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
  // a slide advances when its progress bar finishes, so timing always matches what is on screen
  const hero = document.querySelector('.hero');
  const slides = [...hero.querySelectorAll('.hero__slide')];
  const dots = [...hero.querySelectorAll('.dot')];
  const pauseBtn = hero.querySelector('.pause');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const capNum = document.getElementById('slide-num');
  const capText = document.getElementById('slide-cap');
  let cur = 0;

  const restart = (el) => { el.classList.remove('is-active'); void el.offsetWidth; el.classList.add('is-active'); };
  const go = (i) => {
    cur = (i + slides.length) % slides.length;
    slides.forEach((sl, k) => { if (k !== cur) sl.classList.remove('is-active'); });
    dots.forEach((d, k) => {
      d.classList.toggle('is-done', k < cur);
      if (k !== cur) { d.classList.remove('is-active'); d.removeAttribute('aria-current'); }
    });
    restart(slides[cur]);
    restart(dots[cur]);
    dots[cur].setAttribute('aria-current', 'true');
    capNum.textContent = `${cur + 1} / ${slides.length}`;
    capText.textContent = dots[cur].querySelector('.dot__cap').textContent;
  };
  const setPaused = (on) => {
    hero.classList.toggle('is-paused', on);
    pauseBtn.setAttribute('aria-pressed', String(on));
    pauseBtn.setAttribute('aria-label', on ? 'Запустить смену фотографий' : 'Остановить смену фотографий');
  };

  dots.forEach((d) => {
    d.addEventListener('click', () => go(Number(d.dataset.i)));
    d.querySelector('.dot__bar i').addEventListener('animationend', () => { if (d.classList.contains('is-active')) go(cur + 1); });
  });
  pauseBtn.addEventListener('click', () => setPaused(!hero.classList.contains('is-paused')));
  if (reduceMotion) setPaused(true);

  // swipe between photos on touch screens
  let tx0 = null, ty0 = 0;
  hero.addEventListener('touchstart', (e) => { tx0 = e.touches[0].clientX; ty0 = e.touches[0].clientY; }, { passive: true });
  hero.addEventListener('touchend', (e) => {
    if (tx0 === null) return;
    const dx = e.changedTouches[0].clientX - tx0, dy = e.changedTouches[0].clientY - ty0;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(cur + (dx < 0 ? 1 : -1));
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

  // hero intro: photo settles, title lines rise
  requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('is-ready')));
})();
