/* Пушкинская карта: the real card face (pushkin-face.js), spring tilt, flip with squash. Steps are static. */
(() => {
  'use strict';
  const root = document.querySelector('[data-pushka]');
  if (!root || !window.TE) return;
  const TE = window.TE;
  const { reduce, fine, clamp } = TE;

  /* ---------- the card face: painted by pushkin-face.js (loaded on demand, shared with the 3D scene) ---------- */
  const card = root.querySelector('[data-pushka-card]');
  const stage = root.querySelector('[data-pushka-stage]');
  const art = root.querySelector('[data-pushka-face]');
  const shadow = root.querySelector('.pushka__shadow');

  const meSrc = document.currentScript?.src; // captured while this script runs
  function loadFace() {
    if (window.TEPushkinFace) return Promise.resolve(window.TEPushkinFace);
    const me = meSrc || [...document.scripts].map((s) => s.src).find((s) => /\/pushka\.js/.test(s)) || location.href;
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = new URL('pushkin-face.js', me).href;
      s.onload = () => (window.TEPushkinFace ? res(window.TEPushkinFace) : rej());
      s.onerror = rej;
      document.head.appendChild(s);
    });
  }
  if (art) {
    let face = null, lastW = 0;
    const paint = () => {
      if (!face) return;
      const r = art.getBoundingClientRect();
      if (!r.width) return;
      const dpr = Math.min(2, devicePixelRatio || 1);
      const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
      if (w === lastW) return;
      lastW = w;
      art.width = w; art.height = h;
      const ctx = art.getContext('2d');
      ctx.clearRect(0, 0, w, h);
      face.draw(ctx, w, h, { radius: 0 }); // the face element clips the corners
    };
    loadFace()
      .then((f) => f.ready || f).then(() => { face = window.TEPushkinFace; lastW = 0; paint(); })
      .catch(() => { /* face script missing: the card keeps its dark body */ });
    if ('ResizeObserver' in window) new ResizeObserver(paint).observe(art); else addEventListener('resize', paint);
  }

  /* ---------- tilt + flip ---------- */
  if (card && stage) {
    const MAX = 14;
    const st = { rx: 0, ry: 0, vx: 0, vy: 0, tx: 0, ty: 0, f: 0, vf: 0, tf: 0, sq: 1, vs: 0, hyp: 0, th: 0 };
    let mode = fine ? 'pointer' : 'auto', visible = false, raf = 0, t0 = performance.now();

    const setVars = () => {
      card.style.setProperty('--rx', st.rx.toFixed(2) + 'deg');
      card.style.setProperty('--ry', st.ry.toFixed(2) + 'deg');
      card.style.setProperty('--flip', st.f.toFixed(2) + 'deg');
      card.style.setProperty('--sq', st.sq.toFixed(4));
      card.style.setProperty('--mx', (50 + (st.ry / MAX) * 45).toFixed(1) + '%');
      card.style.setProperty('--my', (50 - (st.rx / MAX) * 45).toFixed(1) + '%');
      card.style.setProperty('--hyp', st.hyp.toFixed(3));
      if (shadow) { shadow.style.setProperty('--sx', (-st.ry * 1.6).toFixed(1)); shadow.style.setProperty('--ss', (1 - Math.abs(st.rx) / 90).toFixed(3)); }
    };
    // the flip is the transform that matters for the label
    const flipTo = (on) => {
      st.tf = on ? 180 : 0;
      card.classList.toggle('is-flipped', on);
      card.setAttribute('aria-pressed', String(on));
      card.setAttribute('aria-label', on
        ? 'Пушкинская карта, оборот: 0 рублей, билеты за счёт федерального бюджета, для молодёжи от 14 до 22 лет, бесплатно. Нажмите, чтобы перевернуть обратно'
        : 'Пушкинская карта. Нажмите, чтобы перевернуть');
    };

    if (reduce) {
      st.rx = 4; st.ry = -8; setVars();
      card.addEventListener('click', () => { flipTo(!st.tf); st.f = st.tf; setVars(); });
    } else {
      const spring = (x, v, target, k, d) => { v = (v + (target - x) * k) * d; return [x + v, v]; };
      const frame = (now) => {
        raf = 0;
        if (mode === 'auto') {
          const t = (now - t0) / 1000;
          st.tx = Math.sin(t * 0.7) * 6; st.ty = Math.sin(t * 0.45 + 1) * 10; st.th = 0.4 + Math.sin(t * 0.6) * 0.2;
        }
        [st.rx, st.vx] = spring(st.rx, st.vx, st.tx, 0.08, 0.78);
        [st.ry, st.vy] = spring(st.ry, st.vy, st.ty, 0.08, 0.78);
        [st.f, st.vf] = spring(st.f, st.vf, st.tf, 0.07, 0.8);
        [st.sq, st.vs] = spring(st.sq, st.vs, 1, 0.16, 0.72);
        st.hyp += (st.th - st.hyp) * 0.1;
        setVars();
        const moving = Math.abs(st.vx) + Math.abs(st.vy) + Math.abs(st.vf) + Math.abs(st.vs) > 0.004 ||
          Math.abs(st.tx - st.rx) + Math.abs(st.ty - st.ry) + Math.abs(st.tf - st.f) > 0.05 || Math.abs(st.th - st.hyp) > 0.005;
        if (visible && !document.hidden && (moving || mode === 'auto')) raf = requestAnimationFrame(frame);
      };
      const kick = () => { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame); };

      stage.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
        mode = 'pointer';
        const r = card.getBoundingClientRect();
        const nx = clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2), -1, 1);
        const ny = clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2), -1, 1);
        st.ty = nx * MAX; st.tx = -ny * MAX * 0.8;
        st.th = e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom ? 1 : 0.4;
        kick();
      });
      stage.addEventListener('pointerleave', (e) => {
        if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
        st.tx = 0; st.ty = 0; st.th = 0; kick();
      });

      // touch: drag tilts; a tap flips; idle = a gentle sway
      let drag = null, moved = false, resumeT = 0;
      card.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse') return;
        drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; moved = false;
      });
      card.addEventListener('pointermove', (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!moved && Math.hypot(dx, dy) > 8) moved = true;
        if (moved) { mode = 'drag'; st.ty = clamp(dx / 6, -MAX * 1.3, MAX * 1.3); st.tx = clamp(-dy / 8, -MAX, MAX); st.th = 1; kick(); }
      });
      const endDrag = () => {
        if (!drag) return;
        drag = null;
        if (mode === 'drag') {
          st.tx = 0; st.ty = 0; st.th = 0.4;
          clearTimeout(resumeT);
          resumeT = setTimeout(() => { if (mode === 'drag') { mode = 'auto'; t0 = performance.now(); kick(); } }, 1400);
        }
      };
      card.addEventListener('pointerup', endDrag);
      card.addEventListener('pointercancel', endDrag);

      card.addEventListener('click', (e) => {
        if (moved) { moved = false; e.preventDefault(); return; }
        flipTo(!st.tf);
        st.vs -= 0.09;                 // squash on the turn
        st.vy += st.tf ? -2.2 : 2.2;   // and a little wobble
        kick();
      });

      if ('IntersectionObserver' in window) {
        new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) { t0 = performance.now(); kick(); } }, { rootMargin: '80px' }).observe(stage);
      } else { visible = true; kick(); }
      document.addEventListener('visibilitychange', kick);
      setVars();
    }
  }

})();
