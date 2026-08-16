/* ==========================================================================
   Furniture Haven — Product Detail Page Logic
   ========================================================================== */

(function () {
  const params = new URLSearchParams(window.location.search);
  const id = Number(params.get("id"));
  const product = DB.getProduct(id);
  const layout = document.getElementById("pdLayout");

  if (!product) {
    layout.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1;">
        <div class="icon">🪑</div>
        <h3>Product not found</h3>
        <p>This item may have been removed or the link is incorrect.</p>
        <a href="catalog.html" class="btn btn-primary">Back to Shop</a>
      </div>`;
    return;
  }

  document.getElementById("pageTitle").textContent = `${product.name} | Furniture Haven`;
  document.getElementById("pageDesc").setAttribute("content", product.description.slice(0, 150));
  document.getElementById("breadcrumb").innerHTML = `
    <a href="index.html">Home</a><span class="sep">/</span>
    <a href="catalog.html?category=${product.category}">${product.categoryName}</a><span class="sep">/</span>
    <span class="current">${product.name}</span>`;

  let qty = 1;
  const wished = DB.isWishlisted(product.id);
  const discountPct = product.oldPrice ? Math.round(100 - (product.price / product.oldPrice) * 100) : 0;

  layout.innerHTML = `
    <div class="pd-gallery">
      <div class="pd-gallery-main">
        <img src="${product.images[0]}" alt="${product.name}" id="mainImage">
      </div>
      <div class="pd-thumbs">
        ${product.images.map((img, i) => `<img src="${img}" class="${i === 0 ? "active" : ""}" data-src="${img}" alt="${product.name} view ${i + 1}">`).join("")}
      </div>
    </div>
    <div class="pd-info">
      <span class="p-cat">${product.categoryName}</span>
      <h1>${product.name}</h1>
      <div class="pd-rating-row">
        <span class="stars" style="color:var(--color-star);">${starString(product.rating)}</span>
        <span>${product.rating} (${product.reviewCount} reviews)</span>
      </div>
      <div class="pd-price-row">
        <span class="pd-price">${money(product.price)}</span>
        ${product.oldPrice ? `<span class="pd-old-price">${money(product.oldPrice)}</span><span class="badge badge-sale">-${discountPct}%</span>` : ""}
      </div>
      <p class="pd-desc">${product.description}</p>
      <div class="pd-stock ${product.inStock ? "in" : "out"}">
        ${product.inStock ? `✓ In Stock (${product.stock} available)` : "✕ Out of Stock"}
      </div>
      <div class="pd-colors">
        ${product.colors.map((c, i) => `<span class="pd-color-swatch ${i === 0 ? "active" : ""}" style="background:${c};" data-color="${c}"></span>`).join("")}
      </div>
      <div class="pd-qty-row">
        <div class="qty-selector">
          <button id="qtyMinus" aria-label="Decrease quantity">−</button>
          <span id="qtyValue">1</span>
          <button id="qtyPlus" aria-label="Increase quantity">+</button>
        </div>
        <span class="text-muted" id="stockNote"></span>
      </div>
      <div class="pd-actions">
        <button class="btn btn-primary" id="pdAddCart" ${!product.inStock ? "disabled" : ""}>${product.inStock ? "Add to Cart" : "Out of Stock"}</button>
        <button class="btn-icon wishlist-btn ${wished ? "active" : ""}" data-id="${product.id}" id="pdWishBtn" style="width:52px;height:52px;font-size:1.2rem;">${wished ? "♥" : "♡"}</button>
      </div>
      <h4 class="mb-8">Key Features</h4>
      <ul class="pd-features">
        ${product.features.map((f) => `<li>${f}</li>`).join("")}
      </ul>
    </div>
  `;

  // gallery thumb switch
  document.querySelectorAll(".pd-thumbs img").forEach((thumb) => {
    thumb.addEventListener("click", () => {
      document.getElementById("mainImage").src = thumb.dataset.src;
      document.querySelectorAll(".pd-thumbs img").forEach((t) => t.classList.remove("active"));
      thumb.classList.add("active");
    });
  });

  // color swatches
  document.querySelectorAll(".pd-color-swatch").forEach((sw) => {
    sw.addEventListener("click", () => {
      document.querySelectorAll(".pd-color-swatch").forEach((s) => s.classList.remove("active"));
      sw.classList.add("active");
    });
  });

  // quantity selector
  const qtyValueEl = document.getElementById("qtyValue");
  document.getElementById("qtyMinus").addEventListener("click", () => {
    qty = Math.max(1, qty - 1);
    qtyValueEl.textContent = qty;
  });
  document.getElementById("qtyPlus").addEventListener("click", () => {
    qty = Math.min(product.stock || 99, qty + 1);
    qtyValueEl.textContent = qty;
  });

  document.getElementById("pdAddCart").addEventListener("click", () => {
    DB.addToCart(product.id, qty);
    updateNavBadges();
    showToast(`Added ${qty} × ${product.name} to cart`, "success", "🛒");
  });

  // wishlist button sync (global delegation in products.js also handles toast/toggle)
  document.getElementById("pdWishBtn").addEventListener("click", () => {
    setTimeout(() => {
      const nowWished = DB.isWishlisted(product.id);
      document.getElementById("pdWishBtn").classList.toggle("active", nowWished);
      document.getElementById("pdWishBtn").textContent = nowWished ? "♥" : "♡";
    }, 0);
  });

  /* ---------------- Tabs ---------------- */
  document.getElementById("tab-desc").innerHTML = `<p class="pd-desc" style="max-width:720px;">${product.description}</p>`;
  document.getElementById("tab-specs").innerHTML = `
    <table style="width:100%;max-width:600px;border-collapse:collapse;">
      <tbody>
        <tr><td style="padding:12px 0;border-bottom:1px solid var(--color-accent);font-weight:600;width:200px;">Category</td><td style="padding:12px 0;border-bottom:1px solid var(--color-accent);">${product.categoryName}</td></tr>
        <tr><td style="padding:12px 0;border-bottom:1px solid var(--color-accent);font-weight:600;">Material</td><td style="padding:12px 0;border-bottom:1px solid var(--color-accent);">${product.material}</td></tr>
        <tr><td style="padding:12px 0;border-bottom:1px solid var(--color-accent);font-weight:600;">Availability</td><td style="padding:12px 0;border-bottom:1px solid var(--color-accent);">${product.inStock ? "In Stock" : "Out of Stock"}</td></tr>
        <tr><td style="padding:12px 0;border-bottom:1px solid var(--color-accent);font-weight:600;">Warranty</td><td style="padding:12px 0;border-bottom:1px solid var(--color-accent);">1-Year Manufacturer Warranty</td></tr>
        <tr><td style="padding:12px 0;font-weight:600;">SKU</td><td style="padding:12px 0;">FH-${String(product.id).padStart(5, "0")}</td></tr>
      </tbody>
    </table>`;

  const reviews = FH.generateReviews(product.id, Math.min(6, Math.max(2, Math.floor(product.reviewCount / 40))));
  document.getElementById("tab-reviews").innerHTML = `
    <div class="mb-24">
      <span style="font-size:2.4rem;font-weight:700;">${product.rating}</span>
      <span class="stars" style="color:var(--color-star);margin-left:8px;">${starString(product.rating)}</span>
      <div class="text-muted">${product.reviewCount} reviews</div>
    </div>
    ${reviews.map((r) => `
      <div class="review-item">
        <div class="review-avatar">${r.name.charAt(0)}</div>
        <div style="flex:1;">
          <div class="review-head">
            <strong>${r.name}</strong>
            <span class="review-date">${r.date}</span>
          </div>
          <div class="review-stars">${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}</div>
          <p class="text-muted mt-8">${r.text}</p>
        </div>
      </div>
    `).join("")}
  `;

  document.querySelectorAll(".pd-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".pd-tab").forEach((t) => t.classList.remove("active"));
      document.querySelectorAll(".pd-tab-content").forEach((c) => c.classList.remove("active"));
      tab.classList.add("active");
      document.getElementById(`tab-${tab.dataset.tab}`).classList.add("active");
    });
  });

  /* ---------------- Related products ---------------- */
  const related = DB.getProducts().filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4);
  document.getElementById("relatedGrid").innerHTML = related.map(productCardHTML).join("");
})();
