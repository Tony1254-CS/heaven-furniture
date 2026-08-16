/* ==========================================================================
   Furniture Haven — User Dashboard Logic
   ========================================================================== */

(function () {
  if (!requireAuth()) return;
  const session = DB.getSession();
  const user = DB.getUsers().find((u) => u.id === session.id) || session;

  document.getElementById("dashUserName").textContent = user.name;
  document.getElementById("dashUserEmail").textContent = user.email;
  document.getElementById("dashAvatarInitial").textContent = user.name.charAt(0).toUpperCase();
  document.getElementById("profName").value = user.name;
  document.getElementById("profEmail").value = user.email;
  document.getElementById("profPhone").value = user.phone || "";

  /* ---------------- Panel navigation ---------------- */
  document.querySelectorAll(".dash-nav a[data-panel]").forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      document.querySelectorAll(".dash-nav a").forEach((l) => l.classList.remove("active"));
      link.classList.add("active");
      document.querySelectorAll(".dash-panel").forEach((p) => p.classList.remove("active"));
      document.getElementById(`panel-${link.dataset.panel}`).classList.add("active");
    });
  });
  document.getElementById("logoutLink").addEventListener("click", (e) => {
    e.preventDefault();
    fhLogout();
  });

  /* ---------------- Profile form ---------------- */
  document.getElementById("profileForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const users = DB.getUsers();
    const idx = users.findIndex((u) => u.id === user.id);
    if (idx > -1) {
      users[idx].name = document.getElementById("profName").value.trim();
      users[idx].phone = document.getElementById("profPhone").value.trim();
      DB.saveUsers(users);
      DB.setSession({ id: users[idx].id, name: users[idx].name, email: users[idx].email });
      document.getElementById("dashUserName").textContent = users[idx].name;
      document.getElementById("dashAvatarInitial").textContent = users[idx].name.charAt(0).toUpperCase();
    }
    showToast("Profile updated successfully", "success");
  });

  /* ---------------- Orders ---------------- */
  function renderOrders() {
    const orders = DB.getOrdersByEmail(user.email);
    const list = document.getElementById("ordersList");
    if (!orders.length) {
      list.innerHTML = `<div class="empty-state"><div class="icon">📦</div><h3>No orders yet</h3><p>Your placed orders will show up here.</p><a href="catalog.html" class="btn btn-primary">Start Shopping</a></div>`;
      return;
    }
    list.innerHTML = orders.map((o) => `
      <div class="order-row">
        <div>
          <strong>#${o.id}</strong>
          <div class="text-muted" style="font-size:0.82rem;">${new Date(o.date).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })} · ${o.items.length} item${o.items.length > 1 ? "s" : ""}</div>
        </div>
        <span class="order-status status-${o.status.toLowerCase()}">${o.status}</span>
        <strong>${money(o.total || o.items.reduce((s, i) => s + i.price * i.qty, 0))}</strong>
      </div>
    `).join("");
  }
  renderOrders();

  /* ---------------- Wishlist ---------------- */
  function renderDashWishlist() {
    const items = DB.getWishlistDetailed();
    const grid = document.getElementById("dashWishlistGrid");
    grid.innerHTML = items.length
      ? items.map(productCardHTML).join("")
      : `<div class="empty-state" style="grid-column:1/-1;"><div class="icon">♡</div><h3>No saved items</h3><p>Items you wishlist will appear here.</p></div>`;
  }
  renderDashWishlist();
  window.renderWishlistPage = renderDashWishlist; // reused by global wishlist toggle delegation

  /* ---------------- Addresses ---------------- */
  function renderAddresses() {
    const users = DB.getUsers();
    const current = users.find((u) => u.id === user.id) || { addresses: [] };
    const addresses = current.addresses || [];
    const list = document.getElementById("addressesList");
    list.innerHTML = addresses.length
      ? addresses.map((a, i) => `
        <div class="address-card">
          <div class="flex-between">
            <strong>${a.label}</strong>
            <button class="btn-sm" data-idx="${i}" style="color:var(--color-danger);" onclick="removeAddress(${i})">Remove</button>
          </div>
          <p class="text-muted mt-8">${a.street}, ${a.city}, ${a.zip}</p>
        </div>`).join("")
      : `<p class="text-muted">No saved addresses yet.</p>`;
  }
  renderAddresses();

  window.removeAddress = function (idx) {
    const users = DB.getUsers();
    const uIdx = users.findIndex((u) => u.id === user.id);
    if (uIdx > -1) {
      users[uIdx].addresses.splice(idx, 1);
      DB.saveUsers(users);
      renderAddresses();
      showToast("Address removed", "default");
    }
  };

  document.getElementById("addAddressBtn").addEventListener("click", () => openModal("addressModal"));
  document.getElementById("addressForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const users = DB.getUsers();
    const uIdx = users.findIndex((u) => u.id === user.id);
    if (uIdx > -1) {
      if (!users[uIdx].addresses) users[uIdx].addresses = [];
      users[uIdx].addresses.push({
        label: document.getElementById("addrLabel").value.trim(),
        street: document.getElementById("addrStreet").value.trim(),
        city: document.getElementById("addrCity").value.trim(),
        zip: document.getElementById("addrZip").value.trim()
      });
      DB.saveUsers(users);
      renderAddresses();
      closeModal("addressModal");
      e.target.reset();
      showToast("Address saved", "success");
    }
  });
})();
