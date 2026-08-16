import crypto from "node:crypto";
import { prisma } from "../config/prisma.js";
import { ApiError } from "../utils/ApiError.js";
import { asNumber, titleCase } from "../utils/formatters.js";

const SHIPPING = { standard: 49, express: 99, white_glove: 199 };
const DELIVERY_LABELS = { standard: "Standard Delivery (5-7 days)", express: "Express Delivery (2-3 days)", white_glove: "White Glove Delivery & Setup (7-10 days)" };
const orderInclude = { user: { select: { firstName: true, lastName: true, email: true } }, items: true, payment: true };

function presentOrder(order) {
  const address = order.shippingAddress;
  return {
    id: order.orderNumber, orderNumber: order.orderNumber, customerName: `${order.user.firstName} ${order.user.lastName}`.trim(), customerEmail: order.user.email,
    items: order.items.map((item) => ({ id: item.productId, name: item.productName, price: asNumber(item.unitPrice), qty: item.quantity, thumbnail: item.imageUrl })),
    subtotal: asNumber(order.subtotal), shipping: asNumber(order.shippingFee), tax: asNumber(order.taxAmount), total: asNumber(order.totalAmount),
    status: titleCase(order.status), date: order.createdAt, deliveryMethod: order.deliveryMethod,
    address: [address.line1, address.line2, address.city, address.state, address.postalCode, address.country].filter(Boolean).join(", "),
    payment: order.payment?.paymentMethod, paymentStatus: order.payment ? titleCase(order.payment.paymentStatus) : null
  };
}

export async function checkout(user, input) {
  const order = await prisma.$transaction(async (tx) => {
    const cart = await tx.cart.findUnique({ where: { userId: user.id }, include: { items: { include: { product: true } } } });
    if (!cart?.items.length) throw new ApiError(409, "Your cart is empty.");
    const unavailable = cart.items.find((item) => item.product.status !== "ACTIVE" || item.quantity > item.product.stockQuantity);
    if (unavailable) throw new ApiError(409, `Insufficient stock for ${unavailable.product.name}.`);

    for (const item of cart.items) {
      const updated = await tx.product.updateMany({ where: { id: item.productId, stockQuantity: { gte: item.quantity } }, data: { stockQuantity: { decrement: item.quantity } } });
      if (updated.count !== 1) throw new ApiError(409, `Insufficient stock for ${item.product.name}.`);
    }
    const subtotal = cart.items.reduce((sum, item) => sum + Number(item.product.price) * item.quantity, 0);
    const shippingFee = subtotal > 1000 && input.deliveryMethod === "standard" ? 0 : SHIPPING[input.deliveryMethod];
    const taxAmount = Math.round(subtotal * 0.08 * 100) / 100;
    const address = { ...input.shippingAddress, recipientName: input.shippingAddress.recipientName || `${user.firstName} ${user.lastName}`, phone: input.shippingAddress.phone || user.phone };
    return tx.order.create({
      data: {
        orderNumber: `FH-${Date.now().toString(36).toUpperCase()}-${crypto.randomInt(100, 1000)}`, userId: user.id,
        subtotal, shippingFee, taxAmount, totalAmount: subtotal + shippingFee + taxAmount, deliveryMethod: DELIVERY_LABELS[input.deliveryMethod], shippingAddress: address,
        items: { create: cart.items.map((item) => ({ productId: item.productId, quantity: item.quantity, unitPrice: item.product.price, productName: item.product.name, imageUrl: item.product.imageUrl })) },
        payment: { create: { paymentMethod: input.paymentMethod, paymentStatus: input.paymentMethod === "COD" ? "PENDING" : "AUTHORIZED", transactionReference: `DEMO-${crypto.randomUUID()}` } }
      }, include: orderInclude
    });
  });
  await prisma.cartItem.deleteMany({ where: { cart: { userId: user.id } } });
  return presentOrder(order);
}

export async function listMyOrders(userId) {
  const orders = await prisma.order.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, include: orderInclude });
  return orders.map(presentOrder);
}

export async function getMyOrder(userId, orderNumber, admin = false) {
  const order = await prisma.order.findFirst({ where: { orderNumber, ...(admin ? {} : { userId }) }, include: orderInclude });
  if (!order) throw new ApiError(404, "Order not found.");
  return presentOrder(order);
}

export async function listAdminOrders() {
  const orders = await prisma.order.findMany({ orderBy: { createdAt: "desc" }, include: orderInclude });
  return orders.map(presentOrder);
}

export async function updateOrderStatus(orderNumber, status) {
  const order = await prisma.order.update({ where: { orderNumber }, data: { status }, include: orderInclude });
  return presentOrder(order);
}
