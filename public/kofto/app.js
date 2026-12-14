/* V КОФТО — Территория смыслов.
   Every picture on the page is a square tile drawn from the forum's pattern:
   red gradients that fade out, cut by paper circles, diamonds and triangles. */
(() => {
  'use strict';

  const RED = '#e10102';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const rnd = (n) => Math.floor(Math.random() * n);
  const pick = (a) => a[rnd(a.length)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /* ---------- the tile alphabet ---------- */
  const MOTIFS = ['bubble', 'disc', 'dframe', 'ddisc', 'play', 'half', 'bow', 'corner', 'roof', 'fade'];
  const ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];
  let uid = 0;

  function grad(id, a, live) {
    const spin = live && !reduce
      ? `<animateTransform attributeName="gradientTransform" type="rotate" values="${a} .5 .5;${a + 360} .5 .5" dur="${live}s" repeatCount="indefinite"/>`
      : '';
    return `<linearGradient id="${id}" gradientTransform="rotate(${a} .5 .5)">` +
      `<stop offset="0" stop-color="${RED}"/><stop offset=".5" stop-color="${RED}" stop-opacity=".78"/>` +
      `<stop offset="1" stop-color="${RED}" stop-opacity=".05"/>${spin}</linearGradient>`;
  }

  function motif(type, a = 0, rot = 0, live = 0) {
    const g = 'k' + (++uid), h = 'k' + (++uid);
    const G = `url(#${g})`, H = `url(#${h})`;
    let b;
    switch (type) {
      // banner tile: a diagonal half-square and a ringed circle on its diagonal, drawn as one shape
      case 'bubble': {
        const m = 'k' + (++uid);
        b = `<mask id="${m}"><path fill="#fff" d="M0 0H100V100Z"/><circle fill="#fff" cx="50" cy="50" r="36"/></mask>` +
          `<rect width="100" height="100" fill="${G}" mask="url(#${m})"/><circle class="p" cx="50" cy="50" r="29"/><circle fill="${H}" cx="50" cy="50" r="23"/>`;
        break;
      }
      case 'disc': b = `<rect width="100" height="100" fill="${G}"/><circle class="p" cx="50" cy="50" r="34"/>`; break;
      case 'dframe': b = `<rect width="100" height="100" fill="${G}"/><path class="p" d="M50 3 97 50 50 97 3 50Z"/><path fill="${H}" d="M50 16 84 50 50 84 16 50Z"/><path class="p" d="M50 33 67 50 50 67 33 50Z"/>`; break;
      case 'ddisc': b = `<rect width="100" height="100" fill="${G}"/><path class="p" d="M50 0 100 50 50 100 0 50Z"/><circle fill="${H}" cx="50" cy="50" r="23"/>`; break;
      case 'play': b = `<rect width="100" height="100" fill="${G}"/><path class="p" d="M0 0 100 50 0 100Z"/>`; break;
      case 'half': b = `<path fill="${G}" d="M0 0H100V100Z"/>`; break;
      case 'bow': b = `<path fill="${G}" d="M0 0 50 50 0 100Z"/><path fill="${H}" d="M100 0 50 50 100 100Z"/>`; break;
      case 'roof': b = `<rect width="100" height="50" fill="${G}"/><path class="p" d="M0 50 50 3 100 50Z"/><rect y="50" width="100" height="50" fill="${H}" opacity=".35"/>`; break;
      case 'corner': b =`<path fill="${G}" d="M0 0H100L0 100Z"/><path fill="${H}" d="M100 100V52L52 100Z"/>`; break;
      default: b = `<rect width="100" height="100" fill="${G}"/>`;
    }
    return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">` +
      `<defs>${grad(g, a, live)}${grad(h, a + 180, live)}</defs><g transform="rotate(${rot * 90} 50 50)">${b}</g></svg>`;
  }

  const randomMotif = (live = 0) => motif(pick(MOTIFS), pick(ANGLES), rnd(4), live);

  function face(el, html) {
    let f = el.querySelector(':scope > .f');
    if (!f) { f = document.createElement('span'); f.className = 'f'; el.prepend(f); }
    f.innerHTML = html;
  }

  /* flip a tile edge-on, change its sign, flip it back */
  function swap(el, html, delay = 0) {
    if (el._busy) return;
    el._busy = true;
    setTimeout(() => {
      if (reduce) { face(el, html); el._busy = false; return; }
      el.classList.add('out');
      setTimeout(() => {
        face(el, html);
        el.classList.remove('out');
        setTimeout(() => { el._busy = false; }, 320);
      }, 280);
    }, delay);
  }

  /* a name always gives the same four tiles */
  function hash(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function sign(name, live = 0) {
    const set = MOTIFS.filter((m) => m !== 'fade');
    return [0, 1, 2, 3].map((i) => {
      const h = hash(name + '·' + i);
      return motif(set[h % set.length], ANGLES[(h >>> 5) % 8], (h >>> 9) % 4, live);
    });
  }

  // static marks in the markup
  $$('[data-motif]').forEach((el) => face(el, motif(el.dataset.motif, pick(ANGLES), 0, 26)));

  /* ---------- hero wall ---------- */
  const WORDS = ['Форум', 'Любовь', 'Имидж', 'Бренд', 'Победы', 'Тайминг', 'Команда', 'Знания', 'Лидерство', 'Смыслы', 'Задачи', 'Креатив'];
  const wall = $('#wall');
  let wallTiles = [];
  let wallW = 0;

  // a wall tile is a sign, a word, a word on a split square, or a breath of paper
  function wallContent() {
    const r = Math.random();
    if (r < .24) return { svg: '' };
    if (r < .31) return { svg: '', word: pick(WORDS) };
    if (r < .38) return { svg: motif('half', pick([0, 45, 90])), word: pick(WORDS), diag: true };
    return { svg: randomMotif(Math.random() < .35 ? 18 + rnd(20) : 0) };
  }
  function fillTile(t, c) {
    face(t, c.svg);
    let w = t.querySelector('.tile__w');
    if (!c.word) { if (w) w.remove(); return; }
    if (!w) { w = document.createElement('span'); t.appendChild(w); }
    w.className = 'tile__w' + (c.diag ? ' tile__w--diag' : '');
    w.textContent = c.word;
  }
  function swapTile(t, delay = 0) {
    if (t._busy) return;
    const c = wallContent();
    t._busy = true;
    setTimeout(() => {
      if (reduce) { fillTile(t, c); t._busy = false; return; }
      t.classList.add('out');
      setTimeout(() => { fillTile(t, c); t.classList.remove('out'); setTimeout(() => { t._busy = false; }, 320); }, 280);
    }, delay);
  }

  function buildWall() {
    const w = document.documentElement.clientWidth;
    const cols = w >= 1100 ? 12 : w > 640 ? 8 : 4;
    const cell = w / cols;
    const rows = Math.ceil(Math.max(window.innerHeight, 560) / cell) + 1;
    wall.style.setProperty('--cell', cell + 'px');
    wallTiles.forEach((t) => t.remove());
    wallTiles = [];
    const frag = document.createDocumentFragment();
    for (let i = 0; i < cols * rows; i++) {
      const t = document.createElement('div');
      t.className = 'tile';
      fillTile(t, wallContent());
      frag.appendChild(t);
      wallTiles.push(t);
    }
    wall.appendChild(frag);
    if (!reduce) {
      // a diagonal wave from the top-left corner
      requestAnimationFrame(() => wallTiles.forEach((t) => {
        t.style.setProperty('--d', Math.round((t.offsetLeft + t.offsetTop) / cell * 55) + 'ms');
        t.classList.add('in');
      }));
    }
    wallW = w;
  }
  buildWall();

  let resizeT;
  addEventListener('resize', () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(() => { if (document.documentElement.clientWidth !== wallW) buildWall(); }, 220);
  });

  const hint = $('.hero__hint');
  wall.addEventListener('pointerover', (e) => {
    const t = e.target.closest('.tile');
    if (!t) return;
    swapTile(t);
    if (hint) hint.style.opacity = '0';
  });

  let heroVisible = true;
  new IntersectionObserver(([en]) => { heroVisible = en.isIntersecting; }).observe(wall);
  if (!reduce) {
    setInterval(() => {
      if (!heroVisible || document.hidden || !wallTiles.length) return;
      swapTile(pick(wallTiles));
    }, 380);
  }

  /* ---------- tape of meanings ---------- */
  const TAPE = [
    ['Развитие', 'Вдохновение', 'Нетворкинг', 'Креативность', 'Лидерство', 'Знания', 'Команда'],
    ['Мотивация', 'Объединение', 'Сообщества', 'Экспертность', 'Карьера', 'Рост', 'Уверенность', 'Успех'],
  ];
  const tapeAnims = [];
  $$('.tape__row').forEach((row, i) => {
    const words = TAPE[i];
    const set = words.map((w) => `<div class="tape__item"><span>${w}</span><i></i></div>`).join('');
    row.innerHTML = set + set;
    $$('i', row).forEach((el) => face(el, randomMotif(30)));
    if (reduce) return;
    const dir = Number(row.dataset.dir);
    const from = dir > 0 ? '0%' : '-50%', to = dir > 0 ? '-50%' : '0%';
    tapeAnims.push(row.animate([{ transform: `translateX(${from})` }, { transform: `translateX(${to})` }], { duration: 56000 + i * 8000, iterations: Infinity }));
  });

  /* ---------- attention: words light up with the scroll ---------- */
  const attn = $('#attn');
  const attnText = $('#attnText');
  attnText.innerHTML = attnText.textContent.split(' ').map((w) => `<span class="w">${w}</span>`).join(' ');
  const attnWords = $$('.w', attnText);

  /* ---------- poster: the press wall, cell by cell ---------- */
  const T = (m, extra = {}) => ({ k: 'tile', m, ...extra });
  const POSTER = [
    { k: 'list', span: 2, vert: 'Проекты', list: ['Тактики', 'Стратегии', 'Медиа', 'Контент', 'Продвижение', 'Решения', 'Вызовы', 'Время'] },
    T('bubble'), T('dframe'), T('disc', { circ: 'Имидж<br>Бренд' }),
    { k: 'list', span: 2, head: 'КОФТО_Ю', list: ['Карьера', 'Рост', 'Уверенность'], left: true },
    T('ddisc'),
    { k: 'big', span: 2, lines: ['Мотивация', 'Нетворкинг'] },
    T('bow', { word: 'Любовь', top: true }),
    { k: 'list', span: 2, list: ['Дисциплина', 'Точность', 'Экспертность', 'Уверенность', 'Качество', 'Успех'], left: true },
    T('half', { word: 'Форум', diag: true }), T('ddisc'), T('bubble', { rot: 1 }),
    T('roof'), T('half', { word: 'Победы', diag: true, a: 90 }),
    { k: 'list', span: 2, list: ['Объединение', 'Мотивация', 'Нетворкинг', 'Сообщества'], left: true },
    T('play'), T('half', { word: 'Тайминг', diag: true, a: 45 }), T('dframe'), T('disc'),
    T('dframe', { a: 270 }),
    { k: 'big', span: 4, lines: ['Вдохновляет', 'на результаты'] },
    { k: 'list', span: 2, vert: 'Задачи', list: ['Креативность', 'Лидерство', 'Знания', 'Команда'], left: true },
    T('fade', { a: 180 }),
  ];
  const poster = $('#poster');
  poster.innerHTML = POSTER.map((c, i) => {
    const d = `style="--d:${(i % 8) * 60}ms"`;
    if (c.k === 'tile') {
      const w = c.word ? `<span class="tile__w${c.diag ? ' tile__w--diag' : ''}${c.top ? ' tile__w--top' : ''}">${c.word}</span>` : '';
      const circ = c.circ ? `<span class="pc__circ">${c.circ}</span>` : '';
      return `<div class="pc pc--tile reveal" ${d} data-i="${i}">${w}${circ}</div>`;
    }
    if (c.k === 'big') {
      return `<div class="pc pc--${c.span} reveal" ${d}><div class="pc__in"><p class="pc__big">${c.lines.map((l, k) => `<span style="--i:${k}">${l}</span>`).join('')}</p></div></div>`;
    }
    const vert = c.vert ? `<span class="pc__vert">${c.vert}</span>` : '';
    const head = c.head ? `<p class="pc__head">${c.head}</p>` : '';
    return `<div class="pc pc--${c.span} reveal" ${d}><div class="pc__in">${vert}<div class="pc__list${c.left ? ' pc__list--l' : ''}${c.list.length > 6 ? ' pc__list--long' : ''}">${head}<ul>${c.list.map((l, k) => `<li style="--i:${k}">${l}</li>`).join('')}</ul></div></div></div>`;
  }).join('');
  const posterTiles = $$('.pc--tile', poster);
  const posterSvg = (c, live) => motif(c.m, c.a ?? pick(ANGLES), c.rot || 0, live);
  posterTiles.forEach((el) => face(el, posterSvg(POSTER[el.dataset.i], 26)));
  // plain tiles keep changing their sign; tiles that carry a word keep their shape so the word stays readable
  const freeTiles = posterTiles.filter((el) => { const c = POSTER[el.dataset.i]; return !c.word && !c.circ; });
  poster.addEventListener('pointerover', (e) => {
    const el = e.target.closest('.pc--tile');
    if (el && freeTiles.includes(el)) swap(el, randomMotif(24));
  });
  let posterVisible = false;
  new IntersectionObserver(([en]) => { posterVisible = en.isIntersecting; }).observe(poster);
  if (!reduce) setInterval(() => { if (posterVisible && !document.hidden) swap(pick(freeTiles), randomMotif(24)); }, 1100);

  /* ---------- program ---------- */
  const DAYS = [
    { d: 14, wd: 'Понедельник', t: [['y', ['Приветствие', 'Открытые обсуждения', 'Мастер-классы', 'Эмбиент-концерт']]] },
    { d: 15, wd: 'Вторник', t: [['y', ['Открытые обсуждения', 'Мастер-классы', 'Спектакль']]] },
    { d: 16, wd: 'Среда', t: [['y', ['Итоговое событие', 'Посвящение в амбассадоры культуры']], ['k', ['Открытие', 'Пленарное заседание|ДК «Нефтяник»', 'Тренинг', 'Эмбиент-концерт']]] },
    { d: 17, wd: 'Четверг', t: [['k', ['Лекции', 'Мастер-классы', 'Дискуссии', 'Литературно-музыкальный перформанс']]] },
    { d: 18, wd: 'Пятница', t: [['k', ['Лекции', 'Мастер-классы', 'Закрытие форума']]] },
  ];
  const TAG = { y: 'КОФТО_Ю <em>+ отраслевой день</em>', k: 'КОФТО' };
  const days = $('#days');
  days.innerHTML = DAYS.map((day, i) => `
    <li class="day reveal" style="--d:${i * 90}ms" data-tracks="${day.t.map((t) => t[0]).join(' ')}">
      <div class="day__tile" data-day-tile><span class="day__num">${day.d}</span></div>
      <div class="day__head"><b>${day.d} апреля</b><span>${day.wd}</span></div>
      ${day.t.map(([k, items]) => `
        <div class="trk" data-track="${k}">
          <p class="trk__tag">${TAG[k]}</p>
          <ul>${items.map((s) => { const [a, b] = s.split('|'); return `<li>${a}${b ? `<small>${b}</small>` : ''}</li>`; }).join('')}</ul>
        </div>`).join('')}
    </li>`).join('');
  $$('[data-day-tile]', days).forEach((el, i) => face(el, motif('disc', ANGLES[(i * 3) % 8], 0, 24 + i * 4)));

  $$('.seg__b').forEach((b) => b.addEventListener('click', () => {
    const f = b.dataset.track;
    $$('.seg__b').forEach((x) => { const on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', on); });
    if (f === 'all') delete days.dataset.filter; else days.dataset.filter = f;
    $$('.day', days).forEach((d) => d.classList.toggle('is-off', f !== 'all' && !d.dataset.tracks.split(' ').includes(f)));
  }));

  /* ---------- team ---------- */
  const TEAM = [
    ['Александр Сидоров', 'Директор департамента культуры Тюменской области', ''],
    ['Ксения Татаренко', 'Продюсер и генеральный менеджер КОФТО', 'Куратор и организатор культурных событий, проектный менеджер, юрист'],
    ['Ксения Ламшина', 'Программный директор КОФТО', 'Шеф-редактор «Культура Москвы», журналист, автор телеграм-канала «Культурные люди». Преподаватель, куратор'],
    ['Ольга Дежурко', 'Программный директор КОФТО_Ю', 'Организатор региональных и всероссийских образовательных и развивающих событий. Педагог, психолог, коуч'],
  ];
  const teamList = $('#teamList');
  teamList.innerHTML = TEAM.map(([n, r, more], i) => `
    <li class="mate reveal" style="--d:${i * 90}ms">
      <div class="mate__sign"><i></i><i></i><i></i><i></i></div>
      <h3>${n}</h3>
      <p><b>${r}</b>${more}</p>
    </li>`).join('');
  $$('.mate', teamList).forEach((m, i) => {
    const s = sign(TEAM[i][0], 34);
    $$('.mate__sign > i', m).forEach((el, k) => face(el, s[k]));
  });

  /* ---------- speakers ---------- */
  const SPK = [
    ['Андрей Пантелеев', 'Заместитель губернатора Тюменской области'],
    ['Александр Сидоров', 'Директор департамента культуры Тюменской области'],
    ['Антон Гетьман', 'Директор Московского театра «Новая Опера» имени Е. В. Колобова, заслуженный работник культуры РФ'],
    ['Анна Трапкова', 'Генеральный директор Музея Москвы'],
    ['Виктор Шалай', 'Директор Государственного объединённого музея-заповедника истории Дальнего Востока имени В. К. Арсеньева'],
    ['Александр Карауш', 'Вице-президент Национальной библиотечной ассоциации «Библиотеки будущего» (НАББ)'],
    ['Оксана Бондаренко', 'Директор Музея транспорта Москвы'],
    ['Юлия Василенко', 'Руководитель отдела специальных проектов и программ развития молодого искусства, исполнительный директор Московской международной биеннале молодого искусства в ММОМА'],
    ['Антон Кочуркин', 'Архитектор, идеолог, художник, эксперт в области развития территорий и создания туристических достопримечательностей, ландшафтный архитектор, руководитель проектной группы «8 линий»'],
    ['Илья Пучеглазов', 'Эмбиент-композитор, музыкант, автор аудиовизуальных проектов, куратор культурных программ на Новой сцене Александринского театра'],
    ['Пётр Термен', 'Один из ведущих исполнителей на терменвоксе в мире, композитор'],
    ['Ольга Дивненко', 'Экстремальный и клинический психолог, куратор программы психологического сопровождения «Музеев Русского Севера» — 2024; тренер — разработчик образовательных программ для взрослых по профилактике профессионального выгорания, к. п. н.'],
    ['Андрей Васенев', 'Основатель и главный редактор медиапроекта «Стол». Попечитель благотворительного фонда «Жить вместе» и куратор премии «Жить вместе», руководитель культурного центра «Боголюбский»'],
    ['Павел Девайкин', 'Генеральный директор медиахолдинга «Сибинформбюро», председатель регионального отделения Союза журналистов России'],
    ['Ольга Адамович', 'Директор Тюменской областной научной библиотеки им. Д. И. Менделеева'],
    ['Анастасия Юдинских', 'Руководитель отдела медиапланирования АНО «Центр информационных проектов»'],
    ['Ярослав Игнатенко', 'Креативный продюсер креативного агентства и продакшена «Vrek»'],
    ['Сергей Пантелеев', 'Руководитель «Центра территориального маркетинга и брендинга» ТПП Тюменской области'],
    ['Анна Скорнякова', 'Заместитель генерального директора по телевизионному производству АНО «Сибинформбюро»'],
    ['Юлия Халитова', 'Начальник отдела молодёжных проектов департамента по общественным связям, коммуникациям и молодёжной политике Тюменской области'],
    ['Алексей Южаков', 'Режиссёр театра и кино, сценарист, продюсер'],
    ['Алиса Свистунова', 'Заведующий научно-методическим отделом Государственной библиотеки Югры'],
    ['Николай Аузин', 'Актёр театра и кино, Тюменский Большой драматический театр'],
    ['Анна Пуртова', 'Дизайнер интерьера, член Союза дизайнеров России, преподаватель Детской школы искусств при ТГИК'],
    ['Фаузия Тажина', 'Художественный руководитель и главный дирижёр оркестра «Камерата Сибири»'],
    ['Юлия Саначина', 'Директор международного паблик-арт проекта «Морфология улиц», продюсер и куратор культурных проектов'],
    ['Мария Новикова', 'Художница, студентка РГХПУ им. С. Г. Строганова, автор скульптуры «Мать природа» в архипарке «Ключи»'],
    ['Ирина Кондратюк', 'Филолог, автор и ведущая Книжного клуба ТОНБ'],
    ['Андрей Сапегин и Кристина Смирнова', 'Телеведущие, ведущие мероприятий, наставники-практики по уверенной речи и публичным выступлениям'],
    ['Елена Клейман', 'Художница, куратор, исследовательница тюменского искусства. Специалист по экспозиционно-выставочной деятельности Тюменского музейно-просветительского объединения'],
    ['Дарья Лобанова', 'Певица, старший преподаватель вокала кафедры музыкального искусства эстрады Тюменского государственного института культуры'],
  ];
  const spkList = $('#spkList');
  spkList.innerHTML = SPK.map(([n, r], i) => `
    <li><button type="button" class="spk__row" data-i="${i}">
      <span class="spk__n">${String(i + 1).padStart(2, '0')}</span>
      <span class="spk__mini"></span>
      <span class="spk__nm">${n}</span>
      <span class="spk__rl">${r}</span>
    </button></li>`).join('');
  const rows = $$('.spk__row', spkList);
  rows.forEach((row, i) => face($('.spk__mini', row), sign(SPK[i][0])[0]));

  const spkSign = $('#spkSign');
  spkSign.innerHTML = '<i></i><i></i><i></i><i></i>';
  const signCells = $$('i', spkSign);
  const spkName = $('#spkName'), spkRole = $('#spkRole');
  let active = -1;
  function showSpeaker(i, first) {
    if (i === active) return;
    active = i;
    rows.forEach((r, k) => r.classList.toggle('is-on', k === i));
    const s = sign(SPK[i][0], 30);
    signCells.forEach((c, k) => { if (first) face(c, s[k]); else { c._busy = false; swap(c, s[k], k * 70); } });
    spkName.textContent = SPK[i][0];
    spkRole.textContent = SPK[i][1];
  }
  showSpeaker(0, true);
  let hoverT;
  rows.forEach((row, i) => {
    row.addEventListener('pointerenter', () => { clearTimeout(hoverT); hoverT = setTimeout(() => showSpeaker(i), 60); });
    row.addEventListener('focus', () => showSpeaker(i));
    row.addEventListener('click', () => showSpeaker(i));
  });

  /* ---------- venues ---------- */
  const VENUES = [
    ['Основная площадка', 'Отель «Восток»', 'dframe'],
    ['16 апреля · пленарное заседание', 'ДК «Нефтяник» им. В. И. Муравленко', 'ddisc'],
    ['Дополнительная площадка', 'Музейный комплекс им. И. Я. Словцова', 'bubble'],
    ['Дополнительная площадка', 'Тюменский драматический театр', 'play'],
    ['Дополнительная площадка', 'Тюменская областная научная библиотека им. Д. И. Менделеева', 'disc'],
  ];
  const venuesGrid = $('#venuesGrid');
  venuesGrid.innerHTML = VENUES.map(([s, n], i) => `
    <li class="venue${i ? '' : ' venue--main'} reveal" style="--d:${i * 80}ms">
      <div class="venue__tile"></div>
      <p class="venue__cap"><small>${s}</small><b>${n}</b></p>
    </li>`).join('');
  $$('.venue__tile', venuesGrid).forEach((el, i) => face(el, motif(VENUES[i][2], ANGLES[(i * 5) % 8], 0, 28)));

  /* ---------- contacts ---------- */
  const CONTACTS = [
    ['Служба гостеприимства', 'Светлана Казанцева', 'kazantsevasn@kto72.ru'],
    ['Приёмная комиссия', 'Юлия Насырова', 'kultura.forum@mail.ru'],
    ['Партнёрство, PR, маркетинг', 'Лилия Плетнёва', 'liliyapletneva@mail.ru'],
    ['Пресс-центр', 'Татьяна Тагильцева', 'tagiltsevatv@72to.ru'],
    ['Общее консультирование', 'Ксения Короткова', 'tel:427-401'],
    ['Новости форума', 'ВКонтакте', 'vk:culture_forum'],
  ];
  const contactsList = $('#contactsList');
  contactsList.innerHTML = CONTACTS.map(([r, n, c], i) => {
    let link;
    if (c.startsWith('tel:')) link = `<a href="tel:+73452427401">${c.slice(4)}</a>`;
    else if (c.startsWith('vk:')) link = `<a href="https://vk.com/${c.slice(3)}" target="_blank" rel="noopener">vk.com/${c.slice(3)}</a>`;
    else link = `<a href="mailto:${c}">${c}</a>`;
    return `<li class="ct${c.startsWith('vk:') ? ' ct--vk' : ''} reveal" style="--d:${i * 70}ms">
      <span class="ct__tile"></span>
      <div><small>${r}</small><b>${n}</b>${link}</div>
    </li>`;
  }).join('');
  $$('.ct__tile', contactsList).forEach((el, i) => face(el, motif(MOTIFS[(i * 2 + 1) % 8], ANGLES[i % 8], 0, 0)));

  /* ---------- finale: the V of the fifth forum ---------- */
  const V = [
    'XX.....XX',
    'XX.....XX',
    '.XX...XX.',
    '.XX...XX.',
    '..XX.XX..',
    '...XXX...',
    '....X....',
  ];
  const vgrid = $('#vgrid');
  // only full squares, so the letter reads as a solid shape
  const vMotif = () => motif(pick(['disc', 'ddisc', 'dframe', 'play', 'fade']), pick([0, 45, 90, 135]), rnd(4), Math.random() < .4 ? 24 : 0);
  const vTiles = [];
  V.join('').split('').forEach((ch) => {
    const el = document.createElement('i');
    if (ch === 'X') {
      face(el, vMotif());
      el._fly = { x: (Math.random() - .5) * 2.4, y: (Math.random() - .3) * 2.2, r: (Math.random() - .5) * 560, d: Math.random() * .4 };
      vTiles.push(el);
    } else {
      el.className = 'ghost';
      face(el, randomMotif());
    }
    vgrid.appendChild(el);
  });
  const finale = $('#finale');
  let vDone = false;
  if (!reduce) {
    setInterval(() => {
      if (vDone && !document.hidden) swap(pick(vTiles), vMotif());
    }, 900);
  }

  /* ---------- scroll: one loop for everything that follows the page ---------- */
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  function progress(sec) {
    const r = sec.getBoundingClientRect();
    return clamp(-r.top / Math.max(1, r.height - innerHeight));
  }
  let lastY = scrollY, vel = 0, ticking = false;

  function onScroll() {
    ticking = false;
    const y = scrollY;
    vel = vel * .8 + (y - lastY) * .2;
    lastY = y;
    if (reduce) return;

    tapeAnims.forEach((a) => { a.playbackRate = 1 + Math.min(10, Math.abs(vel) * .35); });

    const pa = progress(attn);
    attn.style.setProperty('--p', pa.toFixed(3));
    const lit = Math.round(pa * 1.35 * attnWords.length);
    attnWords.forEach((w, i) => w.classList.toggle('lit', i < lit));
    attn.classList.toggle('done', pa > .72);

    const fr = finale.getBoundingClientRect();
    if (fr.top < innerHeight && fr.bottom > 0) {
      const pf = progress(finale);
      finale.style.setProperty('--p', pf.toFixed(3));
      const W = vgrid.clientWidth;
      vTiles.forEach((t) => {
        const f = t._fly;
        const q = easeOut(clamp((pf * 1.6 - f.d) / .8));
        const k = 1 - q;
        t.style.transform = `translate(${(f.x * W * k).toFixed(1)}px, ${(f.y * W * k).toFixed(1)}px) rotate(${(f.r * k).toFixed(1)}deg) scale(${(.35 + .65 * q).toFixed(3)})`;
        t.style.opacity = (.2 + .8 * q).toFixed(3);
      });
      vDone = pf > .75;
    }
  }
  function queue() { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }
  addEventListener('scroll', queue, { passive: true });
  // let the tape slow back down after the scroll stops
  if (!reduce) setInterval(() => { if (Math.abs(vel) > .05) { vel *= .7; tapeAnims.forEach((a) => { a.playbackRate = 1 + Math.min(10, Math.abs(vel) * .35); }); } }, 80);
  onScroll();

  /* ---------- reveal ---------- */
  const io = new IntersectionObserver((ens) => ens.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add('seen'); io.unobserve(en.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal').forEach((el) => io.observe(el));

  /* ---------- header: active section, mobile menu ---------- */
  const navLinks = $$('.nav a');
  const spy = new IntersectionObserver((ens) => ens.forEach((en) => {
    if (!en.isIntersecting) return;
    navLinks.forEach((a) => a.classList.toggle('is-on', a.getAttribute('href') === '#' + en.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  ['program', 'team', 'speakers', 'venues', 'contacts'].forEach((id) => spy.observe(document.getElementById(id)));

  const burger = $('#burger'), menu = $('#menu');
  function setMenu(open) {
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    menu.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
  }
  burger.addEventListener('click', () => setMenu(menu.hidden));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); burger.focus(); } });
})();
