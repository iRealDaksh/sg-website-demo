/* =========================================================================
   Shared UI + page logic (demo build — no backend yet).
   Cart lives in localStorage. Checkout is simulated; the real build swaps
   in the order API, Razorpay and Shiprocket (see PROJECT_PLAN.md).
   ========================================================================= */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const params = new URLSearchParams(location.search);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const inr = (n) => "₹" + Number(n).toLocaleString("en-IN", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
  const round2 = (n) => Math.round(n * 100) / 100;
  const perPiece = (p, s, pack) => round2(p.sizes[s][1] * (packsFor(p).find((k) => k.qty === pack) || packsFor(p)[0]).mult);
  const minPrice = (p) => round2(Math.min(...p.sizes.map((z) => z[1])));
  const sizeList = (p) => p.sizes.map((z) => z[0]).join(" · ");
  const saveOff = (p, k) => Math.round((1 - k.mult / packsFor(p)[0].mult) * 100);

  /* ---------- Icons ---------- */
  const I = {
    cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 4h2.2l2.3 11.2a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1L21 8H6.1"/><circle cx="9.5" cy="20" r="1.3"/><circle cx="17" cy="20" r="1.3"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 7h18M3 12h18M3 17h18"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>',
    minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 12 12 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7.5-.1 1.5-.6 1.8-1.2.2-.6.2-1.1.1-1.2l-.5-.3Z"/></svg>',
    truck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 6h11v10H2zM13 9h4l4 4v3h-8z"/><circle cx="6" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m5 12 4.5 4.5L19 7"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
  };

  /* ---------- Cart store ---------- */
  const Cart = {
    KEY: "sg_cart_v1",
    get() { try { return JSON.parse(localStorage.getItem(this.KEY)) || []; } catch { return []; } },
    set(items) { localStorage.setItem(this.KEY, JSON.stringify(items)); renderCartUI(); },
    add(it) {
      const items = this.get();
      const key = `${it.id}|${it.s}|${it.lid}|${it.pack}`;
      const found = items.find((x) => x.key === key);
      if (found) found.qty += it.qty; else items.push({ ...it, key });
      this.set(items);
    },
    update(key, qty) { this.set(this.get().map((x) => (x.key === key ? { ...x, qty } : x)).filter((x) => x.qty > 0)); },
    remove(key) { this.set(this.get().filter((x) => x.key !== key)); },
    lines() {
      return this.get().map((x) => {
        const p = byId(x.id); if (!p) return null;
        const pc = perPiece(p, x.s, x.pack);
        return { ...x, p, pc, pieces: x.pack * x.qty, total: round2(pc * x.pack * x.qty) };
      }).filter(Boolean);
    },
    totals(cod = false) {
      const lines = this.lines();
      const sub = round2(lines.reduce((a, l) => a + l.total, 0));
      const gst = round2(sub * CONFIG.gst);
      const ship = sub === 0 || sub >= CONFIG.freeShippingAbove ? 0 : CONFIG.shippingFee;
      const codFee = cod ? CONFIG.codFee : 0;
      return { lines, sub, gst, ship, codFee, total: round2(sub + gst + ship + codFee), pieces: lines.reduce((a, l) => a + l.pieces, 0) };
    },
  };

  /* ---------- Layout: header, footer, drawers ---------- */
  const initials = CONFIG.brand.split(" ")[0];
  const rest = CONFIG.brand.split(" ").slice(1).join(" ");
  const waLink = (msg) => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(msg)}`;

  function layout() {
    const page = document.body.dataset.page;
    const navLinks = [
      ["shop.html", "Shop all", "shop"],
      ["shop.html?cat=sweet", "Sweet boxes", ""],
      ["shop.html?cat=cookie", "Cookie boxes", ""],
      ["shop.html?cat=gift", "Gift boxes", ""],
      ["bulk.html", "Bulk & custom", "bulk"],
    ];
    const header = `
      <div class="topbar"><div class="wrap topbar-in">
        <span>Factory-direct prices</span><span class="dot"></span>
        <span>Free shipping above ${inr(CONFIG.freeShippingAbove)}</span><span class="dot"></span>
        <span>GST invoice on every order</span>
        <a class="topbar-wa" href="${waLink("Hi, I have a question about your containers.")}" target="_blank" rel="noopener">${I.wa} WhatsApp us</a>
      </div></div>
      <header class="hdr"><div class="wrap hdr-in">
        <button class="icon-btn burger" aria-label="Open menu" data-open="menu">${I.menu}</button>
        <a class="logo" href="index.html" aria-label="${esc(CONFIG.brand)} home">
          <span class="logo-mark">${esc(initials)}</span><span class="logo-txt">${esc(rest)}<small>Made in our factory</small></span>
        </a>
        <nav class="nav" aria-label="Main">${navLinks.map(([h, t, k]) => `<a href="${h}" class="${k && k === page ? "on" : ""}">${t}</a>`).join("")}</nav>
        <form class="hdr-search" action="shop.html" role="search">
          ${I.search}<input name="q" type="search" placeholder="Search boxes or SG code…" value="${esc(params.get("q") || "")}" aria-label="Search products">
        </form>
        <button class="cart-btn" data-open="cart" aria-label="Open cart">${I.cart}<span class="cart-count" hidden>0</span></button>
      </div></header>`;

    const footer = `
      <footer class="ftr"><div class="wrap">
        <div class="ftr-top">
          <div class="ftr-brand">
            <a class="logo logo-inv" href="index.html"><span class="logo-mark">${esc(initials)}</span><span class="logo-txt">${esc(rest)}<small>Made in our factory</small></span></a>
            <p>We make crystal-clear packaging boxes and jars for sweets, biscuits, candies and dry fruits in our own factory, and sell them to you directly at factory rates.</p>
            <a class="btn btn-wa" href="${waLink("Hi, I'd like a quote.")}" target="_blank" rel="noopener">${I.wa} Chat on WhatsApp</a>
          </div>
          <div><h4>Shop</h4>${CATEGORIES.map((c) => `<a href="shop.html?cat=${c.id}">${c.name}</a>`).join("")}</div>
          <div><h4>Help</h4><a href="bulk.html">Bulk & custom orders</a><a href="#">Track your order</a><a href="#">Shipping policy</a><a href="#">Returns & refunds</a><a href="#">Terms & privacy</a></div>
          <div><h4>Contact</h4><a href="tel:${CONFIG.phone.replace(/\s/g, "")}">${CONFIG.phone}</a><a href="mailto:${CONFIG.email}">${CONFIG.email}</a><span>${CONFIG.city}</span><span class="mono small">Mon–Sat · 9:30–7:00</span></div>
        </div>
        <div class="ftr-bot"><span>© ${new Date().getFullYear()} ${esc(CONFIG.brand)}. All rights reserved.</span><span class="mono">UPI · Cards · Netbanking · COD</span></div>
      </div></footer>
      <a class="fab-wa" href="${waLink("Hi, I have a question about your containers.")}" target="_blank" rel="noopener" aria-label="Chat on WhatsApp">${I.wa}</a>`;

    const drawers = `
      <div class="scrim" data-close></div>
      <aside class="drawer drawer-left" id="menu" aria-label="Menu">
        <div class="drawer-hd"><span class="mono">Menu</span><button class="icon-btn" data-close aria-label="Close">${I.close}</button></div>
        <form class="drawer-search" action="shop.html">${I.search}<input name="q" type="search" placeholder="Search products"></form>
        <nav class="drawer-nav">${navLinks.map(([h, t]) => `<a href="${h}">${t}${I.arrow}</a>`).join("")}</nav>
        <div class="drawer-cats"><span class="mono">Categories</span>${CATEGORIES.map((c) => `<a href="shop.html?cat=${c.id}">${c.name}</a>`).join("")}</div>
      </aside>
      <aside class="drawer drawer-right" id="cart" aria-label="Cart">
        <div class="drawer-hd"><span class="mono">Your cart</span><button class="icon-btn" data-close aria-label="Close">${I.close}</button></div>
        <div class="mini-cart"></div>
      </aside>
      <div class="toast" role="status" aria-live="polite"></div>`;

    document.body.insertAdjacentHTML("afterbegin", header);
    document.body.insertAdjacentHTML("beforeend", footer + drawers);

    document.addEventListener("click", (e) => {
      const o = e.target.closest("[data-open]");
      if (o) { e.preventDefault(); openDrawer(o.dataset.open); }
      if (e.target.closest("[data-close]")) closeDrawers();
    });
    document.addEventListener("keydown", (e) => e.key === "Escape" && closeDrawers());
    renderCartUI();
  }
  function openDrawer(id) { closeDrawers(); $("#" + id).classList.add("open"); $(".scrim").classList.add("open"); document.body.classList.add("lock"); }
  function closeDrawers() { $$(".drawer.open, .scrim.open").forEach((d) => d.classList.remove("open")); document.body.classList.remove("lock"); }

  let toastT;
  function toast(html) {
    const t = $(".toast"); t.innerHTML = html; t.classList.add("show");
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2600);
  }

  function renderCartUI() {
    const { lines, sub, pieces } = Cart.totals();
    const n = lines.reduce((a, l) => a + l.qty, 0);
    $$(".cart-count").forEach((c) => { c.textContent = n; c.hidden = n === 0; });
    const mc = $(".mini-cart"); if (!mc) return;
    if (!lines.length) {
      mc.innerHTML = `<div class="empty-state"><div class="empty-art">${Art.svg("square-low")}</div><p>Your cart is empty.</p><a class="btn btn-ink" href="shop.html">Browse containers</a></div>`;
      return;
    }
    const left = CONFIG.freeShippingAbove - sub;
    mc.innerHTML = `
      <div class="ship-meter">${left > 0 ? `Add <b>${inr(left)}</b> more for free shipping` : `${I.check} You've unlocked <b>free shipping</b>`}
        <div class="meter"><i style="width:${Math.min(100, (sub / CONFIG.freeShippingAbove) * 100)}%"></i></div></div>
      <div class="mini-lines">${lines.map((l) => `
        <div class="mini-line">
          <a class="mini-thumb" href="product.html?id=${l.id}" style="--tint:${catById(l.p.cat).tint}">${Art.product(l.p, { lid: l.lid })}</a>
          <div><a href="product.html?id=${l.id}" class="mini-name">${esc(l.p.name)}</a>
            <div class="mini-meta">${l.p.code} · ${l.p.sizes[l.s][0]} · ${l.qty} × ${l.pack} pcs</div>
            <div class="mini-price">${inr(l.total)} <span>${inr(l.pc)}/pc</span></div></div>
          <button class="icon-btn sm" data-rm="${l.key}" aria-label="Remove">${I.trash}</button>
        </div>`).join("")}</div>
      <div class="mini-foot">
        <div class="row"><span>Subtotal · ${pieces.toLocaleString("en-IN")} pcs <small class="muted">+ GST</small></span><b>${inr(sub)}</b></div>
        <a class="btn btn-accent btn-block" href="checkout.html">Checkout ${I.arrow}</a>
        <a class="btn btn-ghost btn-block" href="cart.html">View cart</a>
      </div>`;
    $$("[data-rm]", mc).forEach((b) => (b.onclick = () => Cart.remove(b.dataset.rm)));
  }

  /* ---------- Product card ---------- */
  function card(p) {
    const c = catById(p.cat);
    const f = p.fills[0];
    return `
      <article class="card">
        <a class="card-media" href="product.html?id=${p.id}" style="--tint:${c.tint}">
          <div class="art art-empty">${Art.product(p)}</div>
          <div class="art art-fill">${Art.product(p, { fill: f })}</div>
          ${p.tag ? `<span class="tag">${p.tag}</span>` : ""}
          <button class="flip" type="button" data-flip aria-label="Show filled">${Art.FILLS[f].name}</button>
        </a>
        <div class="card-body">
          <div class="card-meta"><span class="mono">${p.code}</span><span class="mono">${p.material}</span></div>
          <h3><a href="product.html?id=${p.id}">${esc(p.name)}</a></h3>
          <div class="card-sizes">${sizeList(p)}</div>
          <div class="card-foot">
            <div class="price">${inr(minPrice(p))}<span>/pc + GST</span></div>
            <button class="add-mini" data-quick="${p.id}" aria-label="Add ${esc(p.name)} to cart">${I.plus}</button>
          </div>
        </div>
      </article>`;
  }
  function bindCards(root = document) {
    $$("[data-flip]", root).forEach((b) => (b.onclick = (e) => { e.preventDefault(); b.closest(".card-media").classList.toggle("filled"); }));
    $$("[data-quick]", root).forEach((b) => (b.onclick = () => {
      const p = byId(b.dataset.quick);
      const pk = packsFor(p)[0].qty;
      Cart.add({ id: p.id, s: 0, lid: p.lids[0], pack: pk, qty: 1 });
      toast(`${I.check} Added <b>${esc(p.name)}</b> · ${pk} pcs <a href="#" data-open="cart">View</a>`);
    }));
  }

  /* =======================================================================
     PAGES
     ======================================================================= */
  const pages = {};

  /* ---------- Home ---------- */
  pages.home = () => {
    // Hero: the same jar cycles through different fills
    const hero = byId("sg2007");
    const cycle = ["bhakarwadi", "cookies", "namkeen", "mix"];
    const stage = $("#hero-art"), chips = $("#hero-chips"), cap = $("#hero-caption");
    let i = -1, timer;
    chips.innerHTML = [["", "Empty"], ...cycle.map((f) => [f, Art.FILLS[f].name])]
      .map(([f, n]) => `<button type="button" class="chip" data-f="${f}">${n}</button>`).join("");
    const show = (f) => {
      stage.classList.add("swap");
      setTimeout(() => {
        stage.innerHTML = Art.product(hero, { fill: f || undefined });
        stage.classList.remove("swap");
      }, 180);
      cap.textContent = f ? `Filled with ${Art.FILLS[f].name.toLowerCase()}` : "Empty, as it leaves our factory";
      $$(".chip", chips).forEach((c) => c.classList.toggle("on", c.dataset.f === (f || "")));
    };
    const next = () => { i = (i + 1) % (cycle.length + 1); show(i === 0 ? "" : cycle[i - 1]); };
    next(); timer = setInterval(next, 2600);
    chips.onclick = (e) => { const b = e.target.closest(".chip"); if (!b) return; clearInterval(timer); show(b.dataset.f); };

    // Categories
    $("#cats").innerHTML = CATEGORIES.map((c, n) => {
      const count = PRODUCTS.filter((p) => p.cat === c.id).length;
      const p = PRODUCTS.find((x) => x.cat === c.id);
      return `<a class="cat" href="shop.html?cat=${c.id}" style="--tint:${c.tint}">
        <span class="cat-n mono">0${n + 1}</span>
        <div class="cat-art">${Art.product(p, { fill: n % 2 ? p.fills[0] : undefined })}</div>
        <div class="cat-txt"><h3>${c.name}</h3><p>${c.blurb}</p><span class="mono">${count} product${count === 1 ? "" : "s"} ${I.arrow}</span></div>
      </a>`;
    }).join("");

    // Fill studio
    const studio = { p: PRODUCTS[0], f: PRODUCTS[0].fills[0] };
    const sel = $("#studio-products"), fl = $("#studio-fills"), art = $("#studio-art"), info = $("#studio-info");
    const studioProducts = ["sg2024", "sg2023", "sg2007", "sg2022", "sg2021", "sg2004"].map(byId);
    sel.innerHTML = studioProducts.map((p) => `<button type="button" class="studio-p" data-id="${p.id}" style="--tint:${catById(p.cat).tint}" aria-label="${esc(p.name)}">${Art.product(p)}<span>${esc(p.name)}</span></button>`).join("");
    const drawStudio = () => {
      const p = studio.p;
      art.innerHTML = Art.product(p, { fill: studio.f });
      fl.innerHTML = p.fills.map((f) => `<button type="button" class="chip ${f === studio.f ? "on" : ""}" data-f="${f}">${Art.FILLS[f].name}</button>`).join("");
      info.innerHTML = `<span class="mono">${p.code} · ${sizeList(p)}</span><h3>${esc(p.name)}</h3>
        <p>Good for: ${p.uses.map((u) => USES[u]).join(", ")}.</p>
        <div class="studio-cta"><div class="price">${inr(minPrice(p))}<span>/pc + GST</span></div><a class="btn btn-ink" href="product.html?id=${p.id}">View box ${I.arrow}</a></div>`;
      $$(".studio-p", sel).forEach((b) => b.classList.toggle("on", b.dataset.id === p.id));
    };
    sel.onclick = (e) => { const b = e.target.closest(".studio-p"); if (!b) return; studio.p = byId(b.dataset.id); studio.f = studio.p.fills[0]; drawStudio(); };
    fl.onclick = (e) => { const b = e.target.closest(".chip"); if (!b) return; studio.f = b.dataset.f; drawStudio(); };
    drawStudio();

    // Bestsellers
    $("#best").innerHTML = ["sg2024", "sg2023", "sg2007", "sg2025", "sg2004", "sg2022", "sg2001", "sg2020"].map((id) => card(byId(id))).join("");
    bindCards($("#best"));

    // Tier example
    const ex = byId("sg2001"), s = 0, packs = packsFor(ex);
    $("#tiers").innerHTML = packs.map((k, i) => `
      <div class="tier ${i === packs.length - 1 ? "hot" : ""}">
        <span class="mono">${k.label}</span>
        <b>${k.qty.toLocaleString("en-IN")} pcs</b>
        <div class="tier-price">${inr(perPiece(ex, s, k.qty))}<small>/pc</small></div>
        <span class="tier-off">${i ? `Save ${saveOff(ex, k)}%` : "Base price"}</span>
      </div>`).join("");
    $("#tier-note").textContent = `Example: ${ex.code} ${ex.name}. Prices are per piece, ex-GST.`;
  };

  /* ---------- Shop ---------- */
  pages.shop = () => {
    const state = {
      cats: new Set(params.get("cat") ? [params.get("cat")] : []),
      mats: new Set(), uses: new Set(params.get("use") ? [params.get("use")] : []),
      q: (params.get("q") || "").trim().toLowerCase(), sort: "pop",
    };
    const filt = $("#filters");
    const group = (title, key, items) => `
      <fieldset class="fgroup"><legend class="mono">${title}</legend>
        ${items.map(([v, l, n]) => `<label class="fcheck"><input type="checkbox" data-k="${key}" value="${v}" ${state[key].has(v) ? "checked" : ""}><span>${l}</span><em>${n}</em></label>`).join("")}
      </fieldset>`;
    filt.innerHTML =
      group("Category", "cats", CATEGORIES.map((c) => [c.id, c.name, PRODUCTS.filter((p) => p.cat === c.id).length])) +
      group("Material", "mats", [["Acrylic", "Crystal-clear acrylic", PRODUCTS.filter((p) => p.material === "Acrylic").length], ["PP", "PP (polypropylene)", PRODUCTS.filter((p) => p.material === "PP").length]]) +
      group("Good for", "uses", Object.entries(USES).map(([k, v]) => [k, v, PRODUCTS.filter((p) => p.uses.includes(k)).length]));

    const draw = () => {
      let list = PRODUCTS.filter((p) =>
        (!state.cats.size || state.cats.has(p.cat)) &&
        (!state.mats.size || state.mats.has(p.material)) &&
        (!state.uses.size || p.uses.some((u) => state.uses.has(u))) &&
        (!state.q || [p.name, p.code, p.material, p.mm, catById(p.cat).name, ...p.sizes.map((z) => z[0]), ...p.uses.map((u) => USES[u]), ...p.fills.map((f) => Art.FILLS[f].name)].join(" ").toLowerCase().includes(state.q)));
      if (state.sort === "low") list = [...list].sort((a, b) => minPrice(a) - minPrice(b));
      if (state.sort === "high") list = [...list].sort((a, b) => minPrice(b) - minPrice(a));
      if (state.sort === "name") list = [...list].sort((a, b) => a.name.localeCompare(b.name));
      const one = state.cats.size === 1 ? catById([...state.cats][0]) : null;
      $("#shop-title").textContent = state.q ? `Results for “${state.q}”` : one ? one.name : "All boxes & jars";
      $("#shop-sub").textContent = one ? one.blurb : "Every box and jar we make, at factory rates. Prices are per piece, ex-GST.";
      $("#count").textContent = `${list.length} product${list.length === 1 ? "" : "s"}`;
      const active = [...state.cats].map((v) => ["cats", v, catById(v).name]).concat([...state.mats].map((v) => ["mats", v, v]), [...state.uses].map((v) => ["uses", v, USES[v]]));
      $("#active").innerHTML = active.map(([k, v, l]) => `<button class="chip on" data-k="${k}" data-v="${v}">${l} ${I.close}</button>`).join("") +
        (state.q ? `<button class="chip on" data-clearq>“${esc(state.q)}” ${I.close}</button>` : "") +
        (active.length || state.q ? `<button class="chip-link" data-clear>Clear all</button>` : "");
      $("#grid").innerHTML = list.length ? list.map(card).join("") :
        `<div class="empty-state wide"><div class="empty-art">${Art.svg("cube")}</div><p>Nothing matches these filters. Try clearing some, or ask us on WhatsApp. We may already make the size you need.</p><button class="btn btn-ink" data-clear>Clear filters</button></div>`;
      bindCards($("#grid"));
      $("#filter-count").textContent = active.length ? `(${active.length})` : "";
    };
    filt.onchange = (e) => { const i = e.target; if (!i.dataset.k) return; i.checked ? state[i.dataset.k].add(i.value) : state[i.dataset.k].delete(i.value); draw(); };
    $("#sort").onchange = (e) => { state.sort = e.target.value; draw(); };
    document.addEventListener("click", (e) => {
      const chip = e.target.closest("#active .chip[data-k]");
      if (chip) { state[chip.dataset.k].delete(chip.dataset.v); $(`#filters input[data-k="${chip.dataset.k}"][value="${chip.dataset.v}"]`).checked = false; draw(); }
      if (e.target.closest("[data-clearq]")) { state.q = ""; $$(".hdr-search input").forEach((i) => (i.value = "")); draw(); }
      if (e.target.closest("[data-clear]")) { ["cats", "mats", "uses"].forEach((k) => state[k].clear()); state.q = ""; $$("#filters input").forEach((i) => (i.checked = false)); draw(); }
      if (e.target.closest("#filter-toggle")) $(".shop-side").classList.add("open");
      if (e.target.closest("[data-side-close]")) $(".shop-side").classList.remove("open");
    });
    draw();
  };

  /* ---------- Product ---------- */
  pages.product = () => {
    const p = byId(params.get("id")) || PRODUCTS[0];
    const c = catById(p.cat);
    document.title = `${p.name} · ${CONFIG.brand}`;
    const packs = packsFor(p);
    const st = { s: 0, lid: p.lids[0], pack: packs[0].qty, qty: 1, view: "" };
    const root = $("#pdp");

    root.innerHTML = `
      <nav class="crumbs mono"><a href="index.html">Home</a><span>/</span><a href="shop.html?cat=${c.id}">${c.name}</a><span>/</span><span>${esc(p.name)}</span></nav>
      <div class="pdp">
        <div class="gallery">
          <div class="stage" style="--tint:${c.tint}">
            <div class="stage-art" id="stage"></div>
            <div class="stage-dim mono" id="dim"></div>
            <div class="seg" role="tablist" aria-label="View">
              <button role="tab" data-view="" class="on">Empty</button><button role="tab" data-view="fill">Filled</button>
            </div>
          </div>
          <div class="fill-pick">
            <span class="mono">What fits inside? Tap to preview</span>
            <div class="thumbs" id="thumbs"></div>
          </div>
        </div>

        <div class="buy">
          <div class="buy-meta"><span class="mono">${p.code}</span>${p.tag ? `<span class="tag static">${p.tag}</span>` : ""}</div>
          <h1>${esc(p.name)}</h1>
          <p class="lead">${esc(p.desc)}</p>

          <div class="price-block">
            <div class="big-price" id="pc"></div>
            <div class="price-sub" id="pc-sub"></div>
          </div>

          <div class="opt"><div class="opt-hd"><span class="mono">Size</span><span id="size-note" class="mono muted"></span></div>
            <div class="opt-row" id="sizes">${p.sizes.map((z, i) => `<button class="pill ${i ? "" : "on"}" data-s="${i}">${z[0]}</button>`).join("")}</div></div>

          <div class="opt"><div class="opt-hd"><span class="mono">Pack size</span><span class="mono muted">Full carton = factory rate</span></div>
            <div class="packs" id="packs"></div></div>

          <div class="buy-row">
            <div class="stepper" aria-label="Number of packs">
              <button data-q="-1" aria-label="Fewer packs">${I.minus}</button><input id="qty" value="1" inputmode="numeric" aria-label="Packs"><button data-q="1" aria-label="More packs">${I.plus}</button>
            </div>
            <button class="btn btn-accent grow" id="add">Add to cart · <span id="line-total"></span></button>
          </div>
          <div class="buy-row">
            <button class="btn btn-ink grow" id="buy-now">Buy now</button>
            <a class="btn btn-wa grow" id="wa-ask" target="_blank" rel="noopener">${I.wa} Ask on WhatsApp</a>
          </div>

          <form class="pin" id="pin"><span>${I.truck}</span><input placeholder="Enter pincode for delivery date" maxlength="6" inputmode="numeric" aria-label="Pincode"><button class="chip-link" type="submit">Check</button></form>
          <div class="pin-out mono" id="pin-out"></div>

          <ul class="facts">
            <li>${I.check} ${p.material === "PP" ? "Tough polypropylene, less likely to crack" : "Crystal-clear and rigid, so your product is the hero"}</li>
            <li>${I.check} Snug-fit lid · stackable · reusable</li>
            <li>${I.check} Made in our own factory, dispatched in 24–48 hrs</li>
            <li>${I.check} GST invoice on every order · ${p.carton} pcs per carton</li>
            <li>${I.check} Ordering 10+ cartons or need your logo on it? <a href="bulk.html">Get a bulk quote</a></li>
          </ul>
        </div>
      </div>

      <section class="pdp-more">
        <div class="spec">
          <h2>Specifications</h2>
          <table class="spec-table">
            <thead><tr><th>Pack</th><th>Pieces</th><th>Rate / pc</th><th>Pack price</th></tr></thead>
            <tbody>${packs.map((k) => `<tr><td>${k.label}</td><td>${k.qty}</td><td>${inr(perPiece(p, 0, k.qty))}</td><td>${inr(round2(perPiece(p, 0, k.qty) * k.qty))}</td></tr>`).join("")}</tbody>
          </table>
          <dl class="spec-list">
            <div><dt>Code</dt><dd>${p.code}</dd></div><div><dt>Material</dt><dd>${p.material === "PP" ? "PP (polypropylene)" : "Crystal-clear acrylic"}</dd></div>
            <div><dt>Size</dt><dd>${p.sizes[0][0]}</dd></div><div><dt>In mm</dt><dd>${p.mm}</dd></div>
            <div><dt>Carton</dt><dd>${p.carton} pcs</dd></div><div><dt>Category</dt><dd>${c.name}</dd></div>
          </dl>
          <p class="muted small">Prices exclude 18% GST. Sizes are outer dimensions (L × W × H) and approximate.</p>
        </div>
        <div class="goodfor">
          <h2>Good for</h2>
          <div class="goodfor-grid">${p.fills.map((f) => `<button class="gf" data-gf="${f}" style="--tint:${c.tint}">${Art.product(p, { fill: f })}<span>${Art.FILLS[f].name}</span></button>`).join("")}</div>
          <div class="ship-note">
            <h3>Shipping & returns</h3>
            <p>Orders ship from our factory within 24–48 hours with a tracking link on WhatsApp and email. Delivery takes 3–7 working days across India. Shipping is free above ${inr(CONFIG.freeShippingAbove)} (ex-GST). If anything arrives damaged, send us an unboxing video within 48 hours and we'll replace it.</p>
          </div>
        </div>
      </section>

      <section class="related"><div class="sec-hd"><h2>You might also need</h2><a class="link-arrow" href="shop.html">Shop all ${I.arrow}</a></div>
        <div class="grid" id="related"></div></section>

      <div class="sticky-buy" id="sticky"><div><b id="st-total"></b><span id="st-sub" class="mono"></span></div><button class="btn btn-accent" id="st-add">Add to cart</button></div>`;

    const draw = () => {
      const fill = st.view || undefined;
      $("#stage").innerHTML = Art.product(p, { fill, lid: st.lid });
      $("#dim").innerHTML = `<span>${p.sizes[st.s][0]}</span><span>${p.mm}</span>`;
      $$(".seg button").forEach((b) => b.classList.toggle("on", b.dataset.view === (st.view ? "fill" : "")));
      $("#thumbs").innerHTML = [["", "Empty"], ...p.fills.map((f) => [f, Art.FILLS[f].name])].map(([f, n]) =>
        `<button class="thumb ${f === st.view ? "on" : ""}" data-f="${f}" style="--tint:${c.tint}">${Art.product(p, { fill: f || undefined })}<span>${n}</span></button>`).join("");
      const pc = perPiece(p, st.s, st.pack), pieces = st.pack * st.qty, total = round2(pc * pieces);
      $("#pc").innerHTML = `${inr(pc)}<small>/piece + GST</small>`;
      const top = perPiece(p, st.s, packs[0].qty);
      $("#pc-sub").innerHTML = pc < top ? `<s>${inr(top)}</s> <b class="save">You save ${inr(round2((top - pc) * pieces))}</b> vs trial pack` : `Full carton price: <b>${inr(perPiece(p, st.s, p.carton))}/pc</b>`;
      $("#size-note").textContent = `${p.mm} · ${p.material}`;
      $("#packs").innerHTML = packs.map((k, i) => `
        <button class="pack ${k.qty === st.pack ? "on" : ""}" data-pack="${k.qty}">
          <span class="mono">${k.label}</span><b>${k.qty} pcs</b><span>${inr(perPiece(p, st.s, k.qty))}/pc</span>${i ? `<em>−${saveOff(p, k)}%</em>` : ""}
        </button>`).join("");
      $("#qty").value = st.qty;
      $("#line-total").textContent = inr(total);
      $("#st-total").textContent = inr(total);
      $("#st-sub").textContent = `${pieces.toLocaleString("en-IN")} pcs · ${p.sizes[st.s][0]}`;
      $("#wa-ask").href = waLink(`Hi, I'm interested in ${p.code} ${p.name} (${p.sizes[st.s][0]}), ${pieces} pcs. Please share availability.`);
    };
    root.addEventListener("click", (e) => {
      const t = e.target.closest("button"); if (!t) return;
      if (t.dataset.s) { st.s = +t.dataset.s; $$("#sizes .pill").forEach((b) => b.classList.toggle("on", b === t)); }
      else if (t.dataset.pack) st.pack = +t.dataset.pack;
      else if (t.dataset.q) st.qty = Math.max(1, st.qty + +t.dataset.q);
      else if (t.dataset.view !== undefined && t.closest(".seg")) st.view = t.dataset.view ? (st.view || p.fills[0]) : "";
      else if (t.dataset.f !== undefined) st.view = t.dataset.f;
      else if (t.dataset.gf) { st.view = t.dataset.gf; $(".gallery").scrollIntoView({ behavior: "smooth", block: "start" }); }
      else return;
      draw();
    });
    $("#qty").oninput = (e) => { st.qty = Math.max(1, parseInt(e.target.value.replace(/\D/g, "")) || 1); draw(); };
    const add = () => {
      Cart.add({ id: p.id, s: st.s, lid: st.lid, pack: st.pack, qty: st.qty });
      toast(`${I.check} Added ${st.qty} × ${st.pack} pcs · ${p.code} <a href="#" data-open="cart">View cart</a>`);
    };
    $("#add").onclick = add; $("#st-add").onclick = add;
    $("#buy-now").onclick = () => { add(); location.href = "checkout.html"; };
    $("#pin").onsubmit = (e) => {
      e.preventDefault();
      const v = $("#pin input").value.trim();
      const out = $("#pin-out");
      if (!/^[1-9]\d{5}$/.test(v)) { out.innerHTML = `<span class="err">Enter a valid 6-digit pincode</span>`; return; }
      const days = 3 + (+v[0] % 4); // demo estimate. Real build uses the Shiprocket serviceability API.
      const d = new Date(Date.now() + days * 864e5).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
      out.innerHTML = `${I.check} Delivers to ${v} by <b>${d}</b> · COD available`;
    };
    // Sticky bar on mobile once the main button scrolls out of view
    new IntersectionObserver(([en]) => $("#sticky").classList.toggle("show", !en.isIntersecting && en.boundingClientRect.top < 0)).observe($("#add"));

    $("#related").innerHTML = PRODUCTS.filter((x) => x.id !== p.id && (x.cat === p.cat || x.uses.some((u) => p.uses.includes(u)))).slice(0, 4).map(card).join("");
    bindCards($("#related"));
    draw();
  };

  /* ---------- Cart page ---------- */
  pages.cart = () => {
    const root = $("#cart-page");
    const draw = () => {
      const t = Cart.totals();
      if (!t.lines.length) {
        root.innerHTML = `<div class="empty-state wide"><div class="empty-art">${Art.svg("box-long")}</div><h2>Your cart is empty</h2><p>Start with a trial pack of 25. It's the cheapest way to check our quality.</p><a class="btn btn-accent" href="shop.html">Shop boxes ${I.arrow}</a></div>`;
        return;
      }
      root.innerHTML = `
        <div class="cart-grid">
          <div class="cart-lines">
            <div class="cart-head mono"><span>Product</span><span>Packs</span><span>Total</span></div>
            ${t.lines.map((l) => `
              <div class="cart-line">
                <a class="cl-thumb" href="product.html?id=${l.id}" style="--tint:${catById(l.p.cat).tint}">${Art.product(l.p, { lid: l.lid })}</a>
                <div class="cl-info"><span class="mono">${l.p.code}</span><a href="product.html?id=${l.id}"><b>${esc(l.p.name)}</b></a>
                  <span class="muted">${l.p.sizes[l.s][0]} · pack of ${l.pack}</span>
                  <span class="muted">${inr(l.pc)}/pc · ${l.pieces.toLocaleString("en-IN")} pcs</span></div>
                <div class="stepper sm"><button data-k="${l.key}" data-d="-1" aria-label="Less">${I.minus}</button><input value="${l.qty}" readonly aria-label="Packs"><button data-k="${l.key}" data-d="1" aria-label="More">${I.plus}</button></div>
                <div class="cl-total"><b>${inr(l.total)}</b><button class="chip-link" data-rm="${l.key}">Remove</button></div>
              </div>`).join("")}
          </div>
          ${summary(t, `<a class="btn btn-accent btn-block" href="checkout.html">Proceed to checkout ${I.arrow}</a>`)}
        </div>`;
      $$("[data-d]", root).forEach((b) => (b.onclick = () => { const l = t.lines.find((x) => x.key === b.dataset.k); Cart.update(l.key, l.qty + +b.dataset.d); draw(); }));
      $$("[data-rm]", root).forEach((b) => (b.onclick = () => { Cart.remove(b.dataset.rm); draw(); }));
    };
    draw();
  };

  function summary(t, cta) {
    const left = CONFIG.freeShippingAbove - t.sub;
    return `<aside class="summary">
      <h3>Order summary</h3>
      <div class="row"><span>Items (${t.pieces.toLocaleString("en-IN")} pcs)</span><span>${inr(t.sub)}</span></div>
      <div class="row"><span>GST @ ${Math.round(CONFIG.gst * 100)}%</span><span>${inr(t.gst)}</span></div>
      <div class="row"><span>Shipping</span><span>${t.ship ? inr(t.ship) : "Free"}</span></div>
      ${t.codFee ? `<div class="row"><span>COD charge</span><span>${inr(t.codFee)}</span></div>` : ""}
      <div class="row total"><span>Total</span><b>${inr(t.total)}</b></div>
      ${left > 0 ? `<p class="hint">Add ${inr(left)} more for free shipping.</p>` : `<p class="hint ok">${I.check} Free shipping applied</p>`}
      ${cta}
      <div class="pay-logos mono">UPI · Visa · Mastercard · RuPay · Netbanking · COD</div>
    </aside>`;
  }

  /* ---------- Checkout ---------- */
  pages.checkout = () => {
    const root = $("#checkout");
    let pay = "online";
    const t0 = Cart.totals();
    if (!t0.lines.length) { location.replace("cart.html"); return; }
    root.innerHTML = `
      <div class="cart-grid">
        <form class="co-form" id="co" novalidate>
          <section class="co-sec"><h3><span class="mono">01</span> Contact</h3>
            <div class="f2"><label>Full name<input name="name" required autocomplete="name"></label>
            <label>Mobile number<input name="phone" required inputmode="numeric" maxlength="10" placeholder="10-digit mobile" autocomplete="tel-national"></label></div>
            <label>Email <small>(for the invoice)</small><input name="email" type="email" required autocomplete="email"></label>
          </section>
          <section class="co-sec"><h3><span class="mono">02</span> Delivery address</h3>
            <label>Address<input name="addr1" required placeholder="House / shop no., street" autocomplete="address-line1"></label>
            <label>Area / landmark<input name="addr2" autocomplete="address-line2"></label>
            <div class="f3"><label>Pincode<input name="pin" required inputmode="numeric" maxlength="6" autocomplete="postal-code"></label>
            <label>City<input name="city" required autocomplete="address-level2"></label>
            <label>State<input name="state" required autocomplete="address-level1"></label></div>
            <label class="toggle"><input type="checkbox" id="gst-t"><span>I need a GST invoice (business purchase)</span></label>
            <div class="f2" id="gst-f" hidden><label>Business name<input name="biz"></label><label>GSTIN<input name="gstin" maxlength="15" placeholder="22AAAAA0000A1Z5"></label></div>
          </section>
          <section class="co-sec"><h3><span class="mono">03</span> Payment</h3>
            <label class="pay on"><input type="radio" name="pay" value="online" checked><div><b>Pay online</b><span>UPI, cards, netbanking, wallets · secured by Razorpay</span></div></label>
            <label class="pay"><input type="radio" name="pay" value="cod"><div><b>Cash on delivery</b><span>+${inr(CONFIG.codFee)} · for orders up to ${inr(CONFIG.codLimit)}</span></div></label>
            <p class="err" id="co-err" hidden></p>
          </section>
          <button class="btn btn-accent btn-block lg" type="submit" id="place"></button>
          <p class="muted small center">By placing this order you agree to our Terms, Shipping and Refund policies.</p>
        </form>
        <div id="co-sum"></div>
      </div>`;
    const draw = () => {
      const t = Cart.totals(pay === "cod");
      $("#co-sum").innerHTML = summary(t, `<div class="sum-lines">${t.lines.map((l) => `<div class="sl"><div class="sl-t" style="--tint:${catById(l.p.cat).tint}">${Art.product(l.p, { lid: l.lid })}<i>${l.qty}</i></div><div><b>${esc(l.p.name)}</b><span class="muted">${l.p.sizes[l.s][0]} · ${l.pieces} pcs</span></div><span>${inr(l.total)}</span></div>`).join("")}</div>`);
      $("#place").innerHTML = pay === "cod" ? `Place COD order · ${inr(t.total)}` : `Pay ${inr(t.total)} securely`;
      const codOk = t.sub <= CONFIG.codLimit;
      const cod = $('input[value="cod"]'); cod.disabled = !codOk; cod.closest(".pay").classList.toggle("off", !codOk);
    };
    root.addEventListener("change", (e) => {
      if (e.target.name === "pay") { pay = e.target.value; $$(".pay").forEach((p) => p.classList.toggle("on", p.contains(e.target))); draw(); }
      if (e.target.id === "gst-t") $("#gst-f").hidden = !e.target.checked;
    });
    $("#co").onsubmit = (e) => {
      e.preventDefault();
      const f = new FormData(e.target), err = $("#co-err");
      const bad = [];
      if (!f.get("name").trim()) bad.push("name");
      if (!/^[6-9]\d{9}$/.test(f.get("phone"))) bad.push("phone");
      if (!/^\S+@\S+\.\S+$/.test(f.get("email"))) bad.push("email");
      if (!f.get("addr1").trim()) bad.push("addr1");
      if (!/^[1-9]\d{5}$/.test(f.get("pin"))) bad.push("pin");
      if (!f.get("city").trim()) bad.push("city");
      if (!f.get("state").trim()) bad.push("state");
      if ($("#gst-t").checked && !/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test((f.get("gstin") || "").toUpperCase())) bad.push("gstin");
      $$(".co-form input").forEach((i) => i.classList.toggle("bad", bad.includes(i.name)));
      if (bad.length) { err.hidden = false; err.textContent = "Please check the highlighted fields."; $(`.co-form [name="${bad[0]}"]`).focus(); return; }
      err.hidden = true;
      const t = Cart.totals(pay === "cod");
      const id = "SG" + Date.now().toString().slice(-8);
      // Real build: POST /api/orders → Razorpay checkout → verify signature on server → create Shiprocket shipment.
      localStorage.removeItem(Cart.KEY); renderCartUI();
      root.innerHTML = `<div class="done">
        <div class="done-ic">${I.check}</div>
        <span class="mono">Order ${id}</span>
        <h1>Thank you, ${esc(f.get("name").split(" ")[0])}!</h1>
        <p>Your order of <b>${t.pieces.toLocaleString("en-IN")} pcs</b> worth <b>${inr(t.total)}</b> has been placed. We'll send the invoice to ${esc(f.get("email"))} and a tracking link to WhatsApp once it ships.</p>
        <p class="demo-note mono">Demo mode: no payment was taken and no order was created.</p>
        <a class="btn btn-ink" href="shop.html">Continue shopping</a></div>`;
      scrollTo({ top: 0, behavior: "smooth" });
    };
    draw();
  };

  /* ---------- Bulk ---------- */
  pages.bulk = () => {
    $("#bulk-product").innerHTML = `<option value="">Choose a product (optional)</option>` + PRODUCTS.map((p) => `<option>${esc(p.name)} (${p.code})</option>`).join("") + `<option>Custom mould / new design</option>`;
    $("#bulk-form").onsubmit = (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target));
      if (!f.name.trim() || !/^[6-9]\d{9}$/.test(f.phone)) { $("#bulk-err").hidden = false; return; }
      $("#bulk-err").hidden = true;
      const msg = `Bulk enquiry\nName: ${f.name}\nBusiness: ${f.biz || "-"}\nPhone: ${f.phone}\nCity: ${f.city || "-"}\nProduct: ${f.product || "-"}\nQuantity: ${f.qty || "-"}\nNeeds: ${[...e.target.querySelectorAll("[name=need]:checked")].map((x) => x.value).join(", ") || "-"}\nNotes: ${f.msg || "-"}`;
      window.open(waLink(msg), "_blank", "noopener");
    };
  };

  /* ---------- Boot ---------- */
  layout();
  (pages[document.body.dataset.page] || (() => {}))();

  // Reveal-on-scroll for sections
  const io = new IntersectionObserver((es) => es.forEach((en) => en.isIntersecting && (en.target.classList.add("in"), io.unobserve(en.target))), { rootMargin: "0px 0px -8% 0px" });
  $$(".reveal").forEach((el) => io.observe(el));
})();
