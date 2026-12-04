import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import EmptyState, { ErrorState } from "./StateView";
import { renderWithProviders } from "../test/render";

describe("EmptyState", () => {
  it("renders a title, an optional text and an action", () => {
    renderWithProviders(
      <EmptyState title="Корзина пуста" text="Добавьте товары" action={<button>В каталог</button>} />,
    );

    expect(screen.getByRole("heading", { name: "Корзина пуста" })).toBeInTheDocument();
    expect(screen.getByText("Добавьте товары")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "В каталог" })).toBeInTheDocument();
  });

  it("works without the optional text", () => {
    renderWithProviders(<EmptyState title="Пусто" />);

    expect(screen.queryByText("Добавьте товары")).not.toBeInTheDocument();
  });
});

describe("ErrorState", () => {
  it("shows the message and a retry button", async () => {
    const onRetry = vi.fn();
    const { user } = renderWithProviders(<ErrorState message="Сервер недоступен" onRetry={onRetry} />);

    expect(screen.getByText("Сервер недоступен")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Попробовать снова" }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("hides retry when there is no handler and links back to the catalog", () => {
    renderWithProviders(<ErrorState message="Ошибка" />);

    expect(screen.queryByRole("button", { name: "Попробовать снова" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Вернуться в каталог" })).toHaveAttribute("href", "/");
  });
});
