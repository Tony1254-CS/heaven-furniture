/* ==========================================================================
   Furniture Haven — Core UI (navbar, footer, toasts, modals, loader)
   Loaded on every page. Depends on data.js (DB, FH) being loaded first.
   ========================================================================== */

/* ---------------------------- Page loader --------------------------------- */
window.addEventListener("load", () => {
  const loader = document.getElementById("page-loader");
  if (loader) {
    setTimeout(() => loader.classList.add("hide"), 350);
  }
});

/* ------------------------------ Toasts ------------------------------------ */
function showToast(message, type = "default", icon = null) {
  let container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    document.body.appendChild(container);
  }
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  const defaultIcon = type === "success" ? "✓" : type === "error" ? "✕" : "🔔";
  toast.innerHTML = `<span>${icon || defaultIcon}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add("fade-out");
    setTimeout(() => toast.remove(), 350);
  }, 2800);
}

/* ------------------------------ Modal helpers ------------------------------ */
function openModal(id) {
  const el = document.getElementById(id);
  if (el) { el.classList.add("open"); document.body.style.overflow = "hidden"; }
}
function closeModal(id) {
  const el = document.getElementById(id);
  if (el) { el.classList.remove("open"); document.body.style.overflow = ""; }
}
document.addEventListener("click", (e) => {
  if (e.target.classList && e.target.classList.contains("modal-overlay")) {
    e.target.classList.remove("open");
    document.body.style.overflow = "";
  }
});

/* ------------------------------ Star rating helper -------------------------- */
function starString(rating) {
  const full = Math.round(rating);
  return "★".repeat(full) + "☆".repeat(5 - full);
}

function money(val) {
  return "$" + Number(val).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

/* ================================================================
   NAVBAR + FOOTER — injected into #site-header / #site-footer
   Every page includes: <header id="site-header"></header> ... <footer id="site-footer"></footer>
   ================================================================ */
function renderHeader(activePage = "") {
  const el = document.getElementById("site-header");
  if (!el) return;
  const session = DB.getSession();
  const cartCount = DB.getCartCount();
  const wishCount = DB.getWishlist().length;

  const catLinks = FH.CATEGORIES.map(
    (c) => `<a href="catalog.html?category=${c.slug}"><span>${c.icon}</span> ${c.name}</a>`
  ).join("");

  el.innerHTML = `
  <nav class="navbar" id="navbar">
    <div class="container navbar-inner">
      <a href="index.html" class="logo">Furniture<span>Haven</span></a>

      <ul class="nav-links">
        <li><a href="index.html" class="nav-link ${activePage === "home" ? "active" : ""}">Home</a></li>
        <li class="has-mega">
          <a href="catalog.html" class="nav-link ${activePage === "catalog" ? "active" : ""}">Shop</a>
          <div class="mega-menu">${catLinks}</div>
        </li>
        <li><a href="about.html" class="nav-link ${activePage === "about" ? "active" : ""}">About</a></li>
        <li><a href="contact.html" class="nav-link ${activePage === "contact" ? "active" : ""}">Contact</a></li>
      </ul>

      <div class="nav-actions">
        <div class="search-wrap desktop-only" id="searchWrap">
          <button class="btn-icon" id="searchToggle" aria-label="Search">🔍</button>
          <input type="text" id="navSearchInput" placeholder="Search furniture..." aria-label="Search products">
        </div>
        <a href="wishlist.html" class="btn-icon icon-badge" aria-label="Wishlist">
          ♡ ${wishCount > 0 ? `<span class="badge-count">${wishCount}</span>` : ""}
        </a>
        <a href="cart.html" class="btn-icon icon-badge" aria-label="Cart">
          🛒 ${cartCount > 0 ? `<span class="badge-count">${cartCount}</span>` : ""}
        </a>
        <a href="${session ? "dashboard.html" : "login.html"}" class="btn-icon" aria-label="Account">👤</a>
        <button class="btn-icon nav-toggle" id="mobileToggle" aria-label="Menu">☰</button>
      </div>
    </div>
  </nav>

  <div class="drawer-overlay" id="drawerOverlay"></div>
  <div class="mobile-drawer" id="mobileDrawer">
    <div class="flex-between mb-24">
      <span class="logo">Furniture<span>Haven</span></span>
      <button class="btn-icon" id="drawerClose">✕</button>
    </div>
    <a href="index.html">Home</a>
    <a href="catalog.html">Shop All</a>
    ${FH.CATEGORIES.map((c) => `<a href="catalog.html?category=${c.slug}" style="padding-left:20px;font-size:0.85rem;">${c.icon} ${c.name}</a>`).join("")}
    <a href="about.html">About</a>
    <a href="contact.html">Contact</a>
    <a href="${session ? "dashboard.html" : "login.html"}">${session ? "My Account" : "Login / Register"}</a>
  </div>
  `;

  // scroll shadow
  const navbar = document.getElementById("navbar");
  window.addEventListener("scroll", () => {
    navbar.classList.toggle("scrolled", window.scrollY > 10);
  });

  // search toggle
  const searchToggle = document.getElementById("searchToggle");
  const searchWrap = document.getElementById("searchWrap");
  if (searchToggle) {
    searchToggle.addEventListener("click", () => {
      searchWrap.classList.toggle("open");
      if (searchWrap.classList.contains("open")) document.getElementById("navSearchInput").focus();
    });
  }
  const navSearchInput = document.getElementById("navSearchInput");
  if (navSearchInput) {
    navSearchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && e.target.value.trim()) {
        window.location.href = `catalog.html?search=${encodeURIComponent(e.target.value.trim())}`;
      }
    });
  }

  // mobile drawer
  const mobileToggle = document.getElementById("mobileToggle");
  const drawer = document.getElementById("mobileDrawer");
  const drawerOverlay = document.getElementById("drawerOverlay");
  const drawerClose = document.getElementById("drawerClose");
  function openDrawer() { drawer.classList.add("open"); drawerOverlay.classList.add("open"); }
  function closeDrawer() { drawer.classList.remove("open"); drawerOverlay.classList.remove("open"); }
  if (mobileToggle) mobileToggle.addEventListener("click", openDrawer);
  if (drawerClose) drawerClose.addEventListener("click", closeDrawer);
  if (drawerOverlay) drawerOverlay.addEventListener("click", closeDrawer);
}

function renderFooter() {
  const el = document.getElementById("site-footer");
  if (!el) return;
  const settings = DB.getSettings();
  el.innerHTML = `
    <div class="container">
      <div class="footer-grid">
        <div class="footer-col">
          <span class="logo">Furniture<span>Haven</span></span>
          <p class="mt-16">Timeless, handcrafted furniture designed for modern living. Elevating homes since 2010.</p>
          <div class="footer-social">
            <a href="#" aria-label="Instagram">📷</a>
            <a href="#" aria-label="Facebook">📘</a>
            <a href="#" aria-label="Pinterest">📌</a>
            <a href="#" aria-label="Twitter">🐦</a>
          </div>
        </div>
        <div class="footer-col">
          <h4>Shop</h4>
          <ul>
            <li><a href="catalog.html">All Products</a></li>
            <li><a href="catalog.html?filter=new">New Arrivals</a></li>
            <li><a href="catalog.html?filter=best">Best Sellers</a></li>
            <li><a href="catalog.html?filter=sale">On Sale</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h4>Company</h4>
          <ul>
            <li><a href="about.html">About Us</a></li>
            <li><a href="contact.html">Contact</a></li>
            <li><a href="dashboard.html">My Account</a></li>
            <li><a href="admin/login.html">Admin Login</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h4>Contact</h4>
          <p>${settings.address}</p>
          <p class="mt-8">${settings.email}</p>
          <p class="mt-8">${settings.phone}</p>
        </div>
      </div>
      <div class="footer-bottom">
        <span>&copy; ${new Date().getFullYear()} Furniture Haven. All rights reserved.</span>
        <span>Designed as a university final project.</span>
      </div>
    </div>
  `;
}

/* ------------------------------ Reveal-on-scroll ---------------------------- */
function initReveal() {
  const items = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window) || !items.length) {
    items.forEach((i) => i.classList.add("visible"));
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );
  items.forEach((i) => observer.observe(i));
}

/* ------------------------------ Newsletter form ------------------------------ */
document.addEventListener("submit", (e) => {
  if (e.target.matches(".newsletter-form")) {
    e.preventDefault();
    showToast("Thanks for subscribing! Check your inbox soon.", "success");
    e.target.reset();
  }
});

/* ------------------------------ Init on every page ---------------------------- */
document.addEventListener("DOMContentLoaded", () => {
  const active = document.body.getAttribute("data-page") || "";
  renderHeader(active);
  renderFooter();
  initReveal();
});
