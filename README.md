<div align="center">

# 🛋️ Furniture Haven (Heaven Furniture)
### *Next-Generation Luxury Furniture E-Commerce Platform*

[![Live Demo](https://img.shields.io/badge/Live%20Demo-heaven--furniture.vercel.app-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://heaven-furniture.vercel.app)
[![API Status](https://img.shields.io/badge/API%20Status-Healthy%20%26%20Connected-00C853?style=for-the-badge&logo=fastapi&logoColor=white)](https://heaven-furniture.vercel.app/api/health)
[![Database](https://img.shields.io/badge/Database-Supabase%20PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com)
[![ORM](https://img.shields.io/badge/ORM-Prisma-2D3748?style=for-the-badge&logo=prisma&logoColor=white)](https://prisma.io)
[![License](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](LICENSE)

<p align="center">
  <b>A production-grade, full-stack luxury furniture e-commerce experience featuring dynamic catalog filtering, real-time inventory management, secure JWT session authentication, unified checkout, and an executive administration suite.</b>
</p>

[Explore Storefront](https://heaven-furniture.vercel.app) • [Live API Health](https://heaven-furniture.vercel.app/api/health) • [Admin Portal](https://heaven-furniture.vercel.app/admin/dashboard.html) • [GitHub Repository](https://github.com/Tony1254-CS/heaven-furniture.git)

---

</div>

## 📌 Table of Contents
- [Executive Overview](#-executive-overview)
- [System Architecture](#-system-architecture)
- [Entity-Relationship Diagram (ERD)](#-entity-relationship-diagram-erd)
- [Key Features](#-key-features)
- [Live Endpoints & Demo Credentials](#-live-endpoints--demo-credentials)
- [API Reference](#-api-reference)
- [Database Schema Deep-Dive](#-database-schema-deep-dive)
- [Local Development Setup](#-local-development-setup)
- [Vercel & Supabase Deployment](#-vercel--supabase-deployment)
- [Project Directory Structure](#-project-directory-structure)

---

## 💎 Executive Overview

**Furniture Haven** is architected to deliver a zero-latency, high-conversion shopping journey for bespoke home interiors. The platform reconciles a lightweight, accessible frontend with a resilient serverless backend connected to an enterprise-grade **Supabase PostgreSQL** cluster.

### Why It Stands Out:
1. **Serverless Scalability**: Built to scale from 0 to 100,000+ requests without infrastructure management overhead using Vercel Serverless Functions.
2. **ACID Transactional Integrity**: Orders, inventory decrementing, and payment records are executed via atomic Prisma `$transaction` blocks to prevent overselling or race conditions.
3. **Dual Data Layer Fallback**: Employs client-side optimistic caching with automatic backend API hydration, ensuring instant catalog browsing even in intermittent connectivity.
4. **Role-Based Access Control (RBAC)**: Secure HTTP-only cookie-based authentication with strict customer/admin route protections.

---

## 🏛️ System Architecture

The following diagram illustrates the complete request lifecycle across the client, Edge network, Serverless Compute layer, and Supabase Database tier:

```mermaid
flowchart TD
    subgraph ClientTier ["🖥️ Client Tier (Browser / Mobile)"]
        A[Customer Storefront<br/>HTML5 / CSS3 / Vanilla JS]
        B[Admin Executive Suite<br/>Real-Time Charts & Tables]
        C[LocalStorage Cache<br/>Optimistic UI State]
    end

    subgraph EdgeTier ["⚡ Vercel Edge Network"]
        D[Edge Router & CDN]
        E[Static Assets Cache<br/>public/ *.html, *.css, *.js]
        F[API Rewrite Engine<br/>/api/* ➔ api/index.js]
    end

    subgraph ComputeTier ["⚙️ Serverless Compute (Node.js)"]
        G[Express.js App Instance<br/>api/index.js]
        H[Security Middleware<br/>Helmet, CORS, CookieParser]
        I[Auth & RBAC Middleware<br/>JWT Verification]
        J[Controllers & Services<br/>Product, Cart, Order, Admin]
        K[Prisma ORM Client]
    end

    subgraph DataTier ["🗄️ Supabase Tier (ap-northeast-2)"]
        L[Supabase Connection Pooler<br/>Port 5432 / 6543]
        M[PostgreSQL Database<br/>Users, Products, Orders, etc.]
        N[PostgREST REST Engine<br/>Public Anon / Service APIs]
    end

    A -->|HTTP Request| D
    B -->|HTTP Request| D
    D -->|Serve Static| E
    D -->|Route /api/*| F
    F -->|Invoke| G
    G --> H --> I --> J --> K
    K -->|TCP Connection Pool| L
    L -->|SQL Transactions| M
    A -.->|Direct Read Fallback| N
    N -.->|Rest Query| M
    A <---> C
```

---

## 🗃️ Entity-Relationship Diagram (ERD)

The database schema is strictly typed and relational, built with foreign key constraints, cascading deletions where appropriate, and indexed lookup paths for fast catalog searching:

```mermaid
erDiagram
    USERS ||--o{ ADDRESSES : "owns"
    USERS ||--o| CARTS : "has"
    USERS ||--o{ WISHLIST_ITEMS : "saves"
    USERS ||--o{ ORDERS : "places"
    USERS ||--o{ REVIEWS : "writes"

    CATEGORIES ||--o{ PRODUCTS : "categorizes"

    PRODUCTS ||--o{ PRODUCT_IMAGES : "contains"
    PRODUCTS ||--o{ CART_ITEMS : "included_in"
    PRODUCTS ||--o{ WISHLIST_ITEMS : "listed_in"
    PRODUCTS ||--o{ ORDER_ITEMS : "purchased_in"
    PRODUCTS ||--o{ REVIEWS : "evaluated_in"

    CARTS ||--o{ CART_ITEMS : "holds"

    ORDERS ||--|{ ORDER_ITEMS : "consists_of"
    ORDERS ||--|| PAYMENTS : "billed_via"

    USERS {
        int id PK
        string first_name
        string last_name
        string email UK
        string password_hash
        string phone
        enum role "CUSTOMER | ADMIN"
        datetime created_at
        datetime updated_at
    }

    ADDRESSES {
        int id PK
        int user_id FK
        string label
        string line1
        string line2
        string city
        string state
        string postal_code
        string country
        boolean is_default
    }

    CATEGORIES {
        int id PK
        string name
        string slug UK
        string icon
        datetime created_at
    }

    PRODUCTS {
        int id PK
        int category_id FK
        string name
        string slug UK
        string description
        string material
        string image_url
        decimal price
        decimal old_price
        int stock_quantity
        enum status "ACTIVE | DRAFT | ARCHIVED"
        boolean is_new
        boolean is_best_seller
        json colors
        json features
        datetime created_at
    }

    PRODUCT_IMAGES {
        int id PK
        int product_id FK
        string image_url
        int position
    }

    CARTS {
        int id PK
        int user_id FK, UK
        datetime updated_at
    }

    CART_ITEMS {
        int id PK
        int cart_id FK
        int product_id FK
        int quantity
    }

    WISHLIST_ITEMS {
        int id PK
        int user_id FK
        int product_id FK
    }

    ORDERS {
        int id PK
        string order_number UK
        int user_id FK
        enum status "PENDING | PROCESSING | SHIPPED | DELIVERED | CANCELLED"
        decimal subtotal
        decimal shipping_fee
        decimal tax_amount
        decimal total_amount
        string delivery_method
        json shipping_address
        datetime created_at
    }

    ORDER_ITEMS {
        int id PK
        int order_id FK
        int product_id FK
        int quantity
        decimal unit_price
        string product_name
        string image_url
    }

    PAYMENTS {
        int id PK
        int order_id FK, UK
        enum payment_method "CARD | PAYPAL | COD"
        enum payment_status "PENDING | AUTHORIZED | PAID | FAILED | REFUNDED"
        string transaction_reference UK
    }

    REVIEWS {
        int id PK
        int user_id FK
        int product_id FK
        int rating
        string comment
        datetime created_at
    }

    APP_SETTINGS {
        string key PK
        json value
        datetime updated_at
    }
```

---

## 🌟 Key Features

### 🛍️ Customer Experience
- **Interactive Catalog**: Real-time category switching, price slider filtering, in-stock toggles, material search, and responsive grid layouts.
- **Product Spotlight**: Multi-angle image carousels, customer review aggregates, dynamic stock indicators, and color variant pickers.
- **Cart & Wishlist Lifecycle**: Synchronized cart quantities with automatic stock validation; seamless wishlist toggling.
- **Frictionless Checkout**: Multi-method delivery options (Standard, Express, White Glove Setup), Cash on Delivery (COD) / Card simulation, and instant order confirmation receipts.
- **Personal Dashboard**: View lifetime purchase history, inspect real-time order status stages, and manage delivery addresses.

### 📊 Executive Administration Portal
- **KPI Metrics at a Glance**: Total revenue, gross orders, registered customers, active inventory, and low-stock alarms.
- **Analytics & Insights**: 6-month visual revenue trends, category revenue breakdown, and rating distribution graphs.
- **Live Order Management**: View all customer orders, filter by fulfillment status, and transition states (`PENDING` ➔ `PROCESSING` ➔ `SHIPPED` ➔ `DELIVERED`).
- **Product & Category Control**: Create, edit, draft, or delete catalog items with instant database reflection.

---

## 🔗 Live Endpoints & Demo Credentials

| Resource | URL |
| :--- | :--- |
| **Production Storefront** | [https://heaven-furniture.vercel.app](https://heaven-furniture.vercel.app) |
| **Admin Dashboard** | [https://heaven-furniture.vercel.app/admin/dashboard.html](https://heaven-furniture.vercel.app/admin/dashboard.html) |
| **Live Health Check** | [https://heaven-furniture.vercel.app/api/health](https://heaven-furniture.vercel.app/api/health) |
| **Catalog API** | [https://heaven-furniture.vercel.app/api/products?limit=10](https://heaven-furniture.vercel.app/api/products?limit=10) |
| **Categories API** | [https://heaven-furniture.vercel.app/api/categories](https://heaven-furniture.vercel.app/api/categories) |

### 🔑 Demo Accounts:
- **Administrator**: `admin@furniturehaven.com` / `Admin123!`
- **Demo Customer**: `customer1@example.com` / `Admin123!`

---

## 📡 API Reference

All API routes are prefixed under `/api` and return standardized JSON payloads with proper HTTP status codes:

### 🔐 Authentication (`/api/auth`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/auth/register` | Public | Register new customer account |
| `POST` | `/api/auth/login` | Public | Authenticate user & set secure HTTP-only JWT cookie |
| `POST` | `/api/auth/logout` | Public | Invalidate and clear auth cookie |
| `GET` | `/api/auth/me` | Session | Retrieve currently authenticated user profile |
| `PATCH` | `/api/auth/me` | Session | Update profile information |

### 🛋️ Catalog & Storefront (`/api`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/health` | Public | Live database ping and uptime verification |
| `GET` | `/api/products` | Public | Paginated product list with search, category, & sort filters |
| `GET` | `/api/products/:id` | Public | Detailed product view with reviews and gallery images |
| `GET` | `/api/categories` | Public | List all 10 product categories with icons |
| `GET` | `/api/settings` | Public | Retrieve public store branding & contact config |

### 🛒 Cart & Wishlist (`/api`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/cart` | User | Get current user's cart items with pricing & totals |
| `POST` | `/api/cart/items` | User | Add item with requested quantity (stock validated) |
| `PUT` | `/api/cart/items/:productId` | User | Update quantity for a cart line item |
| `DELETE` | `/api/cart/items/:productId` | User | Remove specific product from cart |
| `DELETE` | `/api/cart/items` | User | Clear entire active cart |
| `GET` | `/api/wishlist` | User | Retrieve saved wishlist products |
| `POST` | `/api/wishlist/items` | User | Add product to wishlist |
| `DELETE` | `/api/wishlist/items/:productId` | User | Remove product from wishlist |

### 📦 Orders & Checkout (`/api/orders`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/orders` | User | Atomic checkout (creates order, payment, & decrements stock) |
| `GET` | `/api/orders` | User | List all past orders placed by the current user |
| `GET` | `/api/orders/:orderNumber` | User | Detailed breakdown of a specific order |

### 🛡️ Administration Suite (`/api/admin`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/admin/dashboard` | Admin | Real-time store KPIs, recent orders, & top sellers |
| `GET` | `/api/admin/analytics` | Admin | Monthly revenue points, category sales, & rating curve |
| `GET` | `/api/admin/customers` | Admin | List all registered customers and their order tallies |
| `GET` | `/api/admin/orders` | Admin | Full order book across all platform customers |
| `PATCH` | `/api/admin/orders/:orderNumber` | Admin | Update fulfillment lifecycle status |
| `POST` | `/api/products` | Admin | Create a new product in the catalog |
| `PUT` | `/api/products/:id` | Admin | Edit existing product details |
| `DELETE` | `/api/products/:id` | Admin | Delete/archive product |

---

## 💻 Local Development Setup

Follow these steps to run the complete stack on your local machine:

### 1. Prerequisites
- **Node.js**: `v18.0.0` or higher
- **npm**: `v9.0.0` or higher
- **Git**

### 2. Clone the Repository
```bash
git clone https://github.com/Tony1254-CS/heaven-furniture.git
cd heaven-furniture
```

### 3. Install Dependencies
```bash
npm install
```

### 4. Configure Environment Variables
Create a `.env` file inside `backend/` using `backend/.env.example` as a reference:

```env
# Supabase PostgreSQL Connection Strings
DATABASE_URL="postgresql://postgres.[REF]:[PASSWORD]@[POOLER_HOST]:5432/postgres?sslmode=require"
DIRECT_URL="postgresql://postgres.[REF]:[PASSWORD]@[POOLER_HOST]:5432/postgres?sslmode=require"

# Supabase Keys
SUPABASE_URL="https://[REF].supabase.co"
SUPABASE_ANON_KEY="your-anon-publishable-key"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"

# Application Config
JWT_SECRET="3534e478-feb7-4367-884c-6f6edfaf9ff5"
PORT=3001
NODE_ENV=development
CLIENT_ORIGIN="http://localhost:3001"
```

### 5. Initialize & Seed Database
```bash
# Push Prisma schema to your PostgreSQL instance
npm run prisma:push

# Seed database with initial catalog, users, and demo orders
npm run prisma:seed
```

### 6. Start the Server
```bash
npm start
```
Open **`http://localhost:3001`** in your browser to experience Furniture Haven locally!

---

## 🚀 Vercel & Supabase Deployment

This repository is optimized for zero-config **Vercel Serverless** deployment:

1. **Push to GitHub**: Connect your repository to Vercel via the Vercel Dashboard.
2. **Environment Variables**: Add your `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `JWT_SECRET`, and `NODE_ENV=production` in **Vercel Project Settings**.
3. **Build Execution**: During deployment, Vercel automatically runs `node build.js`, generating the Prisma Client and assembling the static storefront in `public/`.
4. **Routing**: `vercel.json` rewrites all `/api/*` requests directly to `api/index.js` while serving the high-performance static UI at `/`.

---

## 📁 Project Directory Structure

```
heaven-furniture/
├── .gitignore                   # Excludes node_modules, logs, and sensitive .env files
├── README.md                    # Project documentation, architecture & ERD
├── build.js                     # Production build compiler for Prisma & static assets
├── package.json                 # Project manifest, dependencies, and build scripts
├── vercel.json                  # Vercel serverless functions and rewrite rules
│
├── api/
│   └── index.js                 # Serverless Express API entrypoint
│
├── admin/                       # Administration Dashboard Suite
│   ├── analytics.html           # Revenue charts & category analytics
│   ├── customers.html           # Customer directory & order statistics
│   ├── dashboard.html           # Real-time KPI summaries & order queue
│   ├── login.html               # Dedicated administrator sign-in
│   ├── orders.html              # Order management & status update panel
│   ├── products.html            # Catalog product management (CRUD)
│   ├── settings.html            # Store identity & contact configuration
│   ├── css/admin.css            # Executive dashboard styling
│   └── js/                      # Admin controllers & chart renderers
│
├── backend/                     # Modular Node.js / Express Backend
│   ├── server.js                # Local server runner
│   ├── prisma/
│   │   ├── schema.prisma        # Prisma data models and PostgreSQL configuration
│   │   └── seed.js              # Database seed script (50 products, categories, users)
│   └── src/
│       ├── app.js               # Express application builder with middlewares
│       ├── config/              # Environment parser & Prisma client singleton
│       ├── controllers/         # Store and Auth HTTP handlers
│       ├── middleware/          # JWT authentication, RBAC, error handling, validation
│       ├── repositories/        # Database query abstractions
│       ├── routes/              # Express API route declarations
│       ├── services/            # Business logic (cart calculation, order checkout, analytics)
│       ├── utils/               # ApiError, formatters, and helpers
│       └── validators/          # Zod request validation schemas
│
├── css/
│   ├── pages.css                # Catalog, checkout, cart, & dashboard views
│   └── style.css                # Core design tokens, typography, grid, & navbar
│
├── js/
│   ├── auth.js                  # Client authentication & session handling
│   ├── cart.js                  # Cart UI state & price calculation
│   ├── catalog.js               # Dynamic filter, sort, & search engine
│   ├── checkout.js              # Multi-step checkout controller
│   ├── dashboard.js             # User account view & order timeline
│   ├── data.js                  # Unified API layer & client data adapter
│   ├── main.js                  # Global UI components (modals, toasts, loader)
│   └── product.js               # Single product detail view & reviews
│
└── [Storefront HTML Pages]
    ├── index.html               # Main landing page & curated collections
    ├── catalog.html             # Full catalog with responsive filter sidebar
    ├── item.html                # Product details with interactive gallery
    ├── cart.html                # Interactive shopping cart
    ├── checkout.html            # Secure address & payment checkout
    ├── wishlist.html            # Saved customer wishlist
    ├── dashboard.html           # Customer orders & profile dashboard
    ├── about.html               # Brand philosophy & craftsmanship story
    ├── contact.html             # Customer support & store locations
    ├── login.html               # Customer sign-in
    └── register.html            # New customer registration
```

---

<div align="center">
  <sub>Crafted with passion for <b>Furniture Haven</b>. Powered by Supabase & Vercel.</sub>
</div>
