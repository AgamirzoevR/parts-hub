import type { Category, CartItem, Order, OrderItem, Product } from "../types";

export function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 1,
    sku: "DSP-IP13-OLED",
    name: "Дисплей iPhone 13 OLED",
    brand: "Apple",
    model: "iPhone 13",
    category: "displays",
    price: 12990,
    stock: 12,
    description: "Оригинальный OLED-модуль в сборе с рамкой.",
    emoji: "📱",
    ...overrides,
  };
}

export function makeOrderItem(overrides: Partial<OrderItem> = {}): OrderItem {
  return {
    productId: 1,
    sku: "DSP-IP13-OLED",
    name: "Дисплей iPhone 13 OLED",
    price: 12990,
    quantity: 2,
    sum: 25980,
    ...overrides,
  };
}

export function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: "ORD-0001",
    createdAt: "2026-05-15T10:30:00Z",
    status: "new",
    customer: {
      name: "Иван Петров",
      phone: "+7 900 123-45-67",
      email: "ivan@example.com",
      address: "Москва, ул. Ленина, 1",
      comment: "",
    },
    items: [makeOrderItem()],
    total: 25980,
    delivery: 0,
    ...overrides,
  };
}

export function makeCategories(): Category[] {
  return [
    { slug: "displays", title: "Дисплеи", count: 2 },
    { slug: "tools", title: "Инструменты", count: 1 },
  ];
}

export function makeCartItem(overrides: Partial<CartItem> = {}): CartItem {
  return { product: makeProduct(), quantity: 2, ...overrides };
}

export const CART_KEY = "partshub-cart-v1";
export const ORDERS_KEY = "partshub-orders-v1";

export function seedCart(items: CartItem[]): void {
  localStorage.setItem(CART_KEY, JSON.stringify(items));
}

export function seedOrders(ids: string[]): void {
  localStorage.setItem(ORDERS_KEY, JSON.stringify(ids));
}
