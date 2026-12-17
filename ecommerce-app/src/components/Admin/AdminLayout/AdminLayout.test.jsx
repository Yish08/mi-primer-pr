import { render, screen } from "@testing-library/react";
import AdminLayout from "./AdminLayout";

jest.mock(
  "react-router-dom",
  () => ({
    Outlet: () => <div data-testid="admin-outlet">Contenido admin</div>,
  }),
  { virtual: true },
);

describe("AdminLayout", () => {
  it("renderiza el contenedor de ancho completo con el Outlet del panel admin", () => {
    render(<AdminLayout />);
    expect(screen.getByTestId("admin-outlet")).toBeInTheDocument();
  });
});
