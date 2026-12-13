(() => {
  "use strict";

  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const nf = new Intl.NumberFormat("ru-RU");
  const rub = (n) => nf.format(Math.round(n)).replace(/\s/g, " ") + " ₽";
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const plural = (n, a, b, c) => { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? b : c; };
  const MAIL = "sa-znaki@yandex.ru";

  /* =====================================================================
     header: solid on scroll + progress, hero parallax
     ===================================================================== */
  const top = $("#top"), heroEl = $(".hero");
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
    top.classList.toggle("solid", y > 40);
    top.style.setProperty("--p", h > 0 ? (y / h).toFixed(4) : 0);
    if (reduced) return;
    const hs = Math.min(1, y / (innerHeight * .85)).toFixed(3);
    if (heroEl.style.getPropertyValue("--hs") !== hs) heroEl.style.setProperty("--hs", hs);
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener("resize", () => requestAnimationFrame(onScroll), { passive: true });
  requestAnimationFrame(onScroll);

  /* =====================================================================
     slide-in panels (menu, cart) with focus trap
     ===================================================================== */
  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';
  let openPanel = null, lastFocus = null;
  const setPanel = (el, open, focusEl) => {
    if (open) { lastFocus = document.activeElement; openPanel = el; }
    else if (openPanel === el) openPanel = null;
    el.classList.toggle("open", open);
    el.setAttribute("aria-hidden", String(!open));
    document.body.style.overflow = open ? "hidden" : "";
    if (open) setTimeout(() => (focusEl || $(FOCUSABLE, el)).focus(), 30);
    else if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
    syncDock();
  };
  addEventListener("keydown", (e) => {
    if (!openPanel) return;
    if (e.key === "Escape") { e.preventDefault(); setPanel(openPanel, false); if (openPanel === null) burger.setAttribute("aria-expanded", "false"); return; }
    if (e.key !== "Tab") return;
    const f = $$(FOCUSABLE, openPanel).filter((n) => n.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  const drawer = $("#drawer"), burger = $("#burger");
  const setDrawer = (open) => { burger.setAttribute("aria-expanded", String(open)); setPanel(drawer, open, $(".drawer__x", drawer)); };
  burger.addEventListener("click", () => setDrawer(true));
  $$("[data-close]", drawer).forEach((b) => b.addEventListener("click", () => setDrawer(false)));
  $$(".drawer nav a", drawer).forEach((a) => a.addEventListener("click", () => setDrawer(false)));

  /* =====================================================================
     catalog data: normalise window.SZ_CATALOG defensively
     ===================================================================== */
  const FALLBACK = ["Дорожные знаки", "Производственные знаки", "Железнодорожные знаки", "Таблички", "Широкоформатная печать", "Изготовление и нанесение изображения на автотранспорт", "Контурная маркировка", "Средства ограждения"];
  const RAW = Array.isArray(window.SZ_CATALOG) ? window.SZ_CATALOG : [];
  const filmType = (label) => { const m = /^\s*([АБВ])\s*·/.exec(label || ""); return m ? m[1] : ""; };
  const shortLabel = (v) => v.film ? v.label.split("·")[0].trim() : v.label;
  const collator = new Intl.Collator("ru", { numeric: true, sensitivity: "base" });

  const GROUPS = RAW.filter((g) => g && g.name).map((g, gi) => {
    const gid = String(g.id != null ? g.id : "g" + gi);
    const cats = (Array.isArray(g.cats) ? g.cats : []).filter(Boolean).map((c, ci) => {
      const cid = String(c.id != null ? c.id : gid + "-" + ci);
      const byKey = new Map();
      (Array.isArray(c.items) ? c.items : []).filter(Boolean).forEach((it) => {
        const code = String(it.code == null ? "" : it.code).trim(), name = String(it.name || "").trim();
        const k = code + "\u0001" + name;
        let p = byKey.get(k);
        if (!p) { p = { code, name, img: "", variants: [], gid, gname: g.name, cid, cname: c.name || "" }; byKey.set(k, p); }
        if (!p.img && it.img) p.img = String(it.img);
        const price = typeof it.price === "number" ? it.price : parseFloat(String(it.price || "").replace(/[^\d.,]/g, "").replace(",", ".")) || 0;
        const label = String(it.film || "").trim();
        p.variants.push({ label, price, film: filmType(label) });
      });
      const products = [...byKey.values()].map((p, i) => {
        p.key = cid + "\u0001" + p.code + "\u0001" + p.name;
        p.i = i;
        p.films = new Set(p.variants.map((v) => v.film).filter(Boolean));
        p.minPrice = Math.min(...p.variants.map((v) => v.price || Infinity));
        p.hay = (p.code + " " + p.name + " " + p.variants.map((v) => v.label).join(" ")).toLowerCase().replace(/ё/g, "е");
        return p;
      });
      return { id: cid, name: c.name || "Без названия", img: c.img || "", note: String(c.note || "").trim(), products };
    });
    const count = cats.reduce((s, c) => s + c.products.length, 0);
    return { id: gid, name: g.name, cats, count };
  });
  const HAS_DATA = GROUPS.some((g) => g.count > 0);
  const PRODUCTS = new Map();
  GROUPS.forEach((g) => g.cats.forEach((c) => c.products.forEach((p) => PRODUCTS.set(p.key, p))));

  /* =====================================================================
     cart (localStorage)
     ===================================================================== */
  const LS = "sz-cart-v1";
  let cart = [];
  try { const v = JSON.parse(localStorage.getItem(LS) || "[]"); if (Array.isArray(v)) cart = v.filter((l) => l && l.id && l.qty > 0); } catch (e) { cart = []; }
  const saveCart = () => { try { localStorage.setItem(LS, JSON.stringify(cart)); } catch (e) { /* private mode */ } };
  const lineId = (p, v) => p.key + "\u0001" + (v ? v.label : "");
  const cartQtyFor = (p) => cart.filter((l) => l.pkey === p.key).reduce((s, l) => s + l.qty, 0);
  const cartTotal = () => cart.reduce((s, l) => s + (l.price || 0) * l.qty, 0);
  const cartCount = () => cart.reduce((s, l) => s + l.qty, 0);

  const addToCart = (p, v, qty) => {
    const id = lineId(p, v);
    const ex = cart.find((l) => l.id === id);
    if (ex) ex.qty = Math.min(9999, ex.qty + qty);
    else cart.push({ id, pkey: p.key, code: p.code, name: p.name, variant: v ? v.label : "", price: v ? v.price : 0, qty, group: p.gname, cat: p.cname });
    saveCart(); renderCart();
    announce(`Добавлено в заявку: ${p.code ? p.code + " " : ""}${p.name}, ${qty} шт. Всего позиций: ${cart.length}.`);
    const btn = $(".cart-btn"); btn.classList.remove("bump"); void btn.offsetWidth; btn.classList.add("bump");
  };
  const addRequest = (cat) => {
    const id = "req\u0001" + cat.id;
    if (!cart.find((l) => l.id === id)) cart.push({ id, pkey: id, code: "", name: "Под заказ: " + cat.name, variant: "размеры и тираж — в комментарии", price: 0, qty: 1, group: "", cat: cat.name, req: true });
    saveCart(); renderCart();
    announce(`В заявку добавлен запрос: ${cat.name}.`);
    openCart($("#oNote"));
  };

  const live = $("#cartLive");
  let liveT;
  const announce = (msg) => { clearTimeout(liveT); live.textContent = ""; liveT = setTimeout(() => { live.textContent = msg; }, 60); };

  /* =====================================================================
     catalog board
     ===================================================================== */
  const cb = $("#cb"), tabsEl = $("#cbGroups"), panel = $("#cbPanel"), chipsEl = $("#cbChips"), statusEl = $("#cbStatus");
  const resEl = $("#cbRes"), gridEl = $("#cbGrid"), emptyEl = $("#cbEmpty"), moreEl = $("#cbMore");
  const qEl = $("#cbQ"), clearEl = $("#cbClear"), sortEl = $("#cbSort"), filmEl = $("#cbFilm");
  const PAGE = 36;
  const state = { g: 0, c: "all", q: "", film: "", sort: "code" };
  const chosen = new Map();   // product key -> variant index
  const qtyLocal = new Map(); // product key -> qty on the card
  let list = [], shown = 0;

  const groupList = HAS_DATA ? GROUPS : FALLBACK.map((name, i) => ({ id: "f" + i, name, cats: [], count: 0 }));

  // tabs
  groupList.forEach((g, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "cb-tab"; b.id = "cbt-" + i; b.setAttribute("role", "tab");
    b.setAttribute("aria-controls", "cbPanel");
    b.innerHTML = `<span>${esc(g.name)}</span>${HAS_DATA ? `<small>${g.count || "—"}</small>` : ""}`;
    b.addEventListener("click", () => selectGroup(i, true));
    tabsEl.appendChild(b);
  });
  const tabs = $$(".cb-tab", tabsEl);
  tabsEl.addEventListener("keydown", (e) => {
    const k = e.key, n = tabs.length;
    let to = -1;
    if (k === "ArrowDown" || k === "ArrowRight") to = (state.g + 1) % n;
    else if (k === "ArrowUp" || k === "ArrowLeft") to = (state.g - 1 + n) % n;
    else if (k === "Home") to = 0; else if (k === "End") to = n - 1;
    if (to < 0) return;
    e.preventDefault(); selectGroup(to, true); tabs[to].focus();
  });
  const syncTabs = () => tabs.forEach((t, k) => {
    const on = k === state.g;
    t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1;
    if (on) { panel.setAttribute("aria-labelledby", t.id); }
  });

  // footer catalog links
  const fCat = $("#fCat");
  groupList.forEach((g, i) => {
    const li = document.createElement("li");
    li.innerHTML = `<a href="#catalog" data-goto-i="${i}">${esc(g.name)}</a>`;
    fCat.appendChild(li);
  });
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-goto], [data-goto-i]");
    if (!a) return;
    const i = a.hasAttribute("data-goto-i") ? +a.dataset.gotoI : groupList.findIndex((g) => g.name === a.dataset.goto);
    if (i >= 0) { if (state.q) { qEl.value = ""; state.q = ""; clearEl.hidden = true; } selectGroup(i, false); }
  });

  const curGroup = () => groupList[state.g];
  const curCats = () => { const g = curGroup(); return state.c === "all" ? g.cats : g.cats.filter((c) => c.id === state.c); };

  function selectGroup(i, keepScroll) {
    state.g = i; state.c = "all";
    const g = groupList[i];
    if (g.cats.length === 1) state.c = g.cats[0].id;
    if (state.q) { state.q = ""; qEl.value = ""; clearEl.hidden = true; }
    syncTabs(); renderChips(); render(true);
    if (!keepScroll) { /* came from a link: the hash scroll does the rest */ }
  }

  function renderChips() {
    chipsEl.innerHTML = "";
    chipsEl.classList.toggle("is-search", !!state.q);
    if (state.q) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "chip chip-reset";
      b.innerHTML = `Поиск по всему каталогу · <span>сбросить</span>`;
      b.addEventListener("click", () => { qEl.value = ""; onQuery(); qEl.focus(); });
      chipsEl.appendChild(b);
      return;
    }
    const g = curGroup();
    if (!HAS_DATA || g.cats.length < 2) {
      if (g.cats.length === 1) { const s = document.createElement("span"); s.className = "chip"; s.setAttribute("aria-pressed", "true"); s.innerHTML = chipInner(g.cats[0]); chipsEl.appendChild(s); }
      return;
    }
    const mk = (id, html) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "chip"; b.dataset.c = id;
      b.setAttribute("aria-pressed", String(state.c === id));
      b.innerHTML = html;
      chipsEl.appendChild(b);
    };
    mk("all", `Все <small>${g.count}</small>`);
    g.cats.forEach((c) => mk(c.id, chipInner(c)));
  }
  const chipInner = (c) => `${c.img ? `<img class="chip__img" src="${esc(c.img)}" alt="" width="26" height="26" loading="lazy">` : ""}${esc(c.name)} <small>${c.products.length || "под заказ"}</small>`;
  chipsEl.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-c]");
    if (!b) return;
    state.c = b.dataset.c;
    $$("button[data-c]", chipsEl).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    render(true);
  });
  chipsEl.addEventListener("error", (e) => { if (e.target.tagName === "IMG") e.target.remove(); }, true);

  // film filter (А/Б only — shown when the current set has film variants)
  filmEl.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-film]");
    if (!b || b.disabled) return;
    state.film = b.dataset.film;
    render(true);
  });
  sortEl.addEventListener("change", () => { state.sort = sortEl.value; render(true); });

  let qT;
  const onQuery = () => {
    const v = qEl.value.trim();
    clearEl.hidden = !qEl.value;
    if (v.toLowerCase() === state.q) return;
    const was = !!state.q;
    state.q = v.toLowerCase().replace(/ё/g, "е");
    if (was !== !!state.q) renderChips();
    render(true);
  };
  qEl.addEventListener("input", () => { clearTimeout(qT); qT = setTimeout(onQuery, 140); });
  qEl.addEventListener("keydown", (e) => { if (e.key === "Escape" && qEl.value) { e.stopPropagation(); qEl.value = ""; onQuery(); } });
  clearEl.addEventListener("click", () => { qEl.value = ""; onQuery(); qEl.focus(); });

  const scopeProducts = () => {
    if (state.q) return [...PRODUCTS.values()];
    return curCats().flatMap((c) => c.products);
  };
  const variantFor = (p) => {
    let i = chosen.get(p.key);
    if (state.film) {
      const fi = p.variants.findIndex((v) => v.film === state.film);
      if (fi >= 0 && (i == null || p.variants[i].film !== state.film)) i = fi;
    }
    if (i == null || !p.variants[i]) i = 0;
    return i;
  };

  function compute() {
    const base = scopeProducts();
    const terms = state.q ? state.q.split(/\s+/).filter(Boolean) : [];
    let arr = terms.length ? base.filter((p) => terms.every((t) => p.hay.includes(t))) : base;
    // film availability for the current set
    const has = { А: 0, Б: 0 };
    arr.forEach((p) => { if (p.films.has("А")) has["А"]++; if (p.films.has("Б")) has["Б"]++; });
    const anyFilm = has["А"] + has["Б"] > 0;
    if (state.film && !has[state.film]) state.film = "";
    $$("button[data-film]", filmEl).forEach((b) => {
      const f = b.dataset.film;
      b.disabled = f ? !has[f] : !anyFilm;
      b.setAttribute("aria-pressed", String(f === state.film));
    });
    filmEl.classList.toggle("is-off", !anyFilm);
    filmEl.title = anyFilm ? "" : "В этом разделе позиции без выбора плёнки";
    if (state.film) arr = arr.filter((p) => p.films.has(state.film));
    const price = (p) => { const v = p.variants[variantFor(p)]; return v && v.price ? v.price : Infinity; };
    const s = state.sort;
    arr = arr.slice().sort((a, b) =>
      s === "price-asc" ? price(a) - price(b) || collator.compare(a.code, b.code)
      : s === "price-desc" ? (price(b) === Infinity ? -1 : price(a) === Infinity ? 1 : price(b) - price(a))
      : s === "name" ? collator.compare(a.name, b.name)
      : collator.compare(a.code, b.code) || collator.compare(a.name, b.name));
    return arr;
  }

  function render(reset) {
    cb.classList.toggle("searching", !!state.q);
    if (!HAS_DATA) { renderFallback(); return; }
    list = compute();
    gridEl.innerHTML = ""; shown = 0;
    emptyEl.hidden = true; emptyEl.innerHTML = "";
    if (reset) resEl.scrollTop = 0;
    const g = curGroup();
    // status
    const n = list.length;
    if (state.q) statusEl.innerHTML = `Найдено <b>${n}</b> ${plural(n, "позиция", "позиции", "позиций")} по запросу «${esc(qEl.value.trim())}»`;
    else {
      const where = state.c === "all" ? g.name : (curCats()[0] || {}).name || g.name;
      statusEl.innerHTML = `<b>${esc(where)}</b> · ${n ? `${n} ${plural(n, "позиция", "позиции", "позиций")}` : "изготовление под заказ"}${state.film ? ` · плёнка ${state.film}` : ""}`;
    }
    // notes of the visible categories
    if (!state.q) curCats().filter((c) => c.note && c.products.length).forEach((c) => {
      const li = document.createElement("li"); li.className = "cb__note"; li.textContent = c.note; gridEl.appendChild(li);
    });
    if (!n) { renderEmpty(); return; }
    more();
  }

  function renderEmpty() {
    const cats = state.q ? [] : curCats();
    const madeToOrder = cats.length && cats.every((c) => !c.products.length);
    if (madeToOrder) {
      const c = cats.length === 1 ? cats[0] : { id: curGroup().id, name: curGroup().name, note: "" };
      const note = cats.map((x) => x.note).filter(Boolean).join(" ");
      emptyEl.innerHTML = `<div class="cb__made">${cats.length === 1 && c.img ? `<img src="${esc(c.img)}" alt="" width="160" height="160" loading="lazy">` : ""}<div>
        <span class="cb__made-k">Под заказ</span>
        <h3>${esc(c.name)}: изготовим под вашу задачу</h3>
        <p>${note ? esc(note) + " " : ""}Готового прайса нет — стоимость зависит от размеров, материала и тиража. Оставьте заявку, опишите задачу в комментарии.</p>
        <div class="btns"><button class="btn btn--green" type="button" data-req="${esc(c.id)}">Изготовим под заказ — оставить заявку</button><a class="btn btn--line" href="tel:+73462225580">Позвонить в цех</a></div></div></div>`;
      $("[data-req]", emptyEl).addEventListener("click", () => addRequest(c));
    } else if (state.q) {
      emptyEl.innerHTML = `<h3>Ничего не нашли по запросу «${esc(qEl.value.trim())}»</h3><p>Проверьте шифр (например, 1.1 или 5.19.1) или опишите нужный знак в заявке — изготовим по ГОСТ или по вашему макету.</p><div class="btns"><button class="btn btn--line" type="button" data-reset>Сбросить поиск</button><button class="btn btn--green" type="button" data-cart-open>Открыть заявку</button></div>`;
      $("[data-reset]", emptyEl).addEventListener("click", () => { qEl.value = ""; onQuery(); qEl.focus(); });
    } else {
      emptyEl.innerHTML = `<h3>Нет позиций с таким фильтром</h3><p>Попробуйте другой тип плёнки или раздел.</p><div class="btns"><button class="btn btn--line" type="button" data-reset>Сбросить фильтры</button></div>`;
      $("[data-reset]", emptyEl).addEventListener("click", () => { state.film = ""; render(true); });
    }
    emptyEl.hidden = false;
  }

  function renderFallback() {
    statusEl.innerHTML = `Каталог обновляется — цены и наличие уточните в цехе`;
    gridEl.innerHTML = "";
    filmEl.classList.add("is-off");
    $$("button[data-film]", filmEl).forEach((b) => { b.disabled = true; });
    emptyEl.hidden = false;
    emptyEl.innerHTML = `<div class="cb__fallback">${FALLBACK.map((n) => `<a href="#contacts">${esc(n)}<span>Цены по телефону →</span></a>`).join("")}</div>`;
  }

  function more() {
    const frag = document.createDocumentFragment();
    const end = Math.min(list.length, shown + PAGE);
    for (let i = shown; i < end; i++) frag.appendChild(card(list[i], i - shown));
    gridEl.appendChild(frag);
    shown = end;
    moreEl.hidden = shown >= list.length;
  }
  const moreIO = new IntersectionObserver((es) => { if (es[0].isIntersecting && shown < list.length) more(); }, { root: resEl, rootMargin: "0px 0px 600px 0px" });
  moreIO.observe(moreEl);

  const ph = (p) => `<span class="ph"><b>${esc(p.code || "—")}</b></span>`;
  function card(p, k) {
    const li = document.createElement("li");
    li.className = "it"; li.dataset.key = p.key;
    if (k < 12) li.style.setProperty("--d", k * 30 + "ms"); else li.style.animation = "none";
    const vi = variantFor(p), v = p.variants[vi];
    const q = qtyLocal.get(p.key) || 1;
    const inCart = cartQtyFor(p);
    const filmVars = p.variants.length > 1 && p.variants.every((x) => x.film);
    let varHtml;
    if (p.variants.length === 1) varHtml = `<span class="it__var-one">${v.label ? esc(v.label) : "Стандартное исполнение"}</span>`;
    else if (filmVars && p.variants.length <= 3) varHtml = `<div class="it__seg" role="group" aria-label="Плёнка для ${esc(p.code)}">${p.variants.map((x, i) => `<button type="button" data-v="${i}" aria-pressed="${i === vi}" title="Плёнка ${esc(x.label)}"><i class="fd fd--${x.film === "Б" ? "b" : "a"}" aria-hidden="true"></i><span class="seg-l">Плёнка </span>${esc(x.film)}</button>`).join("")}</div>`;
    else varHtml = `<label class="it__sel"><span class="vh">Исполнение для ${esc(p.code || p.name)}</span><select data-vsel>${p.variants.map((x, i) => `<option value="${i}"${i === vi ? " selected" : ""}>${esc(x.label || "Стандартное")} — ${x.price ? rub(x.price) : "по запросу"}</option>`).join("")}</select></label>`;
    li.innerHTML = `
      <div class="it__img">${p.img ? `<img src="${esc(p.img)}" alt="" width="240" height="180" loading="lazy" decoding="async">` : ph(p)}${inCart ? `<span class="it__in">В заявке: ${inCart}</span>` : ""}</div>
      <div class="it__body">
        <div class="it__meta">${p.code ? `<span class="it__code">${esc(p.code)}</span>` : ""}${state.q ? `<span class="it__grp">${esc(p.cname)}</span>` : ""}</div>
        <h3 class="it__name" title="${esc(p.name)}">${esc(p.name)}</h3>
        <div class="it__var">${varHtml}</div>
        <p class="it__price">${v.price ? `<b>${rub(v.price)}</b><small>/ шт.</small>` : `<span class="ask">Цена по запросу</span>`}</p>
        <div class="it__buy">
          <div class="qty"><button type="button" data-q="-1" aria-label="Меньше"${q <= 1 ? " disabled" : ""}>−</button><input type="number" inputmode="numeric" min="1" max="9999" value="${q}" aria-label="Количество, шт."><button type="button" data-q="1" aria-label="Больше">+</button></div>
          <button type="button" class="add">В заявку</button>
        </div>
      </div>`;
    return li;
  }
  const refreshCard = (li) => {
    const p = PRODUCTS.get(li.dataset.key); if (!p) return;
    const fresh = card(p, 99);
    fresh.style.animation = "none";
    li.replaceWith(fresh);
    return fresh;
  };

  gridEl.addEventListener("error", (e) => {
    const img = e.target;
    if (img.tagName !== "IMG" || !img.closest(".it__img")) return;
    const p = PRODUCTS.get(img.closest(".it").dataset.key);
    img.outerHTML = ph(p || { code: "" });
  }, true);

  gridEl.addEventListener("click", (e) => {
    const li = e.target.closest(".it"); if (!li) return;
    const p = PRODUCTS.get(li.dataset.key); if (!p) return;
    const vb = e.target.closest("[data-v]");
    if (vb) { chosen.set(p.key, +vb.dataset.v); const n = refreshCard(li); $(`[data-v="${vb.dataset.v}"]`, n).focus(); return; }
    const qb = e.target.closest("[data-q]");
    if (qb) {
      const inp = $(".qty input", li);
      const q = Math.max(1, Math.min(9999, (parseInt(inp.value, 10) || 1) + +qb.dataset.q));
      inp.value = q; qtyLocal.set(p.key, q);
      $('[data-q="-1"]', li).disabled = q <= 1;
      return;
    }
    const add = e.target.closest(".add");
    if (add) {
      const inp = $(".qty input", li);
      const q = Math.max(1, Math.min(9999, parseInt(inp.value, 10) || 1));
      addToCart(p, p.variants[variantFor(p)], q);
      qtyLocal.delete(p.key);
      const n = refreshCard(li);
      const b = $(".add", n);
      b.classList.add("done"); b.textContent = "Добавлено ✓"; b.focus();
      setTimeout(() => { if (b.isConnected) { b.classList.remove("done"); b.textContent = "В заявку"; } }, 1600);
    }
  });
  gridEl.addEventListener("change", (e) => {
    const li = e.target.closest(".it"); if (!li) return;
    const p = PRODUCTS.get(li.dataset.key); if (!p) return;
    if (e.target.matches("[data-vsel]")) { chosen.set(p.key, +e.target.value); const n = refreshCard(li); $("[data-vsel]", n).focus(); }
    else if (e.target.matches(".qty input")) {
      const q = Math.max(1, Math.min(9999, parseInt(e.target.value, 10) || 1));
      e.target.value = q; qtyLocal.set(p.key, q);
      $('[data-q="-1"]', li).disabled = q <= 1;
    }
  });

  /* =====================================================================
     cart panel
     ===================================================================== */
  const cartEl = $("#cart"), cartList = $("#cartList");
  const openCart = (focusEl) => setPanel(cartEl, true, focusEl && focusEl.nodeType ? focusEl : $(".cart__x", cartEl));
  const closeCart = () => setPanel(cartEl, false);
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-cart-open]")) { e.preventDefault(); openCart(); return; }
    const c = e.target.closest("[data-cart-close]");
    if (c && cartEl.contains(c)) { if (c.tagName !== "A") e.preventDefault(); closeCart(); }
  });

  function renderCart() {
    const n = cartCount(), lines = cart.length, sum = cartTotal();
    $("#cartCount").textContent = lines;
    $("#cartBtnLabel").textContent = `, позиций в заявке: ${lines}`;
    $(".cart-btn").classList.toggle("has", lines > 0);
    $("#cartN").textContent = lines ? `${lines} ${plural(lines, "позиция", "позиции", "позиций")} · ${n} шт.` : "";
    $("#cartSum").textContent = rub(sum);
    cartEl.classList.toggle("empty", !lines);
    cartList.innerHTML = cart.map((l, i) => `
      <li data-i="${i}">
        <div class="ci__t"><b>${l.code ? esc(l.code) + " · " : ""}${esc(l.name)}</b><small>${[l.variant, l.cat].filter(Boolean).map(esc).join(" · ")}</small></div>
        <button type="button" class="ci__rm" data-rm aria-label="Убрать из заявки: ${esc(l.code + " " + l.name)}">×</button>
        <div class="ci__row">
          <div class="qty"><button type="button" data-cq="-1" aria-label="Меньше"${l.qty <= 1 ? " disabled" : ""}>−</button><input type="number" inputmode="numeric" min="1" max="9999" value="${l.qty}" aria-label="Количество: ${esc(l.code + " " + l.name)}"><button type="button" data-cq="1" aria-label="Больше">+</button></div>
          <span class="ci__sum">${l.price ? rub(l.price * l.qty) : "по запросу"}${l.price ? `<small>${rub(l.price)} × ${l.qty}</small>` : ""}</span>
        </div>
      </li>`).join("");
    syncDock();
  }
  const refreshVisibleCards = () => $$(".it", gridEl).forEach((li) => {
    const p = PRODUCTS.get(li.dataset.key); if (!p) return;
    const q = cartQtyFor(p), badge = $(".it__in", li);
    if (q && badge) badge.textContent = `В заявке: ${q}`;
    else if (q) $(".it__img", li).insertAdjacentHTML("beforeend", `<span class="it__in">В заявке: ${q}</span>`);
    else if (badge) badge.remove();
  });
  cartList.addEventListener("click", (e) => {
    const li = e.target.closest("li[data-i]"); if (!li) return;
    const i = +li.dataset.i, l = cart[i]; if (!l) return;
    if (e.target.closest("[data-rm]")) {
      cart.splice(i, 1); saveCart(); renderCart(); refreshVisibleCards();
      announce(`Убрано из заявки: ${l.code ? l.code + " " : ""}${l.name}.`);
      const next = $$(".ci__rm", cartList)[Math.min(i, cart.length - 1)];
      (next || $(".cart__x", cartEl)).focus();
      return;
    }
    const b = e.target.closest("[data-cq]");
    if (b) {
      l.qty = Math.max(1, Math.min(9999, l.qty + +b.dataset.cq));
      saveCart(); renderCart(); refreshVisibleCards();
      const nb = $(`li[data-i="${i}"] [data-cq="${b.dataset.cq}"]`, cartList);
      if (nb && !nb.disabled) nb.focus(); else { const inp = $(`li[data-i="${i}"] input`, cartList); inp && inp.focus(); }
    }
  });
  cartList.addEventListener("change", (e) => {
    const li = e.target.closest("li[data-i]"); if (!li || !e.target.matches("input")) return;
    const l = cart[+li.dataset.i]; if (!l) return;
    l.qty = Math.max(1, Math.min(9999, parseInt(e.target.value, 10) || 1));
    saveCart(); renderCart(); refreshVisibleCards();
  });

  // order form
  const form = $("#orderForm"), err = $("#oErr"), ok = $("#oOk");
  const orderText = () => {
    const f = { name: $("#oName").value.trim(), tel: $("#oTel").value.trim(), mail: $("#oMail").value.trim(), note: $("#oNote").value.trim() };
    const rows = cart.map((l, i) => `${i + 1}. ${l.code ? l.code + " " : ""}${l.name}${l.variant ? " (" + l.variant + ")" : ""} — ${l.qty} шт.${l.price ? ` × ${rub(l.price)} = ${rub(l.price * l.qty)}` : ", цена по запросу"}`);
    return [
      "Заявка в цех знаков Филиала №3 «Северавтодор»",
      "",
      `Организация / ФИО: ${f.name || "—"}`,
      `Телефон: ${f.tel || "—"}`,
      `E-mail: ${f.mail || "—"}`,
      "",
      "Позиции:",
      ...rows,
      "",
      `Итого по ценам каталога: ${rub(cartTotal())}`,
      f.note ? `\nКомментарий: ${f.note}` : "",
    ].join("\n").replace(/ /g, " ").trim();
  };
  const validate = () => {
    err.textContent = ""; ok.textContent = "";
    $$(".field", form).forEach((f) => f.removeAttribute("aria-invalid"));
    const bad = (el, msg) => { el.setAttribute("aria-invalid", "true"); err.textContent = msg; el.focus(); return false; };
    if (!cart.length) { err.textContent = "Заявка пуста — добавьте позиции из каталога."; return false; }
    if (!$("#oName").value.trim()) return bad($("#oName"), "Укажите организацию или ФИО.");
    if ($("#oTel").value.replace(/\D/g, "").length < 10) return bad($("#oTel"), "Укажите телефон, чтобы цех мог перезвонить.");
    const m = $("#oMail").value.trim();
    if (m && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m)) return bad($("#oMail"), "Проверьте адрес электронной почты.");
    return true;
  };
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validate()) return;
    const subj = `Заявка с сайта: ${$("#oName").value.trim()}`;
    location.href = `mailto:${MAIL}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(orderText())}`;
    ok.textContent = "Письмо с заявкой подготовлено в почтовой программе — проверьте и отправьте его.";
  });
  const copyText = async (t) => {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) {
      const ta = document.createElement("textarea"); ta.value = t; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      let r = false; try { r = document.execCommand("copy"); } catch (e2) { r = false; }
      ta.remove(); return r;
    }
  };
  $("#oCopy").addEventListener("click", async () => {
    err.textContent = ""; ok.textContent = "";
    if (!cart.length) { err.textContent = "Заявка пуста — добавьте позиции из каталога."; return; }
    const done = await copyText(orderText());
    if (done) ok.textContent = `Заявка скопирована. Вставьте её в письмо на ${MAIL}.`;
    else err.textContent = "Не удалось скопировать автоматически. Отправьте заявку кнопкой «Отправить письмом».";
  });
  $("#oClear").addEventListener("click", () => {
    if (!cart.length) return;
    cart = []; saveCart(); renderCart(); refreshVisibleCards();
    ok.textContent = ""; err.textContent = "";
    announce("Заявка очищена.");
    $(".cart__x", cartEl).focus();
  });

  /* =====================================================================
     mobile dock: shows the cart once it has items
     ===================================================================== */
  const dock = $("#dock"), dockT = $("#dockT");
  const dockSeen = new Set();
  function syncDock() {
    if (!dock) return;
    const lines = cart.length;
    dock.hidden = !lines;
    document.body.classList.toggle("has-dock", !!lines);
    if (lines) dockT.textContent = `Заявка · ${lines} ${plural(lines, "позиция", "позиции", "позиций")} · ${rub(cartTotal())}`;
    dock.classList.toggle("is-hidden", dockSeen.size > 0 || !!openPanel);
  }
  if ("IntersectionObserver" in window) {
    const dio = new IntersectionObserver((es) => { es.forEach((e) => e.isIntersecting ? dockSeen.add(e.target) : dockSeen.delete(e.target)); syncDock(); }, { threshold: 0 });
    [".hero", "footer"].forEach((q) => { const n = $(q); if (n) dio.observe(n); });
  }

  /* =====================================================================
     AXYZ photo switch
     ===================================================================== */
  const ax = $("#eqAxyz");
  if (ax) {
    const main = $(".eqf-main", ax), th = $$(".eqf-th button", ax);
    th.forEach((b) => b.addEventListener("click", () => {
      main.src = b.dataset.src; main.alt = b.dataset.alt;
      th.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    }));
  }

  /* =====================================================================
     motion: word-split titles, groups rise, reveals
     ===================================================================== */
  const splitWords = (h) => {
    const nodes = [...h.childNodes]; let i = 0;
    h.textContent = "";
    nodes.forEach((n) => {
      if (n.nodeType !== 3) { h.appendChild(n); return; }
      n.textContent.split(/([ \t\n]+)/).forEach((part) => {
        if (!part) return;
        if (/^[ \t\n]+$/.test(part)) { h.appendChild(document.createTextNode(" ")); return; }
        const w = document.createElement("span"), s = document.createElement("span");
        w.className = "w"; s.textContent = part; s.style.setProperty("--wi", i++);
        w.appendChild(s); h.appendChild(w);
      });
    });
  };
  if (!reduced) $$(".title, .hero h1").forEach(splitWords);
  [".facts", ".srv", ".q", ".sp", ".eqf", ".eqg", ".steps", ".dlv", ".ct", ".f-grid"].forEach((s) => $$(s).forEach((g) => {
    g.classList.add("sg");
    [...g.children].forEach((ch, i) => ch.style.setProperty("--i", i));
  }));
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add("in"); io.unobserve(e.target);
  }), { rootMargin: "0px 0px -8% 0px", threshold: 0 });
  $$(".rv, .title, .sg").forEach((n) => { if (!n.closest(".bento")) io.observe(n); });
  const facts = $(".bento .facts");
  if (facts) setTimeout(() => facts.classList.add("in"), reduced ? 0 : 450);

  /* ---------- init ---------- */
  syncTabs(); renderChips(); render(true); renderCart();
})();
