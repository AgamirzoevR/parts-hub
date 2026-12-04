import type { CategorySlug } from "./types";

export const FREE_DELIVERY_FROM = 5000;
export const DELIVERY_COST = 350;

export const CATEGORY_LABELS: Record<string, string> = {
  displays: "Дисплеи",
  boards: "Платы",
  connectors: "Разъёмы",
  batteries: "Аккумуляторы",
  cameras: "Камеры",
  tools: "Инструменты",
};

export function categoryLabel(slug: string): string {
  return CATEGORY_LABELS[slug as CategorySlug] ?? slug;
}

const priceFormatter = new Intl.NumberFormat("ru-RU");

export function formatPrice(value: number): string {
  return `${priceFormatter.format(value)} ₽`;
}

export function deliveryFor(total: number): number {
  if (total === 0 || total >= FREE_DELIVERY_FROM) return 0;
  return DELIVERY_COST;
}

export function formatDate(value: string): string {
  return new Date(value).toLocaleString("ru-RU", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
