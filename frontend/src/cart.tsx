import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { CartItem, Product } from "./types";

export const CART_STORAGE_KEY = "partshub-cart-v1";
export const ORDERS_STORAGE_KEY = "partshub-orders-v1";

export const MAX_QUANTITY = 99;

export interface CartContextValue {
  items: CartItem[];
  count: number;
  total: number;
  orderIds: string[];
  add: (product: Product, quantity?: number) => void;
  setQuantity: (productId: number, quantity: number) => void;
  remove: (productId: number) => void;
  clear: () => void;
  rememberOrder: (id: string) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function isCartItem(value: unknown): value is CartItem {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Partial<CartItem>;
  return (
    typeof item.quantity === "number" &&
    item.quantity > 0 &&
    typeof item.product === "object" &&
    item.product !== null &&
    typeof item.product.id === "number" &&
    typeof item.product.price === "number"
  );
}

export function readStoredItems(key: string): CartItem[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isCartItem) : [];
  } catch {
    return [];
  }
}

export function readStoredIds(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((value): value is string => typeof value === "string")
      : [];
  } catch {
    return [];
  }
}

function clampQuantity(quantity: number): number {
  if (!Number.isFinite(quantity)) return 1;
  return Math.min(Math.max(Math.trunc(quantity), 1), MAX_QUANTITY);
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => readStoredItems(CART_STORAGE_KEY));
  const [orderIds, setOrderIds] = useState<string[]>(() => readStoredIds(ORDERS_STORAGE_KEY));

  useEffect(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orderIds));
  }, [orderIds]);

  const add = useCallback((product: Product, quantity = 1) => {
    const amount = clampQuantity(quantity);
    setItems((current) => {
      const existing = current.find((item) => item.product.id === product.id);
      if (!existing) {
        return [...current, { product, quantity: amount }];
      }
      return current.map((item) =>
        item.product.id === product.id
          ? { ...item, quantity: Math.min(item.quantity + amount, MAX_QUANTITY) }
          : item,
      );
    });
  }, []);

  const setQuantity = useCallback((productId: number, quantity: number) => {
    setItems((current) =>
      current
        .map((item) =>
          item.product.id === productId
            ? {
                ...item,
                quantity: Number.isFinite(quantity)
                  ? Math.min(Math.max(Math.trunc(quantity), 0), MAX_QUANTITY)
                  : item.quantity,
              }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }, []);

  const remove = useCallback((productId: number) => {
    setItems((current) => current.filter((item) => item.product.id !== productId));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const rememberOrder = useCallback((id: string) => {
    setOrderIds((current) => (current.includes(id) ? current : [id, ...current]));
  }, []);

  const { count, total } = useMemo(
    () => ({
      count: items.reduce((acc, item) => acc + item.quantity, 0),
      total: items.reduce((acc, item) => acc + item.product.price * item.quantity, 0),
    }),
    [items],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      count,
      total,
      orderIds,
      add,
      setQuantity,
      remove,
      clear,
      rememberOrder,
    }),
    [items, count, total, orderIds, add, setQuantity, remove, clear, rememberOrder],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used inside CartProvider");
  }
  return context;
}
