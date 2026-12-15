export default function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="product-grid" aria-busy="true" aria-label="Đang tải sản phẩm">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="pcard">
          <div className="skeleton" style={{ aspectRatio: "3 / 4" }} />
          <div className="skeleton" style={{ height: 14, width: "40%" }} />
          <div className="skeleton" style={{ height: 18, width: "85%" }} />
          <div className="skeleton" style={{ height: 30, width: "55%" }} />
        </div>
      ))}
    </div>
  );
}
