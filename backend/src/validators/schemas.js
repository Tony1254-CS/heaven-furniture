import { z } from "zod";

const trimmed = (min, max) => z.string().trim().min(min).max(max);
const optionalText = (max) => z.string().trim().max(max).optional().or(z.literal(""));

export const registerSchema = z.object({
  firstName: trimmed(1, 80).optional(),
  lastName: trimmed(1, 80).optional(),
  name: trimmed(2, 160).optional(),
  email: z.string().trim().email().max(320).transform((value) => value.toLowerCase()),
  password: z.string().min(8).max(128),
  phone: optionalText(40)
}).superRefine((data, context) => {
  if (!data.name && (!data.firstName || !data.lastName)) {
    context.addIssue({ code: z.ZodIssueCode.custom, message: "Provide name or firstName and lastName." });
  }
});

export const loginSchema = z.object({
  email: z.string().trim().email().max(320).transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(128)
});

export const profileSchema = z.object({
  firstName: trimmed(1, 80).optional(),
  lastName: trimmed(1, 80).optional(),
  name: trimmed(2, 160).optional(),
  phone: optionalText(40)
});

const productFields = {
  name: trimmed(2, 200), category: trimmed(1, 140), description: trimmed(10, 10000),
  material: optionalText(160), imageUrl: z.string().trim().url().max(2000).optional(),
  oldPrice: z.coerce.number().nonnegative().optional().nullable(), price: z.coerce.number().nonnegative(),
  stock: z.coerce.number().int().nonnegative(), status: z.enum(["ACTIVE", "DRAFT", "ARCHIVED"]).optional(),
  isNew: z.boolean().optional(), isBestSeller: z.boolean().optional(), colors: z.array(z.string().max(40)).max(12).optional(),
  features: z.array(z.string().trim().min(1).max(300)).max(20).optional(), images: z.array(z.string().url().max(2000)).max(12).optional()
};
export const createProductSchema = z.object(productFields);
export const updateProductSchema = z.object(productFields).partial();
export const categorySchema = z.object({ name: trimmed(2, 120), slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(140).optional(), icon: optionalText(32) });
export const cartItemSchema = z.object({ productId: z.coerce.number().int().positive(), quantity: z.coerce.number().int().min(1).max(99) });
export const cartQuantitySchema = z.object({ quantity: z.coerce.number().int().min(1).max(99) });
export const addressSchema = z.object({
  label: trimmed(1, 50).optional(), recipientName: optionalText(160), phone: optionalText(40), line1: trimmed(3, 200), line2: optionalText(200),
  city: trimmed(2, 100), state: optionalText(100), postalCode: trimmed(2, 30), country: trimmed(2, 100), isDefault: z.boolean().optional()
});
export const checkoutSchema = z.object({
  deliveryMethod: z.enum(["standard", "express", "white_glove"]), paymentMethod: z.enum(["CARD", "PAYPAL", "COD"]),
  shippingAddress: addressSchema.extend({ email: z.string().trim().email().max(320).optional() })
});
export const orderStatusSchema = z.object({ status: z.enum(["PENDING", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"]) });
export const settingsSchema = z.object({
  storeName: trimmed(2, 120), email: z.string().trim().email().max(320), phone: trimmed(5, 40), address: trimmed(5, 500), instagram: optionalText(120), facebook: optionalText(120)
});
