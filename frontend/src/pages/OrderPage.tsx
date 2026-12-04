import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { fetchOrder } from "../api";
import { formatDate, formatPrice } from "../format";
import { ErrorState } from "../components/StateView";
import type { Order } from "../types";

interface OrderLocationState {
  justCreated?: boolean;
}

export default function OrderPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const justCreated = Boolean((location.state as OrderLocationState | null)?.justCreated);

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    fetchOrder(id ?? "")
      .then((data) => {
        if (!cancelled) setOrder(data);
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
        <div className="order-success skeleton-detail" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="container page">
        <ErrorState message={error || "Заказ не найден"} />
      </div>
    );
  }

  const Heading = justCreated ? "h2" : "h1";

  return (
    <div className="container page">
      {justCreated && (
        <div className="order-success" role="status">
          <p className="order-success-icon" aria-hidden="true">
            ✅
          </p>
          <h1>Заказ оформлен!</h1>
          <p className="muted">
            Мы отправили детали в работу. Менеджер свяжется по телефону {order.customer.phone} для
            подтверждения.
          </p>
        </div>
      )}

      <div className="page-head">
        <div>
          <Heading className={justCreated ? "h2" : undefined}>Заказ {order.id}</Heading>
          <p className="muted">
            Оформлен {formatDate(order.createdAt)} · статус: <span className="status-badge">Принят</span>
          </p>
        </div>
        <Link to="/orders" className="text-link">
          Все заказы
        </Link>
      </div>

      <div className="order-layout">
        <section className="order-block">
          <h2>Состав заказа</h2>
          <ul className="order-items">
            {order.items.map((item) => (
              <li key={item.productId}>
                <div>
                  <Link to={`/product/${item.productId}`}>{item.name}</Link>
                  <p className="muted small">
                    Арт. {item.sku} · {formatPrice(item.price)} × {item.quantity}
                  </p>
                </div>
                <strong>{formatPrice(item.sum)}</strong>
              </li>
            ))}
          </ul>

          <dl className="summary-list">
            <div>
              <dt>Товары</dt>
              <dd>{formatPrice(order.total)}</dd>
            </div>
            <div>
              <dt>Доставка</dt>
              <dd>{order.delivery === 0 ? "Бесплатно" : formatPrice(order.delivery)}</dd>
            </div>
            <div className="summary-total">
              <dt>К оплате</dt>
              <dd>{formatPrice(order.total + order.delivery)}</dd>
            </div>
          </dl>
        </section>

        <aside className="order-block">
          <h2>Получатель</h2>
          <dl className="summary-list summary-list--plain">
            <div>
              <dt>Имя</dt>
              <dd>{order.customer.name}</dd>
            </div>
            <div>
              <dt>Телефон</dt>
              <dd>{order.customer.phone}</dd>
            </div>
            {order.customer.email && (
              <div>
                <dt>Email</dt>
                <dd>{order.customer.email}</dd>
              </div>
            )}
            <div>
              <dt>Адрес</dt>
              <dd>{order.customer.address}</dd>
            </div>
            {order.customer.comment && (
              <div>
                <dt>Комментарий</dt>
                <dd>{order.customer.comment}</dd>
              </div>
            )}
          </dl>

          <Link to="/" className="button button--ghost button--block">
            Вернуться в каталог
          </Link>
        </aside>
      </div>

      <p className="muted small footnote">
        Заказ сохранён в базе данных — номер можно открыть позже или с другого устройства.
      </p>
    </div>
  );
}
