/* footer — links from KD and the tile band along the top edge */
(() => {
  'use strict';
  const K = window.K, KD = window.KD;
  const ftr = document.querySelector('.ftr');
  if (!ftr || !K || !KD) return;
  const $ = (k) => ftr.querySelector(`[data-ftr="${k}"]`);
  const ext = (url, text) => `<a href="${K.esc(url)}" target="_blank" rel="noopener">${K.esc(text)}</a>`;

  $('when').textContent = `${KD.forum.when} · ${KD.forum.city}`;
  $('org').innerHTML = ext(KD.forum.organizer.url, KD.forum.organizer.name);
  $('vk').innerHTML = ext(KD.forum.vk, KD.forum.vk.replace(/^https?:\/\//, ''));
  $('pdf').innerHTML = KD.past.pdf.map((p) => `<li>${ext(p.url, p.label)}</li>`).join('');

  /* band: red rises from the footer — every gradient is full red at the bottom edge */
  const band = ftr.querySelector('.ftr__band');
  const SEQ = [['fade', 0], ['disc', 0], ['fade', 0], ['ddisc', 0], ['fade', 0], ['play', 3], ['fade', 0], ['dframe', 0]];
  const tile = (i, shift = 0) => {
    const [m, rot] = SEQ[(i + shift) % SEQ.length];
    return K.motif(m, { rot, a: (270 - rot * 90 + 360) % 360 });
  };
  let cells = [];
  function build() {
    const n = K.grid.cols * 2;
    band.textContent = '';
    cells = [];
    for (let i = 0; i < n; i++) {
      const s = document.createElement('span');
      K.face(s, tile(i));
      let q = 0;
      s.addEventListener('mouseenter', () => { q += 1; K.swap(s, tile(i, shift + q)); });
      band.appendChild(s);
      cells.push(s);
    }
  }
  build();
  K.onResize(build);

  // one wave across the band when the footer comes into view
  let shift = 0, waved = false;
  if (!K.reduce) K.visible(band, (vis) => {
    if (!vis || waved) return;
    waved = true;
    shift += 4;
    cells.forEach((c, i) => K.swap(c, tile(i, shift), 200 + i * 45));
  });
})();
