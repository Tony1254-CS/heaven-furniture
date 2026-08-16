/* ==========================================================================
   Furniture Haven — Admin: Analytics
   ========================================================================== */

(function () {
  if (!requireAdminAuth()) return;
  renderAdminSidebar("analytics");
  renderAdminTopbar("Sales Analytics");

  const products = DB.getProducts();
  const orders = DB.getOrders();

  const totalRevenue = orders.reduce((s, o) => s + (o.total || o.items.reduce((x, i) => x + i.price * i.qty, 0)), 0);
  const avgOrderValue = orders.length ? Math.round(totalRevenue / orders.length) : 0;
  const avgRating = (products.reduce((s, p) => s + p.rating, 0) / products.length).toFixed(1);
  const conversionProxy = Math.min(99, Math.round((orders.length / (orders.length + 40)) * 100));

  document.getElementById("analyticsStats").innerHTML = `
    <div class="stat-card"><div class="stat-icon green">💰</div><div><div class="stat-value">${money(totalRevenue)}</div><div class="stat-label">Total Revenue</div></div></div>
    <div class="stat-card"><div class="stat-icon blue">🧾</div><div><div class="stat-value">${money(avgOrderValue)}</div><div class="stat-label">Avg. Order Value</div></div></div>
    <div class="stat-card"><div class="stat-icon orange">⭐</div><div><div class="stat-value">${avgRating}</div><div class="stat-label">Avg. Product Rating</div></div></div>
    <div class="stat-card"><div class="stat-icon purple">📈</div><div><div class="stat-value">${conversionProxy}%</div><div class="stat-label">Est. Conversion Rate</div></div></div>
  `;

  // Monthly revenue trend (last 6 months, derived from order dates)
  const months = [];
  const monthRevenue = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    months.push(d.toLocaleDateString("en-US", { month: "short" }));
    const total = orders
      .filter((o) => {
        const od = new Date(o.date);
        return od.getMonth() === d.getMonth() && od.getFullYear() === d.getFullYear();
      })
      .reduce((s, o) => s + (o.total || o.items.reduce((x, i) => x + i.price * i.qty, 0)), 0);
    monthRevenue.push(total);
  }
  drawLineChart("monthlyRevenueChart", months, monthRevenue);

  // Orders by category (count product occurrences across order items)
  const catCounts = {};
  FH.CATEGORIES.forEach((c) => (catCounts[c.slug] = 0));
  const catRevenue = {};
  FH.CATEGORIES.forEach((c) => (catRevenue[c.slug] = 0));
  orders.forEach((o) => {
    o.items.forEach((item) => {
      const product = products.find((p) => p.id === item.id);
      if (product) {
        catCounts[product.category] += item.qty;
        catRevenue[product.category] += item.qty * item.price;
      }
    });
  });
  const catLabels = FH.CATEGORIES.map((c) => c.name.replace(" Furniture", ""));
  drawBarChart("categoryBarChart", catLabels, FH.CATEGORIES.map((c) => catCounts[c.slug]));

  const donutColors = ["#8B5E3C", "#D9A441", "#4C7A5E", "#B5493C", "#3B6EA8", "#8A6FBF", "#C77B4E", "#5B8A72", "#A9A29A", "#6E4A2E"];
  drawDonutChart("categoryDonut", catLabels, FH.CATEGORIES.map((c) => catRevenue[c.slug]), donutColors);
  document.getElementById("categoryLegend").innerHTML = FH.CATEGORIES.map((c, i) => `
    <div class="legend-item"><span class="legend-dot" style="background:${donutColors[i]};"></span>${c.name}</div>
  `).join("");

  // Rating distribution
  const ratingBuckets = [0, 0, 0, 0, 0]; // 1-2,2-3,3-4,4-5,5
  products.forEach((p) => {
    const idx = Math.min(4, Math.floor(p.rating) - 1);
    if (idx >= 0) ratingBuckets[idx]++;
  });
  drawBarChart("ratingBarChart", ["1★", "2★", "3★", "4★", "5★"], ratingBuckets, "#D9A441");
})();
