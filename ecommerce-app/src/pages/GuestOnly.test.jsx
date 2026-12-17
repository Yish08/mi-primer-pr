import { render, screen } from "@testing-library/react";
import GuestOnly from "./GuestOnly";

jest.mock(
  "react-router-dom",
  () => ({
    Navigate: ({ to }) => <div data-testid="navigate-redirect">{to}</div>,
  }),
  { virtual: true },
);

describe("GuestOnly", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("permite ver la ruta cuando el usuario NO está autenticado", () => {
    render(
      <GuestOnly>
        <div>Formulario de Login</div>
      </GuestOnly>,
    );
    expect(screen.getByText("Formulario de Login")).toBeInTheDocument();
  });

  it("redirige a / cuando el usuario YA está autenticado", () => {
    localStorage.setItem("authToken", "valid-jwt-token");
    render(
      <GuestOnly>
        <div>Formulario de Login</div>
      </GuestOnly>,
    );
    expect(screen.getByTestId("navigate-redirect")).toHaveTextContent("/");
    expect(screen.queryByText("Formulario de Login")).not.toBeInTheDocument();
  });
});
