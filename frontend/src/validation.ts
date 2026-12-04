export interface CheckoutForm {
  name: string;
  phone: string;
  email: string;
  address: string;
  comment: string;
}

export type CheckoutField = keyof CheckoutForm;

export type FormErrors = Partial<Record<CheckoutField, string>>;

export const EMPTY_FORM: CheckoutForm = {
  name: "",
  phone: "",
  email: "",
  address: "",
  comment: "",
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Client-side checks that mirror the rules enforced by the Go backend. */
export function validateCheckoutForm(form: CheckoutForm): FormErrors {
  const errors: FormErrors = {};

  if (form.name.trim().length < 2) {
    errors.name = "Укажите имя (минимум 2 символа)";
  }
  if (form.phone.replace(/\D/g, "").length < 6) {
    errors.phone = "Укажите телефон для связи";
  }
  if (form.email.trim() && !EMAIL_PATTERN.test(form.email.trim())) {
    errors.email = "Проверьте формат email";
  }
  if (form.address.trim().length < 5) {
    errors.address = "Укажите город и адрес доставки";
  }

  return errors;
}
