CREATE TYPE "Role" AS ENUM ('CUSTOMER', 'ADMIN');
CREATE TYPE "ProductStatus" AS ENUM ('ACTIVE', 'DRAFT', 'ARCHIVED');
CREATE TYPE "OrderStatus" AS ENUM ('PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED');
CREATE TYPE "PaymentMethod" AS ENUM ('CARD', 'PAYPAL', 'COD');
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'AUTHORIZED', 'PAID', 'FAILED', 'REFUNDED');

CREATE TABLE "users" (
  "id" SERIAL PRIMARY KEY, "first_name" VARCHAR(80) NOT NULL, "last_name" VARCHAR(80) NOT NULL,
  "email" VARCHAR(320) NOT NULL UNIQUE, "password_hash" TEXT NOT NULL, "phone" VARCHAR(40),
  "role" "Role" NOT NULL DEFAULT 'CUSTOMER', "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "addresses" (
  "id" SERIAL PRIMARY KEY, "user_id" INTEGER NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "label" VARCHAR(50) NOT NULL DEFAULT 'Home', "recipient_name" VARCHAR(160), "phone" VARCHAR(40),
  "line1" VARCHAR(200) NOT NULL, "line2" VARCHAR(200), "city" VARCHAR(100) NOT NULL, "state" VARCHAR(100),
  "postal_code" VARCHAR(30) NOT NULL, "country" VARCHAR(100) NOT NULL, "is_default" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "categories" (
  "id" SERIAL PRIMARY KEY, "name" VARCHAR(120) NOT NULL, "slug" VARCHAR(140) NOT NULL UNIQUE, "icon" VARCHAR(32),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "products" (
  "id" SERIAL PRIMARY KEY, "category_id" INTEGER NOT NULL REFERENCES "categories"("id") ON DELETE RESTRICT,
  "name" VARCHAR(200) NOT NULL, "slug" VARCHAR(220) NOT NULL UNIQUE, "description" TEXT NOT NULL, "material" VARCHAR(160),
  "image_url" TEXT NOT NULL, "old_price" DECIMAL(12,2), "stock_quantity" INTEGER NOT NULL DEFAULT 0 CHECK ("stock_quantity" >= 0),
  "price" DECIMAL(12,2) NOT NULL CHECK ("price" >= 0), "status" "ProductStatus" NOT NULL DEFAULT 'ACTIVE',
  "is_new" BOOLEAN NOT NULL DEFAULT false, "is_best_seller" BOOLEAN NOT NULL DEFAULT false, "colors" JSONB NOT NULL DEFAULT '[]',
  "features" JSONB NOT NULL DEFAULT '[]', "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "product_images" (
  "id" SERIAL PRIMARY KEY, "product_id" INTEGER NOT NULL REFERENCES "products"("id") ON DELETE CASCADE,
  "image_url" TEXT NOT NULL, "position" INTEGER NOT NULL DEFAULT 0 CHECK ("position" >= 0),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE ("product_id", "position")
);
CREATE TABLE "wishlist_items" (
  "id" SERIAL PRIMARY KEY, "user_id" INTEGER NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "product_id" INTEGER NOT NULL REFERENCES "products"("id") ON DELETE CASCADE,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE ("user_id", "product_id")
);
CREATE TABLE "carts" (
  "id" SERIAL PRIMARY KEY, "user_id" INTEGER NOT NULL UNIQUE REFERENCES "users"("id") ON DELETE CASCADE,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "cart_items" (
  "id" SERIAL PRIMARY KEY, "cart_id" INTEGER NOT NULL REFERENCES "carts"("id") ON DELETE CASCADE,
  "product_id" INTEGER NOT NULL REFERENCES "products"("id") ON DELETE RESTRICT, "quantity" INTEGER NOT NULL DEFAULT 1 CHECK ("quantity" > 0),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("cart_id", "product_id")
);
CREATE TABLE "orders" (
  "id" SERIAL PRIMARY KEY, "order_number" VARCHAR(30) NOT NULL UNIQUE, "user_id" INTEGER NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT,
  "status" "OrderStatus" NOT NULL DEFAULT 'PENDING', "subtotal" DECIMAL(12,2) NOT NULL CHECK ("subtotal" >= 0),
  "shipping_fee" DECIMAL(12,2) NOT NULL CHECK ("shipping_fee" >= 0), "tax_amount" DECIMAL(12,2) NOT NULL DEFAULT 0 CHECK ("tax_amount" >= 0),
  "total_amount" DECIMAL(12,2) NOT NULL CHECK ("total_amount" >= 0), "delivery_method" VARCHAR(80) NOT NULL,
  "shipping_address" JSONB NOT NULL, "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "order_items" (
  "id" SERIAL PRIMARY KEY, "order_id" INTEGER NOT NULL REFERENCES "orders"("id") ON DELETE CASCADE,
  "product_id" INTEGER NOT NULL REFERENCES "products"("id") ON DELETE RESTRICT, "quantity" INTEGER NOT NULL CHECK ("quantity" > 0),
  "unit_price" DECIMAL(12,2) NOT NULL CHECK ("unit_price" >= 0), "product_name" VARCHAR(200) NOT NULL, "image_url" TEXT
);
CREATE TABLE "payments" (
  "id" SERIAL PRIMARY KEY, "order_id" INTEGER NOT NULL UNIQUE REFERENCES "orders"("id") ON DELETE CASCADE,
  "payment_method" "PaymentMethod" NOT NULL, "payment_status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
  "transaction_reference" VARCHAR(100) UNIQUE, "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "reviews" (
  "id" SERIAL PRIMARY KEY, "user_id" INTEGER NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "product_id" INTEGER NOT NULL REFERENCES "products"("id") ON DELETE CASCADE, "rating" INTEGER NOT NULL CHECK ("rating" BETWEEN 1 AND 5),
  "comment" TEXT, "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("user_id", "product_id")
);
CREATE TABLE "app_settings" ("key" VARCHAR(100) PRIMARY KEY, "value" JSONB NOT NULL, "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);

CREATE INDEX "addresses_user_id_idx" ON "addresses"("user_id");
CREATE INDEX "categories_name_idx" ON "categories"("name");
CREATE INDEX "products_category_id_status_idx" ON "products"("category_id", "status");
CREATE INDEX "products_status_created_at_idx" ON "products"("status", "created_at");
CREATE INDEX "products_price_idx" ON "products"("price");
CREATE INDEX "product_images_product_id_idx" ON "product_images"("product_id");
CREATE INDEX "wishlist_items_product_id_idx" ON "wishlist_items"("product_id");
CREATE INDEX "cart_items_product_id_idx" ON "cart_items"("product_id");
CREATE INDEX "orders_user_id_created_at_idx" ON "orders"("user_id", "created_at");
CREATE INDEX "orders_status_created_at_idx" ON "orders"("status", "created_at");
CREATE INDEX "order_items_order_id_idx" ON "order_items"("order_id");
CREATE INDEX "order_items_product_id_idx" ON "order_items"("product_id");
CREATE INDEX "reviews_product_id_created_at_idx" ON "reviews"("product_id", "created_at");
