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

  /* The card: tilt and light follow the pointer, click flips it */
  const hero = document.querySelector('.hero');
  const card = document.getElementById('card');
  let flipped = false;
  let flipLock = 0;
  const flip = () => {
    flipped = !flipped;
    flipLock = performance.now() + 950; // let the 0.9s flip finish before tracking resumes
    card.classList.remove('is-tracking');
    card.style.setProperty('--flip', flipped ? '180deg' : '0deg');
    card.setAttribute('aria-pressed', String(flipped));
  };
  card.addEventListener('click', flip);
  card.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); }
  });

  if (finePointer && !reduce) {
    let raf = 0;
    hero.addEventListener('pointermove', e => {
      if (performance.now() < flipLock) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const hr = hero.getBoundingClientRect();
        hero.style.setProperty('--sx', `${e.clientX - hr.left}px`);
        hero.style.setProperty('--sy', `${e.clientY - hr.top}px`);

        const r = card.getBoundingClientRect();
        const px = Math.min(Math.max((e.clientX - r.left) / r.width, -0.3), 1.3);
        const py = Math.min(Math.max((e.clientY - r.top) / r.height, -0.3), 1.3);
        card.classList.add('is-tracking');
        card.style.setProperty('--ry', `${(px - 0.5) * 22}deg`);
        card.style.setProperty('--rx', `${(0.5 - py) * 18}deg`);
        card.style.setProperty('--mx', `${(flipped ? 1 - px : px) * 100}%`);
        card.style.setProperty('--my', `${py * 100}%`);
      });
    });
    hero.addEventListener('pointerleave', () => {
      cancelAnimationFrame(raf);
      card.classList.remove('is-tracking');
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
      card.style.setProperty('--mx', '50%');
      card.style.setProperty('--my', '30%');
    });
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
