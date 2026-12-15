import Link from "next/link";
import { CATEGORY_LINKS } from "@/lib/categories";

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <>
      <style>{`
        .foot { background: var(--indigo); color: #e6e9f2; margin-top: auto; }
        .foot-main { display: grid; grid-template-columns: 1.6fr 1fr 1fr; gap: 48px; padding-block: 64px 48px; }
        .foot-brand { font-size: 3rem; font-weight: 900; font-variation-settings: "wdth" 62; line-height: 1; color: #fff; }
        .foot-main p { margin-top: 14px; max-width: 36ch; color: #b9c0d6; }
        .foot h2 { font-size: var(--fs-base); font-variation-settings: "wdth" 100; font-weight: 700; color: #fff; margin-bottom: 14px; }
        .foot li + li { margin-top: 8px; }
        .foot a:hover { color: var(--tape); }
        .foot-base { border-top: 1px solid rgba(255,255,255,0.14); padding-block: 20px; display: flex; justify-content: space-between; gap: 16px; flex-wrap: wrap; font-size: var(--fs-sm); color: #b9c0d6; }
        @media (max-width: 720px) {
          .foot-main { grid-template-columns: 1fr 1fr; gap: 32px; padding-block: 48px 32px; }
          .foot-main > div:first-child { grid-column: 1 / -1; }
        }
      `}</style>

      <footer className="foot">
        <div className="wrap foot-main">
          <div>
            <div className="foot-brand">LUXE</div>
            <p>
              Quần áo may sẵn cho đi làm, đi chơi và đi tiệc. Giao hàng toàn
              quốc, kiểm tra hàng rồi mới trả tiền.
            </p>
          </div>

          <div>
            <h2>Mua sắm</h2>
            <ul>
              {CATEGORY_LINKS.map((c) => (
                <li key={c.slug}><Link href={`/products?category=${c.slug}`}>{c.label}</Link></li>
              ))}
              <li><Link href="/products">Tất cả sản phẩm</Link></li>
            </ul>
          </div>

          <div>
            <h2>Mua hàng</h2>
            <ul>
              <li>Miễn phí giao hàng cho đơn từ 500.000 ₫</li>
              <li>Trả tiền khi nhận hàng (COD)</li>
              <li>Đổi trả trong 30 ngày</li>
              <li><Link href="/cart">Xem giỏ hàng</Link></li>
            </ul>
          </div>
        </div>

        <div className="wrap foot-base">
          <span>© {year} LUXE Fashion</span>
          <Link href="/admin">Quản lý cửa hàng</Link>
        </div>
      </footer>
    </>
  );
}
