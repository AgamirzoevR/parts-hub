import { Link } from "react-router-dom";
import { useCart } from "../cart";
import {
  DELIVERY_COST,
  FREE_DELIVERY_FROM,
  categoryLabel,
  deliveryFor,
  formatPrice,
} from "../format";
import EmptyState from "../components/StateView";

export default function CartPage() {
  const { items, total, setQuantity, remove, clear } = useCart();
  const delivery = deliveryFor(total);
  const grandTotal = total + delivery;

  if (items.length === 0) {
    return (
      <div className="container page">
        <EmptyState
          title="Корзина пуста"
          text="Добавьте запчасти из каталога — они сохранятся, даже если закрыть страницу."
          action={
            <Link to="/" className="button button--primary">
              Перейти в каталог
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="container page">
      <div className="page-head">
        <h1>Корзина</h1>
        <button type="button" className="link-button" onClick={clear}>
          Очистить корзину
        </button>
      </div>

      <div className="cart-layout">
        <ul className="cart-list">
          {items.map(({ product, quantity }) => (
            <li key={product.id} className="cart-item">
              <div className={`cart-item-media product-emoji--${product.category}`} aria-hidden="true">
                {product.emoji}
              </div>

              <div className="cart-item-info">
                <Link to={`/product/${product.id}`} className="cart-item-name">
                  {product.name}
                </Link>
                <p className="muted small">
                  {categoryLabel(product.category)} · Арт. {product.sku}
                </p>
                <p className="muted small">В наличии: {product.stock} шт.</p>
              </div>

              <div className="cart-item-quantity">
                <div className="quantity quantity--small">
                  <button
                    type="button"
                    onClick={() => setQuantity(product.id, quantity - 1)}
                    aria-label={`Уменьшить количество ${product.name}`}
                  >
                    −
                  </button>
                  <input
                    type="number"
                    min="1"
                    max={Math.min(product.stock, 99)}
                    value={quantity}
                    onChange={(event) => {
                      const raw = event.target.value;
                      if (raw === "") return;
                      const next = Number(raw);
                      if (Number.isFinite(next)) {
                        setQuantity(
                          product.id,
                          Math.max(1, Math.min(Math.trunc(next), product.stock, 99)),
                        );
                      }
                    }}
                    aria-label="Количество"
                  />
                  <button
                    type="button"
                    onClick={() => setQuantity(product.id, Math.min(quantity + 1, product.stock, 99))}
                    aria-label={`Увеличить количество ${product.name}`}
                  >
                    +
                  </button>
                </div>
                <button
                  type="button"
                  className="link-button link-button--danger"
                  onClick={() => remove(product.id)}
                >
                  Удалить
                </button>
              </div>

              <strong className="cart-item-sum">{formatPrice(product.price * quantity)}</strong>
            </li>
          ))}
        </ul>

        <aside className="summary">
          <h2>Итого</h2>
          <dl className="summary-list">
            <div>
              <dt>Товары ({items.reduce((acc, item) => acc + item.quantity, 0)} шт.)</dt>
              <dd>{formatPrice(total)}</dd>
            </div>
            <div>
              <dt>Доставка</dt>
              <dd>{delivery === 0 ? "Бесплатно" : formatPrice(delivery)}</dd>
            </div>
            <div className="summary-total">
              <dt>К оплате</dt>
              <dd>{formatPrice(grandTotal)}</dd>
            </div>
          </dl>

          {delivery > 0 && (
            <p className="hint">
              До бесплатной доставки не хватает {formatPrice(FREE_DELIVERY_FROM - total)} (или{" "}
              {formatPrice(DELIVERY_COST)} за курьера).
            </p>
          )}

          <Link to="/checkout" className="button button--primary button--block">
            Оформить заказ
          </Link>
          <Link to="/" className="button button--ghost button--block">
            Продолжить покупки
          </Link>
        </aside>
      </div>
    </div>
  );
}
