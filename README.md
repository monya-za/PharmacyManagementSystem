# Pharmacy Management System — REST API

Backend-only RESTful API for managing a pharmacy's inventory, categories, suppliers, staff authentication/authorization, atomic sales transactions, and admin dashboard summaries. Built with **Node.js (CommonJS)**, **Express**, **Prisma 6**, and **PostgreSQL**.

---

## Tech Stack

- **Runtime:** Node.js (CommonJS)
- **Framework:** Express
- **ORM & Migrations:** Prisma 6 (`prisma@6`, `@prisma/client@6`)
- **Database:** PostgreSQL
- **Authentication & Security:** `bcrypt`, `jsonwebtoken`, `helmet`, `cors`
- **Validation:** `zod`
- **Testing:** `node:test` + `supertest`

---

## Project Structure

```text
pharmacy-management-system/
├── prisma/
│   ├── migrations/              # Prisma SQL migrations (+ PostgreSQL CHECK constraints)
│   ├── schema.prisma            # Models: User, Category, Supplier, Medicine, Sale, SaleItem
│   └── seed.js                  # Safe seed script for initial users, categories, suppliers, medicines
├── postman/
│   └── pharmacy-management-api.postman_collection.json
├── src/
│   ├── config/
│   │   ├── env.js               # Environment variable validation & config
│   │   └── prisma.js            # Shared PrismaClient instance
│   ├── controllers/             # HTTP request/response handlers
│   ├── middlewares/             # JWT auth, role authorization, Zod validation, 404 & error handlers
│   ├── routes/                  # Express v1 route definitions
│   ├── services/                # Business logic & Prisma $transaction operations
│   ├── utils/                   # AppError, asyncHandler, JSON serializers
│   ├── validators/              # Zod request schemas
│   ├── app.js                   # Express app wiring
│   └── server.js                # HTTP server entry point & graceful shutdown
├── tests/
│   └── api.test.js              # Automated integration tests
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## Prerequisites

- **Node.js** v20+ (tested on Node v24.19.0)
- **PostgreSQL** 14+ running locally or remotely
- **npm**

---

## Setup & Installation

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env` and update the values for your PostgreSQL instance and JWT secret:

```bash
cp .env.example .env
```

Example `.env`:

```env
PORT=3000
NODE_ENV=development
DATABASE_URL="postgresql://postgres:your_password@localhost:5432/pharmacy_management?schema=public"
JWT_SECRET="your-super-secret-jwt-key"
JWT_EXPIRES_IN="1d"
BCRYPT_SALT_ROUNDS=10
```

### 3. Run Prisma migrations & seed the database

Make sure the target PostgreSQL database exists (or Prisma `migrate dev` can create it if your user has permissions), then run:

```bash
npx prisma migrate dev
npx prisma db seed
```

#### Seeded Accounts (for development/testing)

| Role    | Email                      | Password        |
| ------- | -------------------------- | --------------- |
| ADMIN   | `admin@pharmacy.local`     | `Admin@123456`  |
| CASHIER | `cashier@pharmacy.local`   | `Cashier@123456`|

### 4. Start the server

```bash
# Development mode (auto-reload with nodemon)
npm run dev

# Production mode
npm start
```

The API will listen on `http://localhost:3000`.

---

## Running Automated Tests

```bash
npm test
```

Tests verify:
- Public active medicine listing & search
- Valid login (JWT + safe user payload without `passwordHash`) and invalid login (`401`)
- Missing token (`401`) and role-based access control (`403` for `CASHIER` on admin routes)
- Validation errors (`400`) on negative prices/quantities and duplicate barcode (`409`)
- Insufficient stock rejection (`400`) and full `$transaction` rollback on multi-item failure
- Sale visibility scoping (`CASHIER` sees own sales, `ADMIN` sees all)
- Soft delete (`DELETE /api/v1/medicines/:id`) and `404` on non-existent IDs

---

## API Endpoints (`/api/v1`)

| Method | Endpoint                  | Access          | Description |
| ------ | ------------------------- | --------------- | ----------- |
| GET    | `/api/v1/health`          | Public          | API & PostgreSQL connectivity health check |
| GET    | `/api/v1/medicines`       | Public          | List active medicines (`?search=`, `?categoryId=`, `?page=`, `?limit=`) |
| GET    | `/api/v1/medicines/:id`   | Public          | Get active medicine details |
| POST   | `/api/v1/medicines`       | `ADMIN`         | Create a new medicine |
| PATCH  | `/api/v1/medicines/:id`   | `ADMIN`         | Update medicine details |
| DELETE | `/api/v1/medicines/:id`   | `ADMIN`         | Soft-disable a medicine (`isActive = false`) |
| POST   | `/api/v1/auth/register`   | `ADMIN`         | Create a new staff user (`ADMIN` or `CASHIER`) |
| POST   | `/api/v1/auth/login`      | Public          | Authenticate & receive JWT |
| GET    | `/api/v1/auth/me`         | Authenticated   | Get current logged-in user profile |
| GET    | `/api/v1/categories`      | Public          | List medicine categories |
| POST   | `/api/v1/categories`      | `ADMIN`         | Create a new category |
| GET    | `/api/v1/suppliers`       | Authenticated   | List suppliers |
| POST   | `/api/v1/suppliers`       | `ADMIN`         | Create a new supplier |
| POST   | `/api/v1/sales`           | `ADMIN`/`CASHIER` | Create an invoice atomically via `prisma.$transaction` |
| GET    | `/api/v1/sales`           | `ADMIN`/`CASHIER` | List all sales (`ADMIN`) or own sales (`CASHIER`) |
| GET    | `/api/v1/sales/:id`       | `ADMIN`/`CASHIER` | Get single invoice details (scoped by role) |
| GET    | `/api/v1/dashboard/summary` | `ADMIN`       | JSON dashboard summary (inventory alerts, revenue, top sellers) |

---

## Postman Collection

Import [`postman/pharmacy-management-api.postman_collection.json`](postman/pharmacy-management-api.postman_collection.json) into Postman.  
Run **Login as ADMIN** and **Login as CASHIER** first — test scripts automatically save `adminToken` and `cashierToken` to collection variables.

---

## Request Lifecycle Walkthrough (Route → Controller → Service → Prisma → Response)

Example: `POST /api/v1/sales`

1. **Route (`src/routes/sale.routes.js`)**: Applies `authenticate` (verifies Bearer JWT & attaches `req.user`), `authorize('ADMIN', 'CASHIER')`, and `validate(createSaleSchema)` (ensures non-empty `items` array with positive integer `medicineId` and `quantity`), then calls `saleController.createSale`.
2. **Controller (`src/controllers/sale.controller.js`)**: Extracts `req.user.id` and `req.validated.body.items`, delegates to `saleService.createSale`, and returns `201 Created` JSON.
3. **Service (`src/services/sale.service.js`)**: Merges duplicate `medicineId` entries and opens `prisma.$transaction(async (tx) => { ... })`. For each item, it verifies the medicine exists and `isActive === true`, performs an atomic `tx.medicine.updateMany` requiring `stockQuantity >= quantity` to decrement stock, calculates `unitPrice` and `subtotal` using the medicine's current `sellingPrice`, and creates the `Sale` and nested `SaleItem`s with a unique `invoiceNumber`. If any item fails, the entire transaction rolls back automatically.
4. **Error Middleware (`src/middlewares/error.middleware.js`)**: Catches `AppError` or Prisma errors (`P2002` → `409`, `P2025` → `404`) and returns a consistent JSON error response.
