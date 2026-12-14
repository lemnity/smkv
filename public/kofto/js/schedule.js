/* schedule — the V forum's hour-by-hour programme (2025) laid onto the VII forum, shown as a timer.
   Automation:
   · KD.forum.start set (dates announced) → the week starts there;
     otherwise → the same weekday of the same week of April as in 2025 (V forum: 2nd Monday of April → 12 April 2027).
   · before the forum the clock counts down to its first hour; during it, to the next session, and the current row fills up;
     afterwards it stops at zero. Every row has its own countdown.
   · ?now=2027-04-14T10:05 (Tyumen time) pretends it is that moment — to check the automation. */
(() => {
  'use strict';
  const K = window.K, KD = window.KD;
  const root = document.getElementById('schedule');
  if (!K || !KD || !KD.schedule || !root) return;

  const S = KD.schedule, F = KD.forum;
  const DAY = 864e5;
  const MON = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const WD = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
  const WDF = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
  const ORD = ['первый', 'второй', 'третий', 'четвёртый', 'пятый'];
  const TRACK = { y: 'КОФТО_Ю', k: 'КОФТО' };
  const pad = (n) => String(n).padStart(2, '0');
  const txt = (s) => K.nb(K.esc(s));
  const ymd = (s) => { const [y, m, d] = s.split('-').map(Number); return { y, m: m - 1, d }; };

  /* ---------- where the week goes ---------- */
  const past = ymd(S.start);
  const pastWd = new Date(Date.UTC(past.y, past.m, past.d)).getUTCDay();
  const nth = Math.ceil(past.d / 7); // 14 April 2025 → 2nd Monday
  const official = !!F.start;
  let start;
  if (official) start = ymd(F.start);
  else {
    const first = new Date(Date.UTC(F.year, past.m, 1)).getUTCDay();
    start = { y: F.year, m: past.m, d: 1 + ((pastWd - first + 7) % 7) + (nth - 1) * 7 };
  }
  const dayDate = (i) => new Date(Date.UTC(start.y, start.m, start.d + i));
  const at = (i, hm) => { const [h, m] = hm.split(':').map(Number); return Date.UTC(start.y, start.m, start.d + i, h - S.utc, m); };
  const nDays = S.days.length;
  const dEnd = dayDate(nDays - 1);
  const span = start.m === dEnd.getUTCMonth()
    ? `${start.d}–${dEnd.getUTCDate()} ${MON[start.m]} ${start.y}`
    : `${start.d} ${MON[start.m]} – ${dEnd.getUTCDate()} ${MON[dEnd.getUTCMonth()]} ${start.y}`;
  const pastEnd = new Date(Date.UTC(past.y, past.m, past.d + nDays - 1)).getUTCDate();

  const ev = [];
  S.days.forEach((rows, i) => rows.forEach(([a, b, t, title, place, svc]) =>
    ev.push({ i, a, b, t, title, place: S.places[place] || '', svc: !!svc, s: at(i, a), e: at(i, b) })));
  const prog = ev.filter((x) => !x.svc).sort((p, q) => p.s - q.s);
  const first = Math.min(...ev.map((x) => x.s)), last = Math.max(...ev.map((x) => x.e));

  /* ---------- clock: real time, or ?now= ---------- */
  let shift = 0;
  const q = new URLSearchParams(location.search).get('now');
  if (q) {
    const iso = /[zZ]|[+-]\d\d:?\d\d$/.test(q) ? q : q + (q.length <= 10 ? 'T00:00' : '') + `+${pad(S.utc)}:00`;
    const t = Date.parse(iso);
    if (!Number.isNaN(t)) shift = t - Date.now();
  }
  // showcase: with no ?now, S.demo pretends the forum is on (e.g. day 1, mid-afternoon) so the states are visible; null → real time
  if (!q && S.demo) shift = at(S.demo.day, S.demo.at) - Date.now();
  const demo = !q && !!S.demo;
  const now = () => Date.now() + shift;

  /* ---------- static copy ---------- */
  const $ = (s) => root.querySelector(s);
  const lead = $('[data-lead]'), title = $('[data-title]'), target = $('[data-target]'), clock = $('[data-clock]');
  lead.innerHTML = official
    ? txt(`Даты VII форума: ${span}. Пока не вышла новая программа, внутри — расписание V форума час в час.`)
    : txt(`Расписание V форума (${past.d}–${pastEnd} ${MON[past.m]} ${past.y}) разложено на ${F.year} год: тот же ${ORD[nth - 1]} ${WDF[pastWd]} ${MON[past.m]}. Это ориентир — когда даты объявят, таймер перейдёт на них сам.`);

  /* ---------- day tabs, track filter, meals toggle ---------- */
  const daysEl = $('[data-days]'), fltEl = $('[data-flt]'), svcBtn = $('[data-svc]'), list = $('[data-list]');
  let day = 0, track = 'all', svc = false;
  const tabs = S.days.map((_, i) => {
    const d = dayDate(i);
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'sched__day';
    b.innerHTML = `<span class="sched__dn">${pad(i + 1)}</span><span class="sched__dd">${WD[d.getUTCDay()]} · ${d.getUTCDate()} ${MON[d.getUTCMonth()].slice(0, 3)}</span>`;
    b.setAttribute('aria-label', `День ${i + 1}, ${WDF[d.getUTCDay()]}, ${d.getUTCDate()} ${MON[d.getUTCMonth()]}`);
    b.addEventListener('click', () => { day = i; draw(); });
    daysEl.append(b);
    return b;
  });
  const flts = [['all', 'Все'], ['y', TRACK.y], ['k', TRACK.k]].map(([id, label]) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'sched__chip'; b.textContent = label;
    b.addEventListener('click', () => { track = id; draw(); });
    fltEl.append(b);
    return [id, b];
  });
  svcBtn.addEventListener('click', () => { svc = !svc; draw(); });

  const shown = (x) => (track === 'all' || x.t === track) && (svc || !x.svc);
  let rows = [];
  function draw() {
    const has = S.days.map((_, i) => ev.some((x) => x.i === i && shown(x)));
    if (!has[day]) day = Math.max(0, has.indexOf(true));
    tabs.forEach((b, i) => { b.setAttribute('aria-pressed', String(i === day)); b.disabled = !has[i]; });
    flts.forEach(([id, b]) => b.setAttribute('aria-pressed', String(id === track)));
    svcBtn.setAttribute('aria-pressed', String(svc));
    list.textContent = '';
    rows = ev.filter((x) => x.i === day && shown(x)).map((x, k) => {
      const li = document.createElement('li');
      li.className = 'sched__row' + (x.svc ? ' is-svc' : '');
      li.style.setProperty('--k', k);
      li.innerHTML =
        `<span class="sched__time">${x.a}<i>–${x.b}</i></span>` +
        `<span class="sched__what"><span class="sched__title">${txt(x.title)}</span>${x.place ? `<span class="sched__place">${txt(x.place)}</span>` : ''}</span>` +
        `<span class="sched__tag">${TRACK[x.t]}</span>` +
        `<span class="sched__left"><span class="sched__st" data-st></span><span class="sched__tm" data-left></span></span>`;
      list.append(li);
      return { x, li, left: li.querySelector('[data-left]'), stEl: li.querySelector('[data-st]'), st: '' };
    });
    if (!K.reduce) { list.classList.remove('is-in'); void list.offsetWidth; list.classList.add('is-in'); }
    tick(true);
  }

  /* ---------- the clock ---------- */
  const nums = {}, units = {};
  ['d', 'h', 'm', 's'].forEach((u) => { nums[u] = $(`[data-u="${u}"]`); units[u] = $(`[data-ul="${u}"]`); });
  const plural = (n, f) => f[(n % 10 === 1 && n % 100 !== 11) ? 0 : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) ? 1 : 2];
  const UNIT = { d: ['день', 'дня', 'дней'], h: ['час', 'часа', 'часов'], m: ['минута', 'минуты', 'минут'], s: ['секунда', 'секунды', 'секунд'] };
  function setNum(u, v) {
    const s = u === 'd' ? String(v).padStart(v > 99 ? 3 : 2, '0') : pad(v);
    const el = nums[u];
    units[u].textContent = plural(v, UNIT[u]);
    if (el.dataset.v === s) return;
    const old = el.dataset.v || '';
    el.dataset.v = s;
    el.textContent = '';
    [...s].forEach((c, i) => {
      const sp = document.createElement('span');
      sp.textContent = c;
      if (!K.reduce && old && old.length === s.length && old[i] !== c) sp.className = 'is-new';
      el.append(sp);
    });
  }
  const split = (ms) => { const t = Math.max(0, Math.floor(ms / 1000)); return { d: Math.floor(t / 86400), h: Math.floor(t / 3600) % 24, m: Math.floor(t / 60) % 60, s: t % 60 }; };
  const hms = (ms) => { const p = split(ms); return (p.d ? `${p.d} д ` : '') + `${pad(p.h)}:${pad(p.m)}:${pad(p.s)}`; };
  const when = (x) => { const d = dayDate(x.i); return `${WDF[d.getUTCDay()]}, ${d.getUTCDate()} ${MON[d.getUTCMonth()]}, ${x.a}`; };
  const tag = (s, line) => `<span class="sched__now${line ? ' sched__now--line' : ''}">${s}</span> `;

  let phase = '', autoDay = true;
  function tick(force) {
    const t = now();
    let goal;
    const ph = t < first ? 'before' : t < last ? 'live' : 'after';

    if (ph === 'live') {
      if (autoDay) { // open on today's day once
        autoDay = false;
        const di = Math.min(nDays - 1, Math.max(0, Math.floor((t - at(0, '00:00')) / DAY)));
        if (di !== day) { day = di; draw(); return; }
      }
      const cur = prog.filter((x) => x.s <= t && t < x.e).pop();
      const next = prog.find((x) => x.s > t);
      goal = next ? next.s : last;
      title.textContent = 'Форум сейчас';
      const html = (demo ? tag('Пример', 1) : '') + (cur ? tag('Сейчас') + txt(cur.title) + '. ' : '') +
        (next ? tag('Далее', 1) + txt(next.title) + ' — ' + txt(when(next)) : 'Последний час форума');
      if (target.dataset.h !== html) { target.innerHTML = html; target.dataset.h = html; }
    } else {
      goal = ph === 'before' ? first : t;
      if (ph !== phase || force) {
        title.textContent = ph === 'before' ? 'До VII форума' : 'Форум прошёл';
        target.innerHTML = ph === 'before'
          ? tag(official ? 'Даты объявлены' : 'Ориентир', 1) + txt(`${span} · ${F.city} · первый час — ${when(ev.find((x) => x.s === first))}`)
          : tag(txt(span), 1) + 'Спасибо всем, кто был с нами. Следите за новостями о следующем форуме.';
        target.dataset.h = '';
      }
    }
    phase = ph;
    const p = split(goal - t);
    ['d', 'h', 'm', 's'].forEach((u) => setNum(u, p[u]));
    clock.setAttribute('aria-label', `${p.d} ${plural(p.d, UNIT.d)}, ${p.h} ${plural(p.h, UNIT.h)}, ${p.m} ${plural(p.m, UNIT.m)}`);

    rows.forEach((r) => {
      const { x } = r;
      let st, label, f = 0;
      if (t >= x.e) { st = 'past'; label = ''; }
      else if (t >= x.s) { st = 'now'; f = (t - x.s) / (x.e - x.s); label = 'ещё ' + hms(x.e - t).replace(/^00:/, ''); }
      else { st = 'soon'; label = 'через ' + hms(x.s - t); }
      if (st !== r.st) {
        r.li.classList.toggle('is-past', st === 'past'); r.li.classList.toggle('is-now', st === 'now'); r.st = st;
        r.stEl.textContent = st === 'past' ? '✓ Завершено' : st === 'now' ? 'Сейчас идёт' : '';
      }
      r.li.style.setProperty('--p', f.toFixed(4));
      r.left.textContent = label;
    });
  }

  draw();
  let timer = 0, seen = false;
  const run = (on) => { clearInterval(timer); timer = 0; if (on) { tick(); timer = setInterval(tick, 1000); } };
  K.visible(root, (v) => { seen = v; run(v && !document.hidden); }, '200px');
  document.addEventListener('visibilitychange', () => run(seen && !document.hidden));
})();
