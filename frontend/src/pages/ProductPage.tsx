import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { fetchProduct } from "../api";
import { categoryLabel, formatPrice } from "../format";
import { useCart } from "../cart";
import { ErrorState } from "../components/StateView";
import type { Product } from "../types";

export default function ProductPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { add } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [added, setAdded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    setProduct(null);
    setAdded(false);

    fetchProduct(id ?? "")
      .then((data) => {
        if (!cancelled) {
          setProduct(data);
          setQuantity(1);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Ошибка загрузки");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="container page">
        <div className="product-detail skeleton-detail" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="container page">
        <ErrorState message={error || "Товар не найден"} />
      </div>
    );
  }

  const outOfStock = product.stock <= 0;
  const maxQuantity = Math.min(product.stock, 99);

  const handleAdd = () => {
    add(product, quantity);
    setAdded(true);
  };

  return (
    <div className="container page">
      <nav className="breadcrumbs" aria-label="Хлебные крошки">
        <Link to="/">Каталог</Link>
        <span aria-hidden="true">/</span>
        <span>{categoryLabel(product.category)}</span>
      </nav>

      <div className="product-detail">
        <div className={`product-detail-media product-emoji--${product.category}`}>
          <span aria-hidden="true">{product.emoji}</span>
          <span className="product-detail-brand">{product.brand}</span>
        </div>

        <div className="product-detail-info">
          <p className="eyebrow">
            {categoryLabel(product.category)} · {product.model}
          </p>
          <h1>{product.name}</h1>
          <p className="product-sku">Артикул: {product.sku}</p>
          <p className="product-description">{product.description}</p>

          <dl className="spec-list">
            <div>
              <dt>Производитель</dt>
              <dd>{product.brand}</dd>
            </div>
            <div>
              <dt>Совместимость</dt>
              <dd>{product.model}</dd>
            </div>
            <div>
              <dt>Категория</dt>
              <dd>{categoryLabel(product.category)}</dd>
            </div>
            <div>
              <dt>Наличие</dt>
              <dd>{outOfStock ? "Нет в наличии" : `${product.stock} шт.`}</dd>
            </div>
          </dl>

          <div className="buy-panel">
            <strong className="price price--large">{formatPrice(product.price)}</strong>

            <div className="quantity">
              <button
                type="button"
                onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                disabled={quantity <= 1 || outOfStock}
                aria-label="Уменьшить количество"
              >
                −
              </button>
              <input
                type="number"
                min="1"
                max={maxQuantity || 1}
                value={quantity}
                onChange={(event) => {
                  const next = Number(event.target.value);
                  if (Number.isFinite(next)) {
                    setQuantity(Math.min(Math.max(Math.trunc(next), 1), maxQuantity || 1));
                  }
                }}
                aria-label="Количество"
                disabled={outOfStock}
              />
              <button
                type="button"
                onClick={() => setQuantity((value) => Math.min(maxQuantity || 1, value + 1))}
                disabled={outOfStock || quantity >= maxQuantity}
                aria-label="Увеличить количество"
              >
                +
              </button>
            </div>

            <button
              type="button"
              className="button button--primary"
              onClick={handleAdd}
              disabled={outOfStock}
            >
              {outOfStock ? "Товар закончился" : "Добавить в корзину"}
            </button>

            <button
              type="button"
              className="button button--ghost"
              onClick={() => navigate("/cart")}
              disabled={outOfStock}
            >
              Перейти в корзину
            </button>
          </div>

          {added && (
            <p className="notice" role="status">
              Добавлено в корзину: {quantity} шт.{" "}
              <Link to="/cart" className="text-link">
                Открыть корзину
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
