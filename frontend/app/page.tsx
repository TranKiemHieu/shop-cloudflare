"use client";

import { useState, useEffect } from "react";
import { productsApi, categoriesApi, Product, Category, formatPrice } from "@/lib/api";
import ProductCard from "@/components/ProductCard";
import Link from "next/link";

export default function HomePage() {
  const [featured, setFeatured] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      productsApi.list({ featured: true, limit: 8 }),
      categoriesApi.list(),
    ]).then(([featuredRes, categoriesRes]) => {
      setFeatured(featuredRes.data ?? []);
      setCategories(categoriesRes.data ?? []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  return (
    <>
      <style>{`
        .hero { padding: 40px 0 72px; }
        .hero-content {
          max-width: 1280px; margin: 0 auto; padding: 0 24px;
          display: grid; grid-template-columns: 1.15fr 0.85fr; gap: 56px; align-items: end;
        }
        .hero-kicker { font-size: 15px; font-weight: 600; color: var(--gold); margin-bottom: 20px; }
        .hero-title {
          font-family: var(--font-display);
          font-size: clamp(52px, 8.6vw, 132px);
          font-weight: 800;
          font-variation-settings: "opsz" 96;
          line-height: 0.92;
          letter-spacing: -0.045em;
          margin-bottom: 32px;
          animation: heroIn 0.9s cubic-bezier(0.2, 0, 0, 1) both;
        }
        .hero-title span { display: block; }
        .hero-title span:nth-child(2) { padding-left: 0.6em; animation-delay: 0.08s; }
        @keyframes heroIn {
          from { opacity: 0; transform: translateY(24px); }
          to { opacity: 1; transform: none; }
        }
        .hero-desc { font-size: 17px; color: var(--text-secondary); line-height: 1.7; max-width: 44ch; margin-bottom: 32px; }
        .hero-cta { display: flex; gap: 12px; flex-wrap: wrap; }
        .hero-visual {
          position: relative;
          background: var(--tint);
          border-radius: var(--radius-xl);
          padding: 18px;
        }
        .hero-visual img {
          width: 100%; aspect-ratio: 4/5; object-fit: cover;
          border-radius: calc(var(--radius-xl) - 12px);
        }
        .hero-caption {
          display: flex; justify-content: space-between; gap: 12px;
          padding: 14px 6px 2px; font-size: 13px; color: var(--gold-dark); font-weight: 500;
        }

        .categories-section { padding: 72px 0; border-top: 1px solid var(--border); }
        .cat-head { display: flex; justify-content: space-between; align-items: end; gap: 24px; margin-bottom: 24px; }
        .cat-head h2 { font-size: clamp(30px, 4vw, 48px); }
        .cat-list { list-style: none; border-top: 1px solid var(--border); }
        .cat-row {
          display: flex; align-items: baseline; justify-content: space-between; gap: 16px;
          padding: 18px 20px; border-bottom: 1px solid var(--border);
          border-radius: 0; transition: background 0.2s ease, padding 0.2s ease;
        }
        .cat-row:hover, .cat-row:focus-visible { background: var(--tint); padding-left: 32px; }
        .cat-name {
          font-family: var(--font-display);
          font-size: clamp(28px, 5vw, 56px); font-weight: 700; letter-spacing: -0.03em; line-height: 1.1;
        }
        .cat-count { font-size: 14px; color: var(--text-secondary); white-space: nowrap; }

        .featured-section { padding: 72px 0 24px; }
        .section-top { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; margin-bottom: 36px; }
        .section-top h2 { font-size: clamp(30px, 4vw, 48px); }
        .view-all-link {
          font-size: 14px; font-weight: 600; color: var(--text-primary);
          border-bottom: 1.5px solid currentColor; padding-bottom: 2px;
        }
        .view-all-link:hover { color: var(--gold); }

        .promo-banner {
          margin: 72px 0 0;
          background: var(--text-primary);
          color: var(--bg-card);
          border-radius: var(--radius-xl);
          padding: 56px 48px;
          display: grid; grid-template-columns: 1fr auto; gap: 32px; align-items: end;
        }
        .promo-title { font-size: clamp(32px, 4.4vw, 56px); margin-bottom: 14px; color: #fff; }
        .promo-desc { color: #c4c8d6; font-size: 16px; max-width: 48ch; }
        .promo-banner .btn-primary { background: var(--tint); color: var(--text-primary); }
        .promo-banner .btn-primary:hover { background: #fff; box-shadow: none; }

        @media (max-width: 900px) {
          .hero-content { grid-template-columns: 1fr; gap: 40px; }
          .hero-visual { max-width: 520px; }
          .promo-banner { grid-template-columns: 1fr; padding: 40px 28px; }
        }
        @media (max-width: 640px) {
          .hero { padding-top: 24px; }
          .section-top, .cat-head { flex-direction: column; align-items: flex-start; }
          .cat-row { padding: 16px 8px; }
          .cat-row:hover { padding-left: 16px; }
        }
      `}</style>

      {/* HERO */}
      <section className="hero">
        <div className="hero-content">
          <div>
            <p className="hero-kicker">Bộ sưu tập Đông 2026</p>
            <h1 className="hero-title">
              <span>Mặc nhẹ,</span>
              <span>sống chậm.</span>
            </h1>
            <p className="hero-desc">
              Áo, quần, váy đầm may từ chất liệu tự nhiên, dáng đơn giản để
              phối được nhiều kiểu và mặc được nhiều năm.
            </p>
            <div className="hero-cta">
              <Link href="/products" className="btn btn-primary btn-lg">Xem tất cả sản phẩm</Link>
              <Link href="/products?featured=true" className="btn btn-secondary btn-lg">Sản phẩm nổi bật</Link>
            </div>
          </div>
          <figure className="hero-visual">
            <img src="https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800&q=80" alt="Người mẫu mặc trang phục trong bộ sưu tập mới" />
            <figcaption className="hero-caption">
              <span>Miễn phí giao hàng cho đơn trên 500.000₫</span>
              <span>Đổi trả trong 30 ngày</span>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="categories-section">
        <div className="container">
          <div className="cat-head">
            <h2>Mua theo danh mục</h2>
          </div>
          <ul className="cat-list">
            {[
              { slug: "ao", name: "Áo" },
              { slug: "quan", name: "Quần" },
              { slug: "vay-dam", name: "Váy & đầm" },
              { slug: "phu-kien", name: "Phụ kiện" },
            ].map((cat) => {
              const found = categories.find((c) => c.slug === cat.slug);
              return (
                <li key={cat.slug}>
                  <Link href={`/products?category=${cat.slug}`} className="cat-row">
                    <span className="cat-name">{cat.name}</span>
                    <span className="cat-count">{found?.product_count ?? 0} sản phẩm</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* FEATURED PRODUCTS */}
      <section className="featured-section">
        <div className="container">
          <div className="section-top">
            <h2>Được yêu thích tuần này</h2>
            <Link href="/products" className="view-all-link">Xem tất cả</Link>
          </div>

          {loading ? (
            <div className="product-grid">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i}>
                  <div className="skeleton" style={{ aspectRatio: "3/4", borderRadius: 16 }} />
                  <div style={{ padding: "14px 2px", display: "flex", flexDirection: "column", gap: 10 }}>
                    <div className="skeleton" style={{ height: 12, width: "50%" }} />
                    <div className="skeleton" style={{ height: 16 }} />
                    <div className="skeleton" style={{ height: 14, width: "35%" }} />
                  </div>
                </div>
              ))}
            </div>
          ) : featured.length > 0 ? (
            <div className="product-grid">
              {featured.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          ) : (
            <div style={{ padding: "48px 0", color: "var(--text-secondary)" }}>
              <p>Chưa có sản phẩm nổi bật. <Link href="/admin" style={{ color: "var(--gold)", fontWeight: 600 }}>Thêm sản phẩm trong trang quản trị</Link></p>
            </div>
          )}

          <div className="promo-banner">
            <div>
              <h2 className="promo-title">Giảm 20% cho đơn hàng đầu tiên</h2>
              <p className="promo-desc">
                Áp dụng cho mọi sản phẩm trong cửa hàng.
              </p>
            </div>
            <Link href="/products" className="btn btn-primary btn-lg">Bắt đầu mua sắm</Link>
          </div>
        </div>
      </section>
    </>
  );
}
