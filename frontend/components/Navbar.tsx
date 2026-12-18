"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { getCartCount, getCart } from "@/lib/cart";

export default function Navbar() {
  const [cartCount, setCartCount] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const updateCount = () => setCartCount(getCartCount(getCart()));
    updateCount();
    window.addEventListener("cartUpdated", updateCount);
    return () => window.removeEventListener("cartUpdated", updateCount);
  }, []);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const navLinks = [
    { href: "/", label: "Trang chủ" },
    { href: "/products", label: "Sản phẩm" },
    { href: "/admin", label: "Quản trị" },
  ];

  return (
    <>
      <style>{`
        .navbar {
          position: fixed; top: 0; left: 0; right: 0; z-index: 100;
          padding: 0 24px;
          background: rgba(244, 245, 247, 0.85);
          backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);
          border-bottom: 1px solid transparent;
          transition: border-color 0.2s ease;
        }
        .navbar.scrolled { border-bottom-color: var(--border); }
        .navbar-inner {
          max-width: 1280px; margin: 0 auto; height: 72px;
          display: flex; align-items: center; justify-content: space-between; gap: 24px;
        }
        .navbar-logo {
          font-family: var(--font-display);
          font-size: 26px; font-weight: 800; letter-spacing: -0.04em;
          color: var(--text-primary);
        }
        .navbar-logo span { font-weight: 500; color: var(--text-secondary); margin-left: 4px; font-size: 0.7em; letter-spacing: 0; }
        .navbar-links {
          display: flex; align-items: center; gap: 4px; list-style: none;
          background: var(--bg-card); border: 1px solid var(--border); border-radius: 999px; padding: 4px;
        }
        .navbar-links a {
          display: block; padding: 8px 18px; border-radius: 999px;
          font-size: 14px; font-weight: 500; color: var(--text-secondary);
          transition: background 0.15s ease, color 0.15s ease;
        }
        .navbar-links a:hover { color: var(--text-primary); background: var(--bg-secondary); }
        .navbar-links a.active { color: var(--on-accent); background: var(--text-primary); }
        .navbar-cart {
          position: relative; height: 42px; padding: 0 16px 0 14px;
          display: flex; align-items: center; gap: 8px;
          border-radius: 999px; background: var(--bg-card); border: 1px solid var(--border);
          color: var(--text-primary); font-size: 14px; font-weight: 600;
          transition: border-color 0.15s ease;
        }
        .navbar-cart:hover { border-color: var(--text-primary); }
        .cart-badge {
          min-width: 20px; height: 20px; padding: 0 6px;
          background: var(--gold); color: var(--on-accent);
          font-size: 11px; font-weight: 700; border-radius: 999px;
          display: flex; align-items: center; justify-content: center;
        }
        .navbar-right { display: flex; align-items: center; gap: 10px; }
        .menu-toggle {
          display: none; width: 42px; height: 42px;
          align-items: center; justify-content: center; flex-direction: column; gap: 5px;
          border-radius: 999px; background: var(--bg-card); border: 1px solid var(--border);
        }
        .menu-toggle span { display: block; width: 18px; height: 2px; background: var(--text-primary); border-radius: 2px; transition: var(--transition); }
        .menu-toggle.open span:nth-child(1) { transform: rotate(45deg) translate(5px, 5px); }
        .menu-toggle.open span:nth-child(2) { opacity: 0; }
        .menu-toggle.open span:nth-child(3) { transform: rotate(-45deg) translate(5px, -5px); }
        .mobile-menu {
          display: none; position: fixed; top: 72px; left: 0; right: 0; z-index: 99;
          background: var(--bg-primary); border-bottom: 1px solid var(--border);
          padding: 8px 16px 20px; flex-direction: column;
          box-shadow: var(--shadow-md);
        }
        .mobile-menu.open { display: flex; }
        .mobile-menu a {
          font-family: var(--font-display); font-size: 28px; font-weight: 700; letter-spacing: -0.02em;
          color: var(--text-secondary); padding: 12px 4px; border-bottom: 1px solid var(--border);
        }
        .mobile-menu a:hover, .mobile-menu a.active { color: var(--text-primary); }
        @media (max-width: 768px) {
          .navbar { padding: 0 16px; }
          .navbar-links { display: none; }
          .menu-toggle { display: flex; }
          .cart-label { display: none; }
        }
      `}</style>

      <nav className={`navbar${scrolled ? " scrolled" : ""}`}>
        <div className="navbar-inner">
          <Link href="/" className="navbar-logo">
            luxe<span>fashion</span>
          </Link>

          <ul className="navbar-links">
            {navLinks.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className={pathname === l.href ? "active" : ""}
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>

          <div className="navbar-right">
            <Link href="/cart" className="navbar-cart" aria-label={`Giỏ hàng, ${cartCount} sản phẩm`}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
              </svg>
              <span className="cart-label">Giỏ hàng</span>
              {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
            </Link>

            <button
              className={`menu-toggle${menuOpen ? " open" : ""}`}
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Toggle menu"
            >
              <span /><span /><span />
            </button>
          </div>
        </div>
      </nav>

      <div className={`mobile-menu${menuOpen ? " open" : ""}`}>
        {navLinks.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={pathname === l.href ? "active" : ""}
          >
            {l.label}
          </Link>
        ))}
      </div>
    </>
  );
}
