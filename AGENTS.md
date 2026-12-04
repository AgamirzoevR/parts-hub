# Repository notes

PartsHub: a demo mobile-phone spare parts shop. Go API in `backend/`, React + TypeScript SPA in `frontend/`.

## Commands

- Database: `docker compose up -d postgres` (or a local PostgreSQL). `DATABASE_URL` defaults to `postgres://postgres:postgres@localhost:5432/partshub?sslmode=disable`.
- Backend (port `8080`, override with `PORT`): `cd backend && go run .` — applies `schema.sql` and seeds the catalog when `products` is empty.
- Backend tests: `cd backend && go test ./...` (all tests are `*_test.go` in `backend/`). Integration tests are skipped unless `TEST_DATABASE_URL` is set; they **truncate** that database, so point it at a separate one.
- Frontend (port `5173`): `cd frontend && npm install && npm run dev` — Vite proxies `/api` to `localhost:8080`.
- Frontend tests: `cd frontend && npm test` (Vitest + Testing Library, jsdom); coverage via `npm run test:coverage`.
- Frontend build: `cd frontend && npm run build` (runs `tsc --noEmit` first).

Go is installed at `C:\Program Files\Go\bin` in this environment but may not be on `PATH` in a fresh shell — call `go.exe` with the full path if `go` is "not found".

## Facts that are easy to get wrong

- The API depends on `github.com/jackc/pgx/v5` only. Keep `go.mod` free of other dependencies; `go mod tidy` must stay clean.
- Money is whole rubles (`int`), computed server-side. Never trust prices or totals from the client; order creation re-reads products and decrements stock inside one transaction with `FOR UPDATE`.
- Order IDs come from the PostgreSQL sequence `order_number_seq` and are formatted `ORD-%04d`. Failed transactions leave gaps in the sequence — that is fine.
- Delivery: 350 ₽, free from 5 000 ₽ — `backend/store.go` (`deliveryCost`, `freeDeliveryFrom`, `deliveryFor`) and `frontend/src/format.ts` (`DELIVERY_COST`, `FREE_DELIVERY_FROM`). Change both together.
- Search uses the `products.search_text` column, lower-cased in Go by `searchText`. Do not switch it to SQL `lower()`: with a `C`-locale database Cyrillic does not get case-folded. Re-seed or update `search_text` if products are inserted by hand.
- Cart is client-side in `localStorage` keyed `partshub-cart-v1`; order IDs are in `partshub-orders-v1`. `/orders` lists IDs the browser remembers, not all orders in the database.
- API responses: products list is `{items, total}`; errors are `{error}` with 400/404/405/409/422/500. Tests in `backend/server_test.go` pin these statuses with a fake `Shop`; DB behaviour lives in `backend/store_db_test.go`.
- Migrations are a single idempotent `schema.sql` applied on every start (`ALTER TABLE ... ADD COLUMN IF NOT EXISTS` included). There is no migration tool.
- UI is Russian-language; keep new user-facing strings Russian and consistent with existing tone.
- TypeScript is strict (`tsconfig.json`); tests live next to the code as `*.test.ts(x)` and mock `src/api.ts` with `vi.mock`.

## Repository layout

- This repository contains only the application. The Hexlet project check (`hexlet-check.yml`) and its generated files live in a separate repository, `ai-for-developers-project-386`; do not copy them here.
