import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ProductCard from "./ProductCard";
import { useCart } from "../cart";
import { renderWithProviders } from "../test/render";
import { makeProduct, seedCart } from "../test/fixtures";

function CartSummary() {
  const { count, total } = useCart();
  return <p data-testid="cart">{`${count}:${total}`}</p>;
}

describe("ProductCard", () => {
  it("renders the product details", () => {
    renderWithProviders(
      <>
        <ProductCard product={makeProduct()} />
        <CartSummary />
      </>,
    );

    expect(screen.getByRole("heading", { name: "Дисплей iPhone 13 OLED" })).toBeInTheDocument();
    expect(screen.getByText("Apple · iPhone 13")).toBeInTheDocument();
    expect(screen.getByText("Арт. DSP-IP13-OLED")).toBeInTheDocument();
    expect(screen.getByText("В наличии: 12")).toBeInTheDocument();
    expect(screen.getByText("Дисплеи")).toBeInTheDocument();
    expect(screen.getByText(/12 990/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Дисплей iPhone 13 OLED/ })).toHaveAttribute(
      "href",
      "/product/1",
    );
  });

  it("adds the product to the cart", async () => {
    const { user } = renderWithProviders(
      <>
        <ProductCard product={makeProduct()} />
        <CartSummary />
      </>,
    );

    await user.click(screen.getByRole("button", { name: "В корзину" }));

    expect(screen.getByTestId("cart")).toHaveTextContent("1:12990");
  });

  it("disables the button for out of stock products", () => {
    renderWithProviders(<ProductCard product={makeProduct({ stock: 0 })} />);

    expect(screen.getAllByText("Нет в наличии")).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Нет в наличии" })).toBeDisabled();
  });

  it("does not double count already stored lines", () => {
    seedCart([{ product: makeProduct(), quantity: 5 }]);

    renderWithProviders(
      <>
        <ProductCard product={makeProduct()} />
        <CartSummary />
      </>,
    );

    expect(screen.getByTestId("cart")).toHaveTextContent("5:64950");
  });
});
