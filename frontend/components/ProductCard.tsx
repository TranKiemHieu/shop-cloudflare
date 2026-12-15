"use client";

import Link from "next/link";
import { useState } from "react";
import { Product, getDiscount } from "@/lib/api";
import { addToCart } from "@/lib/cart";
import PriceTag from "./PriceTag";

interface Props {
  product: Product;
}

export default function ProductCard({ product }: Props) {
  const [addedSize, setAddedSize] = useState<string | null>(null);
  const sizes = product.sizes;
  const discount = getDiscount(product.price, product.original_price);
  const soldOut = product.stock === 0;
  const href = `/products/detail?id=${product.id}`;

  const quickAdd = () => {
    const size = sizes[0] ?? "";
    addToCart({
      product_id: product.id,
      product_name: product.name,
      price: product.price,
      image_url: product.image_url,
      quantity: 1,
      size,
    });
    window.dispatchEvent(new Event("cartUpdated"));
    setAddedSize(size);
    setTimeout(() => setAddedSize(null), 1800);
  };

  return (
    <article className="pcard">
      <Link href={href} className="pcard-link">
        <div className="pcard-media">
          {product.image_url ? (
            <img src={product.image_url} alt="" loading="lazy" />
          ) : (
            <div className="img-missing">Chưa có ảnh</div>
          )}
          {discount > 0 && !soldOut && <span className="pcard-flag">Giảm {discount}%</span>}
          {soldOut && <span className="pcard-soldout">Hết hàng</span>}
        </div>
        {product.category_name && <span className="pcard-cat">{product.category_name}</span>}
        <h3 className="pcard-name">{product.name}</h3>
      </Link>

      <div>
        <PriceTag price={product.price} originalPrice={product.original_price} soldOut={soldOut} />
      </div>

      <div className="pcard-foot">
        {sizes.length > 0 && (
          <span className="pcard-sizes">
            Size {sizes[0]}
            {sizes.length > 1 ? `–${sizes[sizes.length - 1]}` : ""}
          </span>
        )}
        {!soldOut && (
          <button
            type="button"
            className={`pcard-add${addedSize !== null ? " is-added" : ""}`}
            onClick={quickAdd}
            aria-live="polite"
          >
            {addedSize !== null
              ? addedSize ? `Đã thêm size ${addedSize}` : "Đã thêm"
              : "Thêm vào giỏ"}
          </button>
        )}
      </div>
    </article>
  );
}
