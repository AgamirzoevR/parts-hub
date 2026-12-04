import type {
  Category,
  Order,
  OrderInput,
  Product,
  ProductsQuery,
} from "./types";

const API_BASE: string = import.meta.env.VITE_API_BASE ?? "/api";

interface ErrorBody {
  error?: string;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, options);

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    // empty or non-JSON body
  }

  if (!response.ok) {
    const message =
      (data as ErrorBody | null)?.error ?? `Ошибка запроса (${response.status})`;
    throw new Error(message);
  }
  return data as T;
}

export function fetchProducts({
  category = "",
  q = "",
  sort = "",
}: ProductsQuery = {}): Promise<Product[]> {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (q.trim()) params.set("q", q.trim());
  if (sort) params.set("sort", sort);

  const query = params.toString();
  return request<{ items: Product[]; total: number }>(
    `/products${query ? `?${query}` : ""}`,
  ).then((data) => data.items);
}

export function fetchCategories(): Promise<Category[]> {
  return request<Category[]>("/categories");
}

export function fetchProduct(id: number | string): Promise<Product> {
  return request<Product>(`/products/${encodeURIComponent(id)}`);
}

export function createOrder(payload: OrderInput): Promise<Order> {
  return request<Order>("/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function fetchOrder(id: string): Promise<Order> {
  return request<Order>(`/orders/${encodeURIComponent(id)}`);
}
