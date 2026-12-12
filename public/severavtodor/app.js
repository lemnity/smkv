(() => {
  "use strict";

  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const telHref = (t) => "tel:" + t.replace(/[^\d+]/g, "");

  /* ---------- data ---------- */
  const BRANCHES = [
    { city: "Сургут", role: "Аппарат управления и Филиал №3", addr: "ул. Промышленная, 5", tel: "+7 (3462) 22-49-10", x: 558, y: 295, lx: 14, ly: -12 },
    { city: "Нижневартовск", role: "Филиал №1", addr: "п/о № 6, а/я 210", tel: "+7 (3466) 61-39-54", x: 711, y: 326, lx: -150, ly: 36 },
    { city: "Нефтеюганск", role: "Филиал №4", addr: "Промзона «Левый берег Юганской Оби»", tel: "+7 (3463) 25-04-12", x: 520, y: 310, lx: -148, ly: -14 },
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
  const clock = $("#clock");
  const tick = () => { clock.textContent = fmt.format(new Date()); };
  tick(); setInterval(tick, 15000);

  /* ---------- winter roads: hero card and full board ---------- */
  const stSpan = (s) => `<span class="st st--${s}">${ST[s]}</span>`;
  $("#nowList").innerHTML = WINTER.slice(0, 3).map((w) => `<li><span>${w.name}</span>${stSpan(w.s)}</li>`).join("");
  const wtBody = $("#wtBody");
  wtBody.innerHTML = WINTER.map((w) =>
    `<tr data-s="${w.s}"><th scope="row">${w.name}</th><td>${w.area}</td><td>${w.km} км</td><td>${w.load}</td><td>${stSpan(w.s)}</td></tr>`).join("");
  const segBtns = $$(".seg button");
  const wtLive = $("#wtLive");
  segBtns.forEach((b) => b.addEventListener("click", () => {
    const f = b.dataset.f;
    segBtns.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    let n = 0;
    $$("tr[data-s]", wtBody).forEach((tr) => { const on = f === "all" || tr.dataset.s === f; tr.hidden = !on; if (on) n++; });
    wtLive.textContent = `Показано участков: ${n}. В концепте только первая строка взята из реальной сводки.`;
  }));

  /* ---------- fleet bars ---------- */
  const fleetMax = Math.max(...FLEET.map((f) => f[1]));
  $("#fleet").innerHTML = FLEET.map(([name, n], k) =>
    `<li style="--k:${k}"><span>${name}</span><i style="--w:${(n / fleetMax * 100).toFixed(1)}%" aria-hidden="true"></i><b>${n}</b></li>`).join("");

  /* ---------- objects ---------- */
  const maxKm = Math.max(...OBJECTS.map((o) => o.km));
  $("#segs").innerHTML = OBJECTS.map((o, k) => `
    <li style="--k:${k}"><div><b>${o.name}</b><small>${o.what}</small></div>
    <div class="segs__bar"><span class="segs__track" aria-hidden="true"><i style="--w:${o.km ? Math.max(o.km / maxKm * 100, 1.5).toFixed(1) : 0}%"></i></span><span class="segs__km">${o.km ? String(o.km).replace(".", ",") + " км" : "—"}</span></div></li>`).join("");

  /* ---------- branches ---------- */
  $("#branchList").innerHTML = BRANCHES.map((b) =>
    `<li><small>${b.role}</small><b>${b.city}</b><span>${b.addr}</span><a href="${telHref(b.tel)}">${b.tel}</a></li>`).join("");

  /* ---------- odometer digits ---------- */
  function buildOdo(el) {
    const txt = el.textContent.trim();
    el.textContent = "";
    const sr = document.createElement("span"); sr.className = "visually-hidden"; sr.textContent = txt; el.appendChild(sr);
    [...txt].forEach((ch, k) => {
      const d = document.createElement("span"); d.className = "d"; d.setAttribute("aria-hidden", "true");
      const col = document.createElement("span"); col.className = "d__col"; col.style.setProperty("--k", k);
      col.innerHTML = "0123456789".split("").map((n) => `<span>${n}</span>`).join("");
      col.dataset.v = ch;
      d.appendChild(col); el.appendChild(d);
    });
  }
  const runOdo = (el) => $$(".d__col", el).forEach((c) => { c.style.transform = `translateY(-${(+c.dataset.v * 1.05).toFixed(2)}em)`; });
  $$(".odo").forEach((el) => { buildOdo(el); if (reduced) runOdo(el); });

  /* ---------- bridge cables ---------- */
  let cab = "";
  for (let i = 0; i < 12; i++) {
    const y = 60 + i * 14, dx = 40 + i * 21;
    cab += `<line pathLength="1" style="--i:${i}" x1="300" y1="${y}" x2="${300 - dx}" y2="360"/><line pathLength="1" style="--i:${i}" x1="300" y1="${y}" x2="${300 + dx}" y2="360"/>`;
  }
  $("#cables").innerHTML = cab;

  /* ---------- branch map nodes ---------- */
  const SVGNS = "http://www.w3.org/2000/svg";
  BRANCHES.forEach((b, i) => {
    const g = document.createElementNS(SVGNS, "g");
    g.style.setProperty("--i", i);
    g.innerHTML = `<circle cx="${b.x}" cy="${b.y}" r="9"/><text x="${b.x + b.lx}" y="${b.y + b.ly}">${b.city}</text>`;
    $("#mapNodes").appendChild(g);
  });

  /* ---------- gentle reveals: the road, bars, segments ---------- */
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add("in");
    $$(".odo", e.target).forEach(runOdo);
    io.unobserve(e.target);
  }), { threshold: 0.3 });
  $$("#road, #fleet, #segs, #bridgeSvg, #map, .facts").forEach((el) => io.observe(el));

  /* ---------- the centre line: spans the kilometre posts, painted as you read ---------- */
  const line = $(".line");
  const plates = $$(".km__plate");
  const main = $("#main");
  let ticking = false;
  function paint() {
    ticking = false;
    const r = line.getBoundingClientRect();
    if (!r.height) return;
    const k = reduced ? 1 : Math.min(1, Math.max(0, (innerHeight * 0.6 - r.top) / r.height));
    line.style.setProperty("--paint", k.toFixed(4));
  }
  function layoutLine() {
    if (!plates.length || getComputedStyle(line).display === "none") return;
    const m = main.getBoundingClientRect().top + scrollY;
    const first = plates[0].getBoundingClientRect().top + scrollY - m;
    const last = plates[plates.length - 1].getBoundingClientRect().top + scrollY - m;
    line.style.setProperty("--l-top", `${first}px`);
    line.style.setProperty("--l-h", `${last - first + 40}px`);
    paint();
  }
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(paint); } }, { passive: true });
  addEventListener("resize", layoutLine);
  addEventListener("load", layoutLine);
  if (document.fonts) document.fonts.ready.then(layoutLine);
  layoutLine();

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

  /* ---------- mobile menu ---------- */
  const burger = $(".burger"), drawer = $("#drawer");
  const setOpen = (open) => { burger.setAttribute("aria-expanded", String(open)); burger.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню"); drawer.hidden = !open; };
  burger.addEventListener("click", () => setOpen(drawer.hidden));
  drawer.addEventListener("click", (e) => { if (e.target.closest("a")) setOpen(false); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !drawer.hidden) { setOpen(false); burger.focus(); } });

  /* ---------- current section in the menu ---------- */
  const links = $$(".nav a");
  const so = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) links.forEach((a) => a.toggleAttribute("aria-current", a.getAttribute("href") === "#" + e.target.id));
  }), { rootMargin: "-45% 0px -50% 0px" });
  $$("main > section").forEach((s) => so.observe(s));
  // v3c: gentle parallax on the photo chapters
  const chapters = [...document.querySelectorAll(".chapter img")];
  if (chapters.length && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    let ticking = false;
    const drift = () => {
      ticking = false;
      const vh = innerHeight;
      for (const img of chapters) {
        const r = img.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) continue;
        const k = (r.top + r.height / 2 - vh / 2) / vh;
        img.style.setProperty("--py", (k * -40).toFixed(1) + "px");
      }
    };
    addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(drift); } }, { passive: true });
    drift();
  }
})();
