/* Партнёрам — kinetic lines that swell under the cursor (TE.swell), the company name set like a credit, dialog */
(() => {
  'use strict';
  const root = document.querySelector('.partner');
  if (!root) return;
  const TE = window.TE || { reduce: false, fine: true, clamp: (v, a, b) => Math.min(b, Math.max(a, v)), pointer: { x: -1e4, y: -1e4 }, onScroll() {} };
  const clamp = TE.clamp;

  /* ---------- kinetic lines: each fills the column at its rest weight; letters swell under the cursor (TE.swell) ---------- */
  const kin = root.querySelector('.partner__kin');
  const REST = [200, 300, 400, 600, 700, 800, 900];
  const lines = [...kin.querySelectorAll('.partner__line')].map((el) => {
    const want = Number(el.dataset.rest) || 400;
    el.style.fontWeight = String(REST.reduce((a, b) => (Math.abs(b - want) < Math.abs(a - want) ? b : a)));
    return { el, sw: TE.swell ? TE.swell(el) : null };
  });
  function fit() {
    const W = kin.clientWidth;
    if (!W) return;
    for (const L of lines) {
      L.el.querySelectorAll('.sw-l').forEach((s) => { s.style.width = ''; s.style.transform = ''; s.style.fontWeight = ''; s.style.webkitTextStroke = ''; });
      L.el.style.fontSize = '100px';
      const range = document.createRange();
      range.selectNodeContents(L.el);
      const nat = range.getBoundingClientRect().width || 1;
      L.el.style.fontSize = `${((W / nat) * 100 * 0.94).toFixed(2)}px`;
      if (L.sw) L.sw.refresh();
    }
  }

  /* ---------- the name, painted as a stencil between the lines ---------- */
  const input = root.querySelector('#partnerName');
  const stencil = root.querySelector('.partner__stencil');
  const out = root.querySelector('[data-partner-name]');
  const PH = 'Здесь будет ваше имя';
  const ghost = document.createElement('span');
  ghost.className = 'partner__ghost';
  ghost.setAttribute('aria-hidden', 'true');
  root.appendChild(ghost);
  let shown = '';

  function sizeName(text) {
    const avail = stencil.clientWidth;
    if (!avail) return;
    ghost.textContent = text;
    const w100 = ghost.getBoundingClientRect().width || 1;
    const max = clamp(avail * 0.105, 34, 132);
    const min = clamp(avail * 0.075, 26, 44);
    const fit = (avail / w100) * 100 * 0.97;
    const wrap = fit < min;
    out.classList.toggle('is-wrap', wrap);
    out.style.fontSize = `${(wrap ? min : Math.min(max, fit)).toFixed(1)}px`;
  }
  function renderName() {
    const v = input.value.replace(/\s+/g, ' ').replace(/^ /, '');
    const empty = !v.trim();
    if (empty) {
      out.classList.add('is-empty');
      out.textContent = PH;
      shown = '';
      sizeName(PH);
      return;
    }
    if (out.classList.contains('is-empty')) { out.classList.remove('is-empty'); out.textContent = ''; shown = ''; }
    const a = [...shown], b = [...v];
    let k = 0;
    while (k < a.length && k < b.length && a[k] === b[k]) k++;
    // rebuild from the first changed char; normal spaces keep natural line breaking
    while (out.childNodes.length > k) out.removeChild(out.lastChild);
    for (let i = k; i < b.length; i++) {
      if (b[i] === ' ') { out.appendChild(document.createTextNode(' ')); continue; }
      const s = document.createElement('span');
      s.className = TE.reduce ? 'partner__ch' : 'partner__ch is-new';
      s.textContent = b[i];
      out.appendChild(s);
    }
    shown = v;
    sizeName(v);
  }
  input.addEventListener('input', renderName);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); });

  /* ---------- dialog ---------- */
  const dlg = root.querySelector('#partnerDlg');
  const mails = [...root.querySelectorAll('[data-partner-mail]')];
  let opener = null;
  function mailHref() {
    const name = input.value.trim();
    const subject = 'Партнёрство — Театральная Ёлка 2027';
    const body = name ? `Здравствуйте, Лилия!\r\n\r\nМы — ${name}. Хотим стать партнёром Театральной Ёлки 2027.\r\n\r\n` : 'Здравствуйте, Лилия!\r\n\r\nХотим стать партнёром Театральной Ёлки 2027.\r\n\r\n';
    return `mailto:liliyapletneva@mail.ru?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }
  function openDlg(e) {
    opener = e.currentTarget;
    const href = mailHref();
    mails.forEach((a) => { a.href = href; });
    if (typeof dlg.showModal === 'function') { if (!dlg.open) dlg.showModal(); }
    else dlg.setAttribute('open', '');
  }
  root.querySelectorAll('[data-partner-open]').forEach((b) => b.addEventListener('click', openDlg));
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { if (opener && document.contains(opener)) opener.focus(); });

  /* ---------- init after fonts ---------- */
  const init = () => { fit(); renderName(); };
  init();
  const fonts = document.fonts;
  if (fonts && fonts.load) {
    Promise.all([fonts.load('200 100px "Montserrat Alternates"'), fonts.load('400 100px "Montserrat Alternates"'), fonts.load('700 100px "Montserrat Alternates"')])
      .then(() => fonts.ready).then(init).catch(() => {});
  }
  let rw = 0;
  if ('ResizeObserver' in window) {
    new ResizeObserver(() => { const w = kin.clientWidth; if (w && Math.abs(w - rw) > 1) { rw = w; init(); } }).observe(kin);
  } else addEventListener('resize', init);
})();
