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
