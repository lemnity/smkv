/* program — tracks, formats and the week of the V forum from KD; track filter (aria-pressed) that lights matching items. */
(() => {
  'use strict';
  const K = window.K, KD = window.KD;
  const sec = document.getElementById('program');
  if (!K || !KD || !sec) return;
  const $ = (s) => sec.querySelector(s);
  const { esc, nb } = K;

  /* one motif per track, the same everywhere in the section (legend = tiles) */
  const MOTIF = { y: 'ring', k: 'ddisc', all: 'bow' };
  const track = Object.fromEntries(KD.tracks.map((t) => [t.id, t]));
  const days = KD.days2025;
  const month = (KD.past.dates.match(/[а-я]+/i) || [''])[0]; // «апреля»
  const range = (ds) => (ds.length > 1 ? `${ds[0]}–${ds[ds.length - 1]}` : `${ds[0]}`) + ' ' + month;
  const daysOf = (id) => days.filter((d) => d.t.some(([t]) => t === id)).map((d) => d.d);

  /* ---------- tracks ---------- */
  $('[data-tracks]').innerHTML = KD.tracks.map((t) => `
    <article class="trk" data-reveal>
      <span class="trk__tile" data-tile="${t.id}" aria-hidden="true"></span>
      <h3 class="trk__name">${esc(t.name)}</h3>
      <div class="trk__meta">
        <p class="trk__about">${esc(t.about)}</p>
        ${t.note ? `<span class="tag tag--line">${esc(t.note)}</span>` : ''}
        <p class="trk__when">В 2025 году — <b>${esc(range(daysOf(t.id)))}</b></p>
      </div>
    </article>`).join('');
  sec.querySelectorAll('.trk__tile').forEach((el) => K.face(el, K.motif(MOTIF[el.dataset.tile], { a: 90 })));

  /* ---------- formats: size = number of days of the 2025 week that had it ---------- */
  const items = (d) => d.t.flatMap(([, list]) => list);
  const count = (f) => days.filter((d) => items(d).some((x) => x.startsWith(f))).length;
  const dayWord = (n) => (n === 1 ? 'день' : n < 5 ? 'дня' : 'дней');
  $('[data-formats]').innerHTML = KD.formats.map((f) => {
    const c = count(f);
    return `<li class="fmt" style="--c:${c}" data-fmt="${esc(f)}">${esc(nb(f))}${c ? `<small>${c} ${dayWord(c)}</small>` : ''}</li>`;
  }).join('');

  /* ---------- the week ---------- */
  $('[data-dates]').textContent = KD.past.dates;
  const week = $('[data-week]');
  week.innerHTML = days.map((d) => {
    const ids = d.t.map(([t]) => t);
    const m = ids.length > 1 ? MOTIF.all : MOTIF[ids[0]];
    return `<li class="day" data-tracks="${ids.join(' ')}">
      <span class="day__tile" data-m="${m}" aria-hidden="true"></span>
      <div class="day__body">
        <h4><span class="day__num">${d.d}</span><span class="day__wd t-label">${esc(d.wd)}</span></h4>
        ${d.t.map(([t, list]) => `<div class="grp" data-track="${t}">
          <span class="tag${t === 'y' ? ' tag--line' : ''}">${esc(track[t].name)}</span>
          <ul>${list.map((x) => {
            const [name, place] = x.split(' · ');
            return `<li data-item="${esc(name)}">${esc(nb(name))}${place ? `<em>${esc(nb(place))}</em>` : ''}</li>`;
          }).join('')}</ul>
        </div>`).join('')}
      </div>
    </li>`;
  }).join('');
  const dayTiles = [...week.querySelectorAll('.day__tile')];
  dayTiles.forEach((el) => K.face(el, K.motif(el.dataset.m, { a: 90 })));

  /* ---------- formats → week: hovering a format lights its items ---------- */
  const lis = [...week.querySelectorAll('li[data-item]')];
  sec.querySelectorAll('.fmt').forEach((chip) => {
    const f = chip.dataset.fmt;
    chip.addEventListener('pointerenter', () => lis.forEach((li) => li.classList.toggle('is-hit', li.dataset.item.startsWith(f))));
    chip.addEventListener('pointerleave', () => lis.forEach((li) => li.classList.remove('is-hit')));
  });

  /* ---------- filter ---------- */
  const OPTS = [['all', 'Вся неделя'], ...KD.tracks.slice().reverse().map((t) => [t.id, t.name])];
  const bar = $('[data-filter]');
  bar.innerHTML = OPTS.map(([id, label]) =>
    `<button type="button" class="flt" data-f="${id}" aria-pressed="${id === 'all'}"><span class="flt__ic" data-m="${MOTIF[id]}"></span>${esc(label)}</button>`).join('');
  bar.querySelectorAll('.flt__ic').forEach((el) => { K.face(el, K.motif(el.dataset.m, { a: 135 })); el.setAttribute('aria-hidden', 'true'); });

  const dayEls = [...week.querySelectorAll('.day')];
  function apply(id) {
    bar.querySelectorAll('.flt').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.f === id)));
    if (id === 'all') sec.removeAttribute('data-f'); else sec.dataset.f = id;
    let first = null, n = 0;
    dayEls.forEach((day, i) => {
      const on = id === 'all' || day.dataset.tracks.split(' ').includes(id);
      day.classList.toggle('is-off', !on);
      if (on) {
        if (!first) first = day;
        const t = dayTiles[i];
        K.swap(t, K.motif(t.dataset.m, { a: 90 }), n++ * 80);
      }
    });
    // on the scroll strip (tablet, mobile) bring the first matching day to the grid line
    if (first && week.scrollWidth > week.clientWidth + 1) {
      week.scrollTo({ left: first.offsetLeft - dayEls[0].offsetLeft, behavior: K.reduce ? 'auto' : 'smooth' });
    }
  }
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('.flt');
    if (b) apply(b.dataset.f);
  });

  /* ---------- pdf ---------- */
  $('[data-pdf]').innerHTML = KD.past.pdf.map((p) =>
    `<a class="link-arrow" href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.label)} <span class="arr" aria-hidden="true">↗</span></a>`).join('');

  /* ---------- tiles: hover turns the gradient (feedback only) ---------- */
  sec.querySelectorAll('.trk__tile, .day__tile').forEach((el) => {
    let a = 90;
    el.addEventListener('pointerenter', () => {
      const m = el.dataset.tile ? MOTIF[el.dataset.tile] : el.dataset.m;
      if (K.swap(el, K.motif(m, { a: a + 90 }))) a += 90;
    });
  });
})();
