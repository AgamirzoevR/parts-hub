import { useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { createOrder } from "../api";
import { useCart } from "../cart";
import { deliveryFor, formatPrice } from "../format";
import EmptyState from "../components/StateView";
import {
  EMPTY_FORM,
  validateCheckoutForm,
  type CheckoutField,
  type CheckoutForm,
  type FormErrors,
} from "../validation";

export default function CheckoutPage() {
  const { items, total, clear, rememberOrder } = useCart();
  const navigate = useNavigate();

  const [form, setForm] = useState<CheckoutForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const delivery = deliveryFor(total);
  const grandTotal = total + delivery;

  if (items.length === 0) {
    return (
      <div className="container page">
        <EmptyState
          title="Нечего оформлять"
          text="Корзина пуста — добавьте запчасти из каталога."
          action={
            <Link to="/" className="button button--primary">
              В каталог
            </Link>
          }
        />
      </div>
    );
  }

  const updateField =
    (field: CheckoutField) =>
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const { value } = event.target;
      setForm((current) => ({ ...current, [field]: value }));
      setErrors((current) => ({ ...current, [field]: undefined }));
    };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validateCheckoutForm(form);
    setErrors(nextErrors);
    setServerError("");

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      const order = await createOrder({
        customer: {
          name: form.name.trim(),
          phone: form.phone.trim(),
          email: form.email.trim(),
          address: form.address.trim(),
          comment: form.comment.trim(),
        },
        items: items.map((item) => ({ productId: item.product.id, quantity: item.quantity })),
      });

      rememberOrder(order.id);
      clear();
      navigate(`/orders/${order.id}`, { state: { justCreated: true } });
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Не удалось создать заказ");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container page">
      <div className="page-head">
        <h1>Оформление заказа</h1>
        <Link to="/cart" className="text-link">
          Вернуться в корзину
        </Link>
      </div>

      <div className="checkout-layout">
        <form className="checkout-form" onSubmit={handleSubmit} noValidate>
          <fieldset className="form-section">
            <legend>Получатель</legend>

            <label className="form-field">
              <span>Имя*</span>
              <input
                type="text"
                value={form.name}
                onChange={updateField("name")}
                placeholder="Иван Петров"
                autoComplete="name"
                aria-invalid={Boolean(errors.name)}
              />
              {errors.name && <em className="field-error">{errors.name}</em>}
            </label>

            <div className="form-row">
              <label className="form-field">
                <span>Телефон*</span>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={updateField("phone")}
                  placeholder="+7 900 123-45-67"
                  autoComplete="tel"
                  aria-invalid={Boolean(errors.phone)}
                />
                {errors.phone && <em className="field-error">{errors.phone}</em>}
              </label>

              <label className="form-field">
                <span>Email</span>
                <input
                  type="email"
                  value={form.email}
                  onChange={updateField("email")}
                  placeholder="mail@example.com"
                  autoComplete="email"
                  aria-invalid={Boolean(errors.email)}
                />
                {errors.email && <em className="field-error">{errors.email}</em>}
              </label>
            </div>

            <label className="form-field">
              <span>Адрес доставки*</span>
              <input
                type="text"
                value={form.address}
                onChange={updateField("address")}
                placeholder="Москва, ул. Ленина, 1, кв. 10"
                autoComplete="street-address"
                aria-invalid={Boolean(errors.address)}
              />
              {errors.address && <em className="field-error">{errors.address}</em>}
            </label>

            <label className="form-field">
              <span>Комментарий</span>
              <textarea
                rows={3}
                value={form.comment}
                onChange={updateField("comment")}
                placeholder="Удобное время доставки, домофон и т. п."
              />
            </label>
          </fieldset>

          <fieldset className="form-section">
            <legend>Доставка и оплата</legend>
            <p className="muted">
              Курьер по городу — {delivery === 0 ? "бесплатно" : formatPrice(delivery)}. Оплата при
              получении или переводом после подтверждения заказа менеджером.
            </p>
          </fieldset>

          {serverError && (
            <p className="alert" role="alert">
              {serverError}
            </p>
          )}

          <button type="submit" className="button button--primary button--block" disabled={submitting}>
            {submitting ? "Оформляем…" : `Подтвердить заказ на ${formatPrice(grandTotal)}`}
          </button>
        </form>

        <aside className="summary summary--sticky">
          <h2>Ваш заказ</h2>
          <ul className="checkout-items">
            {items.map(({ product, quantity }) => (
              <li key={product.id}>
                <span className="checkout-item-name">
                  {product.name}
                  <span className="muted small"> × {quantity}</span>
                </span>
                <span>{formatPrice(product.price * quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="summary-list">
            <div>
              <dt>Товары</dt>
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
        </aside>
      </div>
    </div>
  );
}
