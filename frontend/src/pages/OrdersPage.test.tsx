import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import OrdersPage from "./OrdersPage";
import { fetchOrder } from "../api";
import { renderWithProviders } from "../test/render";
import { makeOrder, seedOrders } from "../test/fixtures";

vi.mock("../api");

const mockedFetchOrder = vi.mocked(fetchOrder);

describe("OrdersPage", () => {
  beforeEach(() => {
    mockedFetchOrder.mockResolvedValue(makeOrder());
  });

  it("shows an empty state without remembered orders", () => {
    renderWithProviders(<OrdersPage />);

    expect(screen.getByRole("heading", { name: "Заказов пока нет" })).toBeInTheDocument();
    expect(mockedFetchOrder).not.toHaveBeenCalled();
  });

  it("loads remembered orders", async () => {
    seedOrders(["ORD-0001"]);
    mockedFetchOrder.mockResolvedValue(
      makeOrder({
        items: [makeOrder().items[0], { ...makeOrder().items[0], productId: 2 }],
        total: 30000,
        delivery: 0,
      }),
    );

    renderWithProviders(<OrdersPage />);

    expect(await screen.findByRole("link", { name: "ORD-0001" })).toHaveAttribute(
      "href",
      "/orders/ORD-0001",
    );
    expect(screen.getByText(/2 поз\./)).toBeInTheDocument();
    expect(screen.getByText("Иван Петров", { exact: false })).toBeInTheDocument();
    expect(screen.getByText(/30 000/)).toBeInTheDocument();
    expect(screen.getByText("Принят")).toBeInTheDocument();
  });

  it("reports orders that the server no longer knows", async () => {
    seedOrders(["ORD-0001", "ORD-0002"]);
    mockedFetchOrder.mockImplementation((id) =>
      id === "ORD-0001"
        ? Promise.resolve(makeOrder())
        : Promise.reject(new Error("Заказ не найден")),
    );

    renderWithProviders(<OrdersPage />);

    expect(await screen.findByText(/1 заказ\(ов\) не найден\(ы\)/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "ORD-0001" })).toBeInTheDocument();
  });

  it("shows an error when nothing can be loaded", async () => {
    seedOrders(["ORD-0001"]);
    mockedFetchOrder.mockRejectedValue(new Error("Заказ не найден"));

    renderWithProviders(<OrdersPage />);

    expect(await screen.findByText("Заказы не найдены на сервере")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Не удалось загрузить данные" })).toBeInTheDocument();
  });
});
