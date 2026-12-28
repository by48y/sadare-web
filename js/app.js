import {
  BRAND,
  SIZES,
  FRAGRANCES,
  HOUSES,
  ACCESSORIES,
  HERO_VARIANTS,
  BUDGET_SCENARIOS,
  formatRp,
  formatK,
  getFragranceById,
} from "../data/catalog.js";
import { initHeroVialScene, initStudio360Scene } from "./vial-3d.js";

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const hasFinePointer = () =>
  window.matchMedia("(hover: hover) and (pointer: fine)").matches;

/* ============================================================================
   APP STATE
   ============================================================================ */
const state = {
  heroVariantIdx: 0,
  catalog: {
    q: "",
    house: "all",
    budget: "all",
    sizeKey: "p25",
    sort: "featured",
  },
  cardSizeMap: new Map(), // fragranceId -> sizeKey override
  modal: {
    fragranceId: null,
    sizeKey: "p25",
    qty: 1,
    lastFocused: null,
  },
  configurator: {
    fragranceId: "lattafa-khamrah",
    sizeKey: "p10",
    qty: 1,
    accessoryId: "none",
    autoSpin: true,
    mood: "gold",
    displayedTotalK: 68,
  },
  cart: {
    items: [],
    delivery: "COD Yogyakarta",
    orderId: "SD" + String(Math.floor(1000 + Math.random() * 8999)),
    uniqueCode: Math.floor(111 + Math.random() * 788),
    lastFocused: null,
  },
  comparePct: 50,
  budgetScenarioIdx: 0,
};

let hero3d = null;
let studio3d = null;

/* ============================================================================
   TOAST NOTIFICATIONS (ARIA-LIVE POLITE)
   ============================================================================ */
function showToast(message) {
  const region = $("#toast-region");
  if (!region) return;
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = message;
  region.appendChild(el);
  requestAnimationFrame(() => el.classList.add("is-shown"));
  setTimeout(() => {
    el.classList.remove("is-shown");
    setTimeout(() => el.remove(), 280);
  }, 2600);
}

/* ============================================================================
   ROLLING NUMERIC PRICE TWEEN
   ============================================================================ */
function animatePriceEl(el, fromK, toK) {
  if (!el) return;
  if (prefersReducedMotion() || typeof window.gsap === "undefined" || fromK === toK) {
    el.textContent = formatRp(toK);
    return;
  }
  const obj = { v: fromK };
  window.gsap.to(obj, {
    v: toK,
    duration: 0.34,
    ease: "power2.out",
    overwrite: true,
    onUpdate: () => {
      el.textContent = formatRp(Math.round(obj.v));
    },
    onComplete: () => {
      el.textContent = formatRp(toK);
    },
  });
}

/* ============================================================================
   WHATSAPP CHECKOUT MESSAGE BUILDER (MATCHES OFFICIAL SADARÉ CATALOG FORMAT)
   ============================================================================ */
function buildWhatsAppOrderUrl(items, deliveryLabel, orderId, uniqueCode) {
  const lines = items.map((it) => {
    const label = it.sizeLabel ? `${it.name} (${it.sizeLabel})` : it.name;
    return `- ${label} x${it.qty} = ${formatRp(it.unitPriceK * it.qty)}`;
  });
  const subtotalRp = items.reduce((acc, it) => acc + it.unitPriceK * 1000 * it.qty, 0);
  const exactRp = subtotalRp + uniqueCode;
  const fmtExact = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(exactRp);
  const fmtSub = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(subtotalRp);

  const msg = [
    `Halo SADARÉ, saya mau order (Pesanan #${orderId}):`,
    "",
    ...lines,
    "",
    `Metode: ${deliveryLabel}`,
    `Total: ${fmtSub}`,
    `Mohon transfer tepat: ${fmtExact}`,
    "(3 angka terakhir adalah kode unik, agar pembayaran lebih cepat kami verifikasi)",
    "",
    "Mohon konfirmasinya, terima kasih!",
  ].join("\n");

  return `https://wa.me/${BRAND.whatsappNumber}?text=${encodeURIComponent(msg)}`;
}

/* ============================================================================
   CART LOGIC + PERSISTENCE
   ============================================================================ */
function loadCart() {
  try {
    const raw = localStorage.getItem("sadare_cart_v2");
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      state.cart.items = parsed.filter((x) => x && x.key && x.qty > 0);
    }
  } catch {
    // ignore storage errors
  }
}

function saveCart() {
  try {
    localStorage.setItem("sadare_cart_v2", JSON.stringify(state.cart.items));
  } catch {
    // ignore storage errors
  }
}

function addToCart({ type, id, name, house, img, sizeKey = null, sizeLabel = null, unitPriceK, qty = 1 }) {
  const key = sizeKey ? `${type}:${id}:${sizeKey}` : `${type}:${id}`;
  const existing = state.cart.items.find((i) => i.key === key);
  if (existing) {
    existing.qty = Math.min(20, existing.qty + qty);
  } else {
    state.cart.items.push({ key, type, id, name, house, img, sizeKey, sizeLabel, unitPriceK, qty });
  }
  saveCart();
  renderCart();

  // Tactile badge bump
  const badge = $("#nav-cart-count");
  if (badge && typeof window.gsap !== "undefined" && !prefersReducedMotion()) {
    window.gsap.fromTo(badge, { scale: 1.38 }, { scale: 1, duration: 0.32, ease: "back.out(2)" });
  }
  showToast(`Ditambahkan: ${name}${sizeLabel ? ` (${sizeLabel})` : ""}`);
}

function updateCartQty(key, delta) {
  const idx = state.cart.items.findIndex((i) => i.key === key);
  if (idx === -1) return;
  const next = state.cart.items[idx].qty + delta;
  if (next <= 0) {
    state.cart.items.splice(idx, 1);
  } else {
    state.cart.items[idx].qty = Math.min(20, next);
  }
  saveCart();
  renderCart();
}

function removeFromCart(key) {
  state.cart.items = state.cart.items.filter((i) => i.key !== key);
  saveCart();
  renderCart();
}

function renderCart() {
  const totalCount = state.cart.items.reduce((acc, it) => acc + it.qty, 0);
  const badge = $("#nav-cart-count");
  if (badge) badge.textContent = String(totalCount);

  const orderIdEl = $("#cart-order-id");
  if (orderIdEl) orderIdEl.textContent = `Order #${state.cart.orderId}`;

  const list = $("#cart-items-list");
  const footer = $("#cart-footer");
  if (!list || !footer) return;

  if (state.cart.items.length === 0) {
    list.innerHTML = `
      <div class="cart-empty-msg">
        <p>Keranjang pesanan masih kosong.</p>
        <p>Pilih parfum dari katalog 37 koleksi atau Studio 360° untuk mulai menyusun pesananmu.</p>
      </div>
    `;
    footer.hidden = true;
    return;
  }

  footer.hidden = false;
  list.innerHTML = state.cart.items
    .map(
      (it) => `
      <article class="cart-item">
        <img src="${it.img}" alt="${it.name}" width="60" height="60" />
        <div>
          <div class="cart-item-title">${it.name}</div>
          <div class="cart-item-meta">${it.sizeLabel ? `${it.sizeLabel} (${it.house || "SADARÉ"})` : "Aksesori Katalog"}</div>
          <div class="cart-item-price">${formatRp(it.unitPriceK * it.qty)}</div>
        </div>
        <div class="cart-item-controls">
          <div class="cart-qty-mini">
            <button type="button" data-cart-dec="${it.key}" aria-label="Kurangi ${it.name}">−</button>
            <span>${it.qty}</span>
            <button type="button" data-cart-inc="${it.key}" aria-label="Tambah ${it.name}">+</button>
          </div>
          <button type="button" class="cart-remove-btn" data-cart-rm="${it.key}">Hapus</button>
        </div>
      </article>
    `
    )
    .join("");

  const subtotalK = state.cart.items.reduce((acc, it) => acc + it.unitPriceK * it.qty, 0);
  const exactRp = subtotalK * 1000 + state.cart.uniqueCode;
  $("#cart-subtotal").textContent = formatRp(subtotalK);
  $("#cart-exact-total").textContent = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(exactRp);

  const waBtn = $("#cart-wa-checkout");
  if (waBtn) {
    waBtn.href = buildWhatsAppOrderUrl(
      state.cart.items,
      state.cart.delivery,
      state.cart.orderId,
      state.cart.uniqueCode
    );
  }
}

function openCartDrawer() {
  const drawer = $("#cart-drawer");
  if (!drawer) return;
  state.cart.lastFocused = document.activeElement;
  drawer.classList.add("is-open");
  drawer.setAttribute("aria-hidden", "false");
  $("#open-cart-btn")?.setAttribute("aria-expanded", "true");
  document.body.style.overflow = "hidden";
  $("#close-cart-btn")?.focus();
}

function closeCartDrawer() {
  const drawer = $("#cart-drawer");
  if (!drawer || !drawer.classList.contains("is-open")) return;
  drawer.classList.remove("is-open");
  drawer.setAttribute("aria-hidden", "true");
  $("#open-cart-btn")?.setAttribute("aria-expanded", "false");
  document.body.style.overflow = "";
  state.cart.lastFocused?.focus?.();
}

/* ============================================================================
   HERO INTERACTIVE VARIANT SWITCHER + 3D VIAL
   ============================================================================ */
function renderHeroVariantUI(idx, animateSwap = true) {
  state.heroVariantIdx = idx;
  const variant = HERO_VARIANTS[idx];
  const frag = getFragranceById(variant.id);

  $$(".variant-pill", $("#hero-variant-pills")).forEach((btn, i) => {
    const active = i === idx;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-selected", String(active));
  });

  const atmos = $("#hero-atmosphere");
  if (atmos) atmos.style.background = variant.glowCss;

  hero3d?.setVariant(variant, frag);

  const card = $("#hero-preview-card");
  const applyData = () => {
    const img = $("#hero-card-img");
    if (img) {
      img.src = frag.img;
      img.alt = frag.name;
    }
    $("#hero-card-house").textContent = `${frag.house} / ${variant.moodName}`;
    $("#hero-card-name").textContent = frag.name;
    $("#hero-card-notes").textContent = frag.notes ? frag.notes.summary : "Poured to order dari botol autentik";
    $("#hero-card-price").textContent = `Mulai ${formatRp(frag.p25)}`;
  };

  if (animateSwap && card && typeof window.gsap !== "undefined" && !prefersReducedMotion()) {
    window.gsap.to(card, {
      opacity: 0.45,
      y: 6,
      duration: 0.14,
      ease: "power2.in",
      onComplete: () => {
        applyData();
        window.gsap.to(card, { opacity: 1, y: 0, duration: 0.24, ease: "power2.out" });
      },
    });
  } else {
    applyData();
  }
}

function initHeroSection() {
  const pillsWrap = $("#hero-variant-pills");
  if (pillsWrap) {
    pillsWrap.innerHTML = HERO_VARIANTS.map(
      (v, i) => `
        <button
          type="button"
          class="variant-pill ${i === 0 ? "is-active" : ""}"
          role="tab"
          aria-selected="${i === 0}"
          data-variant-idx="${i}"
        >
          ${v.shortLabel}
        </button>
      `
    ).join("");

    pillsWrap.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-variant-idx]");
      if (!btn) return;
      renderHeroVariantUI(Number(btn.dataset.variantIdx), true);
    });
  }

  const initialVariant = HERO_VARIANTS[0];
  const initialFrag = getFragranceById(initialVariant.id);
  hero3d = initHeroVialScene($("#hero-vial-stage"), $("#hero-canvas"), initialVariant, initialFrag);
  renderHeroVariantUI(0, false);

  $("#hero-quick-add")?.addEventListener("click", () => {
    const frag = getFragranceById(HERO_VARIANTS[state.heroVariantIdx].id);
    addToCart({
      type: "fragrance",
      id: frag.id,
      name: frag.name,
      house: frag.house,
      img: frag.img,
      sizeKey: "p25",
      sizeLabel: "2.5 mL",
      unitPriceK: frag.p25,
      qty: 1,
    });
  });

  $("#hero-start10k-btn")?.addEventListener("click", () => {
    state.catalog.sizeKey = "p25";
    state.catalog.budget = "entry";
    state.catalog.house = "all";
    state.catalog.q = "";
    state.catalog.sort = "price-asc";
    syncCatalogControlsFromState();
    renderCatalogGrid(true);
    syncUrlParams();
    $("#catalog")?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth" });
  });

  // Smooth mouse parallax on hero background layers using gsap.quickTo()
  if (typeof window.gsap !== "undefined" && hasFinePointer() && !prefersReducedMotion()) {
    const giantX = window.gsap.quickTo("#hero-giant-word", "x", { duration: 0.7, ease: "power3.out" });
    const giantY = window.gsap.quickTo("#hero-giant-word", "y", { duration: 0.7, ease: "power3.out" });
    const mistX = window.gsap.quickTo("#hero-mist-layer", "x", { duration: 0.9, ease: "power3.out" });
    const mistY = window.gsap.quickTo("#hero-mist-layer", "y", { duration: 0.9, ease: "power3.out" });
    const skyX = window.gsap.quickTo("#hero-skyline-layer", "x", { duration: 1.1, ease: "power3.out" });

    window.addEventListener(
      "pointermove",
      (e) => {
        const nx = (e.clientX / window.innerWidth) * 2 - 1;
        const ny = (e.clientY / window.innerHeight) * 2 - 1;
        giantX(-nx * 24);
        giantY(-ny * 14);
        mistX(nx * 36);
        mistY(ny * 22);
        skyX(-nx * 12);
      },
      { passive: true }
    );
  }
}

/* ============================================================================
   SCROLL STORY SECTION (6 ORBITING VERIFIED CARDS + SPRAY VIDEO CURTAIN)
   ============================================================================ */
function initStoryCards() {
  const container = $("#story-orbit-cards");
  if (!container) return;
  const featuredIds = [
    "lattafa-khamrah",
    "jadore-dior-in-joy",
    "ysl-myself-labsolu",
    "diptyque-ilio",
    "fw-yyy",
    "bsp-bluepoint",
  ];
  container.innerHTML = featuredIds
    .map((id, idx) => {
      const f = getFragranceById(id);
      return `
        <article class="orbit-card" data-slot="${idx}">
          <img src="${f.img}" alt="${f.name}" width="48" height="48" loading="lazy" />
          <div>
            <div class="orbit-card-house">${f.house}</div>
            <div class="orbit-card-name">${f.name}</div>
            <div class="orbit-card-price">2.5 mL, ${formatK(f.p25)}</div>
          </div>
        </article>
      `;
    })
    .join("");
}

/* ============================================================================
   INTERACTIVE DRAG COMPARE + VERIFIED BUDGET SCENARIOS
   ============================================================================ */
function setComparePosition(pct, animate = false) {
  const clamped = Math.max(4, Math.min(96, pct));
  state.comparePct = clamped;
  const topPane = $("#compare-top-pane");
  const decantPane = $("#compare-decant-pane");
  const divider = $("#compare-divider");
  const handle = $("#compare-handle");
  if (!topPane || !decantPane || !divider || !handle) return;

  if (animate && !prefersReducedMotion()) {
    topPane.style.transition = "clip-path 320ms var(--ease-out)";
    decantPane.style.transition = "clip-path 320ms var(--ease-out)";
    divider.style.transition = "left 320ms var(--ease-out)";
  } else {
    topPane.style.transition = "none";
    decantPane.style.transition = "none";
    divider.style.transition = "none";
  }

  topPane.style.clipPath = `inset(0 ${100 - clamped}% 0 0)`;
  decantPane.style.clipPath = `inset(0 0 0 ${clamped}%)`;
  divider.style.left = `${clamped}%`;
  handle.setAttribute("aria-valuenow", String(Math.round(clamped)));

  $$("[data-compare-pos]").forEach((btn) => {
    const target = Number(btn.dataset.comparePos);
    btn.classList.toggle("is-active", Math.abs(target - clamped) < 8);
  });
}

function initCompareSection() {
  const stage = $("#compare-stage");
  const handle = $("#compare-handle");
  if (!stage || !handle) return;

  let dragging = false;
  const updateFromClientX = (clientX) => {
    const rect = stage.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setComparePosition(pct, false);
  };

  stage.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    dragging = true;
    stage.setPointerCapture?.(e.pointerId);
    updateFromClientX(e.clientX);
  });

  stage.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    updateFromClientX(e.clientX);
  });

  const endDrag = (e) => {
    if (!dragging) return;
    dragging = false;
    stage.releasePointerCapture?.(e.pointerId);
  };
  stage.addEventListener("pointerup", endDrag);
  stage.addEventListener("pointercancel", endDrag);

  handle.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      setComparePosition(state.comparePct - 5, true);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      setComparePosition(state.comparePct + 5, true);
    } else if (e.key === "Home") {
      e.preventDefault();
      setComparePosition(12, true);
    } else if (e.key === "End") {
      e.preventDefault();
      setComparePosition(88, true);
    }
  });

  $$("[data-compare-pos]").forEach((btn) => {
    btn.addEventListener("click", () => setComparePosition(Number(btn.dataset.comparePos), true));
  });

  setComparePosition(window.innerWidth <= 580 ? 8 : 50, false);

  // Real verified Budget Explorer Scenarios
  const tabsWrap = $("#budget-scenario-tabs");
  const output = $("#budget-scenario-output");
  if (!tabsWrap || !output) return;

  const renderScenario = (idx) => {
    state.budgetScenarioIdx = idx;
    const sc = BUDGET_SCENARIOS[idx];
    $$(".pill-toggle", tabsWrap).forEach((b, i) => {
      b.classList.toggle("is-active", i === idx);
      b.setAttribute("aria-selected", String(i === idx));
    });

    const resolved = sc.items.map((entry) => {
      const f = getFragranceById(entry.id);
      const sz = SIZES.find((s) => s.key === entry.sizeKey) || SIZES[0];
      return { frag: f, size: sz, priceK: f[sz.key] };
    });
    const totalK = resolved.reduce((acc, r) => acc + r.priceK, 0);

    output.innerHTML = `
      <div class="budget-result-grid">
        <div class="budget-items-row">
          ${resolved
            .map(
              (r) => `
            <div class="budget-mini-card">
              <img src="${r.frag.img}" alt="${r.frag.name}" width="52" height="52" loading="lazy" />
              <div>
                <strong>${r.frag.name}</strong>
                <span>${r.size.label}, ${formatRp(r.priceK)}</span>
              </div>
            </div>
          `
            )
            .join("")}
        </div>
        <div class="budget-cta-box">
          <div class="budget-sum-val">${formatRp(totalK)}</div>
          <div class="budget-sum-note">${sc.headline}</div>
          <button type="button" class="btn-mini-gold" id="add-budget-bundle-btn">
            Tambah ${resolved.length} Parfum Ini ke Keranjang
          </button>
        </div>
      </div>
    `;

    $("#add-budget-bundle-btn", output)?.addEventListener("click", () => {
      for (const r of resolved) {
        addToCart({
          type: "fragrance",
          id: r.frag.id,
          name: r.frag.name,
          house: r.frag.house,
          img: r.frag.img,
          sizeKey: r.size.key,
          sizeLabel: r.size.label,
          unitPriceK: r.priceK,
          qty: 1,
        });
      }
      openCartDrawer();
    });
  };

  tabsWrap.innerHTML = BUDGET_SCENARIOS.map(
    (s, i) => `
      <button type="button" class="pill-toggle ${i === 0 ? "is-active" : ""}" role="tab" aria-selected="${i === 0}" data-sc-idx="${i}">
        Budget ${s.label}
      </button>
    `
  ).join("");

  tabsWrap.addEventListener("click", (e) => {
    const b = e.target.closest("[data-sc-idx]");
    if (!b) return;
    renderScenario(Number(b.dataset.scIdx));
  });

  renderScenario(0);
}

/* ============================================================================
   COMPLETE 37-ITEM CATALOG + REAL-DATA FILTERING + URL SYNC + 4 ACCESSORIES
   ============================================================================ */
function readUrlParams() {
  const sp = new URLSearchParams(window.location.search);
  const q = sp.get("q");
  const house = sp.get("house");
  const budget = sp.get("budget");
  const size = sp.get("size");
  const sort = sp.get("sort");
  if (q) state.catalog.q = q;
  if (house && (house === "all" || HOUSES.includes(house))) state.catalog.house = house;
  if (budget && ["all", "entry", "mid", "premium", "luxury"].includes(budget)) state.catalog.budget = budget;
  if (size && SIZES.some((s) => s.key === size)) state.catalog.sizeKey = size;
  if (sort && ["featured", "price-asc", "price-desc", "name-asc", "house-asc", "notes-first"].includes(sort)) {
    state.catalog.sort = sort;
  }
}

function syncUrlParams() {
  const sp = new URLSearchParams();
  if (state.catalog.q) sp.set("q", state.catalog.q);
  if (state.catalog.house !== "all") sp.set("house", state.catalog.house);
  if (state.catalog.budget !== "all") sp.set("budget", state.catalog.budget);
  if (state.catalog.sizeKey !== "p25") sp.set("size", state.catalog.sizeKey);
  if (state.catalog.sort !== "featured") sp.set("sort", state.catalog.sort);
  const qs = sp.toString();
  const nextUrl = qs ? `${window.location.pathname}?${qs}${window.location.hash}` : `${window.location.pathname}${window.location.hash}`;
  window.history.replaceState(null, "", nextUrl);
}

function syncCatalogControlsFromState() {
  const search = $("#catalog-search");
  const clearBtn = $("#catalog-search-clear");
  if (search) search.value = state.catalog.q;
  if (clearBtn) clearBtn.hidden = !state.catalog.q;

  const houseSel = $("#catalog-house");
  if (houseSel) houseSel.value = state.catalog.house;

  const sortSel = $("#catalog-sort");
  if (sortSel) sortSel.value = state.catalog.sort;

  $$("[data-global-size]").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.globalSize === state.catalog.sizeKey);
  });

  $$("[data-budget]").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.budget === state.catalog.budget);
  });
}

function matchesBudget(priceK, budget, sizeKey) {
  if (budget === "all") return true;
  // Scale threshold proportionally when inspecting larger bottle sizes
  const mult = sizeKey === "p25" ? 1 : sizeKey === "p5" ? 1.9 : sizeKey === "p10" ? 3.7 : 5.5;
  if (budget === "entry") return priceK <= Math.round(18 * mult);
  if (budget === "mid") return priceK > Math.round(18 * mult) && priceK <= Math.round(30 * mult);
  if (budget === "premium") return priceK > Math.round(30 * mult) && priceK <= Math.round(65 * mult);
  if (budget === "luxury") return priceK > Math.round(65 * mult);
  return true;
}

function getFilteredFragrances() {
  const q = state.catalog.q.trim().toLowerCase();
  const sk = state.catalog.sizeKey;

  const list = FRAGRANCES.filter((f) => {
    if (state.catalog.house !== "all" && f.house !== state.catalog.house) return false;
    if (!matchesBudget(f[sk], state.catalog.budget, sk)) return false;
    if (q) {
      const hay = `${f.name} ${f.house} ${f.notes ? f.notes.summary : ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const sorted = [...list];
  if (state.catalog.sort === "price-asc") sorted.sort((a, b) => a[sk] - b[sk]);
  else if (state.catalog.sort === "price-desc") sorted.sort((a, b) => b[sk] - a[sk]);
  else if (state.catalog.sort === "name-asc") sorted.sort((a, b) => a.name.localeCompare(b.name));
  else if (state.catalog.sort === "house-asc") sorted.sort((a, b) => a.house.localeCompare(b.house) || a.name.localeCompare(b.name));
  else if (state.catalog.sort === "notes-first") sorted.sort((a, b) => Number(Boolean(b.notes)) - Number(Boolean(a.notes)));
  return sorted;
}

function renderCatalogGrid(animate = false) {
  const grid = $("#catalog-grid");
  const empty = $("#catalog-empty");
  const countLabel = $("#catalog-count-label");
  const resetBtn = $("#catalog-reset-btn");
  if (!grid) return;

  const items = getFilteredFragrances();
  const hasFilter =
    Boolean(state.catalog.q) ||
    state.catalog.house !== "all" ||
    state.catalog.budget !== "all" ||
    state.catalog.sort !== "featured";

  if (countLabel) {
    countLabel.textContent = `Menampilkan ${items.length} dari ${FRAGRANCES.length} parfum`;
  }
  if (resetBtn) resetBtn.hidden = !hasFilter;

  if (items.length === 0) {
    grid.innerHTML = "";
    if (empty) empty.hidden = false;
    return;
  }
  if (empty) empty.hidden = true;

  grid.innerHTML = items
    .map((f) => {
      const activeSize = state.cardSizeMap.get(f.id) || state.catalog.sizeKey;
      const priceK = f[activeSize];
      return `
        <article class="product-card" data-product-id="${f.id}">
          <button type="button" class="card-media-btn" data-open-detail="${f.id}" aria-label="Lihat detail ${f.name}">
            <img src="${f.img}" alt="${f.name}" width="900" height="900" loading="lazy" />
            ${f.notes ? `<span class="card-notes-tag">Notes IG</span>` : ""}
          </button>
          <div class="card-body">
            <div class="card-house">${f.house}</div>
            <button type="button" class="card-title-btn" data-open-detail="${f.id}">${f.name}</button>
            <p class="card-notes-line">${f.notes ? f.notes.summary : "Poured to order dari botol autentik"}</p>
            <div class="card-sizes" role="group" aria-label="Pilih ukuran ${f.name}">
              ${SIZES.map(
                (s) => `
                  <button
                    type="button"
                    class="card-size-btn ${activeSize === s.key ? "is-active" : ""}"
                    data-card-size="${s.key}"
                    data-card-id="${f.id}"
                  >
                    ${s.short}&nbsp;mL
                  </button>
                `
              ).join("")}
            </div>
            <div class="card-footer">
              <span class="card-price" data-price-for="${f.id}">${formatRp(priceK)}</span>
              <div class="card-actions">
                <button type="button" class="card-detail-btn" data-open-detail="${f.id}">Detail</button>
                <button type="button" class="btn-mini-gold" data-add-card="${f.id}">+ Tambah</button>
              </div>
            </div>
          </div>
        </article>
      `;
    })
    .join("");

  // Smooth non-blocking entrance on filter transition
  if (animate && typeof window.gsap !== "undefined" && !prefersReducedMotion()) {
    const cards = $$(".product-card", grid).slice(0, 12);
    window.gsap.fromTo(
      cards,
      { opacity: 0, y: 14, scale: 0.98 },
      { opacity: 1, y: 0, scale: 1, duration: 0.34, stagger: { amount: 0.22, from: "start" }, ease: "power2.out", clearProps: "transform" }
    );
  }
}

function renderAccessoriesGrid() {
  const grid = $("#accessories-grid");
  if (!grid) return;
  grid.innerHTML = ACCESSORIES.map(
    (acc) => `
      <article class="acc-card">
        <img src="${acc.img}" alt="${acc.name}" width="900" height="900" loading="lazy" />
        <div class="acc-body">
          <h4>${acc.name}</h4>
          <p>${acc.desc}</p>
          <div class="acc-foot">
            <span class="acc-price">${formatRp(acc.price)}</span>
            <button type="button" class="btn-mini-gold" data-add-acc="${acc.id}">+ Tambah</button>
          </div>
        </div>
      </article>
    `
  ).join("");

  grid.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-add-acc]");
    if (!btn) return;
    const acc = ACCESSORIES.find((a) => a.id === btn.dataset.addAcc);
    if (!acc) return;
    addToCart({
      type: "accessory",
      id: acc.id,
      name: acc.name,
      house: "Aksesori SADARÉ",
      img: acc.img,
      unitPriceK: acc.price,
      qty: 1,
    });
  });
}

function initCatalogSection() {
  const houseSel = $("#catalog-house");
  if (houseSel) {
    houseSel.innerHTML =
      `<option value="all">Semua House (${HOUSES.length})</option>` +
      HOUSES.map((h) => `<option value="${h}">${h}</option>`).join("");
  }

  readUrlParams();
  syncCatalogControlsFromState();
  renderCatalogGrid(false);
  renderAccessoriesGrid();

  const search = $("#catalog-search");
  const clearBtn = $("#catalog-search-clear");
  search?.addEventListener("input", () => {
    state.catalog.q = search.value;
    if (clearBtn) clearBtn.hidden = !state.catalog.q;
    renderCatalogGrid(false);
    syncUrlParams();
  });

  clearBtn?.addEventListener("click", () => {
    state.catalog.q = "";
    if (search) {
      search.value = "";
      search.focus();
    }
    clearBtn.hidden = true;
    renderCatalogGrid(true);
    syncUrlParams();
  });

  $("#catalog-house")?.addEventListener("change", (e) => {
    state.catalog.house = e.target.value;
    renderCatalogGrid(true);
    syncUrlParams();
  });

  $("#catalog-sort")?.addEventListener("change", (e) => {
    state.catalog.sort = e.target.value;
    renderCatalogGrid(true);
    syncUrlParams();
  });

  $$("[data-global-size]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.catalog.sizeKey = btn.dataset.globalSize;
      state.cardSizeMap.clear();
      syncCatalogControlsFromState();
      renderCatalogGrid(true);
      syncUrlParams();
    });
  });

  $$("[data-budget]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.catalog.budget = btn.dataset.budget;
      syncCatalogControlsFromState();
      renderCatalogGrid(true);
      syncUrlParams();
    });
  });

  const resetAll = () => {
    state.catalog = { q: "", house: "all", budget: "all", sizeKey: "p25", sort: "featured" };
    state.cardSizeMap.clear();
    syncCatalogControlsFromState();
    renderCatalogGrid(true);
    syncUrlParams();
  };
  $("#catalog-reset-btn")?.addEventListener("click", resetAll);
  $("#catalog-empty-reset")?.addEventListener("click", resetAll);

  // Delegated card interactions (inline size switch, detail modal, add-to-cart, 3D hover light tilt)
  const grid = $("#catalog-grid");
  grid?.addEventListener("click", (e) => {
    const sizeBtn = e.target.closest("[data-card-size]");
    if (sizeBtn) {
      const id = sizeBtn.dataset.cardId;
      const nextKey = sizeBtn.dataset.cardSize;
      const frag = getFragranceById(id);
      const prevKey = state.cardSizeMap.get(id) || state.catalog.sizeKey;
      state.cardSizeMap.set(id, nextKey);

      const card = sizeBtn.closest(".product-card");
      $$(".card-size-btn", card).forEach((b) => b.classList.toggle("is-active", b.dataset.cardSize === nextKey));
      const priceEl = $(`[data-price-for="${id}"]`, card);
      animatePriceEl(priceEl, frag[prevKey], frag[nextKey]);
      return;
    }

    const detailBtn = e.target.closest("[data-open-detail]");
    if (detailBtn) {
      const id = detailBtn.dataset.openDetail;
      openProductModal(id, state.cardSizeMap.get(id) || state.catalog.sizeKey);
      return;
    }

    const addBtn = e.target.closest("[data-add-card]");
    if (addBtn) {
      const id = addBtn.dataset.addCard;
      const frag = getFragranceById(id);
      const sk = state.cardSizeMap.get(id) || state.catalog.sizeKey;
      const sz = SIZES.find((s) => s.key === sk) || SIZES[0];
      addToCart({
        type: "fragrance",
        id: frag.id,
        name: frag.name,
        house: frag.house,
        img: frag.img,
        sizeKey: sz.key,
        sizeLabel: sz.label,
        unitPriceK: frag[sk],
        qty: 1,
      });
    }
  });

  // Subtle GPU card light sheen + tilt on desktop hover only
  if (hasFinePointer() && !prefersReducedMotion()) {
    grid?.addEventListener("pointermove", (e) => {
      const card = e.target.closest(".product-card");
      if (!card) return;
      const rect = card.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      card.style.setProperty("--mx", `${x.toFixed(1)}%`);
      card.style.setProperty("--my", `${y.toFixed(1)}%`);
      const rx = ((y - 50) / 50) * -4.2;
      const ry = ((x - 50) / 50) * 4.5;
      card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-3px)`;
    });

    grid?.addEventListener(
      "pointerleave",
      (e) => {
        const card = e.target.closest(".product-card");
        if (card) card.style.transform = "";
      },
      true
    );
  }
}

/* ============================================================================
   PRODUCT DETAIL MODAL
   ============================================================================ */
function updateModalPricing(animate = false) {
  const frag = getFragranceById(state.modal.fragranceId);
  const sz = SIZES.find((s) => s.key === state.modal.sizeKey) || SIZES[0];
  const totalK = frag[sz.key] * state.modal.qty;
  const priceEl = $("#modal-price-val");
  if (animate) {
    const prevK = Number(priceEl.dataset.valK || totalK);
    animatePriceEl(priceEl, prevK, totalK);
  } else {
    priceEl.textContent = formatRp(totalK);
  }
  priceEl.dataset.valK = String(totalK);
  $("#modal-qty-val").textContent = String(state.modal.qty);

  const waBtn = $("#modal-wa-direct");
  if (waBtn) {
    waBtn.href = buildWhatsAppOrderUrl(
      [
        {
          name: frag.name,
          sizeLabel: sz.label,
          unitPriceK: frag[sz.key],
          qty: state.modal.qty,
        },
      ],
      state.cart.delivery,
      state.cart.orderId,
      state.cart.uniqueCode
    );
  }
}

function openProductModal(fragranceId, initialSizeKey = "p25") {
  const frag = getFragranceById(fragranceId);
  state.modal.fragranceId = frag.id;
  state.modal.sizeKey = initialSizeKey;
  state.modal.qty = 1;
  state.modal.lastFocused = document.activeElement;

  const img = $("#modal-img");
  img.src = frag.img;
  img.alt = frag.name;
  $("#modal-house-badge").textContent = frag.house;
  $("#modal-title").textContent = frag.name;

  const notesBox = $("#modal-notes-box");
  const notesContent = $("#modal-notes-content");
  if (frag.notes) {
    notesBox.hidden = false;
    notesContent.innerHTML = `
      <div><strong>Top:</strong> ${frag.notes.top.join(", ")}</div>
      <div><strong>Heart:</strong> ${frag.notes.heart.join(", ")}</div>
      <div><strong>Base:</strong> ${frag.notes.base.join(", ")}</div>
    `;
  } else {
    notesBox.hidden = true;
    notesContent.innerHTML = "";
  }

  const sizeGrid = $("#modal-size-grid");
  sizeGrid.innerHTML = SIZES.map(
    (s) => `
      <button
        type="button"
        class="cfg-size-opt ${s.key === state.modal.sizeKey ? "is-active" : ""}"
        role="radio"
        aria-checked="${s.key === state.modal.sizeKey}"
        data-modal-size="${s.key}"
      >
        <strong>${s.label}</strong>
        <span>${formatK(frag[s.key])}</span>
      </button>
    `
  ).join("");

  updateModalPricing(false);

  const modal = $("#product-modal");
  modal.classList.add("is-open");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  $("#modal-close-btn")?.focus();
}

function closeProductModal() {
  const modal = $("#product-modal");
  if (!modal || !modal.classList.contains("is-open")) return;
  modal.classList.remove("is-open");
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  state.modal.lastFocused?.focus?.();
}

function initModalEvents() {
  $("#modal-close-btn")?.addEventListener("click", closeProductModal);
  $("#product-modal")?.addEventListener("click", (e) => {
    if (e.target === $("#product-modal")) closeProductModal();
  });

  $("#modal-size-grid")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-modal-size]");
    if (!btn) return;
    state.modal.sizeKey = btn.dataset.modalSize;
    $$("[data-modal-size]").forEach((b) => {
      const act = b.dataset.modalSize === state.modal.sizeKey;
      b.classList.toggle("is-active", act);
      b.setAttribute("aria-checked", String(act));
    });
    updateModalPricing(true);
  });

  $("#modal-qty-dec")?.addEventListener("click", () => {
    state.modal.qty = Math.max(1, state.modal.qty - 1);
    updateModalPricing(true);
  });

  $("#modal-qty-inc")?.addEventListener("click", () => {
    state.modal.qty = Math.min(10, state.modal.qty + 1);
    updateModalPricing(true);
  });

  $("#modal-add-cart")?.addEventListener("click", () => {
    const frag = getFragranceById(state.modal.fragranceId);
    const sz = SIZES.find((s) => s.key === state.modal.sizeKey) || SIZES[0];
    addToCart({
      type: "fragrance",
      id: frag.id,
      name: frag.name,
      house: frag.house,
      img: frag.img,
      sizeKey: sz.key,
      sizeLabel: sz.label,
      unitPriceK: frag[sz.key],
      qty: state.modal.qty,
    });
    closeProductModal();
  });
}

/* ============================================================================
   INTERACTIVE 360° 3D CONFIGURATOR STUDIO
   ============================================================================ */
function updateConfiguratorUI(animateTotal = true) {
  const cfg = state.configurator;
  const frag = getFragranceById(cfg.fragranceId);
  const sz = SIZES.find((s) => s.key === cfg.sizeKey) || SIZES[2];
  const acc = ACCESSORIES.find((a) => a.id === cfg.accessoryId) || null;

  $("#cfg-frag-img").src = frag.img;
  $("#cfg-frag-img").alt = frag.name;
  $("#cfg-frag-house").textContent = frag.house;
  $("#cfg-frag-notes").textContent = frag.notes ? frag.notes.summary : "Poured to order dari botol autentik";

  // Refresh size buttons with live prices for selected fragrance
  const sizeGrid = $("#cfg-size-grid");
  sizeGrid.innerHTML = SIZES.map(
    (s) => `
      <button
        type="button"
        class="cfg-size-opt ${s.key === cfg.sizeKey ? "is-active" : ""}"
        role="radio"
        aria-checked="${s.key === cfg.sizeKey}"
        data-cfg-size="${s.key}"
      >
        <strong>${s.label}</strong>
        <span>${formatK(frag[s.key])}</span>
      </button>
    `
  ).join("");

  $("#cfg-qty-val").textContent = String(cfg.qty);

  const totalK = frag[sz.key] * cfg.qty + (acc ? acc.price : 0);
  const totalEl = $("#cfg-total-price");
  if (animateTotal) {
    animatePriceEl(totalEl, cfg.displayedTotalK, totalK);
  } else {
    totalEl.textContent = formatRp(totalK);
  }
  cfg.displayedTotalK = totalK;

  $("#cfg-summary-note").textContent = acc
    ? `${frag.name} (${sz.label}) × ${cfg.qty} + ${acc.name}`
    : `${frag.name} (${sz.label}) × ${cfg.qty}, poured to order`;

  const waItems = [
    { name: frag.name, sizeLabel: sz.label, unitPriceK: frag[sz.key], qty: cfg.qty },
  ];
  if (acc) {
    waItems.push({ name: acc.name, sizeLabel: null, unitPriceK: acc.price, qty: 1 });
  }
  $("#cfg-wa-order").href = buildWhatsAppOrderUrl(
    waItems,
    state.cart.delivery,
    state.cart.orderId,
    state.cart.uniqueCode
  );

  studio3d?.setSelection(frag, sz);
}

function initStudio360Section() {
  const select = $("#cfg-fragrance");
  if (select) {
    select.innerHTML = FRAGRANCES.map(
      (f) => `<option value="${f.id}">${f.name} — ${f.house} (mulai ${formatK(f.p25)})</option>`
    ).join("");
    select.value = state.configurator.fragranceId;
  }

  const accGrid = $("#cfg-acc-grid");
  if (accGrid) {
    const accOptions = [
      { id: "none", name: "Tanpa Aksesori", price: 0, img: "./assets/generated/gen-vial-decant-cutout.png" },
      ...ACCESSORIES,
    ];
    accGrid.innerHTML = accOptions
      .map(
        (a) => `
          <button
            type="button"
            class="cfg-acc-opt ${a.id === state.configurator.accessoryId ? "is-active" : ""}"
            role="radio"
            aria-checked="${a.id === state.configurator.accessoryId}"
            data-cfg-acc="${a.id}"
          >
            <img src="${a.img}" alt="" width="36" height="36" loading="lazy" />
            <div>
              <strong>${a.name}</strong>
              <span>${a.price > 0 ? `+${formatRp(a.price)}` : "Gratis, vial standar"}</span>
            </div>
          </button>
        `
      )
      .join("");

    accGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-cfg-acc]");
      if (!btn) return;
      state.configurator.accessoryId = btn.dataset.cfgAcc;
      $$("[data-cfg-acc]", accGrid).forEach((b) => {
        const act = b.dataset.cfgAcc === state.configurator.accessoryId;
        b.classList.toggle("is-active", act);
        b.setAttribute("aria-checked", String(act));
      });
      updateConfiguratorUI(true);
    });
  }

  const initFrag = getFragranceById(state.configurator.fragranceId);
  const initSize = SIZES.find((s) => s.key === state.configurator.sizeKey) || SIZES[2];
  studio3d = initStudio360Scene($("#studio-viewport"), $("#studio-canvas"), initFrag, initSize);
  updateConfiguratorUI(false);

  // Periodically update angle pill readout (lightweight 10fps UI check when visible)
  const anglePill = $("#studio-angle-readout");
  setInterval(() => {
    if (anglePill && studio3d?.isWebGL) {
      anglePill.textContent = `360° / ${studio3d.getYawDeg()}°`;
    }
  }, 120);

  select?.addEventListener("change", (e) => {
    state.configurator.fragranceId = e.target.value;
    updateConfiguratorUI(true);
  });

  $("#cfg-size-grid")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cfg-size]");
    if (!btn) return;
    state.configurator.sizeKey = btn.dataset.cfgSize;
    updateConfiguratorUI(true);
  });

  $("#cfg-qty-dec")?.addEventListener("click", () => {
    state.configurator.qty = Math.max(1, state.configurator.qty - 1);
    updateConfiguratorUI(true);
  });

  $("#cfg-qty-inc")?.addEventListener("click", () => {
    state.configurator.qty = Math.min(10, state.configurator.qty + 1);
    updateConfiguratorUI(true);
  });

  $("#studio-rot-left")?.addEventListener("click", () => studio3d?.rotateBy(-Math.PI / 4));
  $("#studio-rot-right")?.addEventListener("click", () => studio3d?.rotateBy(Math.PI / 4));
  $("#studio-reset")?.addEventListener("click", () => studio3d?.resetView());
  $("#studio-spray-btn")?.addEventListener("click", () => {
    studio3d?.triggerSpray();
    showToast("Mist aerosol 3D disemprotkan.");
  });

  $("#studio-autospin")?.addEventListener("click", (e) => {
    state.configurator.autoSpin = !state.configurator.autoSpin;
    e.currentTarget.classList.toggle("is-active", state.configurator.autoSpin);
    e.currentTarget.setAttribute("aria-pressed", String(state.configurator.autoSpin));
    studio3d?.setAutoSpin(state.configurator.autoSpin);
  });

  $$("[data-studio-mood]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.configurator.mood = btn.dataset.studioMood;
      $$("[data-studio-mood]").forEach((b) => b.classList.toggle("is-active", b === btn));
      studio3d?.setMood(state.configurator.mood);
    });
  });

  $("#studio-canvas")?.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      studio3d?.rotateBy(-Math.PI / 6);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      studio3d?.rotateBy(Math.PI / 6);
    } else if (e.key === " ") {
      e.preventDefault();
      studio3d?.triggerSpray();
    }
  });

  $("#cfg-add-cart")?.addEventListener("click", () => {
    const cfg = state.configurator;
    const frag = getFragranceById(cfg.fragranceId);
    const sz = SIZES.find((s) => s.key === cfg.sizeKey) || SIZES[2];
    addToCart({
      type: "fragrance",
      id: frag.id,
      name: frag.name,
      house: frag.house,
      img: frag.img,
      sizeKey: sz.key,
      sizeLabel: sz.label,
      unitPriceK: frag[sz.key],
      qty: cfg.qty,
    });
    const acc = ACCESSORIES.find((a) => a.id === cfg.accessoryId);
    if (acc) {
      addToCart({
        type: "accessory",
        id: acc.id,
        name: acc.name,
        house: "Aksesori SADARÉ",
        img: acc.img,
        unitPriceK: acc.price,
        qty: 1,
      });
    }
    openCartDrawer();
  });
}

/* ============================================================================
   21-HOUSE MARQUEE, FAQ ACCORDION, NAV & DRAWER EVENTS
   ============================================================================ */
function initMarqueeAndFaq() {
  const track = $("#houses-marquee-track");
  if (track) {
    const html = HOUSES.map((h) => `<span class="marquee-house">${h}</span>`).join("");
    track.innerHTML = html + html;
  }

  $$(".faq-trigger").forEach((btn) => {
    btn.addEventListener("click", () => {
      const expanded = btn.getAttribute("aria-expanded") === "true";
      const panel = btn.nextElementSibling;
      btn.setAttribute("aria-expanded", String(!expanded));
      if (panel) panel.hidden = expanded;
    });
  });
}

function initNavigationAndCartUI() {
  const header = $("#site-header");
  const mobileBtn = $("#mobile-menu-btn");
  const mobileSheet = $("#mobile-nav-sheet");

  const closeMobileNav = () => {
    mobileSheet?.classList.remove("is-open");
    mobileSheet?.setAttribute("aria-hidden", "true");
    mobileBtn?.setAttribute("aria-expanded", "false");
  };

  mobileBtn?.addEventListener("click", () => {
    const open = !mobileSheet.classList.contains("is-open");
    mobileSheet.classList.toggle("is-open", open);
    mobileSheet.setAttribute("aria-hidden", String(!open));
    mobileBtn.setAttribute("aria-expanded", String(open));
  });

  $$(".mobile-nav-link", mobileSheet).forEach((link) => {
    link.addEventListener("click", closeMobileNav);
  });

  window.addEventListener(
    "scroll",
    () => {
      header?.classList.toggle("is-scrolled", window.scrollY > 36);
    },
    { passive: true }
  );

  // Cart Drawer triggers
  $("#open-cart-btn")?.addEventListener("click", openCartDrawer);
  $("#close-cart-btn")?.addEventListener("click", closeCartDrawer);
  $("#cart-drawer")?.addEventListener("click", (e) => {
    if (e.target === $("#cart-drawer")) closeCartDrawer();
  });

  $("#cart-items-list")?.addEventListener("click", (e) => {
    const inc = e.target.closest("[data-cart-inc]");
    if (inc) return updateCartQty(inc.dataset.cartInc, 1);
    const dec = e.target.closest("[data-cart-dec]");
    if (dec) return updateCartQty(dec.dataset.cartDec, -1);
    const rm = e.target.closest("[data-cart-rm]");
    if (rm) return removeFromCart(rm.dataset.cartRm);
  });

  $$("[data-delivery]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.cart.delivery = btn.dataset.delivery;
      $$("[data-delivery]").forEach((b) => b.classList.toggle("is-active", b === btn));
      renderCart();
      updateConfiguratorUI(false);
    });
  });

  $("#cart-clear-btn")?.addEventListener("click", () => {
    state.cart.items = [];
    saveCart();
    renderCart();
    showToast("Keranjang dikosongkan.");
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeProductModal();
      closeCartDrawer();
      closeMobileNav();
    }
  });
}

/* ============================================================================
   GSAP + SCROLLTRIGGER CHOREOGRAPHY (60FPS + MATCHMEDIA + REDUCED MOTION)
   ============================================================================ */
function initGsapMotion() {
  if (typeof window.gsap === "undefined" || typeof window.ScrollTrigger === "undefined") return;
  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);

  const mm = gsap.matchMedia();

  // Active nav & edge rail section highlighting
  ["hero", "story", "compare", "catalog", "studio", "craft"].forEach((id) => {
    const sec = document.getElementById(id);
    if (!sec) return;
    ScrollTrigger.create({
      trigger: sec,
      start: "top 48%",
      end: "bottom 48%",
      onToggle: (self) => {
        if (!self.isActive) return;
        $$(".nav-link").forEach((l) => l.classList.toggle("is-active", l.dataset.section === id));
        $$(".rail-dot").forEach((d) => d.classList.toggle("is-active", d.dataset.rail === id));
      },
    });
  });

  // 1. Choreographed Hero Load Entrance (Lead -> Support -> Decoration, shrinking gaps)
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    const heroTl = gsap.timeline({ defaults: { ease: "power3.out" } });
    heroTl
      .from("#hero-giant-word", { opacity: 0, scale: 0.94, y: 24, duration: 0.85 }, 0)
      .from("#hero-vial-stage", { opacity: 0, y: 36, duration: 0.95 }, 0.06)
      .from(".hero-copy-block", { opacity: 0, y: 26, duration: 0.65 }, 0.24)
      .from(".hero-variant-dock", { opacity: 0, y: 26, duration: 0.65 }, 0.34)
      .from(".hero-top-row .glass-pill", { opacity: 0, duration: 0.45, stagger: 0.08 }, 0.38);

    // Hero Scroll Parallax (giant wordmark moves slower than 3D vial & mist)
    ScrollTrigger.create({
      trigger: "#hero",
      start: "top top",
      end: "bottom top",
      scrub: true,
      onUpdate: (self) => {
        hero3d?.setScrollProgress(self.progress);
      },
    });
    gsap.to("#hero-giant-word", {
      yPercent: 28,
      opacity: 0.08,
      ease: "none",
      scrollTrigger: { trigger: "#hero", start: "top top", end: "bottom top", scrub: true },
    });

    // Verified Key Metrics Count-Up (lands cleanly on exact 37 / 21 / 4 / 10k!)
    ScrollTrigger.create({
      trigger: "#story-metrics",
      start: "top 84%",
      once: true,
      onEnter: () => {
        $$("[data-count-to]").forEach((el) => {
          const target = Number(el.dataset.countTo);
          const suffix = el.dataset.suffix || "";
          const obj = { val: 0 };
          gsap.to(obj, {
            val: target,
            duration: 1.05,
            ease: "power3.out",
            onUpdate: () => {
              el.textContent = `${Math.round(obj.val)}${suffix}`;
            },
            onComplete: () => {
              el.textContent = `${target}${suffix}`;
            },
          });
        });
      },
    });

    // Subtle Scroll-Triggered Section Reveals (single-shot, non-blocking)
    gsap.utils.toArray(".process-step, .ig-card, .acc-card").forEach((el, i) => {
      gsap.from(el, {
        opacity: 0,
        y: 20,
        duration: 0.55,
        delay: (i % 4) * 0.06,
        ease: "power2.out",
        scrollTrigger: { trigger: el, start: "top 88%", once: true },
      });
    });

    gsap.from(".jogja-banner", {
      opacity: 0,
      y: 26,
      duration: 0.7,
      ease: "power3.out",
      scrollTrigger: { trigger: ".jogja-banner", start: "top 84%", once: true },
    });

    gsap.from(".site-footer .footer-grid > *", {
      opacity: 0,
      y: 18,
      duration: 0.6,
      stagger: 0.09,
      ease: "power2.out",
      scrollTrigger: { trigger: ".site-footer", start: "top 90%", once: true },
    });
  });

  // 2. Desktop Pinned Scroll Story + Multi-Depth Card Orbit + Real Spray Video Transition
  mm.add("(min-width: 901px) and (prefers-reduced-motion: no-preference)", () => {
    const sprayVideo = $("#story-spray-video");
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: "#story",
        start: "top top",
        end: "+=155%",
        pin: "#story-sticky",
        scrub: 0.8,
        onEnter: () => sprayVideo?.play?.().catch(() => {}),
        onEnterBack: () => sprayVideo?.play?.().catch(() => {}),
        onLeave: () => sprayVideo?.pause?.(),
        onLeaveBack: () => sprayVideo?.pause?.(),
      },
    });

    const orbitCards = $$(".orbit-card");
    const offsets = [
      { x: -34, y: -38, r: -4 },
      { x: 34, y: -30, r: 4 },
      { x: -46, y: 12, r: -3 },
      { x: 46, y: -12, r: 3 },
      { x: -28, y: 40, r: -2 },
      { x: 28, y: 34, r: 2 },
    ];

    tl.to("#story-vial-core", { scale: 1.08, y: -12, duration: 0.55, ease: "none" }, 0);
    orbitCards.forEach((card, idx) => {
      const o = offsets[idx % offsets.length];
      tl.fromTo(
        card,
        { opacity: 0.35, x: o.x * 1.4, y: o.y * 1.4, rotation: o.r * 1.4 },
        { opacity: 1, x: -o.x * 0.65, y: -o.y * 0.65, rotation: -o.r * 0.6, duration: 0.6, ease: "none" },
        0
      );
    });

    // Spray Close-Up Curtain blooms cleanly across climax (0.58 -> 0.88) and settles
    tl.fromTo(
      "#story-spray-curtain",
      { opacity: 0, scale: 0.96 },
      { opacity: 1, scale: 1, duration: 0.28, ease: "power2.out" },
      0.58
    ).to("#story-spray-curtain", { opacity: 1, duration: 0.14 }, 0.86);
  });

  // Refresh after web fonts finish loading so pinned heights stay exact
  if (document.fonts?.ready) {
    document.fonts.ready.then(() => ScrollTrigger.refresh());
  }
}

/* ============================================================================
   BOOT
   ============================================================================ */
document.addEventListener("DOMContentLoaded", () => {
  loadCart();
  renderCart();
  initHeroSection();
  initStoryCards();
  initCompareSection();
  initCatalogSection();
  initModalEvents();
  initStudio360Section();
  initMarqueeAndFaq();
  initNavigationAndCartUI();
  initGsapMotion();
});
