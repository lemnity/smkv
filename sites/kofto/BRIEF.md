# VII КОФТО · 2027 — brief and design system

Promo page for the VII Культурно-образовательный форум Тюменской области (КОФТО), April 2027, Tyumen.
Live at https://lemnity.github.io/smkv/kofto/ (GitHub Pages from branch `feat/mui-redesign`).

## Facts, and what we do not know

- 2025 was the **V** forum («V КОФТО: Территория смыслов», Тюмень, 14–18 апреля 2025). Annual → 2027 is the **VII** forum.
- 2027 dates, programme, speakers and venues are **not published**. The page says «Апрель 2027 · Тюмень · даты объявим». Never invent 2027 dates, names, numbers, prices, quotes or partners.
- Everything about 2025 is shown as the record of the V forum («Как это было в 2025», «Спикеры V форума»), never as the 2027 line-up.
- Data lives in `js/data.js` (`window.KD`) — use it, do not retype it.
- **No people**: no photos, no faces, no silhouettes. People are shown by a generated sign (`K.sign(name)`).
- Slogan the forum used: «Расширяя горизонты». Organizer: Департамент культуры Тюменской области (https://depkult.admtyumen.ru/). News: https://vk.com/culture_forum.

## Direction: «Модуль»

The forum's press wall is a grid of equal squares. The page is that grid, taken seriously: **one module, everything snaps to it.** Clean, Swiss, confident, generous white space, big type, red as the only colour, motion that is choreographed (waves, wipes, assemblies), never random noise.

Outdated things we do not do: random words scattered on tiles, outlined text (`-webkit-text-stroke`), pink blurred glass headers, borders around every card, rows of identical big boxes, 30-item plain lists, condensed Roboto, decoration overlapping text, endless ambient animation everywhere.

## The module grid (non-negotiable)

`core.js` sets on `:root`: `--cols` (12 at ≥1100px, 8 at 641–1099, 4 at ≤640), `--vw` (clientWidth in px) and `--m` = one module (`--vw / --cols`, a square cell).

- Every section is full-bleed and lays out on `display:grid; grid-template-columns: repeat(var(--cols), var(--m))` — use the helper class `.grid` from base.css.
- Place things with `grid-column` / `grid-row` in whole modules. Rows: `grid-auto-rows: var(--m)` where the section is a tile field, or `auto` rows for text, but vertical section padding is always whole or half modules: `padding-block: var(--m)` (or `calc(var(--m) * .5)` on mobile).
- Text inside a cell gets inner padding `var(--pad)` (≈ 0.2 m, clamped 14–28px). Left text edges therefore sit exactly `--pad` from a module line, everywhere on the page.
- Tiles are always exactly one module (or whole multiples). Never scale a tile to an arbitrary px size.
- `.gridlines` on a section draws the faint module grid behind it (optional; use on 2–3 sections, not all).
- Mobile (4 cols) must work: decide which modules a block spans at each `--cols` with media queries `(max-width:1099px)` and `(max-width:640px)`.

## Colour

`--red #e10102`, `--ink #0f0f12`, `--white #fff`, `--mute #6b6b72`, `--line rgba(15,15,18,.08)`.
Sections are either **light** (`.s-light`, white) or **dark** (`.s-dark`, ink). Each sets `--bg`, `--fg` and `--cut` (the colour tiles are cut with = the section background, so circles and diamonds are clean holes, never grey). A tile placed on another surface must set `--cut` to that surface. On dark, the red gradients fade into black and glow — use dark for 2 sections (programme + finale), not more.

## Type

One family: **Onest** (variable 100–900), loaded by `css/fonts.css`.
- `.t-display` 800, `font-size: calc(var(--m) * k)` sized by modules, line-height .88, letter-spacing -.035em, uppercase.
- `.t-h2` 800, clamp(44px, var(--m)*.9, 132px), line-height .9, -.03em, uppercase.
- `.t-label` 600, 12–13px, uppercase, letter-spacing .14em (kickers, meta, tags).
- `.t-lead` 500, clamp(18px, 1.6vw, 24px)/1.35. Body 400 17px/1.55.
Red for display/headings, ink for body. No other families, no italics.

## Tiles (`K.motif`)

Shapes taken from the forum banner — only these: `ring` (diagonal half-square with a ringed circle on the diagonal), `disc` (square, round hole), `dframe` (diamond frame with inner diamond), `ddisc` (diamond hole with a disc), `play` (triangle cut), `half` (diagonal half), `bow` (two triangles meeting at centre), `corner`, `roof` (upper half with a triangle), `fade` (plain gradient square). Gradients run red → transparent at angles in 45° steps.
`K.motif(type, {a, rot, live})` returns SVG; `K.face(el, svg)` puts it into an element (as a `.f` layer; the element gets class `.tl` = positioned square); `K.swap(el, svg, delay)` flips it edge-on and back. `live: seconds` slowly rotates the gradient — core pauses it automatically off screen; use sparingly.

## Motion

- Easing `var(--ease)` = cubic-bezier(.16,1,.3,1). Durations 500–900ms. Stagger by column/row index, never random delays.
- Reveal: put `data-reveal` on an element, core adds `.is-in` when it enters; base.css gives `[data-reveal]` a clip-path wipe up. Use `style="--i:n"` for stagger (60ms steps).
- Scroll-driven work goes through `K.onScroll(fn)` (one rAF loop; `K.progress(el)` gives 0..1 through a tall sticky section).
- At most one ambient animation visible at a time. Hover/focus feedback on every interactive tile.
- `K.reduce` (prefers-reduced-motion): no flips, no scroll scrubbing, final states shown.

## Components (base.css)

Buttons: `.btn` (red fill, square corners, height max(48px, .5m)), `.btn--line` (fg outline). Arrow links: `.link-arrow`. Label: `.t-label`. Tag: `.tag` (red fill) / `.tag--line`.

## Files and ownership

- Shared (owned by the lead, do not edit): `sites/kofto/shell.html`, `sites/kofto/build.mjs`, `public/kofto/css/base.css`, `public/kofto/css/fonts.css`, `public/kofto/js/core.js`, `public/kofto/js/data.js`, this brief.
- Each part `<name>` owns exactly: `sites/kofto/parts/<name>.html`, `public/kofto/css/<name>.css`, `public/kofto/js/<name>.js` (optional). Scope every CSS rule under the part's root class (`.hero …`). JS: wrap in an IIFE, read `window.K` / `window.KD`, query only inside your section.
- Build: `node sites/kofto/build.mjs` → writes `public/kofto/index.html`. Open `file:///Users/thesimakov/Documents/GitHub/smkv/public/kofto/index.html` to check (fonts are inlined, so file:// renders correctly).

Part order: header, hero, manifest, poster, program, speakers, venues, finale, contacts, footer.
Anchors: `#program`, `#speakers`, `#venues`, `#contacts` (header nav links to these, in page order).

## Section briefs

- **header** — fixed, solid white, height 64px (`--top`), 1px `--line` bottom. Mark (one `ddisc` tile 36px) + «VII КОФТО» + label «2027». Nav in page order. CTA «Новости форума» (VK). Mobile: burger → full-screen menu on the module grid (items as tile + word rows), includes CTA and «Апрель 2027 · Тюмень».
- **hero** — first screen, light. A choreographed tile field (not random): the title block occupies a clean rectangle of modules on the left («VII» huge + «КОФТО», kicker «Культурно-образовательный форум Тюменской области», meta «Апрель 2027 · Тюмень · даты объявим», CTA). The tile field runs a periodic wave (diagonal sweep of flips), plus hover flip. Tile composition curated (weighted, rhythm of full/empty cells like the banner), no words on tiles. The hero starts below the 64px header.
- **manifest** — «Вы входите на территорию смыслов» lit word by word on scroll (sticky, ≤ 200vh), aligned to the grid, with three pillars Развитие / Вдохновение / Нетворкинг as tile+word cells. One single-row ribbon of forum words + tiles (solid fill text, tiles square; never squashed).
- **poster** — the press wall rebuilt (data in `KD.poster`): word stacks, vertical labels, diagonal words, «ВДОХНОВЛЯЕТ НА РЕЗУЛЬТАТЫ». Every cell is exactly one module; type sized from `--m`; lists sit tight to their label; word-on-tile only where the tile has a clean area under the word.
- **program** (`#program`, dark) — «Как устроен форум»: two tracks КОФТО_Ю (молодёжный трек + отраслевые дни) and КОФТО (основная программа), the formats, and the five days of 2025 as the example week (`KD.days2025`) — compact, scannable, modern. Note: «Программа VII форума появится ближе к датам». Links to the 2025 PDFs as «Программы V форума, 2025».
- **speakers** (`#speakers`) — «Спикеры V форума, 2025»: organizers (`KD.team`) and speakers (`KD.speakers`) as a grid of sign cards (sign = 2×2 tiles from `K.sign(name)`), name + role visible without hover; show first 12 + «Показать всех». Hover animates the sign.
- **venues** (`#venues`) — «Площадки V форума»: main venue + 4 more, each a tile + name, no text over tiles; non-breaking spaces in initials.
- **finale** (dark) — «VII» assembles from flying tiles on scroll (solid motifs only), then «Расширяя горизонты» and CTA «Следить за новостями» (VK). Text above tiles (z-index).
- **contacts** (`#contacts`) — «Контакты» (team of the V forum, `KD.contacts`): role, name, mail/phone link.
- **footer** — red, white text, focus outline white; organizer link, VK, archive PDFs, «© КОФТО, 2027».

## Quality bar

Before calling a part done, screenshot it at 1440×900 and at 390 wide (emulate) and check: nothing overflows its cell, no text over busy tiles, left edges align to the module lines, no squashed SVG (every tile square), focus visible, no console errors.
