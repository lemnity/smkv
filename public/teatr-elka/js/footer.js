/* Сцена — the closing line fits the stage width: one row on wide screens, two rows on narrow ones */
(() => {
  'use strict';
  const kin = document.querySelector('[data-foot-kin]');
  if (!kin) return;
  const PARTS = [...kin.children].map((el) => ({ cls: el.className, text: el.textContent }));

  let rows = [], mode = 0, sw = null;
  function build(m) {
    mode = m;
    kin.textContent = '';
    const groups = m === 2 ? [[PARTS[0]], [PARTS[1]]] : [PARTS];
    rows = groups.map((g) => {
      const row = document.createElement('span');
      row.className = 'foot__row';
      g.forEach((p, i) => {
        if (i) row.appendChild(document.createTextNode(' '));
        const s = document.createElement('span');
        s.className = p.cls;
        s.textContent = p.text;
        row.appendChild(s);
      });
      kin.appendChild(row);
      return row;
    });
    sw = window.TE && TE.swell ? TE.swell(kin) : null;
  }
  function fit() {
    const W = kin.clientWidth;
    if (!W) return;
    const want = W < 720 ? 2 : 1;
    if (want !== mode) build(want);
    kin.querySelectorAll('.sw-l').forEach((l) => { l.style.width = ''; l.style.transform = ''; l.style.fontWeight = ''; l.style.webkitTextStroke = ''; });
    let fs = Infinity;
    for (const r of rows) {
      r.style.fontSize = '100px';
      fs = Math.min(fs, (W / (r.scrollWidth || 1)) * 100 * 0.97);
    }
    for (const r of rows) r.style.fontSize = `${fs.toFixed(2)}px`;
    if (sw) sw.refresh();
  }

  build(innerWidth < 760 ? 2 : 1);
  fit();
  const fonts = document.fonts;
  if (fonts && fonts.load) Promise.all([fonts.load('200 100px "Montserrat Alternates"'), fonts.load('800 100px "Montserrat Alternates"')]).then(() => fonts.ready).then(fit).catch(() => {});
  let rw = 0;
  if ('ResizeObserver' in window) {
    new ResizeObserver(() => { const w = kin.clientWidth; if (w && Math.abs(w - rw) > 1) { rw = w; fit(); } }).observe(kin);
  } else addEventListener('resize', fit);
})();
