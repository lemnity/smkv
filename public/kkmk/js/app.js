(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches;

  /* Page-load sequence */
  const ready = () => requestAnimationFrame(() => document.documentElement.classList.add('is-ready'));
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
      ['id', 'role', 'aria-labelledby'].forEach(at => p.removeAttribute(at));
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
      const orders = [[0, 4, 2, 5, 3, 1], [3, 1, 5, 0, 2, 4], [2, 5, 0, 3, 4, 1]];
      ribbon.querySelectorAll('.ribbon__col').forEach((col, c) => {
        for (let rep = 0; rep < 2; rep++) orders[c].forEach(i => col.appendChild(screens[i]()));
      });
    }

    // autoscale: the phone wall is sized to the ribbon's height, so it fills any screen the same way
    const fit = () => ribbon.style.setProperty('--rs', (ribbon.offsetHeight / (innerWidth <= 900 ? 790 : 1120)).toFixed(3));
    fit();
    addEventListener('resize', fit);

    const cols = [...ribbon.querySelectorAll('.ribbon__col')];
    if (!reduce) {
      let ticking = false;
      const move = () => {
        ticking = false;
        const y = Math.min(scrollY, hero.offsetHeight * 1.5);
        cols.forEach(col => { col.style.transform = `translate3d(0, ${(-y * +col.dataset.speed).toFixed(1)}px, 0)`; });
      };
      addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(move); } }, { passive: true });
      move();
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

  /* Marquee: duplicate the logos so the loop is seamless */
  const track = document.querySelector('.marquee__track');
  [...track.children].forEach(li => {
    const clone = li.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    track.appendChild(clone);
  });

  /* Marquee pause button, for touch and keyboard users */
  const marquee = document.getElementById('marquee');
  const mToggle = marquee.querySelector('.marquee__toggle');
  mToggle.addEventListener('click', () => {
    const paused = marquee.classList.toggle('is-paused');
    mToggle.setAttribute('aria-pressed', String(paused));
    mToggle.textContent = paused ? 'Запустить ленту' : 'Остановить ленту';
  });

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
    const stopAuto = () => { auto = false; feat.classList.remove('is-auto'); };

    // Lock the list to its tallest state (the longest open description) so switching never shifts layout
    const lockHeight = () => {
      feat.style.minHeight = '';
      feat.classList.add('is-measuring');
      let max = 0;
      tabs.forEach((_, i) => {
        tabs.forEach((t, k) => t.setAttribute('aria-selected', String(k === i)));
        max = Math.max(max, feat.offsetHeight);
      });
      tabs.forEach((t, k) => t.setAttribute('aria-selected', String(k === current)));
      feat.offsetHeight; // apply the real state before transitions come back
      feat.classList.remove('is-measuring');
      feat.style.minHeight = `${max}px`;
    };
    lockHeight();
    if (document.fonts) document.fonts.ready.then(lockHeight);
    let rT = 0;
    addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(lockHeight, 150); });
    tabs.forEach((t, i) => t.addEventListener('click', () => { stopAuto(); select(i); }));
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
        if (!auto) return;
        feat.classList.toggle('is-auto', en.isIntersecting);
      }, { threshold: 0.35 }).observe(showcase);
    }
  }

  /* Neural mesh: nodes and links behind the phone, pulses flow from the club's services into the app */
  const net = document.getElementById('net');
  const hubsEl = document.getElementById('hubs');
  if (net && hubsEl) {
    const ctx = net.getContext('2d');
    const hubLis = [...hubsEl.children];
    hubLis.forEach(li => { li.style.setProperty('--x', li.dataset.x); li.style.setProperty('--y', li.dataset.y); });
    let W = 0, H = 0, nodes = [], links = [], hubs = [], pulses = [], running = false, last = 0;
    let rnd = 7;
    const rand = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647; // seeded: same mesh every visit
    const build = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      W = net.clientWidth; H = net.clientHeight;
      net.width = W * dpr; net.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      rnd = 7; nodes = [];
      const count = W < 600 ? 34 : 58;
      for (let i = 0; i < count; i++) {
        const x = rand() * W, y = rand() * H;
        nodes.push({ x, y, bx: x, by: y, ph: rand() * Math.PI * 2, r: 1.5 + rand() * 1.8 });
      }
      hubs = hubLis.map(li => {
        const n = { x: li.dataset.x / 100 * W, y: li.dataset.y / 100 * H, ph: rand() * 6, r: 4, hub: li };
        n.bx = n.x; n.by = n.y; nodes.push(n); return n;
      });
      const center = { x: W / 2, y: H / 2, bx: W / 2, by: H / 2, ph: 0, r: 0, center: true };
      nodes.push(center);
      // links: each node to its 3 nearest neighbours, every hub straight into the app
      const seen = new Set(); links = [];
      nodes.forEach((n, i) => {
        if (n.center) return;
        nodes.map((m, k) => [k, (m.bx - n.bx) ** 2 + (m.by - n.by) ** 2])
          .filter(([k]) => k !== i && !nodes[k].center)
          .sort((p, q) => p[1] - q[1]).slice(0, 3)
          .forEach(([k]) => { const key = i < k ? `${i}-${k}` : `${k}-${i}`; if (!seen.has(key)) { seen.add(key); links.push({ a: n, b: nodes[k] }); } });
      });
      hubs.forEach(h => links.push({ a: h, b: center, main: true }));
      pulses = [];
    };
    let active = 's-feed';
    const isHot = h => h.hub.dataset.tabs.split(' ').includes(active);
    const setActive = id => { active = id; hubLis.forEach(li => li.classList.toggle('is-hot', li.dataset.tabs.split(' ').includes(id))); };
    feat && feat.addEventListener('featchange', e => setActive(e.detail));
    setActive('s-feed');

    const spawn = () => {
      // most pulses run from a hub into the app; hot hubs fire more often
      if (rand() < 0.75) {
        const pool = hubs.filter(h => isHot(h) || rand() < 0.35);
        const h = pool[Math.floor(rand() * pool.length)] || hubs[0];
        const link = links.find(l => l.main && l.a === h);
        pulses.push({ link, t: 0, v: 0.35 + rand() * 0.25, hot: isHot(h) });
      } else {
        const link = links[Math.floor(rand() * links.length)];
        if (!link.main) pulses.push({ link, t: 0, v: 0.5 + rand() * 0.4, hot: false });
      }
    };
    const draw = (time = 0) => {
      const dt = Math.min((time - last) / 1000, 0.05) || 0; last = time;
      const k = time / 1000;
      ctx.clearRect(0, 0, W, H);
      nodes.forEach(n => {
        if (n.center) return;
        const amp = n.hub ? 2 : 6;
        n.x = n.bx + Math.sin(k * 0.6 + n.ph) * amp;
        n.y = n.by + Math.cos(k * 0.5 + n.ph) * amp;
      });
      links.forEach(l => {
        ctx.beginPath(); ctx.moveTo(l.a.x, l.a.y); ctx.lineTo(l.b.x, l.b.y);
        if (l.main) {
          const g = ctx.createLinearGradient(l.a.x, l.a.y, l.b.x, l.b.y);
          const hot = isHot(l.a);
          g.addColorStop(0, hot ? 'rgba(179,60,23,.55)' : 'rgba(179,60,23,.22)');
          g.addColorStop(1, 'rgba(179,60,23,0.04)');
          ctx.strokeStyle = g; ctx.lineWidth = hot ? 1.6 : 1;
        } else { ctx.strokeStyle = 'rgba(120,80,50,.13)'; ctx.lineWidth = 1; }
        ctx.stroke();
      });
      nodes.forEach(n => {
        if (n.center || n.hub) return;
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(179,60,23,.35)'; ctx.fill();
      });
      if (running) {
        if (rand() < dt * 9) spawn();
        pulses = pulses.filter(p => (p.t += p.v * dt) < 1);
      }
      pulses.forEach(p => {
        const { a, b } = p.link;
        const x = a.x + (b.x - a.x) * p.t, y = a.y + (b.y - a.y) * p.t;
        const r = p.hot ? 3.4 : 2.4;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 5);
        glow.addColorStop(0, p.hot ? 'rgba(214,82,38,.55)' : 'rgba(201,164,106,.45)');
        glow.addColorStop(1, 'rgba(201,164,106,0)');
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, r * 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = p.hot ? '#B33C17' : '#C9A46A'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      });
      if (running) requestAnimationFrame(draw);
    };
    build(); draw();
    new ResizeObserver(() => { build(); if (!running) draw(); }).observe(net);
    if (!reduce && 'IntersectionObserver' in window) {
      new IntersectionObserver(([en]) => {
        const was = running; running = en.isIntersecting;
        if (running && !was) { last = performance.now(); requestAnimationFrame(draw); }
      }, { threshold: 0.1 }).observe(net);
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
  const picks = document.querySelectorAll('.menu__pick');
  let closeTimer = 0;

  const setPlan = plan => {
    const p = PLANS[plan];
    total.textContent = p.price;
    picks.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.plan === plan)));
    order.querySelector(`input[name="plan"][value="${plan}"]`).checked = true;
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
  picks.forEach(b => b.addEventListener('click', () => {
    setPlan(b.dataset.plan);
    order.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    if (finePointer) setTimeout(() => order.querySelector('input[name="last"]').focus({ preventScroll: true }), reduce ? 0 : 700);
  }));
  order.addEventListener('change', e => { if (e.target.name === 'plan') setPlan(e.target.value); });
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
          || (i.name === 'code' && i.value.replace(/[^0-9a-zа-я]/gi, '').length < 6);
      }
      if (i.type === 'checkbox') i.closest('.check').toggleAttribute('data-invalid', bad);
      else i.setAttribute('aria-invalid', String(bad));
      if (bad && !first) first = i;
    });
    return first;
  };
  document.querySelectorAll('#order, #act-form').forEach(form => {
    const msg = form.querySelector('.form__msg');
    form.addEventListener('submit', e => {
      e.preventDefault();
      const bad = validate(form);
      msg.classList.remove('is-ok', 'is-err');
      if (bad) {
        msg.classList.add('is-err');
        msg.textContent = bad.type === 'checkbox' ? 'Отметьте согласие на обработку данных.'
          : bad.type === 'tel' ? 'Введите телефон полностью, 11 цифр.'
          : bad.name === 'code' ? 'Введите код с лицевой стороны карты.'
          : 'Заполните отмеченные поля.';
        bad.focus();
        return;
      }
      msg.classList.add('is-ok');
      msg.textContent = form.id === 'order'
        ? 'Заявка принята. Менеджер позвонит, чтобы подтвердить оплату. В концепте данные не отправляются.'
        : 'Карта активирована. Войдите в приложение по этому номеру телефона. В концепте данные не отправляются.';
    });
    form.addEventListener('input', e => {
      if (e.target.getAttribute('aria-invalid') === 'true') e.target.setAttribute('aria-invalid', 'false');
      if (e.target.type === 'checkbox') e.target.closest('.check').removeAttribute('data-invalid');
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

  /* Facts: count up once when the row comes into view */
  const facts = document.querySelector('.facts');
  if (facts && !reduce && 'IntersectionObserver' in window) {
    const nums = facts.querySelectorAll('[data-count]');
    nums.forEach(n => { n.textContent = '0'; });
    const io = new IntersectionObserver(entries => {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      const t0 = performance.now(), dur = 1400;
      const tick = t => {
        const k = Math.min((t - t0) / dur, 1), eased = 1 - Math.pow(1 - k, 3);
        nums.forEach(n => { n.textContent = String(Math.round(+n.dataset.count * eased)); });
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, { threshold: 0.6 });
    io.observe(facts);
  }
})();
