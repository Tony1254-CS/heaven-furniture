/* ==========================================================================
   Furniture Haven — Checkout Wizard
   ========================================================================== */

(function () {
  const cartItems = DB.getCartDetailed();
  const body = document.getElementById("checkoutBody");
  const session = DB.getSession();

  if (!cartItems.length) {
    document.getElementById("checkoutSteps").style.display = "none";
    body.innerHTML = `
      <div class="empty-state">
        <div class="icon">🛒</div>
        <h3>Your cart is empty</h3>
        <p>Add some furniture to your cart before checking out.</p>
        <a href="catalog.html" class="btn btn-primary">Browse Furniture</a>
      </div>`;
    return;
  }

  let step = 1;
  const orderData = {
    fullName: session ? session.name : "",
    email: session ? session.email : "",
    phone: "",
    address: "",
    city: "",
    zip: "",
    country: "United States",
    deliveryMethod: "standard",
    payment: "card"
  };

  const SHIPPING_OPTIONS = {
    standard: { label: "Standard Delivery (5-7 days)", cost: 49 },
    express: { label: "Express Delivery (2-3 days)", cost: 99 },
    white_glove: { label: "White Glove Delivery & Setup (7-10 days)", cost: 199 }
  };

  function calcTotals() {
    const subtotal = cartItems.reduce((sum, i) => sum + i.price * i.qty, 0);
    const shipping = subtotal > 1000 && orderData.deliveryMethod === "standard" ? 0 : SHIPPING_OPTIONS[orderData.deliveryMethod].cost;
    const tax = Math.round(subtotal * 0.08);
    const total = subtotal + shipping + tax;
    return { subtotal, shipping, tax, total };
  }

  function orderSummaryHTML() {
    const { subtotal, shipping, tax, total } = calcTotals();
    return `
      <div class="order-summary-box">
        <h3 class="mb-16">Order Summary</h3>
        ${cartItems.map((i) => `
          <div class="mini-cart-item">
            <img src="${i.thumbnail}" alt="${i.name}">
            <div><div class="name">${i.name}</div><div class="qty">Qty: ${i.qty}</div></div>
            <div class="price">${money(i.price * i.qty)}</div>
          </div>`).join("")}
        <div class="summary-row mt-16"><span>Subtotal</span><span>${money(subtotal)}</span></div>
        <div class="summary-row"><span>Shipping</span><span>${shipping === 0 ? "Free" : money(shipping)}</span></div>
        <div class="summary-row"><span>Tax</span><span>${money(tax)}</span></div>
        <div class="summary-row total"><span>Total</span><span>${money(total)}</span></div>
      </div>`;
  }

  function updateSteps() {
    document.querySelectorAll(".check-step").forEach((el) => {
      const s = Number(el.dataset.step);
      el.classList.toggle("active", s === step);
      el.classList.toggle("done", s < step);
    });
  }

  function renderStep1() {
    body.innerHTML = `
      <div class="checkout-layout">
        <div class="checkout-form-box">
          <h3>Customer Information</h3>
          <form id="infoForm">
            <div class="field"><label>Full Name</label><input type="text" id="fullName" value="${orderData.fullName}" required><span class="field-error">Please enter your full name.</span></div>
            <div class="field-row">
              <div class="field"><label>Email Address</label><input type="email" id="email" value="${orderData.email}" required><span class="field-error">Enter a valid email.</span></div>
              <div class="field"><label>Phone Number</label><input type="tel" id="phone" value="${orderData.phone}" required><span class="field-error">Enter a valid phone number.</span></div>
            </div>
            <div class="field"><label>Street Address</label><input type="text" id="address" value="${orderData.address}" required><span class="field-error">Please enter your address.</span></div>
            <div class="field-row">
              <div class="field"><label>City</label><input type="text" id="city" value="${orderData.city}" required><span class="field-error">Please enter your city.</span></div>
              <div class="field"><label>ZIP Code</label><input type="text" id="zip" value="${orderData.zip}" required><span class="field-error">Please enter a ZIP code.</span></div>
            </div>
            <div class="field">
              <label>Country</label>
              <select id="country">
                <option ${orderData.country === "United States" ? "selected" : ""}>United States</option>
                <option ${orderData.country === "Canada" ? "selected" : ""}>Canada</option>
                <option ${orderData.country === "United Kingdom" ? "selected" : ""}>United Kingdom</option>
                <option ${orderData.country === "Bangladesh" ? "selected" : ""}>Bangladesh</option>
                <option ${orderData.country === "Australia" ? "selected" : ""}>Australia</option>
              </select>
            </div>
            <button type="submit" class="btn btn-primary btn-block mt-16">Continue to Delivery →</button>
          </form>
        </div>
        ${orderSummaryHTML()}
      </div>`;

    document.getElementById("infoForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("fullName");
      const email = document.getElementById("email");
      const phone = document.getElementById("phone");
      const address = document.getElementById("address");
      const city = document.getElementById("city");
      const zip = document.getElementById("zip");
      let valid = true;
      valid = fhValidateField(name, name.value.trim().length >= 2, "Please enter your full name.") && valid;
      valid = fhValidateField(email, /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()), "Enter a valid email.") && valid;
      valid = fhValidateField(phone, phone.value.trim().length >= 7, "Enter a valid phone number.") && valid;
      valid = fhValidateField(address, address.value.trim().length >= 4, "Please enter your address.") && valid;
      valid = fhValidateField(city, city.value.trim().length >= 2, "Please enter your city.") && valid;
      valid = fhValidateField(zip, zip.value.trim().length >= 3, "Please enter a ZIP code.") && valid;
      if (!valid) return;

      orderData.fullName = name.value.trim();
      orderData.email = email.value.trim();
      orderData.phone = phone.value.trim();
      orderData.address = address.value.trim();
      orderData.city = city.value.trim();
      orderData.zip = zip.value.trim();
      orderData.country = document.getElementById("country").value;

      step = 2;
      updateSteps();
      renderStep2();
    });
  }

  function renderStep2() {
    body.innerHTML = `
      <div class="checkout-layout">
        <div class="checkout-form-box">
          <h3>Delivery Method</h3>
          <div class="payment-methods" id="deliveryOptions">
            ${Object.entries(SHIPPING_OPTIONS).map(([key, opt]) => `
              <label class="pay-option ${orderData.deliveryMethod === key ? "active" : ""}" data-key="${key}">
                <input type="radio" name="delivery" value="${key}" ${orderData.deliveryMethod === key ? "checked" : ""} style="width:16px;height:16px;">
                <div style="flex:1;">
                  <strong>${opt.label}</strong>
                  <div class="text-muted" style="font-size:0.82rem;">${opt.cost === 0 ? "Free" : money(opt.cost)}</div>
                </div>
              </label>`).join("")}
          </div>
          <div class="flex gap-12 mt-24">
            <button class="btn btn-outline" id="backToStep1">← Back</button>
            <button class="btn btn-primary" id="toStep3" style="flex:1;">Continue to Payment →</button>
          </div>
        </div>
        ${orderSummaryHTML()}
      </div>`;

    document.querySelectorAll('#deliveryOptions input[name="delivery"]').forEach((radio) => {
      radio.addEventListener("change", () => {
        orderData.deliveryMethod = radio.value;
        document.querySelectorAll(".pay-option").forEach((el) => el.classList.remove("active"));
        radio.closest(".pay-option").classList.add("active");
        // refresh summary total
        document.querySelector(".order-summary-box").outerHTML = orderSummaryHTML();
      });
    });
    document.getElementById("backToStep1").addEventListener("click", () => { step = 1; updateSteps(); renderStep1(); });
    document.getElementById("toStep3").addEventListener("click", () => { step = 3; updateSteps(); renderStep3(); });
  }

  function renderStep3() {
    body.innerHTML = `
      <div class="checkout-layout">
        <div class="checkout-form-box">
          <h3>Payment</h3>
          <div class="payment-methods">
            <label class="pay-option active" data-key="card">
              <input type="radio" name="payment" value="card" checked style="width:16px;height:16px;">
              <div>💳 Credit / Debit Card</div>
            </label>
            <label class="pay-option" data-key="paypal">
              <input type="radio" name="payment" value="paypal" style="width:16px;height:16px;">
              <div>🅿️ PayPal</div>
            </label>
            <label class="pay-option" data-key="cod">
              <input type="radio" name="payment" value="cod" style="width:16px;height:16px;">
              <div>💵 Cash on Delivery</div>
            </label>
          </div>
          <form id="paymentForm">
            <div id="cardFields">
              <div class="field"><label>Card Number</label><input type="text" placeholder="4242 4242 4242 4242" maxlength="19" id="cardNumber" required><span class="field-error">Enter a valid 16-digit card number.</span></div>
              <div class="field-row">
                <div class="field"><label>Expiry Date</label><input type="text" placeholder="MM/YY" maxlength="5" id="cardExpiry" required><span class="field-error">Enter a valid expiry date.</span></div>
                <div class="field"><label>CVV</label><input type="text" placeholder="123" maxlength="4" id="cardCvv" required><span class="field-error">Enter a valid CVV.</span></div>
              </div>
            </div>
            <div class="flex gap-12 mt-16">
              <button type="button" class="btn btn-outline" id="backToStep2">← Back</button>
              <button type="submit" class="btn btn-primary" style="flex:1;">Place Order — ${money(calcTotals().total)}</button>
            </div>
          </form>
        </div>
        ${orderSummaryHTML()}
      </div>`;

    document.querySelectorAll('.pay-option input[name="payment"]').forEach((radio) => {
      radio.addEventListener("change", () => {
        orderData.payment = radio.value;
        document.querySelectorAll(".pay-option").forEach((el) => el.classList.remove("active"));
        radio.closest(".pay-option").classList.add("active");
        document.getElementById("cardFields").style.display = radio.value === "card" ? "block" : "none";
      });
    });

    document.getElementById("backToStep2").addEventListener("click", () => { step = 2; updateSteps(); renderStep2(); });

    document.getElementById("paymentForm").addEventListener("submit", (e) => {
      e.preventDefault();
      if (orderData.payment === "card") {
        const num = document.getElementById("cardNumber");
        const exp = document.getElementById("cardExpiry");
        const cvv = document.getElementById("cardCvv");
        let valid = true;
        valid = fhValidateField(num, num.value.replace(/\s/g, "").length >= 15, "Enter a valid card number.") && valid;
        valid = fhValidateField(exp, /^\d{2}\/\d{2}$/.test(exp.value), "Use MM/YY format.") && valid;
        valid = fhValidateField(cvv, cvv.value.length >= 3, "Enter a valid CVV.") && valid;
        if (!valid) return;
      }
      placeOrder();
    });
  }

  function placeOrder() {
    const { subtotal, shipping, tax, total } = calcTotals();
    const order = DB.addOrder({
      customerName: orderData.fullName,
      customerEmail: orderData.email,
      items: cartItems.map((i) => ({ id: i.id, name: i.name, price: i.price, qty: i.qty, thumbnail: i.thumbnail })),
      subtotal, shipping, tax, total,
      deliveryMethod: SHIPPING_OPTIONS[orderData.deliveryMethod].label,
      payment: orderData.payment,
      address: `${orderData.address}, ${orderData.city}, ${orderData.zip}, ${orderData.country}`
    });
    DB.clearCart();
    updateNavBadges();
    renderConfirmation(order);
  }

  function renderConfirmation(order) {
    document.getElementById("checkoutSteps").style.display = "none";
    body.innerHTML = `
      <div class="confirm-box reveal visible">
        <div class="confirm-icon">✓</div>
        <h2 class="mb-8">Order Confirmed!</h2>
        <p class="text-muted mb-24">Thank you, ${order.customerName.split(" ")[0]}. Your order <strong>#${order.id}</strong> has been placed and a confirmation has been sent to ${order.customerEmail}.</p>
        <div class="dash-card" style="text-align:left;">
          <div class="summary-row"><span>Order ID</span><span>#${order.id}</span></div>
          <div class="summary-row"><span>Delivery</span><span>${order.deliveryMethod}</span></div>
          <div class="summary-row total"><span>Total Paid</span><span>${money(order.total)}</span></div>
        </div>
        <div class="flex gap-12 mt-24" style="justify-content:center;">
          <a href="index.html" class="btn btn-outline">Continue Shopping</a>
          <a href="dashboard.html" class="btn btn-primary">View My Orders</a>
        </div>
      </div>`;
  }

  updateSteps();
  renderStep1();
})();
