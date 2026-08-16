/* ==========================================================================
   Furniture Haven — Admin: Order Management
   ========================================================================== */

(function () {
  if (!requireAdminAuth()) return;
  renderAdminSidebar("orders");
  renderAdminTopbar("Manage Orders");

  const PER_PAGE = 10;
  let state = { search: "", status: "", page: 1 };

  function getFiltered() {
    let list = DB.getOrders();
    if (state.status) list = list.filter((o) => o.status === state.status);
    if (state.search.trim()) {
      const q = state.search.trim().toLowerCase();
      list = list.filter((o) => o.id.toLowerCase().includes(q) || o.customerName.toLowerCase().includes(q));
    }
    return list;
  }

  function render() {
    const filtered = getFiltered();
    const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
    state.page = Math.min(state.page, totalPages);
    const start = (state.page - 1) * PER_PAGE;
    const pageItems = filtered.slice(start, start + PER_PAGE);

    document.getElementById("ordersBody").innerHTML = pageItems.length ? pageItems.map((o) => `
      <tr>
        <td><strong>#${o.id}</strong></td>
        <td>${o.customerName}</td>
        <td>${new Date(o.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</td>
        <td>${o.items.length}</td>
        <td>${money(o.total || o.items.reduce((s, i) => s + i.price * i.qty, 0))}</td>
        <td>
          <select class="status-select status-${o.status.toLowerCase()}" data-id="${o.id}">
            <option ${o.status === "Pending" ? "selected" : ""}>Pending</option>
            <option ${o.status === "Processing" ? "selected" : ""}>Processing</option>
            <option ${o.status === "Delivered" ? "selected" : ""}>Delivered</option>
          </select>
        </td>
        <td><div class="table-actions"><button title="View details" data-view="${o.id}">👁</button></div></td>
      </tr>`).join("") : `<tr><td colspan="7" class="text-center text-muted" style="padding:40px;">No orders found.</td></tr>`;

    renderPagination(totalPages);
  }

  function renderPagination(totalPages) {
    const pag = document.getElementById("orderPagination");
    if (totalPages <= 1) { pag.innerHTML = ""; return; }
    let html = "";
    for (let i = 1; i <= totalPages; i++) html += `<button class="${i === state.page ? "active" : ""}" data-page="${i}">${i}</button>`;
    pag.innerHTML = html;
  }

  document.getElementById("orderSearch").addEventListener("input", (e) => { state.search = e.target.value; state.page = 1; render(); });
  document.getElementById("orderStatusFilter").addEventListener("change", (e) => { state.status = e.target.value; state.page = 1; render(); });
  document.getElementById("orderPagination").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-page]");
    if (btn) { state.page = Number(btn.dataset.page); render(); }
  });

  document.getElementById("ordersBody").addEventListener("change", (e) => {
    if (e.target.matches(".status-select")) {
      const id = e.target.dataset.id;
      DB.updateOrderStatus(id, e.target.value);
      e.target.className = "status-select status-" + e.target.value.toLowerCase();
      showToast(`Order #${id} marked as ${e.target.value}`, "success");
    }
  });

  document.getElementById("ordersBody").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-view]");
    if (!btn) return;
    const order = DB.getOrders().find((o) => o.id === btn.dataset.view);
    if (!order) return;
    document.getElementById("orderModalBody").innerHTML = `
      <div class="summary-row"><span>Order ID</span><span>#${order.id}</span></div>
      <div class="summary-row"><span>Customer</span><span>${order.customerName}</span></div>
      <div class="summary-row"><span>Email</span><span>${order.customerEmail}</span></div>
      <div class="summary-row"><span>Date</span><span>${new Date(order.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span></div>
      <div class="summary-row"><span>Delivery Address</span><span style="text-align:right;max-width:260px;">${order.address}</span></div>
      <hr style="border:none;border-top:1px solid var(--color-accent);margin:14px 0;">
      ${order.items.map((i) => `
        <div class="mini-cart-item">
          <img src="${i.thumbnail}" alt="${i.name}">
          <div><div class="name">${i.name}</div><div class="qty">Qty: ${i.qty}</div></div>
          <div class="price">${money(i.price * i.qty)}</div>
        </div>`).join("")}
      <div class="summary-row total mt-16"><span>Total</span><span>${money(order.total || order.items.reduce((s, i) => s + i.price * i.qty, 0))}</span></div>
    `;
    openModal("orderModal");
  });

  render();
})();
