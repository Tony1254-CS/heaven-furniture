/* ==========================================================================
   Furniture Haven — Cart Page Logic
   ========================================================================== */

const SHIPPING_FLAT = 49;
const TAX_RATE = 0.08;
let appliedPromo = null;

function renderCartPage() {
  const items = DB.getCartDetailed();
  const container = document.getElementById("cartContent");

  if (!items.length) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="icon">🛒</div>
        <h3>Your cart is empty</h3>
        <p>Looks like you haven't added anything yet. Start exploring our collection.</p>
        <a href="catalog.html" class="btn btn-primary">Browse Furniture</a>
      </div>`;
    return;
  }

  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const discount = appliedPromo ? Math.round(subtotal * appliedPromo.pct) : 0;
  const shipping = subtotal > 1000 ? 0 : SHIPPING_FLAT;
  const tax = Math.round((subtotal - discount) * TAX_RATE);
  const total = subtotal - discount + shipping + tax;

  container.innerHTML = `
    <div class="cart-layout">
      <div>
        <div class="flex-between mb-16">
          <span class="text-muted">${items.length} item${items.length > 1 ? "s" : ""} in cart</span>
          <button class="btn-sm" id="clearCartBtn" style="color:var(--color-danger);font-weight:600;">Clear Cart</button>
        </div>
        <div id="cartItemsList">
          ${items.map((item) => `
            <div class="cart-item" data-id="${item.id}">
              <a href="item.html?id=${item.id}"><img src="${item.thumbnail}" alt="${item.name}"></a>
              <div>
                <a href="item.html?id=${item.id}"><div class="cart-item-name">${item.name}</div></a>
                <div class="cart-item-cat">${item.categoryName}</div>
              </div>
              <div class="qty-selector cart-item-qty">
                <button class="cart-qty-minus" data-id="${item.id}" aria-label="Decrease">−</button>
                <span>${item.qty}</span>
                <button class="cart-qty-plus" data-id="${item.id}" aria-label="Increase">+</button>
              </div>
              <div class="cart-item-price">${money(item.price * item.qty)}</div>
              <button class="cart-remove" data-id="${item.id}" aria-label="Remove item">🗑</button>
            </div>
          `).join("")}
        </div>
        <a href="catalog.html" class="btn btn-outline mt-24">← Continue Shopping</a>
      </div>

      <div class="cart-summary">
        <h3 class="mb-16">Order Summary</h3>
        <div class="promo-row">
          <input type="text" id="promoInput" placeholder="Promo code (try FH10)">
          <button class="btn btn-sm btn-outline" id="applyPromoBtn">Apply</button>
        </div>
        <div class="summary-row"><span>Subtotal</span><span>${money(subtotal)}</span></div>
        ${discount > 0 ? `<div class="summary-row" style="color:var(--color-success);"><span>Discount</span><span>-${money(discount)}</span></div>` : ""}
        <div class="summary-row"><span>Shipping</span><span>${shipping === 0 ? "Free" : money(shipping)}</span></div>
        <div class="summary-row"><span>Estimated Tax</span><span>${money(tax)}</span></div>
        <div class="summary-row total"><span>Total</span><span>${money(total)}</span></div>
        <a href="checkout.html" class="btn btn-primary btn-block mt-16">Proceed to Checkout</a>
      </div>
    </div>
  `;

  document.getElementById("clearCartBtn").addEventListener("click", () => {
    DB.clearCart();
    updateNavBadges();
    showToast("Cart cleared", "default", "🗑");
    renderCartPage();
  });

  document.getElementById("applyPromoBtn").addEventListener("click", () => {
    const code = document.getElementById("promoInput").value.trim().toUpperCase();
    if (code === "FH10") {
      appliedPromo = { code, pct: 0.10 };
      showToast("Promo code applied — 10% off!", "success", "🏷");
    } else if (code) {
      showToast("Invalid promo code", "error");
      appliedPromo = null;
    }
    renderCartPage();
  });

  document.querySelectorAll(".cart-qty-minus").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.id;
      const current = DB.getCart().find((c) => c.productId === Number(id));
      if (current && current.qty > 1) DB.updateCartQty(id, current.qty - 1);
      else DB.removeFromCart(id);
      updateNavBadges();
      renderCartPage();
    });
  });
  document.querySelectorAll(".cart-qty-plus").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.id;
      const current = DB.getCart().find((c) => c.productId === Number(id));
      const product = DB.getProduct(id);
      const max = product ? product.stock : 99;
      if (current && current.qty < max) DB.updateCartQty(id, current.qty + 1);
      else showToast("No more stock available", "error");
      updateNavBadges();
      renderCartPage();
    });
  });
  document.querySelectorAll(".cart-remove").forEach((btn) => {
    btn.addEventListener("click", () => {
      DB.removeFromCart(btn.dataset.id);
      updateNavBadges();
      showToast("Item removed from cart", "default", "🗑");
      renderCartPage();
    });
  });
}

document.addEventListener("DOMContentLoaded", renderCartPage);
