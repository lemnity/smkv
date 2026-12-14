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
    ev.push({ id: `${S.year}-${i + 1}-${a}-${t}-${title.length}`, i, a, b, t, title, place: S.places[place] || '', svc: !!svc, s: at(i, a), e: at(i, b) })));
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
  /* ---------- likes / dislikes: one vote per event, kept on this device ----------
     a dislike opens a short «what was wrong» form under the event; the answer is kept here too */
  const VKEY = 'kofto-votes', FKEY = 'kofto-feedback';
  const load = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode: lives until reload */ } };
  const votes = load(VKEY), notes = load(FKEY);
  // KD.schedule.feedbackUrl — where to POST votes and answers (JSON); not set → they stay in this browser only
  const POST = S.feedbackUrl || '';
  const send = (body) => { if (POST) fetch(POST, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: true }).catch(() => {}); };
  const VOTE = [[1, 'Нравится'], [-1, 'Не понравилось']];
  const tip = (v, on) => (on ? 'Убрать оценку' : v > 0 ? 'Нравится' : 'Не понравилось');
  const WHY = ['Скучно', 'Сложно и непонятно', 'Слишком долго', 'Не моя тема', 'Плохо слышно или видно', 'Организация'];
  const THUMB = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M2 21h4V9H2v12Zm20-11a2 2 0 0 0-2-2h-6.3l1-4.6v-.3c0-.4-.2-.8-.4-1.1L13.2 1 6.6 7.6c-.4.3-.6.8-.6 1.4v10c0 1.1.9 2 2 2h9c.8 0 1.5-.5 1.8-1.2l3-7.1c.1-.2.2-.5.2-.7v-2Z"/></svg>';
  const vbtn = (x, v, l) => {
    const on = votes[x.id] === v;
    return `<button class="sched__vb sched__vb--${v > 0 ? 'up' : 'down'}" type="button" data-vote="${v}" aria-pressed="${on}" aria-label="${l}" data-tip="${tip(v, on)}">${THUMB}</button>`;
  };

  /* the form floats over the page: under the dislike button on wide screens, a bottom sheet on phones */
  let open = null; // { row, f, bg, btn }
  const phone = matchMedia('(max-width: 640px)');
  function closeForm(back) {
    if (!open) return;
    const { f, bg, btn } = open;
    open = null;
    f.classList.add('is-out'); bg.classList.add('is-out');
    setTimeout(() => { f.remove(); bg.remove(); }, K.reduce ? 0 : 280);
    if (back && btn.isConnected) btn.focus({ preventScroll: true });
  }
  function place() {
    if (!open || phone.matches) return;
    const { f, btn } = open;
    const r = btn.getBoundingClientRect(), w = f.offsetWidth;
    const left = Math.max(12, Math.min(innerWidth - w - 12, r.right - w + 6));
    f.style.left = left + scrollX + 'px';
    f.style.top = r.bottom + scrollY + 12 + 'px';
    f.style.setProperty('--ax', r.left + r.width / 2 - left + 'px');
  }
  function openForm(row) {
    closeForm();
    const id = row.dataset.id, was = notes[id] || { why: [], text: '' };
    const x = rows.find((q) => q.li === row).x;
    const btn = row.querySelector('.sched__vb--down');
    const bg = document.createElement('div');
    bg.className = 'sched__fb-bg';
    const f = document.createElement('form');
    f.className = 'sched__fb';
    f.setAttribute('role', 'dialog');
    f.setAttribute('aria-label', 'Что не понравилось');
    f.innerHTML =
      `<p class="sched__fb-ev">${x.a} · ${txt(x.title)}</p>` +
      `<p class="sched__fb-h">Что не понравилось?</p>` +
      `<div class="sched__fb-why" role="group" aria-label="Можно выбрать несколько">` +
        WHY.map((w) => `<button type="button" class="sched__fb-chip" aria-pressed="${was.why.includes(w)}">${w}</button>`).join('') + `</div>` +
      `<label class="sched__fb-l"><span>Расскажите подробнее — по желанию</span>` +
        `<textarea rows="2" maxlength="500" placeholder="Например: не хватило времени на вопросы">${K.esc(was.text)}</textarea></label>` +
      `<div class="sched__fb-go"><button type="submit" class="sched__fb-send">${POST ? 'Отправить' : 'Сохранить'}</button><button type="button" class="sched__fb-x" data-close>Отмена</button></div>` +
      `<button type="button" class="sched__fb-close" data-close aria-label="Закрыть">×</button>`;
    f.addEventListener('click', (e) => {
      const c = e.target.closest('.sched__fb-chip');
      if (c) c.setAttribute('aria-pressed', String(c.getAttribute('aria-pressed') !== 'true'));
      if (e.target.closest('[data-close]')) closeForm(true);
    });
    f.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); closeForm(true); } });
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const why = [...f.querySelectorAll('.sched__fb-chip[aria-pressed="true"]')].map((c) => c.textContent);
      const text = f.querySelector('textarea').value.trim();
      if (why.length || text) notes[id] = { why, text, at: new Date().toISOString() }; else delete notes[id];
      save(FKEY, notes);
      send({ type: 'feedback', id, why, text });
      f.innerHTML = `<p class="sched__fb-h sched__fb-ok" role="status">${POST ? 'Спасибо! Ответ отправлен организаторам.' : 'Спасибо! Ответ сохранён.'}</p>`;
      place();
      setTimeout(() => { if (open && open.f === f) closeForm(); }, 1700);
    });
    bg.addEventListener('click', () => closeForm(true));
    document.body.append(bg, f);
    open = { row, f, bg, btn };
    place();
    f.tabIndex = -1;
    f.focus({ preventScroll: true }); // the dialog itself takes focus; Tab goes on to the choices
    if (!phone.matches) {
      const fr = f.getBoundingClientRect();
      if (fr.bottom > innerHeight - 12) scrollBy({ top: fr.bottom - innerHeight + 24, behavior: K.reduce ? 'auto' : 'smooth' });
    }
  }
  addEventListener('resize', place);
  document.addEventListener('pointerdown', (e) => {
    if (open && !open.f.contains(e.target) && !e.target.closest('.sched__vb')) closeForm();
  });

  list.addEventListener('click', (e) => {
    const b = e.target.closest('[data-vote]');
    if (!b) return;
    const row = b.closest('.sched__row'), id = row.dataset.id, v = +b.dataset.vote;
    votes[id] = votes[id] === v ? 0 : v;
    if (!votes[id]) delete votes[id];
    if (votes[id] !== -1) { delete notes[id]; save(FKEY, notes); if (open && open.row === row) closeForm(); }
    save(VKEY, votes);
    send({ type: 'vote', id, vote: votes[id] || 0 });
    b.parentNode.querySelectorAll('[data-vote]').forEach((o) => {
      const on = votes[id] === +o.dataset.vote;
      o.setAttribute('aria-pressed', String(on));
      o.dataset.tip = tip(+o.dataset.vote, on);
      if (on && o === b && !K.reduce) { o.classList.remove('is-pop'); void o.offsetWidth; o.classList.add('is-pop'); }
    });
    if (votes[id] === -1) openForm(row);
  });

  function draw() {
    closeForm(); // the rows it points at are about to be rebuilt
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
        `<span class="sched__left"><span class="sched__vote" role="group" aria-label="Оценка события">` +
          VOTE.map(([v, l]) => vbtn(x, v, l)).join('') +
        `</span><span class="sched__st" data-st></span><span class="sched__tm" data-left></span></span>`;
      li.dataset.id = x.id;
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
  /* roulette: every digit is a reel with 9…0 repeated; a change rolls it forward (down the strip), the first show spins it */
  const LAPS = 4, STRIP = Array.from({ length: LAPS * 10 }, (_, i) => 9 - (i % 10)).map((d) => `<span>${d}</span>`).join('');
  function reel(el) {
    const r = document.createElement('span');
    r.className = 'rl';
    r.innerHTML = `<span class="rl__s">${STRIP}</span>`;
    const s = r.firstChild;
    r._pos = 0;
    s.addEventListener('transitionend', () => { // back to the first lap, unseen
      if (r._pos >= 10) { r._pos = r._pos % 10; s.style.transition = 'none'; s.style.transform = `translateY(${-r._pos}em)`; void s.offsetWidth; s.style.transition = ''; }
      r.classList.remove('is-spin');
    });
    el.append(r);
    return r;
  }
  function roll(r, c, spin, k) {
    const want = 9 - c;
    let to = want + 10 * Math.floor(r._pos / 10);
    if (to < r._pos) to += 10;
    if (spin) to = want + 10 * (LAPS - 1);
    if (to === r._pos) return;
    r._pos = to;
    const s = r.firstChild;
    if (K.reduce) { s.style.transition = 'none'; r._pos = want; }
    else if (spin) { r.classList.add('is-spin'); s.style.transitionDuration = 1.4 + k * .18 + 's'; void s.offsetWidth; } // a new reel needs a first frame at 0 to roll from
    else s.style.transitionDuration = '';
    s.style.transform = `translateY(${-r._pos}em)`;
  }
  let k0 = 0, spun = false; // the reels spin up the first time the clock is seen
  function setNum(u, v) {
    const s = u === 'd' ? String(v).padStart(v > 99 ? 3 : 2, '0') : pad(v);
    const el = nums[u];
    units[u].textContent = plural(v, UNIT[u]);
    if (el.dataset.v === s) return;
    const fresh = !el._reels || el._reels.length !== s.length;
    if (fresh) { el.textContent = ''; el._reels = [...s].map(() => reel(el)); el.setAttribute('aria-hidden', 'true'); }
    el.dataset.v = s;
    [...s].forEach((c, i) => roll(el._reels[i], +c, fresh && spun, fresh ? k0++ : 0));
  }
  const split = (ms) => { const t = Math.max(0, Math.floor(ms / 1000)); return { d: Math.floor(t / 86400), h: Math.floor(t / 3600) % 24, m: Math.floor(t / 60) % 60, s: t % 60 }; };
  const hms = (ms) => { const p = split(ms); return (p.d ? `${p.d} д ` : '') + `${pad(p.h)}:${pad(p.m)}:${pad(p.s)}`; };
  const when = (x) => { const d = dayDate(x.i); return `${WDF[d.getUTCDay()]}, ${d.getUTCDate()} ${MON[d.getUTCMonth()]}, ${x.a}`; };
  const tag = (s, line) => `<span class="sched__now${line ? ' sched__now--line' : ''}">${s}</span> `;

  let phase = '', autoDay = true;
  const setTitle = (s) => { // only when it changes, so a decoding heading is not reset every second
    if (title.dataset.t === s) return;
    const first = !title.dataset.t;
    title.dataset.t = s; title.textContent = s;
    if (!first && K.scramble) K.scramble(title);
  };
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
      setTitle('Форум сейчас');
      const html = (demo ? tag('Пример', 1) : '') + (cur ? tag('Сейчас') + txt(cur.title) + '. ' : '') +
        (next ? tag('Далее', 1) + txt(next.title) + ' — ' + txt(when(next)) : 'Последний час форума');
      if (target.dataset.h !== html) { target.innerHTML = html; target.dataset.h = html; }
    } else {
      goal = ph === 'before' ? first : t;
      if (ph !== phase || force) {
        setTitle(ph === 'before' ? 'До VII форума' : 'Форум прошёл');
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
  K.visible(root, (v) => {
    seen = v;
    if (v && !spun) { spun = true; k0 = 0; Object.values(nums).forEach((el) => { el._reels = null; el.dataset.v = ''; }); }
    run(v && !document.hidden);
  }, '200px');
  document.addEventListener('visibilitychange', () => run(seen && !document.hidden));
})();
