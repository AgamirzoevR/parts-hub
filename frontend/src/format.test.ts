import { describe, expect, it } from "vitest";
import {
  CATEGORY_LABELS,
  DELIVERY_COST,
  FREE_DELIVERY_FROM,
  categoryLabel,
  deliveryFor,
  formatDate,
  formatPrice,
} from "./format";

describe("formatPrice", () => {
  it("formats whole rubles with a currency suffix", () => {
    expect(formatPrice(12990).replace(/\u00a0/g, " ")).toBe("12 990 ₽");
  });

  it("keeps zero readable", () => {
    expect(formatPrice(0)).toBe("0 ₽");
  });
});

describe("deliveryFor", () => {
  it("charges nothing for an empty cart", () => {
    expect(deliveryFor(0)).toBe(0);
  });

  it("charges delivery below the free threshold", () => {
    expect(deliveryFor(4999)).toBe(DELIVERY_COST);
  });

  it("is free exactly at the threshold", () => {
    expect(deliveryFor(FREE_DELIVERY_FROM)).toBe(0);
  });

  it("is free above the threshold", () => {
    expect(deliveryFor(1_000_000)).toBe(0);
  });
});

describe("categoryLabel", () => {
  it("translates known slugs", () => {
    expect(categoryLabel("displays")).toBe("Дисплеи");
    expect(CATEGORY_LABELS.tools).toBe("Инструменты");
  });

  it("falls back to the raw slug", () => {
    expect(categoryLabel("unknown")).toBe("unknown");
  });
});

describe("formatDate", () => {
  it("renders a russian date with time", () => {
    const formatted = formatDate("2026-05-15T10:30:00Z");
    expect(formatted).toMatch(/2026/);
    expect(formatted).toMatch(/мая/);
  });
});
