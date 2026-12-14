/* manifest — words light with scroll progress, line tiles wipe in, pillars land at the end; the ribbon drifts with scroll velocity */
(() => {
  'use strict';
  const K = window.K, KD = window.KD || {};
  const sec = document.querySelector('.manifest');
  if (!K || !sec) return;

  const pin = sec.querySelector('.manifest__pin');
  const stage = sec.querySelector('.manifest__stage');
  const text = sec.querySelector('.manifest__text');
  const lines = [...sec.querySelectorAll('.manifest__line')];
  const words = [...sec.querySelectorAll('.manifest__w')];
  const slots = [...sec.querySelectorAll('.manifest__slot')];

  /* pillars from KD */
  const pillars = (KD.past && KD.past.pillars) || [];
  sec.querySelectorAll('.manifest__p').forEach((li, i) => {
    if (pillars[i]) li.querySelector('.manifest__pw').textContent = pillars[i];
  });

  /* tiles: one per line, one per pillar — fixed, so the column reads as a composition */
  const LINE_T = [['ring', 135, 0], ['ddisc', 45, 0], ['dframe', 315, 0], ['play', 180, 0]];
  slots.forEach((el, i) => { const [t, a, rot] = LINE_T[i]; K.face(el, K.motif(t, { a, rot })); });
  const PILL_T = [['half', 225, 0], ['ring', 45, 1], ['ddisc', 135, 0]];
  sec.querySelectorAll('.manifest__pt').forEach((el, i) => { const [t, a, rot] = PILL_T[i]; K.face(el, K.motif(t, { a, rot })); });

  /* which line each word sits on */
  const lineOf = words.map((w) => lines.indexOf(w.closest('.manifest__line')));

  /* fit the longest line into the text column */
  function fit() {
    text.style.setProperty('--mf', '100px');
    let wmax = 0;
    lines.forEach((l) => { wmax = Math.max(wmax, l.scrollWidth); });
    text.style.removeProperty('--mf');
    const pad = parseFloat(getComputedStyle(lines[0]).paddingLeft) || 0;
    const avail = text.clientWidth - pad * 2;
    const lr = parseFloat(getComputedStyle(lines[0]).height) || K.grid.m;
    const scale = (wmax - pad) / 100; // px of line width per 1px of font size
    const fs = Math.min(avail / scale, lr * 0.86);
    text.style.setProperty('--mf', fs.toFixed(1) + 'px');
  }
  fit();
  K.onResize(fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);

  if (K.reduce) {
    sec.classList.add('is-static');
    words.forEach((w) => w.classList.add('is-lit'));
    slots.forEach((s) => s.classList.add('is-on'));
    stage.classList.add('is-done');
  } else {
    const N = words.length;
    let last = -1;
    K.onScroll(() => {
      if (!K.inView(pin, 200)) return;
      const p = K.progress(pin);
      // first word at 4%, the whole sentence by 60%
      const lit = p < 0.04 ? 0 : Math.min(N, 1 + Math.floor((p - 0.04) / 0.56 * (N - 1) + 1e-6));
      if (lit === last) return;
      last = lit;
      words.forEach((w, i) => w.classList.toggle('is-lit', i < lit));
      slots.forEach((s, li) => {
        const all = words.every((w, i) => lineOf[i] !== li || i < lit);
        s.classList.toggle('is-on', all);
      });
      stage.classList.toggle('is-done', lit === N);
    });
  }

  /* ---------- the ribbon ---------- */
  const ribbon = sec.querySelector('.manifest__ribbon');
  const track = sec.querySelector('.manifest__track');
  const ALL = KD.words || [];
  // start after the three pillars, which the stage has just shown
  const WORDS = ALL.slice(3).concat(ALL.slice(0, 3));
  const RT = ['ring', 'ddisc', 'dframe', 'disc', 'half', 'play', 'corner', 'bow', 'roof'];
  function set(n) {
    const frag = document.createDocumentFragment();
    WORDS.forEach((w, i) => {
      const t = document.createElement('span');
      t.className = 'manifest__rt';
      K.face(t, K.motif(RT[i % RT.length], { a: K.ANGLES[(i * 3) % 8], rot: i % 4 }));
      const s = document.createElement('span');
      s.className = 'manifest__rw';
      s.textContent = w;
      frag.append(t, s);
    });
    return frag;
  }
  if (!WORDS.length) { ribbon.remove(); return; }
  track.append(set(), set());
  if (K.reduce) return;

  let x = 0, speed = 0, dir = 1, vis = false, raf = 0, prev = 0, boost = 0;
  const BASE = 46; // px per second
  function frame(t) {
    raf = 0;
    if (!vis || document.hidden) return;
    const dt = prev ? Math.min(0.05, (t - prev) / 1000) : 0;
    prev = t;
    const target = BASE * (1 + boost) * dir;
    speed += (target - speed) * 0.08;
    boost *= 0.94;
    x -= speed * dt;
    const half = track.scrollWidth / 2;
    if (half > 0) { while (x <= -half) x += half; while (x > 0) x -= half; }
    track.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
    raf = requestAnimationFrame(frame);
  }
  const start = () => { if (!raf && vis && !document.hidden) { prev = 0; raf = requestAnimationFrame(frame); } };
  K.visible(ribbon, (v) => { vis = v; start(); }, '80px');
  document.addEventListener('visibilitychange', start);
  K.onScroll(({ vel }) => {
    if (Math.abs(vel) > 0.5) dir = vel > 0 ? 1 : -1;
    boost = Math.max(boost, Math.min(Math.abs(vel) * 0.35, 9));
  });
})();
