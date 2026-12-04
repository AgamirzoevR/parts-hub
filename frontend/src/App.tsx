import { useEffect } from "react";
import { Link, Route, Routes, useLocation } from "react-router-dom";
import Header from "./components/Header";
import { CartProvider } from "./cart";
import HomePage from "./pages/HomePage";
import ProductPage from "./pages/ProductPage";
import CartPage from "./pages/CartPage";
import CheckoutPage from "./pages/CheckoutPage";
import OrdersPage from "./pages/OrdersPage";
import OrderPage from "./pages/OrderPage";

export function NotFoundPage() {
  return (
    <div className="container page">
      <div className="empty-state">
        <p className="empty-state-icon" aria-hidden="true">
          🔎
        </p>
        <h2>Страница не найдена</h2>
        <p>Возможно, товар продали или ссылка устарела.</p>
        <Link to="/" className="button button--primary">
          В каталог
        </Link>
      </div>
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

export default function App() {
  return (
    <CartProvider>
      <ScrollToTop />
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/product/:id" element={<ProductPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/orders/:id" element={<OrderPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <footer className="site-footer">
        <div className="container footer-inner">
          <span>© {new Date().getFullYear()} PartsHub — учебный проект Hexlet</span>
          <span className="muted">React + Go + PostgreSQL · демо-магазин запчастей</span>
        </div>
      </footer>
    </CartProvider>
  );
}
