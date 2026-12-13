# Театральная Ёлка 2027 — brief v3 «Стеклянный шар»

Redesign concept of https://театральная-ёлка.рф (ГАУК ТО «ТКТО», Тюмень). Russian-language static HTML/CSS/vanilla JS (ES modules allowed; Three.js from CDN allowed for the hero only). No frameworks, no build deps.

## Why v3
The client rejected v1 (dark navy night, gold gradient text, moon, snow — "ИИ-шаблон") and v2 (cream paper, serif display, terracotta, vintage toy theatre — "супер устаревший визуал, нету вов"). Both landed in generated-design clusters. v3 must feel **contemporary, bold, youthful (the main audience is 14–22 with the Пушкинская карта), fairy-tale and wow** — Awwwards-level craft, not a template.

## Concept
One unforgettable thing: **a giant real-time 3D glass Christmas bauble** (WebGL) hanging on a thread in the hero, swinging with physics, that refracts the enormous headline behind it with iridescent thin-film colour. Everything else is quiet, disciplined, confident typography on saturated spruce green, with candy-pink and tangerine accents (мандарины — the smell of Russian New Year).

## Tokens (public/teatr-elka/css/base.css — always use the vars)
--spruce #0E3B2E (main background) · --spruce-2 #164D3C (raised surface) · --needle #1F6B4F (lines, muted fills)
--frost #E6F4FF (main text on green) · --frost-2 #A9C9BE (secondary text)
--candy #FF5C93 (primary accent: CTAs, highlights) · --tangerine #FF9A1F (second accent, sparing) · --ink #06140F (text on light/candy)
Radii: hierarchy matters — big media 36px, controls 999px pill only for the main CTA, inputs 14px. No soft grey shadows; depth comes from colour and light.

## Type
- `--f-display: "Unbounded"` variable 200–900 — headlines; use weight as an expressive, animated axis (e.g. letters thicken near the cursor, weight sweeps on reveal).
- `--f-text: "Onest"` 400/500/600 — body and UI.
Type scale (rem): 0.875 · 1 · 1.25 · 1.6 · 2.4 · 3.6 · 5.6 · clamp hero up to ~14vw.
Body line-length ≤ 68ch, line-height 1.55.

## Hard NO (generated-design tells)
- ALL-CAPS tracked eyebrow labels above headings; "A · B · C" meta strings; "→" appended to buttons/links; "01/02/03" markers unless it is a real sequence (Пушкинская карта steps ARE a sequence — OK there only).
- Accenting a single word in a headline with italic/colour.
- Identical rounded card grids, gradient washes, glassmorphism panels, glow/neon, gold, moon, aurora, dot-snow, sparkle cursor trails.
- Fade-and-slide-up on every section. Motion must be either the single orchestrated hero moment or a direct response to the user's action/scroll position.

## Shared runtime: js/core.js → window.TE
`TE.reduce`, `TE.fine`, `TE.rand(a,b)`, `TE.clamp`, `TE.lerp`, `TE.reveal(el, cb?)` (adds `.is-in` once in view), `TE.onScroll(fn)` (rAF-throttled, fn(scrollY)), `TE.pointer` ({x,y} viewport, live).

## File contract
For part `<name>` write: `sites/teatr-elka/parts/<name>.html` (sections only), `public/teatr-elka/css/<name>.css` (selectors prefixed by your root class), `public/teatr-elka/js/<name>.js` (classic IIFE, or ES module if the file name ends `.module.js` — the build adds type="module" for those). Parts order: header, hero, pushka, afisha, team, partner, footer. Build: `node sites/teatr-elka/build.mjs` → `public/teatr-elka/index.html`. Preview server already running on public/: http://127.0.0.1:5181/teatr-elka/ . Overwrite any stale file with your names; never touch other builders' files or base.css/core.js/shell.html/build.mjs.

## Facts (use only these — never invent shows, dates, prices, addresses)
- «Театральная Ёлка 2027». Organizer ГАУК ТО «ТКТО» — Тюменское концертно-театральное объединение. Lines: «Встречаем Новый год с ТКТО», «Большие события, самые яркие встречи, эмоции и праздник».
- Пушкинская карта banners: «Для молодёжи от 14 до 22 лет!», «Билеты за счёт федерального бюджета!», «Просто пушка!», «Бесплатно!».
- Venues + VK: Тюменский Большой драматический театр — https://vk.com/teatrtkto · Тюменская филармония — https://vk.com/tyumenphilharmonic · Тюменский театр кукол — https://vk.com/kukli.kto72 · Дворец культуры «Нефтяник» — https://vk.com/club112508757 · Тобольский драматический театр (Тобольск) — https://vk.com/club20278120. Schedule & tickets: https://kto72.ru/
- Corporate: «Корпоративные заявки», «Незабываемый праздник для вашей команды», «Поход на спектакль, концерт, шоу-программу и экскурсию — досуг премиум-класса». Group form from 10 people: venue (5), organisation, contact person, guests, phone, e-mail, wishes, consent «Согласие на использование персональных данных». No backend → mailto: liliyapletneva@mail.ru with all fields.
- Cooperation: Лилия Плетнева, +7 912 920-68-88, liliyapletneva@mail.ru.
- Partner copy: «Стать партнёром», «О вас узнают!», «О вас заговорят!», «Вас увидят!», «Вот это да! Настоящее волшебство! Чудеса существуют! Бегом за билетами!», «И конечно же, предложение, от которого невозможно отказаться…», «Наши партнёры» (no logos exist).
- Game: http://newyeartkto.tilda.ws/game — «Для самых любопытных и любящих подарки».
- Socials: VK https://vk.com/ktotyumen · Telegram https://t.me/tktotyumen · MAX https://max.ru/id7203308040_gos · https://kto72.ru/
- Legal (verbatim): «Обращаем Ваше внимание на то, что Интернет-сайт ГАУК ТО «ТКТО» носит исключительно информационный характер и ни при каких условиях не является публичной офертой, определяемой положениями статьи 437 Гражданского кодекса Российской Федерации.» © 2026 ГАУК ТО «ТКТО».
Copy voice: plain, warm, active verbs, sentence case. Buttons say exactly what happens («Смотреть афишу», «Отправить заявку», «Написать Лилии»).

## Quality floor
360 → 1920 px; touch fallbacks for every drag; keyboard + visible focus (candy outline); prefers-reduced-motion = static end states; no console errors; pause rAF loops when tab hidden or element off-screen; WebGL must degrade to a static fallback if unavailable.
Verify in a NEW chrome-devtools page (tools via ToolSearch "select:mcp__plugin_ecc_chrome-devtools__new_page,..."): screenshots at 1440×900 and 390×844, console clean; close your page when done. Report files, interactions, known gaps. Do not commit.
