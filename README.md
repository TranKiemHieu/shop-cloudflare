# 🛍️ LUXE Fashion Store

Dự án bán quần áo online với **Next.js** (frontend), **Cloudflare Workers + Hono** (backend), và **Cloudflare D1** (SQL database).

## 🏗️ Cấu Trúc

```
cloudflare/
├── backend/           # Cloudflare Worker API (Hono + TypeScript)
│   ├── src/
│   │   ├── index.ts           # Entry point
│   │   ├── routes/
│   │   │   ├── products.ts    # CRUD sản phẩm
│   │   │   ├── categories.ts  # Danh mục
│   │   │   └── orders.ts      # Đơn hàng
│   │   └── types/index.ts     # TypeScript interfaces
│   ├── schema.sql             # D1 schema + seed data (10 sản phẩm)
│   └── wrangler.jsonc         # Worker config (API + frontend assets)
└── frontend/          # Next.js App Router
    ├── app/
    │   ├── page.tsx           # Trang chủ (hero, categories, featured)
    │   ├── products/          # Danh sách + chi tiết sản phẩm
    │   ├── cart/              # Giỏ hàng (localStorage)
    │   ├── checkout/          # Thanh toán COD
    │   └── admin/             # Quản trị (CRUD + đơn hàng)
    ├── components/
    │   ├── Navbar.tsx
    │   ├── Footer.tsx
    │   └── ProductCard.tsx
    └── lib/
        ├── api.ts             # API client
        └── cart.ts            # Cart logic
```

## 🧩 Kiến trúc deploy

Frontend và backend chạy chung **một Cloudflare Worker** (cấu hình ở `backend/wrangler.jsonc`):

- `/api/*` → Worker (Hono + D1)
- Mọi đường dẫn khác → file tĩnh từ `frontend/out` (Next.js `output: "export"`)

Vì chung domain nên frontend gọi API bằng đường dẫn tương đối (`/api/...`), không cần CORS hay `NEXT_PUBLIC_API_URL` khi deploy.

## 🚀 Chạy Local

```bash
cd frontend && npm install
cd ../backend && npm install

# Tạo D1 database (cần đăng nhập Cloudflare, mỗi máy một lần)
npx wrangler login
npm run db:create
# Copy database_id từ output, cập nhật vào wrangler.jsonc

# Khởi tạo schema + seed data (local)
npm run db:init
```

**Cách 1: chạy giống bản deploy** (build frontend rồi Worker phục vụ cả hai)

```bash
cd backend
npm run preview
# App + API tại: http://localhost:8787
```

**Cách 2: sửa giao diện có hot reload** (2 terminal)

```bash
cd backend && npm run dev        # API tại http://localhost:8787
cd frontend && npm run dev       # App tại http://localhost:3000, gọi API ở cổng 8787
```

## 📦 Deploy lên Cloudflare

```bash
cd backend

# Chạy schema trên D1 remote (lần đầu)
npm run db:init:remote

# Build frontend + kiểm tra type + deploy Worker
npm run deploy
# → https://shop-cloudflare.<subdomain>.workers.dev
```

## 🔌 API Endpoints

🔒 = cần header `Authorization: Bearer <ADMIN_TOKEN>`.

| Method | Endpoint | Mô tả | Mã trả về |
|--------|----------|-------|-----------|
| GET | `/api/products?category=&featured=&search=&page=&limit=` | Danh sách (limit 1–100) | 200, 400 |
| GET | `/api/products/:id` | Chi tiết sản phẩm | 200, 404 |
| GET | `/api/products/:id/image` | Ảnh đã upload (binary) | 200, 302, 404 |
| POST | `/api/products` 🔒 | Tạo sản phẩm | 201 + `Location`, 422 |
| PATCH | `/api/products/:id` 🔒 | Sửa một phần (chỉ field gửi lên) | 200, 404, 422 |
| DELETE | `/api/products/:id` 🔒 | Xóa (bị chặn nếu đã có đơn) | 204, 404, 409 |
| GET | `/api/categories` | Danh mục + số sản phẩm | 200 |
| GET | `/api/categories/:slug` | Một danh mục | 200, 404 |
| POST | `/api/orders` | Đặt hàng: giá, tổng tiền, phí ship do server tính | 201, 409 (hết hàng), 422 |
| GET | `/api/orders?status=` 🔒 | Danh sách đơn | 200 |
| GET | `/api/orders/:id` 🔒 | Chi tiết đơn + sản phẩm | 200, 404 |
| PATCH | `/api/orders/:id` 🔒 | Đổi `status`; hủy đơn thì trả hàng về tồn kho | 200, 404, 422 |

Product trả về: `sizes` là mảng, `is_featured` là boolean, ảnh ở `image_url`.
Khi tạo/sửa, gửi ảnh qua `image_data` (URL http(s) hoặc `data:image/...`).

### Mã quản lý (ADMIN_TOKEN)

```bash
# Local: tạo backend/.dev.vars (đã nằm trong .gitignore)
echo "ADMIN_TOKEN=<chuỗi-ngẫu-nhiên-dài>" > backend/.dev.vars

# Deploy:
cd backend && npx wrangler secret put ADMIN_TOKEN
```

Không có ADMIN_TOKEN thì mọi API quản lý trả 503 và trang `/admin` bị khóa.

## 🎨 Tech Stack

- **Frontend**: Next.js 16 (App Router, static export), Vanilla CSS, Google Fonts
- **Backend**: Cloudflare Workers, Hono v4, TypeScript
- **Database**: Cloudflare D1 (SQLite)
- **Styling**: Dark luxury theme, gold accents, glassmorphism

## 📸 Tính Năng

- ✅ Trang chủ với hero animated, categories, featured products
- ✅ Danh sách sản phẩm với filter + search + pagination
- ✅ Chi tiết sản phẩm: size picker, quantity, add to cart
- ✅ Giỏ hàng (localStorage, free shipping threshold)
- ✅ Checkout form với validation + COD
- ✅ Admin: CRUD sản phẩm, upload ảnh từ file, quản lý đơn hàng
- ✅ Responsive mobile-first design
- ✅ Skeleton loading states
