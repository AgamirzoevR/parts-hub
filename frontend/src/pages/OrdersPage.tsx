import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchOrder } from "../api";
import { useCart } from "../cart";
import { formatDate, formatPrice } from "../format";
import EmptyState, { ErrorState } from "../components/StateView";
import type { Order } from "../types";

export default function OrdersPage() {
  const { orderIds } = useCart();

  const [orders, setOrders] = useState<Order[]>([]);
  const [missing, setMissing] = useState<string[]>([]);
  const [loading, setLoading] = useState(orderIds.length > 0);
  const [error, setError] = useState("");

  useEffect(() => {
    if (orderIds.length === 0) {
      setOrders([]);
      setMissing([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError("");

    Promise.allSettled(orderIds.map((id) => fetchOrder(id)))
      .then((results) => {
        if (cancelled) return;
        const found: Order[] = [];
        const lost: string[] = [];
        results.forEach((result, index) => {
          if (result.status === "fulfilled") {
            found.push(result.value);
          } else {
            lost.push(orderIds[index]);
          }
        });
        setOrders(found);
        setMissing(lost);
        if (found.length === 0 && lost.length > 0) {
          setError(lost.length === orderIds.length ? "Заказы не найдены на сервере" : "");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [orderIds]);

  if (orderIds.length === 0) {
    return (
      <div className="container page">
        <EmptyState
          title="Заказов пока нет"
          text="Оформите первый заказ — он появится здесь, даже если перезагрузить страницу."
          action={
            <Link to="/" className="button button--primary">
              В каталог
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="container page">
      <div className="page-head">
        <h1>Мои заказы</h1>
        <Link to="/" className="text-link">
          В каталог
        </Link>
      </div>

      {error && <ErrorState message={error} />}

      {loading ? (
        <div className="order-success skeleton-detail" />
      ) : (
        <ul className="orders-list">
          {orders.map((order) => (
            <li key={order.id} className="order-row">
              <div>
                <Link to={`/orders/${order.id}`} className="order-row-id">
                  {order.id}
                </Link>
                <p className="muted small">
                  {formatDate(order.createdAt)} · {order.items.length} поз. · получатель{" "}
                  {order.customer.name}
                </p>
              </div>
              <div className="order-row-total">
                <strong>{formatPrice(order.total + order.delivery)}</strong>
                <span className="status-badge">Принят</span>
              </div>
            </li>
          ))}
        </ul>
      )}

      {missing.length > 0 && (
        <p className="muted small footnote">
          {missing.length} заказ(ов) не найден(ы): возможно, номер удалён из базы или скопирован из
          другого браузера.
        </p>
      )}
    </div>
  );
}
