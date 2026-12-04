import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CartPage from "./CartPage";
import { renderWithProviders } from "../test/render";
import { makeCartItem, makeProduct, seedCart } from "../test/fixtures";

const display = makeProduct({ price: 1000, stock: 5 });
const battery = makeProduct({
  id: 12,
  sku: "BAT-IP13",
  name: "Аккумулятор iPhone 13",
  category: "batteries",
  price: 2000,
  stock: 3,
});

function summaryRow(label: string | RegExp) {
  const term = screen.getByText(label);
  return term.closest("div");
}

describe("CartPage", () => {
  it("shows an empty state for an empty cart", () => {
    renderWithProviders(<CartPage />);

    expect(screen.getByRole("heading", { name: "Корзина пуста" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Перейти в каталог" })).toHaveAttribute("href", "/");
  });

  it("lists items and totals including delivery", () => {
    seedCart([
      { product: display, quantity: 2 },
      { product: battery, quantity: 1 },
    ]);

    renderWithProviders(<CartPage />);

    expect(screen.getByRole("link", { name: "Дисплей iPhone 13 OLED" })).toHaveAttribute(
      "href",
      "/product/1",
    );
    expect(screen.getByText("Дисплеи · Арт. DSP-IP13-OLED")).toBeInTheDocument();

    expect(within(summaryRow("Товары (3 шт.)") as HTMLElement).getByText(/4 000/)).toBeInTheDocument();
    expect(within(summaryRow("Доставка") as HTMLElement).getByText(/350/)).toBeInTheDocument();
    expect(within(summaryRow("К оплате") as HTMLElement).getByText(/4 350/)).toBeInTheDocument();
    expect(screen.getByText(/До бесплатной доставки не хватает/)).toBeInTheDocument();
  });

  it("offers free delivery at the threshold", () => {
    seedCart([{ product: makeProduct({ price: 6000 }), quantity: 1 }]);

    renderWithProviders(<CartPage />);

    expect(within(summaryRow("Доставка") as HTMLElement).getByText("Бесплатно")).toBeInTheDocument();
    expect(screen.queryByText(/До бесплатной доставки/)).not.toBeInTheDocument();
  });

  it("changes quantities and recalculates the total", async () => {
    seedCart([{ product: display, quantity: 2 }]);
    const { user } = renderWithProviders(<CartPage />);

    await user.click(screen.getByRole("button", { name: "Увеличить количество Дисплей iPhone 13 OLED" }));

    expect(screen.getByRole("spinbutton", { name: "Количество" })).toHaveValue(3);
    expect(within(summaryRow("К оплате") as HTMLElement).getByText(/3 350/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Уменьшить количество Дисплей iPhone 13 OLED" }));
    expect(screen.getByRole("spinbutton", { name: "Количество" })).toHaveValue(2);
  });

  it("does not exceed the stock", async () => {
    seedCart([{ product: display, quantity: 5 }]);
    const { user } = renderWithProviders(<CartPage />);

    await user.click(screen.getByRole("button", { name: "Увеличить количество Дисплей iPhone 13 OLED" }));

    expect(screen.getByRole("spinbutton", { name: "Количество" })).toHaveValue(5);
  });

  it("accepts a quantity typed into the input", async () => {
    seedCart([{ product: display, quantity: 1 }]);
    renderWithProviders(<CartPage />);

    const input = screen.getByRole("spinbutton", { name: "Количество" });
    fireEvent.change(input, { target: { value: "4" } });

    expect(input).toHaveValue(4);
    expect(within(summaryRow("К оплате") as HTMLElement).getByText(/4 350/)).toBeInTheDocument();
  });

  it("keeps at least one item when zero is typed", async () => {
    seedCart([{ product: display, quantity: 1 }]);
    renderWithProviders(<CartPage />);

    const input = screen.getByRole("spinbutton", { name: "Количество" });
    fireEvent.change(input, { target: { value: "0" } });

    expect(input).toHaveValue(1);
    expect(screen.getByRole("link", { name: "Дисплей iPhone 13 OLED" })).toBeInTheDocument();
  });

  it("removes an item and clears the whole cart", async () => {
    seedCart([makeCartItem()]);
    const { user } = renderWithProviders(<CartPage />);

    await user.click(screen.getByRole("button", { name: "Удалить" }));
    expect(screen.getByRole("heading", { name: "Корзина пуста" })).toBeInTheDocument();
  });

  it("clears the cart from the header action", async () => {
    seedCart([makeCartItem()]);
    const { user } = renderWithProviders(<CartPage />);

    await user.click(screen.getByRole("button", { name: "Очистить корзину" }));

    expect(screen.getByRole("heading", { name: "Корзина пуста" })).toBeInTheDocument();
    expect(localStorage.getItem("partshub-cart-v1")).toBe("[]");
  });

  it("links to checkout", () => {
    seedCart([makeCartItem()]);
    renderWithProviders(<CartPage />);

    expect(screen.getByRole("link", { name: "Оформить заказ" })).toHaveAttribute("href", "/checkout");
  });
});
