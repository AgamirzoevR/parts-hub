import { Link } from "react-router-dom";
import { categoryLabel, formatPrice } from "../format";
import { useCart } from "../cart";
import type { Product } from "../types";

export default function ProductCard({ product }: { product: Product }) {
  const { add } = useCart();
  const outOfStock = product.stock <= 0;

  return (
    <article className="product-card">
      <Link
        to={`/product/${product.id}`}
        className={`product-card-media product-emoji--${product.category}`}
      >
        <span className="product-emoji" aria-hidden="true">
          {product.emoji}
        </span>
        <span className="product-category">{categoryLabel(product.category)}</span>
      </Link>

      <div className="product-card-body">
        <p className="product-brand">
          {product.brand} · {product.model}
        </p>
        <h3 className="product-name">
          <Link to={`/product/${product.id}`}>{product.name}</Link>
        </h3>

        <div className="product-meta">
          <span className="product-sku">Арт. {product.sku}</span>
          {outOfStock ? (
            <span className="stock stock--empty">Нет в наличии</span>
          ) : (
            <span className="stock">В наличии: {product.stock}</span>
          )}
        </div>

        <div className="product-card-footer">
          <strong className="price">{formatPrice(product.price)}</strong>
          <button
            type="button"
            className="button button--primary button--small"
            onClick={() => add(product, 1)}
            disabled={outOfStock}
          >
            {outOfStock ? "Нет в наличии" : "В корзину"}
          </button>
        </div>
      </div>
    </article>
  );
}
