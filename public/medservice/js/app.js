/* Медсервис Плюс — concept «Допуск». Behaviour without dependencies. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const NS = 'http://www.w3.org/2000/svg';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const goal = (name) => { try { window.ym && ym(106950026, 'reachGoal', name); } catch (_) {} };
  const el = (tag, attrs) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };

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
    { id: 'petropavl', name: 'Петропавловск', kind: 'branch', lon: 69.15, lat: 54.87, addr: 'ул. Г. Мусрепова, 23', tel: '+7 7152 50 13 18' },
    { id: 'uralsk', name: 'Уральск', kind: 'branch', lon: 51.37, lat: 51.23, addr: 'ул. Поповича, 12/3', tel: '+7 7112 28 25 57' },
    { id: 'kostanay', name: 'Костанай', kind: 'branch', lon: 63.62, lat: 53.21, addr: 'ул. Уральская, 37/3', tel: '+7 7142 21 03 29', pos: 'left' },
    { id: 'karaganda', name: 'Караганда', kind: 'branch', lon: 73.1, lat: 49.8, addr: '134 учётный квартал, строение 1068', tel: '+7 7212 33 27 97' },
    { id: 'semey', name: 'Семей', kind: 'branch', lon: 80.25, lat: 50.41, addr: 'ул. Красный пильщик, 15', tel: '+7 7222 53 42 13', pos: 'up' },
    { id: 'pavlodar', name: 'Павлодар', kind: 'branch', lon: 76.95, lat: 52.29, addr: 'ул. Торайгырова, 48/8', tel: '+7 7182 22 20 88' },
    { id: 'kokshetau', name: 'Кокшетау', kind: 'rep', lon: 69.39, lat: 53.28, addr: 'мкр. Центральный, 45-144', tel: '+7 701 660 91 47' },
    { id: 'kyzylorda', name: 'Кызылорда', kind: 'rep', lon: 65.5, lat: 44.85, addr: 'ул. Байтурсынова, 46б', tel: '+7 775 125 67 87' },
  ];
  const KIND = { hq: 'головной офис и склад', branch: 'филиал', rep: 'представительство' };
  const byId = Object.fromEntries(CITIES.map((c) => [c.id, c]));

  /* great-circle distance from Almaty, rounded to 10 km */
  const HUB = byId.almaty;
  const km = (c) => {
    const R = 6371, r = Math.PI / 180;
    const dLat = (c.lat - HUB.lat) * r, dLon = (c.lon - HUB.lon) * r;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(HUB.lat * r) * Math.cos(c.lat * r) * Math.sin(dLon / 2) ** 2;
    return Math.round(2 * R * Math.asin(Math.sqrt(a)) / 10) * 10;
  };
  const fmt = (n) => n.toLocaleString('ru-RU');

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

  /* ---------- the scope ---------- */
  const svg = $('#mapSvg'), pins = $('#mapPins'), stage = $('#mapStage'), citySel = $('#citySel');
  let select = () => {};

  if (svg && pins) {
    const dots = el('g', {});
    const STEP = 12;
    for (let y = STEP / 2; y < 560; y += STEP) {
      for (let x = STEP / 2; x < 1000; x += STEP) {
        if (inside(unproj(x, y), BORDER)) dots.appendChild(el('rect', { class: 'dot', x: (x - 1.4).toFixed(1), y: (y - 1.4).toFixed(1), width: 2.8, height: 2.8 }));
      }
    }
    svg.appendChild(dots);

    const [hx, hy] = proj(HUB.lon, HUB.lat);
    const routes = {};
    const rg = el('g', {});
    CITIES.slice(1).forEach((c) => {
      const [x, y] = proj(c.lon, c.lat);
      const p = el('path', { class: 'route', d: `M${hx.toFixed(1)} ${hy.toFixed(1)} L${x.toFixed(1)} ${y.toFixed(1)}` });
      routes[c.id] = p;
      rg.appendChild(p);
    });
    svg.appendChild(rg);

    const card = { kind: $('#cityKind'), name: $('#cityName'), addr: $('#cityAddr'), tel: $('#cityTel'), dist: $('#cityDist') };
    let current = null;
    select = (id, focus) => {
      const c = byId[id];
      if (!c) return;
      $$('.pin', pins).forEach((b) => { const on = b.dataset.id === id; b.setAttribute('aria-pressed', String(on)); b.tabIndex = on ? 0 : -1; });
      if (current !== id) {
        Object.entries(routes).forEach(([k, p]) => p.classList.toggle('is-on', k === id));
        const r = routes[id];
        if (r && !reduced && r.animate) {
          const len = r.getTotalLength();
          r.style.strokeDasharray = len;
          r.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 420, easing: 'cubic-bezier(.3,.7,.2,1)' });
        }
      }
      current = id;
      card.kind.textContent = KIND[c.kind];
      card.name.textContent = c.name;
      card.addr.textContent = c.addr;
      card.tel.textContent = c.tel;
      card.tel.href = 'tel:' + c.tel.replace(/[^\d+]/g, '');
      card.dist.textContent = c.id === 'almaty' ? '0 км, здесь терминал' : `≈ ${fmt(km(c))} км`;
      if (citySel) citySel.value = id;
      if (focus) $(`.pin[data-id="${id}"]`, pins).focus();
    };

    CITIES.forEach((c) => {
      const [x, y] = proj(c.lon, c.lat);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `pin pin--${c.kind}` + (c.pos ? ` pin--${c.pos}` : '');
      b.dataset.id = c.id;
      b.style.left = (x / 10) + '%';
      b.style.top = (y / 5.6) + '%';
      b.tabIndex = -1;
      b.setAttribute('aria-pressed', 'false');
      b.setAttribute('aria-label', `${c.name}, ${KIND[c.kind]}`);
      b.innerHTML = `<span class="pin__label" aria-hidden="true">${c.name}</span>`;
      b.addEventListener('click', () => select(c.id));
      pins.appendChild(b);
    });

    // keyboard: nearest city in the pressed direction, Home/End
    pins.addEventListener('keydown', (e) => {
      const cur = document.activeElement.dataset.id;
      if (!cur) return;
      if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); select(CITIES[e.key === 'Home' ? 0 : CITIES.length - 1].id, true); return; }
      const d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
      if (!d) return;
      e.preventDefault();
      const [x0, y0] = proj(byId[cur].lon, byId[cur].lat);
      let best = null, bestScore = Infinity;
      CITIES.forEach((c) => {
        if (c.id === cur) return;
        const [x, y] = proj(c.lon, c.lat), dx = x - x0, dy = y - y0;
        const along = dx * d[0] + dy * d[1];
        if (along <= 0) return;
        const score = along + Math.abs(dx * d[1] + dy * d[0]) * 2;
        if (score < bestScore) { bestScore = score; best = c.id; }
      });
      if (best) select(best, true);
    });

    // crosshair: follows the pointer, snaps to the nearest city within reach
    const cross = $('#cross'), cx = $('#crossX'), cy = $('#crossY');
    const setCross = (px, py, rect) => {
      cross.style.setProperty('--cx', px + 'px');
      cross.style.setProperty('--cy', py + 'px');
      const [lon, lat] = unproj(px / rect.width * 1000, py / rect.height * 560);
      cx.textContent = `${lon.toFixed(2)}° в.д.`;
      cy.textContent = `${lat.toFixed(2)}° с.ш.`;
    };
    if (matchMedia('(hover: hover)').matches) {
      stage.addEventListener('pointermove', (e) => {
        const rect = stage.getBoundingClientRect();
        let px = e.clientX - rect.left, py = e.clientY - rect.top;
        let snap = null, best = 36;
        CITIES.forEach((c) => {
          const [x, y] = proj(c.lon, c.lat);
          const sx = x / 1000 * rect.width, sy = y / 560 * rect.height;
          const d = Math.hypot(sx - px, sy - py);
          if (d < best) { best = d; snap = { c, sx, sy }; }
        });
        if (snap) { px = snap.sx; py = snap.sy; select(snap.c.id); }
        stage.classList.add('is-live');
        setCross(px, py, rect);
      });
      stage.addEventListener('pointerleave', () => stage.classList.remove('is-live'));
    }

    if (citySel) {
      CITIES.forEach((c) => citySel.add(new Option(c.name, c.id)));
      citySel.addEventListener('change', () => select(citySel.value));
    }
    select('almaty');
  }

  /* ---------- network board ---------- */
  const board = $('#board');
  if (board) {
    CITIES.forEach((c) => {
      const tr = document.createElement('tr');
      if (c.kind === 'hq') tr.className = 'is-hq';
      tr.innerHTML = `<th scope="row">${c.name}</th><td>${KIND[c.kind]}</td><td>${c.addr}</td>` +
        `<td><a class="num" href="tel:${c.tel.replace(/[^\d+]/g, '')}" data-goal="ms_call">${c.tel}</a></td>` +
        `<td><button class="show" type="button" data-id="${c.id}">на карте</button></td>`;
      board.appendChild(tr);
    });
    board.addEventListener('click', (e) => {
      const b = e.target.closest('.show');
      if (!b) return;
      select(b.dataset.id);
      $('#scope').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
      $(`.pin[data-id="${b.dataset.id}"]`).focus({ preventScroll: true });
    });
  }

  /* ---------- temperature channels: schematic tolerance corridor ---------- */
  $$('.ch').forEach((li, k) => {
    const plot = $('.ch__plot', li);
    const min = +li.dataset.min, max = +li.dataset.max, span = max - min;
    const lo = min - span * 1.1, hi = max + span * 1.1;
    const W = 800, H = 90, y = (t) => H - ((t - lo) / (hi - lo)) * H;
    for (let gx = 0; gx <= W; gx += 100) plot.appendChild(el('line', { class: 'grid', x1: gx, x2: gx, y1: 0, y2: H }));
    plot.appendChild(el('rect', { class: 'band', x: 0, y: y(max), width: W, height: y(min) - y(max) }));
    plot.appendChild(el('line', { class: 'edge', x1: 0, x2: W, y1: y(max), y2: y(max) }));
    plot.appendChild(el('line', { class: 'edge', x1: 0, x2: W, y1: y(min), y2: y(min) }));
    let seed = 11 + k * 17;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const mid = (min + max) / 2, pts = [];
    for (let i = 0; i <= 160; i++) {
      const t = mid + Math.sin(i / 11 + k * 2) * span * 0.22 + (rnd() - 0.5) * span * 0.24;
      pts.push(`${(i * W / 160).toFixed(1)},${y(Math.min(max - span * 0.08, Math.max(min + span * 0.08, t))).toFixed(1)}`);
    }
    const trace = el('polyline', { class: 'trace', points: pts.join(' ') });
    plot.appendChild(trace);
    if (!reduced && 'IntersectionObserver' in window) {
      const len = trace.getTotalLength ? trace.getTotalLength() : 2000;
      trace.style.strokeDasharray = len;
      trace.style.strokeDashoffset = len;
      new IntersectionObserver((entries, obs) => {
        if (!entries[0].isIntersecting) return;
        trace.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 1400, delay: k * 160, easing: 'linear', fill: 'forwards' });
        obs.disconnect();
      }, { threshold: 0.5 }).observe(li);
    }
  });

  /* ---------- CTAs preselect the role in the form ---------- */
  $$('[data-role]').forEach((a) => a.addEventListener('click', () => {
    const r = $(`input[name="role"][value="${a.dataset.role}"]`);
    if (r) r.checked = true;
  }));

  /* ---------- mobile menu ---------- */
  const burger = $('#burger'), nav = $('#nav');
  const setMenu = (open, back) => {
    burger.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
    if (open) nav.querySelector('a').focus();
    else if (back) burger.focus();
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true', true));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('is-open')) setMenu(false, true); });
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false, false); });

  /* ---------- lead form → mailto ---------- */
  const form = $('#leadForm'), status = $('#formStatus'), fCity = $('#f-city');
  [...CITIES].sort((a, b) => a.name.localeCompare(b.name, 'ru')).forEach((c) => fCity.add(new Option(c.name, c.name, false, c.id === 'almaty')));
  const fieldErr = (inp, msg) => {
    inp.setAttribute('aria-invalid', String(!!msg));
    $('#err-' + inp.id.slice(2)).textContent = msg;
  };
  ['f-name', 'f-phone'].forEach((id) => $('#' + id).addEventListener('input', (e) => {
    if (e.target.getAttribute('aria-invalid') === 'true') fieldErr(e.target, '');
  }));
  const ROLE = { pharmacy: 'Аптека или клиника', supplier: 'Производитель', service: 'Нужна услуга' };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fName = form.elements.name, fPhone = form.elements.phone;
    const name = fName.value.trim(), phone = fPhone.value.trim();
    const phoneOk = phone.replace(/\D/g, '').length >= 10;
    fieldErr(fName, name ? '' : 'Укажите имя, чтобы мы знали, как к вам обращаться.');
    fieldErr(fPhone, phoneOk ? '' : 'Укажите телефон полностью: не меньше 10 цифр, с кодом города или оператора.');
    if (!name || !phoneOk) { status.textContent = ''; (!name ? fName : fPhone).focus(); return; }
    const role = ROLE[form.elements.role.value];
    const body = [
      `Кто: ${role}`, `Имя: ${name}`, `Компания: ${form.elements.org.value.trim() || 'не указана'}`,
      `Город: ${fCity.value}`, `Телефон: ${phone}`, '', form.elements.msg.value.trim(),
    ].join('\n');
    location.href = `mailto:info@medservice.kz?subject=${encodeURIComponent('Заявка с сайта: ' + role)}&body=${encodeURIComponent(body)}`;
    status.textContent = 'Письмо открыто в почтовой программе. Отправьте его, и менеджер свяжется с вами.';
    goal('ms_lead');
  });

  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-goal]');
    if (a) goal(a.dataset.goal);
  });
})();
