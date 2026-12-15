"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  getCart, removeFromCart, updateQuantity, getCartTotal, getCartCount,
  getShippingFee, FREE_SHIPPING_FROM, CartItem,
} from "@/lib/cart";
import { formatPrice } from "@/lib/api";

export default function CartPage() {
  const [cart, setCart] = useState<CartItem[] | null>(null);

  useEffect(() => { setCart(getCart()); }, []);

  const sync = (updated: CartItem[]) => {
    setCart(updated);
    window.dispatchEvent(new Event("cartUpdated"));
  };

  if (cart === null) {
    return <div className="page wrap"><div className="skeleton" style={{ height: 320 }} /></div>;
  }

  if (cart.length === 0) {
    return (
      <div className="page wrap">
        <div className="page-head"><h1>Giỏ hàng</h1></div>
        <div className="empty">
          <h2>Giỏ hàng đang trống</h2>
          <p>Chọn sản phẩm và bấm “Thêm vào giỏ”, sản phẩm sẽ nằm ở đây cho tới khi bạn đặt hàng.</p>
          <Link href="/products" className="btn btn-primary">Xem sản phẩm</Link>
        </div>
      </div>
    );
  }

  const subtotal = getCartTotal(cart);
  const shipping = getShippingFee(subtotal);
  const remaining = FREE_SHIPPING_FROM - subtotal;
  const count = getCartCount(cart);

  return (
    <div className="page wrap">
      <div className="page-head">
        <div>
          <h1>Giỏ hàng</h1>
          <p>{count} sản phẩm</p>
        </div>
        <Link href="/products" className="text-link">Tiếp tục mua</Link>
      </div>

      <div className="two-col">
        <ul className="lines">
          {cart.map((item) => (
            <li key={`${item.product_id}-${item.size}`} className="line">
              <Link href={`/products/detail?id=${item.product_id}`} className="line-img">
                {item.image_url ? <img src={item.image_url} alt="" /> : <div className="img-missing">Ảnh</div>}
              </Link>
              <div>
                <Link href={`/products/detail?id=${item.product_id}`} className="line-name">{item.product_name}</Link>
                <p className="line-meta">
                  {item.size && <>Size {item.size}, </>}
                  {formatPrice(item.price)} mỗi cái
                </p>
                <div className="line-actions">
                  <div className="qty qty-sm" role="group" aria-label={`Số lượng ${item.product_name}`}>
                    <button
                      type="button"
                      aria-label="Giảm"
                      disabled={item.quantity <= 1}
                      onClick={() => sync(updateQuantity(item.product_id, item.size, item.quantity - 1))}
                    >−</button>
                    <output>{item.quantity}</output>
                    <button
                      type="button"
                      aria-label="Tăng"
                      onClick={() => sync(updateQuantity(item.product_id, item.size, item.quantity + 1))}
                    >+</button>
                  </div>
                  <button
                    type="button"
                    className="btn btn-quiet btn-sm"
                    onClick={() => sync(removeFromCart(item.product_id, item.size))}
                  >
                    Xóa
                  </button>
                </div>
              </div>
              <span className="line-price">{formatPrice(item.price * item.quantity)}</span>
            </li>
          ))}
        </ul>

        <aside className="summary" aria-labelledby="sum-title">
          <h2 id="sum-title">Tổng đơn</h2>
          <div className="sum-row"><span>Tạm tính</span><span>{formatPrice(subtotal)}</span></div>
          <div className="sum-row">
            <span>Giao hàng</span>
            <span>{shipping === 0 ? "Miễn phí" : formatPrice(shipping)}</span>
          </div>
          <div className="ship-meter">
            {shipping === 0
              ? "Đơn này được miễn phí giao hàng."
              : `Mua thêm ${formatPrice(remaining)} để được miễn phí giao hàng.`}
            <div className="ship-meter-bar" aria-hidden="true">
              <span style={{ width: `${Math.min(100, (subtotal / FREE_SHIPPING_FROM) * 100)}%` }} />
            </div>
          </div>
          <div className="sum-row sum-total"><span>Tổng cộng</span><span>{formatPrice(subtotal + shipping)}</span></div>
          <Link href="/checkout" className="btn btn-primary btn-block">Đặt hàng</Link>
          <p className="small muted">Trả tiền mặt khi nhận hàng. Bạn sẽ nhập địa chỉ ở bước sau.</p>
        </aside>
      </div>
    </div>
  );
}
