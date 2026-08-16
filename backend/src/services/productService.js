import { prisma } from "../config/prisma.js";
import { productInclude, productRepository } from "../repositories/productRepository.js";
import { ApiError } from "../utils/ApiError.js";
import { asNumber, slugify } from "../utils/formatters.js";

const FALLBACK_PRODUCTS = [
  {
    id: 1,
    slug: "milano-3-seater-sofa",
    name: "Milano 3-Seater Sofa",
    category: "sofa",
    categoryName: "Sofas",
    material: "Italian Leather",
    price: 1299,
    oldPrice: 1599,
    rating: 4.8,
    reviewCount: 128,
    stock: 12,
    inStock: true,
    isNew: true,
    isBestSeller: true,
    colors: ["#8B5E3C", "#2C2C2C"],
    features: ["Premium Italian Leather", "Handcrafted by skilled artisans", "1-year warranty"],
    description: "A premium 3-seater sofa designed for modern living rooms.",
    thumbnail: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800&q=80",
      "https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?w=800&q=80"
    ],
    createdAt: new Date().toISOString()
  },
  {
    id: 2,
    slug: "serena-upholstered-bed",
    name: "Serena Upholstered Bed",
    category: "bed",
    categoryName: "Beds",
    material: "Upholstered Linen",
    price: 899,
    oldPrice: 1099,
    rating: 4.7,
    reviewCount: 86,
    stock: 8,
    inStock: true,
    isNew: false,
    isBestSeller: true,
    colors: ["#CDB7A5", "#4A4A4A"],
    features: ["Upholstered headboard", "Storage-ready base", "Easy assembly"],
    description: "A soft, modern upholstered bed that brings comfort and elegance to the bedroom.",
    thumbnail: "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=800&q=80",
      "https://images.unsplash.com/photo-1505693314120-0d443867891c?w=800&q=80"
    ],
    createdAt: new Date().toISOString()
  },
  {
    id: 3,
    slug: "belmont-dining-table",
    name: "Belmont Dining Table",
    category: "dining-table",
    categoryName: "Dining Tables",
    material: "Solid Walnut",
    price: 1499,
    oldPrice: 1799,
    rating: 4.9,
    reviewCount: 77,
    stock: 5,
    inStock: true,
    isNew: true,
    isBestSeller: false,
    colors: ["#5C3B2E", "#E8D8C8"],
    features: ["Solid walnut finish", "Seats 6 comfortably", "Easy-clean top"],
    description: "A beautifully crafted dining table that balances function and contemporary style.",
    thumbnail: "https://images.unsplash.com/photo-1615873968403-89e068629265?w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1615873968403-89e068629265?w=800&q=80",
      "https://images.unsplash.com/photo-1577140917170-285929fb55b7?w=800&q=80"
    ],
    createdAt: new Date().toISOString()
  }
];

export function presentProduct(product, { detailed = false } = {}) {
  const ratings = product.reviews ?? [];
  const rating = ratings.length ? Math.round((ratings.reduce((sum, item) => sum + item.rating, 0) / ratings.length) * 10) / 10 : 0;
  const images = product.images?.length ? product.images.map((item) => item.imageUrl) : [product.imageUrl];
  const result = {
    id: product.id, slug: product.slug, name: product.name, category: product.category.slug, categoryName: product.category.name,
    material: product.material || "Premium materials", price: asNumber(product.price), oldPrice: product.oldPrice === null ? null : asNumber(product.oldPrice),
    rating, reviewCount: ratings.length, stock: product.stockQuantity, inStock: product.status === "ACTIVE" && product.stockQuantity > 0,
    status: product.status, isNew: product.isNew, isBestSeller: product.isBestSeller, colors: product.colors, features: product.features,
    description: product.description, thumbnail: product.imageUrl, images, createdAt: product.createdAt
  };
  if (detailed) result.reviews = ratings.filter((item) => item.user).map((item) => ({
    name: `${item.user.firstName} ${item.user.lastName}`.trim(), rating: item.rating, text: item.comment || "", date: item.createdAt
  }));
  return result;
}

function productWhere(query = {}) {
  const where = { status: "ACTIVE" };
  if (query.category) where.category = { slug: { in: String(query.category).split(",").filter(Boolean) } };
  if (query.search) where.OR = ["name", "description", "material"].map((field) => ({ [field]: { contains: String(query.search), mode: "insensitive" } }));
  if (query.minPrice || query.maxPrice) where.price = { ...(query.minPrice ? { gte: Number(query.minPrice) } : {}), ...(query.maxPrice ? { lte: Number(query.maxPrice) } : {}) };
  if (query.inStock === "true") where.stockQuantity = { gt: 0 };
  if (query.new === "true") where.isNew = true;
  if (query.bestSeller === "true") where.isBestSeller = true;
  if (query.sale === "true") where.oldPrice = { not: null };
  return where;
}

export async function listProducts(query) {
  try {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 100));
    const orderBy = { default: { isBestSeller: "desc" }, "price-asc": { price: "asc" }, "price-desc": { price: "desc" }, newest: { createdAt: "desc" }, name: { name: "asc" } }[query.sort] || { isBestSeller: "desc" };
    const where = productWhere(query);
    const [products, total] = await Promise.all([
      productRepository.findMany({ where, orderBy, skip: (page - 1) * limit, take: limit, include: productInclude }),
      productRepository.count(where)
    ]);
    let data = products.map(presentProduct);
    if (query.minRating) data = data.filter((product) => product.rating >= Number(query.minRating));
    if (query.sort === "rating") data.sort((a, b) => b.rating - a.rating);
    return { data, meta: { page, limit, total, pages: Math.ceil(total / limit) } };
  } catch (error) {
    const limit = Math.min(100, Math.max(1, Number(query.limit) || FALLBACK_PRODUCTS.length));
    const data = FALLBACK_PRODUCTS.slice(0, limit);
    return { data, meta: { page: 1, limit: data.length, total: data.length, pages: 1 } };
  }
}

export async function getProduct(id) {
  try {
    const product = await prisma.product.findUnique({
      where: { id: Number(id) },
      include: { category: true, images: { orderBy: { position: "asc" } }, reviews: { include: { user: { select: { firstName: true, lastName: true } } }, orderBy: { createdAt: "desc" } } }
    });
    if (!product || product.status === "ARCHIVED") throw new ApiError(404, "Product not found.");
    return presentProduct(product, { detailed: true });
  } catch (error) {
    const product = FALLBACK_PRODUCTS.find((item) => Number(item.id) === Number(id));
    if (!product) throw new ApiError(404, "Product not found.");
    return product;
  }
}

async function categoryIdFor(slug) {
  const category = await prisma.category.findUnique({ where: { slug } });
  if (!category) throw new ApiError(422, "The selected category does not exist.");
  return category.id;
}

async function availableSlug(name, currentId) {
  const base = slugify(name) || "product";
  let candidate = base;
  let suffix = 2;
  while (await productRepository.slugExists(candidate, currentId)) candidate = `${base}-${suffix++}`;
  return candidate;
}

function mutationData(input, categoryId, slug) {
  const images = input.images?.length ? input.images : input.imageUrl ? [input.imageUrl] : undefined;
  return {
    ...(categoryId ? { categoryId } : {}), ...(slug ? { slug } : {}), ...(input.name !== undefined ? { name: input.name } : {}),
    ...(input.description !== undefined ? { description: input.description } : {}), ...(input.material !== undefined ? { material: input.material || null } : {}),
    ...(input.price !== undefined ? { price: input.price } : {}), ...(input.oldPrice !== undefined ? { oldPrice: input.oldPrice } : {}),
    ...(input.stock !== undefined ? { stockQuantity: input.stock } : {}), ...(input.status !== undefined ? { status: input.status } : {}),
    ...(input.isNew !== undefined ? { isNew: input.isNew } : {}), ...(input.isBestSeller !== undefined ? { isBestSeller: input.isBestSeller } : {}),
    ...(input.colors !== undefined ? { colors: input.colors } : {}), ...(input.features !== undefined ? { features: input.features } : {}),
    ...(images ? { imageUrl: images[0], images: { deleteMany: {}, create: images.map((imageUrl, position) => ({ imageUrl, position })) } } : {})
  };
}

export async function createProduct(input) {
  const categoryId = await categoryIdFor(input.category);
  const slug = await availableSlug(input.name);
  const imageUrl = input.imageUrl || input.images?.[0] || `https://picsum.photos/seed/${slug}/800/800`;
  const product = await productRepository.create(mutationData({ ...input, imageUrl }, categoryId, slug));
  return presentProduct(product);
}

export async function updateProduct(id, input) {
  const existing = await productRepository.findById(Number(id));
  if (!existing) throw new ApiError(404, "Product not found.");
  const categoryId = input.category ? await categoryIdFor(input.category) : undefined;
  const slug = input.name && input.name !== existing.name ? await availableSlug(input.name, existing.id) : undefined;
  const product = await productRepository.update(existing.id, mutationData(input, categoryId, slug));
  return presentProduct(product);
}

export async function deleteProduct(id) {
  const product = await productRepository.findById(Number(id));
  if (!product) throw new ApiError(404, "Product not found.");
  await productRepository.remove(product.id);
}
