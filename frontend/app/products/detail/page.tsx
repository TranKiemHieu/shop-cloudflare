"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { productsApi, Product, formatPrice, getDiscount } from "@/lib/api";
import { addToCart } from "@/lib/cart";
import Link from "next/link";

function ProductDetailContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const router = useRouter();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedSize, setSelectedSize] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [sizeError, setSizeError] = useState(false);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }
    productsApi.get(parseInt(id)).then((r) => {
      setProduct(r.data ?? null);
      const sizes = r.data?.sizes ?? [];
      if (sizes.length > 0) setSelectedSize(sizes[0]);
      setLoading(false);
    });
  }, [id]);

  /** Returns false when a size still has to be chosen. */
  const handleAddToCart = (): boolean => {
    if (!product) return false;
    const sizes = product.sizes;
    if (sizes.length > 0 && !selectedSize) {
      setSizeError(true);
      return false;
    }
    setSizeError(false);
    addToCart({
      product_id: product.id,
      product_name: product.name,
      price: product.price,
      image_url: product.image_url,
      quantity,
      size: selectedSize,
    });
    window.dispatchEvent(new Event("cartUpdated"));
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
    return true;
  };

  if (loading) {
    return (
      <div className="container" style={{ padding: "80px 24px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "60px" }}>
          <div className="skeleton" style={{ aspectRatio: "3/4", borderRadius: "var(--radius-lg)" }} />
          <div style={{ display: "flex", flexDirection: "column", gap: "20px", paddingTop: "20px" }}>
            {[60, 100, 40, 200, 60].map((w, i) => (
              <div key={i} className="skeleton" style={{ height: i === 1 ? "40px" : "20px", width: `${w}%` }} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!product || !id) {
    return (
      <div className="container" style={{ textAlign: "center", padding: "120px 24px" }}>
        <h2 style={{ fontFamily: "var(--font-display)", color: "var(--text-secondary)" }}>
          Không tìm thấy sản phẩm
        </h2>
        <Link href="/products" className="btn btn-primary" style={{ marginTop: "24px", display: "inline-flex" }}>
          Xem sản phẩm khác
        </Link>
      </div>
    );
  }

  const sizes = product.sizes;
  const discount = getDiscount(product.price, product.original_price);

  return (
    <>
      <style>{`
        .detail-page { padding: 40px 0 80px; }
        .breadcrumb {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 13px;
          color: var(--text-muted);
          margin-bottom: 32px;
        }
        .breadcrumb a { color: var(--text-muted); transition: color 0.2s; }
        .breadcrumb a:hover { color: var(--text-primary); }
        .breadcrumb-sep { color: var(--text-muted); }
        .detail-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 64px;
          align-items: start;
        }
        .detail-image {
          position: relative;
          border-radius: var(--radius-lg);
          overflow: hidden;
          aspect-ratio: 3/4;
          background: var(--bg-secondary);
          position: sticky;
          top: 90px;
        }
        .detail-image img {
          width: 100%; height: 100%;
          object-fit: cover;
        }
        .detail-img-badge {
          position: absolute;
          top: 16px; left: 16px;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .no-img-lg {
          width: 100%; height: 100%;
          display: flex; align-items: center; justify-content: center;
          background: var(--bg-secondary);
          color: var(--text-muted);
        }
        .detail-info { display: flex; flex-direction: column; gap: 24px; }
        .detail-category {
          font-size: 14px;
          font-weight: 600;
          letter-spacing: 0;
          text-transform: none;
          color: var(--gold);
        }
        .detail-name {
          font-family: var(--font-display);
          font-size: clamp(36px, 4.6vw, 64px);
          font-weight: 800;
          font-variation-settings: "opsz" 96;
          line-height: 0.98;
          letter-spacing: -0.04em;
        }
        .detail-prices {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
        }
        .detail-price-current {
          font-size: 26px;
          font-weight: 700;
          color: var(--text-primary);
        }
        .detail-price-orig {
          font-size: 18px;
          color: var(--text-muted);
          text-decoration: line-through;
        }
        .detail-desc {
          font-size: 15px;
          color: var(--text-secondary);
          line-height: 1.8;
          max-width: 60ch;
          padding-top: 20px;
          border-top: 1px solid var(--border);
        }
        .detail-section-label {
          font-size: 14px;
          font-weight: 600;
          letter-spacing: 0;
          text-transform: none;
          color: var(--text-secondary);
          margin-bottom: 12px;
        }
        .size-grid {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }
        .size-btn {
          min-width: 52px;
          height: 44px;
          padding: 0 14px;
          border-radius: 999px;
          border: 1.5px solid var(--border);
          background: var(--bg-card);
          color: var(--text-secondary);
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: var(--transition-fast);
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .size-btn:hover { border-color: var(--text-primary); color: var(--text-primary); }
        .size-btn.active {
          border-color: var(--text-primary);
          background: var(--text-primary);
          color: var(--on-accent);
        }
        .size-error { color: var(--error); font-size: 12px; margin-top: 6px; }
        .qty-control {
          display: flex;
          align-items: center;
          gap: 0;
          border: 1px solid var(--border);
          border-radius: 999px;
          overflow: hidden;
          width: fit-content;
        }
        .qty-btn {
          width: 44px; height: 44px;
          display: flex; align-items: center; justify-content: center;
          background: var(--bg-card);
          color: var(--text-secondary);
          border: none;
          cursor: pointer;
          font-size: 18px;
          font-weight: 300;
          transition: var(--transition-fast);
        }
        .qty-btn:hover { background: var(--bg-secondary); color: var(--text-primary); }
        .qty-value {
          width: 56px; height: 44px;
          display: flex; align-items: center; justify-content: center;
          background: var(--bg-card);
          font-size: 15px;
          font-weight: 600;
          border-left: 1px solid var(--border);
          border-right: 1px solid var(--border);
        }
        .add-cart-btn {
          padding: 16px 32px;
          background: var(--text-primary);
          color: var(--on-accent);
          border: none;
          border-radius: 999px;
          font-size: 15px;
          font-weight: 600;
          cursor: pointer;
          transition: var(--transition);
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          flex: 1;
        }
        .add-cart-btn:hover:not(:disabled) { background: var(--gold); box-shadow: var(--shadow-gold); }
        .add-cart-btn.added { background: var(--success); color: white; }
        .add-cart-btn:disabled { opacity: 0.5; cursor: not-allowed; }
        .buy-now-btn {
          padding: 16px 32px;
          background: var(--bg-card);
          color: var(--text-primary);
          border: 1px solid var(--border);
          border-radius: 999px;
          font-size: 15px;
          font-weight: 600;
          cursor: pointer;
          transition: var(--transition);
        }
        .buy-now-btn:hover:not(:disabled) { border-color: var(--text-primary); }
        .buy-now-btn:disabled { opacity: 0.45; cursor: not-allowed; }
        .stock-info {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 13px;
        }
        .stock-dot {
          width: 8px; height: 8px;
          border-radius: 50%;
          background: var(--success);

        }
        .stock-dot.low { background: var(--warning); }
        .stock-dot.out { background: var(--error); box-shadow: none; }
        .feature-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px 24px;
          padding: 20px;
          background: var(--tint);
          border-radius: var(--radius-md);
        }
        .feature-item {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 13px;
          color: var(--gold-dark);
          font-weight: 500;
        }
        .feature-item svg { flex-shrink: 0; }
        @media (max-width: 768px) {
          .detail-grid { grid-template-columns: 1fr; gap: 32px; }
          .detail-image { position: static; }
        }
      `}</style>

      <div className="detail-page">
        <div className="container">
          {/* Breadcrumb */}
          <div className="breadcrumb">
            <Link href="/">Trang chủ</Link>
            <span className="breadcrumb-sep">›</span>
            <Link href="/products">Sản phẩm</Link>
            <span className="breadcrumb-sep">›</span>
            <span style={{ color: "var(--text-primary)" }}>{product.name}</span>
          </div>

          <div className="detail-grid">
            {/* Image */}
            <div className="detail-image">
              {product.image_url ? (
                <img src={product.image_url} alt={product.name} />
              ) : (
                <div className="no-img-lg">
                  <svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                    <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/>
                    <polyline points="21 15 16 10 5 21"/>
                  </svg>
                </div>
              )}
              <div className="detail-img-badge">
                {product.is_featured && <span className="badge badge-gold">Nổi bật</span>}
                {discount > 0 && <span className="badge badge-success">-{discount}%</span>}
              </div>
            </div>

            {/* Info */}
            <div className="detail-info">
              {product.category_name && (
                <div className="detail-category">{product.category_name}</div>
              )}
              <h1 className="detail-name">{product.name}</h1>

              {/* Price */}
              <div className="detail-prices">
                <span className="detail-price-current">{formatPrice(product.price)}</span>
                {product.original_price && (
                  <span className="detail-price-orig">{formatPrice(product.original_price)}</span>
                )}
                {discount > 0 && <span className="price-discount">Tiết kiệm {discount}%</span>}
              </div>

              {/* Stock */}
              <div className="stock-info">
                <span className={`stock-dot${product.stock === 0 ? " out" : product.stock < 10 ? " low" : ""}`} />
                <span style={{ color: product.stock === 0 ? "var(--error)" : "var(--text-secondary)" }}>
                  {product.stock === 0
                    ? "Hết hàng"
                    : product.stock < 10
                    ? `Chỉ còn ${product.stock} sản phẩm`
                    : `Còn hàng (${product.stock} sản phẩm)`}
                </span>
              </div>

              {/* Description */}
              {product.description && (
                <p className="detail-desc">{product.description}</p>
              )}

              {/* Size */}
              {sizes.length > 0 && (
                <div>
                  <p className="detail-section-label">
                    Chọn size
                    {selectedSize && <span style={{ color: "var(--text-primary)", marginLeft: "8px" }}>{selectedSize}</span>}
                  </p>
                  <div className="size-grid">
                    {sizes.map((s) => (
                      <button
                        key={s}
                        className={`size-btn${selectedSize === s ? " active" : ""}`}
                        onClick={() => { setSelectedSize(s); setSizeError(false); }}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                  {sizeError && <p className="size-error">Vui lòng chọn size trước khi thêm giỏ hàng</p>}
                </div>
              )}

              {/* Quantity */}
              <div>
                <p className="detail-section-label">Số lượng</p>
                <div className="qty-control">
                  <button className="qty-btn" aria-label="Giảm số lượng" onClick={() => setQuantity(Math.max(1, quantity - 1))}>−</button>
                  <span className="qty-value">{quantity}</span>
                  <button className="qty-btn" aria-label="Tăng số lượng" onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}>+</button>
                </div>
              </div>

              {/* CTA Buttons */}
              <div style={{ display: "flex", gap: "12px" }}>
                <button
                  className={`add-cart-btn${added ? " added" : ""}`}
                  onClick={handleAddToCart}
                  disabled={product.stock === 0}
                >
                  {added ? (
                    <>Đã thêm vào giỏ</>
                  ) : (
                    <>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
                        <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
                      </svg>
                      Thêm vào giỏ hàng
                    </>
                  )}
                </button>
                <button
                  className="buy-now-btn"
                  onClick={() => { if (handleAddToCart()) router.push("/checkout"); }}
                  disabled={product.stock === 0}
                >
                  Mua ngay
                </button>
              </div>

              {/* Features */}
              <div className="feature-grid">
                <div className="feature-item"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg> Miễn phí giao hàng cho đơn từ 500.000₫</div>
                <div className="feature-item"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg> Đổi trả 30 ngày</div>
                <div className="feature-item"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg> Thanh toán khi nhận hàng</div>
                <div className="feature-item"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg> Bảo hành chính hãng</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default function ProductDetailPage() {
  return (
    <Suspense fallback={
      <div className="container" style={{ padding: "80px 24px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "60px" }}>
          <div className="skeleton" style={{ aspectRatio: "3/4", borderRadius: "var(--radius-lg)" }} />
          <div style={{ display: "flex", flexDirection: "column", gap: "20px", paddingTop: "20px" }}>
            <div className="skeleton" style={{ height: "40px", width: "100%" }} />
            <div className="skeleton" style={{ height: "20px", width: "60%" }} />
          </div>
        </div>
      </div>
    }>
      <ProductDetailContent />
    </Suspense>
  );
}
