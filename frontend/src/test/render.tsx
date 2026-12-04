import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, type InitialEntry } from "react-router-dom";
import type { ReactElement } from "react";
import { CartProvider } from "../cart";

interface RenderOptions {
  route?: string | InitialEntry;
}

/** Renders a page inside a router and the cart provider. */
export function renderWithProviders(ui: ReactElement, options: RenderOptions = {}) {
  const entry = options.route ?? "/";
  const user = userEvent.setup();

  const result = render(
    <MemoryRouter initialEntries={[entry]}>
      <CartProvider>{ui}</CartProvider>
    </MemoryRouter>,
  );

  return { ...result, user };
}
