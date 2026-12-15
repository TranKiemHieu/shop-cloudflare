"use client";

import { useState, useEffect, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { productsApi, categoriesApi, Product, Category } from "@/lib/api";
import ProductCard from "@/components/ProductCard";
import ProductGridSkeleton from "@/components/ProductGridSkeleton";
import { CATEGORY_LINKS } from "@/lib/categories";

const LIMIT = 12;

export default function ProductsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const urlSearch = searchParams.get("search") ?? "";
  const activeCategory = searchParams.get("category") ?? "";
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1") || 1);

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState(urlSearch);

  // Keep the input in step when the navbar search changes the URL.
  const [lastUrlSearch, setLastUrlSearch] = useState(urlSearch);
  if (urlSearch !== lastUrlSearch) {
    setLastUrlSearch(urlSearch);
    setSearch(urlSearch);
  }

  const pushParams = useCallback((update: (p: URLSearchParams) => void) => {
    const params = new URLSearchParams(searchParams.toString());
    update(params);
    const qs = params.toString();
    router.push(qs ? `/products?${qs}` : "/products");
  }, [searchParams, router]);

  // Debounce typing into the URL.
  useEffect(() => {
    if (search === urlSearch) return;
    const t = setTimeout(() => {
      pushParams((p) => {
        if (search.trim()) p.set("search", search.trim()); else p.delete("search");
        p.delete("page");
      });
    }, 400);
    return () => clearTimeout(t);
  }, [search, urlSearch, pushParams]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setFailed(false);
    productsApi
      .list({ category: activeCategory || undefined, search: urlSearch || undefined, page, limit: LIMIT })
      .then((res) => {
        if (cancelled) return;
        setProducts(res.data ?? []);
        setTotal(res.total ?? 0);
      })
      .catch(() => !cancelled && setFailed(true))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [activeCategory, urlSearch, page]);

  useEffect(() => {
    categoriesApi.list().then((r) => {
      const order = (slug: string) => {
        const i = CATEGORY_LINKS.findIndex((c) => c.slug === slug);
        return i === -1 ? 99 : i;
      };
      setCategories([...(r.data ?? [])].sort((a, b) => order(a.slug) - order(b.slug)));
    }).catch(() => {});
  }, []);

  const setCategory = (slug: string) =>
    pushParams((p) => {
      if (slug) p.set("category", slug); else p.delete("category");
      p.delete("page");
    });

  const goToPage = (n: number) => {
    pushParams((p) => { if (n > 1) p.set("page", String(n)); else p.delete("page"); });
    window.scrollTo({ top: 0 });
  };

  const totalPages = Math.ceil(total / LIMIT);
  const categoryName = categories.find((c) => c.slug === activeCategory)?.name;
  const title = categoryName ?? (activeCategory ? "Sản phẩm" : "Tất cả sản phẩm");

  return (
    <>
      <style>{`
        .filters { display: flex; gap: 24px; align-items: center; justify-content: space-between; flex-wrap: wrap; border-block: 1.5px solid var(--indigo); padding-block: 12px; margin-bottom: 20px; }
        .seg { display: flex; gap: 4px; flex-wrap: wrap; }
        .seg button { min-height: 40px; padding: 0 14px; border-radius: var(--r-sm); font-weight: 600; }
        .seg button:hover { background: rgba(31,43,92,0.06); }
        .seg button[aria-pressed="true"] { background: var(--indigo); color: #fff; }
        .filters .search { position: relative; width: min(320px, 100%); }
        .filters .search svg { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: var(--ink-soft); pointer-events: none; }
        .filters .search .input { min-height: 40px; padding-left: 40px; }
        .result-meta { color: var(--ink-soft); font-size: var(--fs-sm); margin-bottom: 28px; }
        .pager { display: flex; gap: 6px; justify-content: center; margin-top: 64px; flex-wrap: wrap; }
        .pager button { min-width: 44px; min-height: 44px; padding: 0 12px; border-radius: var(--r-sm); font-weight: 650; border: 1.5px solid var(--line-strong); }
        .pager button:hover:not(:disabled) { border-color: var(--indigo); }
        .pager button[aria-current="page"] { background: var(--indigo); border-color: var(--indigo); color: #fff; }
        .pager button:disabled { opacity: 0.35; cursor: not-allowed; }
      `}</style>

      <div className="page wrap">
        <div className="page-head">
          <h1>{title}</h1>
        </div>

        <div className="filters">
          <div className="seg" role="group" aria-label="Lọc theo danh mục">
            <button aria-pressed={!activeCategory} onClick={() => setCategory("")}>Tất cả</button>
            {categories.map((c) => (
              <button key={c.slug} aria-pressed={activeCategory === c.slug} onClick={() => setCategory(c.slug)}>
                {c.name}
              </button>
            ))}
          </div>
          <div className="search" role="search">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" />
            </svg>
            <label htmlFor="q" className="sr-only">Tìm trong danh sách</label>
            <input
              id="q"
              className="input"
              type="search"
              placeholder="Tìm theo tên sản phẩm"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <p className="result-meta" aria-live="polite">
          {loading ? "Đang tải…" : `${total} sản phẩm${urlSearch ? ` khớp với “${urlSearch}”` : ""}`}
        </p>

        {failed ? (
          <p className="notice notice-error" role="alert">
            Không tải được sản phẩm. Kiểm tra kết nối mạng rồi tải lại trang.
          </p>
        ) : loading ? (
          <ProductGridSkeleton />
        ) : products.length > 0 ? (
          <div className="product-grid">
            {products.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        ) : (
          <div className="empty">
            <h2>Không có sản phẩm nào khớp</h2>
            <p>Thử bỏ bớt từ khóa hoặc chọn danh mục khác.</p>
            <button
              className="btn btn-outline"
              onClick={() => { setSearch(""); router.push("/products"); }}
            >
              Xóa bộ lọc
            </button>
          </div>
        )}

        {totalPages > 1 && (
          <nav className="pager" aria-label="Phân trang">
            <button disabled={page <= 1} onClick={() => goToPage(page - 1)}>Trang trước</button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              <button key={n} aria-current={page === n ? "page" : undefined} onClick={() => goToPage(n)}>
                {n}
              </button>
            ))}
            <button disabled={page >= totalPages} onClick={() => goToPage(page + 1)}>Trang sau</button>
          </nav>
        )}
      </div>
    </>
  );
}
