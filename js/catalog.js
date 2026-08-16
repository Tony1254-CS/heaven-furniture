/* ==========================================================================
   Furniture Haven — Catalog Page Logic
   Handles: search, category/price/rating filters, sorting, grid/list view, pagination.
   ========================================================================== */

(function () {
  const allProducts = DB.getProducts();
  const params = new URLSearchParams(window.location.search);

  let state = {
    categories: params.get("category") ? [params.get("category")] : [],
    search: params.get("search") || "",
    minPrice: 0,
    maxPrice: 3000,
    minRating: 0,
    inStockOnly: false,
    sort: "default",
    view: "grid",
    page: 1
  };

  const PER_PAGE = 12;

  const specialFilter = params.get("filter"); // new | best | sale

  /* ---------------- Render category checkboxes ---------------- */
  const categoryFiltersEl = document.getElementById("categoryFilters");
  categoryFiltersEl.innerHTML = FH.CATEGORIES.map((c) => {
    const count = allProducts.filter((p) => p.category === c.slug).length;
    return `
    <label class="filter-check">
      <input type="checkbox" value="${c.slug}" ${state.categories.includes(c.slug) ? "checked" : ""}>
      ${c.icon} ${c.name} <span class="text-muted">(${count})</span>
    </label>`;
  }).join("");

  /* ---------------- Update page title / breadcrumb for category ---------------- */
  function updateHeading() {
    if (state.categories.length === 1) {
      const cat = FH.CATEGORIES.find((c) => c.slug === state.categories[0]);
      if (cat) {
        document.getElementById("catalogTitle").textContent = cat.name;
        document.getElementById("breadcrumbCurrent").textContent = cat.name;
        document.title = `${cat.name} | Furniture Haven`;
      }
    } else {
      document.getElementById("catalogTitle").textContent = "Shop All Furniture";
      document.getElementById("breadcrumbCurrent").textContent = "Shop";
      document.title = "Shop All Furniture | Furniture Haven";
    }
  }

  /* ---------------- Filtering pipeline ---------------- */
  function getFiltered() {
    let list = [...allProducts];

    if (specialFilter === "new") list = list.filter((p) => p.isNew);
    if (specialFilter === "best") list = list.filter((p) => p.isBestSeller);
    if (specialFilter === "sale") list = list.filter((p) => p.oldPrice);

    if (state.categories.length) list = list.filter((p) => state.categories.includes(p.category));
    if (state.search.trim()) {
      const q = state.search.trim().toLowerCase();
      list = list.filter((p) => p.name.toLowerCase().includes(q) || p.categoryName.toLowerCase().includes(q) || p.material.toLowerCase().includes(q));
    }
    list = list.filter((p) => p.price >= state.minPrice && p.price <= state.maxPrice);
    if (state.minRating > 0) list = list.filter((p) => p.rating >= state.minRating);
    if (state.inStockOnly) list = list.filter((p) => p.inStock);

    switch (state.sort) {
      case "price-asc": list.sort((a, b) => a.price - b.price); break;
      case "price-desc": list.sort((a, b) => b.price - a.price); break;
      case "rating": list.sort((a, b) => b.rating - a.rating); break;
      case "newest": list.sort((a, b) => b.isNew - a.isNew); break;
      case "name": list.sort((a, b) => a.name.localeCompare(b.name)); break;
      default: list.sort((a, b) => b.isBestSeller - a.isBestSeller);
    }
    return list;
  }

  /* ---------------- Render active filter chips ---------------- */
  function renderActiveChips() {
    const chips = [];
    state.categories.forEach((slug) => {
      const cat = FH.CATEGORIES.find((c) => c.slug === slug);
      chips.push(`<span class="filter-chip">${cat ? cat.name : slug} <button data-action="remove-cat" data-value="${slug}">✕</button></span>`);
    });
    if (state.search) chips.push(`<span class="filter-chip">"${state.search}" <button data-action="remove-search">✕</button></span>`);
    if (state.minRating > 0) chips.push(`<span class="filter-chip">${state.minRating}★ &amp; up <button data-action="remove-rating">✕</button></span>`);
    if (state.inStockOnly) chips.push(`<span class="filter-chip">In Stock <button data-action="remove-stock">✕</button></span>`);
    document.getElementById("activeFilters").innerHTML = chips.join("");
  }

  /* ---------------- Render grid + pagination ---------------- */
  function render() {
    updateHeading();
    const filtered = getFiltered();
    const grid = document.getElementById("productGrid");
    const emptyState = document.getElementById("emptyState");
    const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
    state.page = Math.min(state.page, totalPages);
    const start = (state.page - 1) * PER_PAGE;
    const pageItems = filtered.slice(start, start + PER_PAGE);

    document.getElementById("resultCount").textContent = `${filtered.length} product${filtered.length !== 1 ? "s" : ""}`;

    if (!pageItems.length) {
      grid.innerHTML = "";
      emptyState.style.display = "block";
    } else {
      emptyState.style.display = "none";
      grid.innerHTML = pageItems.map(productCardHTML).join("");
    }
    grid.classList.toggle("list-view", state.view === "list");

    renderActiveChips();
    renderPagination(totalPages);
  }

  function renderPagination(totalPages) {
    const pag = document.getElementById("pagination");
    if (totalPages <= 1) { pag.innerHTML = ""; return; }
    let html = "";
    for (let i = 1; i <= totalPages; i++) {
      html += `<button class="${i === state.page ? "active" : ""}" data-page="${i}">${i}</button>`;
    }
    pag.innerHTML = html;
  }

  /* ---------------- Event listeners ---------------- */
  categoryFiltersEl.addEventListener("change", (e) => {
    const checked = [...categoryFiltersEl.querySelectorAll("input:checked")].map((i) => i.value);
    state.categories = checked;
    state.page = 1;
    render();
  });

  document.getElementById("catalogSearch").value = state.search;
  document.getElementById("catalogSearch").addEventListener("input", (e) => {
    state.search = e.target.value;
    state.page = 1;
    render();
  });

  const minPriceInput = document.getElementById("minPrice");
  const maxPriceInput = document.getElementById("maxPrice");
  const priceSlider = document.getElementById("priceSlider");
  maxPriceInput.value = "";
  priceSlider.addEventListener("input", (e) => {
    state.maxPrice = Number(e.target.value);
    maxPriceInput.value = e.target.value;
    state.page = 1;
    render();
  });
  minPriceInput.addEventListener("change", (e) => { state.minPrice = Number(e.target.value) || 0; state.page = 1; render(); });
  maxPriceInput.addEventListener("change", (e) => { state.maxPrice = Number(e.target.value) || 3000; priceSlider.value = state.maxPrice; state.page = 1; render(); });

  document.getElementById("ratingFilters").addEventListener("change", (e) => {
    state.minRating = Number(e.target.value);
    state.page = 1;
    render();
  });

  document.getElementById("inStockOnly").addEventListener("change", (e) => {
    state.inStockOnly = e.target.checked;
    state.page = 1;
    render();
  });

  document.getElementById("sortSelect").addEventListener("change", (e) => {
    state.sort = e.target.value;
    render();
  });

  document.getElementById("gridViewBtn").addEventListener("click", () => {
    state.view = "grid";
    document.getElementById("gridViewBtn").classList.add("active");
    document.getElementById("listViewBtn").classList.remove("active");
    render();
  });
  document.getElementById("listViewBtn").addEventListener("click", () => {
    state.view = "list";
    document.getElementById("listViewBtn").classList.add("active");
    document.getElementById("gridViewBtn").classList.remove("active");
    render();
  });

  document.getElementById("clearFilters").addEventListener("click", resetFilters);
  document.getElementById("resetFromEmpty").addEventListener("click", resetFilters);
  function resetFilters() {
    state = { categories: [], search: "", minPrice: 0, maxPrice: 3000, minRating: 0, inStockOnly: false, sort: "default", view: state.view, page: 1 };
    document.getElementById("catalogSearch").value = "";
    minPriceInput.value = ""; maxPriceInput.value = ""; priceSlider.value = 3000;
    document.getElementById("inStockOnly").checked = false;
    document.querySelector('input[name="rating"][value="0"]').checked = true;
    categoryFiltersEl.querySelectorAll("input").forEach((i) => (i.checked = false));
    document.getElementById("sortSelect").value = "default";
    render();
  }

  document.getElementById("activeFilters").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const action = btn.dataset.action;
    if (action === "remove-cat") {
      state.categories = state.categories.filter((c) => c !== btn.dataset.value);
      categoryFiltersEl.querySelector(`input[value="${btn.dataset.value}"]`).checked = false;
    } else if (action === "remove-search") {
      state.search = ""; document.getElementById("catalogSearch").value = "";
    } else if (action === "remove-rating") {
      state.minRating = 0; document.querySelector('input[name="rating"][value="0"]').checked = true;
    } else if (action === "remove-stock") {
      state.inStockOnly = false; document.getElementById("inStockOnly").checked = false;
    }
    state.page = 1;
    render();
  });

  document.getElementById("pagination").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-page]");
    if (!btn) return;
    state.page = Number(btn.dataset.page);
    window.scrollTo({ top: 0, behavior: "smooth" });
    render();
  });

  /* ---------------- Mobile filter toggle ---------------- */
  const filterToggleMobile = document.getElementById("filterToggleMobile");
  function checkMobile() {
    filterToggleMobile.style.display = window.innerWidth <= 900 ? "flex" : "none";
  }
  checkMobile();
  window.addEventListener("resize", checkMobile);
  filterToggleMobile.addEventListener("click", () => {
    document.getElementById("filtersPanel").classList.toggle("open");
  });
  document.getElementById("applyFiltersMobile").addEventListener("click", () => {
    document.getElementById("filtersPanel").classList.remove("open");
  });

  render();
})();
