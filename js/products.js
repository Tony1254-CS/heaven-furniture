/* ==========================================================================
   Furniture Haven — Shared Product Card Component
   Used on: home, catalog, product detail (related), wishlist pages.
   ========================================================================== */

function productCardHTML(p) {
  const wished = DB.isWishlisted(p.id);
  const discountPct = p.oldPrice ? Math.round(100 - (p.price / p.oldPrice) * 100) : 0;
  return `
  <div class="p-card" data-id="${p.id}">
    <a href="item.html?id=${p.id}" class="p-thumb">
      <div class="p-badges">
        ${p.isNew ? '<span class="badge badge-new">New</span>' : ""}
        ${discountPct > 0 ? `<span class="badge badge-sale">-${discountPct}%</span>` : ""}
        ${p.isBestSeller ? '<span class="badge badge-best">Best Seller</span>' : ""}
        ${!p.inStock ? '<span class="badge badge-out">Out of Stock</span>' : ""}
      </div>
      <img src="${p.thumbnail}" alt="${p.name}" loading="lazy">
    </a>
    <div class="p-quick-actions">
      <button class="wishlist-btn ${wished ? "active" : ""}" data-id="${p.id}" aria-label="Toggle wishlist" title="Wishlist">${wished ? "♥" : "♡"}</button>
      <a href="item.html?id=${p.id}" aria-label="Quick view" title="View details">👁</a>
    </div>
    <div class="p-body">
      <span class="p-cat">${p.categoryName}</span>
      <a href="item.html?id=${p.id}"><h3 class="p-name">${p.name}</h3></a>
      <div class="p-rating"><span class="stars">${starString(p.rating)}</span> (${p.reviewCount})</div>
      <div class="p-price-row">
        <span class="p-price">${money(p.price)}</span>
        ${p.oldPrice ? `<span class="p-old-price">${money(p.oldPrice)}</span>` : ""}
      </div>
      <button class="btn btn-primary btn-sm btn-block p-add-btn add-cart-btn" data-id="${p.id}" ${!p.inStock ? "disabled" : ""}>
        ${p.inStock ? "Add to Cart" : "Out of Stock"}
      </button>
    </div>
  </div>`;
}

function skeletonCards(n = 8) {
  return Array.from({ length: n }, () => `<div class="p-card skel-card skeleton"></div>`).join("");
}

/* ------------------------------ Global click delegation ---------------------------- */
document.addEventListener("click", (e) => {
  const cartBtn = e.target.closest(".add-cart-btn");
  if (cartBtn && !cartBtn.disabled) {
    const id = cartBtn.dataset.id;
    DB.addToCart(id, 1);
    updateNavBadges();
    showToast("Added to cart", "success", "🛒");
  }

  const wishBtn = e.target.closest(".wishlist-btn");
  if (wishBtn) {
    const id = wishBtn.dataset.id;
    const list = DB.toggleWishlist(id);
    const nowActive = list.includes(Number(id));
    wishBtn.classList.toggle("active", nowActive);
    wishBtn.textContent = nowActive ? "♥" : "♡";
    updateNavBadges();
    showToast(nowActive ? "Added to wishlist" : "Removed from wishlist", "default", nowActive ? "♥" : "♡");
    if (document.body.getAttribute("data-page") === "wishlist") {
      if (typeof renderWishlistPage === "function") renderWishlistPage();
    }
  }
});

function updateNavBadges() {
  const cartCount = DB.getCartCount();
  const wishCount = DB.getWishlist().length;
  const icons = document.querySelectorAll(".icon-badge");
  if (icons.length >= 2) {
    icons[0].querySelector(".badge-count")?.remove();
    if (wishCount > 0) icons[0].insertAdjacentHTML("beforeend", `<span class="badge-count">${wishCount}</span>`);
    icons[1].querySelector(".badge-count")?.remove();
    if (cartCount > 0) icons[1].insertAdjacentHTML("beforeend", `<span class="badge-count">${cartCount}</span>`);
  }
}
