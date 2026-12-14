/* program — «Как устроен форум»: the 2025 week as one picture.
   Five day columns, two programme bars laid on them (КОФТО_Ю Mon–Wed, КОФТО Wed–Fri), Wednesday as the relay.
   Phones get the same week as a plain list by day. Then four numbers and the way to the hour-by-hour schedule. */
(() => {
  'use strict';
  const K = window.K, KD = window.KD;
  const sec = document.getElementById('program');
  if (!K || !KD || !sec || !KD.week) return;
  const $ = (s) => sec.querySelector(s);
  const txt = (s) => K.nb(K.esc(s));
  const W = KD.week;
  const TR = {
    y: { name: 'КОФТО_Ю', about: 'Молодёжная программа', motif: 'ring' },
    k: { name: 'КОФТО', about: 'Основная программа', motif: 'ddisc' },
  };
  const span = (id) => { const i = W.map((d, k) => (d[id] ? k : -1)).filter((k) => k >= 0); return [i[0], i[i.length - 1]]; };
  const month = 'апреля';

  /* ---------- desktop / tablet: the week as a chart ---------- */
  const wk = $('[data-wk]');
  let html = '<span class="wk__corner t-label" aria-hidden="true">2025</span>';
  W.forEach((d, i) => {
    const relay = d.y && d.k;
    html += `<span class="wk__col${relay ? ' is-relay' : ''}" style="--c:${i}" aria-hidden="true"></span>` +
      `<div class="wk__day" style="--c:${i}">` +
      (relay ? '<span class="wk__relay t-label">эстафета</span>' : '') +
      `<span class="wk__wd t-label">${d.wd}</span><b class="wk__d">${d.d}</b></div>`;
  });
  ['y', 'k'].forEach((id, r) => {
    const [a, b] = span(id), t = TR[id];
    const n = b - a + 1;
    html += `<div class="wk__row t-label" style="--r:${r}"><span class="wk__tile" data-motif-tr="${id}" aria-hidden="true"></span>` +
      `<span><b>${t.name}</b><br>${t.about}</span></div>`;
    html += `<div class="wk__bar wk__bar--${id}" style="--r:${r};--a:${a};--n:${n}" data-reveal>` +
      `<span class="wk__bar-name">${t.name}</span><span class="wk__bar-len">${n} ${n === 1 ? 'день' : n < 5 ? 'дня' : 'дней'} · ${W[a].d}–${W[b].d} ${month}</span></div>`;
    W.forEach((d, i) => {
      if (!d[id]) return;
      const part = d[id + 'Part'];
      html += `<p class="wk__cell wk__cell--${id}" style="--r:${r};--c:${i}" data-reveal>` +
        (part ? `<span class="wk__part t-label">${part}</span>` : '') + `${txt(d[id])}</p>`;
    });
  });
  wk.innerHTML = html;
  wk.querySelectorAll('[data-motif-tr]').forEach((el) => K.face(el, K.motif(TR[el.dataset.motifTr].motif, { a: 90 })));

  /* ---------- phones: the same week as a list ---------- */
  $('[data-wk-list]').innerHTML = W.map((d) => `
    <li class="wkl${d.y && d.k ? ' is-relay' : ''}" data-reveal>
      <p class="wkl__day"><b>${d.d}</b><span class="t-label">${d.wd} · ${month}</span>${d.y && d.k ? '<span class="t-label wkl__relay">эстафета</span>' : ''}</p>
      ${['y', 'k'].filter((id) => d[id]).map((id) => `
        <p class="wkl__it wkl__it--${id}"><span class="wkl__tag">${TR[id].name}${d[id + 'Part'] ? ' · ' + d[id + 'Part'] : ''}</span>${txt(d[id])}</p>`).join('')}
    </li>`).join('');

  /* ---------- numbers ---------- */
  const plural = (n, f) => f[(n % 10 === 1 && n % 100 !== 11) ? 0 : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) ? 1 : 2];
  const nums = [
    [W.length, ['день', 'дня', 'дней']],
    [Object.keys(TR).length, ['программа', 'программы', 'программ']],
    [(KD.venues || []).length, ['площадка', 'площадки', 'площадок']],
    [(KD.speakers || []).length, ['спикер', 'спикера', 'спикеров']],
  ].filter(([n]) => n);
  $('[data-nums]').innerHTML = nums.map(([n, f], i) => `<li data-reveal style="--i:${i}"><b>${n}</b><span class="t-label">${plural(n, f)}</span></li>`).join('');

  /* ---------- printed programmes ---------- */
  $('[data-pdf]').innerHTML = (KD.past.pdf || []).map((p) =>
    `<a class="link-arrow" href="${K.esc(p.url)}" target="_blank" rel="noopener">${txt(p.label)} <span class="arr" aria-hidden="true">↗</span></a>`).join('');
})();
