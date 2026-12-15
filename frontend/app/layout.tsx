import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const archivo = Archivo({
  subsets: ["latin", "vietnamese"],
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "LUXE Fashion – Quần áo may sẵn, giao tận nơi",
    template: "%s | LUXE Fashion",
  },
  description:
    "Áo, quần, váy đầm và phụ kiện may sẵn. Giao hàng toàn quốc, trả tiền khi nhận hàng.",
  keywords: ["thời trang", "quần áo", "váy đầm", "mua sắm online"],
  openGraph: {
    type: "website",
    siteName: "LUXE Fashion",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" className={archivo.variable}>
      <body>
        <a href="#main" className="skip-link">Bỏ qua tới nội dung</a>
        <Navbar />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
