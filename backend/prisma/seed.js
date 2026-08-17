import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, "../.env") });
dotenv.config();

const prisma = new PrismaClient();
const categories = [
  ["sofa", "Sofas", "🛋️", [899, 2999], ["Milano 3-Seater Sofa", "Verona Leather Sofa", "Lucca Corner Sectional", "Amara Velvet Sofa", "Torino Modular Sofa"], ["Italian Leather", "Boucle Fabric", "Linen Blend", "Velvet", "Performance Fabric"]],
  ["bed", "Beds", "🛏️", [699, 2499], ["Serena Upholstered Bed", "Oakridge Platform Bed", "Nordic Storage Bed", "Camden Canopy Bed", "Aria Panel Bed"], ["Solid Oak", "Walnut Veneer", "Upholstered Linen", "Engineered Wood", "Ash Wood"]],
  ["dining-table", "Dining Tables", "🍽️", [549, 2199], ["Belmont Dining Table", "Kensington Extendable Table", "Nordic Round Table", "Marbella Marble Table", "Harlow Oak Table"], ["Solid Walnut", "Carrara Marble Top", "Reclaimed Oak", "Tempered Glass & Steel", "Ash Wood"]],
  ["chair", "Chairs", "🪑", [129, 899], ["Eames-Inspired Lounge Chair", "Nordic Dining Chair", "Velvet Accent Chair", "Rattan Bistro Chair", "Ergo Recliner Chair"], ["Bentwood & Leather", "Solid Beech", "Velvet Upholstery", "Natural Rattan", "Premium Foam"]],
  ["office", "Office Furniture", "💼", [199, 1299], ["ProDesk Executive Desk", "Ergo Mesh Office Chair", "Minimal Writing Desk", "Standing Desk Pro", "Filing Cabinet Deluxe"], ["Powder-Coated Steel", "Breathable Mesh", "Oak Veneer", "Aluminum Frame", "MDF & Steel"]],
  ["wardrobe", "Wardrobes", "🚪", [499, 2799], ["Oslo Sliding Wardrobe", "Classic 4-Door Wardrobe", "Mirror Wardrobe Deluxe", "Compact Wardrobe", "Walk-In Closet System"], ["Engineered Wood", "Solid Pine", "Mirrored Glass Panels", "Laminate Finish", "Melamine"]],
  ["bookshelf", "Bookshelves", "📚", [149, 899], ["Ladder Bookshelf", "Modular Cube Shelving", "Industrial Bookcase", "Nordic Open Shelf", "Corner Bookshelf"], ["Solid Pine", "Powder-Coated Metal", "Reclaimed Wood", "Engineered Wood", "Bamboo"]],
  ["tv-unit", "TV Units", "📺", [199, 1399], ["Floating TV Console", "Nordic Media Unit", "Industrial TV Stand", "Modern Entertainment Center", "Compact TV Unit"], ["Walnut Veneer", "Matte Lacquer", "Steel & Wood", "Engineered Wood", "Oak Finish"]],
  ["coffee-table", "Coffee Tables", "☕", [149, 999], ["Marble Top Coffee Table", "Nesting Coffee Tables", "Nordic Wood Coffee Table", "Glass Coffee Table", "Rattan Coffee Table"], ["Marble & Brass", "Solid Oak", "Tempered Glass", "Natural Rattan", "Walnut Veneer"]],
  ["outdoor", "Outdoor Furniture", "🌿", [249, 1899], ["Teak Patio Set", "Rattan Lounge Set", "Outdoor Dining Set", "Hammock Lounge Chair", "Garden Bench"], ["Weather-Resistant Teak", "All-Weather Rattan", "Aluminum Frame", "Marine-Grade Rope", "Powder-Coated Steel"]]
];

function random(seed) { let state = seed % 2147483647 || 1; return () => ((state = state * 16807 % 2147483647) - 1) / 2147483646; }

const SUPABASE_URL = process.env.SUPABASE_URL || "https://lmxitkocacmyylasnoqm.supabase.co";
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

async function syncToSupabaseAuth(email, password, firstName, lastName, role = "CUSTOMER") {
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
      method: "POST",
      headers: {
        apikey: SERVICE_KEY,
        Authorization: `Bearer ${SERVICE_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          first_name: firstName,
          last_name: lastName,
          full_name: `${firstName} ${lastName}`,
          role
        }
      })
    });
    const data = await res.json();
    if (res.ok) {
      console.log(`Synced to Supabase Auth: ${email}`);
    } else if (data.msg?.includes("already") || data.message?.includes("already")) {
      console.log(`Already in Supabase Auth: ${email}`);
    }
  } catch (err) {
    console.warn(`Supabase Auth sync note for ${email}:`, err.message);
  }
}

async function main() {
  await prisma.payment.deleteMany(); await prisma.orderItem.deleteMany(); await prisma.order.deleteMany(); await prisma.review.deleteMany();
  await prisma.cartItem.deleteMany(); await prisma.wishlistItem.deleteMany(); await prisma.cart.deleteMany(); await prisma.address.deleteMany();
  await prisma.productImage.deleteMany(); await prisma.product.deleteMany(); await prisma.category.deleteMany(); await prisma.appSetting.deleteMany(); await prisma.user.deleteMany();
  const passwordHash = await bcrypt.hash("Admin123!", 12);
  const admin = await prisma.user.create({ data: { firstName: "Store", lastName: "Admin", email: "admin@furniturehaven.com", passwordHash, role: "ADMIN", phone: "+1 (555) 010-2938" } });
  await syncToSupabaseAuth("admin@furniturehaven.com", "Admin123!", "Store", "Admin", "ADMIN");

  const customers = await Promise.all(["Alice Johnson", "Robert Chen", "Maria Garcia", "Tom Wilson", "Linda Park", "Kevin Brooks"].map(async (name, index) => {
    const [firstName, lastName] = name.split(" ");
    const email = `customer${index + 1}@example.com`;
    const user = await prisma.user.create({ data: { firstName, lastName, email, passwordHash, phone: "+1 (555) 010-1000" } });
    await syncToSupabaseAuth(email, "Admin123!", firstName, lastName, "CUSTOMER");
    return user;
  }));
  await Promise.all([admin, ...customers].map((user) => prisma.cart.create({ data: { userId: user.id } })));
  const categoryRows = await Promise.all(categories.map(([slug, name, icon]) => prisma.category.create({ data: { slug, name, icon } })));
  const categoryBySlug = new Map(categoryRows.map((category) => [category.slug, category]));
  const rand = random(42); const products = [];
  for (const [slug, _name, _icon, range, names, materials] of categories) {
    for (const [index, name] of names.entries()) {
      const price = Math.round(range[0] + rand() * (range[1] - range[0])); const oldPrice = rand() > 0.6 ? Math.round(price * (1.15 + rand() * 0.25)) : null;
      const material = materials[index]; const seed = `${slug}-${index}`;
      products.push(await prisma.product.create({ data: { categoryId: categoryBySlug.get(slug).id, name, slug: `${slug}-${index + 1}`, material, price, oldPrice, stockQuantity: Math.floor(rand() * 40), isNew: rand() > 0.75, isBestSeller: rand() > 0.8, imageUrl: `https://picsum.photos/seed/${seed}-1/800/800`, description: `The ${name} brings timeless craftsmanship to your home. Meticulously constructed from ${material.toLowerCase()}, this piece pairs considered design with everyday comfort.`, colors: ["#8B5E3C", "#2C2C2C", "#D9C2A7"], features: [`Premium ${material}`, "Handcrafted by skilled artisans", "1-year manufacturer warranty", "Easy assembly with included guide"], images: { create: [1, 2, 3, 4].map((position) => ({ position: position - 1, imageUrl: `https://picsum.photos/seed/${seed}-${position}/800/800` })) } } }));
    }
  }
  for (const [index, product] of products.entries()) for (const [userIndex, user] of customers.slice(0, 2).entries()) {
    await prisma.review.create({ data: { userId: user.id, productId: product.id, rating: 3 + ((index + userIndex) % 3), comment: userIndex ? "Assembly was straightforward and it looks even better in person." : "Exceeded my expectations — the quality feels genuinely premium." } });
  }
  for (let index = 0; index < 18; index += 1) {
    const user = customers[index % customers.length]; const selected = [products[index % products.length], products[(index * 3 + 7) % products.length]]; const items = selected.map((product, itemIndex) => ({ productId: product.id, productName: product.name, imageUrl: product.imageUrl, unitPrice: product.price, quantity: itemIndex + 1 }));
    const subtotal = items.reduce((sum, item) => sum + Number(item.unitPrice) * item.quantity, 0); const shippingFee = subtotal > 1000 ? 0 : 49; const taxAmount = Math.round(subtotal * 0.08 * 100) / 100;
    await prisma.order.create({ data: { orderNumber: `FH-DEMO-${String(index + 1).padStart(3, "0")}`, userId: user.id, status: ["PENDING", "PROCESSING", "DELIVERED"][index % 3], subtotal, shippingFee, taxAmount, totalAmount: subtotal + shippingFee + taxAmount, deliveryMethod: "Standard Delivery (5-7 days)", shippingAddress: { line1: "123 Sample Street", city: "Springfield", postalCode: "01101", country: "United States" }, items: { create: items }, payment: { create: { paymentMethod: "COD", paymentStatus: index % 3 === 2 ? "PAID" : "PENDING", transactionReference: `DEMO-PAY-${index + 1}` } } } });
  }
  await prisma.appSetting.create({ data: { key: "store", value: { storeName: "Furniture Haven", email: "admin@furniturehaven.com", phone: "+1 (555) 010-2938", address: "482 Maple Grove Avenue, Portland, OR 97205", instagram: "@furniturehaven", facebook: "furniturehaven" } } });
  console.log(`Seeded ${products.length} products, ${customers.length} customers, and 18 orders.`);
}

main().finally(() => prisma.$disconnect());
