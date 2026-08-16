import { prisma } from "../config/prisma.js";
import { productInclude } from "../repositories/productRepository.js";
import { userRepository } from "../repositories/userRepository.js";
import { ApiError } from "../utils/ApiError.js";
import { asNumber, publicUser, slugify } from "../utils/formatters.js";
import { presentProduct } from "./productService.js";

export async function listCategories() { return prisma.category.findMany({ orderBy: { name: "asc" } }); }

export async function createCategory(input) {
  const slug = input.slug || slugify(input.name);
  return prisma.category.create({ data: { name: input.name, slug, icon: input.icon || null } });
}

export async function updateCategory(id, input) {
  return prisma.category.update({ where: { id: Number(id) }, data: { ...input, ...(input.name && !input.slug ? { slug: slugify(input.name) } : {}) } });
}

export async function deleteCategory(id) {
  const count = await prisma.product.count({ where: { categoryId: Number(id) } });
  if (count) throw new ApiError(409, "A category with products cannot be deleted.");
  await prisma.category.delete({ where: { id: Number(id) } });
}

const defaultSettings = { storeName: "Furniture Haven", email: "admin@furniturehaven.com", phone: "+1 (555) 010-2938", address: "482 Maple Grove Avenue, Portland, OR 97205", instagram: "@furniturehaven", facebook: "furniturehaven" };

export async function getSettings() {
  const setting = await prisma.appSetting.findUnique({ where: { key: "store" } });
  return setting?.value || defaultSettings;
}

export async function saveSettings(value) {
  const setting = await prisma.appSetting.upsert({ where: { key: "store" }, update: { value }, create: { key: "store", value } });
  return setting.value;
}

export async function dashboardStats() {
  const [orders, customerCount, productCount, lowStock, topRows] = await Promise.all([
    prisma.order.findMany({ where: { status: { not: "CANCELLED" } }, orderBy: { createdAt: "desc" }, include: { user: { select: { firstName: true, lastName: true, email: true } }, items: true, payment: true } }),
    prisma.user.count({ where: { role: "CUSTOMER" } }), prisma.product.count({ where: { status: "ACTIVE" } }), prisma.product.count({ where: { stockQuantity: { lte: 5 }, status: "ACTIVE" } }),
    prisma.orderItem.groupBy({ by: ["productId"], _sum: { quantity: true }, orderBy: { _sum: { quantity: "desc" } }, take: 5 })
  ]);
  const products = topRows.length ? await prisma.product.findMany({ where: { id: { in: topRows.map((row) => row.productId) } }, include: productInclude }) : [];
  const byId = new Map(products.map((product) => [product.id, product]));
  const revenue = orders.reduce((sum, order) => sum + asNumber(order.totalAmount), 0);
  return {
    totalRevenue: revenue, totalOrders: orders.length, totalCustomers: customerCount, totalProducts: productCount, lowStock,
    recentOrders: orders.slice(0, 8).map((order) => ({ id: order.orderNumber, customerName: `${order.user.firstName} ${order.user.lastName}`, status: order.status, total: asNumber(order.totalAmount), date: order.createdAt, itemCount: order.items.length })),
    topProducts: topRows.map((row) => ({ ...presentProduct(byId.get(row.productId)), sold: row._sum.quantity || 0 }))
  };
}

export async function analytics() {
  const [orders, categories, products] = await Promise.all([
    prisma.order.findMany({ where: { status: { not: "CANCELLED" } }, include: { items: { include: { product: { include: { category: true } } } } } }),
    listCategories(), prisma.product.findMany({ include: productInclude })
  ]);
  const categorySales = Object.fromEntries(categories.map((category) => [category.slug, { name: category.name, quantity: 0, revenue: 0 }]));
  for (const order of orders) for (const item of order.items) {
    const value = categorySales[item.product.category.slug];
    if (value) { value.quantity += item.quantity; value.revenue += asNumber(item.unitPrice) * item.quantity; }
  }
  const monthlyRevenue = Array.from({ length: 6 }, (_, offset) => {
    const date = new Date(); date.setMonth(date.getMonth() - (5 - offset));
    const month = date.toLocaleDateString("en-US", { month: "short" });
    const revenue = orders.filter((order) => { const created = new Date(order.createdAt); return created.getMonth() === date.getMonth() && created.getFullYear() === date.getFullYear(); }).reduce((sum, order) => sum + asNumber(order.totalAmount), 0);
    return { month, revenue };
  });
  return { monthlyRevenue, categorySales: Object.values(categorySales), ratingDistribution: [1, 2, 3, 4, 5].map((rating) => ({ rating, count: products.filter((p) => presentProduct(p).rating >= rating && presentProduct(p).rating < rating + 1).length })) };
}

export async function listCustomers() {
  const users = await userRepository.listCustomers();
  return users.map((user) => ({ ...publicUser(user), orderCount: user._count.orders }));
}
