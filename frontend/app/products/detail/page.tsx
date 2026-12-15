"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { productsApi, Product, getDiscount, formatPrice } from "@/lib/api";
import { addToCart } from "@/lib/cart";
import PriceTag from "@/components/PriceTag";

function DetailSkeleton() {
  return (
    <div className="page wrap">
      <div className="detail">
        <div className="skeleton" style={{ aspectRatio: "3 / 4" }} />
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="skeleton" style={{ height: 14, width: "30%" }} />
          <div className="skeleton" style={{ height: 56, width: "90%" }} />
          <div className="skeleton" style={{ height: 40, width: "45%" }} />
          <div className="skeleton" style={{ height: 120 }} />
        </div>
      </div>
    </div>
  );
}

function ProductDetailContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const router = useRouter();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [selectedSize, setSelectedSize] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [sizeError, setSizeError] = useState(false);

  useEffect(() => {
    if (!id) { setLoading(false); return; }
    setLoading(true);
    productsApi
      .get(parseInt(id))
      .then((r) => setProduct(r.data ?? null))
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <DetailSkeleton />;

  if (failed) {
    return (
      <div className="page wrap">
        <p className="notice notice-error" role="alert">
          Không tải được sản phẩm. Kiểm tra kết nối mạng rồi tải lại trang.
        </p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="page wrap">
        <div className="empty">
          <h2>Không tìm thấy sản phẩm này</h2>
          <p>Sản phẩm có thể đã bị gỡ khỏi cửa hàng.</p>
          <Link href="/products" className="btn btn-primary">Xem sản phẩm khác</Link>
        </div>
      </div>
    );
  }

  const sizes = product.sizes;
  const discount = getDiscount(product.price, product.original_price);
  const soldOut = product.stock === 0;

  const add = (): boolean => {
    if (sizes.length > 0 && !selectedSize) {
      setSizeError(true);
      document.getElementById("size-group")?.focus();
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
    return true;
  };

  const handleAdd = () => {
    if (add()) {
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
    }
  };

  const handleBuyNow = () => {
    if (add()) router.push("/checkout");
  };

  return (
    <>
      <style>{`
        .detail-info { display: flex; flex-direction: column; gap: 28px; max-width: 520px; }
        .detail-info h1 { font-size: var(--fs-3xl); font-variation-settings: "wdth" 62; margin-top: 6px; }
        .detail-price { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; }
        .stock { font-size: var(--fs-sm); font-weight: 600; }
        .stock-low { color: var(--thread); }
        .size-head { display: flex; justify-content: space-between; margin-bottom: 10px; }
        .sizes { display: flex; flex-wrap: wrap; gap: 8px; border-radius: var(--r-sm); }
        .sizes:focus { outline: none; }
        .sizes:focus-visible { outline: 2px solid var(--indigo); outline-offset: 4px; }
        .size {
          min-width: 52px; min-height: 48px; padding: 0 14px;
          border: 1.5px solid var(--line-strong); border-radius: var(--r-sm); background: var(--surface);
          font-weight: 700; font-variant-numeric: tabular-nums;
        }
        .size:hover { border-color: var(--indigo); }
        .size[aria-checked="true"] { background: var(--indigo); border-color: var(--indigo); color: #fff; }
        .buy { display: flex; gap: 12px; flex-wrap: wrap; }
        .buy .btn { flex: 1 1 180px; }
        .desc { color: var(--ink-soft); line-height: 1.7; max-width: 60ch; }
        .perks { border-top: 1.5px solid var(--indigo); }
        .perks li { padding: 12px 0; border-bottom: 1px solid var(--line); font-size: var(--fs-sm); display: flex; justify-content: space-between; gap: 16px; }
        .perks li span:last-child { color: var(--ink-soft); text-align: right; }
      `}</style>

      <div className="page wrap">
        <nav className="crumbs" aria-label="Đường dẫn">
          <Link href="/products">Sản phẩm</Link>
          {product.category_name && (
            <>
              <span aria-hidden="true">/</span>
              <span>{product.category_name}</span>
            </>
          )}
        </nav>

        <div className="detail">
          <div className="detail-media">
            {product.image_url ? (
              <img src={product.image_url} alt={product.name} />
            ) : (
              <div className="img-missing">Chưa có ảnh</div>
            )}
          </div>

          <div className="detail-info">
            <div>
              {product.category_name && <span className="muted small">{product.category_name}</span>}
              <h1>{product.name}</h1>
            </div>

            <div className="detail-price">
              <PriceTag price={product.price} originalPrice={product.original_price} soldOut={soldOut} large />
              {discount > 0 && (
                <span className="sale-note">
                  Giảm {discount}%, tiết kiệm {formatPrice(product.original_price! - product.price)}
                </span>
              )}
              <span className={`stock${product.stock > 0 && product.stock < 10 ? " stock-low" : ""}`}>
                {soldOut
                  ? "Hết hàng"
                  : product.stock < 10
                  ? `Chỉ còn ${product.stock} sản phẩm`
                  : "Còn hàng"}
              </span>
            </div>

            {sizes.length > 0 && (
              <div>
                <div className="size-head">
                  <span className="field-label" id="size-label">Chọn size</span>
                  {selectedSize && <span className="small muted">Đã chọn {selectedSize}</span>}
                </div>
                <div
                  id="size-group"
                  className="sizes"
                  role="radiogroup"
                  aria-labelledby="size-label"
                  aria-describedby={sizeError ? "size-error" : undefined}
                  tabIndex={-1}
                >
                  {sizes.map((s) => (
                    <button
                      key={s}
                      type="button"
                      role="radio"
                      aria-checked={selectedSize === s}
                      className="size"
                      onClick={() => { setSelectedSize(s); setSizeError(false); }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                {sizeError && (
                  <p id="size-error" className="field-error" style={{ marginTop: 8 }}>
                    Chọn một size trước khi thêm vào giỏ.
                  </p>
                )}
              </div>
            )}

            {!soldOut && (
              <div>
                <span className="field-label" id="qty-label" style={{ display: "block", marginBottom: 10 }}>Số lượng</span>
                <div className="qty" role="group" aria-labelledby="qty-label">
                  <button type="button" aria-label="Giảm" disabled={quantity <= 1} onClick={() => setQuantity((q) => Math.max(1, q - 1))}>−</button>
                  <output aria-live="polite">{quantity}</output>
                  <button type="button" aria-label="Tăng" disabled={quantity >= product.stock} onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}>+</button>
                </div>
              </div>
            )}

            <div className="buy">
              <button
                className={`btn btn-primary${added ? " btn-ok" : ""}`}
                onClick={handleAdd}
                disabled={soldOut}
                aria-live="polite"
              >
                {soldOut ? "Hết hàng" : added ? "Đã thêm vào giỏ" : "Thêm vào giỏ"}
              </button>
              {!soldOut && (
                <button className="btn btn-outline" onClick={handleBuyNow}>Mua ngay</button>
              )}
            </div>

            {product.description && <p className="desc">{product.description}</p>}

            <ul className="perks">
              <li><span>Giao hàng</span><span>Miễn phí cho đơn từ 500.000 ₫</span></li>
              <li><span>Thanh toán</span><span>Trả tiền mặt khi nhận hàng</span></li>
              <li><span>Đổi trả</span><span>Trong 30 ngày nếu không vừa</span></li>
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}

export default function ProductDetailPage() {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <ProductDetailContent />
    </Suspense>
  );
}
