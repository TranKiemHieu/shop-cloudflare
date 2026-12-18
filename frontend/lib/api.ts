// ============================================
// API Client - communicates with Cloudflare Worker
// ============================================

// Production: frontend and API are served by the same Worker, so call /api/... on
// the same origin. `next dev` (port 3000) has no /api, so point it at `wrangler dev`.
const API_BASE =
  process.env.NODE_ENV === "development"
    ? process.env.NEXT_PUBLIC_API_URL || "http://localhost:8787"
    : "";

export interface Category {
  id: number;
  name: string;
  slug: string;
  product_count?: number;
}

export interface Product {
  id: number;
  name: string;
  description: string | null;
  price: number;
  original_price: number | null;
  image_url: string | null;
  category_id: number | null;
  category_name: string | null;
  category_slug: string | null;
  stock: number;
  sizes: string[];
  is_featured: boolean;
  created_at: string;
}

/** Body for creating (all required fields) or patching (any subset) a product. */
export interface ProductInput {
  name?: string;
  description?: string | null;
  price?: number;
  original_price?: number | null;
  /** http(s) URL or data:image URL. Leave out to keep the current image. */
  image_data?: string | null;
  category_id?: number | null;
  stock?: number;
  sizes?: string[];
  is_featured?: boolean;
}

export interface Order {
  id: number;
  customer_name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  total: number;
  status: string;
  note: string | null;
  created_at: string;
  items?: OrderItem[];
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  product_name: string;
  quantity: number;
  price: number;
  size: string | null;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  total?: number;
  page?: number;
  limit?: number;
}

const ADMIN_TOKEN_KEY = "luxe_admin_token";

export const adminToken = {
  get: () => (typeof window === "undefined" ? null : sessionStorage.getItem(ADMIN_TOKEN_KEY)),
  set: (t: string) => sessionStorage.setItem(ADMIN_TOKEN_KEY, t),
  clear: () => sessionStorage.removeItem(ADMIN_TOKEN_KEY),
};

export interface ApiResult<T> extends ApiResponse<T> {
  /** HTTP status; 0 when the request never reached the server. */
  status: number;
}

async function apiFetch<T>(path: string, options: RequestInit & { admin?: boolean } = {}): Promise<ApiResult<T>> {
  const { admin, ...init } = options;
  const headers: Record<string, string> = { Accept: "application/json" };
  if (init.body) headers["Content-Type"] = "application/json";
  const token = admin ? adminToken.get() : null;
  if (token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  } catch {
    return { success: false, status: 0, error: "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại." };
  }
  if (res.status === 204) return { success: true, status: 204 };
  try {
    const data = (await res.json()) as ApiResponse<T>;
    return { ...data, status: res.status };
  } catch {
    return { success: false, status: res.status, error: `Máy chủ trả về lỗi ${res.status}` };
  }
}

// ---- Products ----
export const productsApi = {
  list: (params?: {
    category?: string;
    featured?: boolean;
    search?: string;
    page?: number;
    limit?: number;
  }) => {
    const query = new URLSearchParams();
    if (params?.category) query.set("category", params.category);
    if (params?.featured) query.set("featured", "true");
    if (params?.search) query.set("search", params.search);
    if (params?.page) query.set("page", String(params.page));
    if (params?.limit) query.set("limit", String(params.limit));
    const qs = query.toString() ? `?${query.toString()}` : "";
    return apiFetch<Product[]>(`/api/products${qs}`);
  },
  get: (id: number) => apiFetch<Product>(`/api/products/${id}`),
  create: (data: ProductInput) =>
    apiFetch<Product>("/api/products", { method: "POST", body: JSON.stringify(data), admin: true }),
  update: (id: number, data: ProductInput) =>
    apiFetch<Product>(`/api/products/${id}`, { method: "PATCH", body: JSON.stringify(data), admin: true }),
  delete: (id: number) =>
    apiFetch<null>(`/api/products/${id}`, { method: "DELETE", admin: true }),
};

// ---- Categories ----
export const categoriesApi = {
  list: () => apiFetch<Category[]>("/api/categories"),
};

// ---- Orders ----
export interface PlacedOrder extends Order {
  items: OrderItem[];
  subtotal: number;
  shipping_fee: number;
}

export const ordersApi = {
  list: () => apiFetch<Order[]>("/api/orders", { admin: true }),
  get: (id: number) => apiFetch<Order>(`/api/orders/${id}`, { admin: true }),
  /** Prices and the total are decided by the server from current product data. */
  create: (data: {
    customer_name: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    note?: string;
    items: { product_id: number; quantity: number; size: string }[];
  }) => apiFetch<PlacedOrder>("/api/orders", { method: "POST", body: JSON.stringify(data) }),
  updateStatus: (id: number, status: string) =>
    apiFetch<Order>(`/api/orders/${id}`, { method: "PATCH", body: JSON.stringify({ status }), admin: true }),
};

// ---- Utilities ----
export function formatPrice(price: number): string {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(price);
}

export function getDiscount(price: number, originalPrice: number | null): number {
  if (!originalPrice || originalPrice <= price) return 0;
  return Math.round(((originalPrice - price) / originalPrice) * 100);
}
