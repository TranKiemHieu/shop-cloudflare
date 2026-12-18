// Keep in step with frontend/lib/cart.ts.
export const FREE_SHIPPING_FROM = 500_000;
export const SHIPPING_FEE = 30_000;

export function shippingFee(subtotal: number): number {
  return subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FEE;
}
