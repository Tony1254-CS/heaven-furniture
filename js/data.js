/* ==========================================================================
   Furniture Haven — Data Layer
   Simulates a backend database using localStorage.
   Handles: product catalog seed data, users, orders, cart, wishlist.
   ========================================================================== */

const FH = {}; // Global namespace to avoid polluting window

const SUPABASE_URL = "https://lmxitkocacmyylasnoqm.supabase.co";
const SUPABASE_KEY = "sb_publishable_Yqd2RE5InMEXEb1n-gL6OQ_mw_cxzx5";
const API_BASE = (typeof window !== "undefined" && (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") && window.location.port !== "" && window.location.port !== "3001")
  ? "http://localhost:3001/api"
  : "/api";

window.FH_API = {
  async request(path, init = {}) {
    const url = `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`;
    const response = await fetch(url, {
      credentials: "include",
      headers: {
        Accept: "application/json",
        ...(init.headers || {})
      },
      ...init
    });

    const text = await response.text();
    if (!response.ok) {
      throw new Error(`API request failed (${response.status}): ${text || response.statusText}`);
    }

    return text ? JSON.parse(text) : null;
  },

  async loadProductsIntoStorage() {
    try {
      const payload = await this.request("/products?limit=100&page=1");
      const items = Array.isArray(payload) ? payload : Array.isArray(payload?.data) ? payload.data : [];
      if (!items.length) return null;

      localStorage.setItem("fh_products", JSON.stringify(items));
      localStorage.setItem("__fh_api_loaded", "true");
      return items;
    } catch (error) {
      console.warn("Backend products unavailable. Falling back to local data.", error);
      return null;
    }
  }
};

window.FH_SUPABASE = {
  async request(path, init = {}) {
    const headers = {
      Accept: "application/json",
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      ...(init.headers || {})
    };

    const response = await fetch(`${SUPABASE_URL}/rest/v1${path}`, {
      ...init,
      headers
    });

    const text = await response.text();
    if (!response.ok) {
      throw new Error(`Supabase request failed (${response.status}): ${text || response.statusText}`);
    }

    return text ? JSON.parse(text) : [];
  },

  normalizeProduct(item) {
    const images = Array.isArray(item.images) && item.images.length ? item.images :
      (Array.isArray(item.image_urls) && item.image_urls.length ? item.image_urls :
        (item.image_url ? [item.image_url] : ["https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800&q=80"]));

    const normalized = {
      id: Number(item.id ?? item.product_id ?? item.productId ?? 1),
      name: item.name ?? item.title ?? "Furniture Product",
      category: item.category ?? item.category_slug ?? item.slug ?? "sofa",
      categoryName: item.category_name ?? item.category ?? "Sofa",
      material: item.material ?? "Premium material",
      price: Number(item.price ?? item.product_price ?? 0),
      oldPrice: item.oldPrice ?? item.old_price ?? null,
      rating: Number(item.rating ?? 4.5),
      reviewCount: Number(item.review_count ?? item.reviews_count ?? 0),
      stock: Number(item.stock ?? item.stock_quantity ?? 0),
      inStock: item.in_stock ?? item.inStock ?? true,
      isNew: Boolean(item.is_new ?? item.isNew ?? false),
      isBestSeller: Boolean(item.is_best_seller ?? item.isBestSeller ?? false),
      colors: Array.isArray(item.colors) ? item.colors : [],
      features: Array.isArray(item.features) ? item.features : [],
      description: item.description ?? "Premium furniture selected for a modern home.",
      images,
      thumbnail: item.thumbnail ?? item.image_url ?? images[0]
    };

    if (!normalized.oldPrice && item.old_price !== undefined) {
      normalized.oldPrice = Number(item.old_price);
    }

    return normalized;
  },

  async loadProductsIntoStorage() {
    try {
      const products = await this.request("/products?select=*");
      if (!Array.isArray(products) || !products.length) {
        return null;
      }

      const mapped = products.map((item) => this.normalizeProduct(item));
      localStorage.setItem("fh_products", JSON.stringify(mapped));
      localStorage.setItem("__fh_supabase_loaded", "true");
      return mapped;
    } catch (error) {
      console.warn("Supabase product fetch failed. Falling back to local data.", error);
      return null;
    }
  },

  async signUp({ email, password, name, phone }) {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        apikey: SUPABASE_KEY
      },
      body: JSON.stringify({
        email,
        password,
        data: {
          full_name: name,
          name,
          phone
        }
      })
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.msg || data.message || data.error_description || "Supabase signup failed.");
    }
    return data;
  },

  async signIn({ email, password }) {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        apikey: SUPABASE_KEY
      },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.msg || data.message || data.error_description || "Invalid email or password.");
    }
    return data;
  }
};

/* ---------- Categories -------------------------------------------------- */
FH.CATEGORIES = [
  { slug: "sofa", name: "Sofas", icon: "🛋️" },
  { slug: "bed", name: "Beds", icon: "🛏️" },
  { slug: "dining-table", name: "Dining Tables", icon: "🍽️" },
  { slug: "chair", name: "Chairs", icon: "🪑" },
  { slug: "office", name: "Office Furniture", icon: "💼" },
  { slug: "wardrobe", name: "Wardrobes", icon: "🚪" },
  { slug: "bookshelf", name: "Bookshelves", icon: "📚" },
  { slug: "tv-unit", name: "TV Units", icon: "📺" },
  { slug: "coffee-table", name: "Coffee Tables", icon: "☕" },
  { slug: "outdoor", name: "Outdoor Furniture", icon: "🌿" }
];

/* ---------- Product name/material templates per category ---------------- */
const FH_TEMPLATES = {
  sofa: {
    names: ["Milano 3-Seater Sofa", "Verona Leather Sofa", "Lucca Corner Sectional", "Amara Velvet Sofa", "Torino Modular Sofa"],
    materials: ["Italian Leather", "Boucle Fabric", "Linen Blend", "Velvet", "Performance Fabric"],
    priceRange: [899, 2999]
  },
  bed: {
    names: ["Serena Upholstered Bed", "Oakridge Platform Bed", "Nordic Storage Bed", "Camden Canopy Bed", "Aria Panel Bed"],
    materials: ["Solid Oak", "Walnut Veneer", "Upholstered Linen", "Engineered Wood", "Ash Wood"],
    priceRange: [699, 2499]
  },
  "dining-table": {
    names: ["Belmont Dining Table", "Kensington Extendable Table", "Nordic Round Table", "Marbella Marble Table", "Harlow Oak Table"],
    materials: ["Solid Walnut", "Carrara Marble Top", "Reclaimed Oak", "Tempered Glass & Steel", "Ash Wood"],
    priceRange: [549, 2199]
  },
  chair: {
    names: ["Eames-Inspired Lounge Chair", "Nordic Dining Chair", "Velvet Accent Chair", "Rattan Bistro Chair", "Ergo Recliner Chair"],
    materials: ["Bentwood & Leather", "Solid Beech", "Velvet Upholstery", "Natural Rattan", "Premium Foam"],
    priceRange: [129, 899]
  },
  office: {
    names: ["ProDesk Executive Desk", "Ergo Mesh Office Chair", "Minimal Writing Desk", "Standing Desk Pro", "Filing Cabinet Deluxe"],
    materials: ["Powder-Coated Steel", "Breathable Mesh", "Oak Veneer", "Aluminum Frame", "MDF & Steel"],
    priceRange: [199, 1299]
  },
  wardrobe: {
    names: ["Oslo Sliding Wardrobe", "Classic 4-Door Wardrobe", "Mirror Wardrobe Deluxe", "Compact Wardrobe", "Walk-In Closet System"],
    materials: ["Engineered Wood", "Solid Pine", "Mirrored Glass Panels", "Laminate Finish", "Melamine"],
    priceRange: [499, 2799]
  },
  bookshelf: {
    names: ["Ladder Bookshelf", "Modular Cube Shelving", "Industrial Bookcase", "Nordic Open Shelf", "Corner Bookshelf"],
    materials: ["Solid Pine", "Powder-Coated Metal", "Reclaimed Wood", "Engineered Wood", "Bamboo"],
    priceRange: [149, 899]
  },
  "tv-unit": {
    names: ["Floating TV Console", "Nordic Media Unit", "Industrial TV Stand", "Modern Entertainment Center", "Compact TV Unit"],
    materials: ["Walnut Veneer", "Matte Lacquer", "Steel & Wood", "Engineered Wood", "Oak Finish"],
    priceRange: [199, 1399]
  },
  "coffee-table": {
    names: ["Marble Top Coffee Table", "Nesting Coffee Tables", "Nordic Wood Coffee Table", "Glass Coffee Table", "Rattan Coffee Table"],
    materials: ["Marble & Brass", "Solid Oak", "Tempered Glass", "Natural Rattan", "Walnut Veneer"],
    priceRange: [149, 999]
  },
  outdoor: {
    names: ["Teak Patio Set", "Rattan Lounge Set", "Outdoor Dining Set", "Hammock Lounge Chair", "Garden Bench"],
    materials: ["Weather-Resistant Teak", "All-Weather Rattan", "Aluminum Frame", "Marine-Grade Rope", "Powder-Coated Steel"],
    priceRange: [249, 1899]
  }
};

const FH_IMAGES = {
  sofa: [
    "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800&q=80",
    "https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?w=800&q=80",
    "https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=800&q=80",
    "https://images.unsplash.com/photo-1550254478-ead40cc54513?w=800&q=80",
    "https://images.unsplash.com/photo-1512212621149-107ffe572d2f?w=800&q=80"
  ],
  bed: [
    "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=800&q=80",
    "https://images.unsplash.com/photo-1505693314120-0d443867891c?w=800&q=80",
    "https://images.unsplash.com/photo-1540518614846-7eded433c457?w=800&q=80",
    "https://images.unsplash.com/photo-1631679706909-1844bbd07221?w=800&q=80"
  ],
  "dining-table": [
    "https://images.unsplash.com/photo-1615873968403-89e068629265?w=800&q=80",
    "https://images.unsplash.com/photo-1577140917170-285929fb55b7?w=800&q=80",
    "https://images.unsplash.com/photo-1615529328331-f8917597711f?w=800&q=80",
    "https://images.unsplash.com/photo-1533090481720-856c6e3c1fdc?w=800&q=80"
  ],
  chair: [
    "https://images.unsplash.com/photo-1506439773649-6e0eb8cfb237?w=800&q=80",
    "https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=800&q=80",
    "https://images.unsplash.com/photo-1592078615290-033ee584e267?w=800&q=80",
    "https://images.unsplash.com/photo-1503602642458-232111445657?w=800&q=80",
    "https://images.unsplash.com/photo-1580480055273-228ff5388ef8?w=800&q=80"
  ],
  office: [
    "https://images.unsplash.com/photo-1524758631624-e2822e304c36?w=800&q=80",
    "https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=800&q=80",
    "https://images.unsplash.com/photo-1505843490538-5133c6c7d0e1?w=800&q=80",
    "https://images.unsplash.com/photo-1593642632823-8f785ba67e45?w=800&q=80"
  ],
  wardrobe: [
    "https://images.unsplash.com/photo-1558997519-83ea9252edf8?w=800&q=80",
    "https://images.unsplash.com/photo-1595428774223-ef52624120d2?w=800&q=80",
    "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=800&q=80"
  ],
  bookshelf: [
    "https://images.unsplash.com/photo-1594620302200-9a762244a156?w=800&q=80",
    "https://images.unsplash.com/photo-1507842217343-583bb7270b66?w=800&q=80",
    "https://images.unsplash.com/photo-1516962215378-7fa2e137ae93?w=800&q=80"
  ],
  "tv-unit": [
    "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&q=80",
    "https://images.unsplash.com/photo-1593696140826-c58b021acf8b?w=800&q=80",
    "https://images.unsplash.com/photo-1601760561441-16420502c7e0?w=800&q=80"
  ],
  "coffee-table": [
    "https://images.unsplash.com/photo-1533090481720-856c6e3c1fdc?w=800&q=80",
    "https://images.unsplash.com/photo-1577140917170-285929fb55b7?w=800&q=80",
    "https://images.unsplash.com/photo-1615873968403-89e068629265?w=800&q=80"
  ],
  outdoor: [
    "https://images.unsplash.com/photo-1540932239986-30128078f3c5?w=800&q=80",
    "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=800&q=80",
    "https://images.unsplash.com/photo-1615529328331-f8917597711f?w=800&q=80"
  ]
};

const FH_GALLERY = [
  "https://images.unsplash.com/photo-1616464916356-3a40021c7380?w=800&q=80",
  "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800&q=80",
  "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800&q=80"
];

const FH_ADJECTIVES = ["Premium", "Signature", "Classic", "Modern", "Heritage", "Studio", "Deluxe", "Artisan"];

/* ---------- Deterministic pseudo-random (so data is stable per seed) ---- */
function fhSeededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return function () {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/* ---------- Generate 45 sample products ---------------------------------- */
FH.generateProducts = function () {
  const rand = fhSeededRandom(42);
  const products = [];
  let id = 1;

  FH.CATEGORIES.forEach((cat) => {
    const tpl = FH_TEMPLATES[cat.slug];
    const maxImages = FH_IMAGES[cat.slug] ? FH_IMAGES[cat.slug].length : 0;
    
    tpl.names.forEach((baseName, idx) => {
      // Do not generate more products than we have unique images for
      if (idx >= maxImages) return;

      const material = tpl.materials[idx % tpl.materials.length];
      const price = tpl.priceRange[0] + Math.floor(rand() * (tpl.priceRange[1] - tpl.priceRange[0]));
      const hasDiscount = rand() > 0.6;
      const oldPrice = hasDiscount ? Math.round(price * (1.15 + rand() * 0.25)) : null;
      const rating = Math.round((3.6 + rand() * 1.4) * 10) / 10;
      const reviews = Math.floor(20 + rand() * 480);
      const stock = Math.floor(rand() * 40);
      const isNew = rand() > 0.75;
      const isBestSeller = rand() > 0.8;
      const seedName = `${cat.slug}-${idx}`;
      const adjective = FH_ADJECTIVES[Math.floor(rand() * FH_ADJECTIVES.length)];

      products.push({
        id: id++,
        name: baseName,
        category: cat.slug,
        categoryName: cat.name,
        material: material,
        price: price,
        oldPrice: oldPrice,
        rating: rating,
        reviewCount: reviews,
        stock: stock,
        inStock: stock > 0,
        isNew: isNew,
        isBestSeller: isBestSeller,
        colors: ["#8B5E3C", "#2C2C2C", "#D9C2A7", "#5A6B57"].slice(0, 2 + Math.floor(rand() * 3)),
        description: `The ${baseName} brings ${adjective.toLowerCase()} craftsmanship to your home. Meticulously constructed from ${material.toLowerCase()}, this piece pairs timeless design with everyday comfort — a considered addition to any modern interior.`,
        features: [
          `Premium ${material}`,
          "Handcrafted by skilled artisans",
          "1-year manufacturer warranty",
          "Easy assembly with included guide",
          "Sustainably sourced materials"
        ],
        images: [
          FH_IMAGES[cat.slug][idx % FH_IMAGES[cat.slug].length],
          FH_GALLERY[0],
          FH_GALLERY[1],
          FH_GALLERY[2]
        ],
        thumbnail: FH_IMAGES[cat.slug][idx % FH_IMAGES[cat.slug].length]
      });
    });
  });

  return products;
};

/* ---------- Sample reviews ------------------------------------------------ */
const FH_REVIEW_NAMES = ["Sarah M.", "James T.", "Priya K.", "David L.", "Emma R.", "Michael B.", "Olivia S.", "Noah W."];
const FH_REVIEW_TEXT = [
  "Exceeded my expectations — the quality feels genuinely premium.",
  "Assembly was straightforward and it looks even better in person.",
  "Great value for the craftsmanship. Would buy again.",
  "Delivery was fast and the packaging was excellent.",
  "Exactly as pictured. Very happy with this purchase.",
  "Sturdy, comfortable, and stylish. A perfect fit for our living room.",
  "Customer service was fantastic when I had questions about sizing.",
  "The material feels durable and premium — worth the price."
];

FH.generateReviews = function (productId, count) {
  const rand = fhSeededRandom(productId * 7 + 3);
  const reviews = [];
  for (let i = 0; i < count; i++) {
    reviews.push({
      name: FH_REVIEW_NAMES[Math.floor(rand() * FH_REVIEW_NAMES.length)],
      rating: Math.ceil(3 + rand() * 2),
      text: FH_REVIEW_TEXT[Math.floor(rand() * FH_REVIEW_TEXT.length)],
      date: new Date(Date.now() - Math.floor(rand() * 200) * 86400000).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })
    });
  }
  return reviews;
};

/* ==========================================================================
   Database — localStorage wrapper
   ========================================================================== */
const DB = {
  KEYS: {
    PRODUCTS: "fh_products",
    USERS: "fh_users",
    ORDERS: "fh_orders",
    CART: "fh_cart",
    WISHLIST: "fh_wishlist",
    SESSION: "fh_session",
    ADMIN_SESSION: "fh_admin_session",
    SETTINGS: "fh_settings"
  },

  /* ---- init: seed data on first run or migrate ---- */
  init() {
    let products = JSON.parse(localStorage.getItem(this.KEYS.PRODUCTS));
    if (!products || products.length === 0) {
      products = FH.generateProducts();
      localStorage.setItem(this.KEYS.PRODUCTS, JSON.stringify(products));
    } else {
      // Migrate old picsum images or broken Unsplash links seamlessly
      let migrated = false;
      products = products.map((p) => {
        const imgStr = p.images && p.images[0] ? p.images[0] : "";
        const needsFix = imgStr.includes("picsum.photos") || 
                         imgStr.includes("1540574163026") || 
                         imgStr.includes("1499933374294") || 
                         imgStr.includes("1522771739223") || 
                         imgStr.includes("1532323544230");
        
        if (needsFix) {
          migrated = true;
          const catImages = FH_IMAGES[p.category] || FH_IMAGES["sofa"];
          const mainImg = catImages[p.id % catImages.length];
          p.images = [mainImg, FH_GALLERY[0], FH_GALLERY[1], FH_GALLERY[2]];
          p.thumbnail = mainImg;
        }
        
        const thumbStr = p.thumbnail || "";
        const thumbNeedsFix = thumbStr.includes("picsum.photos") || 
                              thumbStr.includes("1540574163026") || 
                              thumbStr.includes("1499933374294") || 
                              thumbStr.includes("1522771739223") || 
                              thumbStr.includes("1532323544230");
        
        if (thumbNeedsFix) {
          migrated = true;
          const catImages = FH_IMAGES[p.category] || FH_IMAGES["sofa"];
          p.thumbnail = catImages[p.id % catImages.length];
        }
        return p;
      });
      
      // Remove products that have duplicate images (same picture but different name)
      const seenImages = new Set();
      const uniqueProducts = [];
      for (const p of products) {
        const img = p.images && p.images[0] ? p.images[0] : null;
        if (img && seenImages.has(img)) {
          migrated = true; // Flag for saving
          continue; // Skip this product
        }
        if (img) seenImages.add(img);
        uniqueProducts.push(p);
      }
      products = uniqueProducts;

      if (migrated) {
        localStorage.setItem(this.KEYS.PRODUCTS, JSON.stringify(products));
      }
    }

    if (!localStorage.getItem(this.KEYS.USERS)) {
      localStorage.setItem(this.KEYS.USERS, JSON.stringify([]));
    }
    if (!localStorage.getItem(this.KEYS.ORDERS)) {
      localStorage.setItem(this.KEYS.ORDERS, JSON.stringify(this.generateSampleOrders()));
    }
    if (!localStorage.getItem(this.KEYS.CART)) {
      localStorage.setItem(this.KEYS.CART, JSON.stringify([]));
    }
    if (!localStorage.getItem(this.KEYS.WISHLIST)) {
      localStorage.setItem(this.KEYS.WISHLIST, JSON.stringify([]));
    }

    if (window.FH_API && !localStorage.getItem("__fh_api_loaded")) {
      window.FH_API.loadProductsIntoStorage();
    }
    if (window.FH_SUPABASE && !localStorage.getItem("__fh_supabase_loaded")) {
      window.FH_SUPABASE.loadProductsIntoStorage();
    }

    const currentSettings = JSON.parse(localStorage.getItem(this.KEYS.SETTINGS));
    if (!currentSettings || currentSettings.email === "admin@furniturehaven.com") {
      localStorage.setItem(this.KEYS.SETTINGS, JSON.stringify({
        storeName: "Furniture Haven",
        email: "smnabilausaf@gmail.com",
        phone: "01748146625",
        address: "sayednogor, vatara, dhaka bangladesh.",
        instagram: "@furniturehaven",
        facebook: "furniturehaven"
      }));
    }
  },

  generateSampleOrders() {
    const rand = fhSeededRandom(99);
    const statuses = ["Pending", "Processing", "Delivered"];
    const customers = ["Alice Johnson", "Robert Chen", "Maria Garcia", "Tom Wilson", "Linda Park", "Kevin Brooks"];
    const products = FH.generateProducts();
    const orders = [];
    for (let i = 0; i < 18; i++) {
      const numItems = 1 + Math.floor(rand() * 3);
      const items = [];
      let total = 0;
      for (let j = 0; j < numItems; j++) {
        const p = products[Math.floor(rand() * products.length)];
        const qty = 1 + Math.floor(rand() * 2);
        items.push({ id: p.id, name: p.name, price: p.price, qty: qty, thumbnail: p.thumbnail });
        total += p.price * qty;
      }
      const daysAgo = Math.floor(rand() * 60);
      orders.push({
        id: "FH" + (10000 + i),
        customerName: customers[Math.floor(rand() * customers.length)],
        customerEmail: "customer" + i + "@example.com",
        items: items,
        total: total,
        status: statuses[Math.floor(rand() * statuses.length)],
        date: new Date(Date.now() - daysAgo * 86400000).toISOString(),
        address: "123 Sample Street, Springfield, USA"
      });
    }
    return orders.sort((a, b) => new Date(b.date) - new Date(a.date));
  },

  /* ---- generic get/set ---- */
  get(key) {
    try {
      return JSON.parse(localStorage.getItem(key)) || [];
    } catch (e) {
      return [];
    }
  },
  set(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  },

  /* ---- products ---- */
  getProducts() { return this.get(this.KEYS.PRODUCTS); },
  getProduct(id) { return this.getProducts().find((p) => p.id === Number(id)); },
  saveProducts(products) { this.set(this.KEYS.PRODUCTS, products); },
  addProduct(product) {
    const products = this.getProducts();
    const newId = products.length ? Math.max(...products.map((p) => p.id)) + 1 : 1;
    product.id = newId;
    products.unshift(product);
    this.saveProducts(products);
    return product;
  },
  updateProduct(id, updates) {
    const products = this.getProducts();
    const idx = products.findIndex((p) => p.id === Number(id));
    if (idx > -1) {
      products[idx] = { ...products[idx], ...updates };
      this.saveProducts(products);
      return products[idx];
    }
    return null;
  },
  deleteProduct(id) {
    const products = this.getProducts().filter((p) => p.id !== Number(id));
    this.saveProducts(products);
  },

  /* ---- users ---- */
  getUsers() { return this.get(this.KEYS.USERS); },
  saveUsers(users) { this.set(this.KEYS.USERS, users); },
  findUserByEmail(email) {
    return this.getUsers().find((u) => u.email.toLowerCase() === email.toLowerCase());
  },
  registerUser(user) {
    const users = this.getUsers();
    user.id = users.length ? Math.max(...users.map((u) => u.id)) + 1 : 1;
    user.joined = new Date().toISOString();
    user.addresses = user.addresses || [];
    users.push(user);
    this.saveUsers(users);
    return user;
  },

  /* ---- session ---- */
  getSession() { return JSON.parse(localStorage.getItem(this.KEYS.SESSION) || "null"); },
  setSession(user) { localStorage.setItem(this.KEYS.SESSION, JSON.stringify(user)); },
  clearSession() { localStorage.removeItem(this.KEYS.SESSION); },

  getAdminSession() { return JSON.parse(localStorage.getItem(this.KEYS.ADMIN_SESSION) || "null"); },
  setAdminSession(val) { localStorage.setItem(this.KEYS.ADMIN_SESSION, JSON.stringify(val)); },
  clearAdminSession() { localStorage.removeItem(this.KEYS.ADMIN_SESSION); },

  /* ---- cart ---- */
  getCart() { return this.get(this.KEYS.CART); },
  saveCart(cart) { this.set(this.KEYS.CART, cart); },
  addToCart(productId, qty = 1) {
    const cart = this.getCart();
    const existing = cart.find((c) => c.productId === Number(productId));
    if (existing) {
      existing.qty += qty;
    } else {
      cart.push({ productId: Number(productId), qty: qty });
    }
    this.saveCart(cart);
    return cart;
  },
  updateCartQty(productId, qty) {
    const cart = this.getCart();
    const item = cart.find((c) => c.productId === Number(productId));
    if (item) item.qty = Math.max(1, qty);
    this.saveCart(cart);
    return cart;
  },
  removeFromCart(productId) {
    const cart = this.getCart().filter((c) => c.productId !== Number(productId));
    this.saveCart(cart);
    return cart;
  },
  clearCart() { this.saveCart([]); },
  getCartCount() { return this.getCart().reduce((sum, c) => sum + c.qty, 0); },
  getCartDetailed() {
    const products = this.getProducts();
    return this.getCart().map((c) => {
      const product = products.find((p) => p.id === c.productId);
      return product ? { ...product, qty: c.qty } : null;
    }).filter(Boolean);
  },

  /* ---- wishlist ---- */
  getWishlist() { return this.get(this.KEYS.WISHLIST); },
  saveWishlist(list) { this.set(this.KEYS.WISHLIST, list); },
  toggleWishlist(productId) {
    let list = this.getWishlist();
    productId = Number(productId);
    if (list.includes(productId)) {
      list = list.filter((id) => id !== productId);
    } else {
      list.push(productId);
    }
    this.saveWishlist(list);
    return list;
  },
  isWishlisted(productId) { return this.getWishlist().includes(Number(productId)); },
  getWishlistDetailed() {
    const products = this.getProducts();
    return this.getWishlist().map((id) => products.find((p) => p.id === id)).filter(Boolean);
  },

  /* ---- orders ---- */
  getOrders() { return this.get(this.KEYS.ORDERS); },
  saveOrders(orders) { this.set(this.KEYS.ORDERS, orders); },
  addOrder(order) {
    const orders = this.getOrders();
    order.id = "FH" + (10000 + orders.length + Math.floor(Math.random() * 900));
    order.date = new Date().toISOString();
    order.status = "Pending";
    orders.unshift(order);
    this.saveOrders(orders);
    return order;
  },
  updateOrderStatus(orderId, status) {
    const orders = this.getOrders();
    const order = orders.find((o) => o.id === orderId);
    if (order) order.status = status;
    this.saveOrders(orders);
    return order;
  },
  getOrdersByEmail(email) {
    return this.getOrders().filter((o) => o.customerEmail.toLowerCase() === email.toLowerCase());
  },

  /* ---- settings ---- */
  getSettings() { return JSON.parse(localStorage.getItem(this.KEYS.SETTINGS) || "{}"); },
  saveSettings(settings) { this.set(this.KEYS.SETTINGS, settings); }
};

DB.init();
