/* Музей «Мостострой-11» — kiosk app (vanilla JS rebuild of museum.mstroy.tech)
   Logic mirrors the original: tiles on a fixed grid expand into overlay panels
   (map/objects/history → whole grid, company/directions → centre column,
   partners/people/events → centre+right), "Закрыть" pops the top panel,
   the logo closes everything. Extras: FLIP clip reveal, map zoom + region
   objects, drag/inertia rails, lightbox, background network, idle reset. */
(() => {
  'use strict';
  const D = window.MUSEUM;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nl = (s) => esc(s).replace(/\n/g, '<br>');
  const IC = (n) => `img/icons/${n}.svg`;
  const EASE = 'cubic-bezier(.77,0,.18,1)';
  const EASE_OUT = 'cubic-bezier(.16,1,.3,1)';
  const MONTHS = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];

  const frame = $('#frame');
  const stage = $('#stage');
  const actions = $('#actions');

  /* ---------------- rich text ---------------- */
  const textOf = (t) => (Array.isArray(t) ? t.map((x) => (typeof x === 'string' ? x : x.text)).join(' ') : String(t ?? '')).replace(/\s+/g, ' ').trim();
  function span(x) {
    if (x == null || x === '') return '';
    if (typeof x === 'string') return nl(x);
    if (Array.isArray(x)) return joinRuns(x);
    let t = nl(x.text);
    if (x.bold) t = `<b>${t}</b>`;
    if (x.italic) t = `<i>${t}</i>`;
    if (x.color === 'blue') t = `<span class="blue">${t}</span>`;
    return t;
  }
  function joinRuns(arr) {
    return arr.map((x, i) => (i === 0 ? '' : x && x.inline ? ' ' : '<br>') + span(x)).join('');
  }
  function para(x, base = 'rt') {
    if (x == null || x === '') return '';
    if (typeof x === 'string') return `<p class="${base}">${nl(x)}</p>`;
    if (Array.isArray(x)) return `<p class="${base}">${joinRuns(x)}</p>`;
    const c = [base];
    if (x.color === 'blue') c.push('blue');
    if (x.italic) c.push('it');
    if (x.px) c.push('xl');
    if (x.bold) c.push('bold');
    return `<p class="${c.join(' ')}">${nl(x.text)}</p>`;
  }
  const paras = (list) => (list || []).map((x) => para(x)).join('');

  /* ---------------- small helpers ---------------- */
  function countUp(el, to, dur = 1400, prefix = '', suffix = '') {
    if (RM) { el.textContent = prefix + to + suffix; return; }
    const t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur);
      const v = Math.round(to * (1 - Math.pow(1 - k, 3)));
      el.textContent = prefix + v + suffix;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  function slideshow(el, imgs, every = 5000) {
    el.innerHTML = imgs.map((s, i) => `<div class="ph${i === 0 ? ' on' : ''}" style="background-image:url('${s}')"></div>`).join('');
    const ph = $$('.ph', el);
    if (ph.length < 2 || RM) return;
    let i = 0;
    const id = setInterval(() => {
      if (!el.isConnected) return clearInterval(id);
      ph[i].classList.remove('on');
      i = (i + 1) % ph.length;
      ph[i].classList.add('on');
    }, every);
  }
  function fmtISO(d, withMonth = true) {
    if (!d) return '';
    const [y, m] = String(d).split('-');
    return withMonth && m ? `${MONTHS[+m - 1]} ${y}` : y;
  }
  const yearOf = (d) => String(d).slice(0, 4);

  /* drag-to-scroll with inertia + wheel → horizontal + parallax hook */
  function dragScroll(el, onScroll) {
    let down = false, moved = false, sx = 0, sl = 0, lx = 0, lt = 0, v = 0, raf = 0;
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' || e.button !== 0) return;
      down = true; moved = false; sx = lx = e.clientX; sl = el.scrollLeft; lt = performance.now(); v = 0;
      cancelAnimationFrame(raf);
    });
    el.addEventListener('pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - sx;
      if (!moved && Math.abs(dx) > 6) { moved = true; el.classList.add('drag'); el.setPointerCapture(e.pointerId); }
      if (moved) {
        el.scrollLeft = sl - dx;
        const now = performance.now();
        v = (e.clientX - lx) / Math.max(1, now - lt);
        lx = e.clientX; lt = now;
      }
    });
    const up = () => {
      if (!down) return;
      down = false;
      if (!moved) return;
      setTimeout(() => el.classList.remove('drag'), 0);
      let vel = -v * 16;
      const step = () => { el.scrollLeft += vel; vel *= 0.94; if (Math.abs(vel) > 0.4) raf = requestAnimationFrame(step); };
      if (!RM) step();
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { el.scrollLeft += e.deltaY; e.preventDefault(); }
    }, { passive: false });
    if (onScroll) { el.addEventListener('scroll', () => requestAnimationFrame(onScroll), { passive: true }); requestAnimationFrame(onScroll); }
  }
  function parallax(rail, sel) {
    const r = rail.getBoundingClientRect();
    const mid = r.left + r.width / 2;
    $$(sel, rail).forEach((ph) => {
      const b = ph.parentElement.getBoundingClientRect();
      ph.style.setProperty('--px', `${((b.left + b.width / 2 - mid) / r.width) * -60}px`);
    });
  }

  /* ---------------- clock ---------------- */
  const clockT = $('#clockTime'), clockD = $('#clockDate');
  let lastTime = '';
  function tick() {
    const n = new Date();
    const p = (x) => String(x).padStart(2, '0');
    const t = p(n.getHours()) + p(n.getMinutes());
    if (t !== lastTime) {
      if (!lastTime) {
        clockT.innerHTML = [0, 1].map((i) => `<span class="digit"><span>${t[i]}</span></span>`).join('') + '<span class="colon">:</span>' + [2, 3].map((i) => `<span class="digit"><span>${t[i]}</span></span>`).join('');
      } else {
        const ds = $$('.digit', clockT);
        [...t].forEach((c, i) => {
          if (c === lastTime[i]) return;
          const s = ds[i].firstElementChild;
          s.textContent = c;
          if (!RM) s.animate([{ transform: 'translateY(-100%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 550, easing: EASE_OUT });
        });
      }
      lastTime = t;
    }
    clockD.textContent = `${p(n.getDate())}.${p(n.getMonth() + 1)}.${n.getFullYear()}`;
  }
  tick();
  setInterval(tick, 1000);

  /* ---------------- background: flying dots + network ---------------- */
  (function background() {
    const dots = $('#dots');
    const pos = [[97, 70, 45], [22, 77, 30], [70, 29, 30], [34, 84, 37], [28, 99, 41], [4, 73, 54], [60, 90, 21], [78, 17, 22], [85, 60, 69], [66, 84, 46], [56, 70, 41], [11, 69, 69], [25, 18, 24], [48, 14, 29], [67, 37, 50], [99, 37, 28], [49, 98, 24], [56, 83, 53]];
    dots.innerHTML = pos.map(([t, l, d], i) => `<i class="dot" style="top:${t}%;left:${l}%;--d:${d}s;--dl:-${(i * 1.7) % 10}s"></i>`).join('');
    const bg = $('#bg');
    window.addEventListener('pointermove', (e) => {
      bg.style.setProperty('--mx', `${(e.clientX / innerWidth) * 100}%`);
      bg.style.setProperty('--my', `${(e.clientY / innerHeight) * 100}%`);
      mouse.x = e.clientX; mouse.y = e.clientY;
    }, { passive: true });
    const cv = $('#net');
    const ctx = cv.getContext('2d');
    const mouse = { x: -9999, y: -9999 };
    let W = 0, H = 0, pts = [];
    const dpr = Math.min(1.5, devicePixelRatio || 1);
    function resize() {
      W = innerWidth; H = innerHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(90, (W * H) / 26000));
      pts = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25, r: Math.random() * 1.4 + 0.4 }));
    }
    resize();
    addEventListener('resize', resize);
    if (RM) return;
    const L = 140;
    function draw() {
      if (!document.hidden) {
        ctx.clearRect(0, 0, W, H);
        for (const p of pts) {
          p.x += p.vx; p.y += p.vy;
          if (p.x < 0 || p.x > W) p.vx *= -1;
          if (p.y < 0 || p.y > H) p.vy *= -1;
          const dx = mouse.x - p.x, dy = mouse.y - p.y, dd = dx * dx + dy * dy;
          if (dd < 220 * 220) { p.x -= dx * 0.004; p.y -= dy * 0.004; }
        }
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i];
          for (let j = i + 1; j < pts.length; j++) {
            const b = pts[j], dx = a.x - b.x, dy = a.y - b.y, d = dx * dx + dy * dy;
            if (d < L * L) {
              ctx.strokeStyle = `rgba(159,220,243,${0.16 * (1 - Math.sqrt(d) / L)})`;
              ctx.lineWidth = 0.7;
              ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
            }
          }
          ctx.fillStyle = 'rgba(159,220,243,.55)';
          ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, 6.283); ctx.fill();
        }
      }
      requestAnimationFrame(draw);
    }
    draw();
  })();

  /* touch ripple + tile glare */
  window.addEventListener('pointerdown', (e) => {
    if (RM) return;
    const r = document.createElement('i');
    r.className = 'ripple';
    r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px';
    document.body.append(r);
    setTimeout(() => r.remove(), 700);
  }, { passive: true });
  stage.addEventListener('pointermove', (e) => {
    const t = e.target.closest('.tile');
    if (!t) return;
    const b = t.getBoundingClientRect();
    t.style.setProperty('--gx', `${((e.clientX - b.left) / b.width) * 100}%`);
    t.style.setProperty('--gy', `${((e.clientY - b.top) / b.height) * 100}%`);
  }, { passive: true });

  /* ---------------- SVG map ---------------- */
  const SINCE = D.map.since;
  const regionName = Object.fromEntries(D.map.locations.map((l) => [l.id, l.name]));
  const [, , VBW, VBH] = D.map.viewBox.split(/[ ,]+/).map(Number);
  function mapSvg() {
    const paths = D.map.locations.map((l) => `<path class="region${SINCE[l.id] ? ' act' : ''}" data-id="${l.id}" d="${l.d}"><title>${esc(l.name)}</title></path>`).join('');
    return `<svg viewBox="${D.map.viewBox}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Карта регионов присутствия"><g class="zoom">${paths}<g class="pins"></g></g></svg>`;
  }
  function decorateMap(svg, pinR = 2.2) {
    const pins = $('.pins', svg);
    let html = '';
    $$('.region', svg).forEach((p) => {
      const b = p.getBBox();
      p.style.setProperty('--o', Math.round((b.x / VBW) * 900));
      p._c = [b.x + b.width / 2, b.y + b.height / 2];
      p._b = b;
      if (p.classList.contains('act')) {
        const [cx, cy] = p._c;
        html += `<g class="pinw"><circle class="wave" cx="${cx}" cy="${cy}" r="${pinR}" style="animation-delay:-${(Math.random() * 2.4).toFixed(2)}s"/><circle class="core" cx="${cx}" cy="${cy}" r="${pinR * 0.55}"/></g>`;
      }
    });
    pins.innerHTML = html;
  }

  /* ---------------- home ---------------- */
  const mini = (icon, label) => `<div class="mini"><img class="ic" src="${IC(icon)}" alt=""><span class="tx">${label}</span><img class="arr" src="${IC('right-arrow')}" alt=""></div>`;
  function buildHome() {
    stage.innerHTML = `
    <div class="home" id="home">
      <div class="tile t-map" data-open="map" style="--i:0" role="button" tabindex="0" aria-label="География деятельности">
        <div class="t-title"><img src="${IC('map-marker')}" alt="">География деятельности</div>
        <div class="mini-map">${mapSvg()}</div>
        <span class="pill"><img src="${IC('globe')}" alt="">Узнать подробности</span>
      </div>
      <div class="home-cr">
        <div class="home-center">
          <div class="tile t-company" style="--i:1">
            <div class="ph-wrap" data-open="company"><div class="ph" style="background-image:url('img/company-block.jpg')"></div></div>
            <div class="acts">
              <button class="act a-company" data-open="company">О компании <img class="arr" src="${IC('right-arrow')}" alt=""></button>
              <button class="act a-direction" data-open="directions">Направление деятельности <img class="arr" src="${IC('right-arrow')}" alt=""></button>
            </div>
          </div>
          <div class="tile t-objects" data-open="objects" style="--i:2" role="button" tabindex="0"><div class="slides" id="objSlides"></div><div class="lbl">Объекты <img src="${IC('right-arrow')}" alt=""></div></div>
          <div class="tile t-open" data-open="openObjects" style="--i:3" role="button" tabindex="0"><div class="ph-wrap"><div class="ph" style="background-image:url('img/open-object-block.jpg')"></div></div>${mini('open-objects', 'Открытия объектов')}</div>
          <div class="tile t-partners" data-open="partners" style="--i:4" role="button" tabindex="0">${mini('partners', 'Партнеры')}</div>
        </div>
        <div class="home-right">
          <div class="tile t-people" data-uc="people" style="--i:5" role="button" tabindex="0"><div class="ph-wrap"><div class="ph" style="background-image:url('img/people-block.jpg')"></div></div>${mini('peoples', 'Люди')}</div>
          <div class="tile t-corporate" data-uc="corporate" style="--i:6" role="button" tabindex="0">${mini('corporate-events', 'Корпоративные мероприятия')}</div>
          <div class="tile t-business" data-uc="business" style="--i:7" role="button" tabindex="0">${mini('business-events', 'Деловые мероприятия')}</div>
          <div class="tile t-social" data-uc="social" style="--i:8" role="button" tabindex="0">${mini('social-events', 'Спортивные мероприятия')}<div class="ph-wrap"><div class="ph" style="background-image:url('img/social-events-block.jpg')"></div></div></div>
        </div>
      </div>
    </div>
    <div class="dimmer" id="dimmer"></div>`;
    slideshow($('#objSlides'), [1, 2, 3, 4, 5].map((i) => `img/objects/${i}.jpg`), 4500);
    decorateMap($('.t-map svg'), 4);
    $('#dimmer').addEventListener('click', () => closeTop());
  }

  /* ---------------- home · layout "m11" (MStroy × Мостострой-11 panel, frame 15) ---------------- */
  const LAYOUT = document.body.dataset.layout || '';
  if (LAYOUT) document.documentElement.classList.add(LAYOUT);
  const dmy = (d) => { const [y, m, dd] = String(d).split('-'); return `${String(dd || 1).padStart(2, '0')}.${String(m || 1).padStart(2, '0')}.${y}`; };
  const ARW = (dir) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 ${dir === 'up' ? '20V5M5 11.5 12 4.5l7 7' : '4v15M5 12.5l7 7 7-7'}" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;
  const PEOPLE = [
    { name: 'Руссу Николай Александрович', pos: 'Генеральный директор', img: 'img/CompanyHistoryPage/NikolaiRussuLeadersPhoto.png' },
    { name: D.subCompanies[0].person.name, pos: D.subCompanies[0].person.desc, img: D.subCompanies[0].person.img },
    { name: D.subCompanies[1].person.name, pos: D.subCompanies[1].person.desc, img: D.subCompanies[1].person.img },
    { name: 'Солохин Валентин Фёдорович', pos: 'Руководитель треста в 1975–2005 гг.', img: 'img/CompanyHistoryPage/ValentinSolohinLeadersPhoto.png' },
    { name: 'Дядькин Сергей Николаевич', pos: 'Руководитель компании в 2005–2008 гг.', img: 'img/CompanyHistoryPage/SergeyDyadkinLeadersPhoto.png' },
  ];
  // home map card figures, taken from the museum data (map, «О компании», partners)
  const pNum = (h) => +String(h).replace(/\D/g, '');
  const STATS = [
    { h: 'География', rows: [['Регионов присутствия', '', Object.keys(SINCE).length, ''], ['Работаем сегодня', 'в ', D.mapList.length, ' регионах']] },
    { h: 'Компания', rows: [['Сотрудников', '> ', 5000, ''], ['Собственное производство', 'до ', 90, '%']] },
    { h: 'Партнёры', rows: [['Поставщиков', '> ', pNum(D.partnerStats[0].header), ''], ['Субподрядчиков', '> ', pNum(D.partnerStats[1].header), '']] },
  ];
  function buildHomeM11() {
    const NEWS = [...D.openObjects].sort((a, b) => String(b.dates.open).localeCompare(String(a.dates.open)));
    const prod = D.directions.find((d) => /ПРОИЗВОДСТВ/.test(d.label));
    const SERV = (prod ? prod.sections : []).filter((x) => typeof x === 'string').map((t, i) => ({ t, img: `img/company/${(i % 5) + 1}.jpg` }));
    const statCol = (i) => `<div class="m-stat" style="--s:${i}"><h6>${STATS[i].h}</h6>${STATS[i].rows.map(([l, p, n, sfx]) => `<p>${l} <b data-n="${n}" data-p="${p}" data-sfx="${sfx}">${p}0${sfx}</b></p>`).join('')}</div>`;
    const newsCard = (cls, i) => `<button class="tile m-news ${cls}" style="--i:${i}" data-slot="${i}"><div class="ph"></div><div class="m-cap"><div class="m-meta"><span class="m-tag">Открытия</span><span class="m-date"></span></div><div class="m-ttl"></div></div></button>`;
    stage.innerHTML = `
    <div class="home m11-home" id="home">
      <div class="m-left">
        <h2 class="m-h" style="--i:0">Информационная карта</h2>
        <div class="tile m-map" data-open="mapx" style="--i:1" role="button" tabindex="0" aria-label="Информационная карта — география деятельности">
          <div class="mini-map">${mapSvg()}</div>
          <div class="m-stats">${[0, 1, 2].map(statCol).join('')}</div>
        </div>
        <div class="m-btns">
          <button class="tile m-btn" data-open="history" style="--i:2">45 лет Мостострой-11<i>${ARW('down')}</i></button>
          <button class="tile m-btn" data-open="team" style="--i:3">Руководство<i>${ARW('down')}</i></button>
        </div>
        <h2 class="m-h m-h2" style="--i:4"><button class="u" data-open="company">Мостострой-11</button><span class="x">×</span><button data-open="directions">MStroy</button></h2>
        <div class="tile m-team" style="--i:5">
          <div class="m-lead"><div class="m-av big"></div><div class="m-who"><b></b><span></span></div></div>
          <div class="m-avs">${PEOPLE.map((p, i) => `<button class="m-av" data-p="${i}" aria-label="${esc(p.name)}" style="background-image:url('${p.img}')"></button>`).join('')}<button class="m-av more" data-open="team" aria-label="Вся команда">${ARW('down')}</button></div>
        </div>
      </div>
      <div class="m-right">
        <div class="m-newsgrid">${newsCard('big', 0)}${newsCard('sm', 1)}${newsCard('sm', 2)}</div>
        <div class="m-pager" aria-label="Лента новостей"><button class="pg up" data-nav="-1" aria-label="Предыдущая новость">${ARW('up')}</button><div class="dots2">${NEWS.map((_, i) => `<button data-go="${i}" aria-label="Новость ${i + 1}"></button>`).join('')}</div><button class="pg dn" data-nav="1" aria-label="Следующая новость">${ARW('down')}</button></div>
        <div class="m-arrows"><button class="sq" data-nav="-1" aria-label="Предыдущая новость">${ARW('up')}</button><button class="sq" data-nav="1" aria-label="Следующая новость">${ARW('down')}</button></div>
        <div class="m-row">
          <button class="tile m-card m-obj" style="--i:6"><div class="ph"></div><div class="m-cap"><span class="m-tag">Объекты</span><div class="m-ttl"></div></div></button>
          <button class="tile m-card m-srv" data-open="directions" style="--i:7"><div class="ph"></div><div class="m-cap"><span class="m-tag">Услуги и продукция</span><div class="m-ttl caps"></div></div></button>
        </div>
      </div>
    </div>
    <div class="dimmer" id="dimmer"></div>`;
    const home = $('#home');
    decorateMap($('.m-map svg'), 4);
    $('#dimmer').addEventListener('click', () => closeTop());

    /* people: featured portrait + switchable avatars */
    const lead = $('.m-lead', home);
    let cur = 0;
    const setPerson = (i, anim = true) => {
      cur = i;
      const p = PEOPLE[i];
      const [sur, ...rest] = p.name.split(' ');
      const fill = () => {
        $('.m-av.big', lead).style.backgroundImage = `url('${p.img}')`;
        $('.m-who b', lead).innerHTML = `${esc(sur)}<br>${esc(rest.join(' '))}`;
        $('.m-who span', lead).textContent = p.pos;
      };
      $$('.m-avs [data-p]', home).forEach((b) => b.classList.toggle('on', +b.dataset.p === i));
      if (!anim || RM) return fill();
      lead.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(-2%)' }], { duration: 220, easing: 'ease-in', fill: 'forwards' })
        .finished.then(() => { fill(); lead.animate([{ opacity: 0, transform: 'translateX(3%)' }, { opacity: 1, transform: 'none' }], { duration: 520, easing: EASE_OUT, fill: 'forwards' }); });
    };
    setPerson(0, false);

    /* news feed: 3 visible cards, vertical pager, autoplay */
    const slots = $$('.m-news', home);
    const dots = $$('.dots2 button', home);
    let ni = 0, auto;
    const fillNews = (el, o) => {
      el.dataset.id = o.id;
      $('.ph', el).style.backgroundImage = `url('${o.img}')`;
      $('.m-date', el).textContent = dmy(o.dates.open);
      $('.m-ttl', el).textContent = textOf(o.title);
    };
    const showNews = (i, dir = 0) => {
      ni = (i + NEWS.length) % NEWS.length;
      dots.forEach((d, k) => d.classList.toggle('on', k === ni));
      slots.forEach((el, k) => {
        const o = NEWS[(ni + k) % NEWS.length];
        if (!dir || RM) return fillNews(el, o);
        // conveyor: the old photo + caption slide out, the next ones slide in from the opposite edge
        const ph = $('.ph', el), cap = $('.m-cap', el);
        const oldPh = ph.cloneNode(true), oldCap = cap.cloneNode(true);
        oldPh.classList.add('ghost'); oldCap.classList.add('ghost');
        ph.after(oldPh); cap.after(oldCap);
        fillNews(el, o);
        const drop = (n) => () => n.remove();
        const T = { duration: 820, delay: k * 70, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'both' };
        ph.animate([{ transform: `translateY(${dir * 100}%)` }, { transform: 'translateY(0)' }], T);
        oldPh.animate([{ transform: 'translateY(0)', filter: 'brightness(1)' }, { transform: `translateY(${-dir * 100}%)`, filter: 'brightness(.45)' }], T).finished.then(drop(oldPh), drop(oldPh));
        oldCap.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateY(${-dir * 60}px)` }], { ...T, duration: 420 }).finished.then(drop(oldCap), drop(oldCap));
        cap.animate([{ opacity: 0, transform: `translateY(${dir * 60}px)` }, { opacity: 1, transform: 'none' }], { ...T, duration: 760, delay: k * 70 + 260, easing: EASE_OUT });
      });
    };
    const kick = () => { clearInterval(auto); if (!RM) auto = setInterval(() => { if (!frame.classList.contains('has-panel') && home.isConnected) showNews(ni + 1, 1); }, 7000); };
    showNews(0);
    kick();

    /* bottom row: objects + products, looping on a timer */
    const OBJ = D.objects;
    let ri = 0;
    const objC = $('.m-obj', home), srvC = $('.m-srv', home);
    const fillRow = () => {
      const o = OBJ[ri % OBJ.length], s = SERV[ri % SERV.length];
      objC.dataset.id = o.id;
      $('.ph', objC).style.backgroundImage = `url('${o.img}')`;
      const parts = (Array.isArray(o.title) ? o.title : [o.title]).map((x) => textOf([x])).filter(Boolean);
      $('.m-ttl', objC).textContent = parts.join(' — ') + (o.city ? ` (${objCity(o)})` : '');
      if (s) { $('.ph', srvC).style.backgroundImage = `url('${s.img}')`; $('.m-ttl', srvC).textContent = s.t; }
    };
    const stepRow = (d) => {
      const n = Math.max(OBJ.length, SERV.length);
      ri = (ri + d + n) % n;
      if (RM) return fillRow();
      [objC, srvC].forEach((c, k) => {
        const kids = [$('.ph', c), $('.m-cap', c)];
        Promise.all(kids.map((x) => x.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, delay: k * 80, fill: 'forwards' }).finished)).then(() => {
          fillRow();
          $('.ph', c).animate([{ opacity: 0, transform: `translateY(${d * 6}%) scale(1.08)` }, { opacity: 1, transform: 'none' }], { duration: 800, easing: EASE_OUT, fill: 'forwards' });
          $('.m-cap', c).animate([{ opacity: 0, transform: `translateY(${d * 20}px)` }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 120, easing: EASE_OUT, fill: 'forwards' });
        });
      });
    };
    fillRow();
    if (!RM) setInterval(() => { if (home.isConnected && !frame.classList.contains('has-panel')) stepRow(1); }, 6000);

    home.addEventListener('click', (e) => {
      const nav = e.target.closest('[data-nav]'), go = e.target.closest('[data-go]');
      if (nav) { showNews(ni + +nav.dataset.nav, +nav.dataset.nav); kick(); return; }
      if (go) { const t = +go.dataset.go; if (t !== ni) showNews(t, t > ni ? 1 : -1); kick(); return; }
      const row = e.target.closest('[data-row]');
      if (row) return stepRow(+row.dataset.row);
      const av = e.target.closest('[data-p]');
      if (av) { if (+av.dataset.p !== cur) setPerson(+av.dataset.p); return; }
      const nc = e.target.closest('.m-news');
      if (nc) return openOpenDetail(NEWS, +nc.dataset.id, nc);
      const oc = e.target.closest('.m-obj');
      if (oc) return openObjectDetail(OBJ, +oc.dataset.id, oc);
      if (e.target.closest('.m-lead')) openTeam(lead);
    });
    home.addEventListener('wheel', (e) => {
      if (!e.target.closest('.m-newsgrid, .m-pager')) return;
      e.preventDefault();
      if (home._w) return;
      home._w = setTimeout(() => (home._w = 0), 700);
      const d = e.deltaY > 0 ? 1 : -1;
      showNews(ni + d, d); kick();
    }, { passive: false });
    return {
      reveal() {
        const fmt = (b, v) => { b.textContent = b.dataset.p + v.toLocaleString('ru-RU') + b.dataset.sfx; };
        $$('.m-stat b', home).forEach((b, k) => {
          const to = +b.dataset.n;
          if (RM) return fmt(b, to);
          setTimeout(() => {
            const t0 = performance.now();
            const st = (t) => { const q = Math.min(1, (t - t0) / 1600); fmt(b, Math.round(to * (1 - Math.pow(1 - q, 3)))); if (q < 1) requestAnimationFrame(st); };
            requestAnimationFrame(st);
          }, 700 + k * 120);
        });
      },
    };
  }

  stage.addEventListener('click', (e) => {
    if (e.target.closest('.panel')) return;
    const o = e.target.closest('[data-open]');
    const uc = e.target.closest('[data-uc]');
    if (o) OPEN[o.dataset.open]?.(o.matches('.act') ? o : o.closest('.tile') || o);
    else if (uc) openUC(uc);
  });
  stage.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.tile[role=button]')) { e.preventDefault(); e.target.click(); }
  });

  /* ---------------- panel manager ---------------- */
  const AREAS = { full: [0, 1], center: [0.4, 0.45], centerRight: [0.4, 0.6] };
  const stack = [];
  // panels and tiles share the ms11 corner radius: --r = 1.6u in styles.css, 1u = frame height / 100
  const radius = () => (frame.getBoundingClientRect().height / 100) * 1.6;
  const FULL = () => `inset(0px 0px 0px 0px round ${radius()}px)`;
  function insetFrom(fr, pr) {
    const c = (v) => Math.max(0, v);
    return `inset(${c(fr.top - pr.top)}px ${c(pr.right - fr.right)}px ${c(pr.bottom - fr.bottom)}px ${c(fr.left - pr.left)}px round ${radius()}px)`;
  }
  function openPanel(key, area, from, build) {
    if (stack.some((p) => p.key === key)) return null;
    const [l, w] = AREAS[area];
    const el = document.createElement('div');
    el.className = 'panel opening';
    el.style.cssText = `left:${l * 100}%;width:${w * 100}%;top:0;height:100%`;
    el.dataset.key = key;
    const root = document.createElement('div');
    root.className = 'pin';
    el.append(root);
    el.insertAdjacentHTML('beforeend', '<div class="sweep"></div>');
    stage.append(el);
    const entry = { key, area, el, root, from, api: {} };
    stack.push(entry);
    const built = build(root, entry);
    if (built) Object.assign(entry.api, built);
    const pr = el.getBoundingClientRect();
    const fr = from && from.isConnected ? from.getBoundingClientRect() : { top: pr.top + pr.height / 2 - 2, bottom: pr.top + pr.height / 2 + 2, left: pr.left + pr.width / 2 - 2, right: pr.left + pr.width / 2 + 2 };
    entry.inset = insetFrom(fr, pr);
    const anim = el.animate([{ clipPath: entry.inset }, { clipPath: FULL() }], { duration: RM ? 1 : 800, easing: EASE });
    anim.finished.then(() => { el.classList.remove('opening'); entry.api.onOpen?.(); }).catch(() => {});
    setTimeout(() => el.classList.add('shown'), RM ? 0 : 260);
    frame.classList.add('has-panel');
    renderActions();
    return entry;
  }
  function closeTop(instant = false) {
    const e = stack.pop();
    if (!e) return;
    e.api.onClose?.();
    const pr = e.el.getBoundingClientRect();
    const target = e.from && e.from.isConnected && e.from.getClientRects().length ? insetFrom(e.from.getBoundingClientRect(), pr) : e.inset;
    if (instant || RM) e.el.remove();
    else {
      e.el.style.pointerEvents = 'none';
      e.el.animate([{ clipPath: FULL(), opacity: 1 }, { clipPath: target, opacity: 0.4 }], { duration: 620, easing: EASE, fill: 'forwards' }).finished.then(() => e.el.remove()).catch(() => e.el.remove());
    }
    if (!stack.length) frame.classList.remove('has-panel');
    renderActions();
  }
  function closeAll() {
    while (stack.length > 1) closeTop(true);
    closeTop();
    closeLightbox();
  }
  function renderActions() {
    actions.innerHTML = '';
    const top = stack[stack.length - 1];
    if (!top) return;
    const [l, w] = AREAS[top.area];
    const close = document.createElement('button');
    close.className = 'btn btn-close act-in';
    close.style.right = `${(1 - l - w) * 100}%`;
    close.innerHTML = `<img src="${IC('close')}" alt="">Закрыть`;
    close.addEventListener('click', () => closeTop());
    actions.append(close);
    top.api.actions?.(actions, l, w);
  }
  $('#logo').addEventListener('click', closeAll);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (lb) closeLightbox(); else closeTop(); }
  });
  function restage(root, html) {
    root.innerHTML = html;
    const p = root.closest('.panel');
    p.classList.remove('shown');
    void p.offsetWidth;
    p.classList.add('shown');
  }

  /* ---------------- inner-page wow layer ----------------
     Runs on every piece of content a panel renders — first open, filters, prev/next, region list,
     leaders overlay, partner card — so each re-render gets the same choreography:
     headings rise out of a mask, photos open from behind a navy curtain with a red leading edge
     and settle from a zoom, text and list items rise in sequence, cards get an outlined index
     and follow the pointer with a slight tilt. */
  const FX_HEAD = 'h2, .cp-about h3, .sc-hist h3, .hs-tl h4, .sc-tl h4, .leaders h3, .mp-list h3, .hs-note h4';
  const FX_PHOTO = '.ph, .gal figure, .leader .ph';
  const FX_TEXT = '.txt p, .sc-about .scroll > *, .sc-hist .scroll > *, .hs-story > *, .hs-about > *, .cp-bio > *, .od-text .scroll > *, .ppop-in > *, .hs-person p, .sc-person .card2 > *';
  const FX_LIST = '.mp-list li, .ro-side li, .team-row button, .pcard, .metric, .od-params li, .stats > div, .plist li, .uc > *';
  const FX_TILT = '.pcard, .metric, .card .im';
  // skip anything that already has its own entrance (stag rise, card slide-in, accordion cells)
  const busy = (el) => el.classList.contains('stag') || getComputedStyle(el).animationName !== 'none';
  function fxUp(els, base, step, cap = 14) {
    els.slice(0, cap).forEach((el, i) => {
      if (el.__fx || busy(el)) return;
      el.__fx = 1;
      el.style.setProperty('--fd', `${base + i * step}ms`);
      el.classList.add('fx-up');
      // drop the class once done so hover / tilt transitions on transform work again
      el.addEventListener('animationend', (e) => { if (e.target === el) el.classList.remove('fx-up'); }, { once: true });
    });
  }
  function fx(root) {
    if (RM || !root.closest) return;
    const panel = root.closest('.panel');
    if (!panel) return;
    const base = panel.classList.contains('opening') ? 340 : 60;
    const all = (sel) => [...(root.matches(sel) ? [root] : []), ...root.querySelectorAll(sel)];
    all(FX_HEAD).forEach((h, i) => {
      if (h.__fx) return;
      h.__fx = 1;
      const m = document.createElement('span'), t = document.createElement('span');
      m.className = 'fx-m'; t.className = 'fx-t';
      t.style.setProperty('--fd', `${base + 120 + i * 90}ms`);
      while (h.firstChild) t.append(h.firstChild); // move nodes, so references held by count-ups stay live
      m.append(t); h.append(m);
    });
    all(FX_PHOTO).forEach((ph, i) => {
      if (ph.__fx || ph.closest('.home')) return;
      ph.__fx = 1;
      const cs = getComputedStyle(ph);
      if (cs.position === 'static') ph.style.position = 'relative';
      ph.classList.add('fx-host');
      const d = base + 80 + Math.min(i, 6) * 110;
      const cur = document.createElement('i');
      cur.className = 'fx-cur';
      cur.style.setProperty('--fd', `${d}ms`);
      cur.addEventListener('animationend', () => cur.remove(), { once: true });
      ph.append(cur);
      const z = ph.matches('figure') ? ph.querySelector('img') : ph;
      if (z && getComputedStyle(z).animationName === 'none') {
        z.style.setProperty('--fd', `${d + 150}ms`);
        z.classList.add('fx-zoom');
        z.addEventListener('animationend', (e) => { if (e.target === z) z.classList.remove('fx-zoom'); }, { once: true });
      }
    });
    fxUp(all(FX_TEXT), base + 200, 70);
    const lists = new Map();
    all(FX_LIST).forEach((el) => { const k = el.parentElement; lists.set(k, [...(lists.get(k) || []), el]); });
    lists.forEach((els) => fxUp(els, base + 160, 45, 24));
    all('.rail .card .im').forEach((im, i) => {
      if (im.querySelector('.fx-num')) return;
      im.insertAdjacentHTML('beforeend', `<span class="fx-num">${String(i + 1).padStart(2, '0')}</span>`);
    });
    all(FX_TILT).forEach((el) => el.classList.add('fx-tilt'));
  }
  if (!RM) {
    let queue = new Set(), raf = 0;
    new MutationObserver((muts) => {
      muts.forEach((m) => m.addedNodes.forEach((n) => { if (n.nodeType === 1 && !/(^|\s)fx-/.test(n.className || '')) queue.add(n); }));
      if (queue.size && !raf) raf = requestAnimationFrame(() => { const q = queue; queue = new Set(); raf = 0; q.forEach((n) => n.isConnected && fx(n)); });
    }).observe(stage, { childList: true, subtree: true });
    // pointer tilt for cards, metrics and partner tiles
    let tilted = null;
    const untilt = (el) => { el.style.removeProperty('--rx'); el.style.removeProperty('--ry'); };
    stage.addEventListener('pointermove', (e) => {
      const t = e.target.closest?.('.fx-tilt');
      if (tilted && tilted !== t) untilt(tilted);
      tilted = t;
      if (!t) return;
      const r = t.getBoundingClientRect();
      t.style.setProperty('--ry', `${(((e.clientX - r.left) / r.width) - 0.5) * 9}deg`);
      t.style.setProperty('--rx', `${(0.5 - ((e.clientY - r.top) / r.height)) * 7}deg`);
      t.style.setProperty('--lx', `${((e.clientX - r.left) / r.width) * 100}%`);
      t.style.setProperty('--ly', `${((e.clientY - r.top) / r.height) * 100}%`);
    });
    stage.addEventListener('pointerleave', () => { if (tilted) untilt(tilted); tilted = null; });
    // magnetic action buttons
    actions.addEventListener('pointermove', (e) => {
      const b = e.target.closest('.btn');
      if (!b) return;
      const r = b.getBoundingClientRect();
      b.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.18}px ${(e.clientY - r.top - r.height / 2) * 0.3}px`;
    });
    actions.addEventListener('pointerout', (e) => { const b = e.target.closest('.btn'); if (b && !b.contains(e.relatedTarget)) b.style.translate = ''; });
  }

  /* ---------------- lightbox ---------------- */
  let lb = null;
  function lightbox(items, index = 0) {
    if (!items.length) return;
    closeLightbox();
    let i = index, zoom = false;
    lb = document.createElement('div');
    lb.className = 'lb';
    lb.innerHTML = `<div class="cnt"></div><div class="media"></div><div class="cap"></div>
      <button class="x" aria-label="Закрыть">✕</button>${items.length > 1 ? '<button class="pv" aria-label="Назад">←</button><button class="nx" aria-label="Вперёд">→</button>' : ''}`;
    const media = $('.media', lb);
    const show = (dir = 0) => {
      const it = items[i];
      zoom = false;
      media.innerHTML = it.video
        ? `<video src="${esc(it.video)}" poster="${esc(it.src)}" controls autoplay playsinline></video>`
        : `<img src="${esc(it.src)}" alt="${esc(it.title || '')}">`;
      const m = media.firstElementChild;
      if (!RM) m.animate([{ opacity: 0, transform: `translateX(${dir * 60}px) scale(.97)` }, { opacity: 1, transform: 'none' }], { duration: 500, easing: EASE_OUT });
      $('.cap', lb).textContent = it.title || '';
      $('.cnt', lb).textContent = items.length > 1 ? `${i + 1} / ${items.length}` : '';
      if (!it.video) {
        m.addEventListener('click', (ev) => {
          ev.stopPropagation();
          zoom = !zoom;
          const b = m.getBoundingClientRect();
          m.style.transformOrigin = `${((ev.clientX - b.left) / b.width) * 100}% ${((ev.clientY - b.top) / b.height) * 100}%`;
          m.style.transform = zoom ? 'scale(2.2)' : '';
          m.style.cursor = zoom ? 'zoom-out' : 'zoom-in';
        });
        m.style.cursor = 'zoom-in';
      }
    };
    const go = (d) => { i = (i + d + items.length) % items.length; show(d); };
    lb.addEventListener('click', (e) => {
      if (e.target.closest('.x') || e.target === lb) closeLightbox();
      else if (e.target.closest('.pv')) go(-1);
      else if (e.target.closest('.nx')) go(1);
    });
    let sx = null;
    lb.addEventListener('pointerdown', (e) => { sx = e.clientX; });
    lb.addEventListener('pointerup', (e) => { if (sx != null && !zoom && Math.abs(e.clientX - sx) > 60) go(e.clientX < sx ? 1 : -1); sx = null; });
    lb._key = (e) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); };
    document.addEventListener('keydown', lb._key);
    document.body.append(lb);
    show();
  }
  function closeLightbox() {
    if (!lb) return;
    document.removeEventListener('keydown', lb._key);
    const el = lb;
    lb = null;
    el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250 }).finished.then(() => el.remove());
  }

  /* ---------------- under construction ---------------- */
  function openUC(tile) {
    openPanel('uc', 'centerRight', tile, (root) => {
      root.classList.add('uc');
      root.innerHTML = `<div class="uc-ring stag"><i></i><i></i></div><div class="uc-msg stag" style="--s:1">Страница находится в разработке</div>`;
    });
  }

  /* ---------------- map ---------------- */
  function openMap(from) {
    openPanel('map', 'full', from, (root, entry) => {
      root.classList.add('mp');
      const list = D.mapList.map((k) => ({ k, n: regionName[k] || k })).sort((a, b) => a.n.localeCompare(b.n, 'ru'));
      const total = Object.keys(SINCE).length;
      root.innerHTML = `
        <div class="mp-list">
          <h3 class="stag">География деятельности<br>АО «МОСТОСТРОЙ-11» сегодня</h3>
          <div class="mp-count stag" style="--s:1"><img src="${IC('map-marker')}" alt="">${list.length} регионов:</div>
          <ul class="scroll stag" style="--s:2">${list.map((r) => `<li><button data-id="${r.k}">${esc(r.n)}</button></li>`).join('')}</ul>
        </div>
        <div class="mp-main">
          <h2 class="stag"><span id="regCnt">0</span> региона присутствия</h2>
          <p class="stag" style="--s:1">АО «МОСТОСТРОЙ-11» реализует проекты в сфере транспортного и промышленно-гражданского строительства на территории Российской Федерации и ближнего зарубежья</p>
          <div class="mp-svg map-in">${mapSvg()}</div>
          <div class="mp-ov"></div>
          <button class="map-reset">Показать всю карту</button>
        </div>`;
      const svg = $('.mp-svg svg', root);
      const zoomG = $('.zoom', svg);
      const ov = $('.mp-ov', root);
      const main = $('.mp-main', root);
      const reset = $('.map-reset', root);
      decorateMap(svg, 3);
      setTimeout(() => countUp($('#regCnt', root), total, 1300), 500);
      let sel = null;
      function select(id) {
        sel = id;
        $$('.region', svg).forEach((p) => p.classList.toggle('sel', p.dataset.id === id));
        $$('.mp-list button', root).forEach((b) => b.classList.toggle('on', b.dataset.id === id));
        ov.innerHTML = '';
        if (!id) { zoomG.style.transform = ''; reset.classList.remove('on'); return; }
        const p = $(`.region[data-id="${id}"]`, svg);
        const b = p._b;
        const s = RM ? 1 : Math.max(1, Math.min(1.4, Math.min((VBW * 0.3) / b.width, (VBH * 0.45) / b.height)));
        const [cx, cy] = p._c;
        const tx = cx + (VBW / 2 - cx) * 0.45 - s * cx;
        const ty = cy + (VBH / 2 - cy) * 0.35 - s * cy;
        zoomG.style.transform = `translate(${tx}px,${ty}px) scale(${s})`;
        reset.classList.add('on');
        $(`.mp-list button[data-id="${id}"]`, root)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        // final screen position of region centre (computed from the target transform)
        const m = svg.getScreenCTM();
        const pt = svg.createSVGPoint();
        pt.x = s * cx + tx; pt.y = s * cy + ty;
        const sp = pt.matrixTransform(m);
        const mr = main.getBoundingClientRect();
        const u = mr.height / 68.4;
        let x = sp.x - mr.left, y = sp.y - mr.top;
        const objs = regionItems(id);
        const since = SINCE[id]?.since;
        const lineH = Math.min(14 * u, mr.height - y - 14 * u);
        const flip = lineH < 6 * u;
        const L = flip ? 10 * u : lineH;
        const cardW = 24 * u;
        const cardX = Math.max(2 * u, Math.min(mr.width - cardW - 2 * u, x - cardW / 2));
        ov.innerHTML = `
          <div class="loc-name" style="left:${Math.min(x + 3 * u, mr.width - 26 * u)}px;top:${y - 4.6 * u}px">${esc(regionName[id])}</div>
          <div class="loc-line" style="left:${x - 1}px;top:${flip ? y - L : y}px;height:${L}px;${flip ? 'transform-origin:bottom' : ''}"></div>
          <div class="loc-card" style="left:${cardX}px;top:${flip ? y - L - 12 * u : y + L}px">
            <img src="${IC('map-marker--dark')}" alt="">
            <div>Работаем в регионе<b>с ${fmtISO(since, false)} года</b>
            ${objs.length ? `<button class="go" data-region="${id}">Объекты региона · ${objs.length} <span>→</span></button>` : ''}</div>
          </div>`;
        const go = $('.go', ov);
        go?.addEventListener('click', () => openRegion(id, go));
      }
      svg.addEventListener('click', (e) => {
        const p = e.target.closest('.region');
        select(p && p.classList.contains('act') && p.dataset.id !== sel ? p.dataset.id : null);
      });
      $('.mp-list ul', root).addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (b) select(b.dataset.id === sel ? null : b.dataset.id);
      });
      reset.addEventListener('click', () => select(null));
      entry.api.onClose = () => { ov.innerHTML = ''; };
    });
  }
  function regionItems(id) {
    return [
      ...D.regionObjects.filter((o) => o.region === id).map((o) => ({ kind: 'region', o })),
      ...D.objects.filter((o) => o.region === id).map((o) => ({ kind: 'object', o })),
      ...D.openObjects.filter((o) => o.region === id && !o.objectId).map((o) => ({ kind: 'open', o })),
    ];
  }

  /* ---------------- region objects (map → card) ---------------- */
  function openRegion(id, from) {
    const items = regionItems(id);
    openPanel('region', 'full', from, (root, entry) => {
      root.classList.add('ro');
      const since = SINCE[id]?.since;
      root.innerHTML = `
        <aside class="ro-side">
          <h2 class="stag">${esc(regionName[id])}</h2>
          <div class="since stag" style="--s:1">Работаем в регионе с ${fmtISO(since, false)} года · ${items.length} ${plural(items.length, 'объект', 'объекта', 'объектов')}</div>
          <ul class="scroll stag" style="--s:2">${items.map((it, i) => `<li><button data-i="${i}">${esc(textOf(it.o.title))}<span>${esc(itemDates(it))}</span></button></li>`).join('')}</ul>
        </aside>
        <div class="ro-body"></div>`;
      const body = $('.ro-body', root);
      let cur = -1;
      function show(i) {
        if (i === cur) return;
        cur = i;
        $$('.ro-side button', root).forEach((b) => b.classList.toggle('on', +b.dataset.i === i));
        const it = items[i];
        body.innerHTML = '';
        const od = document.createElement('div');
        od.className = 'od';
        body.append(od);
        if (it.kind === 'region') renderRegionObject(od, it.o);
        else if (it.kind === 'object') renderObject(od, it.o, entry);
        else renderOpen(od, it.o, entry);
        od.querySelectorAll('.stag').forEach((s) => s.classList.remove('stag'));
      }
      $('.ro-side ul', root).addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) show(+b.dataset.i); });
      show(0);
    });
  }
  const plural = (n, a, b, c) => { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? b : c; };
  function itemDates(it) {
    const o = it.o;
    if (it.kind === 'open') return (o.dateLabel || '').replace(/\s*\n\s*/g, ' ');
    if (o.dates?.from) return `${yearOf(o.dates.from)}–${o.dates.to ? yearOf(o.dates.to) : '…'}`;
    return '';
  }

  /* ---------------- company ---------------- */
  function openCompany(from) {
    openPanel('company', 'center', from, (root) => {
      root.classList.add('cp');
      root.innerHTML = `
        <div class="cp-l">
          <div class="cp-badge stag"><b>«Мостостроительный трест № 11»</b>образован 26 декабря 1975 года</div>
          <div class="cp-about">
            <h3 class="stag" style="--s:1"><img src="${IC('crane--dark')}" alt="">О компании</h3>
            <div class="scroll txt stag" style="--s:2">
              <p>«Мостострой-11» — строительная компания с мощным производственным и техническим потенциалом, обширной географией присутствия и безупречной репутацией.</p>
              <p>Команда «Мостострой-11» всегда качественно и в срок выполняет все взятые на себя обязательства. Построены тысячи самых разных объектов. Мосты и дороги, детские сады и школы, жилые дома, заводы, набережные и даже Дворец бракосочетания. Реализованные проекты красноречивее любых слов характеризуют компанию и людей, которые в ней работают.</p>
              <p>Сегодня в АО «Мостострой-11» трудится более пяти тысяч сотрудников. Работы ведутся в 11 регионах страны. До 90% того, что требуется для строительства, предприятие производит собственными силами. «Мостострой-11» осваивает и применяет новейшие технологии, постоянно обновляет техническую базу и системно занимается подготовкой квалифицированных специалистов.</p>
              <button class="link" data-go="history">История компании</button>
            </div>
          </div>
          <div class="cp-photo"><div class="slides" id="cpSlides"></div></div>
        </div>
        <div class="cp-r">
          <div class="cp-photo ken"><div class="ph" style="background-image:url('img/company/1.jpg')"></div></div>
          <div class="cp-photo"><div class="ph" style="background-image:url('img/company/2.jpg');background-position:50% 25%"></div></div>
          <div class="cp-bio stag" style="--s:3">
            <h4>Руссу Николай Александрович</h4>
            <div class="pos">Генеральный директор АО «Мостострой-11»</div>
            <p>В 2008 году компанию «Мостострой-11» возглавил Николай Александрович Руссу. На протяжении всех этих лет, вместе с опытной командой грамотных специалистов, он уверенно ведет предприятие к новым рубежам и достижениям.</p>
          </div>
          <button class="big-link" data-go="team">Команда <img src="${IC('right-arrow--white')}" alt=""></button>
        </div>`;
      slideshow($('#cpSlides', root), [3, 4, 5].map((i) => `img/company/${i}.jpg`), 4000);
      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-go]');
        if (g?.dataset.go === 'history') openHistory(g);
        if (g?.dataset.go === 'team') openTeam(g);
      });
    });
  }

  /* ---------------- activity directions ---------------- */
  function openDirections(from) {
    openPanel('directions', 'center', from, (root) => {
      root.classList.add('dir');
      const mstroy = D.historyTimeline.find((t) => t.year === 2019);
      root.innerHTML = D.directions.map((d, i) => `
        <div class="dir-row" style="background:${d.headerColor}">
          <button class="dir-head stag" style="--s:${i}" data-i="${i}"><img src="${d.img}" alt="">${esc(d.label)}</button>
          <div class="dir-body">${d.sections.map((s, j) => {
            if (typeof s === 'string') return `<div class="sec" style="--s:${j}">${esc(s)}</div>`;
            if (s.type === 'subCompany') return `<button class="sec link-sec" style="--s:${j}" data-sub="${s.id}">${esc(s.name)}</button>`;
            return `<div class="sec full" style="--s:${j}"><b>Платформа цифрового строительства Mstroy</b>${(mstroy?.beginText || []).map(esc).join(' ')}</div>`;
          }).join('')}</div>
        </div>`).join('');
      root.addEventListener('click', (e) => {
        const h = e.target.closest('.dir-head');
        if (h) {
          const row = h.parentElement;
          const was = row.classList.contains('open');
          $$('.dir-row', root).forEach((r) => r.classList.remove('open'));
          if (!was) row.classList.add('open');
          root.classList.toggle('has-open', !was);
        }
        const s = e.target.closest('[data-sub]');
        if (s) openSubCompany(+s.dataset.sub, s);
      });
    });
  }

  /* ---------------- company history ---------------- */
  function timelineHTML(items, sub = false) {
    let prev = null;
    return items.map((t) => {
      const same = t.year === prev;
      prev = t.year;
      if (sub) {
        return `<div class="tl-item sub${same ? ' sameyear' : ''}"><div class="yr">${esc(t.dates || t.year)}</div><div class="bd">
          ${t.region ? `<div class="meta"><img src="${IC('map-marker--blue')}" alt="">${esc(t.region)}</div>` : ''}
          ${t.title ? `<div class="t">${esc(t.title)}</div>` : ''}
          ${t.beginText ? `<div class="b">${esc(t.beginText)}</div>` : ''}
          ${t.params?.size ? `<div class="param"><img src="img/icons/bridge.png" alt="">Длина - ${esc(t.params.size)} м</div>` : ''}
        </div></div>`;
      }
      const begin = Array.isArray(t.beginText) ? t.beginText.map(esc).join('<br>') : esc(t.beginText);
      return `<div class="tl-item${same ? ' sameyear' : ''}"><div class="yr">${t.year}</div><div class="bd">
        <h6>${esc(t.title)}</h6><div class="b">${begin}</div>
        ${t.endText ? `<div class="e${/Действующ/.test(t.endText) ? ' alive' : ''}">${esc(t.endText)}</div>` : ''}
        ${t.image ? `<button class="ph-link" data-img="${t.image}">Фото приказа</button>` : ''}
      </div></div>`;
    }).join('');
  }
  function wireTimeline(scroller) {
    const inner = $('.tl-in', scroller);
    const prog = $('.tl-prog', scroller);
    const items = $$('.tl-item', scroller);
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add('vis')), { root: scroller, threshold: 0.4 });
    items.forEach((i) => io.observe(i));
    const upd = () => { prog.style.height = Math.min(inner.offsetHeight, scroller.scrollTop + scroller.clientHeight * 0.85) + 'px'; };
    scroller.addEventListener('scroll', upd, { passive: true });
    upd();
  }
  function openHistory(from) {
    openPanel('history', 'full', from, (root) => {
      root.classList.add('hs');
      const h = D.history;
      root.innerHTML = `
        <div class="hs-col hs-about scroll">
          <div class="hs-box stag">${esc(h.about.title)}<div class="date">${esc(h.about.date)}</div>${h.about.desc.map(esc).join('<br>')}</div>
          <div class="hs-head stag" style="--s:1">Начальником треста назначен<b>${esc(h.about.name)}</b></div>
          <div class="hs-sub stag" style="--s:2"><h5>В СОСТАВ ТРЕСТА ВОШЛИ:</h5>${h.about.subCompanyNames.map((s) => typeof s === 'string' ? `<div>${esc(s)}</div>` : `<div>${esc(s.name)}<small>${esc(s.note)}</small></div>`).join('')}</div>
          <div class="hs-fut stag" style="--s:3">Принято решение организовать<b>${esc(h.about.futureCompany)}</b></div>
          <button class="link stag" style="--s:4;font-size:calc(1.3*var(--u))" data-img="${h.about.orderImg}">Показать приказ об организации<br>Мостостроительного треста № 11</button>
        </div>
        <div class="hs-col hs-person">
          <div class="ph" style="background-image:url('${h.person.img}')"></div>
          <p class="stag" style="--s:2"><b>${esc(h.person.name)}</b> ${esc(h.person.desc)}</p>
        </div>
        <div class="hs-col hs-story scroll">
          <div class="hs-note stag" style="--s:1"><h4>${esc(h.history.title)}</h4>Мостопоезда и мостоотряды начали появляться в нашей стране еще в начале XX века для строительства и восстановления мостов. Особенность этих организаций была в том, что их коллективы после завершения работ на одном объекте в полном составе передислоцировались на другие стройки. Таким образом они кочевали по стране, меняя регионы каждые три-пять лет.</div>
          <p class="tx stag" style="--s:2">В начале 1970-х годов приоритетным направлением транспортного строительства на севере Западной Сибири стала прокладка железных и автомобильных дорог для обеспечения бесперебойной доставки грузов к месторождениям нефти и газа, в новые поселки и города. На пути к мощному топливно-энергетическому комплексу страны железнодорожную трассу Тюмень – Сургут пересекали две могучие сибирские реки Обь и Иртыш с многочисленными притоками. Силами мостостроителей были построены мосты через Иртыш (1969 г.), Юганскую Обь (1974 г.) и Обь (1975 г.). Уже летом 1975 года была досрочно введена в эксплуатацию новая магистраль, по которой первый пассажирский и грузовой поезда пришли в Сургут.</p>
          <div class="slides stag" style="--s:3" id="hsSlides"></div>
          <p class="em stag" style="--s:4"><b>26 ДЕКАБРЯ 1975 ГОДА</b> стало новой общей точкой отсчета в трудовом пути большой команды мостостроителей, которых объединил трест «Мостострой-11».</p>
          <button class="link stag" style="--s:5;font-size:calc(1.3*var(--u))" data-leaders>Показать список руководителей</button>
        </div>
        <div class="hs-col hs-tl">
          <h4 class="stag" style="--s:2">«Мостострой-11» рос и развивался. Помимо первоначально вошедших в состав треста мостоотрядов появлялись новые подразделения.</h4>
          <div class="tl scroll stag" style="--s:3"><div class="tl-in"><i class="tl-prog"></i>${timelineHTML(D.historyTimeline)}</div></div>
        </div>`;
      const cons = [1, 2, 3].map((i) => `img/CompanyHistoryPage/construction${i}.jpg`);
      slideshow($('#hsSlides', root), cons, 4200);
      wireTimeline($('.tl', root));
      root.addEventListener('click', (e) => {
        const im = e.target.closest('[data-img]');
        if (im) lightbox([{ src: im.dataset.img, title: im.textContent.trim() }]);
        if (e.target.closest('#hsSlides')) lightbox(cons.map((src) => ({ src })), 0);
        if (e.target.closest('[data-leaders]')) showLeaders(root);
        if (e.target.closest('[data-close-leaders]')) $('.leaders', root)?.remove();
      });
    });
  }
  function showLeaders(root) {
    const L = [
      ['Солохин', 'Валентин Фёдорович', '1975-2005 гг.', 'ValentinSolohinLeadersPhoto.png'],
      ['Дядькин', 'Сергей Николаевич', '2005-2008 гг.', 'SergeyDyadkinLeadersPhoto.png'],
      ['Руссу', 'Николай Александрович', 'с 2008 года по н. в.', 'NikolaiRussuLeadersPhoto.png'],
    ];
    root.insertAdjacentHTML('beforeend', `<div class="leaders"><h3>Руководители<small>АО «Мостострой-11»</small></h3>
      <div class="leaders-row">${L.map(([s, n, d, img], i) => `<div class="leader" style="--s:${i}"><div class="ph" style="background-image:url('img/CompanyHistoryPage/${img}')"></div><div class="nm"><b>${s}</b>${n}</div><div class="dt">${d}</div></div>`).join('')}</div>
      <button class="link" data-close-leaders>Закрыть список руководителей</button></div>`);
  }

  /* ---------------- sub-company (Мостоотряд-29 / -36) ---------------- */
  function openSubCompany(id, from) {
    const c = D.subCompanies.find((x) => x.id === id);
    if (!c) return;
    openPanel('sub', 'full', from, (root) => {
      root.classList.add('sc');
      const cls = { TEXT: '', BOLD: 'bold', QUOTE: 'quote', NOTE: 'note' };
      const exp = parseInt(c.about.experience, 10), emp = parseInt(c.about.employeesQty, 10);
      root.innerHTML = `
        <div class="sc-about">
          <h2 class="stag">${esc(c.about.companyName)}</h2>
          <div class="sc-card stag" style="--s:1">
            <div class="rg"><span><img src="${IC('map-marker--blue')}" alt="">${esc(c.about.region)}</span><img class="ru" src="${IC('map-of-russia')}" alt=""></div>
            <div class="stats"><div><b data-n="${exp}">0+</b><span>лет в сфере строительства</span></div><div><b data-n="${emp}">0+</b><span>количество сотрудников</span></div></div>
          </div>
          <div class="scroll stag" style="--s:2">${c.about.descs.map((d) => `<p>${esc(d)}</p>`).join('')}</div>
        </div>
        <div class="sc-person">
          <div class="ph" style="background-image:url('${c.person.img}')"></div>
          <div class="sp"></div>
          <div class="card2 stag" style="--s:2"><h4>${esc(c.person.name)}</h4><p>${esc(c.person.desc)}</p></div>
          <button class="big-link gray" data-go="team">Команда <img src="${IC('right-arrow--white')}" alt=""></button>
        </div>
        <div class="sc-hist">
          <h3 class="stag" style="--s:1">${esc(c.history.title)}</h3>
          <div class="scroll stag" style="--s:2">${c.history.descs.map((d) => `<div class="rt ${cls[d.type] || ''}">${Array.isArray(d.desc) ? joinRuns(d.desc) : nl(d.desc)}</div>`).join('')}</div>
          <button class="link stag" style="--s:3" data-leaders>Показать список руководителей</button>
        </div>
        <div class="sc-tl">
          <h4 class="stag" style="--s:2">${esc(c.timeline.title)}</h4>
          <div class="tl scroll stag" style="--s:3"><div class="tl-in"><i class="tl-prog"></i>${timelineHTML(c.timeline.info, true)}</div></div>
        </div>`;
      setTimeout(() => $$('.stats b', root).forEach((b) => countUp(b, +b.dataset.n, 1400, '', '+')), 450);
      wireTimeline($('.tl', root));
      root.addEventListener('click', (e) => {
        if (e.target.closest('[data-go]')) openTeam(e.target.closest('[data-go]'));
        if (e.target.closest('[data-leaders]')) {
          const Ld = c.leaders;
          root.insertAdjacentHTML('beforeend', `<div class="leaders"><h3>${esc(Ld.title[0])}<small>${esc(Ld.title[1] || '')}</small></h3>
            <ul class="plist">${Ld.pastLeaders.map((p, i) => `<li style="--s:${i}">${esc(p.name)}<span>${esc(p.dates)}</span></li>`).join('')}
            <li class="cur" style="--s:${Ld.pastLeaders.length}">${esc(Ld.currentLeader.name)}<span>${esc(Ld.currentLeader.desc)}</span></li></ul>
            <button class="link" data-close-leaders>Закрыть список руководителей</button></div>`);
        }
        if (e.target.closest('[data-close-leaders]')) $('.leaders', root)?.remove();
      });
    });
  }

  /* ---------------- team ---------------- */
  function openTeam(from) {
    openPanel('team', 'full', from, (root) => {
      root.classList.add('team');
      const n = D.team.length;
      root.innerHTML = `
        <div class="ph" style="background-image:url('img/teamPage/1.jpg')"></div>
        <div class="spot"></div>
        <h2 class="stag">Топ-руководители</h2>
        <div class="team-names stag" style="--s:2"><h6>На фото слева направо:</h6>
          <div class="team-row">${D.team.map((p, i) => {
            const [sur, ...rest] = p.name.split(' ');
            return `<button data-i="${i}">${esc(sur)}<br>${esc(rest.join(' '))}${p.description ? `<small>${esc(p.description)}</small>` : ''}</button>`;
          }).join('')}</div></div>`;
      const row = $('.team-row', root);
      const spot = (i) => {
        root.classList.toggle('spotlight', i != null);
        if (i != null) root.style.setProperty('--sx', `${8 + (i / (n - 1)) * 82}%`);
        $$('button', row).forEach((b) => b.classList.toggle('on', +b.dataset.i === i));
      };
      row.addEventListener('pointerover', (e) => { const b = e.target.closest('button'); if (b) spot(+b.dataset.i); });
      row.addEventListener('pointerleave', () => spot(null));
      row.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) spot(b.classList.contains('on') && e.pointerType !== 'mouse' ? null : +b.dataset.i); });
    });
  }

  /* ---------------- objects ---------------- */
  const objCity = (o) => String(o.city || '').split(' / ')[0].trim();
  const decade = (o) => { const y = +(o.dates?.to || o.dates?.from || 0); return y ? `${Math.floor(y / 10) * 10}-е` : ''; };
  function openObjects(from) {
    openPanel('objects', 'full', from, (root, entry) => {
      root.classList.add('ol');
      const filt = { region: null, years: null, type: null };
      const FILTERS = [
        ['region', 'Фильтр по региону', [...new Set(D.objects.map(objCity))]],
        ['years', 'Фильтр по годам', [...new Set(D.objects.map(decade))].sort()],
        ['type', 'Фильтр по категориям', [...new Set(D.objects.map((o) => o.type))]],
      ];
      const list = () => D.objects.filter((o) => (!filt.region || objCity(o) === filt.region) && (!filt.years || decade(o) === filt.years) && (!filt.type || o.type === filt.type));
      root.innerHTML = `<h2 class="stag">Все построенные объекты</h2><div class="rail"></div><div class="progress"><i></i></div>`;
      const rail = $('.rail', root), bar = $('.progress i', root);
      const onScroll = () => {
        const max = rail.scrollWidth - rail.clientWidth;
        const w = rail.scrollWidth ? (rail.clientWidth / rail.scrollWidth) * 100 : 100;
        bar.style.width = w + '%';
        bar.style.left = (max > 0 ? (rail.scrollLeft / max) * (100 - w) : 0) + '%';
        parallax(rail, '.im .ph');
      };
      const render = () => {
        const L = list();
        rail.scrollLeft = 0;
        rail.innerHTML = L.length ? L.map((o, i) => `
          <button class="card" style="--s:${i}" data-id="${o.id}">
            <div class="im"><div class="ph" style="background-image:url('${o.img}')"></div></div>
            <div class="city"><img src="${IC('map-marker--dark')}" alt="">${esc(o.city)}</div>
            <div class="ttl">${esc(textOf(Array.isArray(o.title) ? o.title.filter((x) => typeof x === 'string') : o.title))}</div>
          </button>`).join('') : '<div class="empty">Нет объектов по выбранным фильтрам</div>';
        onScroll();
      };
      render();
      dragScroll(rail, onScroll);
      rail.addEventListener('click', (e) => {
        const c = e.target.closest('.card');
        if (c) openObjectDetail(list(), +c.dataset.id, c);
      });
      let menuFor = null;
      entry.api.actions = (bar0, l, w) => {
        const b = document.createElement('div');
        b.className = 'bar act-in';
        b.style.left = `${(l + w / 2) * 100}%`;
        b.style.transform = 'translateX(-50%)';
        b.innerHTML = FILTERS.map(([k, lab]) => `<button data-f="${k}" class="${filt[k] ? 'on' : ''}">${filt[k] ? esc(filt[k]) : lab}</button>`).join('');
        b.addEventListener('click', (e) => {
          const fb = e.target.closest('[data-f]');
          const opt = e.target.closest('[data-v]');
          if (opt) {
            filt[menuFor] = opt.dataset.v || null;
            menuFor = null;
            render();
            renderActions();
            return;
          }
          if (!fb) return;
          $('.menu', b)?.remove();
          if (menuFor === fb.dataset.f) { menuFor = null; return; }
          menuFor = fb.dataset.f;
          const f = FILTERS.find((x) => x[0] === menuFor);
          const m = document.createElement('div');
          m.className = 'menu';
          m.style.left = fb.offsetLeft + 'px';
          m.innerHTML = [`<button data-v="" class="${!filt[menuFor] ? 'on' : ''}">Все</button>`, ...f[2].map((v) => `<button data-v="${esc(v)}" class="${filt[menuFor] === v ? 'on' : ''}">${esc(v)}</button>`)].join('');
          b.append(m);
        });
        bar0.append(b);
      };
    });
  }
  function detailNav(entry, list, idx, renderAt) {
    entry.api.actions = (bar0, l, w) => {
      const b = document.createElement('div');
      b.className = 'bar big act-in';
      b.style.left = `${(l + w / 2) * 100}%`;
      b.style.transform = 'translateX(-50%)';
      b.innerHTML = `<button data-d="-1" ${idx.v <= 0 ? 'disabled' : ''}>Предыдущий проект</button><span class="cnt"><b>${String(idx.v + 1).padStart(2, '0')}</b> / ${String(list.length).padStart(2, '0')}</span><button data-d="1" ${idx.v >= list.length - 1 ? 'disabled' : ''}>Следующий проект</button>`;
      b.addEventListener('click', (e) => {
        const d = e.target.closest('[data-d]');
        if (!d) return;
        idx.v = Math.max(0, Math.min(list.length - 1, idx.v + +d.dataset.d));
        renderAt(idx.v, +d.dataset.d);
        renderActions();
      });
      bar0.append(b);
    };
  }
  function crossfade(root, dir) {
    if (RM) return;
    root.animate([{ opacity: 0, transform: `translateX(${dir * 40}px)` }, { opacity: 1, transform: 'none' }], { duration: 600, easing: EASE_OUT });
  }
  function openObjectDetail(list, id, from) {
    const idx = { v: Math.max(0, list.findIndex((o) => o.id === id)) };
    openPanel('object', 'full', from, (root, entry) => {
      root.classList.add('od');
      const at = (i, dir = 0) => { root.innerHTML = ''; renderObject(root, list[i], entry); if (dir) { $$('.stag', root).forEach((s) => s.classList.remove('stag')); crossfade(root, dir); } };
      at(idx.v);
      detailNav(entry, list, idx, at);
    });
  }
  function galleryHTML(items) {
    return items.map((it, i) => `<figure style="--s:${i}" data-i="${i}"><img src="${esc(it.src)}" alt="${esc(it.title || '')}" loading="${i < 3 ? 'eager' : 'lazy'}">${it.video ? '<span class="play"></span>' : '<span class="zoom-ic">⤢</span>'}${it.title ? `<figcaption>${esc(it.title)}</figcaption>` : ''}</figure>`).join('');
  }
  function wireGallery(root, items) {
    const gal = $('.gal', root);
    if (!gal) return;
    const bar = $('.progress i', root);
    dragScroll(gal, () => {
      if (!bar) return;
      const max = gal.scrollWidth - gal.clientWidth;
      const w = gal.scrollWidth ? (gal.clientWidth / gal.scrollWidth) * 100 : 100;
      bar.style.width = w + '%';
      bar.style.left = (max > 0 ? (gal.scrollLeft / max) * (100 - w) : 0) + '%';
    });
    gal.addEventListener('click', (e) => { const f = e.target.closest('figure'); if (f) lightbox(items, +f.dataset.i); });
  }
  function paramsList(d) {
    const items = (d.params || []).map((p) => `<li>${Array.isArray(p) ? joinRuns(p) : span(p)}</li>`).join('');
    const mats = (d.materials || []).map((p) => `<li>${span(p)}</li>`).join('');
    return `${d.title ? `<h5><img src="img/icons/bridge.png" alt="">${esc(d.title)}:</h5>` : ''}${paras(d.topDescs)}<ul>${items}</ul>${mats ? `<ul class="mat">${mats}</ul>` : ''}${paras(d.descs)}`;
  }
  const qboxes = (arr) => (arr || []).map((d) => `<div class="qbox">${paras(d.topDescs)}${(d.params || []).map((p) => para(p)).join('')}</div>`).join('');
  function renderObject(root, o, entry) {
    const [main, ...rest] = Array.isArray(o.title) ? o.title : [o.title];
    const subtitle = rest.map((x) => (typeof x === 'string' ? x : x.text)).join(' ');
    const pics = [...new Set([o.img, ...(o.images || [])])].filter(Boolean).map((src) => ({ src, title: textOf(main) }));
    const openLink = o.openObjectId && D.openObjects.find((x) => x.id === o.openObjectId);
    root.innerHTML = `
      <div class="od-text">
        <h2 class="stag">${esc(textOf(main))}${subtitle ? `<small>${esc(subtitle)}</small>` : ''}</h2>
        <div class="od-city stag" style="--s:1"><span><img src="${IC('map-marker--blue')}" alt="">${esc(o.city)}</span><img class="ru" src="${IC('map-of-russia')}" alt=""></div>
        <div class="od-dates stag" style="--s:2"><div><b>Начало работ:</b> <span class="nw">${esc(o.dates?.from)} г.</span></div><div><b>Завершение работ:</b> <span class="nw">${esc(o.dates?.to)} г.</span></div></div>
        <div class="scroll stag" style="--s:3">
          ${(o.details || []).map((d) => `<div class="od-params">${paramsList(d)}</div>`).join('')}
          ${paras(o.descs)}${qboxes(o.bottomDetails)}${paras(o.bottomDescs)}${qboxes(o.underBottomDetails)}${paras(o.underBottomDescs)}
        </div>
      </div>
      <div class="od-media">
        <div class="gal">${galleryHTML(pics)}</div>
        <div class="progress"><i></i></div>
        <div class="od-links">
          <button class="link" data-hist ${o.historyImages?.length ? '' : 'disabled'}>Показать историю строительства</button><i></i>
          <button class="link" data-open-obj ${openLink ? '' : 'disabled'}>Показать открытие объекта</button>
        </div>
      </div>`;
    wireGallery(root, pics);
    $('[data-hist]', root).addEventListener('click', () => o.historyImages?.length && lightbox(o.historyImages.map((x) => (typeof x === 'string' ? { src: x } : { src: x.src, title: x.title }))));
    $('[data-open-obj]', root).addEventListener('click', (e) => openLink && openOpenDetail([openLink], openLink.id, e.currentTarget));
  }

  /* ---------------- open objects ---------------- */
  function openOpenObjects(from) {
    openPanel('openObjects', 'full', from, (root) => {
      root.classList.add('ol');
      const L = [...D.openObjects].sort((a, b) => String(b.dates.open).localeCompare(String(a.dates.open)));
      const years = [];
      const maxY = +yearOf(L[0].dates.open), minY = Math.min(+yearOf(L[L.length - 1].dates.open), maxY - 8);
      for (let y = maxY; y >= minY; y--) years.push(y);
      root.innerHTML = `<h2 class="blue stag">Открытия объектов</h2>
        <div class="rail">${L.map((o, i) => `
          <button class="card" style="--s:${i}" data-i="${i}" data-y="${yearOf(o.dates.open)}">
            <div class="im"><div class="ph" style="background-image:url('${o.img}')"></div></div>
            <div class="meta2"><span><img src="${IC('map-marker--dark')}" alt="">${esc(String(o.city).replace(/\s*\n\s*/g, '\n'))}</span><span><img src="${IC('calendar')}" alt="">${esc(String(o.dateLabel).replace(/\s*\n\s*/g, '\n'))}</span></div>
            <div class="ttl">${esc(textOf(o.title))}</div>
          </button>`).join('')}</div>
        <div class="years stag" style="--s:2"><div class="ticks"></div>${years.map((y, i) => `<button class="y" data-y="${y}" style="left:${(i / (years.length - 1)) * 96}%">${y}</button>`).join('')}<i class="cursor"></i></div>
        <div class="progress"><i></i></div>`;
      const rail = $('.rail', root), bar = $('.progress i', root), cursor = $('.years .cursor', root);
      const cards = $$('.card', rail);
      const onScroll = () => {
        const max = rail.scrollWidth - rail.clientWidth;
        const w = rail.scrollWidth ? (rail.clientWidth / rail.scrollWidth) * 100 : 100;
        bar.style.width = w + '%';
        bar.style.left = (max > 0 ? (rail.scrollLeft / max) * (100 - w) : 0) + '%';
        parallax(rail, '.im .ph');
        const first = cards.find((c) => c.offsetLeft + c.offsetWidth / 2 >= rail.scrollLeft) || cards[0];
        const y = +first.dataset.y;
        const yi = years.indexOf(y);
        cursor.style.left = `${(yi / (years.length - 1)) * 96}%`;
        $$('.years .y', root).forEach((b) => b.classList.toggle('on', +b.dataset.y === y));
      };
      dragScroll(rail, onScroll);
      $('.years', root).addEventListener('click', (e) => {
        const b = e.target.closest('.y');
        if (!b) return;
        const y = +b.dataset.y;
        const c = cards.find((x) => +x.dataset.y <= y);
        if (c) rail.scrollTo({ left: c.offsetLeft - rail.offsetLeft, behavior: RM ? 'auto' : 'smooth' });
      });
      rail.addEventListener('click', (e) => {
        const c = e.target.closest('.card');
        if (c) openOpenDetail(L, L[+c.dataset.i].id, c);
      });
    });
  }
  function openOpenDetail(list, id, from) {
    const idx = { v: Math.max(0, list.findIndex((o) => o.id === id)) };
    openPanel('openDetail', 'full', from, (root, entry) => {
      root.classList.add('od');
      const at = (i, dir = 0) => { root.innerHTML = ''; renderOpen(root, list[i], entry); if (dir) { $$('.stag', root).forEach((s) => s.classList.remove('stag')); crossfade(root, dir); } };
      at(idx.v);
      if (list.length > 1) detailNav(entry, list, idx, at);
    });
  }
  function renderOpen(root, o) {
    const title = textOf(o.title);
    const pics = [];
    if (o.video) pics.push({ src: o.video.poster, video: o.video.src, title: 'Видео открытия' });
    pics.push({ src: o.img, title });
    (o.images || []).forEach((im) => { if (im.src !== o.img) pics.push({ src: im.src, title: im.title }); });
    const obj = o.objectId && D.objects.find((x) => x.id === o.objectId);
    root.innerHTML = `
      <div class="od-text">
        <h2 class="stag">${esc(title)}</h2>
        <div class="od-city stag" style="--s:1"><span><img src="${IC('map-marker--blue')}" alt="">${esc(String(o.city).replace(/\s*\n\s*/g, ' · '))}</span><img class="ru" src="${IC('map-of-russia')}" alt=""></div>
        <div class="od-dates stag" style="--s:2"><div><b>${esc(String(o.dateLabel).replace(/\s*\n\s*/g, ' '))}</b></div></div>
        <div class="scroll stag" style="--s:3">${paras(o.topDescs)}${qboxes(o.details)}${paras(o.descs)}${qboxes(o.bottomDetails)}${paras(o.bottomDescs)}</div>
      </div>
      <div class="od-media">
        <div class="gal">${galleryHTML(pics)}</div>
        <div class="progress"><i></i></div>
        <div class="od-links"><button class="link" data-obj ${obj ? '' : 'disabled'}>Показать объект</button></div>
      </div>`;
    wireGallery(root, pics);
    $('[data-obj]', root).addEventListener('click', (e) => obj && openObjectDetail([obj], obj.id, e.currentTarget));
  }

  /* ---------------- region object (fc3b) ---------------- */
  function renderRegionObject(root, o) {
    const [main, ...rest] = Array.isArray(o.title) ? o.title : [o.title];
    const subtitle = rest.map((x) => (typeof x === 'string' ? x : x.text)).join(' ');
    const pics = [];
    if (o.image) pics.push({ src: o.image, title: textOf(main) });
    (o.images || []).forEach((im) => { const src = typeof im === 'string' ? im : im.src; if (src && src !== o.image) pics.push({ src, title: im.title }); });
    const done = o.type !== 'progress';
    root.innerHTML = `
      <div class="od-text">
        <span class="badge${done ? ' done' : ''}">${done ? 'Объект построен' : 'Объект строится'}</span>
        <h2>${esc(textOf(main))}${subtitle ? `<small>${esc(subtitle)}</small>` : ''}</h2>
        <div class="od-city"><span><img src="${IC('map-marker--blue')}" alt="">${esc(o.city || regionName[o.region] || '')}</span><img class="ru" src="${IC('map-of-russia')}" alt=""></div>
        <div class="od-dates"><div><b>Начало работ:</b> ${esc(fmtISO(o.dates?.from))}</div><div><b>${done ? 'Завершение' : 'Плановое завершение'}:</b> ${esc(fmtISO(o.dates?.to))}</div></div>
        <div class="scroll">${paras(o.topDescs)}${(o.details || []).map((d) => `<div class="od-params">${paramsList(d)}</div>`).join('')}${paras(o.descs)}</div>
      </div>
      <div class="od-media"><div class="gal">${galleryHTML(pics)}</div><div class="progress"><i></i></div></div>`;
    wireGallery(root, pics);
  }

  /* ---------------- partners ---------------- */
  function openPartners(from) {
    openPanel('partners', 'centerRight', from, (root) => {
      root.classList.add('pt');
      root.innerHTML = `<h2 class="stag">Наши партнеры</h2>
        <div class="pt-grid">
          ${D.partnerStats.map((m, i) => `<div class="metric stag" style="--s:${i}"><b data-n="${parseInt(m.header.replace(/\D/g, ''), 10)}">&gt; 0</b><span>${esc(m.desc)}</span></div>`).join('')}
          ${D.partners.map((p, i) => `<button class="pcard stag" style="--s:${i + 3}" data-i="${i}"><img src="${p.logo}" alt=""><span>${esc(p.name)}</span></button>`).join('')}
        </div>`;
      setTimeout(() => $$('.metric b', root).forEach((b) => countUp(b, +b.dataset.n, 1600, '> ')), 400);
      root.addEventListener('click', (e) => {
        if (e.target.closest('.ppop .x') || e.target.classList.contains('ppop')) return $('.ppop', root)?.remove();
        const c = e.target.closest('.pcard');
        if (!c) return;
        const p = D.partners[+c.dataset.i];
        root.insertAdjacentHTML('beforeend', `<div class="ppop"><div class="ppop-in">
          <button class="x" aria-label="Закрыть">✕</button>
          <img class="lg" src="${p.logo}" alt="">
          <p><b>${esc(p.desc.title)}</b>${esc(p.desc.text)}</p>
          <dl>
            <div><img src="${IC('person')}" alt=""><span><dt>${esc(p.responsible.position)}</dt>${esc(p.responsible.name)}</span></div>
            <div><img src="${IC('map-marker--blue')}" alt=""><span><dt>Адрес</dt>${esc(p.address)}</span></div>
            ${p.phone ? `<div><img src="${IC('phone')}" alt=""><span><dt>Телефон</dt>${esc(p.phone)}</span></div>` : ''}
            ${p.site ? `<div><img src="${IC('globe-2--blue')}" alt=""><span><dt>Сайт</dt>${esc(p.site.replace(/^https?:\/\/|\/$/g, ''))}</span></div>` : ''}
          </dl></div></div>`);
      });
    });
  }

  /* ---------------- «Мы на карте» (m11 map screen, frame 3832) ---------------- */
  // demo figures from the mockup; charts are generated from a seeded series so they look the same on every open
  const LIVE = { people: 5689, machines: 125 };
  const ICO = {
    man: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7" r="4.2" fill="currentColor"/><path d="M3.5 22c.6-5 4-7.6 8.5-7.6s7.9 2.6 8.5 7.6z" fill="currentColor"/></svg>',
    truck: '<svg viewBox="0 0 28 20" aria-hidden="true"><path d="M1 3h15v10H1zM16 6h6l4 4v3h-10z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M3 6l3 4M7 6l3 4M11 6l3 4" stroke="currentColor" stroke-width="1.4"/><circle cx="6" cy="16" r="2.4" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="21" cy="16" r="2.4" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.2 6.6.7-5 4.5 1.4 6.6L12 17.2 6.1 20.5l1.4-6.6-5-4.5 6.6-.7z" fill="currentColor"/></svg>',
  };
  function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }
  const MON = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн'];
  // chart drawn in the card's own pixel box (W×H) so it fills the card; every mark carries data-s/m/v for tooltips
  const MON_FULL = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь'];
  function chartSVG(kind, seed, W = 240, H = 128) {
    const r = rng(seed);
    const x0 = 26, x1 = W - 8, y0 = 8, y1 = H - 16;
    const X = (i) => x0 + ((x1 - x0) * i) / 5;
    const Y = (v) => y0 + ((100 - v) / 200) * (y1 - y0);
    let g = '';
    [100, 60, 20, 0, -20, -60, -100].forEach((v) => { g += `<line x1="${x0}" x2="${x1}" y1="${Y(v)}" y2="${Y(v)}" class="gl${v === 0 ? ' z' : ''}"/><text x="${x0 - 4}" y="${Y(v) + 2.5}" class="ax" text-anchor="end">${v}</text>`; });
    MON.forEach((m, i) => { g += `<line x1="${X(i)}" x2="${X(i)}" y1="${y0}" y2="${y1}" class="gl"/><text x="${X(i)}" y="${y1 + 11}" class="ax" text-anchor="middle">${m}</text>`; });
    let body = '';
    const series = () => Array.from({ length: 6 }, () => Math.round(r() * 180 - 90));
    const pts = (s, c, k) => s.map((v, i) => `<circle class="pt ${c}" data-s="${c}" data-m="${i}" data-v="${v}" cx="${X(i)}" cy="${Y(v)}" r="2.6" style="--d:${0.5 + k * 0.2 + i * 0.05}s"/>`).join('');
    const poly = (s) => s.map((v, i) => `${X(i)},${Y(v)}`).join(' ');
    if (kind === 'line') {
      ['c1', 'c2', 'c3'].forEach((c, k) => {
        const s = series();
        body += `<g class="sr ${c}"><polyline class="ln ${c}" pathLength="1" style="--d:${k * 0.2}s" points="${poly(s)}"/>${pts(s, c, k)}</g>`;
      });
    } else if (kind === 'area') {
      const a = series();
      body += `<g class="sr c1"><polygon class="ar" style="--d:.05s" points="${x0},${Y(0)} ${poly(a)} ${x1},${Y(0)}"/>${pts(a, 'c1', 0).replace(/class="pt c1"/g, 'class="pt c1 ghost"')}</g>`;
      ['c2', 'c3'].forEach((c, k) => {
        const s = series();
        body += `<g class="sr ${c}"><polyline class="ln dash ${c}" pathLength="1" style="--d:${0.3 + k * 0.2}s" points="${poly(s)}"/>${pts(s, c, k + 1)}</g>`;
      });
    } else {
      const groups = { c1: '', c2: '', c3: '' };
      const n = Math.round(56 * Math.max(1, W / 420));
      for (let i = 0; i < n; i++) {
        const c = ['c1', 'c2', 'c3'][i % 3];
        const x = x0 + 4 + r() * (x1 - x0 - 8), y = y0 + 4 + r() * (y1 - y0 - 8);
        const v = Math.round(100 - ((y - y0) / (y1 - y0)) * 200), m = Math.min(5, Math.round(((x - x0) / (x1 - x0)) * 5));
        groups[c] += `<circle class="bb ${c}" data-s="${c}" data-m="${m}" data-v="${v}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(2.5 + r() * r() * 11).toFixed(1)}" style="--d:${(i * 0.018).toFixed(2)}s"/>`;
      }
      body = Object.entries(groups).map(([c, h]) => `<g class="sr ${c}">${h}</g>`).join('');
    }
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${g}${body}</svg>`;
  }
  const chartCard = (cls, title, value, sub, kind, seed, s) => `
    <div class="mx-chart ${cls} stag" style="--s:${s}" data-kind="${kind}" data-seed="${seed}">
      <div class="hd"><div><small>${title}</small>${value ? `<b data-val="${value}">${value}</b>` : ''}<em>${sub}</em></div><button class="live on" aria-label="Обновление данных: вкл/выкл" title="Онлайн-обновление"></button></div>
      <div class="bd"></div>
      <div class="lg"><button class="c1" data-ser="c1">Объект 1</button><button class="c2" data-ser="c2">Объект 2</button><button class="c3" data-ser="c3">Объект 3</button></div>
      <div class="mx-tt"></div>
    </div>`;
  // live charts: fill the card, tooltips, legend toggles, periodic refresh with a counted header value
  function wireCharts(root) {
    const fmtV = (n) => { const [i, d] = n.toFixed(2).split('.'); return `${i.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${d}`; };
    const parseV = (s) => +String(s).replace(/\./g, '').replace(',', '.');
    const cards = $$('.mx-chart', root);
    const draw = (card) => {
      const bd = $('.bd', card);
      const w = Math.max(160, Math.round(bd.clientWidth)), h = Math.max(90, Math.round(bd.clientHeight));
      bd.innerHTML = chartSVG(card.dataset.kind, +card.dataset.seed, w, h);
      $$('.lg [data-ser]', card).forEach((b) => bd.querySelector('svg').classList.toggle(`off-${b.dataset.ser}`, b.classList.contains('off')));
    };
    cards.forEach((card) => {
      draw(card);
      const tt = $('.mx-tt', card);
      card.addEventListener('pointerover', (e) => {
        const m = e.target.closest('[data-v]');
        const ser = e.target.closest('[data-ser]');
        card.classList.toggle('hl', !!ser);
        if (ser) card.dataset.hl = ser.dataset.ser;
        if (!m) { tt.classList.remove('on'); return; }
        const cr = card.getBoundingClientRect(), mr = m.getBoundingClientRect();
        tt.innerHTML = `<i class="${m.dataset.s}"></i>Объект ${m.dataset.s.slice(1)} · ${MON_FULL[+m.dataset.m]}<b>${+m.dataset.v > 0 ? '+' : ''}${m.dataset.v}</b>`;
        tt.style.left = `${mr.left - cr.left + mr.width / 2}px`;
        tt.style.top = `${mr.top - cr.top}px`;
        tt.classList.add('on');
      });
      card.addEventListener('pointerleave', () => { tt.classList.remove('on'); card.classList.remove('hl'); });
      card.addEventListener('click', (e) => {
        const ser = e.target.closest('[data-ser]');
        if (ser) {
          const lg = $$('.lg [data-ser]', card);
          if (lg.filter((b) => !b.classList.contains('off')).length === 1 && !ser.classList.contains('off')) return; // keep at least one series
          ser.classList.toggle('off');
          $('.bd svg', card).classList.toggle(`off-${ser.dataset.ser}`, ser.classList.contains('off'));
          return;
        }
        const lv = e.target.closest('.live');
        if (lv) { lv.classList.toggle('on'); card.classList.toggle('paused', !lv.classList.contains('on')); }
      });
    });
    if (RM) return;
    let k = 0;
    const tick = setInterval(() => {
      if (!root.isConnected) return clearInterval(tick);
      const live = cards.filter((c) => $('.live', c).classList.contains('on'));
      if (!live.length || $('.mx-tt.on', root)) return;
      const card = live[k++ % live.length];
      card.dataset.seed = (+card.dataset.seed * 48271) % 2147483647 || 7;
      draw(card);
      card.classList.remove('pulse'); void card.offsetWidth; card.classList.add('pulse');
      const b = $('.hd b', card);
      if (b) {
        const from = parseV(b.textContent), to = Math.max(1000, from + (rng(+card.dataset.seed)() - 0.45) * 420);
        const t0 = performance.now();
        const st = (t) => { const q = Math.min(1, (t - t0) / 1200); b.textContent = fmtV(from + (to - from) * (1 - (1 - q) ** 3)); if (q < 1) requestAnimationFrame(st); };
        requestAnimationFrame(st);
        b.classList.toggle('up', to >= from); b.classList.toggle('dn', to < from);
      }
    }, 3800);
  }
  function openMapM11(from) {
    openPanel('mapx', 'full', from, (root) => {
      root.classList.add('mx');
      const now = (cls) => `
        <div class="mx-now ${cls}">
          <h4>Сейчас работает:</h4>
          <p><i class="on"></i><span class="ic">${ICO.man}</span>Человек<b data-n="${LIVE.people}">0</b></p>
          <p><i class="on"></i><span class="ic">${ICO.truck}</span>Машин<b data-n="${LIVE.machines}">0</b></p>
        </div>`;
      const stars = (lit) => Array.from({ length: 5 }, (_, i) => `<span class="st${i < lit ? '' : ' dim'}" style="--k:${i}">${ICO.star}</span>`).join('');
      root.innerHTML = `
        <div class="mx-l">
          <div class="mx-h stag" role="heading" aria-level="2"><i></i>Мы на карте</div>
          <div class="mx-map map-in">${mapSvg()}<div class="mx-tip"></div></div>
          <div class="mx-foot stag" style="--s:3">
            ${now('sm')}
            <div class="mx-rate"><h4>Рейтинг</h4><p>${stars(3)}</p><p>${stars(5)}</p></div>
            <div class="mx-stat"><h4>Статистика</h4><p>Человек<b data-n="${LIVE.people}">0</b></p><p>Машин<b data-n="${LIVE.machines}">0</b></p></div>
          </div>
        </div>
        <div class="mx-r">
          <div class="stag" style="--s:1">${now('lg')}</div>
          <div class="mx-charts">
            ${chartCard('', 'Статистика', '5.987,37', 'Выработка за период', 'line', 11, 2)}
            ${chartCard('', 'Загрузка техники', '5.987,34', 'По объектам', 'area', 29, 3)}
            ${chartCard('wide', 'Активность на объектах', '', 'Январь — июнь', 'bubble', 47, 4)}
          </div>
          <button class="mx-more stag" style="--s:5" data-close><img src="${IC('close')}" alt="">Закрыть</button>
        </div>`;
      const svg = $('.mx-map svg', root), tip = $('.mx-tip', root), box = $('.mx-map', root);
      decorateMap(svg, 3);
      wireCharts(root);
      // count up, grouping thousands like the mockup: 5 689
      const grp = (v) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
      $$('[data-n]', root).forEach((b, k) => {
        const to = +b.dataset.n;
        if (RM) { b.textContent = grp(to); return; }
        setTimeout(() => {
          const t0 = performance.now();
          const st = (t) => { const q = Math.min(1, (t - t0) / 1500); b.textContent = grp(Math.round(to * (1 - Math.pow(1 - q, 3)))); if (q < 1) requestAnimationFrame(st); };
          requestAnimationFrame(st);
        }, 450 + k * 90);
      });
      svg.addEventListener('pointermove', (e) => {
        const p = e.target.closest('.region');
        if (!p) { tip.classList.remove('on'); return; }
        const s = SINCE[p.dataset.id];
        const br = box.getBoundingClientRect();
        tip.innerHTML = `<b>${esc(regionName[p.dataset.id] || '')}</b>${s ? `<span>работаем с ${yearOf(s.since)} года</span>` : ''}`;
        tip.style.transform = `translate(${e.clientX - br.left}px, ${e.clientY - br.top}px)`;
        tip.classList.add('on');
      });
      svg.addEventListener('pointerleave', () => tip.classList.remove('on'));
      root.addEventListener('click', (e) => {
        const p = e.target.closest('.region.act');
        if (p) return openRegionM11(p.dataset.id, p);
        if (e.target.closest('[data-close]')) closeTop();
      });
    });
  }

  /* ---------------- region screen (m11, frame 3858): zoomed region, city dots, leader lines to stats ---------------- */
  const REG_ALIAS = { янао: 'ya', хмао: 'ht' };
  const cityOf = (s) => {
    const raw = String(s || '').replace(/\s*\n\s*/g, ' / ').split(' / ');
    const c = raw[0].trim();
    const isCity = /^г\.|^пос|^с\./i.test(c) || (raw.length > 1 && c && !/област|край|округ|республик|ХМАО|ЯНАО/i.test(c));
    return { city: isCity ? c.replace(/^г\.\s*/i, '').trim() : '', reg: String((isCity ? raw[1] : c) || '').trim() };
  };
  const sameRegion = (reg, id) => {
    if (!reg) return true;
    const k = reg.toLowerCase().replace(/[^а-яё]/g, '');
    for (const a in REG_ALIAS) if (k.includes(a)) return REG_ALIAS[a] === id;
    return (regionName[id] || '').toLowerCase().slice(0, 5) === reg.toLowerCase().slice(0, 5);
  };
  const isBridge = (t) => /мост|путепровод|развязк|иссо|искусствен|эстакад/i.test(t);
  function regionCities(id) {
    const groups = new Map();
    const add = (o, kind) => {
      const { city, reg } = cityOf(o.city);
      if (!sameRegion(reg, id)) return;
      const key = city || '';
      if (!groups.has(key)) groups.set(key, { name: city, build: [], done: [] });
      groups.get(key)[kind].push({ t: textOf(o.title), o, kind, city });
    };
    D.regionObjects.filter((o) => o.region === id).forEach((o) => add(o, 'build'));
    D.objects.filter((o) => o.region === id).forEach((o) => add(o, 'done'));
    D.openObjects.filter((o) => o.region === id).forEach((o) => add(o, 'done'));
    const list = [...groups.values()].sort((a, b) => (b.build.length + b.done.length) - (a.build.length + a.done.length) || (a.name ? 0 : 1));
    return list.length ? list : [{ name: '', build: [], done: [] }];
  }
  function openRegionM11(id, from) {
    openPanel('mreg', 'full', from, (root) => {
      root.classList.add('mr');
      const cities = regionCities(id);
      const rn = regionName[id] || '';
      const pick = (arr, br) => arr.filter((x) => isBridge(x.t) === br);
      const cnt = (arr, br) => pick(arr, br).length;
      const allItems = cities.flatMap((c) => [...c.build, ...c.done]);
      const row = (k, cls, label, n) => `<p data-row="${k}"><i class="${cls}"></i>${label}<b>${n}</b></p>`;
      root.innerHTML = `
        <svg class="mr-map" aria-hidden="true"><g class="all">${D.map.locations.map((l) => `<path class="rg${l.id === id ? ' me' : ''}" d="${l.d}"/>`).join('')}</g></svg>
        <svg class="mr-lines" aria-hidden="true"></svg>
        <div class="mr-dots"></div>
        <div class="mr-h stag" role="heading" aria-level="2"><i></i><span>${esc(rn)}</span><em>/</em><span class="c"></span></div>
        <div class="mr-side stag" style="--s:2"></div>
        <button class="mx-more mr-close stag" style="--s:4" data-close><img src="${IC('close')}" alt="">Закрыть</button>`;
      const svg = $('.mr-map', root), lines = $('.mr-lines', root), dotsEl = $('.mr-dots', root), side = $('.mr-side', root);
      const me = $('.rg.me', svg);
      const W = root.clientWidth, H = root.clientHeight;
      lines.setAttribute('viewBox', `0 0 ${W} ${H}`);
      // fit the region into the left 55% of the panel
      const b = me.getBBox();
      const tx = W * 0.06, ty = H * 0.2, tw = W * 0.5, th = H * 0.72;
      const s = Math.min(tw / b.width, th / b.height);
      const vb = [b.x - (tx + (tw - b.width * s) / 2) / s, b.y - (ty + (th - b.height * s) / 2) / s, W / s, H / s];
      const [, , fw, fh] = D.map.viewBox.split(/[ ,]+/).map(Number);
      const full = (() => { const k = Math.min(W / fw, H / fh); return [-(W / k - fw) / 2, -(H / k - fh) / 2, W / k, H / k]; })();
      const setVB = (v) => svg.setAttribute('viewBox', v.map((n) => n.toFixed(2)).join(' '));
      const toPx = (x, y) => [(x - vb[0]) * s, (y - vb[1]) * s];
      // deterministic dot spots inside the region outline
      const r = rng([...id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 2147483646 || 1);
      const pts = [];
      for (let tries = 0; pts.length < cities.length && tries < 4000; tries++) {
        const x = b.x + b.width * (0.12 + r() * 0.76), y = b.y + b.height * (0.12 + r() * 0.76);
        if (!me.isPointInFill(new DOMPoint(x, y))) continue;
        const [px, py] = toPx(x, y);
        if (pts.some(([qx, qy]) => Math.hypot(qx - px, qy - py) < Math.min(W, H) * 0.12)) continue;
        pts.push([px, py]);
      }
      while (pts.length < cities.length) { const [cx, cy] = toPx(b.x + b.width / 2, b.y + b.height / 2); pts.push([cx + pts.length * 18, cy]); }
      dotsEl.innerHTML = cities.map((c, i) => `<button class="mr-dot" data-i="${i}" style="left:${pts[i][0]}px;top:${pts[i][1]}px;--k:${i}" aria-label="${esc(c.name || 'Весь регион')}"></button>`).join('')
        + '<div class="mr-label"><span></span><i>+</i></div>';
      const label = $('.mr-label', dotsEl);
      let cur = -1;
      const select = (i) => {
        if (i === cur) return;
        cur = i;
        const c = cities[i];
        const seed = rng((i + 3) * 7919 + id.charCodeAt(0) * 131);
        const people = 180 + Math.round(seed() * 5500), cars = 8 + Math.round(seed() * 140);
        $('.mr-h .c', root).textContent = c.name || 'весь регион';
        $$('.mr-dot', dotsEl).forEach((d) => d.classList.toggle('on', +d.dataset.i === i));
        side.innerHTML = `
          <h4>Сейчас на объекте:</h4>${row('a', 'g', 'Человек', String(people).replace(/\B(?=(\d{3})+(?!\d))/g, ' '))}${row('b', 'g', 'Машин', cars)}
          <h4>Строительство</h4>${row('c', 'g', 'Мосты', cnt(c.build, true))}${row('d', 'g', 'Объекты', cnt(c.build, false))}
          <h4 class="lt">Построено и открыто</h4>${row('e', 'r', 'Мосты', cnt(c.done, true))}${row('f', 'r', 'Объекты', cnt(c.done, false))}
          ${allItems.length ? `<button class="mr-link" data-objs>Объекты региона (${allItems.length}) →</button>` : ''}`;
        // rows with objects open the object screen for that slice
        const slices = { c: pick(c.build, true), d: pick(c.build, false), e: pick(c.done, true), f: pick(c.done, false) };
        Object.entries(slices).forEach(([k, arr]) => { const p = $(`[data-row="${k}"]`, side); if (arr.length) { p.classList.add('go'); p._items = arr; } });
        label._items = [...c.build, ...c.done];
        label.classList.toggle('go', label._items.length > 0);
        const [px, py] = pts[i];
        const lx = Math.min(W * 0.5, px + W * 0.08), ly = Math.min(H * 0.86, py + H * 0.22);
        $('span', label).textContent = c.name || 'Весь регион';
        label.style.left = lx + 'px'; label.style.top = ly + 'px';
        label.classList.remove('in'); void label.offsetWidth; label.classList.add('in');
        const rb = root.getBoundingClientRect();
        // measured before the side column animates, ending at the bullet's left edge
        const ends = ['a', 'b', 'c', 'd'].map((k) => { const d = $(`[data-row="${k}"] i`, side).getBoundingClientRect(); return [d.left - rb.left, d.top - rb.top + d.height / 2]; });
        const lb = label.getBoundingClientRect();
        lines.innerHTML = ends.map(([x, y], k) => `<line class="ld g" x1="${px}" y1="${py}" x2="${x}" y2="${y}" pathLength="1" style="--k:${k}"/>`).join('')
          + `<line class="ld b" x1="${px}" y1="${py}" x2="${lb.left - rb.left + lb.width / 2}" y2="${lb.top - rb.top}" pathLength="1" style="--k:0"/>`;
        if (!RM) $$('p, h4, .mr-link', side).forEach((x, k) => x.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, delay: k * 35, easing: 'ease-out', fill: 'backwards' }));
      };
      // zoom from the whole country into the region, then light the dots and lines
      if (RM) { setVB(vb); select(0); }
      else {
        setVB(full);
        const t0 = performance.now(), D0 = 1100;
        const ez = (q) => 1 - Math.pow(1 - q, 4);
        const step = (t) => {
          const q = ez(Math.min(1, (t - t0) / D0));
          setVB(full.map((v, k) => v + (vb[k] - v) * q));
          if (q < 1) requestAnimationFrame(step);
          else { root.classList.add('zoomed'); select(0); }
        };
        requestAnimationFrame(step);
      }
      root.addEventListener('click', (e) => {
        const d = e.target.closest('.mr-dot');
        if (d) return select(+d.dataset.i);
        if (e.target.closest('[data-close]')) return closeTop();
        const o = e.target.closest('[data-objs]');
        if (o) return openObjectM11(id, allItems, 0, o);
        const g = e.target.closest('.go');
        if (g && g._items?.length) openObjectM11(id, g._items, 0, g);
      });
    });
  }

  /* ---------------- object screen (m11): hero photo, place/name/MStroy badges, dates + parameters column ---------------- */
  const BRIDGE_SVG = '<svg viewBox="0 0 32 20" aria-hidden="true"><path d="M1 13h30M3 13V8M29 13V8M3 8c4 0 8-6 13-6s9 6 13 6M8 13V6.5M12 13V4M16 13V2.6M20 13V4M24 13V6.5M6 13l-2 6M26 13l2 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
  const CUBE_SVG = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4 41 13.5v21L24 44 7 34.5v-21zM7 13.5 24 23l17-9.5M24 23v21" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M15.5 8.7 32.5 18.2M32.5 8.7 15.5 18.2" fill="none" stroke="currentColor" stroke-width="1.4" opacity=".6"/></svg>';
  const when = (d) => (d == null || d === '' ? '' : typeof d === 'number' || /^\d{4}$/.test(String(d)) ? `${d} г.` : `${fmtISO(d)} г.`);
  function objectPics(o) {
    const out = [];
    [o.image, o.img, ...(o.images || []).map((im) => (typeof im === 'string' ? im : im.src))].forEach((s) => { if (s && !out.includes(s)) out.push(s); });
    return out;
  }
  function objectText(it) {
    const o = it.o;
    const lines = (arr) => (arr || []).map((p) => `<li>${Array.isArray(p) ? joinRuns(p) : span(p)}</li>`).join('');
    let h = '<dl class="mo-dates">';
    if (o.dates?.from) h += `<div><dt>Начало работ:</dt><dd>${esc(when(o.dates.from))}</dd></div>`;
    if (o.dates?.to) h += `<div><dt>${it.kind === 'build' ? 'Завершение работ:' : 'Завершение:'}</dt><dd>${esc(when(o.dates.to))}</dd></div>`;
    if (o.dates?.open) h += `<div><dt>Открытие:</dt><dd>${esc(String(o.dateLabel || fmtISO(o.dates.open)).replace(/\s*\n\s*/g, ' '))}</dd></div>`;
    h += '</dl>';
    h += paras(o.topDescs);
    (o.details || []).forEach((d) => {
      if (d.title) h += `<h6>${esc(d.title)}:</h6>`;
      h += paras(d.topDescs);
      if (d.params?.length) h += `<ul>${lines(d.params)}</ul>`;
      if (d.materials?.length) h += `<h6>Расход основных материалов:</h6><ul>${lines(d.materials)}</ul>`;
      h += paras(d.descs);
    });
    h += paras(o.descs);
    return h;
  }
  function openObjectM11(regionId, items, start, from) {
    if (!items.length) return;
    openPanel('mobj', 'full', from, (root) => {
      root.classList.add('mo');
      let idx = start, stopShow = null;
      const render = (dir = 0) => {
        const it = items[idx], o = it.o;
        const [main, ...rest] = Array.isArray(o.title) ? o.title : [o.title];
        const sub = rest.map((x) => (typeof x === 'string' ? x : x.text)).join(' ').trim();
        const pics = objectPics(o);
        const place = it.city ? `г. ${it.city}` : regionName[regionId] || '';
        const bridge3d = isBridge(it.t);
        root.innerHTML = `
          <div class="mr-h stag" role="heading" aria-level="2"><i></i><span>${esc(regionName[regionId] || '')}</span><em>/</em><span class="c">${esc(it.city || 'весь регион')}</span></div>
          <div class="mo-hero stag${bridge3d ? ' is3d' : ''}" style="--s:1"><div class="mo-tilt"><div class="slides"></div></div><div class="mo-3dv"></div>
            <button class="mo-3d" data-mode aria-label="3D-модель или фото">${CUBE_SVG}<small class="m3">3D</small><small class="mp">${pics.length}</small></button></div>
          <div class="mo-meta stag" style="--s:2">
            <p><img src="${IC('map-marker--white')}" alt="">${esc(place)}</p>
            <p class="nm"><span class="br">${BRIDGE_SVG}</span><span>${esc([textOf(main), sub].filter(Boolean).join(' '))}</span></p>
            <p class="ms"><span class="ring"></span>MStroy на объекте<span class="st ${it.kind === 'build' ? 'b' : 'd'}">${it.kind === 'build' ? 'строится' : 'построен'}</span></p>
          </div>
          <div class="mo-text scroll stag" style="--s:3">${objectText(it)}</div>
          <div class="mo-nav stag" style="--s:4">
            ${items.length > 1 ? `<button class="pg" data-step="-1" aria-label="Предыдущий объект">${ARW('up')}</button><span><b>${String(idx + 1).padStart(2, '0')}</b> / ${String(items.length).padStart(2, '0')}</span><button class="pg" data-step="1" aria-label="Следующий объект">${ARW('down')}</button>` : ''}
            <button class="mx-more" data-close><img src="${IC('close')}" alt="">Закрыть</button>
          </div>`;
        stopShow = null;
        slideshow($('.slides', root), pics.length ? pics : ['img/objects/1.jpg'], 4200);
        if (dir && !RM) {
          $$('.stag', root).forEach((s) => s.classList.remove('stag'));
          $('.mo-hero', root).animate([{ opacity: 0, transform: `translateX(${-dir * 60}px) scale(.96)` }, { opacity: 1, transform: 'none' }], { duration: 700, easing: EASE_OUT });
          $('.mo-text', root).animate([{ opacity: 0, transform: `translateY(${dir * 24}px)` }, { opacity: 1, transform: 'none' }], { duration: 600, delay: 80, easing: EASE_OUT, fill: 'backwards' });
          $('.mo-meta', root).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 120, fill: 'backwards' });
        }
        // pointer tilt on the hero, like turning a model
        const hero = $('.mo-hero', root), tilt = $('.mo-tilt', root);
        hero.addEventListener('pointermove', (e) => {
          if (RM) return;
          const r = hero.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
          tilt.style.transform = `perspective(1200px) rotateY(${x * 10}deg) rotateX(${-y * 7}deg) scale(1.02)`;
        });
        hero.addEventListener('pointerleave', () => { tilt.style.transform = ''; });
        root._pics = pics;
        if (bridge3d) mount3d(hero);
      };
      // illustrative 3D bridge, loaded on demand (WebGL; falls back to photos if it fails)
      const mount3d = (hero) => {
        const host = $('.mo-3dv', hero);
        if (!host || host._on) return;
        host._on = true;
        import('./bridge3d.js').then((m) => { if (host.isConnected) m.mount(host); }).catch(() => hero.classList.remove('is3d'));
      };
      render();
      root.addEventListener('click', (e) => {
        if (e.target.closest('[data-close]')) return closeTop();
        const s = e.target.closest('[data-step]');
        if (s) { const d = +s.dataset.step; idx = (idx + d + items.length) % items.length; return render(d); }
        if (e.target.closest('[data-mode]')) { const h = $('.mo-hero', root); h.classList.toggle('is3d'); if (h.classList.contains('is3d')) mount3d(h); return; }
        if (e.target.closest('.mo-tilt')) { const p = root._pics || []; if (p.length) lightbox(p.map((src) => ({ src })), 0); }
      });
    });
  }

  const OPEN = {
    map: openMap,
    company: openCompany,
    directions: openDirections,
    objects: openObjects,
    openObjects: openOpenObjects,
    partners: openPartners,
    history: openHistory,
    team: openTeam,
    mapx: openMapM11,
  };

  /* ---------------- idle → back home ---------------- */
  let idleT;
  const IDLE_MS = 3 * 60 * 1000;
  const bump = () => { clearTimeout(idleT); idleT = setTimeout(closeAll, IDLE_MS); };
  ['pointerdown', 'keydown', 'wheel'].forEach((ev) => addEventListener(ev, bump, { passive: true }));
  bump();

  /* ---------------- boot ---------------- */
  const homeApi = LAYOUT === 'm11' ? buildHomeM11() : (buildHome(), null);
  const intro = $('#intro'), introBar = $('#introBar');
  const pre = LAYOUT === 'm11'
    ? ['img/logo/mstroy.svg', 'img/CompanyHistoryPage/NikolaiRussuLeadersPhoto.png', ...[...D.openObjects].sort((a, b) => String(b.dates.open).localeCompare(String(a.dates.open))).slice(0, 3).map((o) => o.img), D.objects[0].img, 'img/company/1.jpg']
    : ['img/main-bg.jpg', 'img/company-block.jpg', 'img/objects/1.jpg', 'img/open-object-block.jpg', 'img/people-block.jpg', 'img/social-events-block.jpg'];
  let loaded = 0;
  const t0 = performance.now();
  const done = () => {
    const wait = Math.max(0, (RM ? 0 : 1700) - (performance.now() - t0));
    setTimeout(() => {
      intro.classList.add('done');
      $('#home').classList.add('reveal');
      $('.mini-map').classList.add('map-in');
      homeApi?.reveal?.();
    }, wait);
  };
  pre.forEach((src) => {
    const im = new Image();
    im.onload = im.onerror = () => { loaded++; introBar.style.width = (loaded / pre.length) * 100 + '%'; if (loaded === pre.length) done(); };
    im.src = src;
  });
  setTimeout(() => { if (loaded < pre.length) { loaded = pre.length; done(); } }, 6000);
})();
