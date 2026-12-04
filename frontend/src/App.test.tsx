import { screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { fetchCategories, fetchProducts } from "./api";
import { render } from "@testing-library/react";

vi.mock("./api");

const mockedFetchProducts = vi.mocked(fetchProducts);
const mockedFetchCategories = vi.mocked(fetchCategories);

function renderApp(route = "/") {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <App />
    </MemoryRouter>,
  );
}

describe("App", () => {
  beforeEach(() => {
    mockedFetchCategories.mockResolvedValue([]);
    mockedFetchProducts.mockResolvedValue([]);
  });

  it("renders the layout, header and footer", async () => {
    renderApp();

    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Основная навигация" })).toBeInTheDocument();
    expect(screen.getByText(/React \+ Go \+ PostgreSQL/)).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Каталог запчастей" })).toBeInTheDocument();
  });

  it("scrolls to the top on navigation", async () => {
    const user = userEvent.setup();
    renderApp();
    await screen.findByRole("heading", { name: "Каталог запчастей" });

    await user.click(screen.getByRole("link", { name: "Заказы" }));

    expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
    expect(await screen.findByRole("heading", { name: "Заказов пока нет" })).toBeInTheDocument();
  });

  it("renders the cart route", async () => {
    renderApp("/cart");

    expect(screen.getByRole("heading", { name: "Корзина пуста" })).toBeInTheDocument();
  });

  it("renders the not found page for unknown routes", () => {
    renderApp("/missing-page");

    expect(screen.getByRole("heading", { name: "Страница не найдена" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "В каталог" })).toHaveAttribute("href", "/");
  });
});
