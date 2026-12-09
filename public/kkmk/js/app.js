(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches;

  /* Page-load sequence */
  // two frames: the start state must be painted once, or the entrance has nothing to animate from
  const ready = () => requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add('is-ready')));
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(ready);
  setTimeout(ready, 1200);

  /* Header: solid background after scroll, burger drawer */
  const top = document.getElementById('top');
  const burger = top.querySelector('.burger');
  const drawer = document.getElementById('drawer');
  const onScroll = () => top.classList.toggle('is-stuck', scrollY > 24 || !drawer.hidden);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const setDrawer = open => {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    drawer.hidden = !open;
    onScroll();
  };
  burger.addEventListener('click', () => setDrawer(drawer.hidden));
  drawer.addEventListener('click', e => { if (e.target.closest('a')) setDrawer(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !drawer.hidden) { setDrawer(false); burger.focus(); } });
  matchMedia('(min-width: 901px)').addEventListener('change', e => { if (e.matches) setDrawer(false); });

  /* Hero ribbon: tilted columns of app screens that slide like tape as the page scrolls */
  const hero = document.querySelector('.hero');
  const ribbon = document.getElementById('ribbon');
  if (ribbon) {
    const src = document.querySelector('.app .phone__screen');
    const screens = [];
    const titles = { 's-feed': 'Лента', 's-partners': 'Партнёры', 's-card': 'Моя карта', 's-events': 'События' };
    const makePhone = (panel, title, tabFor) => {
      const phone = document.createElement('div');
      phone.className = 'phone phone--white';
      phone.innerHTML = '<span class="phone__island"></span>';
      const screen = document.createElement('div');
      screen.className = 'phone__screen';
      if (title) {
        const top = src.querySelector('.scr__top').cloneNode(true);
        top.querySelector('.scr__title').removeAttribute('id');
        top.querySelector('.scr__title').textContent = title;
        screen.appendChild(top);
      }
      const p = panel.cloneNode(true);
      p.hidden = false;
      ['id', 'role', 'aria-labelledby', 'tabindex'].forEach(at => p.removeAttribute(at));
      p.classList.add('scr--static');
      if (!title) p.classList.add('scr--full');
      screen.appendChild(p);
      const bar = src.querySelector('.tabbar').cloneNode(true);
      bar.querySelectorAll('span').forEach(sp => sp.classList.toggle('is-on', sp.dataset.for === tabFor));
      screen.appendChild(bar);
      phone.appendChild(screen);
      return phone;
    };
    if (src) {
      src.querySelectorAll('.scr').forEach(panel => screens.push(() => makePhone(panel, titles[panel.id], panel.id)));
      const tpl = id => document.getElementById(id).content.firstElementChild;
      screens.push(() => makePhone(tpl('tpl-code'), '', ''));
      screens.push(() => makePhone(tpl('tpl-partner'), '', 's-partners'));
      // feed, partners, card, events, code, partner: a different order in every column
      const orders = [[0, 4, 2, 5, 3, 1], [3, 1, 5, 0, 2, 4], [5, 3, 1, 4, 0, 2]];
      ribbon.querySelectorAll('.ribbon__col').forEach((col, c) => {
        for (let rep = 0; rep < 3; rep++) orders[c].forEach(i => col.appendChild(screens[i]()));
      });
    }

    // autoscale: the phone wall is sized to the ribbon's height, so it fills any screen the same way
    const fit = () => ribbon.style.setProperty('--rs', (ribbon.offsetHeight / (innerWidth <= 900 ? 1000 : 1250)).toFixed(3));
    fit();
    addEventListener('resize', fit);

    // the columns roll on their own like tape; page scroll adds to the run. Each column holds its screens three
    // times, so the offset wraps over one set while the middle set always covers the window: the tape never ends.
    const cols = [...ribbon.querySelectorAll('.ribbon__col')];
    if (!reduce) {
      let t = 0, last = performance.now(), held = false;
      ribbon.addEventListener('pointerenter', () => { held = true; });
      ribbon.addEventListener('pointerleave', () => { held = false; });
      const tick = now => {
        const dt = Math.min(now - last, 64); last = now;
        if (!held && !document.hidden) t += dt * 0.03;
        const y = Math.min(scrollY, hero.offsetHeight * 1.5);
        cols.forEach(col => {
          const period = (col.scrollHeight + parseFloat(getComputedStyle(col).rowGap)) / 3;
          const v = (t + y) * +col.dataset.speed + period * (+col.dataset.phase || 0);
          const off = -(((v % period) + period) % period);
          col.style.transform = `translate3d(0, ${off.toFixed(1)}px, 0)`;
        });
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }

  /* Reveals: blocks sharpen into place once */
  const revealEls = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !reduce) {
    const rio = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('is-in'); rio.unobserve(en.target); }
    }), { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
    revealEls.forEach(el => rio.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('is-in'));
  }

  /* App showcase: tabs drive the phone screen, auto-advancing until the visitor takes over */
  const feat = document.getElementById('feat');
  if (feat) {
    const tabs = [...feat.querySelectorAll('[role="tab"]')];
    const tabbar = document.querySelectorAll('.tabbar [data-for]');
    const title = document.getElementById('scr-title');
    let current = 0, auto = !reduce;
    const select = (i, focus) => {
      current = (i + tabs.length) % tabs.length;
      tabs.forEach((t, k) => {
        const on = k === current;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
      });
      const id = tabs[current].getAttribute('aria-controls');
      tabbar.forEach(b => b.classList.toggle('is-on', b.dataset.for === id));
      title.textContent = tabs[current].querySelector('.feat__name').textContent;
      feat.dispatchEvent(new CustomEvent('featchange', { detail: id }));
      if (focus) tabs[current].focus();
    };
    let inView = false;
    const stopAuto = () => { auto = false; feat.classList.remove('is-auto'); };

    tabs.forEach((t, i) => t.addEventListener('click', () => { stopAuto(); select(i); }));
    // ripple starts where the card was pressed
    tabs.forEach(t => t.addEventListener('pointerdown', e => {
      const r = t.getBoundingClientRect();
      t.style.setProperty('--px', `${e.clientX - r.left}px`);
      t.style.setProperty('--py', `${e.clientY - r.top}px`);
      t.classList.remove('is-press'); void t.offsetWidth; t.classList.add('is-press');
    }));
    tabs.forEach(t => t.addEventListener('animationend', e => { if (e.animationName === 'featRipple') t.classList.remove('is-press'); }));
    feat.addEventListener('keydown', e => {
      const map = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
      if (e.key in map) { e.preventDefault(); stopAuto(); select(current + map[e.key], true); }
      else if (e.key === 'Home') { e.preventDefault(); stopAuto(); select(0, true); }
      else if (e.key === 'End') { e.preventDefault(); stopAuto(); select(tabs.length - 1, true); }
    });
    if (auto) {
      // the progress bar's animationend advances to the next tab; it only runs while the block is on screen
      feat.addEventListener('animationend', e => {
        if (auto && e.animationName === 'featbar') select(current + 1);
      });
      const pause = on => feat.classList.toggle('is-paused', on);
      const showcase = feat.closest('.app');
      showcase.addEventListener('pointerenter', () => pause(true));
      showcase.addEventListener('pointerleave', () => pause(false));
      feat.addEventListener('focusin', () => pause(true));
      feat.addEventListener('focusout', () => pause(false));
      new IntersectionObserver(([en]) => {
        inView = en.isIntersecting;
        if (!auto) return;
        feat.classList.toggle('is-auto', en.isIntersecting);
      }, { threshold: 0.35 }).observe(showcase);
    }
  }

  /* Orbit: the club's partner categories circle the one app; data flows from them into the phone */
  const stage = document.getElementById('stage-orbit');
  if (stage) {
    const device = stage.parentElement;
    const net = document.getElementById('net');
    const ctx = net.getContext('2d');
    const S = 680, C = S / 2, R1 = C * 0.6, R2 = C * 0.86;
    const nodeEls = [...document.querySelectorAll('#orbit-nodes .node')];
    const phone = stage.querySelector('.phone');
    const nodes = nodeEls.map((el, i) => {
      const a = +el.dataset.angle * Math.PI / 180;
      const n = { el, bx: C + Math.cos(a) * R2, by: C - Math.sin(a) * R2, x: 0, y: 0, ph: i * 1.7, tabs: el.dataset.tabs.split(' ') };
      el.style.setProperty('--x', `${n.bx}px`); el.style.setProperty('--y', `${n.by}px`);
      el.style.setProperty('--fx', `${C - n.bx}px`); el.style.setProperty('--fy', `${C - n.by}px`);
      el.style.setProperty('--i', i);
      return n;
    });

    // the stage is drawn at 680px and zoomed to fit its column
    const fit = () => stage.style.setProperty('--z', Math.min(device.clientWidth / S, 1).toFixed(4));
    fit(); new ResizeObserver(fit).observe(device);
    const dpr = Math.min(devicePixelRatio || 1, 2) * 1.5;
    net.width = S * dpr; net.height = S * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let active = 's-feed', feedIdx = 0, feedT = 0, pulses = [], scan = -1, draw0 = 0, running = false, last = 0, spawnT = 0;
    const isOn = n => active === 's-feed' ? n === nodes[feedIdx] : active === 's-card' ? false : n.tabs.includes(active);
    const setActive = id => {
      active = id; pulses = []; spawnT = 0;
      if (id === 's-card') scan = 0;
      stage.dataset.mode = id;
      nodes.forEach(n => n.el.classList.toggle('is-on', isOn(n)));
      if (!running) frame(performance.now());
    };
    const flash = () => { phone.classList.remove('is-hit'); void phone.offsetWidth; phone.classList.add('is-hit'); };

    const frame = time => {
      const dt = Math.min((time - last) / 1000, 0.05) || 0; last = time;
      const k = time / 1000;
      if (running && draw0 < 1) draw0 = Math.min(1, draw0 + dt / 0.9);
      if (!running && reduce) draw0 = 1;
      ctx.clearRect(0, 0, S, S);
      // rings
      ctx.setLineDash([]); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(201,164,106,.35)';
      [R1, R2].forEach(r => { ctx.beginPath(); ctx.arc(C, C, r, 0, Math.PI * 2); ctx.stroke(); });
      // nodes drift a little, lines run from each to the phone
      const dim = active === 's-card';
      nodes.forEach(n => {
        n.x = n.bx + (reduce ? 0 : Math.sin(k * 0.6 + n.ph) * 3);
        n.y = n.by + (reduce ? 0 : Math.cos(k * 0.5 + n.ph) * 3);
        if (!reduce) n.el.style.translate = `${(n.x - n.bx).toFixed(1)}px ${(n.y - n.by).toFixed(1)}px`;
        const on = isOn(n);
        const ex = n.x + (C - n.x) * draw0, ey = n.y + (C - n.y) * draw0;
        ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(ex, ey);
        if (on) { ctx.setLineDash([]); ctx.strokeStyle = 'rgba(179,60,23,.85)'; ctx.lineWidth = 1.5; }
        else { ctx.setLineDash([4, 6]); ctx.strokeStyle = dim ? 'rgba(43,30,23,.06)' : 'rgba(43,30,23,.14)'; ctx.lineWidth = 1; }
        ctx.stroke();
      });
      ctx.setLineDash([]);
      if (running && draw0 >= 1) {
        // feed: one category at a time sends an update
        if (active === 's-feed' && (feedT += dt) > 1.6) {
          feedT = 0; feedIdx = (feedIdx + 1) % nodes.length;
          nodes.forEach(n => n.el.classList.toggle('is-on', isOn(n)));
        }
        if (active !== 's-card' && (spawnT -= dt) <= 0) {
          const pool = nodes.filter(isOn);
          if (pool.length) pulses.push({ n: pool[Math.floor(Math.random() * pool.length)], t: 0 });
          spawnT = active === 's-feed' ? 0.5 : active === 's-partners' ? 0.22 : 0.45;
        }
        pulses = pulses.filter(p => { p.t += dt / 1.4; if (p.t >= 1) { flash(); return false; } return true; });
        if (active === 's-card') { scan += dt / 2.2; if (scan > 1) scan = 0; }
      }
      pulses.forEach(p => {
        const e = p.t * p.t * (3 - 2 * p.t);
        const x = p.n.x + (C - p.n.x) * e, y = p.n.y + (C - p.n.y) * e;
        const g = ctx.createRadialGradient(x, y, 0, x, y, 16);
        g.addColorStop(0, 'rgba(179,60,23,.55)'); g.addColorStop(1, 'rgba(179,60,23,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#EFE6D8'; ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill();
      });
      if (active === 's-card' && scan >= 0) {
        // the card is read: a ring opens out from the phone
        const r = 150 + scan * (R2 - 150);
        ctx.strokeStyle = `rgba(179,60,23,${(0.6 * (1 - scan)).toFixed(3)})`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(C, C, r, 0, Math.PI * 2); ctx.stroke();
      }
      if (running) requestAnimationFrame(frame);
    };

    feat && feat.addEventListener('featchange', e => setActive(e.detail));
    if (reduce || !('IntersectionObserver' in window)) {
      stage.classList.add('is-out'); draw0 = 1; setActive('s-feed');
    } else {
      setActive('s-feed');
      new IntersectionObserver(([en]) => {
        if (en.isIntersecting) stage.classList.add('is-out'); // nodes fly out once
        const was = running; running = en.isIntersecting;
        if (running && !was) { last = performance.now(); requestAnimationFrame(frame); }
      }, { threshold: 0.25 }).observe(stage);
    }
  }

  /* Plans: the price list and the form stay in sync */
  const PLANS = {
    individual: { price: '110 000 ₽', family: false },
    family: { price: '130 000 ₽', family: true },
    upgrade: { price: '75 000 ₽', family: true },
    extra: { price: '70 000 ₽', family: true },
  };
  const order = document.getElementById('order');
  const total = document.getElementById('total');
  const person2 = document.getElementById('person2');
  const planName = document.getElementById('plan-name');
  const plans = document.querySelector('.plans');
  let closeTimer = 0;

  const setPlan = plan => {
    const p = PLANS[plan];
    const radio = plans.querySelector(`input[value="${plan}"]`);
    radio.checked = true;
    total.textContent = p.price;
    planName.textContent = radio.closest('.plan').querySelector('.plan__name').textContent;
    clearTimeout(closeTimer);
    if (p.family) {
      person2.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => person2.classList.add('is-open')));
    } else {
      person2.classList.remove('is-open');
      closeTimer = setTimeout(() => { person2.hidden = true; }, reduce ? 0 : 500);
    }
    person2.querySelectorAll('[data-family]').forEach(i => { i.required = p.family; });
  };
  plans.addEventListener('change', e => { if (e.target.name === 'plan') setPlan(e.target.value); });
  setPlan('individual');

  /* Forms: client-side check only (concept, nothing is sent) */
  const phoneOk = v => v.replace(/\D/g, '').length >= 11;
  const validate = form => {
    let first = null;
    form.querySelectorAll('input').forEach(i => {
      if (i.type === 'radio') return;
      let bad = false;
      if (i.type === 'checkbox') bad = i.required && !i.checked;
      else if (i.required) {
        bad = !i.value.trim()
          || (i.type === 'tel' && !phoneOk(i.value))
          || (i.type === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(i.value.trim()))
          || (i.name === 'code' && i.value.replace(/[^0-9a-zа-я]/gi, '').length < 6);
      }
      if (i.type === 'checkbox') i.closest('.check')?.toggleAttribute('data-invalid', bad);
      else i.setAttribute('aria-invalid', String(bad));
      if (bad && !first) first = i;
    });
    return first;
  };
  document.querySelectorAll('#order, #act-form, #corp-form').forEach(form => {
    const msg = form.querySelector('.form__msg');
    form.addEventListener('submit', e => {
      e.preventDefault();
      const bad = validate(form);
      msg.classList.remove('is-ok', 'is-err');
      if (bad) {
        msg.classList.add('is-err');
        msg.textContent = bad.type === 'checkbox' ? 'Отметьте согласие на обработку данных.'
          : bad.type === 'tel' ? 'Введите телефон полностью, 11 цифр.'
          : bad.type === 'email' ? 'Проверьте адрес почты.'
          : bad.name === 'code' ? 'Введите код с лицевой стороны карты.'
          : 'Заполните отмеченные поля.';
        bad.focus();
        return;
      }
      msg.classList.add('is-ok');
      msg.textContent = form.id === 'order'
        ? 'Заявка принята. Менеджер позвонит, чтобы подтвердить оплату. В концепте данные не отправляются.'
        : form.id === 'corp-form'
        ? 'Заявка отправлена. Менеджер свяжется, чтобы обсудить пакет. В концепте данные не отправляются.'
        : 'Карта активирована. Войдите в приложение по этому номеру телефона. В концепте данные не отправляются.';
    });
    form.addEventListener('input', e => {
      if (e.target.getAttribute('aria-invalid') === 'true') e.target.setAttribute('aria-invalid', 'false');
      if (e.target.type === 'checkbox') e.target.closest('.check')?.removeAttribute('data-invalid');
    });
  });


  /* Activation: a live card that fills in as the visitor types */
  const actForm = document.getElementById('act-form');
  const acard = document.getElementById('acard');
  if (actForm && acard) {
    const slot = n => acard.querySelector(`[data-slot="${n}"]`);
    const prev = {};
    const paint = (name, text, placeholder) => {
      const el = slot(name), was = prev[name] || '';
      el.textContent = '';
      const full = text || '';
      const shown = Math.max(full.length, placeholder.length);
      for (let i = 0; i < shown; i++) {
        const sp = document.createElement('span');
        sp.className = 'ch';
        if (i < full.length) {
          sp.textContent = full[i];
          if (i >= was.length && full.length > was.length && i === full.length - 1) sp.classList.add('is-new');
        } else {
          sp.textContent = placeholder[i];
          sp.classList.add('ph');
        }
        el.appendChild(sp);
      }
      prev[name] = full;
    };
    const f = n => actForm.querySelector(`[name="${n}"]`);
    const fmtCode = v => {
      const c = v.toUpperCase().replace(/[^0-9A-ZА-Я]/g, '').slice(0, 8);
      return [c.slice(0, 2), c.slice(2, 6), c.slice(6, 8)].filter(Boolean).join('-');
    };
    const fmtPhone = v => {
      let d = v.replace(/\D/g, '');
      if (d.startsWith('8')) d = '7' + d.slice(1);
      if (d && !d.startsWith('7')) d = '7' + d;
      d = d.slice(0, 11);
      if (!d) return '';
      const p = d.slice(1);
      let out = '+7';
      if (p.length) out += ' (' + p.slice(0, 3);
      if (p.length >= 3) out += ')';
      if (p.length > 3) out += ' ' + p.slice(3, 6);
      if (p.length > 6) out += '-' + p.slice(6, 8);
      if (p.length > 8) out += '-' + p.slice(8, 10);
      return out;
    };
    const render = () => {
      paint('code', f('code').value, 'KK-0000-00');
      const holder = [f('last').value, f('first').value].map(x => x.trim()).filter(Boolean).join(' ').toUpperCase();
      paint('holder', holder, 'ФАМИЛИЯ ИМЯ');
      paint('phone', f('phone').value, '+7 (000) 000-00-00');
      const sign = [f('first').value.trim(), f('last').value.trim()].filter(Boolean).join(' ');
      paint('sign', sign, '');
    };

    // the focus frame slides to the part of the card being filled
    const within = (el, face) => {
      let x = 0, y = 0, n = el;
      while (n && n !== face) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
      return { x, y };
    };
    const targets = { code: 'code', last: 'holder', first: 'holder', middle: 'holder', phone: 'phone' };
    let flippedBack = false;
    const setFlip = back => {
      flippedBack = back;
      acard.style.setProperty('--flip', back ? '180deg' : '0deg');
    };
    const frameTo = name => {
      acard.querySelectorAll('.acard__focus').forEach(fr => fr.classList.remove('is-on'));
      if (!name) return;
      const el = slot(targets[name]);
      const face = el.closest('.card__face');
      const fr = face.querySelector('.acard__focus');
      const target = name === 'phone' ? el.parentElement : el;
      const p = within(target, face);
      fr.style.left = `${p.x - 8}px`; fr.style.top = `${p.y - 6}px`;
      fr.style.width = `${Math.max(target.offsetWidth, 60) + 16}px`; fr.style.height = `${target.offsetHeight + 12}px`;
      fr.classList.add('is-on');
    };
    actForm.addEventListener('input', e => {
      const t = e.target;
      if (t.name === 'code') { const v = fmtCode(t.value); if (v !== t.value) t.value = v; }
      if (t.name === 'phone') { const v = fmtPhone(t.value); if (v !== t.value) t.value = v; }
      acard.classList.remove('is-activated');
      render();
      if (targets[t.name]) frameTo(t.name);
    });
    actForm.addEventListener('focusin', e => {
      const n = e.target.name;
      if (!targets[n]) { frameTo(null); return; }
      setFlip(n === 'phone');
      frameTo(n);
    });
    actForm.addEventListener('focusout', () => setTimeout(() => {
      if (!actForm.contains(document.activeElement)) { frameTo(null); setFlip(false); }
    }, 0));
    actForm.addEventListener('submit', () => setTimeout(() => {
      if (actForm.querySelector('.form__msg').classList.contains('is-ok')) {
        frameTo(null); setFlip(false);
        acard.classList.remove('is-activated'); void acard.offsetWidth; acard.classList.add('is-activated');
      }
    }, 0));
    render();

    // gentle tilt with the pointer
    const astage = document.getElementById('acard-stage');
    if (finePointer && !reduce) {
      astage.addEventListener('pointermove', e => {
        const r = astage.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        acard.classList.add('is-tracking');
        acard.style.setProperty('--ry', `${(px - 0.5) * 16}deg`);
        acard.style.setProperty('--rx', `${(0.5 - py) * 12}deg`);
        acard.style.setProperty('--mx', `${(flippedBack ? 1 - px : px) * 100}%`);
        acard.style.setProperty('--my', `${py * 100}%`);
      });
      astage.addEventListener('pointerleave', () => {
        acard.classList.remove('is-tracking');
        ['--rx', '--ry'].forEach(v => acard.style.setProperty(v, '0deg'));
      });
    }
  }

  /* Facts: each digit rolls up like an odometer once the row comes into view */
  const facts = document.querySelector('.facts');
  if (facts && !reduce && 'IntersectionObserver' in window) {
    facts.querySelectorAll('[data-count]').forEach((n, i) => {
      const value = n.dataset.count;
      const strip = '0123456789'.repeat(2).split('').map(d => `<span>${d}</span>`).join('');
      n.style.setProperty('--i', i);
      n.innerHTML = `<span class="sr">${value}</span><span class="odo" aria-hidden="true">${
        value.split('').map((d, j) => `<span class="odo__d" style="--d:${d};--j:${j}"><span class="odo__s">${strip}</span></span>`).join('')
      }</span>`;
    });
    const io = new IntersectionObserver(entries => {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      requestAnimationFrame(() => requestAnimationFrame(() => facts.classList.add('is-run')));
    }, { threshold: 0.6 });
    io.observe(facts);
  }

  /* Week: two picks (deals / new partners), each a scroll-snapped row with arrow buttons */
  const week = document.getElementById('week');
  if (week) {
    const wtabs = [...week.querySelectorAll('[role="tab"]')];
    const arrows = [...week.querySelectorAll('.week__arrow')];
    const track = () => week.querySelector('.week__panel:not([hidden]) .week__track');
    const sync = () => {
      const t = track(); if (!t) return;
      const max = t.scrollWidth - t.clientWidth - 2;
      arrows[0].disabled = t.scrollLeft <= 2;
      arrows[1].disabled = t.scrollLeft >= max;
    };
    const pick = (i, focus) => {
      wtabs.forEach((t, k) => {
        const on = k === i;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(t.getAttribute('aria-controls'));
        panel.hidden = !on;
        if (on) { panel.classList.remove('is-in'); void panel.offsetWidth; panel.classList.add('is-in'); panel.querySelector('.week__track').scrollLeft = 0; }
      });
      if (focus) wtabs[i].focus();
      sync();
    };
    wtabs.forEach((t, i) => t.addEventListener('click', () => pick(i)));
    week.querySelector('[role="tablist"]').addEventListener('keydown', e => {
      const cur = wtabs.findIndex(t => t.getAttribute('aria-selected') === 'true');
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); pick((cur + (e.key === 'ArrowRight' ? 1 : -1) + wtabs.length) % wtabs.length, true); }
    });
    arrows.forEach(a => a.addEventListener('click', () => {
      const t = track(), card = t.querySelector('.deal');
      const step = card ? card.offsetWidth + parseFloat(getComputedStyle(t).columnGap || 16) : t.clientWidth * 0.8;
      t.scrollBy({ left: step * +a.dataset.dir, behavior: reduce ? 'auto' : 'smooth' });
    }));
    week.querySelectorAll('.week__track').forEach(t => t.addEventListener('scroll', () => requestAnimationFrame(sync), { passive: true }));
    addEventListener('resize', sync);
    sync();
  }

  /* Calculator: restaurant savings per year against the individual card */
  const rv = document.getElementById('r-visits');
  if (rv) {
    const rc = document.getElementById('r-check'), rd = document.getElementById('r-disc');
    const PRICE = 110000;
    const rub = n => `${Math.round(n).toLocaleString('ru-RU')}\u00a0₽`;
    const sum = document.getElementById('c-sum'), verdict = document.getElementById('c-verdict');
    const bar = document.getElementById('c-bar'), base = document.getElementById('c-base'), plus = document.getElementById('c-plus'), tick = document.getElementById('c-tick');
    const pct = document.getElementById('c-pct'), price = document.getElementById('c-price'), extra = document.getElementById('c-extra');
    const paint = el => { const k = (el.value - el.min) / (el.max - el.min) * 100; el.style.setProperty('--k', `${k}%`); };
    const calc = () => {
      const v = +rv.value, c = +rc.value, d = +rd.value;
      document.getElementById('c-visits').textContent = v;
      document.getElementById('c-check').textContent = rub(c);
      document.getElementById('c-disc').textContent = `${d}%`;
      [rv, rc, rd].forEach(paint);
      const year = v * c * d / 100 * 12;
      sum.textContent = rub(year);
      const over = year >= PRICE, scale = over ? year : PRICE, at = PRICE / scale * 100;
      base.style.width = `${Math.min(year, PRICE) / scale * 100}%`;
      plus.style.left = `${at}%`;
      plus.style.width = over ? `${(year - PRICE) / scale * 100}%` : '0%';
      tick.style.left = `${at}%`;
      bar.classList.toggle('is-over', over);
      pct.textContent = `${Math.round(year / PRICE * 100)}%`;
      price.innerHTML = over ? `<i class="dot"></i>Цена карты ${rub(PRICE)}` : `<i class="dot"></i>Вернётся ${rub(year)}`;
      extra.innerHTML = over ? (year > PRICE ? `<i class="dot dot--red"></i>+${rub(year - PRICE)} сверх цены` : '') : `Цена карты ${rub(PRICE)}`;
      if (year >= PRICE) {
        const months = Math.max(1, Math.ceil(PRICE / (year / 12)));
        verdict.textContent = `Карта окупится примерно за ${months} ${months === 1 ? 'месяц' : months < 5 ? 'месяца' : 'месяцев'}, дальше выгода сверху.`;
      } else {
        verdict.textContent = `Чтобы карта окупилась только на ресторанах, нужно ещё ${rub(PRICE - year)} выгоды.`;
      }
    };
    [rv, rc, rd].forEach(i => i.addEventListener('input', calc));
    calc();
  }

  /* Gift: the switch opens the recipient fields and makes them required */
  const giftToggle = document.getElementById('gift-toggle');
  if (giftToggle) {
    const box = document.getElementById('giftbox');
    const submit = document.querySelector('#order [type="submit"]');
    const label = submit.textContent;
    giftToggle.addEventListener('change', () => {
      const on = giftToggle.checked;
      box.hidden = !on;
      box.querySelectorAll('[data-gift]').forEach(i => { i.required = on; if (!on) i.removeAttribute('aria-invalid'); });
      submit.textContent = on ? 'Оформить в подарок' : label;
    });
  }

  /* Partner map: list + filters + Leaflet map, loaded only when the block comes near the screen */
  const pmap = document.getElementById('map');
  if (pmap) {
    const HOW = { card: 'Покажите карту', qr: 'QR в приложении', code: 'Промокод', book: 'По записи', web: 'Онлайн' };
    const CAT = { food: 'Рестораны', sport: 'Здоровье и спорт', wear: 'Одежда', gift: 'Подарки', out: 'За городом' };
    const ICON = { food: 'ic-food', sport: 'ic-sport', wear: 'ic-wear', gift: 'ic-gift', out: 'ic-home' };
    const PLACES = [
      ['food', 'Ресторан авторской кухни', 'Патриаршие пруды', 55.7636, 37.5916, '−20% на меню', 'card'],
      ['food', 'Гастробар', 'Покровка', 55.7590, 37.6440, 'Комплимент от шефа', 'card'],
      ['food', 'Стейк-хаус', 'Остоженка', 55.7395, 37.5985, '−15% по будням', 'card'],
      ['food', 'Кофейня', 'Чистые пруды', 55.7652, 37.6385, 'Кофе в подарок', 'qr'],
      ['food', 'Винный бар', 'Хамовники', 55.7305, 37.5770, '−10% на вина', 'card'],
      ['sport', 'Фитнес-клуб', 'Москва-Сити', 55.7490, 37.5390, 'Гостевой визит', 'qr'],
      ['sport', 'Медицинская лаборатория', 'Таганка', 55.7405, 37.6560, '−15% на check-up', 'book'],
      ['sport', 'Теннисный магазин', 'Лужники', 55.7160, 37.5560, '−10% на экипировку', 'card'],
      ['sport', 'Семейный парк развлечений', 'ВДНХ', 55.8290, 37.6330, '−20% на детские билеты', 'qr'],
      ['wear', 'Ателье мужского костюма', 'Петровка', 55.7650, 37.6150, '−15% на пошив', 'book'],
      ['wear', 'Бутик одежды', 'Кутузовский проспект', 55.7420, 37.5350, '−10% на коллекцию', 'card'],
      ['gift', 'Ювелирный салон', 'Кузнецкий Мост', 55.7612, 37.6232, '−10% на украшения', 'card'],
      ['gift', 'Доставка цветов', 'Арбат', 55.7502, 37.5935, '−10% на букеты', 'code'],
      ['gift', 'Салон мебели', 'Ленинский проспект', 55.7000, 37.5800, '−12% на проект', 'book'],
      ['out', 'Банный курорт', 'Рублёво-Успенское шоссе', 55.7380, 37.2900, '−15% в будни', 'qr'],
      ['out', 'Загородный клуб', 'Новорижское шоссе', 55.7720, 37.1500, '+1 ночь в подарок', 'code'],
    ].map(([cat, name, area, lat, lng, offer, how], id) => ({ id, cat, name, area, lat, lng, offer, how }));

    const list = document.getElementById('pmap-list'), count = document.getElementById('pmap-count');
    const q = document.getElementById('pmap-q'), chips = [...pmap.querySelectorAll('.fchip')];
    let cat = 'all', map = null, markers = {}, active = null;
    const esc = t => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const icon = c => `<svg aria-hidden="true"><use href="#${ICON[c]}"/></svg>`;
    const visible = () => {
      const t = q.value.trim().toLowerCase();
      return PLACES.filter(p => (cat === 'all' || p.cat === cat) && (!t || `${p.name} ${p.area} ${CAT[p.cat]} ${p.offer}`.toLowerCase().includes(t)));
    };
    const plural = n => n % 10 === 1 && n % 100 !== 11 ? 'место' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'места' : 'мест';
    const focusPlace = (id, fromMap) => {
      active = id;
      list.querySelectorAll('.place').forEach(el => el.setAttribute('aria-current', String(+el.dataset.id === id)));
      Object.entries(markers).forEach(([k, m]) => m.getElement()?.classList.toggle('is-on', +k === id));
      const p = PLACES[id];
      if (map) {
        map.flyTo([p.lat, p.lng], Math.max(map.getZoom(), 13), { duration: reduce ? 0 : .6 });
        markers[id].openPopup();
      }
      if (fromMap) list.querySelector(`[data-id="${id}"]`)?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    };
    const render = () => {
      const items = visible();
      count.textContent = items.length ? `${items.length} ${plural(items.length)}` : 'Ничего не нашли. Попробуйте другой район или категорию.';
      list.innerHTML = items.map(p => `<li><button type="button" class="place" data-id="${p.id}" aria-current="${p.id === active}">
        <span class="place__ic place__ic--${p.cat}">${icon(p.cat)}</span>
        <span class="place__main"><b>${esc(p.name)}</b><span>${esc(p.area)}</span></span>
        <span class="place__offer">${esc(p.offer)}<small>${HOW[p.how]}</small></span></button></li>`).join('');
      if (map) {
        const ids = new Set(items.map(p => p.id));
        Object.entries(markers).forEach(([k, m]) => { if (ids.has(+k)) m.addTo(map); else m.remove(); });
        if (items.length) map.flyToBounds(L.latLngBounds(items.map(p => [p.lat, p.lng])).pad(0.15), { duration: reduce ? 0 : .6, maxZoom: 13 });
      }
    };
    list.addEventListener('click', e => { const b = e.target.closest('.place'); if (b) focusPlace(+b.dataset.id); });
    chips.forEach(c => c.addEventListener('click', () => {
      cat = c.dataset.cat; chips.forEach(x => x.setAttribute('aria-pressed', String(x === c))); render();
    }));
    q.addEventListener('input', render);
    render();

    const initMap = () => {
      const el = document.getElementById('pmap-map');
      el.innerHTML = '';
      map = L.map(el, { scrollWheelZoom: false, zoomControl: true, attributionControl: true }).setView([55.75, 37.55], 10);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
      }).addTo(map);
      map.attributionControl.setPrefix(false);
      // the block may still be animating in when the map starts: re-measure whenever its box changes
      if ('ResizeObserver' in window) new ResizeObserver(() => map.invalidateSize()).observe(el);
      pmap.addEventListener('transitionend', () => map.invalidateSize());
      setTimeout(() => map.invalidateSize(), 900);
      PLACES.forEach(p => {
        const m = L.marker([p.lat, p.lng], {
          title: p.name, keyboard: true,
          icon: L.divIcon({ className: 'pin', html: `<span class="pin__dot">${icon(p.cat)}</span>`, iconSize: [40, 40], iconAnchor: [20, 40], popupAnchor: [0, -38] })
        });
        m.bindPopup(`<div class="pop"><span class="pop__cat">${CAT[p.cat]}</span><b>${esc(p.name)}</b><span class="pop__area">${esc(p.area)}</span><span class="pop__offer">${esc(p.offer)}</span><span class="pop__how">${HOW[p.how]}</span></div>`, { closeButton: false, offset: [0, 0] });
        m.on('click', () => focusPlace(p.id, true));
        markers[p.id] = m;
      });
      map.on('focus', () => map.scrollWheelZoom.enable());
      map.on('blur', () => map.scrollWheelZoom.disable());
      render();
    };
    const loadLeaflet = () => {
      if (window.L) { initMap(); return; }
      const css = document.createElement('link');
      css.rel = 'stylesheet'; css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      css.integrity = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY='; css.crossOrigin = '';
      document.head.appendChild(css);
      const js = document.createElement('script');
      js.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      js.integrity = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo='; js.crossOrigin = '';
      js.onload = initMap;
      js.onerror = () => { document.getElementById('pmap-map').innerHTML = '<p class="pmap__loading">Карта не загрузилась. Список слева работает.</p>'; };
      document.head.appendChild(js);
    };
    if ('IntersectionObserver' in window) {
      const mio = new IntersectionObserver(([en]) => { if (en.isIntersecting) { mio.disconnect(); loadLeaflet(); } }, { rootMargin: '400px 0px' });
      mio.observe(pmap);
    } else loadLeaflet();
  }

  /* Corporate: «Запросить предложение» swaps the personal form for the company request; any plan swaps it back */
  const corpBtn = document.getElementById('corp-btn');
  if (corpBtn) {
    const corpForm = document.getElementById('corp-form'), corpCard = document.getElementById('corp');
    const orderForm = document.getElementById('order'), planList = document.querySelector('.plans');
    const cards = document.getElementById('corp-cards'), n = document.getElementById('corp-n'), tot = document.getElementById('corp-total');
    const word = k => k % 10 === 1 && k % 100 !== 11 ? 'карта' : [2, 3, 4].includes(k % 10) && ![12, 13, 14].includes(k % 100) ? 'карты' : 'карт';
    const paintCards = () => {
      const k = +cards.value;
      n.textContent = tot.textContent = `${k} ${word(k)}`;
      cards.style.setProperty('--k', `${(k - cards.min) / (cards.max - cards.min) * 100}%`);
    };
    cards.addEventListener('input', paintCards); paintCards();
    const showCorp = on => {
      corpForm.hidden = !on; orderForm.hidden = on;
      corpCard.classList.toggle('is-on', on);
      corpBtn.setAttribute('aria-pressed', String(on));
      corpBtn.textContent = on ? 'Заполните заявку справа' : 'Запросить предложение';
      if (on) {
        planList.querySelectorAll('input[name="plan"]').forEach(r => { r.checked = false; });
        corpForm.classList.remove('is-swap'); void corpForm.offsetWidth; corpForm.classList.add('is-swap');
      } else {
        orderForm.classList.remove('is-swap'); void orderForm.offsetWidth; orderForm.classList.add('is-swap');
      }
    };
    corpBtn.addEventListener('click', () => {
      showCorp(true);
      if (matchMedia('(max-width: 900px)').matches) corpForm.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      else if (finePointer) corpForm.querySelector('input[name="company"]').focus({ preventScroll: true });
    });
    planList.addEventListener('change', () => { if (!corpForm.hidden) showCorp(false); });
  }
})();
