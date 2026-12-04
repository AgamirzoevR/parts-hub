import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Header from "./Header";
import { renderWithProviders } from "../test/render";
import { makeCartItem, seedCart } from "../test/fixtures";

describe("Header", () => {
  it("renders navigation without a badge for an empty cart", () => {
    renderWithProviders(<Header />);

    expect(screen.getByRole("link", { name: "Каталог" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Заказы" })).toHaveAttribute("href", "/orders");
    expect(screen.queryByLabelText(/Товаров в корзине/)).not.toBeInTheDocument();
  });

  it("shows the total quantity badge", () => {
    seedCart([makeCartItem({ quantity: 2 }), makeCartItem({ quantity: 3, product: { ...makeCartItem().product, id: 2 } })]);

    renderWithProviders(<Header />);

    expect(screen.getByLabelText("Товаров в корзине: 5")).toHaveTextContent("5");
  });
});
