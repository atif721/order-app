import express from "express";
import cors from "cors";
import Database from "better-sqlite3";
import crypto from "node:crypto";

const PORT = Number(process.env.PORT) || 8000;

type Product = {
  id: number;
  name: string;
  price: number;
  color: string;
  description: string;
  sizes: number[];
};

type OrderInput = {
  productId: number;
  size: number;
  quantity: number;
  name: string;
};

type OrderRow = {
  id: number;
  idem_key: string;
  request_hash: string;
  product_id: number;
  size: number;
  quantity: number;
  customer_name: string;
  total: number;
};

type SaveResult = {
  kind: "created" | "replay" | "mismatch";
  row: OrderRow;
};

// hardcoed products here
const products: Product[] = [
  {
    id: 1,
    name: "Air Runner",
    price: 2500,
    color: "#dbeafe",
    description: "Lightweight daily running shoe with breathable mesh.",
    sizes: [39, 40, 41, 42, 43],
  },
  {
    id: 2,
    name: "Court Classic",
    price: 3200,
    color: "#fef3c7",
    description: "Clean white leather sneaker for everyday style.",
    sizes: [39, 40, 41, 42, 43, 44],
  },
  {
    id: 3,
    name: "Trail Blazer",
    price: 3800,
    color: "#dcfce7",
    description: "Grippy outsole built for rough trails and wet ground.",
    sizes: [40, 41, 42, 43, 44],
  },
  {
    id: 4,
    name: "Urban Slip-On",
    price: 1900,
    color: "#fce7f3",
    description: "No laces, easy to wear, comfortable all day.",
    sizes: [38, 39, 40, 41, 42, 43],
  },
  {
    id: 5,
    name: "Street High",
    price: 4200,
    color: "#ede9fe",
    description: "High-top design with cushioned ankle support.",
    sizes: [40, 41, 42, 43],
  },
  {
    id: 6,
    name: "Sprint Pro",
    price: 4800,
    color: "#ffedd5",
    description: "Performance racing shoe with responsive foam.",
    sizes: [39, 40, 41, 42, 43, 44, 45],
  },
];

// orders.db file creating
const db = new Database("orders.db");
db.exec(`
  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    idem_key TEXT UNIQUE NOT NULL,
    request_hash TEXT NOT NULL,
    product_id INTEGER NOT NULL,
    size INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    customer_name TEXT NOT NULL,
    total INTEGER NOT NULL
  )
`);

const findByKey = db.prepare<[string], OrderRow>("SELECT * FROM orders WHERE idem_key = ?");
const findById = db.prepare<[number], OrderRow>("SELECT * FROM orders WHERE id = ?");
const insertOrder = db.prepare(`
  INSERT INTO orders (idem_key, request_hash, product_id, size, quantity, customer_name, total)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);

// Transaction: for a single order a single key will work here
const saveOrder = db.transaction((key: string, hash: string, order: OrderInput, total: number): SaveResult => {
  const existing = findByKey.get(key);
  if (existing) {
    return {
      kind: existing.request_hash === hash ? "replay" : "mismatch",
      row: existing,
    };
  }

  const info = insertOrder.run(key, hash, order.productId, order.size, order.quantity, order.name, total);
  const row = findById.get(Number(info.lastInsertRowid)) as OrderRow;
  return { kind: "created", row };
});

// a validation helping function
function parseOrder(body: any): { ok: true; order: OrderInput; total: number } | { ok: false; error: string } {
  const productId = Number(body?.productId);
  const size = Number(body?.size);
  const quantity = Number(body?.quantity);
  const name = String(body?.name ?? "").trim();

  const product = products.find((p) => p.id === productId);
  if (!product) return { ok: false, error: "Product not found" };
  if (!product.sizes.includes(size)) return { ok: false, error: "Invalid size" };
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 5) {
    return { ok: false, error: "Quantity must be between 1 and 5" };
  }
  if (!name) return { ok: false, error: "Name is required" };

  return {
    ok: true,
    order: { productId, size, quantity, name },
    total: product.price * quantity, // price calculating from server
  };
}

// order info's fingerprint: to catch different info coming for the same key
function hashOrder(o: OrderInput): string {
  const data = JSON.stringify([o.productId, o.size, o.quantity, o.name]);
  return crypto.createHash("sha256").update(data).digest("hex");
}

function toResponse(row: OrderRow) {
  const product = products.find((p) => p.id === row.product_id);
  return {
    orderId: row.id,
    productName: product?.name ?? "Unknown",
    size: row.size,
    quantity: row.quantity,
    total: row.total,
    customerName: row.customer_name,
  };
}

// app declaration
const app = express();
app.use(cors({ origin: process.env.FRONTEND_URL ?? "http://localhost:5173" }));
app.use(express.json());

app.get("/api/products", (_req, res) => {
  res.json(products);
});

app.post("/api/orders", (req, res) => {
  const key = req.get("Idempotency-Key") ?? "";
  if (!/^[A-Za-z0-9-]{16,64}$/.test(key)) {
    return res.status(400).json({ error: "Invalid Idempotency-Key" });
  }

  const parsed = parseOrder(req.body);
  if (!parsed.ok) {
    return res.status(422).json({ error: parsed.error });
  }

  const hash = hashOrder(parsed.order);

  try {
    const result = saveOrder(key, hash, parsed.order, parsed.total);

    if (result.kind === "mismatch") {
      return res.status(422).json({ error: "This key was used for a different order" });
    }

    // for new order 201 and previous order 200
    const status = result.kind === "created" ? 201 : 200;
    return res.status(status).json(toResponse(result.row));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error, retry with the same key" });
  }
});

app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});
