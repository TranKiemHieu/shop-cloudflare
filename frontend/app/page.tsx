"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { productsApi, categoriesApi, Product, Category, formatPrice } from "@/lib/api";
import { CATEGORY_LINKS } from "@/lib/categories";
import ProductCard from "@/components/ProductCard";
import ProductGridSkeleton from "@/components/ProductGridSkeleton";
import PriceTag from "@/components/PriceTag";

export default function HomePage() {
  const [featured, setFeatured] = useState<Product[]>([]);
  const [latest, setLatest] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    Promise.all([
      productsApi.list({ featured: true, limit: 10 }),
      productsApi.list({ limit: 8 }),
      categoriesApi.list(),
    ])
      .then(([f, l, c]) => {
        setFeatured(f.data ?? []);
        setLatest(l.data ?? []);
        setCategories(c.data ?? []);
      })
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, []);

  const pool = [...featured, ...latest];
  const minPrice = pool.length ? Math.min(...pool.map((p) => p.price)) : null;

  return (
    <>
      <style>{`
        .hero { padding-top: 56px; overflow: hidden; }
        .hero-top { display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr); gap: 48px; align-items: end; }
        .hero h1 { font-size: var(--fs-hero); }
        .hero-side { display: flex; flex-direction: column; gap: 24px; padding-bottom: 12px; }
        .hero-ctas { display: flex; gap: 12px; flex-wrap: wrap; }

        .rail-wrap { margin-top: 56px; }
        .rail-head { display: flex; justify-content: space-between; align-items: baseline; gap: 16px; margin-bottom: 4px; }
        .rail-head h2 { font-size: var(--fs-md); font-variation-settings: "wdth" 100; font-weight: 700; }
        .rail {
          overflow-x: auto;
          scrollbar-width: thin;
          padding-bottom: 24px;
        }
        .rail-track {
          position: relative;
          display: flex;
          gap: 28px;
          width: max-content;
          padding: 34px 32px 0 max(32px, calc((100vw - 1280px) / 2 + 32px));
          min-width: 100%;
        }
        .rail-track::before { /* the clothes rail */
          content: "";
          position: absolute;
          left: 0; right: 0; top: 10px;
          height: 5px;
          border-radius: 3px;
          background: linear-gradient(var(--line-strong), var(--ink-soft));
        }
        .hang {
          position: relative;
          width: 210px;
          transform-origin: 50% -24px;
          animation: settle 1.1s var(--ease) backwards;
        }
        .hang::before { /* hook */
          z-index: 1;
          content: "";
          position: absolute;
          left: 50%; top: -28px;
          width: 14px; height: 18px;
          margin-left: -7px;
          border: 2.5px solid var(--ink-soft);
          border-bottom: 0;
          border-radius: 8px 8px 0 0;
        }
        .hang::after { /* shoulders of the hanger */
          content: "";
          position: absolute;
          left: 14%; right: 14%; top: -10px;
          height: 10px;
          border: 2.5px solid var(--ink-soft);
          border-bottom: 0;
          clip-path: polygon(50% 0, 100% 100%, 0 100%);
        }
        .hang-img { aspect-ratio: 3 / 4; background: var(--img-bg); border-radius: var(--r-sm); overflow: hidden; }
        .hang-img img { width: 100%; height: 100%; object-fit: cover; }
        .hang-name { margin: 10px 0 8px; font-weight: 650; font-size: var(--fs-sm); line-height: 1.35; }
        .hang:hover .hang-name { text-decoration: underline; text-underline-offset: 3px; }
        @keyframes settle {
          0% { transform: rotate(-5deg); }
          55% { transform: rotate(2deg); }
          80% { transform: rotate(-0.8deg); }
          100% { transform: rotate(0); }
        }

        .facts { display: grid; grid-template-columns: repeat(3, 1fr); border-block: 1.5px solid var(--indigo); margin-top: 32px; }
        .facts div { padding: 20px 24px; }
        .facts div + div { border-left: 1px solid var(--line); }
        .facts strong { display: block; font-size: var(--fs-md); font-variation-settings: "wdth" 80; }
        .facts span { color: var(--ink-soft); font-size: var(--fs-sm); }

        .section { padding-top: 96px; }
        .section-head { display: flex; justify-content: space-between; align-items: baseline; gap: 16px; margin-bottom: 32px; flex-wrap: wrap; }

        .cats { display: grid; grid-template-columns: repeat(4, 1fr); border-top: 1.5px solid var(--indigo); }
        .cat { padding: 24px 24px 28px 0; border-bottom: 1px solid var(--line); display: flex; flex-direction: column; gap: 4px; }
        .cat + .cat { padding-left: 24px; border-left: 1px solid var(--line); }
        .cat-word { font-size: clamp(2.2rem, 4.4vw, 3.4rem); font-weight: 850; font-variation-settings: "wdth" 62; line-height: 1; transition: color 0.15s; }
        .cat:hover .cat-word { color: var(--tape-deep); }
        .cat-count { color: var(--ink-soft); font-size: var(--fs-sm); }

        @media (max-width: 960px) {
          .hero-top { grid-template-columns: 1fr; gap: 24px; }
          .cats { grid-template-columns: 1fr 1fr; }
          .cat:nth-child(3) { padding-left: 0; border-left: 0; }
        }
        @media (max-width: 720px) {
          .hero { padding-top: 32px; }
          .rail-wrap { margin-top: 36px; }
          .rail-track { padding-inline: 18px; gap: 18px; }
          .hang { width: 150px; }
          .facts { grid-template-columns: 1fr; }
          .facts div + div { border-left: 0; border-top: 1px solid var(--line); }
          .facts div { padding: 14px 0; }
          .section { padding-top: 64px; }
        }
      `}</style>

      <section className="hero" aria-labelledby="hero-title">
        <div className="wrap hero-top">
          <h1 id="hero-title" className="display">Hôm nay mặc gì?</h1>
          <div className="hero-side">
            <p className="lede">
              Áo, quần, váy đầm may sẵn
              {minPrice !== null && <> từ {formatPrice(minPrice)}</>}.
              Giao tận nơi, kiểm tra hàng rồi mới trả tiền.
            </p>
            <div className="hero-ctas">
              <Link href="/products" className="btn btn-primary">Xem tất cả sản phẩm</Link>
              <Link href="/products?category=vay-dam" className="btn btn-outline">Váy &amp; Đầm</Link>
            </div>
          </div>
        </div>

        <div className="rail-wrap">
          <div className="wrap rail-head">
            <h2>Được chọn nhiều</h2>
            <span className="small muted">Kéo ngang để xem thêm</span>
          </div>
          <div className="rail" tabIndex={0} aria-label="Sản phẩm nổi bật">
            <ul className="rail-track">
              {loading
                ? Array.from({ length: 6 }).map((_, i) => (
                    <li key={i} className="hang" style={{ animation: "none" }}>
                      <div className="skeleton" style={{ aspectRatio: "3 / 4" }} />
                    </li>
                  ))
                : featured.map((p, i) => (
                    <li key={p.id} className="hang" style={{ animationDelay: `${i * 70}ms` }}>
                      <Link href={`/products/detail?id=${p.id}`}>
                        <div className="hang-img">
                          {p.image_url ? <img src={p.image_url} alt="" /> : <div className="img-missing">Chưa có ảnh</div>}
                        </div>
                        <p className="hang-name">{p.name}</p>
                      </Link>
                      <PriceTag price={p.price} originalPrice={p.original_price} soldOut={p.stock === 0} />
                    </li>
                  ))}
            </ul>
          </div>
        </div>

        <div className="wrap">
          <div className="facts">
            <div><strong>Miễn phí giao hàng</strong><span>Cho đơn từ 500.000 ₫, còn lại 30.000 ₫</span></div>
            <div><strong>Trả tiền khi nhận</strong><span>Mở hộp, kiểm tra rồi mới thanh toán</span></div>
            <div><strong>Đổi trả 30 ngày</strong><span>Không vừa size thì đổi size khác</span></div>
          </div>
        </div>
      </section>

      {failed && (
        <div className="wrap" style={{ marginTop: 32 }}>
          <p className="notice notice-error" role="alert">
            Không tải được sản phẩm. Kiểm tra kết nối mạng rồi tải lại trang.
          </p>
        </div>
      )}

      <section className="section wrap" aria-labelledby="cats-title">
        <div className="section-head">
          <h2 id="cats-title">Mua theo loại</h2>
        </div>
        <div className="cats">
          {CATEGORY_LINKS.map((c) => {
            const count = categories.find((x) => x.slug === c.slug)?.product_count;
            return (
              <Link key={c.slug} href={`/products?category=${c.slug}`} className="cat">
                <span className="cat-word">{c.label}</span>
                <span className="cat-count">{count === undefined ? " " : count === 0 ? "Sắp có hàng" : `${count} mẫu`}</span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="section wrap" aria-labelledby="latest-title" style={{ paddingBottom: 96 }}>
        <div className="section-head">
          <h2 id="latest-title">Đang bán</h2>
          <Link href="/products" className="text-link">Xem tất cả</Link>
        </div>
        {loading ? (
          <ProductGridSkeleton count={4} />
        ) : latest.length > 0 ? (
          <div className="product-grid">
            {latest.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        ) : (
          <div className="empty">
            <h2>Cửa hàng chưa có sản phẩm</h2>
            <p>Thêm sản phẩm đầu tiên trong trang quản lý để nó xuất hiện ở đây.</p>
            <Link href="/admin" className="btn btn-primary">Mở trang quản lý</Link>
          </div>
        )}
      </section>
    </>
  );
}
