/* Медсервис Плюс — concept «фарма-тех», structure of medservice.kz. Behaviour without dependencies. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const NS = 'http://www.w3.org/2000/svg';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const goal = (name) => { try { window.ym && ym(106950026, 'reachGoal', name); } catch (_) {} };
  const el = (tag, attrs) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };
  const telHref = (t) => 'tel:' + t.replace(/[^\d+]/g, '');

  /* ---------- data: branches from medservice.kz/kontakty ---------- */
  const CITIES = [
    { id: 'almaty', name: 'Алматы', kind: 'hq', lon: 76.95, lat: 43.24, addr: 'ул. Тюлькубасская, 4А', tel: '+7 727 331 52 60', pos: 'down' },
    { id: 'astana', name: 'Астана', kind: 'branch', lon: 71.45, lat: 51.17, addr: 'ул. Бейимбета Майлина, 15', tel: '+7 7172 35 06 63', pos: 'up' },
    { id: 'shymkent', name: 'Шымкент', kind: 'branch', lon: 69.6, lat: 42.32, addr: 'Темирлановское шоссе, 236', tel: '+7 7252 92 14 62', pos: 'left' },
    { id: 'aktobe', name: 'Актобе', kind: 'branch', lon: 57.2, lat: 50.28, addr: '41 разъезд, участок 249', tel: '+7 7132 74 23 09' },
    { id: 'oskemen', name: 'Усть-Каменогорск', kind: 'branch', lon: 82.6, lat: 49.95, addr: 'ул. Машиностроителей, 7', tel: '+7 7232 76 97 14', pos: 'down' },
    { id: 'aktau', name: 'Актау', kind: 'branch', lon: 51.17, lat: 43.65, addr: '26 микрорайон, здание 66', tel: '+7 7292 20 34 96' },
    { id: 'taldykorgan', name: 'Талдыкорган', kind: 'branch', lon: 78.37, lat: 45.02, addr: 'ул. Д. Конаева, строение 5', tel: '+7 7282 41 28 46' },
    { id: 'taraz', name: 'Тараз', kind: 'branch', lon: 71.37, lat: 42.9, addr: 'ул. Махамбета батыра, 7/1', tel: '+7 7262 42 59 20', pos: 'up' },
    { id: 'petropavl', name: 'Петропавловск', kind: 'branch', lon: 69.15, lat: 54.87, addr: 'ул. Г. Мусрепова, 23', tel: '+7 7152 50 13 18', pos: 'down' },
    { id: 'uralsk', name: 'Уральск', kind: 'branch', lon: 51.37, lat: 51.23, addr: 'ул. Поповича, 12/3', tel: '+7 7112 28 25 57' },
    { id: 'kostanay', name: 'Костанай', kind: 'branch', lon: 63.62, lat: 53.21, addr: 'ул. Уральская, 37/3', tel: '+7 7142 21 03 29', pos: 'left' },
    { id: 'karaganda', name: 'Караганда', kind: 'branch', lon: 73.1, lat: 49.8, addr: '134 учётный квартал, строение 1068', tel: '+7 7212 33 27 97' },
    { id: 'semey', name: 'Семей', kind: 'branch', lon: 80.25, lat: 50.41, addr: 'ул. Красный пильщик, 15', tel: '+7 7222 53 42 13', pos: 'up' },
    { id: 'pavlodar', name: 'Павлодар', kind: 'branch', lon: 76.95, lat: 52.29, addr: 'ул. Торайгырова, 48/8', tel: '+7 7182 22 20 88' },
    { id: 'kokshetau', name: 'Кокшетау', kind: 'rep', lon: 69.39, lat: 53.28, addr: 'мкр. Центральный, 45-144', tel: '+7 701 660 91 47' },
    { id: 'kyzylorda', name: 'Кызылорда', kind: 'rep', lon: 65.5, lat: 44.85, addr: 'ул. Байтурсынова, 46б', tel: '+7 775 125 67 87' },
  ];
  const KIND = { hq: 'Головной офис и склад', branch: 'Филиал', rep: 'Представительство' };
  const byId = Object.fromEntries(CITIES.map((c) => [c.id, c]));

  /* great-circle distance from Almaty, rounded to 10 km */
  const HUB = byId.almaty;
  const km = (c) => {
    const R = 6371, r = Math.PI / 180;
    const dLat = (c.lat - HUB.lat) * r, dLon = (c.lon - HUB.lon) * r;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(HUB.lat * r) * Math.cos(c.lat * r) * Math.sin(dLon / 2) ** 2;
    return Math.round(2 * R * Math.asin(Math.sqrt(a)) / 10) * 10;
  };
  const dist = (c) => (c.id === HUB.id ? 'центральный склад' : `≈ ${km(c).toLocaleString('ru-RU')} км от Алматы`);

  /* simplified border of Kazakhstan, [lon, lat] */
  const BORDER = [
    [46.5,48.4],[47.2,49.2],[46.8,49.9],[47.6,50.4],[48.7,50.6],[49.4,51.1],[50.6,51.6],[52.3,51.8],[53.5,51.4],
    [55.0,50.9],[56.5,51.1],[58.0,50.7],[59.5,50.5],[61.4,50.8],[61.6,51.3],[60.2,52.0],[61.0,52.6],[61.2,53.2],
    [61.0,54.0],[63.0,54.2],[65.2,54.6],[66.5,55.0],[68.2,55.2],[69.0,55.4],[70.5,55.2],[71.0,54.6],[71.2,54.1],
    [72.5,54.1],[73.5,53.6],[74.5,53.6],[76.3,54.2],[76.6,53.6],[77.9,53.3],[79.1,52.0],[80.1,50.8],[81.5,50.8],
    [82.7,50.9],[83.4,51.0],[84.3,50.3],[85.0,50.0],[85.5,49.6],[86.6,49.8],[87.3,49.1],[86.8,48.6],[85.7,48.4],
    [85.5,47.1],[83.1,47.2],[82.3,45.6],[82.6,45.2],[80.4,45.0],[80.0,44.4],[80.4,43.1],[80.2,42.1],[79.0,42.8],
    [77.0,42.95],[75.6,42.85],[74.6,43.2],[73.5,43.0],[73.0,42.5],[71.8,42.8],[71.0,42.3],[70.3,41.5],[68.9,40.7],
    [68.5,40.6],[68.0,41.1],[66.7,41.2],[66.5,42.0],[66.0,42.0],[65.8,43.0],[64.5,43.6],[62.0,43.5],[61.0,44.3],
    [58.6,45.6],[56.0,45.0],[56.0,41.3],[55.4,41.3],[54.2,42.3],[52.9,42.1],[52.4,41.8],[52.7,42.6],[51.3,43.2],
    [51.0,44.0],[50.3,44.4],[50.9,44.9],[51.3,45.3],[53.0,45.3],[53.2,46.3],[53.0,46.9],[51.7,46.9],[49.3,46.3],
    [48.6,46.7],[48.0,47.7],[47.1,47.9],
  ];
  const K = 35.5, KX = Math.cos(48 * Math.PI / 180), LON0 = 46, LAT0 = 55.8, PADX = 2, PADY = 4;
  const proj = (lon, lat) => [PADX + (lon - LON0) * KX * K, PADY + (LAT0 - lat) * K];
  const unproj = (x, y) => [(x - PADX) / (KX * K) + LON0, LAT0 - (y - PADY) / K];
  const inside = ([x, y], poly) => {
    let hit = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) hit = !hit;
    }
    return hit;
  };
  const XY = Object.fromEntries(CITIES.map((c) => [c.id, proj(c.lon, c.lat)]));

  /* ---------- hero map: glowing dot matrix, brighter around branches ---------- */
  const svg = $('#mapSvg'), pins = $('#mapPins'), citySel = $('#citySel');
  if (svg && pins) {
    const setAttrs = (n, o) => Object.entries(o).forEach(([k, v]) => n.setAttribute(k, v));
    setAttrs($('#dotGrad'), { gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: 1000, y2: 560 });

    const [hx, hy] = XY.almaty;
    const dots = el('g', { class: 'dots', fill: 'url(#dotGrad)' });
    const STEP = 12;
    const DOTS = new Map(); // "col,row" → dot, for the cursor spotlight
    for (let y = STEP / 2; y < 560; y += STEP) {
      for (let x = STEP / 2; x < 1000; x += STEP) {
        if (!inside(unproj(x, y), BORDER)) continue;
        let near = Infinity;
        for (const id in XY) near = Math.min(near, Math.hypot(XY[id][0] - x, XY[id][1] - y));
        const glow = Math.exp(-near / 60);
        const d = el('circle', {
          class: 'dot', cx: x, cy: y,
          r: (1.5 + glow * 1.7).toFixed(2),
          'fill-opacity': (0.2 + glow * 0.8).toFixed(2),
        });
        d.style.setProperty('--d', Math.round(Math.hypot(x - hx, y - hy) * 1.3) + 'ms');
        dots.appendChild(d);
        DOTS.set(`${(x - STEP / 2) / STEP},${(y - STEP / 2) / STEP}`, { el: d, x, y, r: 1.5 + glow * 1.7, o: 0.2 + glow * 0.8 });
      }
    }
    svg.appendChild(dots);

    // arcs from Almaty to every branch; the selected one lights up
    const routes = {};
    const rg = el('g', { class: 'routes' });
    const routeGrad = $('#routeGrad');
    CITIES.slice(1).forEach((c) => {
      const [x, y] = XY[c.id];
      const len = Math.hypot(x - hx, y - hy);
      const lift = Math.min(80, len * 0.2);
      let nx = -(y - hy) / len, ny = (x - hx) / len;
      if (ny > 0) { nx = -nx; ny = -ny; } // always bow upwards
      const qx = (hx + x) / 2 + nx * lift, qy = (hy + y) / 2 + ny * lift;
      const p = el('path', { class: 'route', d: `M${hx.toFixed(1)} ${hy.toFixed(1)} Q${qx.toFixed(1)} ${qy.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}` });
      routes[c.id] = p;
      rg.appendChild(p);
    });
    svg.appendChild(rg);

    const card = { kind: $('#cityKind'), name: $('#cityName'), addr: $('#cityAddr'), tel: $('#cityTel'), dist: $('#cityDist') };
    let current = null;
    const cityLive = $('#cityLive');
    const select = (id, focus, announce) => {
      const c = byId[id];
      if (!c) return;
      $$('.pin', pins).forEach((b) => { const on = b.dataset.id === id; b.setAttribute('aria-pressed', String(on)); b.tabIndex = on ? 0 : -1; });
      if (current !== id) {
        Object.entries(routes).forEach(([k, p]) => p.classList.toggle('is-on', k === id));
        const r = routes[id];
        if (r) {
          const [x, y] = XY[id];
          setAttrs(routeGrad, { gradientUnits: 'userSpaceOnUse', x1: hx, y1: hy, x2: x, y2: y });
          if (!reduced && r.animate) {
            const len = r.getTotalLength();
            r.style.strokeDasharray = len;
            r.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 650, easing: 'cubic-bezier(.3,.7,.2,1)' });
          }
        }
      }
      current = id;
      card.kind.textContent = KIND[c.kind];
      card.name.textContent = c.name;
      card.addr.textContent = c.addr;
      card.tel.textContent = c.tel;
      card.tel.href = telHref(c.tel);
      card.dist.textContent = dist(c);
      if (citySel) citySel.value = id;
      if (announce && cityLive) cityLive.textContent = `${c.name}, ${KIND[c.kind].toLowerCase()}, ${c.addr}`;
      if (focus) $(`.pin[data-id="${id}"]`, pins).focus();
    };

    CITIES.forEach((c) => {
      const [x, y] = XY[c.id];
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `pin pin--${c.kind}` + (c.pos ? ` pin--${c.pos}` : '');
      b.dataset.id = c.id;
      b.style.left = (x / 10) + '%';
      b.style.top = (y / 5.6) + '%';
      b.tabIndex = -1;
      b.setAttribute('aria-pressed', 'false');
      b.setAttribute('aria-label', `${c.name}, ${KIND[c.kind].toLowerCase()}`);
      b.innerHTML = `<span class="pin__label" aria-hidden="true">${c.name}</span>`;
      b.addEventListener('click', () => select(c.id, false, true));
      pins.appendChild(b);
    });

    // keyboard: nearest city in the pressed direction, Home/End
    pins.addEventListener('keydown', (e) => {
      const cur = document.activeElement.dataset.id;
      if (!cur) return;
      if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); select(CITIES[e.key === 'Home' ? 0 : CITIES.length - 1].id, true, true); return; }
      const d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
      if (!d) return;
      e.preventDefault();
      const [x0, y0] = XY[cur];
      let best = null, bestScore = Infinity;
      CITIES.forEach((c) => {
        if (c.id === cur) return;
        const [x, y] = XY[c.id], dx = x - x0, dy = y - y0;
        const along = dx * d[0] + dy * d[1];
        if (along <= 0) return;
        const score = along + Math.abs(dx * d[1] + dy * d[0]) * 2;
        if (score < bestScore) { bestScore = score; best = c.id; }
      });
      if (best) select(best, true, true);
    });

    if (citySel) {
      CITIES.forEach((c) => citySel.add(new Option(c.name, c.id)));
      citySel.addEventListener('change', () => select(citySel.value, false, true));
    }
    select('almaty');

    /* ---------- map cursor: a ring that eases after the pointer, lights the dots under it
       and snaps to the nearest city; a click selects the snapped city ---------- */
    const stageMap = $('#mapStage');
    if (!reduced && matchMedia('(hover: hover) and (pointer: fine)').matches) {
      const ring = document.createElement('div');
      ring.className = 'cursor';
      ring.setAttribute('aria-hidden', 'true');
      ring.innerHTML = '<span class="cursor__dot"></span><span class="cursor__label"></span>';
      stageMap.appendChild(ring);
      stageMap.classList.add('has-cursor');
      const label = $('.cursor__label', ring);
      const R = 84, SNAP = 34; // map units
      let tx = 0, ty = 0, cx = 0, cy = 0, ux = -999, uy = -999, raf = 0, snap = null, lit = [];

      const light = () => {
        lit.forEach((p) => { p.el.setAttribute('r', p.r.toFixed(2)); p.el.setAttribute('fill-opacity', p.o.toFixed(2)); });
        lit = [];
        if (ux < -500) return;
        const c0 = Math.round((ux - STEP / 2) / STEP), r0 = Math.round((uy - STEP / 2) / STEP), span = Math.ceil(R / STEP);
        for (let r = r0 - span; r <= r0 + span; r++) {
          for (let c = c0 - span; c <= c0 + span; c++) {
            const p = DOTS.get(`${c},${r}`);
            if (!p) continue;
            const f = 1 - Math.hypot(p.x - ux, p.y - uy) / R;
            if (f <= 0) continue;
            p.el.setAttribute('r', (p.r + f * f * 2.6).toFixed(2));
            p.el.setAttribute('fill-opacity', Math.min(1, p.o + f).toFixed(2));
            lit.push(p);
          }
        }
      };
      const tick = () => {
        cx += (tx - cx) * 0.2;
        cy += (ty - cy) * 0.2;
        ring.style.transform = `translate(${cx.toFixed(1)}px, ${cy.toFixed(1)}px)`;
        raf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.3 ? requestAnimationFrame(tick) : 0;
      };
      stageMap.addEventListener('pointermove', (e) => {
        const rect = stageMap.getBoundingClientRect();
        const px = e.clientX - rect.left, py = e.clientY - rect.top;
        ux = px / rect.width * 1000;
        uy = py / rect.height * 560;
        let best = null, bd = SNAP;
        CITIES.forEach((c) => { const d = Math.hypot(XY[c.id][0] - ux, XY[c.id][1] - uy); if (d < bd) { bd = d; best = c; } });
        snap = best;
        if (best) {
          tx = XY[best.id][0] / 1000 * rect.width;
          ty = XY[best.id][1] / 560 * rect.height;
          label.textContent = best.name;
        } else { tx = px; ty = py; }
        if (!ring.classList.contains('is-on')) { cx = tx; cy = ty; ring.classList.add('is-on'); }
        ring.classList.toggle('is-snap', !!best);
        ring.classList.toggle('is-current', !!best && current === best.id);
        light();
        if (!raf) raf = requestAnimationFrame(tick);
      });
      stageMap.addEventListener('pointerleave', () => {
        ring.classList.remove('is-on', 'is-snap');
        ux = uy = -999; snap = null;
        light();
      });
      stageMap.addEventListener('click', (e) => {
        if (snap && !e.target.closest('.pin')) { select(snap.id, false, true); ring.classList.add('is-current'); }
      });
    }
  }

  /* ---------- hero slider: tabs, no autoplay ---------- */
  const tabs = $$('.tab');
  const showSlide = (tab, focus) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      $('#' + t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => showSlide(t));
    t.addEventListener('keydown', (e) => {
      const n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (n === undefined) return;
      e.preventDefault();
      showSlide(tabs[(n + tabs.length) % tabs.length], true);
    });
  });

  /* ---------- news rail: arrow buttons scroll one card, disabled at the ends ---------- */
  const track = $('#newsTrack');
  if (track) {
    const prev = $('.news__btn--prev'), next = $('.news__btn--next');
    const step = () => { const c = track.querySelector('.post'); return c ? c.getBoundingClientRect().width + 16 : 320; };
    // snap to the page grid: scroll-padding = the rail's own side padding (a % there would resolve against the rail)
    const pad = () => { const p = getComputedStyle(track).paddingLeft; track.style.scrollPaddingInline = p; };
    const sync = () => {
      const max = track.scrollWidth - track.clientWidth - 2;
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= max;
    };
    prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: reduced ? 'auto' : 'smooth' }));
    next.addEventListener('click', () => track.scrollBy({ left: step(), behavior: reduced ? 'auto' : 'smooth' }));
    track.addEventListener('scroll', sync, { passive: true });
    addEventListener('resize', () => { pad(); sync(); });
    pad();
    track.scrollLeft = 0;
    sync();
  }

  /* ---------- reveal on scroll: one quiet entrance per block ---------- */
  const revealEls = $$('[data-reveal]');
  if (!reduced && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    revealEls.forEach((n) => io.observe(n));
  } else {
    revealEls.forEach((n) => n.classList.add('is-in'));
  }

  /* ---------- header: solid once the page scrolls ---------- */
  const top = $('#top');
  const onScroll = () => top.classList.toggle('is-scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- mega menu: disclosure buttons, one panel open at a time ---------- */
  const burger = $('#burger'), nav = $('#nav');
  const megaBtns = $$('.nav__btn', nav);
  const desktop = matchMedia('(min-width: 1041px)');
  const canHover = matchMedia('(hover: hover) and (pointer: fine)');
  let hoverTimer = 0;
  const setMega = (btn, open) => {
    megaBtns.forEach((b) => {
      const on = open && b === btn;
      b.setAttribute('aria-expanded', String(on));
      $('#' + b.getAttribute('aria-controls')).hidden = !on;
    });
    top.classList.toggle('is-mega', !!open && desktop.matches);
  };
  const openBtn = () => megaBtns.find((b) => b.getAttribute('aria-expanded') === 'true');
  megaBtns.forEach((b) => {
    b.addEventListener('click', () => setMega(b, b.getAttribute('aria-expanded') !== 'true'));
    const item = b.closest('.nav__item');
    item.addEventListener('mouseenter', () => {
      if (!desktop.matches || !canHover.matches) return;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => setMega(b, true), openBtn() ? 0 : 120);
    });
  });
  $('.top__row').addEventListener('mouseleave', () => {
    if (!desktop.matches || !canHover.matches) return;
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => setMega(null, false), 220);
  });
  $('.top__row').addEventListener('mouseenter', () => clearTimeout(hoverTimer));
  $$('.nav__link', nav).forEach((a) => a.addEventListener('mouseenter', () => { if (desktop.matches && canHover.matches) setMega(null, false); }));
  document.addEventListener('click', (e) => { if (openBtn() && !e.target.closest('.top__row')) setMega(null, false); });
  nav.addEventListener('focusout', (e) => { if (desktop.matches && openBtn() && !nav.contains(e.relatedTarget)) setMega(null, false); });
  desktop.addEventListener('change', () => setMega(null, false));

  /* ---------- mobile menu (burger) ---------- */
  const setMenu = (open, back) => {
    burger.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
    top.classList.toggle('is-menu', open);
    if (!open) setMega(null, false);
    if (open) $('.nav__btn, .nav__link', nav).focus();
    else if (back) burger.focus();
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true', true));
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const b = openBtn();
    if (b) { setMega(null, false); b.focus(); return; }
    if (nav.classList.contains('is-open')) setMenu(false, true);
  });
  nav.addEventListener('click', (e) => {
    if (!e.target.closest('a')) return;
    setMega(null, false);
    if (nav.classList.contains('is-open')) setMenu(false, false);
  });

  /* ---------- news subscription -> mailto (no backend in the concept) ---------- */
  const sub = $('#subForm');
  if (sub) {
    const mail = $('#f-email'), err = $('#err-email'), st = $('#subStatus');
    const setErr = (msg) => { mail.setAttribute('aria-invalid', String(!!msg)); err.textContent = msg; };
    mail.addEventListener('input', () => { if (mail.getAttribute('aria-invalid') === 'true') setErr(''); });
    sub.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = mail.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { setErr('Укажите e-mail полностью, например name@company.kz.'); st.textContent = ''; mail.focus(); return; }
      setErr('');
      location.href = `mailto:info@medservice.kz?subject=${encodeURIComponent('Подписка на новости')}&body=${encodeURIComponent('Прошу подписать на новости адрес ' + v)}`;
      st.textContent = 'Письмо с заявкой на подписку открыто в почтовой программе. Отправьте его.';
      goal('ms_lead');
    });
  }

  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-goal]');
    if (a) goal(a.dataset.goal);
  });
})();
