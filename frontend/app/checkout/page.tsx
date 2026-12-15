"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { getCart, getCartTotal, getShippingFee, clearCart, CartItem } from "@/lib/cart";
import { ordersApi, formatPrice } from "@/lib/api";

const CITIES = ["Hà Nội","TP. Hồ Chí Minh","Đà Nẵng","Hải Phòng","Cần Thơ","Biên Hòa","Nha Trang","Huế","Buôn Ma Thuột","Quy Nhơn","Vũng Tàu","Nam Định","Thái Nguyên","Bắc Ninh","Hạ Long"];

type FormData = {
  customer_name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  note: string;
};

type FormErrors = Partial<FormData>;

export default function CheckoutPage() {
  const [cart, setCart] = useState<CartItem[] | null>(null);
  const [form, setForm] = useState<FormData>({
    customer_name: "", email: "", phone: "", address: "", city: "", note: "",
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState("");
  const [loading, setLoading] = useState(false);
  const [placed, setPlaced] = useState<{ id: number; total: number } | null>(null);

  useEffect(() => { setCart(getCart()); }, []);

  const set = (k: keyof FormData) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [k]: e.target.value }));

  const validate = (): FormErrors => {
    const e: FormErrors = {};
    if (!form.customer_name.trim()) e.customer_name = "Nhập họ tên người nhận.";
    if (!form.email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) e.email = "Email cần có dạng ten@vidu.com.";
    if (!form.phone.replace(/\s/g, "").match(/^[0-9]{9,11}$/)) e.phone = "Số điện thoại gồm 9–11 chữ số.";
    if (!form.address.trim()) e.address = "Nhập số nhà, tên đường, phường/xã.";
    if (!form.city) e.city = "Chọn tỉnh/thành phố.";
    return e;
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setSubmitError("");
    const e = validate();
    setErrors(e);
    const firstInvalid = Object.keys(e)[0];
    if (firstInvalid) {
      document.getElementById(`f-${firstInvalid}`)?.focus();
      return;
    }
    if (!cart || cart.length === 0) return;
    setLoading(true);
    try {
      const res = await ordersApi.create({
        ...form,
        phone: form.phone.replace(/\s/g, ""),
        items: cart.map((i) => ({ product_id: i.product_id, quantity: i.quantity, size: i.size })),
      });
      if (res.success && res.data) {
        clearCart();
        window.dispatchEvent(new Event("cartUpdated"));
        setPlaced({ id: res.data.id, total: res.data.total });
        window.scrollTo({ top: 0 });
      } else {
        setSubmitError(res.error ?? "Cửa hàng chưa nhận được đơn. Bấm “Đặt hàng” lần nữa.");
      }
    } finally {
      setLoading(false);
    }
  };

  if (placed) {
    return (
      <div className="page wrap">
        <div className="empty" style={{ maxWidth: "52ch" }}>
          <span className="tag tag-lg" style={{ marginBottom: 24 }}>Đơn #{placed.id}</span>
          <h2>Đã đặt hàng</h2>
          <p>
            Cửa hàng sẽ gọi tới {form.phone} để xác nhận trước khi giao. Bạn trả
            {" "}{formatPrice(placed.total)} tiền mặt khi nhận hàng.
          </p>
          <Link href="/products" className="btn btn-primary">Tiếp tục mua</Link>
        </div>
      </div>
    );
  }

  if (cart === null) {
    return <div className="page wrap"><div className="skeleton" style={{ height: 420 }} /></div>;
  }

  if (cart.length === 0) {
    return (
      <div className="page wrap">
        <div className="empty">
          <h2>Giỏ hàng đang trống</h2>
          <p>Thêm sản phẩm vào giỏ trước khi đặt hàng.</p>
          <Link href="/products" className="btn btn-primary">Xem sản phẩm</Link>
        </div>
      </div>
    );
  }

  const subtotal = getCartTotal(cart);
  const shipping = getShippingFee(subtotal);
  const total = subtotal + shipping;

  const fieldProps = (k: keyof FormData) => ({
    id: `f-${k}`,
    className: "input",
    value: form[k],
    onChange: set(k),
    "aria-invalid": errors[k] ? true : undefined,
    "aria-describedby": errors[k] ? `e-${k}` : undefined,
  });
  const err = (k: keyof FormData) =>
    errors[k] ? <span id={`e-${k}`} className="field-error">{errors[k]}</span> : null;

  return (
    <div className="page wrap">
      <nav className="crumbs" aria-label="Đường dẫn"><Link href="/cart">Giỏ hàng</Link></nav>
      <div className="page-head"><h1>Đặt hàng</h1></div>

      <form onSubmit={handleSubmit} noValidate className="two-col">
        <fieldset style={{ border: 0, display: "flex", flexDirection: "column", gap: 20 }}>
          <legend className="sr-only">Thông tin giao hàng</legend>
          <h2 style={{ fontSize: "var(--fs-lg)" }}>Giao tới đâu?</h2>

          <div className="form-grid">
            <div className="field span-2">
              <label htmlFor="f-customer_name">Họ và tên</label>
              <input {...fieldProps("customer_name")} autoComplete="name" placeholder="Nguyễn Văn A" />
              {err("customer_name")}
            </div>
            <div className="field">
              <label htmlFor="f-phone">Số điện thoại</label>
              <input {...fieldProps("phone")} type="tel" inputMode="tel" autoComplete="tel" placeholder="0912 345 678" />
              {err("phone")}
            </div>
            <div className="field">
              <label htmlFor="f-email">Email</label>
              <input {...fieldProps("email")} type="email" autoComplete="email" placeholder="ten@vidu.com" />
              {err("email")}
            </div>
            <div className="field span-2">
              <label htmlFor="f-address">Địa chỉ</label>
              <input {...fieldProps("address")} autoComplete="street-address" placeholder="Số nhà, tên đường, phường/xã, quận/huyện" />
              {err("address")}
            </div>
            <div className="field span-2">
              <label htmlFor="f-city">Tỉnh / thành phố</label>
              <select {...fieldProps("city")}>
                <option value="">Chọn tỉnh/thành phố</option>
                {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              {err("city")}
            </div>
            <div className="field span-2">
              <label htmlFor="f-note">Ghi chú <span className="muted" style={{ fontWeight: 400 }}>(không bắt buộc)</span></label>
              <textarea {...fieldProps("note")} rows={3} placeholder="Ví dụ: giao giờ hành chính, gọi trước khi tới" />
            </div>
          </div>
        </fieldset>

        <aside className="summary" aria-labelledby="sum-title">
          <h2 id="sum-title">Đơn của bạn</h2>
          <ul style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {cart.map((i) => (
              <li key={`${i.product_id}-${i.size}`} className="sum-row" style={{ alignItems: "baseline" }}>
                <span>
                  {i.product_name}
                  <span className="small" style={{ display: "block" }}>
                    {i.size && <>Size {i.size}, </>}số lượng {i.quantity}
                  </span>
                </span>
                <span style={{ fontWeight: 650 }}>{formatPrice(i.price * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="sum-row" style={{ borderTop: "1px solid var(--line)", paddingTop: 14 }}>
            <span>Tạm tính</span><span>{formatPrice(subtotal)}</span>
          </div>
          <div className="sum-row">
            <span>Giao hàng</span><span>{shipping === 0 ? "Miễn phí" : formatPrice(shipping)}</span>
          </div>
          <div className="sum-row sum-total"><span>Trả khi nhận hàng</span><span>{formatPrice(total)}</span></div>

          {submitError && <p className="notice notice-error" role="alert">{submitError}</p>}

          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading ? "Đang gửi đơn…" : "Đặt hàng"}
          </button>
          <p className="small muted">Bạn chưa phải trả gì bây giờ. Thanh toán bằng tiền mặt khi nhận hàng.</p>
        </aside>
      </form>
    </div>
  );
}
