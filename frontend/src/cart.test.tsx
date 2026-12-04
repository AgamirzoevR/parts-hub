import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import {
  CART_STORAGE_KEY,
  CartProvider,
  MAX_QUANTITY,
  ORDERS_STORAGE_KEY,
  readStoredIds,
  readStoredItems,
  useCart,
} from "./cart";
import { makeProduct, seedCart, seedOrders } from "./test/fixtures";

function wrapper({ children }: { children: ReactNode }) {
  return <CartProvider>{children}</CartProvider>;
}

function renderCart() {
  return renderHook(() => useCart(), { wrapper });
}

const display = makeProduct();
const battery = makeProduct({ id: 12, name: "Аккумулятор iPhone 13", price: 2990, stock: 22 });

describe("cart totals", () => {
  it("starts empty", () => {
    const { result } = renderCart();

    expect(result.current.items).toEqual([]);
    expect(result.current.count).toBe(0);
    expect(result.current.total).toBe(0);
  });

  it("adds a product and sums the quantity and price", () => {
    const { result } = renderCart();

    act(() => result.current.add(display, 2));
    act(() => result.current.add(battery));

    expect(result.current.items).toHaveLength(2);
    expect(result.current.count).toBe(3);
    expect(result.current.total).toBe(12990 * 2 + 2990);
  });

  it("merges a repeated product into one line", () => {
    const { result } = renderCart();

    act(() => result.current.add(display, 1));
    act(() => result.current.add(display, 2));

    expect(result.current.items).toHaveLength(1);
    expect(result.current.items[0].quantity).toBe(3);
  });

  it("caps a merged quantity", () => {
    const { result } = renderCart();

    act(() => result.current.add(display, MAX_QUANTITY));
    act(() => result.current.add(display, 5));

    expect(result.current.items[0].quantity).toBe(MAX_QUANTITY);
  });

  it("clamps invalid add quantities", () => {
    const { result } = renderCart();

    act(() => result.current.add(display, 0));
    expect(result.current.items[0].quantity).toBe(1);

    act(() => result.current.setQuantity(display.id, 0));
    act(() => result.current.add(display, Number.NaN));
    expect(result.current.items[0].quantity).toBe(1);
  });
});

describe("quantity changes", () => {
  it("updates a quantity and removes zero lines", () => {
    const { result } = renderCart();
    act(() => result.current.add(display, 2));

    act(() => result.current.setQuantity(display.id, 5));
    expect(result.current.items[0].quantity).toBe(5);

    act(() => result.current.setQuantity(display.id, 0));
    expect(result.current.items).toEqual([]);
  });

  it("clamps to the maximum", () => {
    const { result } = renderCart();
    act(() => result.current.add(display, 2));

    act(() => result.current.setQuantity(display.id, 1000));
    expect(result.current.items[0].quantity).toBe(MAX_QUANTITY);
  });

  it("ignores non numeric quantities", () => {
    const { result } = renderCart();
    act(() => result.current.add(display, 2));

    act(() => result.current.setQuantity(display.id, Number.POSITIVE_INFINITY));
    expect(result.current.items[0].quantity).toBe(2);
  });

  it("removes a single product and clears the cart", () => {
    const { result } = renderCart();
    act(() => result.current.add(display, 1));
    act(() => result.current.add(battery, 1));

    act(() => result.current.remove(display.id));
    expect(result.current.items.map((item) => item.product.id)).toEqual([battery.id]);

    act(() => result.current.clear());
    expect(result.current.items).toEqual([]);
  });
});

describe("persistence", () => {
  it("writes the cart to localStorage", () => {
    const { result } = renderCart();

    act(() => result.current.add(display, 2));

    const stored = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) ?? "[]");
    expect(stored).toHaveLength(1);
    expect(stored[0].quantity).toBe(2);
  });

  it("restores a stored cart", () => {
    seedCart([{ product: display, quantity: 3 }]);

    const { result } = renderCart();

    expect(result.current.items).toHaveLength(1);
    expect(result.current.count).toBe(3);
  });

  it("ignores broken or foreign storage data", () => {
    localStorage.setItem(CART_STORAGE_KEY, "{not json");
    expect(readStoredItems(CART_STORAGE_KEY)).toEqual([]);

    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify([{ nope: true }, 42]));
    const { result } = renderCart();
    expect(result.current.items).toEqual([]);

    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify([1, "ORD-1", null]));
    expect(readStoredIds(ORDERS_STORAGE_KEY)).toEqual(["ORD-1"]);
  });

  it("remembers orders once, newest first", () => {
    seedOrders(["ORD-0001"]);
    const { result } = renderCart();

    act(() => result.current.rememberOrder("ORD-0002"));
    act(() => result.current.rememberOrder("ORD-0001"));

    expect(result.current.orderIds).toEqual(["ORD-0002", "ORD-0001"]);
  });
});

describe("useCart", () => {
  it("throws outside the provider", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => renderHook(() => useCart())).toThrow("useCart must be used inside CartProvider");
    consoleError.mockRestore();
  });
});
