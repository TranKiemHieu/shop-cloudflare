import { Suspense } from "react";
import ProductsContent from "./ProductsContent";
import ProductGridSkeleton from "@/components/ProductGridSkeleton";

export const metadata = {
  title: "Tất cả sản phẩm",
  description: "Áo, quần, váy đầm và phụ kiện tại LUXE Fashion",
};

export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="page wrap">
          <ProductGridSkeleton />
        </div>
      }
    >
      <ProductsContent />
    </Suspense>
  );
}
