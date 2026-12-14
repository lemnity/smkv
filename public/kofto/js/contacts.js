/* contacts — rendered from KD.contacts, plus the forum news card */
(() => {
  'use strict';
  const K = window.K, KD = window.KD;
  const sec = document.querySelector('.contacts');
  if (!sec || !K || !KD) return;
  const list = sec.querySelector('.contacts__list');
  const SET = ['ddisc', 'dframe', 'disc', 'ring', 'fade', 'play'];
  const ANG = [135, 180, 225, 270, 315, 90];

  const items = KD.contacts.map((c) => ({
    role: c.role, name: c.name,
    href: c.mail ? 'mailto:' + c.mail : 'tel:' + c.tel,
    text: c.mail || c.telText || c.tel,
  }));
  const vkText = KD.forum.vk.replace(/^https?:\/\//, '');

  list.innerHTML = items.map((c, i) =>
    `<li class="contacts__card" data-reveal style="--i:${i}">` +
      `<span class="contacts__tile" data-i="${i}"></span>` +
      `<div class="contacts__body"><p class="contacts__role t-label">${K.esc(c.role)}</p>` +
      `<p class="contacts__name">${K.esc(K.nb(c.name))}</p>` +
      `<a class="contacts__link" href="${K.esc(c.href)}">${K.esc(c.text)}</a></div></li>`).join('') +
    `<li class="contacts__card contacts__card--vk" data-reveal style="--i:${items.length}">` +
      `<span class="contacts__tile" data-i="${items.length}"></span>` +
      `<div class="contacts__body"><p class="contacts__role t-label">Новости форума</p>` +
      `<p class="contacts__name">Сообщество форума ВКонтакте</p>` +
      `<a class="contacts__link" href="${K.esc(KD.forum.vk)}" target="_blank" rel="noopener">${K.esc(vkText)} <span class="arr" aria-hidden="true">→</span></a></div></li>`;

  const tiles = [...list.querySelectorAll('.contacts__tile')];
  tiles.forEach((t, i) => K.face(t, K.motif(SET[i % SET.length], { a: ANG[i % ANG.length] })));

  // hover / focus: the card's tile turns a quarter (flip to the same motif, rotated)
  list.querySelectorAll('.contacts__card').forEach((card, i) => {
    let q = 0;
    const turn = () => { q = (q + 1) % 4; K.swap(tiles[i], K.motif(SET[i % SET.length], { a: ANG[i % ANG.length], rot: q })); };
    card.addEventListener('mouseenter', turn);
    card.addEventListener('focusin', turn);
  });
})();
