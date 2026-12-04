import { describe, expect, it, vi } from "vitest";
import {
  createOrder,
  fetchCategories,
  fetchOrder,
  fetchProduct,
  fetchProducts,
} from "./api";
import { makeCategories, makeOrder, makeProduct } from "./test/fixtures";

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

function mockFetch(response: Response) {
  const spy = vi.fn().mockResolvedValue(response);
  vi.stubGlobal("fetch", spy);
  return spy;
}

describe("fetchProducts", () => {
  it("omits empty parameters", async () => {
    const spy = mockFetch(jsonResponse({ items: [makeProduct()], total: 1 }));

    const products = await fetchProducts();

    expect(spy).toHaveBeenCalledWith("/api/products", {});
    expect(products).toHaveLength(1);
    expect(products[0].name).toBe("Дисплей iPhone 13 OLED");
  });

  it("builds a query string and trims the search term", async () => {
    const spy = mockFetch(jsonResponse({ items: [], total: 0 }));

    await fetchProducts({ category: "displays", q: "  USB  ", sort: "price_asc" });

    expect(spy).toHaveBeenCalledWith(
      "/api/products?category=displays&q=USB&sort=price_asc",
      {},
    );
  });

  it("ignores a whitespace-only search", async () => {
    const spy = mockFetch(jsonResponse({ items: [], total: 0 }));

    await fetchProducts({ q: "   " });

    expect(spy).toHaveBeenCalledWith("/api/products", {});
  });
});

describe("other endpoints", () => {
  it("loads categories", async () => {
    mockFetch(jsonResponse(makeCategories()));

    await expect(fetchCategories()).resolves.toEqual(makeCategories());
  });

  it("encodes the product id", async () => {
    const spy = mockFetch(jsonResponse(makeProduct()));

    await fetchProduct("a/b");

    expect(spy).toHaveBeenCalledWith("/api/products/a%2Fb", {});
  });

  it("loads an order by id", async () => {
    const spy = mockFetch(jsonResponse(makeOrder()));

    const order = await fetchOrder("ORD-0001");

    expect(spy).toHaveBeenCalledWith("/api/orders/ORD-0001", {});
    expect(order.id).toBe("ORD-0001");
  });

  it("posts an order as JSON", async () => {
    const spy = mockFetch(jsonResponse(makeOrder(), 201));
    const payload = {
      customer: { name: "Иван", phone: "123456", email: "", address: "Москва, Ленина 1", comment: "" },
      items: [{ productId: 1, quantity: 2 }],
    };

    const order = await createOrder(payload);

    expect(spy).toHaveBeenCalledWith("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    expect(order.id).toBe("ORD-0001");
  });
});

describe("error handling", () => {
  it("throws the server error message", async () => {
    mockFetch(jsonResponse({ error: "Недостаточно товара" }, 409));

    await expect(createOrder({ customer: {} as never, items: [] })).rejects.toThrow(
      "Недостаточно товара",
    );
  });

  it("falls back to the status code when the body is not JSON", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => {
          throw new Error("not json");
        },
      }),
    );

    await expect(fetchCategories()).rejects.toThrow("Ошибка запроса (500)");
  });

  it("propagates network failures", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network down")));

    await expect(fetchProducts()).rejects.toThrow("network down");
  });
});
