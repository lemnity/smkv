/* TE.swell(el): letters of a big headline swell under the cursor.
   Montserrat Alternates ships only static weights, so the swell is built from three parts:
   a smooth scale, a smooth -webkit-text-stroke in currentColor for continuous thickening,
   and a weight step that only snaps in near the peak (the stroke drops by the same amount, so the step is hidden).
   Letter boxes keep their rest width: nothing reflows while letters swell.
   Usage: const s = TE.swell(el); s.refresh() after the headline changes size; TE.swell(el) again after its DOM is rebuilt. */
(() => {
  'use strict';
  const TE = window.TE;
  if (!TE) return;
  const clamp = TE.clamp;

  // approximate vertical stem of Montserrat Alternates, em, per loaded weight
  const STEM = { 200: 0.042, 300: 0.062, 400: 0.084, 600: 0.116, 700: 0.134, 800: 0.152, 900: 0.170 };
  const WEIGHTS = [200, 300, 400, 600, 700, 800, 900];
  const SNAP_FROM = 0.55; // the weight may step only past this point of the swell

  const all = new Map(); // el -> instance
  const touch = { x: -1e4, y: -1e4, until: 0 };
  let raf = 0, lastMove = 0;

  function split(el) {
    const letters = [];
    const walk = (node) => {
      for (const child of [...node.childNodes]) {
        if (child.nodeType === 1) {
          if (child.classList.contains('vh') || child.classList.contains('sw-l')) continue;
          walk(child);
          continue;
        }
        if (child.nodeType !== 3 || !child.nodeValue) continue;
        const frag = document.createDocumentFragment();
        for (const tok of child.nodeValue.split(/([ \t\n\r]+)/)) {
          if (!tok) continue;
          if (/^[ \t\n\r]+$/.test(tok)) { frag.appendChild(document.createTextNode(' ')); continue; }
          const word = document.createElement('span');
          word.className = 'sw-w';
          for (const ch of tok) {
            const s = document.createElement('span');
            s.className = 'sw-l';
            s.textContent = ch;
            word.appendChild(s);
            letters.push(s);
          }
          frag.appendChild(word);
        }
        child.replaceWith(frag);
      }
    };
    walk(el);
    return letters;
  }

  function create(el) {
    const old = all.get(el);
    if (old) old.dispose();

    if (!el.hasAttribute('aria-hidden') && !el.hasAttribute('aria-label') && !el.querySelector('.vh')) {
      el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    }
    const spans = el.querySelector('.sw-l') ? [...el.querySelectorAll('.sw-l')] : split(el);
    spans.forEach((s) => { if (!s.closest('[aria-hidden="true"]')) s.parentNode.setAttribute('aria-hidden', 'true'); });
    el.classList.add('sw');

    const n = spans.length;
    const L = {
      el, spans, n,
      t: new Float32Array(n), v: new Float32Array(n),
      base: new Uint16Array(n), peak: new Uint16Array(n), gain: new Float32Array(n), sc: new Float32Array(n),
      ox: new Float32Array(n), oy: new Float32Array(n), fs: new Float32Array(n), wnow: new Uint16Array(n),
      inView: false, ro: null, io: null,
    };

    L.measure = () => {
      for (const s of spans) { s.style.width = ''; s.style.fontWeight = ''; s.style.transform = ''; s.style.webkitTextStroke = ''; }
      const er = el.getBoundingClientRect();
      const rects = spans.map((s) => s.getBoundingClientRect());
      spans.forEach((s, i) => {
        const cs = getComputedStyle(s);
        const w = WEIGHTS.reduce((a, b) => (Math.abs(b - cs.fontWeight) < Math.abs(a - cs.fontWeight) ? b : a));
        const heavy = w >= 700;
        L.base[i] = w; L.wnow[i] = w;
        L.peak[i] = heavy ? 900 : 600;
        L.gain[i] = STEM[L.peak[i]] - STEM[w] + (heavy ? 0.008 : 0); // heavy letters go a touch past 900
        L.sc[i] = heavy ? 0.07 : 0.06; // a gentle lift; neighbours keep their boxes
        L.fs[i] = parseFloat(cs.fontSize) || 16;
        const r = rects[i];
        L.ox[i] = r.left - er.left + r.width / 2;
        L.oy[i] = r.top - er.top + r.height * 0.58;
        s.style.width = `${r.width.toFixed(2)}px`; // the box keeps its rest width
        L.t[i] = 0; L.v[i] = 0;
      });
    };

    L.paint = (i) => {
      const t = L.t[i], s = spans[i];
      if (t < 0.002) {
        if (L.wnow[i] !== L.base[i]) { s.style.fontWeight = ''; L.wnow[i] = L.base[i]; }
        s.style.transform = ''; s.style.webkitTextStroke = ''; s.style.removeProperty('--sw');
        return;
      }
      const g = L.gain[i] * t; // thickness to add, em
      let w = L.base[i];
      if (t > SNAP_FROM) {
        for (const k of WEIGHTS) if (k > w && k <= L.peak[i] && STEM[k] - STEM[L.base[i]] <= g) w = k;
      }
      const stroke = Math.max(0, g - (STEM[w] - STEM[L.base[i]]));
      if (w !== L.wnow[i]) { s.style.fontWeight = w === L.base[i] ? '' : String(w); L.wnow[i] = w; }
      s.style.webkitTextStroke = stroke > 0.0006 ? `${stroke.toFixed(4)}em currentColor` : '';
      s.style.transform = `translateY(${(-0.02 * t).toFixed(4)}em) scale(${(1 + L.sc[i] * t).toFixed(4)})`;
      s.style.setProperty('--sw', t.toFixed(3)); // swell amount 0..1, for per-letter effects in CSS
    };

    // returns true while anything still moves
    L.step = (now) => {
      const er = el.getBoundingClientRect();
      let px = -1e4, py = -1e4, amp = 1;
      if (now < touch.until) { px = touch.x; py = touch.y; amp = 0.6; }
      else if (TE.fine) { px = TE.pointer.x; py = TE.pointer.y; }
      let moving = false;
      for (let i = 0; i < n; i++) {
        const R = clamp(L.fs[i] * 1.25, 56, 260);
        const dx = px - (er.left + L.ox[i]), dy = (py - (er.top + L.oy[i])) * 1.25;
        let target = amp * Math.exp(-(dx * dx + dy * dy) / (R * R));
        if (target < 0.004) target = 0;
        const t = L.t[i];
        // soft spring: no overshoot to speak of, eases in and out
        L.v[i] = L.v[i] * 0.7 + (target - t) * 0.1;
        let nt = t + L.v[i];
        if (Math.abs(target - nt) < 0.001 && Math.abs(L.v[i]) < 0.001) { nt = target; L.v[i] = 0; } else moving = true;
        nt = clamp(nt, 0, 1);
        if (nt !== t) { L.t[i] = nt; L.paint(i); }
      }
      return moving;
    };

    L.refresh = () => { L.measure(); kick(); };
    L.dispose = () => {
      if (L.ro) L.ro.disconnect();
      if (L.io) L.io.disconnect();
      all.delete(el);
    };

    all.set(el, L);
    if (TE.reduce) return { refresh() {}, dispose: L.dispose };

    L.measure();
    let rw = el.clientWidth, rh = el.clientHeight;
    if ('ResizeObserver' in window) {
      L.ro = new ResizeObserver(() => {
        const w = el.clientWidth, h = el.clientHeight;
        if (Math.abs(w - rw) > 1 || Math.abs(h - rh) > 1) { rw = w; rh = h; L.measure(); }
      });
      L.ro.observe(el);
    }
    el.addEventListener('animationend', () => L.measure()); // entrance animations move the letters
    if ('IntersectionObserver' in window) {
      L.io = new IntersectionObserver((es) => { for (const e of es) L.inView = e.isIntersecting; }, { rootMargin: '60px 0px' });
      L.io.observe(el);
    } else L.inView = true;
    return { refresh: L.refresh, dispose: L.dispose };
  }

  function frame(now) {
    raf = 0;
    let moving = false;
    for (const L of all.values()) if (L.inView && L.step(now)) moving = true;
    if (!document.hidden && (moving || now - lastMove < 200)) raf = requestAnimationFrame(frame);
  }
  function kick() {
    if (TE.reduce) return;
    lastMove = performance.now();
    if (!raf) raf = requestAnimationFrame(frame);
  }

  if (!TE.reduce) {
    addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') { touch.x = e.clientX; touch.y = e.clientY; touch.until = performance.now() + 650; }
      kick();
    }, { passive: true });
    addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') return;
      touch.x = e.clientX; touch.y = e.clientY; touch.until = performance.now() + 650;
      kick();
    }, { passive: true });
    addEventListener('scroll', kick, { passive: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { for (const L of all.values()) L.measure(); });
    addEventListener('te:loaded', () => { for (const L of all.values()) L.measure(); });
  }

  TE.swell = create;

  // the big headlines; partner and footer build their own lines and call TE.swell themselves
  const ready = () => {
    document.querySelectorAll('.hero__title, .pushka__title, .afisha__title, .team__title').forEach((el) => create(el));
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready, { once: true });
  else ready();
})();
