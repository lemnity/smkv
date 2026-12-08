(() => {
  'use strict';

  const SRC = 'https://kremlinorchestra.ru/';
  const VENUES = {
    mgk:   'Большой зал Московской консерватории',
    dom:   'Колонный зал Дома Союзов',
    sobor: 'Кафедральный собор Святых Петра и Павла',
    tver:  'Тверская академическая филармония'
  };

  // Moscow time, as listed on kremlinorchestra.ru/afisha/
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
    date: new Date(iso + ':00+03:00'), iso, title, venue, age,
    poster: 'assets/img/' + poster + '.jpg',
    url: SRC + path
  }));

  const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const WEEKDAYS = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
  const mskParts = (d) => {
    const m = new Date(d.getTime() + 3 * 3600e3); // UTC+3, no DST
    return { day: m.getUTCDate(), month: m.getUTCMonth(), wd: m.getUTCDay(), time: pad(m.getUTCHours()) + ':' + pad(m.getUTCMinutes()) };
  };
  const pad = (n) => String(n).padStart(2, '0');

  // a concert counts as past once it has ended (about 2.5 hours after the start)
  const now = Date.now();
  const isPast = (c) => c.date.getTime() + 2.5 * 3600e3 < now;

  /* ---------- programme ---------- */
  const list = document.getElementById('prog');
  const esc = (s) => s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  list.innerHTML = CONCERTS.map((c) => {
    const p = mskParts(c.date);
    return `<li class="prog__row${isPast(c) ? ' is-past' : ''}" data-venue="${c.venue}" data-poster="${c.poster}">
      <a class="prog__a" href="${c.url}">
        <span class="prog__day">${p.day}<small>${MONTHS[p.month]}</small></span>
        <span class="prog__when">${p.time}<span>${WEEKDAYS[p.wd]}</span></span>
        <span class="prog__title">${esc(c.title)}</span>
        <span class="prog__venue">${VENUES[c.venue]}</span>
        <span class="prog__age" aria-label="Возраст ${c.age}">${c.age}</span>
      </a>
    </li>`;
  }).join('') + '<li class="prog__empty" hidden>В этом зале концертов в декабре нет. Выберите другую площадку.</li>';

  /* filters */
  const chips = document.querySelectorAll('.chip');
  const rows = list.querySelectorAll('.prog__row');
  const empty = list.querySelector('.prog__empty');
  chips.forEach((chip) => chip.addEventListener('click', () => {
    const f = chip.dataset.f;
    chips.forEach((c) => { const on = c === chip; c.classList.toggle('is-on', on); c.setAttribute('aria-pressed', String(on)); });
    let shown = 0;
    rows.forEach((r) => { const ok = f === 'all' || r.dataset.venue === f; r.hidden = !ok; shown += ok; });
    empty.hidden = shown > 0;
  }));

  /* ---------- next concert in hero ---------- */
  const next = CONCERTS.find((c) => !isPast(c)) || CONCERTS[CONCERTS.length - 1];
  if (next) {
    const p = mskParts(next.date);
    const nextLink = document.getElementById('next');
    nextLink.href = next.url;
    document.getElementById('next-img').src = next.poster;
    document.getElementById('next-img').alt = 'Афиша концерта «' + next.title + '»';
    document.getElementById('next-date').textContent = `${p.day} ${MONTHS[p.month]}, ${p.time}`;
    document.getElementById('next-title').textContent = next.title;
    document.getElementById('next-venue').textContent = VENUES[next.venue];
  }

  /* ---------- poster that follows the cursor ---------- */
  const peek = document.getElementById('peek');
  const peekImg = document.getElementById('peek-img');
  const fine = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 961px)');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  let tx = 0, ty = 0, x = 0, y = 0, raf = 0, active = false;

  const loop = () => {
    const k = still.matches ? 1 : 0.18;
    x += (tx - x) * k; y += (ty - y) * k;
    peek.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    raf = (active || Math.abs(tx - x) > .5 || Math.abs(ty - y) > .5) ? requestAnimationFrame(loop) : 0;
  };
  const place = (e) => {
    const w = 200, h = w * 1080 / 764;
    tx = Math.min(e.clientX + 32, window.innerWidth - w - 16);
    ty = Math.max(16, Math.min(e.clientY - h / 2, window.innerHeight - h - 16));
  };

  list.addEventListener('pointerover', (e) => {
    if (!fine.matches) return;
    const row = e.target.closest('.prog__row');
    if (!row) return;
    if (peekImg.getAttribute('src') !== row.dataset.poster) peekImg.src = row.dataset.poster;
    if (!active) { place(e); x = tx; y = ty; }
    active = true;
    peek.classList.add('is-on');
    if (!raf) raf = requestAnimationFrame(loop);
  });
  list.addEventListener('pointermove', (e) => { if (active) place(e); });
  list.addEventListener('pointerleave', () => { active = false; peek.classList.remove('is-on'); });

  // preload posters once idle
  const preload = () => CONCERTS.forEach((c) => { const i = new Image(); i.src = c.poster; });
  ('requestIdleCallback' in window) ? requestIdleCallback(preload) : setTimeout(preload, 1500);

  /* ---------- header ---------- */
  const hdr = document.querySelector('.hdr');
  const onScroll = () => hdr.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const burger = document.querySelector('.burger');
  const nav = document.getElementById('nav');
  const setMenu = (open) => {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    nav.classList.toggle('is-open', open);
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  /* current section in nav */
  const links = [...document.querySelectorAll('.nav a[href^="#"]')];
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      links.forEach((a) => a.classList.toggle('is-current', a.getAttribute('href') === '#' + en.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  links.forEach((a) => { const s = document.querySelector(a.getAttribute('href')); if (s) io.observe(s); });
})();
