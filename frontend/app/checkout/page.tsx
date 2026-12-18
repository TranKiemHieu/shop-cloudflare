"use client";

import { useState, useEffect } from "react";
import { getCart, getCartTotal, getShippingFee, clearCart, CartItem } from "@/lib/cart";
import { ordersApi, formatPrice } from "@/lib/api";
import Link from "next/link";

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
  /** Order number and the total the server charged. */
  const [success, setSuccess] = useState<{ id: number; total: number } | null>(null);

  useEffect(() => { setCart(getCart()); }, []);

  // Jump to the confirmation once it has rendered (smooth scrolling would be cut short by the layout change).
  useEffect(() => {
    if (success) window.scrollTo({ top: 0, behavior: "instant" });
  }, [success]);

  // Shown as an estimate; the server decides the final prices and total.
  const total = getCartTotal(cart ?? []);
  const shipping = getShippingFee(total);
  const grandTotal = total + shipping;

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
        setSuccess({ id: res.data.id, total: res.data.total });
      } else {
        setSubmitError(res.error ?? "Cửa hàng chưa nhận được đơn. Bấm “Đặt hàng” lần nữa.");
      }
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <>
        <style>{`
          .success-page {
            min-height: 70vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 80px 24px;
          }
          .success-box {
            max-width: 480px;
            width: 100%;
            text-align: center;
            padding: 60px 40px;
            background: var(--bg-card);
            border: 1px solid var(--border-hover);
            border-radius: var(--radius-lg);
            box-shadow: var(--shadow-gold);
            animation: fadeIn 0.5s ease;
          }
          .success-icon {
            width: 80px; height: 80px;
            background: #e1f4e9;
            border: none;
            border-radius: 50%;
            display: flex; align-items: center; justify-content: center;
            margin: 0 auto 24px;
            color: var(--success);
          }
        `}</style>
        <div className="success-page">
          <div className="success-box">
            <div className="success-icon">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
            </div>
            <h2 style={{ fontFamily: "var(--font-display)", fontSize: "28px", marginBottom: "12px" }}>
              Đã đặt hàng
            </h2>
            <p style={{ color: "var(--text-secondary)", marginBottom: "8px" }}>
              Mã đơn hàng: <strong style={{ color: "var(--text-primary)" }}>#{success.id}</strong>
            </p>
            <p style={{ color: "var(--text-secondary)", fontSize: "14px", marginBottom: "32px" }}>
              Cửa hàng sẽ gọi tới {form.phone} để xác nhận trước khi giao. Bạn trả {formatPrice(success.total)} tiền mặt khi nhận hàng.
            </p>
            <Link href="/products" className="btn btn-primary btn-full">
              Tiếp tục mua sắm
            </Link>
          </div>
        </div>
      </>
    );
  }

  if (cart === null) {
    return <div className="container" style={{ padding: "48px 24px" }}><div className="skeleton" style={{ height: 420 }} /></div>;
  }

  if (cart.length === 0) {
    return (
      <div style={{ textAlign: "center", padding: "120px 24px" }}>
        <h2 style={{ fontFamily: "var(--font-display)" }}>Giỏ hàng đang trống</h2>
        <p style={{ color: "var(--text-secondary)", marginTop: 8 }}>Thêm sản phẩm vào giỏ trước khi đặt hàng.</p>
        <Link href="/products" className="btn btn-primary" style={{ marginTop: "24px", display: "inline-flex" }}>
          Xem sản phẩm
        </Link>
      </div>
    );
  }

  return (
    <>
      <style>{`
        .checkout-page { padding: 0 0 80px; }
        .checkout-grid {
          display: grid;
          grid-template-columns: 1fr 400px;
          gap: 32px;
          align-items: start;
        }
        .checkout-form-box {
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: var(--radius-md);
          padding: 32px;
        }
        .checkout-form-box h2 {
          font-family: var(--font-display);
          font-size: 20px;
          margin-bottom: 24px;
          padding-bottom: 16px;
          border-bottom: 1px solid var(--border);
        }
        .form-grid-2 {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
        }
        .checkout-order-box {
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: var(--radius-md);
          padding: 24px;
          position: sticky;
          top: 90px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .checkout-order-box h3 {
          font-family: var(--font-display);
          font-size: 18px;
          padding-bottom: 16px;
          border-bottom: 1px solid var(--border);
        }
        .order-item {
          display: flex;
          gap: 12px;
          align-items: center;
        }
        .order-item-img {
          width: 52px; height: 64px;
          border-radius: 6px;
          overflow: hidden;
          flex-shrink: 0;
          background: var(--bg-secondary);
        }
        .order-item-img img { width: 100%; height: 100%; object-fit: cover; }
        .order-item-info { flex: 1; }
        .order-item-name { font-size: 13px; font-weight: 500; line-height: 1.4; }
        .order-item-meta { font-size: 11px; color: var(--text-muted); margin-top: 2px; }
        .order-item-price { font-size: 14px; font-weight: 700; color: var(--text-primary); }
        .summary-divider { height: 1px; background: var(--border); }
        .summary-row {
          display: flex;
          justify-content: space-between;
          font-size: 14px;
        }
        .summary-row span:first-child { color: var(--text-secondary); }
        .summary-row.total {
          font-size: 18px;
          font-weight: 700;
          padding-top: 12px;
          border-top: 1px solid var(--border);
        }
        .summary-row.total span:last-child { color: var(--text-primary); }
        .submit-btn {
          width: 100%;
          padding: 16px;
          background: var(--text-primary);
          color: var(--on-accent);
          border: none;
          border-radius: var(--radius-sm);
          font-size: 16px;
          font-weight: 700;
          cursor: pointer;
          transition: var(--transition);
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
        }
        .submit-btn:hover:not(:disabled) { background: var(--gold); box-shadow: var(--shadow-gold); }
        .submit-btn:disabled { opacity: 0.6; cursor: not-allowed; }
        .loading-spinner {
          width: 18px; height: 18px;
          border: 2px solid rgba(255,255,255,0.35);
          border-top-color: #fff;
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
        @media (max-width: 900px) {
          .checkout-grid { grid-template-columns: 1fr; }
          .checkout-order-box { position: static; }
          .form-grid-2 { grid-template-columns: 1fr; }
        }
      `}</style>

      <div className="checkout-page">
        <div className="container">
          <header className="page-head">
            <div>
              <h1>Thanh toán</h1>
              <p>Điền thông tin giao hàng. Bạn trả tiền khi nhận hàng.</p>
            </div>
            <div className="page-head-aside">
              <Link href="/cart">Quay lại giỏ hàng</Link>
            </div>
          </header>

          <form onSubmit={handleSubmit} noValidate>
            <div className="checkout-grid">
              {/* Form */}
              <div className="checkout-form-box">
                <h2>Thông tin giao hàng</h2>
                <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="f-customer_name">Họ và tên *</label>
                    <input id="f-customer_name" aria-invalid={errors.customer_name ? true : undefined}
                      className={`form-input${errors.customer_name ? " error" : ""}`}
                      placeholder="Nguyễn Văn A"
                      value={form.customer_name}
                      onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                      style={errors.customer_name ? { borderColor: "var(--error)" } : {}}
                    />
                    {errors.customer_name && <span className="form-error">{errors.customer_name}</span>}
                  </div>

                  <div className="form-grid-2">
                    <div className="form-group">
                      <label className="form-label" htmlFor="f-email">Email *</label>
                      <input id="f-email" aria-invalid={errors.email ? true : undefined}
                        className="form-input"
                        type="email"
                        placeholder="email@example.com"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        style={errors.email ? { borderColor: "var(--error)" } : {}}
                      />
                      {errors.email && <span className="form-error">{errors.email}</span>}
                    </div>
                    <div className="form-group">
                      <label className="form-label" htmlFor="f-phone">Số điện thoại *</label>
                      <input id="f-phone" aria-invalid={errors.phone ? true : undefined}
                        className="form-input"
                        type="tel"
                        placeholder="0912345678"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        style={errors.phone ? { borderColor: "var(--error)" } : {}}
                      />
                      {errors.phone && <span className="form-error">{errors.phone}</span>}
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="f-address">Địa chỉ *</label>
                    <input id="f-address" aria-invalid={errors.address ? true : undefined}
                      className="form-input"
                      placeholder="Số nhà, tên đường, phường/xã, quận/huyện"
                      value={form.address}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                      style={errors.address ? { borderColor: "var(--error)" } : {}}
                    />
                    {errors.address && <span className="form-error">{errors.address}</span>}
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="f-city">Tỉnh / thành phố *</label>
                    <select id="f-city" aria-invalid={errors.city ? true : undefined}
                      className="form-input"
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      style={errors.city ? { borderColor: "var(--error)" } : {}}
                    >
                      <option value="">Chọn tỉnh/thành phố</option>
                      {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                    {errors.city && <span className="form-error">{errors.city}</span>}
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="f-note">Ghi chú (tùy chọn)</label>
                    <textarea id="f-note"
                      className="form-input"
                      rows={3}
                      placeholder="Ghi chú cho đơn hàng (thời gian giao hàng, yêu cầu đặc biệt...)"
                      value={form.note}
                      onChange={(e) => setForm({ ...form, note: e.target.value })}
                      style={{ resize: "vertical" }}
                    />
                  </div>
                </div>
              </div>

              {/* Order Summary */}
              <div className="checkout-order-box">
                <h3>Đơn hàng ({cart.length})</h3>

                {cart.map((item) => (
                  <div key={`${item.product_id}-${item.size}`} className="order-item">
                    <div className="order-item-img">
                      {item.image_url
                        ? <img src={item.image_url} alt={item.product_name} />
                        : <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-muted)" }} aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg></div>
                      }
                    </div>
                    <div className="order-item-info">
                      <p className="order-item-name">{item.product_name}</p>
                      <p className="order-item-meta">
                        {item.size && `Size: ${item.size} · `}
                        x{item.quantity}
                      </p>
                    </div>
                    <span className="order-item-price">{formatPrice(item.price * item.quantity)}</span>
                  </div>
                ))}

                <div className="summary-divider" />
                <div className="summary-row">
                  <span>Tạm tính</span><span>{formatPrice(total)}</span>
                </div>
                <div className="summary-row">
                  <span>Vận chuyển</span>
                  <span style={{ color: shipping === 0 ? "var(--success)" : undefined }}>
                    {shipping === 0 ? "Miễn phí" : formatPrice(shipping)}
                  </span>
                </div>
                <div className="summary-row total">
                  <span>Tổng cộng</span><span>{formatPrice(grandTotal)}</span>
                </div>

                {submitError && (
                  <p className="notice notice-error" role="alert">{submitError}</p>
                )}
                <button type="submit" className="submit-btn" disabled={loading}>
                  {loading ? (
                    <><div className="loading-spinner" /> Đang xử lý...</>
                  ) : (
                    <>Đặt hàng ({formatPrice(grandTotal)})</>
                  )}
                </button>

                <p style={{ fontSize: "12px", color: "var(--text-muted)", textAlign: "center" }}>
                  Trả tiền mặt khi nhận hàng. Tổng tiền cuối cùng do cửa hàng xác nhận theo giá hiện tại.
                </p>
              </div>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
