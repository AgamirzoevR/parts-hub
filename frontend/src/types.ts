// Shared API types. They mirror the JSON shapes produced by the Go backend
// (see backend/models.go).

export type CategorySlug =
  | "displays"
  | "boards"
  | "connectors"
  | "batteries"
  | "cameras"
  | "tools";

export type SortOption = "" | "price_asc" | "price_desc" | "name";

export interface Product {
  id: number;
  sku: string;
  name: string;
  brand: string;
  model: string;
  category: string;
  price: number;
  stock: number;
  description: string;
  emoji: string;
}

export interface Category {
  slug: string;
  title: string;
  count: number;
}

export interface Customer {
  name: string;
  phone: string;
  email: string;
  address: string;
  comment: string;
}

export interface OrderItem {
  productId: number;
  sku: string;
  name: string;
  price: number;
  quantity: number;
  sum: number;
}

export interface Order {
  id: string;
  createdAt: string;
  status: string;
  customer: Customer;
  items: OrderItem[];
  total: number;
  delivery: number;
}

export interface OrderItemInput {
  productId: number;
  quantity: number;
}

export interface OrderInput {
  customer: Customer;
  items: OrderItemInput[];
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface ProductsQuery {
  category?: string;
  q?: string;
  sort?: SortOption;
}
