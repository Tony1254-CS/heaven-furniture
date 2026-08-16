/* ==========================================================================
   Furniture Haven — Admin: Product Management (CRUD)
   ========================================================================== */

(function () {
  if (!requireAdminAuth()) return;
  renderAdminSidebar("products");
  renderAdminTopbar("Manage Products");

  const PER_PAGE = 10;
  let state = { search: "", category: "", page: 1 };

  // populate category selects
  const catFilter = document.getElementById("prodCategoryFilter");
  const catSelect = document.getElementById("prodCategory");
  FH.CATEGORIES.forEach((c) => {
    catFilter.insertAdjacentHTML("beforeend", `<option value="${c.slug}">${c.name}</option>`);
    catSelect.insertAdjacentHTML("beforeend", `<option value="${c.slug}">${c.name}</option>`);
  });

  function getFiltered() {
    let list = DB.getProducts();
    if (state.category) list = list.filter((p) => p.category === state.category);
    if (state.search.trim()) {
      const q = state.search.trim().toLowerCase();
      list = list.filter((p) => p.name.toLowerCase().includes(q));
    }
    return list;
  }

  function render() {
    const filtered = getFiltered();
    const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
    state.page = Math.min(state.page, totalPages);
    const start = (state.page - 1) * PER_PAGE;
    const pageItems = filtered.slice(start, start + PER_PAGE);

    document.getElementById("productsBody").innerHTML = pageItems.length ? pageItems.map((p) => `
      <tr>
        <td><div class="table-prod"><img src="${p.thumbnail}" alt="${p.name}"><span>${p.name}</span></div></td>
        <td>${p.categoryName}</td>
        <td>${money(p.price)}</td>
        <td>${p.stock}</td>
        <td>★ ${p.rating}</td>
        <td>${p.inStock ? '<span class="order-status status-delivered">In Stock</span>' : '<span class="order-status status-pending">Out of Stock</span>'}</td>
        <td>
          <div class="table-actions">
            <button title="Edit" data-action="edit" data-id="${p.id}">✏️</button>
            <button title="Delete" class="danger" data-action="delete" data-id="${p.id}">🗑</button>
          </div>
        </td>
      </tr>`).join("") : `<tr><td colspan="7" class="text-center text-muted" style="padding:40px;">No products found.</td></tr>`;

    renderPagination(totalPages);
  }

  function renderPagination(totalPages) {
    const pag = document.getElementById("prodPagination");
    if (totalPages <= 1) { pag.innerHTML = ""; return; }
    let html = "";
    for (let i = 1; i <= totalPages; i++) html += `<button class="${i === state.page ? "active" : ""}" data-page="${i}">${i}</button>`;
    pag.innerHTML = html;
  }

  document.getElementById("prodSearch").addEventListener("input", (e) => { state.search = e.target.value; state.page = 1; render(); });
  document.getElementById("prodCategoryFilter").addEventListener("change", (e) => { state.category = e.target.value; state.page = 1; render(); });
  document.getElementById("prodPagination").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-page]");
    if (btn) { state.page = Number(btn.dataset.page); render(); }
  });

  document.getElementById("productsBody").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const id = btn.dataset.id;
    if (btn.dataset.action === "edit") openEditModal(id);
    if (btn.dataset.action === "delete") {
      if (confirm("Delete this product? This action cannot be undone.")) {
        DB.deleteProduct(id);
        showToast("Product deleted", "default", "🗑");
        render();
      }
    }
  });

  document.getElementById("addProductBtn").addEventListener("click", () => {
    document.getElementById("productModalTitle").textContent = "Add Product";
    document.getElementById("productForm").reset();
    document.getElementById("prodId").value = "";
    openModal("productModal");
  });

  function openEditModal(id) {
    const p = DB.getProduct(id);
    if (!p) return;
    document.getElementById("productModalTitle").textContent = "Edit Product";
    document.getElementById("prodId").value = p.id;
    document.getElementById("prodName").value = p.name;
    document.getElementById("prodCategory").value = p.category;
    document.getElementById("prodMaterial").value = p.material;
    document.getElementById("prodPrice").value = p.price;
    document.getElementById("prodStock").value = p.stock;
    document.getElementById("prodDescription").value = p.description;
    document.getElementById("prodIsNew").checked = p.isNew;
    document.getElementById("prodIsBest").checked = p.isBestSeller;
    openModal("productModal");
  }

  document.getElementById("productForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const id = document.getElementById("prodId").value;
    const categorySlug = document.getElementById("prodCategory").value;
    const category = FH.CATEGORIES.find((c) => c.slug === categorySlug);
    const stock = Number(document.getElementById("prodStock").value);
    const payload = {
      name: document.getElementById("prodName").value.trim(),
      category: categorySlug,
      categoryName: category ? category.name : categorySlug,
      material: document.getElementById("prodMaterial").value.trim(),
      price: Number(document.getElementById("prodPrice").value),
      stock: stock,
      inStock: stock > 0,
      description: document.getElementById("prodDescription").value.trim(),
      isNew: document.getElementById("prodIsNew").checked,
      isBestSeller: document.getElementById("prodIsBest").checked
    };

    if (id) {
      DB.updateProduct(id, payload);
      showToast("Product updated successfully", "success");
    } else {
      const seed = "custom-" + Date.now();
      payload.rating = 4.5;
      payload.reviewCount = 0;
      payload.oldPrice = null;
      payload.colors = ["#8B5E3C", "#2C2C2C", "#D9C2A7"];
      payload.features = ["Premium " + payload.material, "Handcrafted by skilled artisans", "1-year manufacturer warranty"];
      payload.images = [1,2,3,4].map((n) => `https://picsum.photos/seed/${seed}-${n}/800/800`);
      payload.thumbnail = `https://picsum.photos/seed/${seed}-1/600/600`;
      DB.addProduct(payload);
      showToast("Product added successfully", "success");
    }
    closeModal("productModal");
    render();
  });

  render();
})();
