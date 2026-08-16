import { prisma } from "../config/prisma.js";
import { productInclude, productRepository } from "../repositories/productRepository.js";
import { ApiError } from "../utils/ApiError.js";
import { presentProduct } from "./productService.js";

const cartInclude = { items: { include: { product: { include: productInclude } }, orderBy: { createdAt: "asc" } } };

async function cartFor(userId) {
  return prisma.cart.upsert({ where: { userId }, update: {}, create: { userId }, include: cartInclude });
}

function presentCart(cart) {
  const items = cart.items.map((item) => ({ ...presentProduct(item.product), qty: item.quantity, quantity: item.quantity, cartItemId: item.id }));
  return { id: cart.id, items, count: items.reduce((sum, item) => sum + item.quantity, 0) };
}

export async function getCart(userId) { return presentCart(await cartFor(userId)); }

export async function addCartItem(userId, input) {
  const [cart, product] = await Promise.all([cartFor(userId), productRepository.findById(input.productId)]);
  if (!product || product.status !== "ACTIVE") throw new ApiError(404, "Product not found.");
  const current = cart.items.find((item) => item.productId === product.id)?.quantity || 0;
  if (current + input.quantity > product.stockQuantity) throw new ApiError(409, "The requested quantity is not available.");
  await prisma.cartItem.upsert({
    where: { cartId_productId: { cartId: cart.id, productId: product.id } },
    update: { quantity: current + input.quantity }, create: { cartId: cart.id, productId: product.id, quantity: input.quantity }
  });
  return getCart(userId);
}

export async function setCartItem(userId, productId, quantity) {
  const [cart, product] = await Promise.all([cartFor(userId), productRepository.findById(Number(productId))]);
  if (!product) throw new ApiError(404, "Product not found.");
  if (quantity > product.stockQuantity) throw new ApiError(409, "The requested quantity is not available.");
  await prisma.cartItem.update({ where: { cartId_productId: { cartId: cart.id, productId: product.id } }, data: { quantity } });
  return getCart(userId);
}

export async function removeCartItem(userId, productId) {
  const cart = await cartFor(userId);
  await prisma.cartItem.deleteMany({ where: { cartId: cart.id, productId: Number(productId) } });
  return getCart(userId);
}

export async function clearCart(userId) {
  const cart = await cartFor(userId);
  await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
  return getCart(userId);
}
