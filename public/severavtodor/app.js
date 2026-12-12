(() => {
  "use strict";

  // Branch positions are projected from real coordinates onto the 780×500 schematic:
  // x = (lon − 62.3) · 48.5 + 20, y = (64.2 − lat) · 100.
  const BRANCHES = [
    { city: "Сургут", role: "Аппарат управления и Филиал №3", addr: "ул. Промышленная, 5", tel: "+7 (3462) 22-49-10", x: 558, y: 295, hq: true, lx: 14, ly: -12 },
    { city: "Нижневартовск", role: "Филиал №1", addr: "п/о № 6, а/я 210", tel: "+7 (3466) 61-39-54", x: 711, y: 326, lx: -30, ly: 28 },
    { city: "Нефтеюганск", role: "Филиал №4", addr: "Промзона «Левый берег Юганской Оби»", tel: "+7 (3463) 25-04-12", x: 520, y: 310, lx: -112, ly: -10 },
    { city: "Ханты-Мансийск", role: "Филиал №5", addr: "ул. Мира, 116", tel: "+7 (3467) 38-80-24", x: 346, y: 320, lx: -40, ly: 30 },
    { city: "Урай", role: "Филиал №6", addr: "п. Электросети, производственная база", tel: "+7 (3467) 62-89-36", x: 141, y: 407, lx: 14, ly: 5 },
    { city: "Нягань", role: "Филиал №7", addr: "ул. Южная, 1", tel: "+7 (3467) 22-62-07", x: 169, y: 206, lx: 14, ly: 4 },
    { city: "Югорск", role: "Филиал №9", addr: "ул. Славянская, 6", tel: "+7 (3467) 57-59-99", x: 69, y: 289, lx: -26, ly: 28 },
    { city: "Белоярский", role: "Филиал №10", addr: "ул. Центральная, 30", tel: "+7 (34670) 2-14-10", x: 201, y: 50, lx: 14, ly: 5 },
  ];

  const FLEET = [
    ["Комбинированные дорожные машины", 234],
    ["Универсальные дорожные машины", 94],
    ["Автогрейдеры", 58],
    ["Снегоочистители", 40],
    ["Катки средние", 39],
    ["Бульдозеры", 28],
    ["Экскаваторы", 21],
    ["Автомобили специальные", 18],
    ["Асфальтосмесительные установки", 17],
    ["Асфальтоукладчики", 15],
    ["Краны", 15],
    ["Катки тяжёлые", 12],
    ["Специальная гусеничная техника", 11],
    ["Холодные фрезы", 9],
    ["Катки лёгкие", 8],
  ];

  const SVGNS = "http://www.w3.org/2000/svg";
  const telHref = (t) => "tel:" + t.replace(/[^\d+]/g, "");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- map ---- */
  const map = document.querySelector(".map");
  const g = document.getElementById("branches");
  const card = {
    name: document.getElementById("mcName"),
    role: document.getElementById("mcRole"),
    tel: document.getElementById("mcTel"),
  };
  const nodes = [];

  function select(i) {
    const b = BRANCHES[i];
    nodes.forEach((n, j) => n.classList.toggle("is-on", j === i));
    card.name.textContent = b.city;
    card.role.textContent = `${b.role}. ${b.addr}`;
    card.tel.textContent = b.tel;
    card.tel.href = telHref(b.tel);
  }

  BRANCHES.forEach((b, i) => {
    const n = document.createElementNS(SVGNS, "g");
    n.setAttribute("class", "node" + (b.hq ? " is-hq" : ""));
    n.setAttribute("tabindex", "0");
    n.setAttribute("role", "button");
    n.setAttribute("aria-label", `${b.city}: ${b.role}`);
    n.style.setProperty("--i", i);
    n.innerHTML =
      `<circle class="hit" cx="${b.x}" cy="${b.y}" r="20"/>` +
      `<circle class="ring" cx="${b.x}" cy="${b.y}" r="${b.hq ? 10 : 8}"/>` +
      `<circle class="core" cx="${b.x}" cy="${b.y}" r="3"/>` +
      `<text x="${b.x + b.lx}" y="${b.y + b.ly}">${b.city}</text>`;
    n.addEventListener("mouseenter", () => select(i));
    n.addEventListener("focus", () => select(i));
    n.addEventListener("click", () => select(i));
    n.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(i); }
    });
    g.appendChild(n);
    nodes.push(n);
  });
  select(0);

  document.querySelectorAll(".roads path").forEach((p, i) => p.style.setProperty("--i", i));
  if (!reduced) map.classList.add("is-drawing");

  /* ---- branch list in contacts ---- */
  const list = document.getElementById("branchList");
  list.innerHTML = BRANCHES.map((b) => `
    <li><small>${b.role}</small><b>${b.city}</b><span>${b.addr}</span><a href="${telHref(b.tel)}">${b.tel}</a></li>`).join("");

  /* ---- fleet bars ---- */
  const bars = document.getElementById("bars");
  const max = FLEET[0][1];
  bars.innerHTML = FLEET.map(([name, n], i) => `
    <li style="--i:${i}"><span>${name}</span><span class="bar" aria-hidden="true"><i style="--w:${(n / max * 100).toFixed(1)}%"></i></span><b>${n}</b></li>`).join("");
  if (!reduced && "IntersectionObserver" in window) {
    bars.classList.add("is-pending");
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) { bars.classList.remove("is-pending"); io.disconnect(); }
    }, { threshold: 0.25 });
    io.observe(bars);
  }

  /* ---- winter roads board ---- */
  // First row is from the real 10.12.2026 bulletin; the rest are sample rows for the concept.
  const WINTER = [
    { name: "с. Былино — п. Зайцева речка", area: "Нижневартовский", km: "14,2", load: "до 30 т", s: "open" },
    { name: "Ледовая переправа через Обь", area: "Октябрьский", km: "1,2", load: "до 15 т", s: "limit" },
    { name: "Автозимник к п. Ванзеват", area: "Белоярский", km: "48", load: "—", s: "closed" },
    { name: "Ледовая переправа через Иртыш", area: "Ханты-Мансийский", km: "0,9", load: "до 10 т", s: "limit" },
    { name: "Автозимник к д. Сартынья", area: "Берёзовский", km: "62", load: "до 25 т", s: "open" },
    { name: "Автозимник к п. Кышик", area: "Ханты-Мансийский", km: "37", load: "—", s: "closed" },
  ];
  const ST = { open: "Открыто", limit: "Ограничение", closed: "Закрыто" };
  const wtBody = document.getElementById("wtBody");
  wtBody.innerHTML = WINTER.map((w) => `
    <tr data-s="${w.s}"><th scope="row">${w.name}</th><td>${w.area}</td><td>${w.km} км</td><td>${w.load}</td><td><span class="st st--${w.s}">${ST[w.s]}</span></td></tr>`).join("") +
    `<tr class="wt__empty" hidden><td colspan="5">Нет участков с таким статусом</td></tr>`;
  const segs = [...document.querySelectorAll(".seg__b")];
  segs.forEach((b) => b.addEventListener("click", () => {
    const f = b.dataset.f;
    segs.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    let shown = 0;
    wtBody.querySelectorAll("tr[data-s]").forEach((tr) => {
      const on = f === "all" || tr.dataset.s === f;
      tr.hidden = !on; shown += on;
    });
    wtBody.querySelector(".wt__empty").hidden = shown > 0;
  }));

  /* ---- problem report ---- */
  const form = document.getElementById("report");
  const err = document.getElementById("reportErr");
  const done = document.getElementById("reportDone");
  document.getElementById("geoBtn").addEventListener("click", (e) => {
    const btn = e.currentTarget;
    if (!navigator.geolocation) { err.textContent = "Браузер не даёт определить место. Укажите дорогу и километр вручную."; return; }
    btn.textContent = "Определяем…";
    navigator.geolocation.getCurrentPosition(
      (p) => {
        form.place.value = `${p.coords.latitude.toFixed(5)}, ${p.coords.longitude.toFixed(5)}`;
        form.place.removeAttribute("aria-invalid");
        btn.textContent = "Место определено";
      },
      () => { btn.textContent = "Определить моё место"; err.textContent = "Не удалось определить место. Укажите дорогу и километр вручную."; },
      { timeout: 8000 }
    );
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
    form.hidden = true;
    done.hidden = false;
    done.focus();
  });

  /* ---- mobile drawer ---- */
  const burger = document.querySelector(".burger");
  const drawer = document.getElementById("drawer");
  const setOpen = (open) => {
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
    drawer.hidden = !open;
  };
  burger.addEventListener("click", () => setOpen(drawer.hidden));
  drawer.addEventListener("click", (e) => { if (e.target.closest("a")) setOpen(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !drawer.hidden) { setOpen(false); burger.focus(); } });

  /* ---- current section in nav ---- */
  const links = [...document.querySelectorAll(".nav a")];
  const secs = links.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  if ("IntersectionObserver" in window) {
    const so = new IntersectionObserver((es) => {
      es.forEach((e) => {
        if (!e.isIntersecting) return;
        links.forEach((a) => a.toggleAttribute("aria-current", a.getAttribute("href") === "#" + e.target.id));
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    secs.forEach((s) => so.observe(s));
  }
})();
