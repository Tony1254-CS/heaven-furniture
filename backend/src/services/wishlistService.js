import { prisma } from "../config/prisma.js";
import { productInclude } from "../repositories/productRepository.js";
import { ApiError } from "../utils/ApiError.js";
import { presentProduct } from "./productService.js";

export async function getWishlist(userId) {
  const records = await prisma.wishlistItem.findMany({ where: { userId }, include: { product: { include: productInclude } }, orderBy: { createdAt: "desc" } });
  return records.map((record) => presentProduct(record.product));
}

export async function addWishlistItem(userId, productId) {
  const product = await prisma.product.findUnique({ where: { id: Number(productId) } });
  if (!product || product.status !== "ACTIVE") throw new ApiError(404, "Product not found.");
  await prisma.wishlistItem.upsert({ where: { userId_productId: { userId, productId: product.id } }, update: {}, create: { userId, productId: product.id } });
  return getWishlist(userId);
}

export async function removeWishlistItem(userId, productId) {
  await prisma.wishlistItem.deleteMany({ where: { userId, productId: Number(productId) } });
  return getWishlist(userId);
}
