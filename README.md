# 🛋️ Furniture Haven (Heaven Furniture)

A modern, full-stack luxury furniture e-commerce platform powered by **HTML/CSS/JS frontend**, **Express.js API**, **Prisma ORM**, and **Supabase PostgreSQL**.

---

## ✨ Features

- **Storefront**: Browse 50+ furniture pieces across 10 categories, product filters, star ratings, and detailed views.
- **Cart & Wishlist**: Real-time cart calculation and synchronized wishlists.
- **Checkout & Orders**: Secure multi-step order checkout with address management and order tracking.
- **Admin Dashboard**: Live store metrics, revenue charts, order lifecycle management, and customer directories.
- **Supabase Backend**: Powered by Supabase PostgreSQL database and PostgREST endpoints.
- **Vercel Ready**: Preconfigured with serverless API rewrites and Prisma build hooks for 1-click deployment.

---

## 🚀 Quick Deployment to Vercel

1. **Import the repository into Vercel**:
   - Go to [Vercel Dashboard](https://vercel.com/new).
   - Select and import `https://github.com/Tony1254-CS/heaven-furniture.git`.

2. **Configure Environment Variables in Vercel**:
   Add the following environment variables in **Project Settings > Environment Variables**:

   - `DATABASE_URL`: `postgresql://postgres.[PROJECT_REF]:[PASSWORD]@[POOLER_HOST]:5432/postgres?sslmode=require`
   - `DIRECT_URL`: `postgresql://postgres.[PROJECT_REF]:[PASSWORD]@[POOLER_HOST]:5432/postgres?sslmode=require`
   - `SUPABASE_URL`: `https://[PROJECT_REF].supabase.co`
   - `SUPABASE_ANON_KEY`: `your-anon-publishable-key`
   - `SUPABASE_SERVICE_ROLE_KEY`: `your-service-role-key`
   - `JWT_SECRET`: `your-jwt-secret-string`
   - `NODE_ENV`: `production`

3. **Deploy**:
   - Click **Deploy**. Vercel will automatically generate the Prisma client (`prisma generate`) and serve both the static storefront and serverless `/api` endpoints!

---

## 💻 Local Development

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Start the development server**:
   ```bash
   npm start
   ```

3. **Database Management**:
   ```bash
   # Push schema changes to Supabase
   npm run prisma:push

   # Seed database with initial products and users
   npm run prisma:seed
   ```
