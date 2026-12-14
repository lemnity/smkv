/* venues — the five venues of the V forum. Tiles are whole modules; text never sits on a tile. */
(() => {
  'use strict';
  const K = window.K, KD = window.KD;
  const root = document.getElementById('venues');
  if (!K || !KD || !root) return;

  const pad2 = (n) => String(n).padStart(2, '0');
  const txt = (s) => K.nb(K.esc(s));
  const A = [315, 45, 135, 225, 0]; // gradient angle per venue, a calm 90° rhythm

  const [main, ...rest] = KD.venues;

  /* each tile keeps its motif and angle; hover turns it a quarter, clockwise */
  function tile(el, v, i) {
    el._v = { m: v.motif, a: A[i % A.length], rot: 0 };
    K.face(el, K.motif(v.motif, { a: el._v.a, rot: 0 }));
  }
  function turn(el) {
    if (K.reduce || el._busy) return;
    const v = el._v;
    v.rot = (v.rot + 1) % 4;
    K.swap(el, K.motif(v.m, { a: v.a, rot: v.rot }));
  }

  /* ---------- main venue ---------- */
  const box = root.querySelector('[data-main]');
  box.innerHTML =
    `<span class="vn-main__tile" aria-hidden="true"></span>` +
    `<p class="t-label vn-main__kind" data-reveal>${txt(main.kind)}</p>` +
    `<h3 class="vn-main__name" data-reveal style="--i:1">${txt(main.name)}</h3>` +
    `<span class="t-label vn-main__n" aria-hidden="true">01</span>`;
  const mainTile = box.querySelector('.vn-main__tile');
  tile(mainTile, main, 0);
  box.addEventListener('mouseenter', () => turn(mainTile));

  /* ---------- the other four ---------- */
  const list = root.querySelector('[data-list]');
  rest.forEach((v, k) => {
    const li = document.createElement('li');
    li.className = 'vn';
    li.setAttribute('data-reveal', '');
    li.style.setProperty('--i', k);
    li.innerHTML =
      `<span class="vn__tile" aria-hidden="true"></span>` +
      `<span class="t-label vn__n" aria-hidden="true">${pad2(k + 2)}</span>` +
      `<div class="vn__txt"><p class="t-label vn__kind">${txt(v.kind)}</p><h3 class="vn__name">${txt(v.name)}</h3></div>`;
    tile(li.querySelector('.vn__tile'), v, k + 1);
    li.addEventListener('mouseenter', () => turn(li.querySelector('.vn__tile')));
    list.append(li);
  });

  /* ---------- blocks snap to whole modules ---------- */
  const snapped = [root.querySelector('.venues__head'), ...list.children];
  function snap() {
    const m = K.grid.m;
    snapped.forEach((el, i) => {
      el.style.minHeight = '0px';
      if (i === 0 && K.grid.cols <= 4) { el.style.minHeight = ''; return; } // no gridlines on phones: the heading keeps its own height
      const h = el.offsetHeight;
      el.style.minHeight = Math.max(1, Math.ceil(h / m - 0.02)) * m + 'px';
    });
  }
  snap();
  K.onResize(snap);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(snap);
  addEventListener('load', snap);

  /* ---------- the map: our own vector base of central Tyumen (from OpenStreetMap), pins and links ----------
     No map library and no tile server: img/tyumen.svg (built from OSM data, Web Mercator at zoom 16) is inlined,
     scaled per zoom and moved on pan. Drag to pan, buttons to zoom.
     Pins share numbers with the list above; the list, the pins and the card select the same venue. */
  const mapEl = root.querySelector('[data-map]');
  if (mapEl) {
    const baseSvg = mapEl.querySelector('[data-base] svg'), labels = [...mapEl.querySelectorAll('[data-label]')], pinsEl = mapEl.querySelector('[data-pins]');
    const linksEl = mapEl.querySelector('[data-links]'), card = root.querySelector('[data-card]');
    const V = KD.venues;
    const T = 256, ZMIN = 13, ZMAX = 18;
    const B = baseSvg ? { x0: +baseSvg.dataset.x0, y0: +baseSvg.dataset.y0, z: +baseSvg.dataset.z, vb: baseSvg.viewBox.baseVal } : null;
    const world = (z) => T * 2 ** z;
    const proj = ([lat, lon], z) => {
      const s = Math.sin(lat * Math.PI / 180);
      return [(lon + 180) / 360 * world(z), (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * world(z)];
    };
    const km = (a, b) => {
      const r = Math.PI / 180, dLat = (b[0] - a[0]) * r, dLon = (b[1] - a[1]) * r;
      const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLon / 2) ** 2;
      return 2 * 6371 * Math.asin(Math.sqrt(h));
    };
    let z = 14, cx = 0, cy = 0, W = 0, H = 0, sel = 0, raf = 0;

    /* pins */
    const pins = V.map((v, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'vpin' + (i === 0 ? ' vpin--main' : '');
      b.setAttribute('aria-label', `${pad2(i + 1)}. ${v.name}, ${v.addr}`);
      b.innerHTML = `<span class="vpin__d" aria-hidden="true"></span><span class="vpin__n" aria-hidden="true">${pad2(i + 1)}</span>`;
      b.addEventListener('click', () => select(i));
      b.addEventListener('mouseenter', () => hi(i, true));
      b.addEventListener('mouseleave', () => hi(i, false));
      pinsEl.append(b);
      return b;
    });
    /* links from the main venue to the others */
    linksEl.innerHTML = V.slice(1).map((_, k) => `<line class="vmap__ln" style="--k:${k}" pathLength="1"/>`).join('');
    const lines = [...linksEl.querySelectorAll('line')];

    function fit() {
      const r = mapEl.getBoundingClientRect();
      W = r.width; H = r.height;
      const padX = Math.min(K.grid.m, W * .18), padY = Math.min(K.grid.m * .8, H * .2);
      for (z = ZMAX; z >= ZMIN; z--) {
        const p = V.map((v) => proj(v.ll, z));
        const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
        cx = (Math.max(...xs) + Math.min(...xs)) / 2; cy = (Math.max(...ys) + Math.min(...ys)) / 2;
        if (z === ZMIN || (Math.max(...xs) - Math.min(...xs) <= W - padX * 2 && Math.max(...ys) - Math.min(...ys) <= H - padY * 2)) break;
      }
      draw();
    }
    function zoom(d, ox = W / 2, oy = H / 2) {
      const nz = K.clamp(z + d, ZMIN, ZMAX);
      if (nz === z) return;
      const f = 2 ** (nz - z);
      // keep the point under (ox, oy) where it is
      const wx = cx - W / 2 + ox, wy = cy - H / 2 + oy;
      cx = wx * f - ox + W / 2; cy = wy * f - oy + H / 2;
      z = nz;
      mapEl.classList.remove('is-zoom'); void mapEl.offsetWidth; mapEl.classList.add('is-zoom');
      draw();
    }
    function draw() {
      raf = 0;
      const left = cx - W / 2, top = cy - H / 2;
      if (B) {
        const f = 2 ** (z - B.z);
        baseSvg.style.width = B.vb.width * f + 'px';
        baseSvg.style.height = B.vb.height * f + 'px';
        baseSvg.style.transform = `translate(${(B.x0 * f - left).toFixed(1)}px, ${(B.y0 * f - top).toFixed(1)}px)`;
        mapEl.style.setProperty('--zf', f);
      }
      labels.forEach((l) => { const [x, y] = proj(l.dataset.label.split(',').map(Number), z); l.style.transform = `translate(${(x - left).toFixed(1)}px, ${(y - top).toFixed(1)}px) translate(-50%, -50%)`; });
      const pts = V.map((v) => { const [x, y] = proj(v.ll, z); return [x - left, y - top]; });
      pins.forEach((b, i) => { b.style.transform = `translate(${pts[i][0].toFixed(1)}px, ${pts[i][1].toFixed(1)}px)`; });
      linksEl.setAttribute('viewBox', `0 0 ${W} ${H}`);
      lines.forEach((ln, k) => {
        ln.setAttribute('x1', pts[0][0]); ln.setAttribute('y1', pts[0][1]);
        ln.setAttribute('x2', pts[k + 1][0]); ln.setAttribute('y2', pts[k + 1][1]);
      });
    }
    const later = () => { if (!raf) raf = requestAnimationFrame(draw); };

    /* drag to pan (mouse: both axes; touch: sideways, the page keeps vertical scroll) */
    let drag = null;
    mapEl.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button, a')) return;
      drag = { x: e.clientX, y: e.clientY, cx, cy, id: e.pointerId };
      mapEl.setPointerCapture(e.pointerId);
      mapEl.classList.add('is-drag');
    });
    mapEl.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      cx = drag.cx - (e.clientX - drag.x); cy = drag.cy - (e.clientY - drag.y);
      later();
    });
    const end = () => { drag = null; mapEl.classList.remove('is-drag'); };
    mapEl.addEventListener('pointerup', end);
    mapEl.addEventListener('pointercancel', end);
    mapEl.addEventListener('dblclick', (e) => { if (e.target.closest('button, a')) return; const r = mapEl.getBoundingClientRect(); zoom(1, e.clientX - r.left, e.clientY - r.top); });
    mapEl.querySelectorAll('[data-zoom]').forEach((b) => b.addEventListener('click', () => zoom(+b.dataset.zoom)));
    mapEl.querySelector('[data-fit]').addEventListener('click', fit);

    /* one venue selected across the list, the pins and the card */
    const items = [box, ...list.children];
    function hi(i, on) {
      pins[i].classList.toggle('is-hi', on);
      items[i].classList.toggle('is-hi', on);
      lines.forEach((ln, k) => ln.classList.toggle('is-hi', on && (i === 0 || k === i - 1)));
    }
    function select(i, fromList, keep) {
      sel = i;
      pins.forEach((b, k) => { b.classList.toggle('is-sel', k === i); b.setAttribute('aria-pressed', String(k === i)); });
      items.forEach((el, k) => el.classList.toggle('is-sel', k === i));
      const v = V[i], d = i ? km(V[0].ll, v.ll) : 0;
      const [lat, lon] = v.ll;
      card.innerHTML =
        `<p class="t-label vmap__k"><span>${pad2(i + 1)}</span>${txt(v.kind)}</p>` +
        `<h3 class="vmap__name">${txt(v.name)}</h3>` +
        `<p class="vmap__addr">Тюмень, ${txt(v.addr)}</p>` +
        (i ? `<p class="t-label vmap__far">${d.toFixed(1).replace('.', ',')} км от отеля «Восток»</p>` : `<p class="t-label vmap__far">Здесь живут участники и идёт большая часть программы</p>`) +
        `<p class="vmap__go"><a class="link-arrow" href="https://yandex.ru/maps/?rtext=~${lat},${lon}&rtt=auto" target="_blank" rel="noopener">Маршрут <span class="arr" aria-hidden="true">↗</span></a>` +
        `<a class="link-arrow link-arrow--ink" href="https://yandex.ru/maps/?pt=${lon},${lat}&z=17&l=map" target="_blank" rel="noopener">На Яндекс Картах <span class="arr" aria-hidden="true">↗</span></a></p>`;
      // keep the pin inside the view
      const [x, y] = proj(v.ll, z), mx = W * .15, my = H * .15;
      const sx = x - (cx - W / 2), sy = y - (cy - H / 2);
      if (!keep && (sx < mx || sx > W - mx || sy < my || sy > H - my)) { cx = x; cy = y; draw(); }
      if (fromList && !K.inView(mapEl, -H * .3)) mapEl.scrollIntoView({ block: 'center', behavior: K.reduce ? 'auto' : 'smooth' });
    }
    items.forEach((el, i) => {
      el.style.cursor = 'pointer';
      el.addEventListener('click', () => select(i, true));
      el.addEventListener('mouseenter', () => hi(i, true));
      el.addEventListener('mouseleave', () => hi(i, false));
    });

    let shown = false;
    K.visible(mapEl, (v) => { if (v && !shown) { shown = true; fit(); select(0, false, true); mapEl.classList.add('is-in'); } }, '300px');
    K.onResize(() => { if (shown) { const was = [cx / world(z), cy / world(z)]; const r = mapEl.getBoundingClientRect(); W = r.width; H = r.height; cx = was[0] * world(z); cy = was[1] * world(z); draw(); } });
  }
})();
