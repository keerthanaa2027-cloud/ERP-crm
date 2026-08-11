# Mini ERP + CRM Operations Portal

A small internal ops portal for a wholesale/distribution company: customer CRM, product & inventory management, and a sales challan flow with real stock-control business logic.

## Architecture

- **Backend:** Node.js + TypeScript + Express, Prisma ORM, PostgreSQL. JWT auth with 4 roles (ADMIN, SALES, WAREHOUSE, ACCOUNTS). Role checks are done via `requireRole()` middleware per route.
- **Frontend:** React + TypeScript + Vite + Tailwind CSS, React Router, Axios (JWT attached via interceptor).
- **Database:** PostgreSQL (Neon free tier recommended). Schema in `backend/prisma/schema.prisma`.
- **Deployment:** Backend → Render (Node web service). Frontend → Vercel (static Vite build). DB → Neon.

### Key business logic
- Sales challans are always created as **DRAFT**. Confirming a challan is the *only* action that reduces stock — this happens inside a Prisma DB transaction that (1) checks every line item has enough stock, (2) only then decrements stock and writes a `StockMovement` row per item, (3) flips the challan to CONFIRMED. If any item is short, the whole transaction is rolled back and a clear error is returned — stock can never go negative.
- Each challan line item stores a **snapshot** of the product name, SKU, and unit price at the time it was added, so later edits to the product catalog don't silently rewrite historical challans.
- Product `stock` is never edited directly via a generic "update product" call — it only changes through `POST /products/:id/stock-movements` or challan confirmation, so the `StockMovement` log always reflects true history.

## Local Setup

### Prerequisites
- Node.js 18+
- A PostgreSQL database (local, or a free Neon/Supabase instance)

### Backend
```bash
cd backend
cp .env.example .env
# edit .env: set DATABASE_URL to your Postgres connection string, set JWT_SECRET
npm install
npx prisma migrate dev --name init
npm run seed        # creates one test login per role + 2 sample products
npm run dev          # starts on http://localhost:4000
```

### Frontend
```bash
cd frontend
cp .env.example .env
# edit .env: VITE_API_URL=http://localhost:4000
npm install
npm run dev          # starts on http://localhost:5173
```

## Environment Variables

**backend/.env**
| Variable | Description |
|---|---|
| `DATABASE_URL` | Postgres connection string (Neon requires `?sslmode=require`) |
| `JWT_SECRET` | Any long random string, used to sign JWTs |
| `PORT` | Defaults to 4000 |
| `CORS_ORIGIN` | Comma-separated list of allowed frontend origins |

**frontend/.env**
| Variable | Description |
|---|---|
| `VITE_API_URL` | URL of the deployed/local backend |

## Test Login Credentials
All created by `npm run seed`, password is the same for all: **Password123!**

| Role | Email |
|---|---|
| Admin | admin@erp.test |
| Sales | sales@erp.test |
| Warehouse | warehouse@erp.test |
| Accounts | accounts@erp.test |

## Deployment (all free tier, browser-only — no local machine required)

1. **Database — Neon**: create a free project at neon.tech, copy the pooled connection string into `DATABASE_URL`.
2. **Backend — Render**: New → Web Service → connect this GitHub repo, root directory `backend`, build command `npm install && npm run build && npx prisma migrate deploy`, start command `npm start`. Add the same env vars as `.env.example`.
3. **Frontend — Vercel**: New Project → import this GitHub repo, root directory `frontend`, framework preset Vite. Add `VITE_API_URL` = your Render backend URL.
4. Update the backend's `CORS_ORIGIN` env var to include the deployed Vercel URL, then redeploy the backend.
5. SSH/shell into the Render service (or run once locally against the prod `DATABASE_URL`) to run `npm run seed` and create the four test logins.

## API Overview
See `postman_collection.json` for every endpoint with example request bodies. Base routes:
- `POST /auth/login`, `GET /auth/me`
- `GET/POST /customers`, `GET/PUT /customers/:id`, `POST /customers/:id/followups`
- `GET/POST /products`, `GET/PUT /products/:id`, `POST /products/:id/stock-movements`
- `GET/POST /challans`, `GET/PUT /challans/:id`, `POST /challans/:id/confirm`, `POST /challans/:id/cancel`

All list endpoints support `?page=&limit=`; customers/products support `?search=`.

## Assumptions
- "Simple JWT-based authentication" was used exactly as the brief allows — no refresh tokens, single access token valid 12h.
- AWS deployment was treated as bonus/optional per the brief; Render + Vercel + Neon were used instead as free, browser-manageable equivalents.
- A CONFIRMED challan cannot be cancelled directly (since stock has already moved) — a stock-return movement is the documented way to reverse it.

## Known Limitations
- No invoice generation / PDF export yet (listed as bonus in the brief).
- No product image upload to S3 (bonus).
- No automated test suite — time was prioritized on core business logic and the confirm-challan transaction correctness.
- Docker setup and GitHub Actions CI were not included given the 48-hour window (both listed as bonus).
