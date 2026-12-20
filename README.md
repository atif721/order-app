# ShoeHub: Order System with Duplicate Protection

A small e-commerce order system built with React + TypeScript (frontend) and Express + TypeScript (backend). Placing an
order is safe even with fast repeated clicks, slow networks, offline retries, or page refreshes. Only one order is ever
created for one purchase.

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, shadcn/ui, React Router
- **Backend:** Node.js, Express, TypeScript
- **Database:** SQLite (better-sqlite3)
- **Package manager:** pnpm

## Features

- Product listing with cards and a navbar
- "Buy Now" opens a product page with details (left) and order form (right)
- Size selection and quantity (1 to 5)
- Server-side price calculation
- Duplicate order protection on both frontend and backend

## How Duplicate Protection Works

**Frontend**

- A `useRef` flag blocks fast repeated clicks before React state updates.
- Each purchase gets a unique `Idempotency-Key` (UUID), saved in `sessionStorage`, so refresh and retries use the same
  key.
- On network errors or 5xx responses, the same request is retried with the same key.
- After success, the order details are saved, so a refresh shows the completed order instead of a new form.

**Backend**

- The `Idempotency-Key` is stored with each order. If the same key comes again, the server returns the existing order
  (`200`) instead of creating a new one (`201`).
- A SHA-256 hash of the order details is stored. If the same key comes with different details, the server returns `422`.
- Saving happens inside a database transaction, and the key column is `UNIQUE`.
- The price is calculated on the server, never trusted from the client.

## Project Structure

```
order-app/
  backend/
    src/server.ts     Express API and SQLite logic
    orders.db         Created automatically on first run
  frontend/
    src/pages/Home.tsx        Product cards
    src/pages/Checkout.tsx    Product details and order form
    src/components/Navbar.tsx
    src/components/ui/        shadcn/ui components
```

## API

| Method | Endpoint        | Description                                        |
| ------ | --------------- | -------------------------------------------------- |
| GET    | `/api/products` | List all products                                  |
| POST   | `/api/orders`   | Place an order (requires `Idempotency-Key` header) |

Response codes for `POST /api/orders`:

| Code | Meaning                                                  |
| ---- | -------------------------------------------------------- |
| 201  | New order created                                        |
| 200  | Same key and same order, existing order returned         |
| 400  | Missing or invalid `Idempotency-Key`                     |
| 422  | Invalid input, or the key was used for a different order |
| 500  | Server error, retry with the same key                    |

## Running Locally

Requirements: Node.js 18+ and pnpm.

**Backend**

```bash
cd backend
pnpm install
pnpm dev
```

Runs on `http://localhost:8000`.

**Frontend** (in a new terminal)

```bash
cd frontend
pnpm install
pnpm dev
```

Open `http://localhost:5173`.

## Testing Duplicate Protection

1. Click "Place Order" several times quickly. Only one order is created.
2. Open DevTools → Network → set "Offline", click Place Order, then set "No throttling". Only one order is created.
3. Refresh after a successful order. The completed order is shown and no new order is created.
4. Send the same key with different data using curl. The server returns `422`.

Check the database:

```bash
sqlite3 backend/orders.db "SELECT * FROM orders;"
```

## Limitations

- `sessionStorage` is per browser tab. A new tab can place a new order.
- No user login or authentication.
- SQLite is suitable for small projects. Production should use PostgreSQL or MySQL.
- No stock management or payment integration.
- Idempotency keys are not expired or cleaned up.

## Design Decisions

- **Why both frontend and backend protection?** The frontend prevents accidental double clicks. The backend is the real
  guarantee, because network retries and direct API calls can bypass the UI.
- **Why a request hash?** It stops the same key from being reused for a different order.
- **Why a transaction and UNIQUE constraint?** They protect the database even if two identical requests arrive at the
  same time.
