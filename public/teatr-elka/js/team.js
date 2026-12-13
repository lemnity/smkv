/* Командам — гардероб: counter, cloakroom rail of glass номерки, group request via mailto */
(() => {
  'use strict';
  const root = document.querySelector('.team');
  if (!root) return;
  const TE = window.TE || { reduce: false, clamp: (v, a, b) => Math.min(b, Math.max(a, v)) };
  const clamp = TE.clamp;
  const MIN = 10, MAX = 300, MAIL = 'liliyapletneva@mail.ru';

  const form = root.querySelector('[data-team-form]');
  const range = root.querySelector('#teamGuests');
  const numBox = root.querySelector('.team__num');
  const num = root.querySelector('[data-team-num]');
  const unit = root.querySelector('[data-team-unit]');
  const steps = [...root.querySelectorAll('[data-team-step]')];
  const status = root.querySelector('[data-team-status]');
  const rail = root.querySelector('[data-team-rail]');
  const sum = root.querySelector('[data-team-sum]');
  const orgInput = root.querySelector('#teamOrg');

  const plural = (n, f) => {
    const a = n % 10, b = n % 100;
    if (a === 1 && b !== 11) return f[0];
    if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return f[1];
    return f[2];
  };
  const GUEST = ['гость', 'гостя', 'гостей'];
  const TAG = ['номерок', 'номерка', 'номерков'];

  /* ---------- cloakroom ---------- */
  const COLORS = ['#FFC94D', '#FFE7B0', '#E8384F', '#1FA36B']; // gold, warm white, red, emerald
  const PATTERN = [0, 2, 1, 3, 0, 1, 2, 0, 3, 1, 2, 3];
  const tags = [];      // active tags in order (index → number)
  const bars = [];
  let W = 0, H = 0, tagW = 56, lastPuff = 0, packing = false;

  function makeTag(i) {
    const el = document.createElement('div');
    el.className = 'team__tag';
    el.style.setProperty('--c', COLORS[PATTERN[i % PATTERN.length]]);
    el.innerHTML = '<div class="team__tag-in"><div class="team__oval"><span class="team__no"></span><span class="team__eng"></span></div></div>';
    el.querySelector('.team__no').textContent = String(i + 1);
    rail.appendChild(el);
    return el;
  }

  function layout() {
    const n = tags.length;
    if (!W || !n) return;
    const padX = 30, padT = 34, padB = 16;
    const aw = W - padX * 2, ah = H - padT - padB;
    let w = 60, cols = 1, rows = 1;
    for (; w >= 16; w -= 1) {
      const sx = w * 1.16, sy = w * 1.62;
      cols = Math.max(1, Math.floor((aw + w * 0.16) / sx));
      rows = Math.ceil(n / cols);
      if (rows * sy - w * 0.2 <= ah) break;
    }
    if (rows > 1) cols = Math.ceil(n / rows); // even rows: 5 + 5, not 9 + 1
    tagW = w;
    const sx = w * 1.16, sy = w * 1.62;
    const used = Math.min(cols, n);
    const x0 = padX + (aw - (used - 1) * sx) / 2;
    const top = padT + Math.max(0, (ah - (rows * sy - w * 0.2)) * 0.42);
    // bars
    while (bars.length < rows) { const b = document.createElement('div'); b.className = 'team__bar'; rail.insertBefore(b, rail.firstChild); bars.push(b); }
    while (bars.length > rows) bars.pop().remove();
    bars.forEach((b, r) => {
      const rowN = Math.min(cols, n - r * cols);
      b.style.top = `${top + r * sy - 2}px`;
      b.style.left = `${Math.max(14, x0 - w * 0.7)}px`;
      b.style.right = `${Math.max(14, W - (x0 + (rows > 1 ? used - 1 : rowN - 1) * sx) - w * 0.7)}px`;
    });
    tags.forEach((el, i) => {
      const r = Math.floor(i / cols), c = i % cols;
      el.style.setProperty('--w', `${w}px`);
      el.style.setProperty('--x', `${x0 + c * sx}px`);
      el.style.setProperty('--y', `${top + r * sy + w * 0.14}px`);
      el.classList.toggle('is-small', w < 40);
      el.classList.toggle('is-tiny', w < 24);
    });
    engrave();
  }

  function puff(el) {
    if (TE.reduce || !TE.snow || !TE.snow.cue) return;
    const now = performance.now();
    if (now - lastPuff < 140) return;
    lastPuff = now;
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    try { TE.snow.cue({ from: 'point', x: r.left + r.width / 2, y: r.top + r.height * 0.35, count: 4 }); } catch (e) { /* stage optional */ }
  }

  function setRail(n, animate) {
    if (packing) return;
    let added = null;
    while (tags.length < n) {
      const el = makeTag(tags.length);
      tags.push(el);
      added = el;
      if (animate && !TE.reduce) {
        el.classList.add('is-new');
        setTimeout(() => el.classList.remove('is-new'), 1600);
      }
    }
    while (tags.length > n) {
      const el = tags.pop();
      if (TE.reduce) { el.remove(); continue; }
      el.classList.add('is-gone');
      setTimeout(() => el.remove(), 360);
    }
    layout();
    if (added && animate) requestAnimationFrame(() => puff(added));
  }

  function engrave() {
    const org = orgInput.value.trim();
    tags.forEach((el, i) => { el.querySelector('.team__eng').textContent = i === 0 ? org : ''; });
    sum.textContent = '';
    const n = tags.length;
    if (org) {
      const b = document.createElement('b'); b.textContent = org;
      sum.append(b, ` — ${n} ${plural(n, TAG)}`);
    } else sum.textContent = `${n} ${plural(n, TAG)} в гардеробе`;
  }
  orgInput.addEventListener('input', engrave);

  function measure() {
    const r = rail.getBoundingClientRect();
    if (!r.width) return;
    W = r.width; H = r.height;
    layout();
  }
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(rail);
  else addEventListener('resize', measure);

  // envelope: tags slide off the rail into it
  const env = document.createElement('div');
  env.className = 'team__envelope';
  rail.appendChild(env);
  function pack() {
    if (TE.reduce || packing || !W) return;
    packing = true;
    env.classList.add('is-on');
    const ex = W / 2, ey = H - 58 - 46;
    const n = tags.length, gap = Math.min(22, 700 / n);
    tags.forEach((el, i) => {
      el.style.transitionDelay = `${Math.round(i * gap)}ms`;
      el.style.setProperty('--x', `${ex}px`);
      el.style.setProperty('--y', `${ey - tagW * 0.6}px`);
      el.classList.add('is-out');
    });
    const done = 700 + n * gap;
    setTimeout(() => env.classList.add('is-sealed'), done);
    setTimeout(() => {
      env.classList.remove('is-sealed', 'is-on');
      tags.forEach((el) => { el.classList.remove('is-out'); el.style.transitionDelay = ''; });
      packing = false;
      layout();
    }, done + 2200);
  }

  /* ---------- counter ---------- */
  let count = 0;
  function setCount(n, opts = {}) {
    n = clamp(Math.round(Number(n)) || MIN, MIN, MAX);
    const changed = n !== count;
    count = n;
    range.value = String(n);
    range.setAttribute('aria-valuetext', `${n} ${plural(n, GUEST)}`);
    num.textContent = String(n);
    unit.textContent = plural(n, GUEST);
    const p = (n - MIN) / (MAX - MIN);
    range.style.setProperty('--p', `${p * 100}%`);
    numBox.style.fontWeight = String(600 + Math.round(3 * Math.sqrt(p)) * 100); // loaded static weights: 600..900
    steps[0].setAttribute('aria-disabled', String(n <= MIN));
    steps[1].setAttribute('aria-disabled', String(n >= MAX));
    if (changed && opts.bump && !TE.reduce) {
      numBox.classList.remove('is-bump'); void numBox.offsetWidth; numBox.classList.add('is-bump');
    }
    if (changed || opts.init) setRail(n, !opts.init);
  }

  range.addEventListener('input', () => setCount(range.value));

  for (const btn of steps) {
    const d = Number(btn.dataset.teamStep);
    let timer = 0, viaPointer = false;
    const stop = () => { clearTimeout(timer); timer = 0; };
    const repeat = (delay) => {
      timer = setTimeout(() => { setCount(count + d, { bump: true }); if (count > MIN && count < MAX) repeat(Math.max(45, delay * 0.82)); }, delay);
    };
    btn.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      viaPointer = true;
      setCount(count + d, { bump: true });
      repeat(380);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => btn.addEventListener(ev, stop));
    btn.addEventListener('click', () => {
      if (viaPointer) { viaPointer = false; return; }
      setCount(count + d, { bump: true });
    });
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  measure();
  setCount(MIN, { init: true });

  /* ---------- form ---------- */
  const F = {
    venue: root.querySelector('#teamVenue'),
    org: orgInput,
    name: root.querySelector('#teamName'),
    phone: root.querySelector('#teamPhone'),
    email: root.querySelector('#teamEmail'),
    wish: root.querySelector('#teamWish'),
    consent: root.querySelector('#teamConsent'),
  };
  const digits = (s) => s.replace(/\D/g, '');
  const EX = '+7 900 000‑00‑00';
  const rules = {
    venue: (el) => el.value ? '' : 'Выберите площадку из списка — так мы поймём, куда вас ждать.',
    org: (el) => el.value.trim().length >= 2 ? '' : 'Напишите название организации.',
    name: (el) => el.value.trim().length >= 2 ? '' : 'Напишите, как к вам обращаться: имя и фамилию.',
    phone: (el) => {
      const v = el.value.trim();
      if (!v) return 'Укажите телефон, чтобы мы могли перезвонить.';
      if (/[^\d\s()+\-]/.test(v)) return 'В номере могут быть только цифры, пробелы, скобки, дефис и +.';
      const d = digits(v);
      if (d.length < 10) return `Не хватает цифр: сейчас ${d.length}, нужно 11. Например, ${EX}.`;
      if (d.length > 11) return `Лишние цифры: в номере должно быть 11. Например, ${EX}.`;
      return '';
    },
    email: (el) => {
      const v = el.value.trim();
      if (!v) return 'Укажите e-mail — на него придёт ответ.';
      if (!v.includes('@')) return 'В адресе не хватает @, например name@company.ru.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'Проверьте адрес после @: нужен домен с точкой, например company.ru.';
      return '';
    },
    consent: (el) => el.checked ? '' : 'Отметьте согласие — без него мы не можем принять заявку.',
  };
  const touched = new Set();
  function check(key) {
    const el = F[key];
    const msg = rules[key](el);
    const err = root.querySelector(`#${el.getAttribute('aria-describedby')}`);
    if (msg) { el.setAttribute('aria-invalid', 'true'); err.textContent = msg; err.hidden = false; }
    else { el.removeAttribute('aria-invalid'); err.textContent = ''; err.hidden = true; }
    return !msg;
  }
  for (const key of Object.keys(rules)) {
    const el = F[key];
    el.addEventListener('blur', () => { if (el.value || key === 'consent') { touched.add(key); check(key); } });
    el.addEventListener(key === 'venue' || key === 'consent' ? 'change' : 'input', () => {
      if (touched.has(key) || el.getAttribute('aria-invalid')) check(key);
    });
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let first = null;
    for (const key of Object.keys(rules)) { touched.add(key); if (!check(key) && !first) first = F[key]; }
    if (first) {
      status.classList.add('is-err');
      status.textContent = 'Заявка не отправлена: исправьте поля, отмеченные оранжевым.';
      first.focus();
      return;
    }
    const v = (el) => el.value.trim();
    const body = [
      `Площадка: ${F.venue.value}`,
      `Организация: ${v(F.org)}`,
      `Контактное лицо: ${v(F.name)}`,
      `Количество гостей: ${count}`,
      `Телефон: ${v(F.phone)}`,
      `E-mail: ${v(F.email)}`,
      `Пожелания: ${v(F.wish) || '—'}`,
      'Согласие на использование персональных данных: да',
    ].join('\r\n');
    const href = `mailto:${MAIL}?subject=${encodeURIComponent('Групповая заявка — Театральная Ёлка 2027')}&body=${encodeURIComponent(body)}`;
    // open the mail app inside the user's gesture, then play the cloakroom
    const a = document.createElement('a');
    a.href = href;
    a.click();
    status.classList.remove('is-err');
    status.textContent = `Номерки сданы: письмо с заявкой на ${count} ${plural(count, GUEST)} открылось в вашей почтовой программе. Проверьте его и нажмите «Отправить». Если окно не появилось, напишите на ${MAIL}.`;
    pack();
    const sub = form.querySelector('[type=submit]');
    if (sub && window.TEConfetti) { const r = sub.getBoundingClientRect(); window.TEConfetti(r.left + r.width / 2, r.top + r.height / 2); }
  });
})();

/* номерки sway when the cursor brushes past: each bauble is a little pendulum on its thread (spring + damping),
   pushed by the pointer's horizontal speed when it passes close; settles by itself. Fine pointers only, off for reduced motion. */
(() => {
  'use strict';
  const rail = document.querySelector('[data-team-rail]');
  if (!rail || matchMedia('(prefers-reduced-motion: reduce)').matches || !matchMedia('(pointer: fine)').matches) return;
  const st = new WeakMap();
  let raf = 0, px = null, py = 0, pvx = 0, pt = 0;
  const live = new Set();
  function tick() {
    raf = 0;
    for (const el of live) {
      const s = st.get(el);
      s.v += (-s.a * 0.06 - s.v * 0.085);            // spring back to rest, damped
      s.a += s.v;
      if (Math.abs(s.a) < 0.02 && Math.abs(s.v) < 0.02) { s.a = s.v = 0; live.delete(el); }
      el.style.rotate = s.a ? `${s.a.toFixed(2)}deg` : '';
    }
    if (live.size) raf = requestAnimationFrame(tick);
  }
  rail.addEventListener('pointermove', (e) => {
    const now = performance.now();
    if (px != null) { const dt = Math.max(8, now - pt); pvx = pvx * 0.5 + ((e.clientX - px) / dt) * 0.5; }
    px = e.clientX; py = e.clientY; pt = now;
    for (const tag of rail.querySelectorAll('.team__tag:not(.is-out):not(.is-gone)')) {
      const inner = tag.querySelector('.team__tag-in'); if (!inner) continue;
      const r = inner.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height * 0.6;
      const dx = e.clientX - cx, dy = e.clientY - cy, rad = Math.max(r.width, 30) * 0.9;
      const d = Math.hypot(dx, dy);
      if (d > rad) continue;
      let s = st.get(inner); if (!s) { s = { a: 0, v: 0 }; st.set(inner, s); }
      const k = 1 - d / rad;
      s.v += Math.max(-3, Math.min(3, -pvx * 2.2 * k));   // pushed the way the cursor moves (a rightward brush swings it right)
      live.add(inner);
    }
    if (live.size && !raf) raf = requestAnimationFrame(tick);
  });
  rail.addEventListener('pointerleave', () => { px = null; pvx = 0; });
})();
