import { screen } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ProductPage from "./ProductPage";
import { fetchProduct } from "../api";
import { useCart } from "../cart";
import { renderWithProviders } from "../test/render";
import { makeProduct } from "../test/fixtures";

vi.mock("../api");

const mockedFetchProduct = vi.mocked(fetchProduct);

function CartSummary() {
  const { count } = useCart();
  return <p data-testid="cart-count">{count}</p>;
}

function renderPage(id = "1") {
  return renderWithProviders(
    <>
      <Routes>
        <Route path="/product/:id" element={<ProductPage />} />
        <Route path="/cart" element={<div>Cart page</div>} />
      </Routes>
      <CartSummary />
    </>,
    { route: `/product/${id}` },
  );
}

describe("ProductPage", () => {
  beforeEach(() => {
    mockedFetchProduct.mockResolvedValue(makeProduct());
  });

  it("shows a skeleton while loading", () => {
    mockedFetchProduct.mockReturnValue(new Promise(() => {}));

    const { container } = renderPage();

    expect(container.querySelector(".skeleton-detail")).toBeInTheDocument();
  });

  it("renders the product card", async () => {
    renderPage();

    expect(await screen.findByRole("heading", { name: "Дисплей iPhone 13 OLED" })).toBeInTheDocument();
    expect(screen.getByText("Артикул: DSP-IP13-OLED")).toBeInTheDocument();
    expect(screen.getByText("12 шт.")).toBeInTheDocument();
    expect(screen.getByText("Дисплеи · iPhone 13")).toBeInTheDocument();
    expect(mockedFetchProduct).toHaveBeenCalledWith("1");
  });

  it("changes the quantity within stock limits", async () => {
    const { user } = renderPage();
    await screen.findByRole("heading", { name: "Дисплей iPhone 13 OLED" });

    const input = screen.getByRole("spinbutton", { name: "Количество" });
    expect(input).toHaveValue(1);
    expect(screen.getByRole("button", { name: "Уменьшить количество" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Увеличить количество" }));
    expect(input).toHaveValue(2);

    await user.clear(input);
    await user.type(input, "500");
    expect(input).toHaveValue(12);
  });

  it("adds the selected quantity to the cart", async () => {
    const { user } = renderPage();
    await screen.findByRole("heading", { name: "Дисплей iPhone 13 OLED" });

    await user.click(screen.getByRole("button", { name: "Увеличить количество" }));
    await user.click(screen.getByRole("button", { name: "Добавить в корзину" }));

    expect(screen.getByTestId("cart-count")).toHaveTextContent("2");
    expect(screen.getByRole("status")).toHaveTextContent("Добавлено в корзину: 2 шт.");
  });

  it("decreases the quantity and opens the cart", async () => {
    const { user } = renderPage();
    await screen.findByRole("heading", { name: "Дисплей iPhone 13 OLED" });

    const input = screen.getByRole("spinbutton", { name: "Количество" });
    await user.click(screen.getByRole("button", { name: "Увеличить количество" }));
    await user.click(screen.getByRole("button", { name: "Уменьшить количество" }));
    expect(input).toHaveValue(1);

    await user.click(screen.getByRole("button", { name: "Перейти в корзину" }));
    expect(await screen.findByText("Cart page")).toBeInTheDocument();
  });

  it("disables buying when out of stock", async () => {
    mockedFetchProduct.mockResolvedValue(makeProduct({ stock: 0 }));

    renderPage();

    expect(await screen.findByRole("button", { name: "Товар закончился" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Перейти в корзину" })).toBeDisabled();
  });

  it("shows an error for a missing product", async () => {
    mockedFetchProduct.mockRejectedValue(new Error("Товар не найден"));

    renderPage("999");

    expect(await screen.findByText("Товар не найден")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Не удалось загрузить данные" })).toBeInTheDocument();
  });
});
