(function () {
  const PAGE_SIZE = 12;

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  async function loadCatalog() {
    try {
      const res = await fetch("./data/catalog.json", { cache: "no-store" });
      if (res.ok) return await res.json();
    } catch (_) {
      // Fallback for file:// or offline preview
    }
    return window.HAVENORA_CATALOG || { guides: [], products: [] };
  }

  function renderProductCard(product) {
    const highlights = (product.highlights || [])
      .slice(0, 3)
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join("");

    return `
      <article class="product-card reveal">
        <div class="product-media">
          <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.imageAlt || product.title)}" loading="lazy" />
          <span class="price-pill">${escapeHtml(product.price)}</span>
          <span class="category-chip">${escapeHtml(product.category)}</span>
        </div>
        <div class="product-body">
          ${product.badge ? `<span class="product-badge">${escapeHtml(product.badge)}</span>` : ""}
          <h3>${escapeHtml(product.title)}</h3>
          <p class="product-summary">${escapeHtml(product.summary)}</p>
          ${highlights ? `<ul class="product-highlights">${highlights}</ul>` : ""}
          <div class="product-footer">
            <span class="price-observed">Observed ${escapeHtml(product.dateObserved)} (USD)</span>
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
    if (toggle && menu) {
      toggle.addEventListener("click", () => {
        const open = menu.classList.toggle("is-open");
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
      });

      menu.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
          menu.classList.remove("is-open");
          toggle.setAttribute("aria-expanded", "false");
        });
      });
    }

    const headerForm = document.getElementById("header-search-form");
    const headerInput = document.getElementById("header-search-input");
    if (headerForm && headerInput) {
      const params = new URLSearchParams(window.location.search);
      const initialQ = params.get("q");
      if (initialQ && !headerInput.value) headerInput.value = initialQ;

      headerForm.addEventListener("submit", (e) => {
        const q = headerInput.value.trim();
        const isShop = document.body.getAttribute("data-page") === "shop";
        if (isShop) {
          e.preventDefault();
          const shopSearch = document.getElementById("shop-search");
          if (shopSearch) {
            shopSearch.value = q;
            shopSearch.dispatchEvent(new Event("input"));
            shopSearch.scrollIntoView({ behavior: "smooth", block: "center" });
          }
        } else {
          e.preventDefault();
          window.location.href = q ? `./shop.html?q=${encodeURIComponent(q)}` : "./shop.html";
        }
      });
    }
  }

  function setupScrollFeatures() {
    const backBtn = document.getElementById("back-to-top");
    if (backBtn) {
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
      const liveCards = catalog.guides
        .map(
          (g) => `
        <article class="guide-card reveal">
          <div class="guide-thumb">
            <img src="${escapeHtml(g.coverImage)}" alt="${escapeHtml(g.shortTitle)}" loading="lazy" />
          </div>
          <div class="guide-content">
            <div class="guide-meta">${escapeHtml(g.category)} &middot; ${escapeHtml(g.priceRange)}</div>
            <h3>${escapeHtml(g.shortTitle)}</h3>
            <p>${escapeHtml(g.excerpt)}</p>
            <a class="guide-link-btn" href="./${escapeHtml(g.id)}.html">Open Buying Guide &rarr;</a>
          </div>
        </article>`
        )
        .join("");

      const upcomingCards = `
        <article class="guide-card guide-card-soon reveal">
          <div class="guide-thumb">
            <img src="./assets/cat-decor.jpg" alt="Cordless brass table lamp and wooden console decor" loading="lazy" />
          </div>
          <div class="guide-content">
            <div class="guide-meta">Lighting &amp; Decor &middot; Coming Next</div>
            <h3>Cordless &amp; Ceramic Table Lamps for Cozy Living Corners</h3>
            <p>Renter-friendly rechargeable brass lamps and warm 2700K ambient lighting curated for living rooms and bedrooms.</p>
            <a class="guide-link-btn" href="./shop.html?cat=Lighting%20%26%20Decor">Browse Lighting Category &rarr;</a>
          </div>
        </article>
        <article class="guide-card guide-card-soon reveal">
          <div class="guide-thumb">
            <img src="./assets/cat-garden.jpg" alt="Balcony cedar planter and warm solar lanterns at dusk" loading="lazy" />
          </div>
          <div class="guide-content">
            <div class="guide-meta">Garden &amp; Outdoor &middot; Coming Next</div>
            <h3>Solar Pathway Lights &amp; Balcony Herb Planter Ideas</h3>
            <p>Weather-resistant warm solar stakes, tabletop lanterns, and raised balcony herb planters with zero hardwiring.</p>
            <a class="guide-link-btn" href="./shop.html?cat=Garden%20%26%20Outdoor">Browse Garden Category &rarr;</a>
          </div>
        </article>`;

      guidesEl.innerHTML = liveCards + upcomingCards;
    }

    if (picksEl) {
      picksEl.innerHTML = catalog.products.slice(0, 3).map(renderProductCard).join("");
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
    let searchQuery = (params.get("q") || "").trim().toLowerCase();
    let priceRange = "all";
    let visibleLimit = PAGE_SIZE;

    if (searchInput && searchQuery) {
      searchInput.value = params.get("q") || "";
    }

    const categories = ["All", "Kitchen & Pantry", "Small Space", "Lighting & Decor", "Garden & Outdoor"];
    if (catWrap) {
      catWrap.innerHTML = categories
        .map(
          (cat) =>
            `<button type="button" class="filter-pill ${cat === activeCat ? "is-active" : ""}" data-cat="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`
        )
        .join("");

      catWrap.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-cat]");
        if (!btn) return;
        activeCat = btn.getAttribute("data-cat");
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
      if (priceRange === "under30") return num < 30;
      if (priceRange === "30to60") return num >= 30 && num <= 60;
      if (priceRange === "over60") return num > 60;
      return true;
    }

    function render() {
      const filtered = catalog.products.filter((p) => {
        const catOk = activeCat === "All" || p.category === activeCat;
        const textOk =
          !searchQuery ||
          p.title.toLowerCase().includes(searchQuery) ||
          p.summary.toLowerCase().includes(searchQuery) ||
          p.category.toLowerCase().includes(searchQuery) ||
          (p.badge || "").toLowerCase().includes(searchQuery);
        const priceOk = matchesPrice(p.priceNum);
        return catOk && textOk && priceOk;
      });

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
      if (catEl) catEl.textContent = `${guide.category} · ${guide.priceRange}`;
    }

    const items = catalog.products.filter((p) => (p.guideIds || []).includes(guideId));
    grid.innerHTML = items.map(renderProductCard).join("");
    observeReveals();
  }

  document.addEventListener("DOMContentLoaded", async () => {
    setupNavigation();
    const catalog = await loadCatalog();
    const page = document.body.getAttribute("data-page");
    if (page === "home") await initHome(catalog);
    if (page === "shop") initShop(catalog);
    if (page === "guide") initGuide(catalog);
    setupScrollFeatures();
  });
})();
