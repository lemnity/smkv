# v6 «Путь к Ёлке»: иммерсивный 3D-мир

Supersedes PLAYFUL-3D.md. The user chose «Иммерсивный 3D-мир»: the whole site is one continuous winter fairy-tale world. Scroll moves the camera through it, and each section is a new location. The quality bar is Lusion, Igloo Inc and Active Theory. v1–v5 were rejected as AI template, outdated, flat and clip-art. The v5 puffy-toy look reads as kids' clip-art, so do NOT keep the puffy letters or the toy objects as the main look.

## Look (2026, not 2015)
- **UPDATE from the user: it is NIGHT.** The user said: «мне нравилась версия темная, но там не было праздника». They liked the dark night version (v1: night sky, snow, moon, gold) but it had no celebration in it, so keep it dark and make it a FESTIVE night. The sky is a deep night gradient (#070B1F at the top → #141C46 → a faint violet glow #2A1E5C at the horizon), with stars and a big soft moon halo. The snow is cool blue-white, moonlit.
- **The festivity carries the scene, and it must be everywhere.** Lighting:
  - multicolour garlands strung across every location (warm white, red, emerald, gold and blue bulbs, instanced, twinkling in waves);
  - lit windows;
  - lanterns;
  - a giant glowing city tree on the square.
  Effects:
  - **fireworks/салют bursting over the theatre** (particle bursts in gold, red and emerald, with trails and occasional crackle sparkles; a click on the sky launches one);
  - floating bokeh light orbs, sparklers (бенгальские огни), confetti and serpentine on the stage finale;
  - bloom on all lights.
  Colours stay festive (red #E8384F, emerald #1FA36B, gold #FFC94D, warm white #FFE7B0) against the night. It must look like New Year's Eve at a glamorous theatre, not a calm winter night.
- (old blue-hour palette below is superseded)
- ~~Time of day: the blue hour just after sunset. The sky runs from lilac-pink at the horizon to periwinkle at the top. Windows, lanterns and garlands are warm amber (#FFB45A) and bloom.~~
- **Materials:** soft stylised realism, not low-poly facets and not toy plastic. Snow uses noise-displaced smooth geometry with a glitter shader (view-dependent sparkle points). Ice and glass are physical with transmission. Use real depth fog (FogExp2 tinted with the sky).
- **Post-processing:** EffectComposer with UnrealBloomPass (subtle; only windows, garlands, stars and the bauble glow), a light vignette, fine film grain, and OutputPass.
- **Snow:** a GPU particle shader with three depth layers, soft round sprites, wind gusts, and parallax with camera speed. On fast scroll the flakes streak slightly.
- **Type:** Unbounded in DOM overlays carries the copy. One headline per location, large and with confident weight contrast. No eyebrow labels, no "A · B" strings, no "→" in buttons, no one-word colour accents.

## Camera journey (scroll-scrubbed, damped)
The camera position and the look-at target each follow a CatmullRomCurve3. Scroll is mapped through anchors at the top of each DOM section, so section N always shows location N. Damping uses lerp of about 0.08/frame. Add a slight pointer parallax (±2°).

0. **#hero, Заснеженный лес.** The camera is low among big snowy spruces. Far ahead, through the trees, the theatre glows. The glass bauble (the one thing the user liked) hangs in the foreground from a branch, refracting the scene, and swings on pointer and click. DOM: title «Театральная Ёлка 2027», the countdown, and the CTA.
1. **#pushka, Театральная площадь.** The camera leaves the forest onto a snowy square in front of the theatre facade: portico columns, glowing windows, a garland, and a big lit spruce. An afisha column carries a glowing poster. The DOM Pushkin card stays the interactive object.
2. **#afisha, Улица пяти площадок.** The camera slides along a snowy street with five distinct lit buildings, one per venue (БДТ, Филармония, Театр кукол, ДК «Нефтяник», Тобольский), each with a canvas-texture sign. A `te:venue` CustomEvent (detail `{index}`), dispatched when a DOM venue item is hovered or focused, makes that building's windows flare.
3. **#team, Фойе / гардероб.** The camera goes through the theatre doors into a warm foyer: chandelier, a garderobe counter with coats and hanging номерки, reflective parquet. The palette turns warm (amber/cream).
4. **#partner, Зрительный зал.** Red velvet seats (instanced), gold balcony rims, and a closed red curtain under a follow-spot. The camera moves down the aisle.
5. **#contact (footer), Сцена.** The curtain opens on the climax: a huge decorated tree on stage (instanced glowing lights, a star), and snow from the fly tower. A click bursts sparkles.

The locations are one continuous path (forest → square → street → doors → foyer → hall → stage), with no fades between separate scenes. Cheating space is fine.

## Tech contract
- Three.js 0.170 via the import map in the shell head. Procedural geometry and canvas textures only; no external models or HDRIs.
- New file `public/teatr-elka/js/journey.module.js` holds the whole world. It replaces `world.module.js` and `hero.module.js` in the shell and build. Leave the old files on disk, unloaded.
- One fixed canvas `.world-canvas` (z-index 0). `#main` and the footer sit above it with transparent section backgrounds.
- `window.Journey = { ready, ok, progress, location }`. Dispatches `journey:location` with detail `{index, name}` when the location changes. Listens for `te:venue`.
- Performance:
  - Instancing for repeated objects.
  - DPR ≤1.5 on mobile, plus an auto-quality step-down if fps < 45 (fewer particles, bloom off).
  - Pause when the tab is hidden.
  - Target 60fps on an M1, and still beautiful at 390×844.
- Fallbacks:
  - `prefers-reduced-motion`: no flight; static views per section.
  - No WebGL: a CSS blue-hour gradient with CSS snow. The content stays fully usable.
- Facts: never invent shows, dates or prices (BRIEF.md). No bank logos.
