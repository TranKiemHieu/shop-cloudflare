import { formatPrice } from "@/lib/api";

interface Props {
  price: number;
  originalPrice?: number | null;
  soldOut?: boolean;
  large?: boolean;
}

/** Hang-tag price label: the store's signature element. */
export default function PriceTag({ price, originalPrice, soldOut, large }: Props) {
  const onSale = !!originalPrice && originalPrice > price;
  return (
    <span className={`tag${large ? " tag-lg" : ""}${soldOut ? " tag-sold" : ""}`}>
      {formatPrice(price)}
      {onSale && (
        <s>
          <span className="sr-only">Giá gốc </span>
          {formatPrice(originalPrice!)}
        </s>
      )}
    </span>
  );
}
