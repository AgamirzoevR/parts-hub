import { screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import HomePage from "./HomePage";
import { fetchCategories, fetchProducts } from "../api";
import { renderWithProviders } from "../test/render";
import { makeCategories, makeProduct } from "../test/fixtures";

vi.mock("../api");

const mockedFetchProducts = vi.mocked(fetchProducts);
const mockedFetchCategories = vi.mocked(fetchCategories);

const display = makeProduct();
const battery = makeProduct({
  id: 12,
  name: "Аккумулятор iPhone 13",
  category: "batteries",
  price: 2990,
});

beforeEach(() => {
  mockedFetchCategories.mockResolvedValue(makeCategories());
  mockedFetchProducts.mockResolvedValue([display, battery]);
});

describe("HomePage", () => {
  it("loads the catalog and category counts", async () => {
    renderWithProviders(<HomePage />);

    expect(await screen.findByText("Найдено товаров: 2 из 3")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Дисплей iPhone 13 OLED" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Аккумулятор iPhone 13" })).toBeInTheDocument();

    const chips = screen.getByRole("group", { name: "Категории товаров" });
    expect(within(chips).getByRole("button", { name: /Все товары\s*3/ })).toBeInTheDocument();
    expect(within(chips).getByRole("button", { name: /Дисплеи\s*2/ })).toBeInTheDocument();
  });

  it("requests a category when a chip is clicked", async () => {
    const { user } = renderWithProviders(<HomePage />);
    await screen.findByText("Найдено товаров: 2 из 3");

    await user.click(screen.getByRole("button", { name: /Дисплеи\s*2/ }));

    await waitFor(() =>
      expect(mockedFetchProducts).toHaveBeenLastCalledWith({
        category: "displays",
        q: "",
        sort: "",
      }),
    );
  });

  it("debounces the search input", async () => {
    const { user } = renderWithProviders(<HomePage />);
    await screen.findByText("Найдено товаров: 2 из 3");

    await user.type(screen.getByRole("searchbox", { name: "Поиск по каталогу" }), "USB");

    await waitFor(
      () =>
        expect(mockedFetchProducts).toHaveBeenLastCalledWith({
          category: "",
          q: "USB",
          sort: "",
        }),
      { timeout: 2000 },
    );
  });

  it("passes the selected sorting", async () => {
    const { user } = renderWithProviders(<HomePage />);
    await screen.findByText("Найдено товаров: 2 из 3");

    await user.selectOptions(screen.getByRole("combobox", { name: "Сортировка" }), "price_desc");

    await waitFor(() =>
      expect(mockedFetchProducts).toHaveBeenLastCalledWith({
        category: "",
        q: "",
        sort: "price_desc",
      }),
    );
  });

  it("shows an empty state and resets the filters", async () => {
    mockedFetchProducts.mockResolvedValue([]);
    const { user } = renderWithProviders(<HomePage />);

    expect(await screen.findByRole("heading", { name: "Ничего не нашлось" })).toBeInTheDocument();

    const search = screen.getByRole("searchbox", { name: "Поиск по каталогу" });
    await user.type(search, "zzz");
    await user.click(screen.getByRole("button", { name: "Сбросить фильтры" }));

    expect(search).toHaveValue("");
  });

  it("shows an error and retries", async () => {
    mockedFetchProducts
      .mockRejectedValueOnce(new Error("Сервер недоступен"))
      .mockResolvedValue([display]);
    const { user } = renderWithProviders(<HomePage />);

    expect(await screen.findByText("Сервер недоступен")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Попробовать снова" }));

    expect(await screen.findByRole("heading", { name: "Дисплей iPhone 13 OLED" })).toBeInTheDocument();
  });

  it("keeps the catalog usable when categories fail", async () => {
    mockedFetchCategories.mockRejectedValue(new Error("no categories"));

    renderWithProviders(<HomePage />);

    expect(await screen.findByRole("heading", { name: "Дисплей iPhone 13 OLED" })).toBeInTheDocument();
    expect(screen.getByText("Найдено товаров: 2")).toBeInTheDocument();
  });
});
