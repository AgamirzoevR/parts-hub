import { screen } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import OrderPage from "./OrderPage";
import { fetchOrder } from "../api";
import { renderWithProviders } from "../test/render";
import { makeOrder } from "../test/fixtures";

vi.mock("../api");

const mockedFetchOrder = vi.mocked(fetchOrder);

function renderOrderPage(entry: string | { pathname: string; state?: unknown }) {
  return renderWithProviders(
    <Routes>
      <Route path="/orders/:id" element={<OrderPage />} />
    </Routes>,
    { route: entry },
  );
}

describe("OrderPage", () => {
  it("shows a skeleton while loading", () => {
    mockedFetchOrder.mockReturnValue(new Promise(() => {}));

    const { container } = renderOrderPage("/orders/ORD-0001");

    expect(container.querySelector(".skeleton-detail")).toBeInTheDocument();
  });

  it("renders the order details", async () => {
    mockedFetchOrder.mockResolvedValue(makeOrder());

    renderOrderPage("/orders/ORD-0001");

    expect(await screen.findByRole("heading", { name: "Заказ ORD-0001" })).toBeInTheDocument();
    expect(mockedFetchOrder).toHaveBeenCalledWith("ORD-0001");
    expect(screen.getByText(/2 поз|Дисплей iPhone 13 OLED/)).toBeInTheDocument();
    expect(screen.getByText("Иван Петров")).toBeInTheDocument();
    expect(screen.getByText("ivan@example.com")).toBeInTheDocument();
    expect(screen.getByText("Бесплатно")).toBeInTheDocument();
    expect(screen.getByText(/Заказ сохранён в базе данных/)).toBeInTheDocument();
  });

  it("celebrates a freshly created order", async () => {
    mockedFetchOrder.mockResolvedValue(makeOrder());

    renderOrderPage({ pathname: "/orders/ORD-0001", state: { justCreated: true } });

    expect(await screen.findByRole("heading", { name: "Заказ оформлен!" })).toBeInTheDocument();
    expect(screen.getByText(/Менеджер свяжется по телефону \+7 900 123-45-67/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Заказ ORD-0001" }).tagName).toBe("H2");
  });

  it("hides the customer fields that are empty", async () => {
    mockedFetchOrder.mockResolvedValue(
      makeOrder({
        customer: {
          name: "Иван",
          phone: "+7 900 000-00-00",
          email: "",
          address: "Казань",
          comment: "",
        },
      }),
    );

    renderOrderPage("/orders/ORD-0001");

    await screen.findByRole("heading", { name: "Заказ ORD-0001" });
    expect(screen.queryByText("Email")).not.toBeInTheDocument();
    expect(screen.queryByText("Комментарий")).not.toBeInTheDocument();
  });

  it("shows an error for an unknown order", async () => {
    mockedFetchOrder.mockRejectedValue(new Error("Заказ не найден"));

    renderOrderPage("/orders/ORD-9999");

    expect(await screen.findByText("Заказ не найден")).toBeInTheDocument();
  });
});
