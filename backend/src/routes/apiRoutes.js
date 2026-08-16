import { Router } from "express";
import * as auth from "../controllers/authController.js";
import * as store from "../controllers/storeController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { addressSchema, cartItemSchema, cartQuantitySchema, categorySchema, checkoutSchema, createProductSchema, loginSchema, orderStatusSchema, profileSchema, registerSchema, settingsSchema, updateProductSchema } from "../validators/schemas.js";

import { prisma } from "../config/prisma.js";

const router = Router();
const admin = [requireAuth, requireRole("ADMIN")];

router.get("/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return res.json({
      status: "ok",
      database: "connected",
      message: "Server and Supabase Postgres database are healthy and connected."
    });
  } catch (error) {
    return res.status(503).json({
      status: "degraded",
      database: "unreachable",
      error: error.message
    });
  }
});
router.post("/auth/register", validate(registerSchema), auth.register);
router.post("/auth/login", validate(loginSchema), auth.login);
router.post("/auth/logout", auth.logout);
router.get("/auth/me", requireAuth, auth.me);
router.patch("/auth/me", requireAuth, validate(profileSchema), auth.updateMe);

router.get("/products", store.listProducts);
router.get("/products/:id", store.getProduct);
router.post("/products", ...admin, validate(createProductSchema), store.createProduct);
router.put("/products/:id", ...admin, validate(updateProductSchema), store.updateProduct);
router.delete("/products/:id", ...admin, store.deleteProduct);

router.get("/categories", store.categories);
router.post("/categories", ...admin, validate(categorySchema), store.createCategory);
router.put("/categories/:id", ...admin, validate(categorySchema), store.updateCategory);
router.delete("/categories/:id", ...admin, store.deleteCategory);

router.get("/cart", requireAuth, store.getCart);
router.post("/cart/items", requireAuth, validate(cartItemSchema), store.addCart);
router.put("/cart/items/:productId", requireAuth, validate(cartQuantitySchema), store.setCart);
router.delete("/cart/items/:productId", requireAuth, store.removeCart);
router.delete("/cart/items", requireAuth, store.clearCart);

router.get("/wishlist", requireAuth, store.getWishlist);
router.post("/wishlist/items", requireAuth, validate(cartItemSchema.pick({ productId: true })), store.addWishlist);
router.delete("/wishlist/items/:productId", requireAuth, store.removeWishlist);

router.post("/orders", requireAuth, validate(checkoutSchema), store.checkout);
router.get("/orders", requireAuth, store.myOrders);
router.get("/orders/:orderNumber", requireAuth, store.myOrder);

router.get("/admin/dashboard", ...admin, store.dashboard);
router.get("/admin/analytics", ...admin, store.analytics);
router.get("/admin/customers", ...admin, store.customers);
router.get("/admin/orders", ...admin, store.adminOrders);
router.patch("/admin/orders/:orderNumber", ...admin, validate(orderStatusSchema), store.updateOrder);
router.get("/settings", store.getSettings);
router.put("/settings", ...admin, validate(settingsSchema), store.saveSettings);

// Kept for future address-management UI; the database relation is already enforced.
router.get("/addresses", requireAuth, store.listAddresses);
router.post("/addresses", requireAuth, validate(addressSchema), store.createAddress);
router.delete("/addresses/:id", requireAuth, store.deleteAddress);

export default router;
