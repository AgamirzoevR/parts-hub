import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchCategories, fetchProducts } from "../api";
import ProductCard from "../components/ProductCard";
import EmptyState, { ErrorState } from "../components/StateView";
import type { Category, Product, SortOption } from "../types";

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "", label: "По умолчанию" },
  { value: "price_asc", label: "Сначала дешёвые" },
  { value: "price_desc", label: "Сначала дорогие" },
  { value: "name", label: "По названию" },
];

export default function HomePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [category, setCategory] = useState("");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortOption>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim()), 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    let cancelled = false;
    fetchCategories()
      .then((data) => {
        if (!cancelled) setCategories(data);
      })
      .catch(() => {
        // the catalog still works without the sidebar counts
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    fetchProducts({ category, q: search, sort })
      .then((items) => {
        if (!cancelled) setProducts(items);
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
  }, [category, search, sort, reloadKey]);

  const totalCount = categories.reduce((acc, item) => acc + item.count, 0);

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-copy">
            <p className="eyebrow">Запчасти для ремонта телефонов</p>
            <h1>
              Почините телефон <span className="hero-accent">за один вечер</span>
            </h1>
            <p className="hero-text">
              Дисплеи, платы, разъёмы, аккумуляторы и инструменты для Apple, Samsung и Xiaomi.
              Проверяем каждую партию и отправляем заказы в день оплаты.
            </p>
            <div className="hero-badges">
              <span>⚡ Отправка в день заказа</span>
              <span>🛡 Гарантия 30 дней</span>
              <span>🚚 Бесплатно от 5 000 ₽</span>
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <span className="hero-phone">
              <span className="hero-crack" />
              <span className="hero-tool">🪛</span>
            </span>
          </div>
        </div>
      </section>

      <section className="container catalog">
        <div className="catalog-head">
          <div>
            <h2>Каталог запчастей</h2>
            <p className="muted">
              {loading
                ? "Загружаем товары…"
                : `Найдено товаров: ${products.length}${totalCount > 0 ? ` из ${totalCount}` : ""}`}
            </p>
          </div>

          <div className="catalog-controls">
            <label className="field field--search">
              <span className="visually-hidden">Поиск по каталогу</span>
              <input
                type="search"
                placeholder="Найти деталь: iPhone 13, USB-C…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>

            <label className="field field--select">
              <span className="visually-hidden">Сортировка</span>
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value as SortOption)}
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="category-chips" role="group" aria-label="Категории товаров">
          <button
            type="button"
            className={`chip ${category === "" ? "chip--active" : ""}`}
            onClick={() => setCategory("")}
          >
            Все товары
            <span className="chip-count">{totalCount}</span>
          </button>
          {categories.map((item) => (
            <button
              key={item.slug}
              type="button"
              className={`chip ${category === item.slug ? "chip--active" : ""}`}
              onClick={() => setCategory(item.slug)}
            >
              {item.title}
              <span className="chip-count">{item.count}</span>
            </button>
          ))}
        </div>

        {error ? (
          <ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} />
        ) : loading ? (
          <div className="product-grid" aria-hidden="true">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="product-card skeleton" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <EmptyState
            title="Ничего не нашлось"
            text="Попробуйте изменить запрос или выбрать другую категорию."
            action={
              <button
                type="button"
                className="button button--primary"
                onClick={() => {
                  setQuery("");
                  setCategory("");
                }}
              >
                Сбросить фильтры
              </button>
            }
          />
        ) : (
          <div className="product-grid">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        <aside className="help-banner">
          <div>
            <h3>Не знаете, какая деталь нужна?</h3>
            <p className="muted">
              Напишите модель телефона — подскажем совместимую запчасть и пришлём инструкцию по замене.
            </p>
          </div>
          <Link to="/orders" className="button button--ghost">
            Мои заказы
          </Link>
        </aside>
      </section>
    </>
  );
}
