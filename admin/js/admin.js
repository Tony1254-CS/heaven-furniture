/* ==========================================================================
   Furniture Haven — Admin Panel Core
   Sidebar rendering, auth guard, shared canvas chart drawing helpers.
   ========================================================================== */

function requireAdminAuth() {
  if (!DB.getAdminSession()) {
    window.location.href = "login.html";
    return false;
  }
  return true;
}

function adminLogout() {
  DB.clearAdminSession();
  window.location.href = "login.html";
}

function renderAdminSidebar(active) {
  const el = document.getElementById("adminSidebar");
  if (!el) return;
  const items = [
    { key: "dashboard", label: "Dashboard", icon: "📊", href: "dashboard.html" },
    { key: "products", label: "Products", icon: "🪑", href: "products.html" },
    { key: "orders", label: "Orders", icon: "📦", href: "orders.html" },
    { key: "customers", label: "Customers", icon: "👥", href: "customers.html" },
    { key: "analytics", label: "Analytics", icon: "📈", href: "analytics.html" },
    { key: "settings", label: "Settings", icon: "⚙️", href: "settings.html" }
  ];
  el.innerHTML = `
    <a href="dashboard.html" class="admin-logo">Furniture<span>Haven</span> <span style="font-size:0.7rem;color:rgba(255,255,255,0.4);display:block;font-weight:400;">Admin Panel</span></a>
    <nav class="admin-nav">
      ${items.map((i) => `<a href="${i.href}" class="${active === i.key ? "active" : ""}">${i.icon} ${i.label}</a>`).join("")}
    </nav>
    <div class="admin-sidebar-footer">
      <a href="../index.html">🏬 View Store</a>
      <a href="#" id="adminLogoutBtn">🚪 Log Out</a>
    </div>
  `;
  document.getElementById("adminLogoutBtn").addEventListener("click", (e) => { e.preventDefault(); adminLogout(); });
}

function renderAdminTopbar(title) {
  const el = document.getElementById("adminTopbar");
  if (!el) return;
  const admin = DB.getAdminSession();
  el.innerHTML = `
    <div class="flex gap-12" style="align-items:center;">
      <button class="btn-icon admin-menu-toggle" id="adminMenuToggle" style="display:none;">☰</button>
      <h1>${title}</h1>
    </div>
    <div class="admin-topbar-actions">
      <span class="text-muted" style="font-size:0.85rem;">${new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</span>
      <div class="admin-avatar">${admin && admin.name ? admin.name.charAt(0) : "A"}</div>
    </div>
  `;
  const toggle = document.getElementById("adminMenuToggle");
  const sidebar = document.getElementById("adminSidebar");
  if (toggle && sidebar) toggle.addEventListener("click", () => sidebar.classList.toggle("open"));
}

/* ==========================================================================
   Lightweight Canvas Charts (no external libraries)
   ========================================================================== */
function drawBarChart(canvasId, labels, values, color = "#8B5E3C") {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  const w = rect.width, h = rect.height;
  ctx.clearRect(0, 0, w, h);

  const padding = { top: 20, right: 10, bottom: 30, left: 40 };
  const chartW = w - padding.left - padding.right;
  const chartH = h - padding.top - padding.bottom;
  const maxVal = Math.max(...values, 1) * 1.15;

  // gridlines
  ctx.strokeStyle = "#EDE7DD";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = padding.top + (chartH / 4) * i;
    ctx.beginPath(); ctx.moveTo(padding.left, y); ctx.lineTo(w - padding.right, y); ctx.stroke();
    ctx.fillStyle = "#a8a29a"; ctx.font = "10px Poppins, sans-serif"; ctx.textAlign = "right";
    ctx.fillText(Math.round(maxVal - (maxVal / 4) * i), padding.left - 8, y + 3);
  }

  // bars
  const barSlot = chartW / values.length;
  const barW = barSlot * 0.5;
  values.forEach((val, i) => {
    const barH = (val / maxVal) * chartH;
    const x = padding.left + i * barSlot + (barSlot - barW) / 2;
    const y = padding.top + chartH - barH;
    const grad = ctx.createLinearGradient(0, y, 0, padding.top + chartH);
    grad.addColorStop(0, color);
    grad.addColorStop(1, "#D9C2A7");
    ctx.fillStyle = grad;
    roundRectPath(ctx, x, y, barW, barH, 4);
    ctx.fill();

    ctx.fillStyle = "#8a8a8a"; ctx.font = "10px Poppins, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(labels[i], x + barW / 2, h - 10);
  });
}

function drawLineChart(canvasId, labels, values, color = "#8B5E3C") {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  const w = rect.width, h = rect.height;
  ctx.clearRect(0, 0, w, h);

  const padding = { top: 20, right: 16, bottom: 30, left: 40 };
  const chartW = w - padding.left - padding.right;
  const chartH = h - padding.top - padding.bottom;
  const maxVal = Math.max(...values, 1) * 1.2;
  const minVal = 0;

  ctx.strokeStyle = "#EDE7DD"; ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = padding.top + (chartH / 4) * i;
    ctx.beginPath(); ctx.moveTo(padding.left, y); ctx.lineTo(w - padding.right, y); ctx.stroke();
    ctx.fillStyle = "#a8a29a"; ctx.font = "10px Poppins, sans-serif"; ctx.textAlign = "right";
    ctx.fillText(Math.round(maxVal - (maxVal / 4) * i), padding.left - 8, y + 3);
  }

  const stepX = chartW / (values.length - 1 || 1);
  const points = values.map((val, i) => ({
    x: padding.left + i * stepX,
    y: padding.top + chartH - ((val - minVal) / (maxVal - minVal)) * chartH
  }));

  // filled area
  ctx.beginPath();
  ctx.moveTo(points[0].x, padding.top + chartH);
  points.forEach((p) => ctx.lineTo(p.x, p.y));
  ctx.lineTo(points[points.length - 1].x, padding.top + chartH);
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, padding.top, 0, padding.top + chartH);
  grad.addColorStop(0, "rgba(139,94,60,0.25)");
  grad.addColorStop(1, "rgba(139,94,60,0)");
  ctx.fillStyle = grad;
  ctx.fill();

  // line
  ctx.beginPath();
  points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.lineJoin = "round"; ctx.stroke();

  // dots
  points.forEach((p) => {
    ctx.beginPath(); ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = "#fff"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = color; ctx.stroke();
  });

  // x labels (sparse if many)
  const skip = Math.ceil(labels.length / 8);
  ctx.fillStyle = "#8a8a8a"; ctx.font = "10px Poppins, sans-serif"; ctx.textAlign = "center";
  labels.forEach((lbl, i) => {
    if (i % skip === 0) ctx.fillText(lbl, points[i].x, h - 10);
  });
}

function drawDonutChart(canvasId, labels, values, colors) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  const w = rect.width, h = rect.height;
  ctx.clearRect(0, 0, w, h);

  const total = values.reduce((a, b) => a + b, 0) || 1;
  const cx = w / 2, cy = h / 2, radius = Math.min(w, h) / 2 - 10, thickness = radius * 0.38;
  let startAngle = -Math.PI / 2;

  values.forEach((val, i) => {
    const angle = (val / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, startAngle, startAngle + angle);
    ctx.arc(cx, cy, radius - thickness, startAngle + angle, startAngle, true);
    ctx.closePath();
    ctx.fillStyle = colors[i % colors.length];
    ctx.fill();
    startAngle += angle;
  });

  ctx.fillStyle = "#2C2C2C";
  ctx.font = "700 18px Montserrat, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(total.toLocaleString(), cx, cy + 6);
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
