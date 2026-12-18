import { Hono } from 'hono';
import type { Env, ProductRow } from '../types';
import { ok, fail, parseId, readJson, intQuery, HttpError } from '../lib/http';
import { PRODUCT_SELECT, toProductDTO } from '../lib/products';
import { requireAdmin } from '../middleware/admin';

const products = new Hono<{ Bindings: Env }>();

const origin = (url: string) => new URL(url).origin;

type ProductFields = {
  name: string;
  description: string | null;
  price: number;
  original_price: number | null;
  image_data: string | null;
  category_id: number | null;
  stock: number;
  sizes: string; // JSON
  is_featured: number;
};

/**
 * Validates a product body. With `partial`, missing fields are left out
 * (PATCH); otherwise name and price are required (POST).
 */
function validateProduct(body: Record<string, unknown>, partial: boolean): Partial<ProductFields> {
  const out: Partial<ProductFields> = {};
  const has = (k: string) => body[k] !== undefined;
  const bad = (msg: string): never => { throw new HttpError(422, msg); };

  if (has('name') || !partial) {
    if (typeof body.name !== 'string' || !body.name.trim()) bad('Tên sản phẩm là bắt buộc');
    out.name = (body.name as string).trim();
  }
  if (has('price') || !partial) {
    if (typeof body.price !== 'number' || !Number.isFinite(body.price) || body.price <= 0) bad('Giá bán phải là số lớn hơn 0');
    out.price = body.price as number;
  }
  if (has('description')) {
    if (body.description !== null && typeof body.description !== 'string') bad('Mô tả phải là chuỗi');
    out.description = (body.description as string | null)?.trim() || null;
  }
  if (has('original_price')) {
    const v = body.original_price;
    if (v !== null && (typeof v !== 'number' || !Number.isFinite(v) || v <= 0)) bad('Giá gốc phải là số lớn hơn 0');
    out.original_price = v as number | null;
  }
  if (has('image_data')) {
    const v = body.image_data;
    if (v !== null && typeof v !== 'string') bad('Ảnh phải là đường dẫn hoặc data URL');
    if (typeof v === 'string' && v && !/^(https?:\/\/|data:image\/)/.test(v)) bad('Ảnh phải là đường dẫn http(s) hoặc data:image');
    out.image_data = (v as string | null) || null;
  }
  if (has('category_id')) {
    const v = body.category_id;
    if (v !== null && !Number.isInteger(v)) bad('category_id phải là số nguyên');
    out.category_id = v as number | null;
  }
  if (has('stock') || !partial) {
    const v = body.stock ?? 0;
    if (!Number.isInteger(v) || (v as number) < 0) bad('Tồn kho phải là số nguyên không âm');
    out.stock = v as number;
  }
  if (has('sizes') || !partial) {
    const v = body.sizes ?? [];
    if (!Array.isArray(v) || v.some((s) => typeof s !== 'string' || !s.trim())) bad('sizes phải là mảng chuỗi');
    out.sizes = JSON.stringify([...new Set((v as string[]).map((s) => s.trim()))]);
  }
  if (has('is_featured') || !partial) {
    const v = body.is_featured ?? false;
    if (typeof v !== 'boolean') bad('is_featured phải là true/false');
    out.is_featured = v ? 1 : 0;
  }

  if (out.price !== undefined && out.original_price != null && out.original_price < out.price) {
    bad('Giá gốc phải lớn hơn hoặc bằng giá bán');
  }
  return out;
}

async function getRow(db: D1Database, id: number) {
  return db.prepare(`${PRODUCT_SELECT} WHERE p.id = ?`).bind(id).first<ProductRow>();
}

async function assertCategory(db: D1Database, id: number | null | undefined) {
  if (id == null) return;
  const found = await db.prepare('SELECT id FROM categories WHERE id = ?').bind(id).first();
  if (!found) throw new HttpError(422, 'Danh mục không tồn tại');
}

// GET /api/products?category=&featured=&search=&page=&limit=
products.get('/', async (c) => {
  const { category, featured, search } = c.req.query();
  const page = intQuery(c.req.query('page'), 1, 1, 10_000, 'page');
  const limit = intQuery(c.req.query('limit'), 12, 1, 100, 'limit');
  if (featured !== undefined && featured !== 'true' && featured !== 'false') {
    return fail(c, 400, 'Tham số featured phải là true hoặc false');
  }

  let where = ' WHERE 1=1';
  const params: (string | number)[] = [];
  if (category) { where += ' AND c.slug = ?'; params.push(category); }
  if (featured === 'true') where += ' AND p.is_featured = 1';
  if (featured === 'false') where += ' AND p.is_featured = 0';
  if (search?.trim()) {
    where += ' AND (p.name LIKE ? OR p.description LIKE ?)';
    const q = `%${search.trim()}%`;
    params.push(q, q);
  }

  const count = await c.env.DB
    .prepare(`SELECT COUNT(*) AS total FROM products p LEFT JOIN categories c ON p.category_id = c.id${where}`)
    .bind(...params)
    .first<{ total: number }>();

  const rows = await c.env.DB
    .prepare(`${PRODUCT_SELECT}${where} ORDER BY p.is_featured DESC, p.created_at DESC, p.id DESC LIMIT ? OFFSET ?`)
    .bind(...params, limit, (page - 1) * limit)
    .all<ProductRow>();

  const o = origin(c.req.url);
  return ok(c, rows.results.map((r) => toProductDTO(r, o)), { total: count?.total ?? 0, page, limit });
});

// GET /api/products/:id
products.get('/:id', async (c) => {
  const row = await getRow(c.env.DB, parseId(c.req.param('id')));
  if (!row) return fail(c, 404, 'Không tìm thấy sản phẩm');
  return ok(c, toProductDTO(row, origin(c.req.url)));
});

// GET /api/products/:id/image — serves uploaded (data URL) images as binary
products.get('/:id/image', async (c) => {
  const id = parseId(c.req.param('id'));
  const row = await c.env.DB.prepare('SELECT image_data FROM products WHERE id = ?').bind(id).first<{ image_data: string | null }>();
  const data = row?.image_data;
  if (!data) return fail(c, 404, 'Sản phẩm không có ảnh');
  if (!data.startsWith('data:')) return c.redirect(data, 302);

  const m = /^data:([^;,]+)(;base64)?,(.*)$/s.exec(data);
  if (!m) return fail(c, 500, 'Ảnh lưu trong cơ sở dữ liệu bị hỏng');
  const bytes: Uint8Array<ArrayBuffer> = m[2]
    ? Uint8Array.from(atob(m[3]), (ch) => ch.charCodeAt(0))
    : new Uint8Array(new TextEncoder().encode(decodeURIComponent(m[3])));
  return c.body(bytes, 200, {
    'Content-Type': m[1],
    'Cache-Control': 'public, max-age=300',
  });
});

// POST /api/products (admin)
products.post('/', requireAdmin, async (c) => {
  const f = validateProduct(await readJson(c), false) as ProductFields;
  await assertCategory(c.env.DB, f.category_id);

  const res = await c.env.DB.prepare(`
    INSERT INTO products (name, description, price, original_price, image_data, category_id, stock, sizes, is_featured)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    f.name, f.description ?? null, f.price, f.original_price ?? null, f.image_data ?? null,
    f.category_id ?? null, f.stock, f.sizes, f.is_featured,
  ).run();

  const id = res.meta.last_row_id;
  const row = await getRow(c.env.DB, id);
  c.header('Location', `/api/products/${id}`);
  return ok(c, toProductDTO(row!, origin(c.req.url)), {}, 201);
});

// PATCH /api/products/:id (admin) — partial update, only sent fields change
products.patch('/:id', requireAdmin, async (c) => {
  const id = parseId(c.req.param('id'));
  const f = validateProduct(await readJson(c), true);

  const existing = await getRow(c.env.DB, id);
  if (!existing) return fail(c, 404, 'Không tìm thấy sản phẩm');

  const price = f.price ?? existing.price;
  const original = f.original_price !== undefined ? f.original_price : existing.original_price;
  if (original != null && original < price) return fail(c, 422, 'Giá gốc phải lớn hơn hoặc bằng giá bán');
  await assertCategory(c.env.DB, f.category_id);

  const keys = Object.keys(f) as (keyof ProductFields)[];
  if (keys.length > 0) {
    await c.env.DB
      .prepare(`UPDATE products SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`)
      .bind(...keys.map((k) => f[k] ?? null), id)
      .run();
  }

  const row = await getRow(c.env.DB, id);
  return ok(c, toProductDTO(row!, origin(c.req.url)));
});

// DELETE /api/products/:id (admin)
products.delete('/:id', requireAdmin, async (c) => {
  const id = parseId(c.req.param('id'));
  const existing = await c.env.DB.prepare('SELECT id FROM products WHERE id = ?').bind(id).first();
  if (!existing) return fail(c, 404, 'Không tìm thấy sản phẩm');

  const used = await c.env.DB.prepare('SELECT COUNT(*) AS n FROM order_items WHERE product_id = ?').bind(id).first<{ n: number }>();
  if (used && used.n > 0) {
    return fail(c, 409, `Sản phẩm đã có trong ${used.n} đơn hàng nên không xóa được. Đặt tồn kho về 0 để ngừng bán.`);
  }

  await c.env.DB.prepare('DELETE FROM products WHERE id = ?').bind(id).run();
  return c.body(null, 204);
});

export default products;
