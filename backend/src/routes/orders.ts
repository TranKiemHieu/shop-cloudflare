import { Hono } from 'hono';
import type { Env, Order, OrderItem, OrderStatus } from '../types';
import { ORDER_STATUSES } from '../types';
import { ok, fail, parseId, readJson, HttpError } from '../lib/http';
import { shippingFee } from '../lib/pricing';
import { requireAdmin } from '../middleware/admin';

const orders = new Hono<{ Bindings: Env }>();

type ItemInput = { product_id: number; quantity: number; size: string };

function str(v: unknown, field: string, max = 300): string {
  if (typeof v !== 'string' || !v.trim()) throw new HttpError(422, `Thiếu ${field}`);
  const s = v.trim();
  if (s.length > max) throw new HttpError(422, `${field} quá dài`);
  return s;
}

// POST /api/orders — place an order (public).
// Prices, names and the total come from the database, never from the client.
orders.post('/', async (c) => {
  const body = await readJson(c);
  const customer_name = str(body.customer_name, 'họ tên', 120);
  const email = str(body.email, 'email', 200);
  const phone = str(body.phone, 'số điện thoại', 20).replace(/\s/g, '');
  const address = str(body.address, 'địa chỉ');
  const city = str(body.city, 'tỉnh/thành phố', 100);
  const note = typeof body.note === 'string' && body.note.trim() ? body.note.trim().slice(0, 1000) : null;

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(c, 422, 'Email không hợp lệ');
  if (!/^[0-9]{9,11}$/.test(phone)) return fail(c, 422, 'Số điện thoại phải gồm 9–11 chữ số');

  if (!Array.isArray(body.items) || body.items.length === 0) return fail(c, 422, 'Giỏ hàng trống');
  if (body.items.length > 50) return fail(c, 422, 'Một đơn tối đa 50 dòng sản phẩm');

  // Merge duplicate lines (same product + size).
  const lines = new Map<string, ItemInput>();
  for (const raw of body.items as Record<string, unknown>[]) {
    const product_id = raw?.product_id;
    const quantity = raw?.quantity;
    const size = typeof raw?.size === 'string' ? raw.size : '';
    if (!Number.isInteger(product_id) || (product_id as number) <= 0) return fail(c, 422, 'product_id không hợp lệ');
    if (!Number.isInteger(quantity) || (quantity as number) < 1 || (quantity as number) > 99) {
      return fail(c, 422, 'Số lượng mỗi sản phẩm phải từ 1 đến 99');
    }
    const key = `${product_id}|${size}`;
    const prev = lines.get(key);
    lines.set(key, { product_id: product_id as number, size, quantity: (prev?.quantity ?? 0) + (quantity as number) });
  }

  const ids = [...new Set([...lines.values()].map((l) => l.product_id))];
  const found = await c.env.DB
    .prepare(`SELECT id, name, price, stock, sizes FROM products WHERE id IN (${ids.map(() => '?').join(',')})`)
    .bind(...ids)
    .all<{ id: number; name: string; price: number; stock: number; sizes: string }>();
  const byId = new Map(found.results.map((p) => [p.id, p]));

  const needed = new Map<number, number>();
  const items: { product_id: number; product_name: string; price: number; quantity: number; size: string | null }[] = [];
  for (const l of lines.values()) {
    const p = byId.get(l.product_id);
    if (!p) return fail(c, 422, `Sản phẩm #${l.product_id} không còn bán`);
    let sizes: string[] = [];
    try { sizes = JSON.parse(p.sizes ?? '[]'); } catch { /* no sizes */ }
    if (sizes.length > 0 && !sizes.includes(l.size)) return fail(c, 422, `“${p.name}” không có size ${l.size || '(trống)'}`);
    needed.set(p.id, (needed.get(p.id) ?? 0) + l.quantity);
    items.push({ product_id: p.id, product_name: p.name, price: p.price, quantity: l.quantity, size: l.size || null });
  }
  for (const [id, qty] of needed) {
    const p = byId.get(id)!;
    if (p.stock < qty) {
      return fail(c, 409, p.stock === 0 ? `“${p.name}” đã hết hàng` : `“${p.name}” chỉ còn ${p.stock} sản phẩm`);
    }
  }

  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const shipping_fee = shippingFee(subtotal);
  const total = subtotal + shipping_fee;

  const order = await c.env.DB.prepare(`
    INSERT INTO orders (customer_name, email, phone, address, city, total, note)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    RETURNING *
  `).bind(customer_name, email, phone, address, city, total, note).first<Order>();
  const orderId = order!.id;

  // Items + stock in one transaction.
  try {
    await c.env.DB.batch([
      ...items.map((i) =>
        c.env.DB.prepare('INSERT INTO order_items (order_id, product_id, product_name, quantity, price, size) VALUES (?, ?, ?, ?, ?, ?)')
          .bind(orderId, i.product_id, i.product_name, i.quantity, i.price, i.size)),
      ...[...needed].map(([id, qty]) =>
        c.env.DB.prepare('UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?').bind(qty, id)),
    ]);
  } catch (err) {
    await c.env.DB.prepare('DELETE FROM orders WHERE id = ?').bind(orderId).run();
    throw err;
  }

  const saved = await c.env.DB.prepare('SELECT * FROM order_items WHERE order_id = ?').bind(orderId).all<OrderItem>();
  c.header('Location', `/api/orders/${orderId}`);
  return ok(c, { ...order!, items: saved.results, subtotal, shipping_fee }, {}, 201);
});

// GET /api/orders (admin)
orders.get('/', requireAdmin, async (c) => {
  const status = c.req.query('status');
  if (status && !ORDER_STATUSES.includes(status as OrderStatus)) return fail(c, 400, 'Trạng thái không hợp lệ');
  const rows = status
    ? await c.env.DB.prepare('SELECT * FROM orders WHERE status = ? ORDER BY created_at DESC, id DESC').bind(status).all<Order>()
    : await c.env.DB.prepare('SELECT * FROM orders ORDER BY created_at DESC, id DESC').all<Order>();
  return ok(c, rows.results, { total: rows.results.length });
});

// GET /api/orders/:id (admin)
orders.get('/:id', requireAdmin, async (c) => {
  const id = parseId(c.req.param('id'));
  const order = await c.env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first<Order>();
  if (!order) return fail(c, 404, 'Không tìm thấy đơn hàng');
  const items = await c.env.DB.prepare('SELECT * FROM order_items WHERE order_id = ?').bind(id).all<OrderItem>();
  return ok(c, { ...order, items: items.results });
});

// PATCH /api/orders/:id { status } (admin)
// Cancelling returns the items to stock; re-opening a cancelled order takes them again.
orders.patch('/:id', requireAdmin, async (c) => {
  const id = parseId(c.req.param('id'));
  const body = await readJson(c);
  const status = body.status as OrderStatus;
  if (!ORDER_STATUSES.includes(status)) {
    return fail(c, 422, `status phải là một trong: ${ORDER_STATUSES.join(', ')}`);
  }

  const order = await c.env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first<Order>();
  if (!order) return fail(c, 404, 'Không tìm thấy đơn hàng');

  const stmts = [c.env.DB.prepare('UPDATE orders SET status = ? WHERE id = ?').bind(status, id)];
  const wasCancelled = order.status === 'cancelled';
  const nowCancelled = status === 'cancelled';
  if (wasCancelled !== nowCancelled) {
    const sign = nowCancelled ? '+' : '-';
    stmts.push(c.env.DB.prepare(`
      UPDATE products SET stock = MAX(0, stock ${sign} (
        SELECT COALESCE(SUM(quantity), 0) FROM order_items WHERE order_id = ? AND product_id = products.id
      ))
      WHERE id IN (SELECT product_id FROM order_items WHERE order_id = ?)
    `).bind(id, id));
  }
  await c.env.DB.batch(stmts);

  const updated = await c.env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first<Order>();
  return ok(c, updated!);
});

export default orders;
