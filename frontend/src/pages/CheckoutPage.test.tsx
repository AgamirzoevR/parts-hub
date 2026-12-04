import { screen } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CheckoutPage from "./CheckoutPage";
import { createOrder } from "../api";
import { renderWithProviders } from "../test/render";
import { makeCartItem, makeOrder, seedCart, ORDERS_KEY } from "../test/fixtures";

vi.mock("../api");

const mockedCreateOrder = vi.mocked(createOrder);

function renderCheckout() {
  return renderWithProviders(
    <Routes>
      <Route path="/checkout" element={<CheckoutPage />} />
      <Route path="/orders/:id" element={<div>Order page</div>} />
    </Routes>,
    { route: "/checkout" },
  );
}

async function fillValidForm(user: ReturnType<typeof renderWithProviders>["user"]) {
  await user.type(screen.getByLabelText("Имя*"), "  Иван Петров  ");
  await user.type(screen.getByLabelText("Телефон*"), "+7 900 123-45-67");
  await user.type(screen.getByLabelText("Email"), "ivan@example.com");
  await user.type(screen.getByLabelText("Адрес доставки*"), "Москва, ул. Ленина, 1");
  await user.type(screen.getByLabelText("Комментарий"), "После 18:00");
}

describe("CheckoutPage", () => {
  beforeEach(() => {
    mockedCreateOrder.mockResolvedValue(makeOrder());
    seedCart([makeCartItem({ quantity: 1, product: { ...makeCartItem().product, price: 1000 } })]);
  });

  it("shows an empty state without cart items", () => {
    localStorage.clear();

    renderCheckout();

    expect(screen.getByRole("heading", { name: "Нечего оформлять" })).toBeInTheDocument();
  });

  it("renders the order summary and delivery price", () => {
    renderCheckout();

    expect(screen.getAllByText("1 000 ₽")).toHaveLength(2);
    expect(screen.getAllByText(/350/).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: /Подтвердить заказ на/ })).toHaveTextContent("1 350");
  });

  it("validates the form before sending", async () => {
    const { user } = renderCheckout();

    await user.click(screen.getByRole("button", { name: /Подтвердить заказ/ }));

    expect(screen.getByText("Укажите имя (минимум 2 символа)")).toBeInTheDocument();
    expect(screen.getByText("Укажите телефон для связи")).toBeInTheDocument();
    expect(screen.getByText("Укажите город и адрес доставки")).toBeInTheDocument();
    expect(mockedCreateOrder).not.toHaveBeenCalled();
  });

  it("rejects a malformed email", async () => {
    const { user } = renderCheckout();

    await user.type(screen.getByLabelText("Email"), "wrong");
    await user.click(screen.getByRole("button", { name: /Подтвердить заказ/ }));

    expect(screen.getByText("Проверьте формат email")).toBeInTheDocument();
  });

  it("clears a field error while typing", async () => {
    const { user } = renderCheckout();

    await user.click(screen.getByRole("button", { name: /Подтвердить заказ/ }));
    expect(screen.getByText("Укажите имя (минимум 2 символа)")).toBeInTheDocument();

    await user.type(screen.getByRole("textbox", { name: /^Имя/ }), "Иван");

    expect(screen.queryByText("Укажите имя (минимум 2 символа)")).not.toBeInTheDocument();
  });

  it("submits a trimmed order, remembers it and clears the cart", async () => {
    const { user } = renderCheckout();
    await fillValidForm(user);

    await user.click(screen.getByRole("button", { name: /Подтвердить заказ/ }));

    expect(await screen.findByText("Order page")).toBeInTheDocument();
    expect(mockedCreateOrder).toHaveBeenCalledWith({
      customer: {
        name: "Иван Петров",
        phone: "+7 900 123-45-67",
        email: "ivan@example.com",
        address: "Москва, ул. Ленина, 1",
        comment: "После 18:00",
      },
      items: [{ productId: 1, quantity: 1 }],
    });
    expect(JSON.parse(localStorage.getItem(ORDERS_KEY) ?? "[]")).toEqual(["ORD-0001"]);
    expect(localStorage.getItem("partshub-cart-v1")).toBe("[]");
  });

  it("shows a server error and keeps the cart", async () => {
    mockedCreateOrder.mockRejectedValue(new Error("Недостаточно товара «Дисплей» на складе"));
    const { user } = renderCheckout();
    await fillValidForm(user);

    await user.click(screen.getByRole("button", { name: /Подтвердить заказ/ }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Недостаточно товара «Дисплей» на складе",
    );
    expect(screen.queryByText("Order page")).not.toBeInTheDocument();
    expect(localStorage.getItem("partshub-cart-v1")).not.toBe("[]");
  });

  it("disables the button while the order is creating", async () => {
    let resolveOrder: (value: Awaited<ReturnType<typeof createOrder>>) => void = () => {};
    mockedCreateOrder.mockReturnValue(
      new Promise((resolve) => {
        resolveOrder = resolve;
      }),
    );
    const { user } = renderCheckout();
    await fillValidForm(user);

    await user.click(screen.getByRole("button", { name: /Подтвердить заказ/ }));

    const pendingButton = await screen.findByRole("button", { name: "Оформляем…" });
    expect(pendingButton).toBeDisabled();

    resolveOrder(makeOrder());
    expect(await screen.findByText("Order page")).toBeInTheDocument();
  });
});
