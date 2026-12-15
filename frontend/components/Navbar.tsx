"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { getCartCount, getCart } from "@/lib/cart";
import { CATEGORY_LINKS } from "@/lib/categories";


export default function Navbar() {
  const [cartCount, setCartCount] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const updateCount = () => setCartCount(getCartCount(getCart()));
    updateCount();
    window.addEventListener("cartUpdated", updateCount);
    window.addEventListener("storage", updateCount);
    return () => {
      window.removeEventListener("cartUpdated", updateCount);
      window.removeEventListener("storage", updateCount);
    };
  }, []);

  // Close the mobile menu whenever the route changes.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setMenuOpen(false);
  }

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    router.push(q ? `/products?search=${encodeURIComponent(q)}` : "/products");
    setMenuOpen(false);
  };

  return (
    <>
      <style>{`
        .nav {
          position: sticky; top: 0; z-index: 100;
          background: rgba(244, 245, 247, 0.94);
          backdrop-filter: saturate(1.4) blur(10px);
          -webkit-backdrop-filter: saturate(1.4) blur(10px);
          border-bottom: 1px solid var(--line);
        }
        .nav-inner { height: var(--nav-h); display: flex; align-items: center; gap: 32px; }
        .nav-logo {
          font-size: 1.75rem; font-weight: 900; letter-spacing: -0.01em;
          font-variation-settings: "wdth" 62; line-height: 1;
        }
        .nav-logo small { font-size: 0.55em; font-weight: 600; font-variation-settings: "wdth" 100; margin-left: 4px; color: var(--ink-soft); }
        .nav-cats { display: flex; gap: 4px; }
        .nav-cats a { padding: 8px 10px; font-weight: 600; border-radius: var(--r-sm); }
        .nav-cats a:hover { background: rgba(31,43,92,0.06); }
        .nav-right { margin-left: auto; display: flex; align-items: center; gap: 12px; }
        .nav-search { position: relative; }
        .nav-search input {
          width: 220px; min-height: 40px; padding: 6px 12px 6px 36px;
          border: 1.5px solid var(--line-strong); border-radius: var(--r-sm); background: var(--surface);
          font-size: var(--fs-sm);
        }
        .nav-search input:focus { outline: none; border-color: var(--indigo); }
        .nav-search svg { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--ink-soft); pointer-events: none; }
        .nav-cart {
          display: inline-flex; align-items: center; gap: 8px; min-height: 40px; padding: 0 14px;
          border-radius: var(--r-sm); background: var(--indigo); color: #fff; font-weight: 650; font-size: var(--fs-sm);
        }
        .nav-cart:hover { background: var(--indigo-deep); }
        .nav-cart b {
          min-width: 22px; height: 22px; padding: 0 6px; border-radius: 11px;
          background: var(--tape); color: var(--indigo-deep); font-size: 12px;
          display: inline-grid; place-items: center; font-variant-numeric: tabular-nums;
        }
        .nav-toggle { display: none; min-height: 40px; padding: 0 12px; font-weight: 650; border: 1.5px solid var(--line-strong); border-radius: var(--r-sm); }
        .nav-panel { border-top: 1px solid var(--line); padding: 16px 0 24px; }
        .nav-panel a { display: block; padding: 12px 0; font-size: var(--fs-md); font-weight: 700; border-bottom: 1px solid var(--line); }
        .nav-panel form { position: relative; margin-bottom: 8px; }
        .nav-panel input { padding-left: 40px; }
        .nav-panel svg { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: var(--ink-soft); }
        @media (max-width: 960px) {
          .nav-cats, .nav-search { display: none; }
          .nav-toggle { display: inline-flex; align-items: center; }
        }
      `}</style>

      <header className="nav">
        <div className="wrap nav-inner">
          <Link href="/" className="nav-logo" aria-label="LUXE Fashion, trang chủ">
            LUXE<small>Fashion</small>
          </Link>

          <nav aria-label="Danh mục" className="nav-cats">
            {CATEGORY_LINKS.map((c) => (
              <Link key={c.slug} href={`/products?category=${c.slug}`}>{c.label}</Link>
            ))}
            <Link href="/products">Tất cả</Link>
          </nav>

          <div className="nav-right">
            <form className="nav-search" role="search" onSubmit={submitSearch}>
              <SearchIcon />
              <label htmlFor="nav-q" className="sr-only">Tìm sản phẩm</label>
              <input
                id="nav-q"
                type="search"
                placeholder="Tìm áo, quần, váy…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </form>

            <Link href="/cart" className="nav-cart" aria-label={`Giỏ hàng, ${cartCount} sản phẩm`}>
              Giỏ hàng <b>{cartCount}</b>
            </Link>

            <button
              className="nav-toggle"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-controls="nav-panel"
            >
              {menuOpen ? "Đóng" : "Menu"}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div id="nav-panel" className="nav-panel">
            <div className="wrap">
              <form role="search" onSubmit={submitSearch}>
                <SearchIcon />
                <label htmlFor="nav-q-m" className="sr-only">Tìm sản phẩm</label>
                <input
                  id="nav-q-m"
                  className="input"
                  type="search"
                  placeholder="Tìm áo, quần, váy…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </form>
              {CATEGORY_LINKS.map((c) => (
                <Link key={c.slug} href={`/products?category=${c.slug}`}>{c.label}</Link>
              ))}
              <Link href="/products">Tất cả sản phẩm</Link>
            </div>
          </div>
        )}
      </header>
    </>
  );
}

function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" />
    </svg>
  );
}
