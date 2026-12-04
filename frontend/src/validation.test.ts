import { describe, expect, it } from "vitest";
import { EMPTY_FORM, validateCheckoutForm, type CheckoutForm } from "./validation";

function form(overrides: Partial<CheckoutForm> = {}): CheckoutForm {
  return {
    ...EMPTY_FORM,
    name: "Иван",
    phone: "+7 900 123-45-67",
    address: "Москва, ул. Ленина, 1",
    ...overrides,
  };
}

describe("validateCheckoutForm", () => {
  it("accepts a valid form", () => {
    expect(validateCheckoutForm(form())).toEqual({});
  });

  it("requires a name of at least two characters", () => {
    expect(validateCheckoutForm(form({ name: " И " }))).toHaveProperty("name");
    expect(validateCheckoutForm(form({ name: "  " }))).toHaveProperty("name");
    expect(validateCheckoutForm(form({ name: "Ян" }))).not.toHaveProperty("name");
  });

  it("counts only digits in the phone", () => {
    expect(validateCheckoutForm(form({ phone: "123" }))).toHaveProperty("phone");
    expect(validateCheckoutForm(form({ phone: "+7 (900) 123" }))).not.toHaveProperty("phone");
  });

  it("treats email as optional but checks its shape", () => {
    expect(validateCheckoutForm(form({ email: "" }))).not.toHaveProperty("email");
    expect(validateCheckoutForm(form({ email: "not-an-email" }))).toHaveProperty("email");
    expect(validateCheckoutForm(form({ email: "user@example.com" }))).not.toHaveProperty("email");
  });

  it("requires an address", () => {
    expect(validateCheckoutForm(form({ address: "Мск" }))).toHaveProperty("address");
  });
});
