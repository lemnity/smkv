(() => {
  "use strict";

  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const SVG = "http://www.w3.org/2000/svg";
  const nf = new Intl.NumberFormat("ru-RU");

  /* ---------- data ---------- */
  const BRANCHES = [
    { city: "Сургут", role: "Аппарат управления и Филиал №3", addr: "ул.\u00a0Промышленная,\u00a05", tel: "+7 (3462) 22-49-10", x: 558, y: 295, lx: 16, ly: -16 },
    { city: "Нижневартовск", role: "Филиал №1", addr: "п/о № 6, а/я 210", tel: "+7 (3466) 61-39-54", x: 711, y: 326, lx: -96, ly: 40 },
    { city: "Нефтеюганск", role: "Филиал №4", addr: "Промзона «Левый берег Юганской Оби»", tel: "+7 (3463) 25-04-12", x: 520, y: 310, lx: -40, ly: 42 },
    { city: "Ханты-Мансийск", role: "Филиал №5", addr: "ул. Мира, 116", tel: "+7 (3467) 38-80-24", x: 346, y: 320, lx: -80, ly: 42 },
    { city: "Урай", role: "Филиал №6", addr: "п. Электросети, производственная база", tel: "+7 (3467) 62-89-36", x: 141, y: 407, lx: 16, ly: 6 },
    { city: "Нягань", role: "Филиал №7", addr: "ул. Южная, 1", tel: "+7 (3467) 22-62-07", x: 169, y: 206, lx: 16, ly: 6 },
    { city: "Югорск", role: "Филиал №9", addr: "ул. Славянская, 6", tel: "+7 (3467) 57-59-99", x: 69, y: 289, lx: -30, ly: 36 },
    { city: "Белоярский", role: "Филиал №10", addr: "ул. Центральная, 30", tel: "+7 (34670) 2-14-10", x: 201, y: 50, lx: 16, ly: 6 },
  ];
  // Schematic Yugra network in a 780×500 box (x = (lon − 62.3)·48.5 + 20, y = (64.2 − lat)·100).
  const RIVERS = [
    "M790 338 C760 336 735 334 711 336 C680 330 660 310 640 306 C610 300 585 306 558 306 C520 310 500 330 470 332 C430 336 380 334 346 332 C320 326 310 312 300 300 C275 275 250 258 230 240 C205 214 192 200 185 180 C175 150 165 120 160 90 C156 60 165 30 175 -10",
    "M346 332 C360 360 378 395 380 420 C382 450 370 475 362 510",
  ];
  const WINTERS = ["M201 50 C215 30 232 15 250 -10", "M180 170 C170 120 160 70 153 26", "M711 326 C735 318 758 306 790 296", "M756 210 C765 170 770 140 790 110"];
  const ROADS = [
    "M558 295 L646 295 L689 317 L711 326", "M558 295 L520 310 L524 345 L430 345 L346 320", "M346 320 L389 415 L395 510",
    "M346 320 L260 270 L169 206", "M69 289 L82 284 L169 206 L180 170", "M169 206 L185 130 L201 50", "M82 284 L141 407 L195 460 L199 487 L205 510",
    "M558 295 L498 258", "M558 295 L615 194 L630 -10", "M711 326 L740 260 L756 210", "M646 295 L652 246 L615 194",
  ];

  // Counts from the company's equipment catalogue; the rest of the 1025 units are listed there without numbers.
  const FLEET = [
    ["Комбинированные дорожные машины", 234], ["Универсальные дорожные машины", 94], ["Катки", 59], ["Автогрейдеры", 58],
    ["Бульдозеры и экскаваторы", 49], ["Краны, спецавтомобили, гусеничная", 44], ["Асфальтовые установки, укладчики, фрезы", 41], ["Снегоочистители", 40],
  ];

  // First row is from the real 10.12.2026 bulletin; the rest are sample rows.
  const WINTER = [
    { name: "с. Былино — п. Зайцева речка", area: "Нижневартовский", km: "14,2 км", load: "до 30 т", s: "open", real: true, d: "M722 318 C738 300 748 282 766 262", pin: [766, 262] },
    { name: "Ледовая переправа через Обь", area: "Октябрьский", km: "1,2 км", load: "до 15 т", s: "limit", d: "M146 136 L186 122", pin: [166, 129] },
    { name: "Автозимник к п. Ванзеват", area: "Белоярский", km: "48 км", load: "—", s: "closed", d: "M201 50 C190 43 172 36 150 33", pin: [150, 33] },
    { name: "Ледовая переправа через Иртыш", area: "Ханты-Мансийский", km: "0,9 км", load: "до 10 т", s: "limit", d: "M356 402 L398 384", pin: [377, 393] },
    { name: "Автозимник к д. Сартынья", area: "Берёзовский", km: "62 км", load: "до 25 т", s: "open", d: "M169 206 C130 180 80 140 30 96", pin: [30, 96] },
    { name: "Автозимник к п. Кышик", area: "Ханты-Мансийский", km: "37 км", load: "—", s: "closed", d: "M352 316 C368 296 384 278 402 258", pin: [402, 258] },
  ];
  const ST = { open: "Открыто", limit: "Ограничение", closed: "Закрыто" };
  // Catmull-Rom smoothing for "M x y L x y …" polylines (hoisted: the winter map uses it before the bento code)
  function smoothD(d) {
    const pts = d.replace(/^M/, "").split(/\s*L\s*/).map((s) => s.trim().split(/\s+/).map(Number));
    if (pts.length < 3) return d;
    let out = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      out += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0]} ${p2[1]}`;
    }
    return out;
  }

  const OBJECTS = [
    { name: "Устье-Аха — Урай", what: "Строительство", km: 110 },
    { name: "Сургут — Нефтеюганск", what: "Реконструкция с переводом в I категорию", km: 6 },
    { name: "Развязка: Нефтеюганское шоссе — ул. Грибоедова", what: "Строительство, Сургут", km: 4.2 },
    { name: "Северный широтный коридор, 101–103\u00a0км", what: "Капитальный ремонт, 4 полосы, сдан в 2020", km: 3.5 },
    { name: "Сургут — Аэропорт", what: "Реконструкция, подземный переход", km: 0 },
    { name: "Сургут — Лянтор", what: "Ремонт", km: 0 },
  ];

  const SLIDES = [
    { tag: "Асфальтобетон", title: "20 асфальтобетонных установок", text: "До 1130 тонн смеси в час и 1,8 млн тонн в год: смеси для строительства, ремонта и ямочного ремонта." },
    { tag: "Дорожные знаки", title: "Цех знаков работает больше 30 лет", text: "Знаки, аншлаги, ограждения и информационные щиты. В 2019 году цех выпустил 125 000 единиц продукции." },
    { tag: "Парк техники", title: "1025 единиц техники", text: "Комбинированные и универсальные дорожные машины, грейдеры, катки, снегоочистители, укладчики и фрезы." },
    { tag: "Дорожные пункты", title: "26 дорожно\u2011ремонтных пунктов", text: "Содержат дороги округа круглый год: летом ремонт и разметка, зимой расчистка, подсыпка и зимники." },
  ];

  /* ---------- clock (Surgut, UTC+5) ---------- */
  const fmt = new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Yekaterinburg" });
  const clock = $("#clock");
  const tick = () => { clock.textContent = fmt.format(new Date()); };
  tick(); setInterval(tick, 15000);

  /* ---------- header: solid on scroll + progress ---------- */
  const top = $("#top"), heroEl = $(".hero"), film = $("#film"), ice = $(".ice");
  let ticking = false, filmCounted = false;
  const onScroll = () => {
    ticking = false;
    const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
    top.classList.toggle("solid", y > 40);
    top.style.setProperty("--p", h > 0 ? (y / h).toFixed(4) : 0);
    if (reduced) return;
    const vh = innerHeight;
    const hs = Math.min(1, y / (vh * .85)).toFixed(3);
    if (heroEl.style.getPropertyValue("--hs") !== hs) heroEl.style.setProperty("--hs", hs);
    if (film) {
      const r = film.getBoundingClientRect(), run = r.height - vh;
      const k = Math.max(0, Math.min(1, -r.top / (run * .6)));
      film.style.setProperty("--k", k.toFixed(3));
      if (k > .55 && !filmCounted) { filmCounted = true; $$("[data-count]", film).forEach((n) => countUp(n)); }
    }
    if (ice) {
      const r = ice.getBoundingClientRect();
      if (r.bottom > 0 && r.top < vh) ice.style.setProperty("--py", ((r.top + r.height / 2 - vh / 2) * -0.12).toFixed(1));
    }
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener("resize", () => requestAnimationFrame(onScroll), { passive: true });
  requestAnimationFrame(onScroll);

  /* ---------- drawer ---------- */
  const drawer = $("#drawer"), burger = $("#burger");
  const setDrawer = (open) => {
    drawer.classList.toggle("open", open);
    drawer.setAttribute("aria-hidden", String(!open));
    burger.setAttribute("aria-expanded", String(open));
    document.body.style.overflow = open ? "hidden" : "";
    if (open) $(".drawer__x").focus(); else burger.focus();
  };
  burger.addEventListener("click", () => setDrawer(true));
  $$("[data-close]", drawer).forEach((b) => b.addEventListener("click", () => setDrawer(false)));
  $$(".drawer nav a").forEach((a) => a.addEventListener("click", () => setDrawer(false)));
  addEventListener("keydown", (e) => { if (e.key === "Escape" && drawer.classList.contains("open")) setDrawer(false); });

  /* ---------- maps ---------- */
  const el = (tag, attrs, parent) => { const n = document.createElementNS(SVG, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); parent && parent.appendChild(n); return n; };

  // contacts map + branch list
  const map = $("#map");
  const gR = el("g", { class: "map__river" }, map), gW = el("g", { class: "map__winter" }, map), gRd = el("g", { class: "map__roads" }, map), gN = el("g", { class: "map__nodes" }, map);
  RIVERS.forEach((d, i) => { el("path", { d, class: "bed", pathLength: 1, style: `--d:${i * 200}ms` }, gR); el("path", { d, class: "ice", pathLength: 1, style: `--d:${i * 200 + 150}ms` }, gR); });
  WINTERS.forEach((d, i) => el("path", { d, pathLength: 1, style: `--d:${900 + i * 120}ms` }, gW));
  ROADS.forEach((d, i) => el("path", { d: smoothD(d), pathLength: 1, style: `--d:${300 + i * 70}ms` }, gRd));
  const list = $("#branchList"), pop = $("#netPop");
  const telHref = (t) => "tel:" + t.replace(/[^\d+]/g, "");
  BRANCHES.forEach((b, i) => {
    const g = el("g", { "data-i": i, class: i === 0 ? "hq" : "" }, gN);
    el("circle", { cx: b.x, cy: b.y, r: 22, class: "halo" }, g);
    el("circle", { cx: b.x, cy: b.y, r: 9, class: "dotn" }, g);
    el("text", { x: b.x + b.lx, y: b.y + b.ly }, g).textContent = b.city;
    const li = document.createElement("li");
    li.dataset.i = i;
    li.innerHTML = `<button type="button" class="br__pick" aria-pressed="false"><small>${b.role}</small><b>${b.city}</b><span>${b.addr}</span></button><a class="br__tel" href="${telHref(b.tel)}">${b.tel}</a>`;
    list.appendChild(li);
  });
  let brCur = -1;
  const focusBranch = (i) => {
    i = +i;
    if (i === brCur) return;
    brCur = i;
    const b = BRANCHES[i];
    $$("g", gN).forEach((g) => g.classList.toggle("on", +g.dataset.i === i));
    $$("li", list).forEach((li) => { const on = +li.dataset.i === i; li.classList.toggle("on", on); $(".br__pick", li).setAttribute("aria-pressed", String(on)); });
    pop.innerHTML = `<b>${b.city}</b><small>${b.role}</small><span>${b.addr}</span><a href="${telHref(b.tel)}">${b.tel}</a>`;
    pop.classList.remove("is-on"); void pop.offsetWidth; pop.classList.add("is-on");
  };
  gN.addEventListener("mouseover", (e) => { const g = e.target.closest("g"); if (g) focusBranch(g.dataset.i); });
  gN.addEventListener("click", (e) => { const g = e.target.closest("g"); if (g) focusBranch(g.dataset.i); });
  list.addEventListener("mouseover", (e) => { const li = e.target.closest("li"); if (li && finePointer) focusBranch(li.dataset.i); });
  list.addEventListener("click", (e) => { const btn = e.target.closest(".br__pick"); if (btn) focusBranch(btn.parentElement.dataset.i); });
  focusBranch(0);

  /* ---------- winter board ---------- */
  // bento winter card: status split bar, three counts, the latest real change
  const nowSum = $("#nowSum");
  if (nowSum) {
    const c = { open: 0, limit: 0, closed: 0 };
    WINTER.forEach((w) => c[w.s]++);
    const ORDER = [["open", "открыто"], ["limit", "ограничение"], ["closed", "закрыто"]];
    $("#nowBar").innerHTML = ORDER.map(([k], i) => `<i class="nb--${k}" style="flex:${c[k]};--i:${i}"></i>`).join("");
    nowSum.innerHTML = ORDER.map(([k, l]) => `<div class="ns--${k}"><b>${c[k]}</b><span>${l}</span></div>`).join("");
    const r = WINTER.find((w) => w.real);
    $("#nowLast").innerHTML = `<small>По сводке на 10 декабря</small>${r.name}: <b class="st--${r.s}">${ST[r.s].toLowerCase()}</b>`;
  }
  const wList = $("#wtList");
  const ICON = {
    ice: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M3 21c3 0 3-2 6.5-2S13 21 16 21s3-2 6.5-2S26 21 29 21M3 26c3 0 3-2 6.5-2S13 26 16 26s3-2 6.5-2S26 26 29 26"/><path d="M6 15h20M10 15V9h12v6"/></svg>',
    road: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M11 29 14 3M21 29 18 3"/><path d="M16 7v3M16 14v3M16 21v4"/></svg>',
  };
  // winter map: same schematic projection as the contacts map, routes coloured by status
  const wMap = $("#wmap"), wPop = $("#wPop");
  // drawn like a winter terrain chart: frozen river ribbon, smooth roads, routes labelled at their far end
  const wgR = el("g", { class: "wm__river" }, wMap), wgD = el("g", { class: "wm__roads" }, wMap), wgC = el("g", { class: "wm__cities" }, wMap), wgT = el("g", { class: "wm__routes" }, wMap);
  RIVERS.forEach((d, i) => { el("path", { d, class: "bed", pathLength: 1, style: `--d:${i * 200}ms` }, wgR); el("path", { d, class: "ice", pathLength: 1, style: `--d:${i * 200 + 150}ms` }, wgR); });
  ROADS.forEach((d, i) => el("path", { d: smoothD(d), pathLength: 1, style: `--d:${300 + i * 70}ms` }, wgD));
  BRANCHES.forEach((b) => {
    el("circle", { cx: b.x, cy: b.y, r: 4 }, wgC);
    el("text", { x: b.x + b.lx * 0.8, y: b.y + b.ly * 0.8 }, wgC).textContent = b.city;
  });
  const WLAB = [["Зайцева речка", 758, 246, "end"], ["через Обь", 166, 108, "middle"], ["Ванзеват", 136, 38, "end"], ["через Иртыш", 408, 398, "start"], ["Сартынья", 26, 80, "start"], ["Кышик", 415, 254, "start"]];
  const wRoutes = WINTER.map((w, i) => {
    const g = el("g", { class: `wm__rt wm--${w.s}`, "data-i": i, style: `--k:${i}` }, wgT);
    const ice = /переправа/i.test(w.name);
    el("path", { d: w.d, class: "hit" }, g);
    el("path", { d: w.d, class: "halo" }, g);
    el("path", { d: w.d, class: "ln" }, g);
    if (ice) {
      // a crossing reads as a bar laid across the ice with two shore ticks
      const m = w.d.match(/M([\d.]+) ([\d.]+) L([\d.]+) ([\d.]+)/).slice(1).map(Number);
      const dx = m[2] - m[0], dy = m[3] - m[1], L = Math.hypot(dx, dy), nx = -dy / L * 7, ny = dx / L * 7;
      [[m[0], m[1]], [m[2], m[3]]].forEach(([x, y]) => el("path", { d: `M${(x - nx).toFixed(1)} ${(y - ny).toFixed(1)}L${(x + nx).toFixed(1)} ${(y + ny).toFixed(1)}`, class: "tick" }, g));
    } else {
      const [x, y] = w.pin;
      el("circle", { cx: x, cy: y, r: 6.5, class: "pin" }, g);
      if (w.s === "closed") el("path", { d: `M${x - 3} ${y - 3}L${x + 3} ${y + 3}M${x + 3} ${y - 3}L${x - 3} ${y + 3}`, class: "x" }, g);
    }
    const [t, lx, ly, a] = WLAB[i] || [];
    if (t) el("text", { x: lx, y: ly, "text-anchor": a, class: "lab" }, g).textContent = t;
    return g;
  });
  const wFig = wMap.closest(".wm");
  if (reduced || !("IntersectionObserver" in window)) wFig.classList.add("is-drawn");
  else { const wio = new IntersectionObserver((es) => { if (es[0].isIntersecting) { wFig.classList.add("is-drawn"); wio.disconnect(); } }, { threshold: .25 }); wio.observe(wFig); }
  let wCur = -1;
  const focusWinter = (i, fromMap) => {
    i = +i;
    if (i < 0 || i === wCur) return;
    wCur = i;
    const w = WINTER[i];
    wRoutes.forEach((g, k) => g.classList.toggle("on", k === i));
    wgT.appendChild(wRoutes[i]);
    $$(".wr", wList).forEach((li) => li.classList.toggle("on", +li.dataset.i === i));
    wPop.className = `wm__pop wm__pop--${w.s}`;
    wPop.innerHTML = `<span class="st st--${w.s}">${ST[w.s]}</span><b>${w.name}</b><span class="meta">${w.area} район, ${w.km}, ${w.load === "—" ? "нет проезда" : "нагрузка " + w.load}</span>`;
    void wPop.offsetWidth; wPop.classList.add("is-on");
    if (fromMap) {
      const card = $(`.wr[data-i="${i}"]`, wList);
      if (card && getComputedStyle(wList).overflowY === "auto") wList.scrollTo({ top: card.offsetTop - wList.offsetTop - 8, behavior: reduced ? "auto" : "smooth" });
    }
  };
  wgT.addEventListener("mouseover", (e) => { const g = e.target.closest(".wm__rt"); if (g && finePointer) focusWinter(g.dataset.i, true); });
  wgT.addEventListener("click", (e) => { const g = e.target.closest(".wm__rt"); if (g) focusWinter(g.dataset.i, true); });
  wList.addEventListener("mouseover", (e) => { const li = e.target.closest(".wr"); if (li && finePointer) focusWinter(li.dataset.i); });
  wList.addEventListener("click", (e) => { const li = e.target.closest(".wr"); if (li) focusWinter(li.dataset.i); });
  wList.addEventListener("keydown", (e) => { const li = e.target.closest(".wr"); if (li && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); focusWinter(li.dataset.i); } });

  const renderBoard = (f) => {
    wList.innerHTML = "";
    wRoutes.forEach((g, k) => g.classList.toggle("dim", f !== "all" && WINTER[k].s !== f));
    WINTER.filter((w) => f === "all" || w.s === f).forEach((w, i) => {
      const ice = /переправа/i.test(w.name);
      const li = document.createElement("li");
      li.className = `wr wr--${w.s}`;
      li.dataset.i = WINTER.indexOf(w);
      li.tabIndex = 0;
      li.style.setProperty("--d", i * 60 + "ms");
      li.innerHTML = `
        <div class="wr__main"><h4 class="wr__name">${w.name}</h4><p class="wr__area">${ice ? "Ледовая переправа" : "Автозимник"}, ${w.area} район${w.real ? "" : '<span class="wr__smp"> · образец</span>'}</p></div>
        <span class="wr__plate">${ST[w.s]}</span>
        <dl class="wr__data"><div><dt>Длина</dt><dd>${w.km}</dd></div><div><dt>Нагрузка</dt><dd>${w.load === "—" ? "нет проезда" : w.load}</dd></div></dl>`;
      wList.appendChild(li);
    });
    const keep = wCur >= 0 && (f === "all" || WINTER[wCur].s === f);
    const target = keep ? wCur : WINTER.findIndex((w) => f === "all" || w.s === f);
    wCur = -1;
    focusWinter(target);
  };
  renderBoard("all");
  /* keep the board height steady while filtering: on phones the list sits under the map, so lock it to the full list height */
  const mqNarrow = matchMedia("(max-width: 900px)");
  const lockList = () => {
    const on = $(".wb__f button[aria-pressed='true']");
    const f = on ? on.dataset.f : "all";
    wList.style.minHeight = "";
    if (!mqNarrow.matches) return;
    if (f !== "all") renderBoard("all");
    wList.style.minHeight = wList.offsetHeight + "px";
    if (f !== "all") renderBoard(f);
  };
  lockList();
  let lockT;
  addEventListener("resize", () => { clearTimeout(lockT); lockT = setTimeout(lockList, 200); });
  $$(".wb__f button").forEach((b) => b.addEventListener("click", () => {
    $$(".wb__f button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    renderBoard(b.dataset.f);
  }));
  const counts = { open: 0, limit: 0, closed: 0 };
  WINTER.forEach((w) => counts[w.s]++);
  $("#cAll").textContent = WINTER.length;
  $("#cOpen").textContent = counts.open; $("#cLimit").textContent = counts.limit; $("#cClosed").textContent = counts.closed;

  /* ---------- fleet bars, objects ---------- */
  const max = Math.max(...FLEET.map((f) => f[1]));
  const fleet = $("#fleet");
  FLEET.forEach(([name, n], k) => {
    const li = document.createElement("li");
    li.style.setProperty("--w", (n / max * 100).toFixed(1) + "%");
    li.style.setProperty("--k", k);
    li.innerHTML = `<span>${name}</span><b>${n}</b><i></i>`;
    fleet.appendChild(li);
  });
  const objs = $("#objs");
  OBJECTS.forEach((o) => {
    const li = document.createElement("li");
    li.className = "obj rv";
    li.innerHTML = `<b>${o.name}</b><span class="obj-w">${o.what}</span><span class="obj-k">${o.km ? `<strong>${String(o.km).replace(".", ",")}</strong><small>км</small>` : `<span class="none" title="Протяжённость уточняется">—</span>`}</span>`;
    objs.appendChild(li);
  });

  /* ---------- count-up ---------- */
  const countUp = (b) => {
    const to = +b.dataset.count;
    if (!to || reduced) { b.textContent = nf.format(to).replace(/ /g, " "); return; }
    const t0 = performance.now(), dur = 1400, suffix = b.dataset.suffix || "";
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      b.textContent = nf.format(Math.round(to * e)).replace(/ /g, " ") + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  /* ---------- reveal ---------- */
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add("in");
    $$("[data-count]", e.target).forEach(countUp);
    if (e.target.matches("[data-count]")) countUp(e.target);
    io.unobserve(e.target);
  }), { rootMargin: "0px 0px -10% 0px", threshold: .12 });
  $$(".rv, .title, .bars, .map, .num, .vac-stat").forEach((n) => io.observe(n));

  /* ---------- videos play only while on screen ---------- */
  const vids = $$("video");
  if (reduced) vids.forEach((v) => { v.autoplay = false; v.pause(); });
  else {
    const vio = new IntersectionObserver((es) => es.forEach((e) => {
      const v = e.target;
      if (e.isIntersecting) { if (v.preload === "none") v.preload = "auto"; const pr = v.play(); if (pr) pr.catch(() => {}); }
      else v.pause();
    }), { threshold: .05 });
    vids.forEach((v) => vio.observe(v));
  }
  if (reduced && film) $$("[data-count]", film).forEach((n) => io.observe(n));

  const photo = $("#photo"), photoName = $("#photoName");
  if (photo) photo.addEventListener("change", () => { photoName.textContent = photo.files[0] ? photo.files[0].name : "Выбрать фото"; });

  /* ---------- bento tilt + glow ---------- */
  if (finePointer && !reduced) {
    $$(".card").forEach((c) => {
      c.addEventListener("pointermove", (e) => {
        const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        c.classList.add("tilt");
        c.style.setProperty("--mx", x * 100 + "%"); c.style.setProperty("--my", y * 100 + "%");
        c.style.transform = `perspective(900px) rotateX(${(.5 - y) * 4}deg) rotateY(${(x - .5) * 5}deg) translateY(-3px)`;
      });
      c.addEventListener("pointerleave", () => { c.classList.remove("tilt"); c.style.transform = ""; });
    });
  }

  /* ---------- tickers in the bento ---------- */
  $$("[data-tick]").forEach((t, n) => {
    const words = t.dataset.tick.split("|");
    words.forEach((w, i) => { const s = document.createElement("span"); s.textContent = w; if (i) s.className = "wait"; t.appendChild(s); });
    if (reduced) return;
    let i = 0;
    setTimeout(() => setInterval(() => {
      if (document.hidden) return;
      const spans = t.children, cur = spans[i], next = spans[(i + 1) % spans.length];
      cur.className = "out";
      next.className = "wait"; next.getBoundingClientRect();
      next.className = "";
      setTimeout(() => { cur.className = "wait"; }, 650);
      i = (i + 1) % spans.length;
    }, 2600), n * 1300);
  });

  /* ---------- directions: list + stage ---------- */
  const dx = $("#dx"), dxBtns = $$(".dx-i", dx), dxSl = $$(".dx-s", dx);
  let dxCur = -1, dxTimer = null;
  dxBtns.forEach((b, i) => { b.id = "dx-t" + i; dxSl[i].id = "dx-p" + i; b.setAttribute("aria-controls", dxSl[i].id); dxSl[i].setAttribute("aria-labelledby", b.id); });
  const dxGo = (i) => {
    if (i === dxCur) return;
    dxSl.forEach((s) => s.classList.remove("dx-was"));
    if (dxCur >= 0) { dxSl[dxCur].classList.remove("dx-on"); dxSl[dxCur].classList.add("dx-was"); }
    dxSl[i].classList.add("dx-on");
    dxBtns.forEach((b, k) => { b.classList.toggle("dx-act", k === i); b.setAttribute("aria-selected", String(k === i)); b.tabIndex = k === i ? 0 : -1; });
    dxCur = i;
    if (dx.classList.contains("dx-auto")) { const a = dxBtns[i]; a.classList.remove("dx-act"); a.offsetWidth; a.classList.add("dx-act"); }
  };
  const dxStop = () => { dx.classList.remove("dx-auto"); clearInterval(dxTimer); };
  dxBtns.forEach((b, i) => {
    b.addEventListener("click", () => { dxStop(); dxGo(i); });
    b.addEventListener("mouseenter", () => { if (finePointer) { dxStop(); dxGo(i); } });
    b.addEventListener("keydown", (e) => {
      const d = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
      if (!d) return; e.preventDefault(); dxStop();
      const n = (dxCur + d + dxBtns.length) % dxBtns.length; dxGo(n); dxBtns[n].focus();
    });
  });
  dxGo(0);
  if (reduced) dxStop();
  else {
    const dxio = new IntersectionObserver(([e]) => {
      clearInterval(dxTimer);
      if (e.isIntersecting && dx.classList.contains("dx-auto")) dxTimer = setInterval(() => { if (!document.hidden) dxGo((dxCur + 1) % dxBtns.length); }, 6000);
    }, { threshold: .3 });
    dxio.observe(dx);
  }

  /* ---------- production slider ---------- */
  const show = $("#show"), shSl = $$(".sh-slide", show), shTabs = $$(".sh-tab", show), shPlay = $("#shPlay");
  let shCur = -1, shPaused = reduced, shRaf = 0, shP = 0, shLast = 0;
  const SH_DUR = 7000;
  const shGo = (i) => {
    shSl.forEach((s, k) => { s.classList.toggle("on", k === i); s.classList.toggle("out", k === shCur && k !== i); });
    shTabs.forEach((t, k) => { t.setAttribute("aria-selected", String(k === i)); t.firstElementChild.style.transform = k < i ? "scaleX(1)" : "scaleX(0)"; });
    shCur = i; shP = 0;
    const s = SLIDES[i];
    $("#shNum").innerHTML = `${String(i + 1).padStart(2, "0")} <em>/ ${String(SLIDES.length).padStart(2, "0")}</em>`;
    $("#shTag").textContent = s.tag; $("#shTitle").textContent = s.title; $("#shText").textContent = s.text;
  };
  const shLoop = (t) => {
    const dt = shLast ? t - shLast : 0; shLast = t;
    if (!shPaused && !document.hidden) {
      shP += dt / SH_DUR;
      shTabs[shCur].firstElementChild.style.transform = `scaleX(${Math.min(1, shP)})`;
      if (shP >= 1) shGo((shCur + 1) % shSl.length);
    }
    shRaf = requestAnimationFrame(shLoop);
  };
  shTabs.forEach((t, i) => t.addEventListener("click", () => shGo(i)));
  const setPaused = (p) => { shPaused = p; shPlay.classList.toggle("paused", p); shPlay.setAttribute("aria-label", p ? "Продолжить" : "Пауза"); };
  shPlay.addEventListener("click", () => setPaused(!shPaused));
  shGo(0); setPaused(shPaused);
  new IntersectionObserver(([e]) => { cancelAnimationFrame(shRaf); if (e.isIntersecting) { shLast = 0; shRaf = requestAnimationFrame(shLoop); } }).observe(show);

  /* ---------- lightbox ---------- */
  const gBtns = $$("#gallery button"), lb = $("#lb"), lbImg = $("#lbImg"), lbCap = $("#lbCap"), lbN = $("#lbN");
  let lbI = 0, lbFrom = null;
  const lbShow = (i) => {
    lbI = (i + gBtns.length) % gBtns.length;
    const img = $("img", gBtns[lbI]);
    lbImg.src = img.src; lbImg.alt = img.alt; lbCap.textContent = img.alt; lbN.textContent = `${lbI + 1} / ${gBtns.length}`;
  };
  const lbOpen = (i) => { lbFrom = document.activeElement; lbShow(i); lb.classList.add("open"); lb.setAttribute("aria-hidden", "false"); document.body.style.overflow = "hidden"; $(".lb-x", lb).focus(); };
  const lbClose = () => { lb.classList.remove("open"); lb.setAttribute("aria-hidden", "true"); document.body.style.overflow = ""; lbFrom && lbFrom.focus(); };
  gBtns.forEach((b, i) => b.addEventListener("click", () => lbOpen(i)));
  $(".lb-x", lb).addEventListener("click", lbClose);
  $(".lb-prev", lb).addEventListener("click", () => lbShow(lbI - 1));
  $(".lb-next", lb).addEventListener("click", () => lbShow(lbI + 1));
  lb.addEventListener("click", (e) => { if (e.target === lb) lbClose(); });
  addEventListener("keydown", (e) => {
    if (!lb.classList.contains("open")) return;
    if (e.key === "Escape") lbClose();
    if (e.key === "ArrowLeft") lbShow(lbI - 1);
    if (e.key === "ArrowRight") lbShow(lbI + 1);
  });

  /* ---------- report form ---------- */
  const form = $("#repForm"), err = $("#repErr");
  $("#geoBtn").addEventListener("click", () => {
    if (!navigator.geolocation) { err.textContent = "Браузер не умеет определять место. Опишите его словами."; return; }
    $("#geoBtn").textContent = "Определяем…";
    navigator.geolocation.getCurrentPosition(
      (p) => { $("#place").value = `${p.coords.latitude.toFixed(5)}, ${p.coords.longitude.toFixed(5)}`; $("#geoBtn").textContent = "Место определено"; err.textContent = ""; },
      () => { $("#geoBtn").textContent = "Определить моё место"; err.textContent = "Не удалось определить место. Опишите его словами: дорога и километр."; },
      { timeout: 10000 }
    );
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const place = $("#place").value.trim(), tel = $("#tel").value.replace(/\D/g, "");
    if (!place) { err.textContent = "Укажите, где проблема: дорога и километр или адрес."; $("#place").focus(); return; }
    if (tel.length < 10) { err.textContent = "Укажите телефон, чтобы диспетчер мог перезвонить."; $("#tel").focus(); return; }
    err.textContent = "";
    $("#doneTime").textContent = fmt.format(new Date());
    $("#repDone").hidden = false;
    $("#repDone").scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
  });
  /* ---------- v8 motion system: one vocabulary for the whole page ---------- */
  // 1. Display headings rise word by word from under a mask.
  const splitWords = (h) => {
    const nodes = [...h.childNodes]; let i = 0;
    h.textContent = "";
    nodes.forEach((n) => {
      if (n.nodeType !== 3) { h.appendChild(n); return; }
      n.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { h.appendChild(document.createTextNode(" ")); return; }
        const w = document.createElement("span"), s = document.createElement("span");
        w.className = "w"; s.textContent = part; s.style.setProperty("--wi", i++);
        w.appendChild(s); h.appendChild(w);
      });
    });
  };
  $$(".title, .ice__t, .hero h1").forEach(splitWords);

  // 2. Groups of cards come in one after another.
  const SG = [".ct-desk", ".objs", ".perks", ".vac-stats", ".nums", ".jobs", ".divs", ".gallery", ".f-grid", ".wb__f", ".dx-list", ".rep", ".ct-top", ".row2"];
  SG.forEach((s) => $$(s).forEach((g) => {
    g.classList.add("sg");
    [...g.children].forEach((ch, i) => { ch.classList.remove("rv"); ch.style.setProperty("--i", i); });
  }));
  // 3. Big photo, video and data panels open out of a frame.
  $$(".dx-stage, .show, .vac-hero, .wb, .net").forEach((m) => m.classList.add("mr"));

  const mio = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add("in");
    mio.unobserve(e.target);
  }), { rootMargin: "0px 0px -12% 0px", threshold: .08 });
  $$(".sg, .mr").forEach((n) => mio.observe(n));

  // the bento follows the hero copy on load
  // bento mini map of the branch network: smoothed roads, soft river, labelled hubs
  const smooth = (d) => {
    const pts = d.replace(/^M/, "").split(/\s*L\s*/).map((s) => s.trim().split(/\s+/).map(Number));
    if (pts.length < 3) return d;
    let out = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      out += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0]} ${p2[1]}`;
    }
    return out;
  };
  const mini = $("#mini");
  if (mini) {
    const defs = el("defs", {}, mini);
    const lg = el("linearGradient", { id: "mRiv", x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
    [[0, .04], [.5, .3], [1, .1]].forEach(([o, a]) => el("stop", { offset: o, "stop-color": "#6FB2F2", "stop-opacity": a }, lg));
    const gRv = el("g", { class: "m-riv" }, mini), gRd = el("g", { class: "m-rd" }, mini), gWt = el("g", { class: "m-w" }, mini), gNd = el("g", { class: "m-n" }, mini);
    RIVERS.forEach((d) => el("path", { d, stroke: "url(#mRiv)" }, gRv));
    ROADS.forEach((d, i) => el("path", { d: smooth(d), pathLength: 1, style: `--d:${i * 80}ms` }, gRd));
    WINTERS.forEach((d) => el("path", { d }, gWt));
    const LABEL = { 0: -26, 3: 46 };
    BRANCHES.forEach((b, i) => {
      const g = el("g", { class: i === 0 ? "hq" : "", style: `--d:${1300 + i * 110}ms`, transform: `translate(${b.x} ${b.y})` }, gNd);
      el("circle", { r: i === 0 ? 28 : 18, class: "halo" }, g);
      el("circle", { r: i === 0 ? 10 : 7, class: "nd" }, g);
      if (i in LABEL) el("text", { y: LABEL[i] }, g).textContent = b.city;
    });
  }
  const bento = $(".bento .grid");
  if (bento) {
    bento.classList.add("sg");
    [...bento.children].forEach((ch, i) => ch.style.setProperty("--i", i));
    setTimeout(() => bento.classList.add("in"), reduced ? 0 : 450);
  }

  /* ---------- v22: mobile dock hides over hero CTA, report form and footer ---------- */
  (() => {
    const dockEl = $(".dock"); if (!dockEl || !("IntersectionObserver" in window)) return;
    const seen = new Set();
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target));
      dockEl.classList.toggle("is-hidden", seen.size > 0);
    }, { threshold: 0 });
    [".hero-act", "#report", "footer"].forEach((q) => { const el = $(q); if (el) io.observe(el); });
  })();
})();
