(function () {
  const PAGE_SIZE = 12;

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  let cachedCatalogPromise = null;

  async function loadCatalog() {
    if (cachedCatalogPromise) return cachedCatalogPromise;
    cachedCatalogPromise = (async () => {
      if (window.location.protocol !== "file:") {
        try {
          const res = await fetch("./data/catalog.json", { cache: "no-store" });
          if (res.ok) return await res.json();
        } catch (_) {
          // Fallback for offline preview
        }
      }
      return window.HAVENORA_CATALOG || { guides: [], products: [] };
    })();
    return cachedCatalogPromise;
  }

  function renderProductCard(product) {
    const highlights = (product.highlights || [])
      .slice(0, 3)
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join("");

    const badgesHtml = [
      product.badge ? `<span class="product-badge">${escapeHtml(product.badge)}</span>` : "",
      product.christmasPick ? `<span class="product-badge hv-xmas-pick-badge">Christmas Pick</span>` : ""
    ]
      .filter(Boolean)
      .join("");

    return `
      <article class="product-card reveal">
        <div class="product-media">
          <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.imageAlt || product.title)}" loading="lazy" />
          ${product.price ? `<span class="price-pill">${escapeHtml(product.price)}</span>` : ""}
          <span class="category-chip">${escapeHtml(product.category)}</span>
        </div>
        <div class="product-body">
          ${badgesHtml ? `<div class="hv-xmas-badges-row">${badgesHtml}</div>` : ""}
          <h3>${escapeHtml(product.title)}</h3>
          <p class="product-summary">${escapeHtml(product.summary)}</p>
          ${highlights ? `<ul class="product-highlights">${highlights}</ul>` : ""}
          <div class="product-footer">
            <span class="price-observed">${product.price ? `Observed ${escapeHtml(product.dateObserved)} (USD)` : "Live price on Amazon"}</span>
            <a class="btn btn-primary btn-block" href="${escapeHtml(product.url)}" target="_blank" rel="nofollow sponsored noopener">
              Check Price on Amazon &rarr;
            </a>
          </div>
        </div>
      </article>
    `;
  }

  function setupNavigation() {
    const toggle = document.getElementById("nav-toggle");
    const menu = document.getElementById("nav-links");
    const searchToggle = document.getElementById("search-toggle");
    const searchPanel = document.getElementById("header-search-panel");
    const searchClose = document.getElementById("search-close");
    const headerForm = document.getElementById("header-search-form");
    const headerInput = document.getElementById("header-search-input");
    const catToggle = document.getElementById("nav-cat-toggle");
    const catList = document.getElementById("nav-cat-list");
    const navSearchBtn = document.getElementById("nav-search-trigger");

    if (toggle && toggle.dataset && toggle.dataset.bound === "1") return;
    if (toggle && toggle.dataset) toggle.dataset.bound = "1";

    function syncMenuBounds() {
      if (!menu) return;
      const isOpen =
        menu.classList.contains("is-open") || menu.getAttribute("data-open") === "true";
      if (!isOpen) {
        menu.style.maxHeight = "";
        menu.style.overflowY = "";
        return;
      }
      menu.style.maxHeight = "none";
      menu.style.overflowY = "visible";

      const vh = Math.max(
        window.innerHeight || 0,
        document.documentElement ? document.documentElement.clientHeight : 0
      );
      if (vh >= 480) {
        const top = Math.max(0, menu.getBoundingClientRect().top);
        const avail = Math.floor(vh - top - 12);
        if (avail >= 400 && menu.scrollHeight > avail) {
          menu.style.maxHeight = `${avail}px`;
          menu.style.overflowY = "auto";
        }
      }
    }

    function setMenuOpen(open) {
      if (!toggle || !menu) return;
      menu.classList.toggle("is-open", open);
      menu.setAttribute("data-open", open ? "true" : "false");
      toggle.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
      syncMenuBounds();
    }

    function setCategoriesOpen(open) {
      if (!catToggle || !catList) return;
      catList.hidden = !open;
      catToggle.setAttribute("aria-expanded", open ? "true" : "false");
      syncMenuBounds();
    }

    window.addEventListener("resize", syncMenuBounds, { passive: true });
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", syncMenuBounds);
    }

    function setSearchOpen(open, restoreFocus) {
      if (!searchToggle || !searchPanel) return;
      searchPanel.hidden = !open;
      searchToggle.setAttribute("aria-expanded", open ? "true" : "false");
      searchToggle.setAttribute("aria-label", open ? "Close search" : "Open search");
      if (open) {
        setMenuOpen(false);
        if (headerInput) {
          headerInput.focus();
        }
      } else if (restoreFocus) {
        searchToggle.focus();
      }
    }

    if (toggle && menu) {
      toggle.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const isCurrentlyOpen =
          menu.classList.contains("is-open") || menu.getAttribute("data-open") === "true";
        const willOpen = !isCurrentlyOpen;
        if (willOpen) setSearchOpen(false, false);
        setMenuOpen(willOpen);
      });

      menu.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => setMenuOpen(false));
      });
    }

    if (catToggle && catList) {
      catToggle.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        setCategoriesOpen(catList.hidden);
      });
    }

    if (navSearchBtn) {
      navSearchBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        setSearchOpen(true, false);
      });
    }

    if (searchToggle && searchPanel) {
      searchToggle.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        setSearchOpen(searchPanel.hidden, false);
      });
    }

    if (searchClose) {
      searchClose.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        setSearchOpen(false, true);
      });
    }

    document.addEventListener("click", (e) => {
      const target = e.target;
      if (
        target &&
        target.closest &&
        target.closest("#nav-toggle, #nav-links, #search-toggle, #header-search-panel")
      ) {
        return;
      }
      if (menu && menu.classList.contains("is-open")) setMenuOpen(false);
      if (searchPanel && !searchPanel.hidden) setSearchOpen(false, false);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (searchPanel && !searchPanel.hidden) {
        setSearchOpen(false, true);
        return;
      }
      if (menu && menu.classList.contains("is-open")) {
        setMenuOpen(false);
        if (toggle) toggle.focus();
      }
    });

    function syncNavFromUrl() {
      if (!menu) return;
      const params = new URLSearchParams(window.location.search);
      const qCat = params.get("cat");
      const qCol = params.get("collection");
      const qSort = params.get("sort");
      if (qCat || qCol || qSort) {
        menu.querySelectorAll("a").forEach((a) => {
          const href = a.getAttribute("href") || "";
          const exactMatch =
            (qCat && href.includes(`cat=${encodeURIComponent(qCat)}`)) ||
            (qCol && href.includes(`collection=${encodeURIComponent(qCol)}`)) ||
            (qSort && href.includes(`sort=${encodeURIComponent(qSort)}`));
          if (exactMatch) a.classList.add("is-active");
          else if (href === "./shop.html") a.classList.remove("is-active");
        });
        if (qCat) setCategoriesOpen(true);
      }
      if (headerInput) {
        headerInput.value = params.get("q") || "";
      }
    }

    syncNavFromUrl();
    window.HAVENORA_SYNC_NAV = function () {
      setMenuOpen(false);
      setSearchOpen(false, false);
      syncNavFromUrl();
    };

    if (headerForm && headerInput) {
      headerForm.addEventListener("submit", (e) => {
        const q = headerInput.value.trim();
        const isShop = document.body.getAttribute("data-page") === "shop";
        if (isShop) {
          e.preventDefault();
          const shopSearch = document.getElementById("shop-search");
          if (shopSearch) {
            shopSearch.value = q;
            shopSearch.dispatchEvent(new Event("input"));
            setSearchOpen(false, false);
            shopSearch.scrollIntoView({ behavior: "smooth", block: "center" });
          }
        } else {
          e.preventDefault();
          const targetUrl = q ? `./shop.html?q=${encodeURIComponent(q)}` : "./shop.html";
          setSearchOpen(false, false);
          if (typeof window.HAVENORA_NAVIGATE === "function") {
            window.HAVENORA_NAVIGATE(targetUrl);
          } else {
            window.location.href = targetUrl;
          }
        }
      });
    }
  }

  function setupScrollFeatures() {
    const backBtn = document.getElementById("back-to-top");
    if (backBtn && (!backBtn.dataset || backBtn.dataset.bound !== "1")) {
      if (backBtn.dataset) backBtn.dataset.bound = "1";
      window.addEventListener(
        "scroll",
        () => {
          backBtn.classList.toggle("is-visible", window.scrollY > 360);
        },
        { passive: true }
      );
      backBtn.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    observeReveals();
  }

  function observeReveals() {
    const els = document.querySelectorAll(".reveal:not(.is-visible)");
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );
    els.forEach((el) => observer.observe(el));
  }

  async function initHome(catalog) {
    const guidesEl = document.getElementById("home-guides-grid");
    const picksEl = document.getElementById("home-featured-products");

    if (guidesEl) {
      guidesEl.classList.toggle(
        "has-featured-lead",
        catalog.guides.length >= 5 && catalog.guides.length % 2 === 1
      );
      const liveCards = catalog.guides
        .map(
          (g) => `
        <article class="guide-card reveal">
          <div class="guide-thumb">
            <img src="${escapeHtml(g.coverImage)}" alt="${escapeHtml(g.shortTitle)}" loading="lazy" />
          </div>
          <div class="guide-content">
            <div class="guide-meta">${escapeHtml(g.category)}${g.priceRange ? ` &middot; ${escapeHtml(g.priceRange)}` : ""}</div>
            <h3>${escapeHtml(g.shortTitle)}</h3>
            <p>${escapeHtml(g.excerpt)}</p>
            <a class="guide-link-btn" href="./${escapeHtml(g.id)}.html">Open Buying Guide &rarr;</a>
          </div>
        </article>`
        )
        .join("");

      const upcomingCards = ``;

      guidesEl.innerHTML = liveCards + upcomingCards;
    }

    if (picksEl) {
      const kitchenPicks = catalog.products.filter((p) => p.category === "Kitchen & Pantry").slice(0, 2);
      const gardenPicks = catalog.products.filter((p) => p.category === "Garden & Outdoor").slice(0, 2);
      const lightingPicks = catalog.products.filter((p) => p.category === "Lighting & Decor").slice(0, 1);
      const smallSpacePicks = catalog.products.filter((p) => p.category === "Small Space").slice(0, 1);
      const featured = [...kitchenPicks, ...gardenPicks, ...lightingPicks, ...smallSpacePicks];
      picksEl.innerHTML = (featured.length ? featured : catalog.products.slice(0, 6))
        .map(renderProductCard)
        .join("");
    }
    observeReveals();
  }

  function initShop(catalog) {
    const grid = document.getElementById("shop-grid");
    const countEl = document.getElementById("shop-count");
    const searchInput = document.getElementById("shop-search");
    const priceSelect = document.getElementById("shop-price");
    const catWrap = document.getElementById("shop-categories");
    const loadMoreBtn = document.getElementById("shop-load-more");
    if (!grid) return;

    const params = new URLSearchParams(window.location.search);
    let activeCat = params.get("cat") || "All";
    let activeCollection = params.get("collection") || "";
    const activeSort = params.get("sort") || "";
    let searchQuery = (params.get("q") || "").trim().toLowerCase();
    let priceRange = "all";
    let visibleLimit = PAGE_SIZE;

    const heroTitle = document.querySelector(".guide-hero h1");
    const heroEyebrow = document.querySelector(".guide-hero .eyebrow");
    if (heroTitle && heroEyebrow) {
      if (activeCollection === "seasonal") {
        heroEyebrow.textContent = "Seasonal Edit";
        heroTitle.textContent = "Seasonal & Holiday Decor Picks";
      } else if (activeCollection === "featured") {
        heroEyebrow.textContent = "Editor Highlights";
        heroTitle.textContent = "Best Practical Picks";
      } else if (activeSort === "newest") {
        heroEyebrow.textContent = "Latest Curated Additions";
        heroTitle.textContent = "New Arrivals";
      }
    }

    if (searchInput && searchQuery) {
      searchInput.value = params.get("q") || "";
    }

    const featuredIds = new Set(
      [
        ...catalog.products.filter((p) => p.category === "Kitchen & Pantry").slice(0, 2),
        ...catalog.products.filter((p) => p.category === "Garden & Outdoor").slice(0, 2),
        ...catalog.products.filter((p) => p.category === "Lighting & Decor").slice(0, 1),
        ...catalog.products.filter((p) => p.category === "Small Space").slice(0, 1)
      ].map((p) => p.id)
    );

    const categories = ["All", "Kitchen & Pantry", "Small Space", "Lighting & Decor", "Garden & Outdoor"];
    if (catWrap) {
      catWrap.innerHTML = categories
        .map(
          (cat) =>
            `<button type="button" class="filter-pill ${cat === activeCat && !activeCollection ? "is-active" : ""}" data-cat="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`
        )
        .join("");

      catWrap.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-cat]");
        if (!btn) return;
        activeCat = btn.getAttribute("data-cat");
        activeCollection = "";
        visibleLimit = PAGE_SIZE;
        catWrap.querySelectorAll(".filter-pill").forEach((b) => b.classList.toggle("is-active", b === btn));
        render();
      });
    }

    if (searchInput) {
      searchInput.addEventListener("input", () => {
        searchQuery = searchInput.value.trim().toLowerCase();
        visibleLimit = PAGE_SIZE;
        render();
      });
    }

    if (priceSelect) {
      priceSelect.addEventListener("change", () => {
        priceRange = priceSelect.value;
        visibleLimit = PAGE_SIZE;
        render();
      });
    }

    if (loadMoreBtn) {
      loadMoreBtn.addEventListener("click", () => {
        visibleLimit += PAGE_SIZE;
        render();
      });
    }

    function matchesPrice(num) {
      if (priceRange === "all") return true;
      if (typeof num !== "number" || Number.isNaN(num)) return false;
      if (priceRange === "under30") return num < 30;
      if (priceRange === "30to60") return num >= 30 && num <= 60;
      if (priceRange === "over60") return num > 60;
      return true;
    }

    function render() {
      let filtered = catalog.products.filter((p) => {
        const catOk = activeCat === "All" || p.category === activeCat;
        const colOk =
          !activeCollection ||
          (activeCollection === "seasonal" && Boolean(p.christmasPick)) ||
          (activeCollection === "featured" && featuredIds.has(p.id));
        const textOk =
          !searchQuery ||
          p.title.toLowerCase().includes(searchQuery) ||
          p.summary.toLowerCase().includes(searchQuery) ||
          p.category.toLowerCase().includes(searchQuery) ||
          (p.badge || "").toLowerCase().includes(searchQuery);
        const priceOk = matchesPrice(p.priceNum);
        return catOk && colOk && textOk && priceOk;
      });

      if (activeSort === "newest") {
        filtered = filtered.slice().sort((a, b) => Date.parse(b.dateObserved) - Date.parse(a.dateObserved));
      }

      const shown = filtered.slice(0, visibleLimit);
      if (countEl) {
        countEl.textContent =
          filtered.length === 0
            ? "No matching products yet—try clearing filters or searching another keyword."
            : `Showing ${shown.length} of ${filtered.length} curated product${filtered.length === 1 ? "" : "s"}`;
      }

      if (filtered.length === 0) {
        grid.innerHTML = `
          <div class="empty-state">
            <h3>No matching finds for "${escapeHtml(searchQuery || activeCat)}"</h3>
            <p>We are curating new US home, organization, and garden products weekly. Reset filters below to view active picks.</p>
            <button type="button" class="btn btn-outline" id="reset-filters">View All Active Finds</button>
          </div>`;
        const resetBtn = document.getElementById("reset-filters");
        if (resetBtn) {
          resetBtn.addEventListener("click", () => {
            activeCat = "All";
            activeCollection = "";
            searchQuery = "";
            priceRange = "all";
            if (searchInput) searchInput.value = "";
            if (priceSelect) priceSelect.value = "all";
            const headerInput = document.getElementById("header-search-input");
            if (headerInput) headerInput.value = "";
            if (catWrap) {
              catWrap.querySelectorAll(".filter-pill").forEach((b) => b.classList.toggle("is-active", b.getAttribute("data-cat") === "All"));
            }
            render();
          });
        }
      } else {
        grid.innerHTML = shown.map(renderProductCard).join("");
      }

      if (loadMoreBtn) {
        loadMoreBtn.style.display = filtered.length > visibleLimit ? "inline-flex" : "none";
      }
      observeReveals();
    }

    render();
  }

  function initGuide(catalog) {
    const grid = document.getElementById("guide-product-grid");
    if (!grid) return;

    const params = new URLSearchParams(window.location.search);
    const guideId = document.body.getAttribute("data-guide-id") || params.get("id") || "pantry-organizers";
    const guide = catalog.guides.find((g) => g.id === guideId) || catalog.guides[0];

    if (guide) {
      const titleEl = document.getElementById("guide-title");
      const descEl = document.getElementById("guide-desc");
      const crumbEl = document.getElementById("guide-crumb");
      const catEl = document.getElementById("guide-eyebrow");
      if (titleEl) titleEl.textContent = guide.title;
      if (descEl) descEl.textContent = guide.excerpt;
      if (crumbEl) crumbEl.textContent = guide.shortTitle;
      if (catEl) catEl.textContent = guide.priceRange ? `${guide.category} · ${guide.priceRange}` : guide.category;
    }

    const items = catalog.products.filter((p) => (p.guideIds || []).includes(guideId));
    grid.innerHTML = items.map(renderProductCard).join("");
    observeReveals();
  }

  async function renderCurrentPage() {
    const catalog = await loadCatalog();
    const page = document.body.getAttribute("data-page");
    if (page === "home") await initHome(catalog);
    if (page === "shop") initShop(catalog);
    if (page === "guide") initGuide(catalog);
    if (typeof window.HAVENORA_SYNC_NAV === "function") {
      window.HAVENORA_SYNC_NAV();
    }
    observeReveals();
  }

  window.HAVENORA_RENDER_PAGE = renderCurrentPage;

  async function initApp() {
    setupNavigation();
    await renderCurrentPage();
    setupScrollFeatures();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initApp);
  } else {
    initApp();
  }
})();
