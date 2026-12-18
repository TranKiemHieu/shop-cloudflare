// ============================================
// TypeScript Types for Fashion Store API
// ============================================

export interface Env {
  DB: D1Database;
  ALLOW_ORIGIN?: string;
  /** Bearer token for store-management routes. Secret, never commit it. */
  ADMIN_TOKEN?: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  created_at: string;
}

/** Row as stored in D1. */
export interface ProductRow {
  id: number;
  name: string;
  description: string | null;
  price: number;
  original_price: number | null;
  image_data: string | null;
  category_id: number | null;
  category_name?: string | null;
  category_slug?: string | null;
  stock: number;
  sizes: string; // JSON string array
  is_featured: number;
  created_at: string;
}

/** Product as the API returns it. */
export interface ProductDTO {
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

export type OrderStatus = 'pending' | 'confirmed' | 'shipping' | 'delivered' | 'cancelled';
export const ORDER_STATUSES: OrderStatus[] = ['pending', 'confirmed', 'shipping', 'delivered', 'cancelled'];

export interface Order {
  id: number;
  customer_name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  /** Amount to collect on delivery: items + shipping. */
  total: number;
  status: OrderStatus;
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
