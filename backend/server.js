import express from "express";
import cors from "cors";
import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { nanoid } from "nanoid";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 4000;
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || "http://localhost:5173";
app.use(cors({ origin: ALLOWED_ORIGIN }));

const dataDir = path.join(__dirname, "data");
const menuPath = path.join(dataDir, "menu.json");
const ordersPath = path.join(dataDir, "orders.json");

const readJSON = (p, fallback) => {
  try { return JSON.parse(fs.readFileSync(p, "utf-8")); }
  catch { return fallback; }
};
const writeJSON = (p, data) => fs.writeFileSync(p, JSON.stringify(data, null, 2));

// Ensure files exist
if (!fs.existsSync(menuPath)) writeJSON(menuPath, { categories: [] });
if (!fs.existsSync(ordersPath)) writeJSON(ordersPath, []);

// Routes
app.get("/api/health", (_, res) => res.json({ ok: true, time: new Date().toISOString() }));

app.get("/api/menu", (_, res) => {
  const menu = readJSON(menuPath, { categories: [] });
  res.json(menu);
});

app.post("/api/orders", (req, res) => {
  const { items, customer } = req.body || {};
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "Items required" });
  }
  const id = nanoid(8);
  const createdAt = new Date().toISOString();
  const order = {
    id,
    items,
    customer: customer || {},
    status: "preparing",
    createdAt,
    updatedAt: createdAt
  };
  const orders = readJSON(ordersPath, []);
  orders.push(order);
  writeJSON(ordersPath, orders);
  res.status(201).json({ id, status: order.status });
});

app.get("/api/orders/:id", (req, res) => {
  const orders = readJSON(ordersPath, []);
  const order = orders.find(o => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: "Not found" });
  res.json(order);
});

app.patch("/api/orders/:id/status", (req, res) => {
  const { status } = req.body || {};
  const valid = ["preparing", "out-for-delivery", "delivered", "cancelled"];
  if (!valid.includes(status)) {
    return res.status(400).json({ error: "Invalid status", valid });
  }
  const orders = readJSON(ordersPath, []);
  const idx = orders.findIndex(o => o.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Not found" });
  orders[idx].status = status;
  orders[idx].updatedAt = new Date().toISOString();
  writeJSON(ordersPath, orders);
  res.json(orders[idx]);
});

// Seed endpoint (optional)
app.post("/api/admin/seed-menu", (req, res) => {
  const { menu } = req.body || {};
  if (!menu) return res.status(400).json({ error: "menu required" });
  writeJSON(menuPath, menu);
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`Backend listening on http://localhost:${PORT}`);
});
