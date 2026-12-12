(() => {
  "use strict";

  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const telHref = (t) => "tel:" + t.replace(/[^\d+]/g, "");

  /* ---------- data ---------- */
  // x = (lon − 62.3) · 48.5 + 20, y = (64.2 − lat) · 100
  const BRANCHES = [
    { city: "Сургут", role: "Аппарат управления и Филиал №3", addr: "ул. Промышленная, 5", tel: "+7 (3462) 22-49-10", x: 558, y: 295, lx: 14, ly: -12 },
    { city: "Нижневартовск", role: "Филиал №1", addr: "п/о № 6, а/я 210", tel: "+7 (3466) 61-39-54", x: 711, y: 326, lx: -40, ly: 28 },
    { city: "Нефтеюганск", role: "Филиал №4", addr: "Промзона «Левый берег Юганской Оби»", tel: "+7 (3463) 25-04-12", x: 520, y: 310, lx: -112, ly: -12 },
    { city: "Ханты-Мансийск", role: "Филиал №5", addr: "ул. Мира, 116", tel: "+7 (3467) 38-80-24", x: 346, y: 320, lx: -50, ly: 30 },
    { city: "Урай", role: "Филиал №6", addr: "п. Электросети, производственная база", tel: "+7 (3467) 62-89-36", x: 141, y: 407, lx: 14, ly: 5 },
    { city: "Нягань", role: "Филиал №7", addr: "ул. Южная, 1", tel: "+7 (3467) 22-62-07", x: 169, y: 206, lx: 14, ly: 4 },
    { city: "Югорск", role: "Филиал №9", addr: "ул. Славянская, 6", tel: "+7 (3467) 57-59-99", x: 69, y: 289, lx: -26, ly: 28 },
    { city: "Белоярский", role: "Филиал №10", addr: "ул. Центральная, 30", tel: "+7 (34670) 2-14-10", x: 201, y: 50, lx: 14, ly: 5 },
  ];

  // Counts from the company's equipment catalogue; the rest of the 1025 units
  // (cars, buses, semi-trailers, crushing plant) are listed there without numbers.
  const FLEET = [
    ["Комбинированные дорожные машины", 234, "#6DBE45"],
    ["Универсальные дорожные машины", 94, "#4C9BFF"],
    ["Автогрейдеры", 58, "#FFB020"],
    ["Катки", 59, "#7FD6CB"],
    ["Бульдозеры и экскаваторы", 49, "#E0714C"],
    ["Снегоочистители", 40, "#E8EDF1"],
    ["Краны, спецавтомобили, гусеничная", 44, "#B79CFF"],
    ["Асфальтовые установки, укладчики, фрезы", 41, "#F2D16B"],
  ];
  FLEET.push(["Прочая: легковые, автобусы, полуприцепы", 1025 - FLEET.reduce((s, f) => s + f[1], 0), "#33404D"]);

  // First row is from the real 10.12.2026 bulletin; the rest are sample rows.
  const WINTER = [
    { name: "с. Былино — п. Зайцева речка", area: "Нижневартовский", km: "14,2", load: "до 30 т", s: "open" },
    { name: "Ледовая переправа через Обь", area: "Октябрьский", km: "1,2", load: "до 15 т", s: "limit" },
    { name: "Автозимник к п. Ванзеват", area: "Белоярский", km: "48", load: "—", s: "closed" },
    { name: "Ледовая переправа через Иртыш", area: "Ханты-Мансийский", km: "0,9", load: "до 10 т", s: "limit" },
    { name: "Автозимник к д. Сартынья", area: "Берёзовский", km: "62", load: "до 25 т", s: "open" },
    { name: "Автозимник к п. Кышик", area: "Ханты-Мансийский", km: "37", load: "—", s: "closed" },
  ];
  const ST = { open: "Открыто", limit: "Ограничение", closed: "Закрыто" };

  const OBJECTS = [
    { name: "Устье-Аха — Урай", what: "Строительство", km: 110 },
    { name: "Сургут — Нефтеюганск", what: "Реконструкция с переводом в I категорию", km: 6 },
    { name: "Развязка: Нефтеюганское шоссе — ул. Грибоедова", what: "Строительство, Сургут", km: 4.2 },
    { name: "Северный широтный коридор, 101–103 км", what: "Капитальный ремонт, 4 полосы, сдан в 2020", km: 3.5 },
    { name: "Сургут — Аэропорт", what: "Реконструкция, подземный переход", km: 0 },
    { name: "Сургут — Лянтор", what: "Ремонт", km: 0 },
  ];

  /* ---------- clock (Surgut, UTC+5) ---------- */
  const fmt = new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Yekaterinburg" });
  const clocks = [$("#clock"), ...$$(".clock2")].filter(Boolean);
  const tick = () => { const t = fmt.format(new Date()); clocks.forEach((c) => (c.textContent = t)); };
  tick(); setInterval(tick, 15000);

  /* ---------- hero lines stagger ---------- */
  $$(".hero__h .ln > span").forEach((s, i) => s.style.setProperty("--n", i));

  /* ---------- odometer ---------- */
  function buildOdo(el) {
    const txt = el.textContent.trim();
    el.textContent = "";
    const sr = document.createElement("span"); sr.className = "visually-hidden"; sr.textContent = txt; el.appendChild(sr);
    [...txt].forEach((ch, k) => {
      if (!/\d/.test(ch)) { const s = document.createElement("span"); s.textContent = ch; s.setAttribute("aria-hidden", "true"); el.appendChild(s); return; }
      const d = document.createElement("span"); d.className = "d"; d.setAttribute("aria-hidden", "true");
      const col = document.createElement("span"); col.className = "d__col"; col.style.setProperty("--k", k);
      col.innerHTML = "0123456789".split("").map((n) => `<span>${n}</span>`).join("");
      col.dataset.v = ch;
      d.appendChild(col); el.appendChild(d);
    });
  }
  function runOdo(el) {
    if (el.dataset.done) return; el.dataset.done = "1";
    $$(".d__col", el).forEach((c) => { c.style.transform = `translateY(-${c.dataset.v}em)`; });
  }
  $$(".odo").forEach((el) => {
    buildOdo(el);
    if (reduced) { $$(".d__col", el).forEach((c) => { c.style.transition = "none"; }); runOdo(el); }
  });

  /* ---------- in-view triggers ---------- */
  $$(".h2, .mega").forEach((h) => h.classList.add("rv"));
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (!e.isIntersecting) return;
      const t = e.target;
      t.classList.add("in");
      if (t._rv) t._rv.classList.add("in");
      $$(".odo", t).forEach(runOdo);
      if (t.classList.contains("odo")) runOdo(t);
      if (t.id === "fleetCv") fleetIn();
      io.unobserve(t);
    });
  }, { threshold: 0.25, rootMargin: "0px 0px -8% 0px" });
  // a fully clipped element never reports as intersecting, so watch its parent
  $$(".rv").forEach((h) => { const w = h.parentElement; w._rv = h; io.observe(w); });
  $$(".row, .duo, .segs, .plant__stats, #fleetCv").forEach((el) => io.observe(el));

  /* ---------- hero network nodes ---------- */
  const SVGNS = "http://www.w3.org/2000/svg";
  const nodes = $("#netNodes");
  BRANCHES.forEach((b, i) => {
    const g = document.createElementNS(SVGNS, "g");
    g.style.setProperty("--i", i);
    g.innerHTML = `<circle class="halo" cx="${b.x}" cy="${b.y}" r="12"/><circle cx="${b.x}" cy="${b.y}" r="5"/><text x="${b.x + b.lx}" y="${b.y + b.ly}">${b.city}</text>`;
    nodes.appendChild(g);
  });

  /* ---------- branches list ---------- */
  $("#branchList").innerHTML = BRANCHES.map((b) =>
    `<li><small>${b.role}</small><b>${b.city}</b><span>${b.addr}</span><a href="${telHref(b.tel)}">${b.tel}</a></li>`).join("");

  /* ---------- objects as road segments ---------- */
  const maxKm = Math.max(...OBJECTS.map((o) => o.km));
  $("#segs").innerHTML = OBJECTS.map((o, k) => `
    <li style="--k:${k}"><div><b>${o.name}</b><small>${o.what}</small></div>
    <div class="segs__bar"><span class="segs__track" aria-hidden="true"><i style="--w:${o.km ? Math.max(o.km / maxKm * 100, 1.2).toFixed(1) : 0}%"></i></span><span class="segs__km">${o.km ? String(o.km).replace(".", ",") + " км" : "—"}</span></div></li>`).join("");

  /* ---------- bridge cables ---------- */
  const cables = $("#cables");
  const anchorsTop = 12, deckY = 360;
  let html = "";
  for (let i = 0; i < anchorsTop; i++) {
    const y = 60 + i * 14;
    const dx = 40 + i * 21;
    html += `<line pathLength="1" style="--i:${i}" x1="300" y1="${y}" x2="${300 - dx}" y2="${deckY}"/>`;
    html += `<line pathLength="1" style="--i:${i}" x1="300" y1="${y}" x2="${300 + dx}" y2="${deckY}"/>`;
  }
  cables.innerHTML = html;
  const cableKm = $("#cableKm");

  /* ---------- scroll-linked progress ---------- */
  const progs = $$("[data-prog]");
  const hero = $("#hero");
  const run = $("#cycle");
  const track = $(".run__track", run);
  const bridge = $("#bridge");
  const top = $(".top");
  const rail = $(".rail");
  const railKm = $("#railKm");
  const kmSecs = $$("[data-km]");
  const netStats = $$(".net__stats .odo");
  let vh = innerHeight, ticking = false;

  function progressOf(el) {
    const r = el.getBoundingClientRect();
    const span = r.height - vh;
    return span > 0 ? clamp(-r.top / span) : (r.top < vh ? 1 : 0);
  }

  function frame() {
    ticking = false;
    const y = scrollY;
    progs.forEach((el) => el.style.setProperty("--p", progressOf(el).toFixed(4)));
    const hp = progressOf(hero);
    window.__heroP = hp;
    if (hp > 0.78) netStats.forEach(runOdo);

    if (getComputedStyle(track).position === "absolute") {
      const rp = progressOf(run);
      const travel = track.scrollWidth - innerWidth + innerWidth * 0.1;
      track.style.setProperty("--x", `${(-rp * travel).toFixed(1)}px`);
    }
    if (!reduced) cableKm.textContent = Math.round(26 * clamp(progressOf(bridge) * 1.7)).toString();

    top.classList.toggle("is-solid", y > vh * 0.6);
    const max = document.documentElement.scrollHeight - vh;
    document.documentElement.style.setProperty("--g", (y / max).toFixed(4));
    rail.classList.toggle("is-off", hp < 0.98);
    let km = "00";
    kmSecs.forEach((s) => { if (s.getBoundingClientRect().top < vh * 0.5) km = s.dataset.km; });
    railKm.textContent = "КМ " + km;
  }
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", () => { vh = innerHeight; onScroll(); fleetResize(); });
  frame();
  if (reduced) cableKm.textContent = "26";

  /* ---------- fleet canvas: 1025 dots ---------- */
  const cv = $("#fleetCv");
  const ctx = cv.getContext("2d");
  const COLS = 41, ROWS = 25;
  const cells = [];
  FLEET.forEach(([, n], ci) => { for (let j = 0; j < n; j++) cells.push(ci); });
  let focusCat = -1, shown = reduced ? cells.length : 0, fleetAnim = 0;
  function fleetResize() {
    const w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawFleet();
  }
  function drawFleet() {
    const w = cv.clientWidth, h = cv.clientHeight;
    ctx.clearRect(0, 0, w, h);
    const cw = w / COLS, ch = h / ROWS, r = Math.min(cw, ch) * 0.32;
    for (let i = 0; i < shown; i++) {
      const c = cells[i];
      const col = Math.floor(i / ROWS), row = i % ROWS;
      ctx.globalAlpha = focusCat === -1 || focusCat === c ? 1 : 0.12;
      ctx.fillStyle = FLEET[c][2];
      ctx.beginPath();
      ctx.arc(col * cw + cw / 2, row * ch + ch / 2, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function fleetIn() {
    if (reduced || fleetAnim) return;
    const t0 = performance.now();
    const step = (t) => {
      const k = clamp((t - t0) / 1600);
      shown = Math.round(cells.length * (1 - Math.pow(1 - k, 3)));
      drawFleet();
      if (k < 1) fleetAnim = requestAnimationFrame(step);
    };
    fleetAnim = requestAnimationFrame(step);
  }
  const legend = $("#fleetLegend");
  legend.innerHTML = FLEET.map(([name, n, c], i) =>
    `<li><button type="button" data-c="${i}" aria-pressed="false" style="--c:${c}"><i></i><span>${name}</span><b>${n}</b></button></li>`).join("");
  const setFocus = (i) => { focusCat = i; $$("button", legend).forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.c === i))); drawFleet(); };
  $$("button", legend).forEach((b) => {
    const i = +b.dataset.c;
    b.addEventListener("mouseenter", () => setFocus(i));
    b.addEventListener("focus", () => setFocus(i));
    b.addEventListener("click", () => setFocus(focusCat === i ? -1 : i));
  });
  legend.addEventListener("mouseleave", () => setFocus(-1));
  fleetResize();

  /* ---------- winter board with split-flap ---------- */
  const wtBody = $("#wtBody");
  wtBody.innerHTML = WINTER.map((w) => `
    <tr data-s="${w.s}"><th scope="row"><span class="flap">${w.name}</span></th><td>${w.area}</td><td>${w.km} км</td><td>${w.load}</td><td><span class="st st--${w.s}"><span class="flap">${ST[w.s]}</span></span></td></tr>`).join("");
  const GLYPHS = "АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЭЮЯ0123456789—";
  function flap(el) {
    if (reduced) return;
    const final = el.dataset.f || (el.dataset.f = el.textContent);
    const n = final.length, t0 = performance.now(), dur = 420;
    const step = (t) => {
      const k = clamp((t - t0) / dur);
      const fixed = Math.floor(k * n);
      let s = final.slice(0, fixed);
      for (let i = fixed; i < n; i++) s += final[i] === " " ? " " : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      el.textContent = s;
      if (k < 1) requestAnimationFrame(step); else el.textContent = final;
    };
    requestAnimationFrame(step);
  }
  const segs = $$(".seg__b");
  const ledLive = $("#ledLive");
  segs.forEach((b) => b.addEventListener("click", () => {
    const f = b.dataset.f;
    segs.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    let count = 0;
    $$("tr[data-s]", wtBody).forEach((tr) => {
      const on = f === "all" || tr.dataset.s === f;
      tr.hidden = !on;
      if (on) { count++; $$(".flap", tr).forEach(flap); }
    });
    ledLive.textContent = `Показано участков: ${count}.`;
  }));
  const ledIO = new IntersectionObserver((es) => {
    if (es[0].isIntersecting) { $$(".flap", wtBody).forEach(flap); ledIO.disconnect(); }
  }, { threshold: 0.4 });
  ledIO.observe(wtBody);

  /* ---------- report form ---------- */
  const form = $("#report"), err = $("#reportErr"), done = $("#reportDone");
  $("#geoBtn").addEventListener("click", (e) => {
    const btn = e.currentTarget;
    if (!navigator.geolocation) { err.textContent = "Браузер не даёт определить место. Укажите дорогу и километр вручную."; return; }
    btn.textContent = "Определяем…";
    navigator.geolocation.getCurrentPosition(
      (p) => { form.place.value = `${p.coords.latitude.toFixed(5)}, ${p.coords.longitude.toFixed(5)}`; form.place.removeAttribute("aria-invalid"); btn.textContent = "Место определено"; },
      () => { btn.textContent = "Определить моё место"; err.textContent = "Не удалось определить место. Укажите дорогу и километр вручную."; },
      { timeout: 8000 });
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const bad = [];
    if (!form.place.value.trim()) bad.push(form.place);
    if (form.tel.value.replace(/\D/g, "").length < 10) bad.push(form.tel);
    [form.place, form.tel].forEach((f) => (bad.includes(f) ? f.setAttribute("aria-invalid", "true") : f.removeAttribute("aria-invalid")));
    if (bad.length) {
      err.textContent = bad[0] === form.place ? "Укажите, где проблема: дорогу и километр." : "Укажите телефон из 10–11 цифр, чтобы диспетчер мог уточнить детали.";
      bad[0].focus();
      return;
    }
    err.textContent = "";
    $("#doneTime").textContent = fmt.format(new Date());
    form.hidden = true; done.hidden = false; done.focus();
  });

  /* ---------- retroreflective glare ---------- */
  const refl = $("#reflect");
  refl.addEventListener("pointermove", (e) => {
    const r = refl.getBoundingClientRect();
    refl.style.setProperty("--mx", `${e.clientX - r.left}px`);
    refl.style.setProperty("--my", `${e.clientY - r.top}px`);
  });

  /* ---------- drawer ---------- */
  const burger = $(".burger"), drawer = $("#drawer");
  const setOpen = (open) => { burger.setAttribute("aria-expanded", String(open)); burger.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню"); drawer.hidden = !open; top.classList.toggle("is-solid", open || scrollY > vh * 0.6); };
  burger.addEventListener("click", () => setOpen(drawer.hidden));
  drawer.addEventListener("click", (e) => { if (e.target.closest("a")) setOpen(false); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !drawer.hidden) { setOpen(false); burger.focus(); } });

  /* ---------- current section in nav ---------- */
  const links = $$(".nav a");
  const so = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) links.forEach((a) => a.toggleAttribute("aria-current", a.getAttribute("href") === "#" + e.target.id));
  }), { rootMargin: "-45% 0px -50% 0px" });
  links.forEach((a) => { const s = $(a.getAttribute("href")); if (s) so.observe(s); });
  so.observe(hero);
})();
