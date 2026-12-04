import { Link, NavLink } from "react-router-dom";
import { useCart } from "../cart";

export default function Header() {
  const { count } = useCart();

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link to="/" className="logo" aria-label="PartsHub — на главную">
          <span className="logo-mark" aria-hidden="true">
            ⚙
          </span>
          <span>
            Parts<span className="logo-accent">Hub</span>
          </span>
        </Link>

        <nav className="main-nav" aria-label="Основная навигация">
          <NavLink to="/" end>
            Каталог
          </NavLink>
          <NavLink to="/orders">Заказы</NavLink>
          <NavLink to="/cart" className="cart-link">
            Корзина
            {count > 0 && (
              <span className="cart-badge" aria-label={`Товаров в корзине: ${count}`}>
                {count}
              </span>
            )}
          </NavLink>
        </nav>
      </div>
    </header>
  );
}
