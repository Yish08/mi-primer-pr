import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import apiClient from "../../services/apiClient";
import ErrorBoundary from "./ErrorBoundary";

jest.mock("../../services/apiClient", () => ({
  __esModule: true,
  default: {
    post: jest.fn(() => Promise.resolve({ data: { ok: true } })),
  },
}));

function BrokenComponent({ shouldThrow }) {
  if (shouldThrow) {
    throw new Error("Fallo de prueba en renderizado");
  }
  return <p>Contenido funcionando perfecto</p>;
}

describe("ErrorBoundary", () => {
  let consoleErrorSpy;

  beforeEach(() => {
    jest.clearAllMocks();
    apiClient.post.mockResolvedValue({ data: { ok: true } });
    consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it("muestra los hijos normalmente cuando no hay error", () => {
    render(
      <ErrorBoundary>
        <BrokenComponent shouldThrow={false} />
      </ErrorBoundary>,
    );

    expect(
      screen.getByText("Contenido funcionando perfecto"),
    ).toBeInTheDocument();
  });

  it("muestra la pantalla amigable, permite ver detalles técnicos y reintentar la recuperación", async () => {
    const user = userEvent.setup();

    const { rerender } = render(
      <ErrorBoundary>
        <BrokenComponent shouldThrow={true} />
      </ErrorBoundary>,
    );

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(apiClient.post).toHaveBeenCalledWith(
      "/log-error",
      expect.objectContaining({
        message: "Fallo de prueba en renderizado",
      }),
    );
    expect(screen.getByText("Solucionable en segundos")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Intentar de nuevo" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Recargar página" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Volver al inicio" }),
    ).toBeInTheDocument();

    // Los detalles técnicos inician ocultos y se pueden desplegar
    expect(
      screen.queryByText("Fallo de prueba en renderizado"),
    ).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: /detalles técnicos/i }),
    );
    expect(
      screen.getByText("Fallo de prueba en renderizado"),
    ).toBeInTheDocument();

    // Si el problema se resuelve y el usuario presiona "Intentar de nuevo", recupera la vista
    rerender(
      <ErrorBoundary>
        <BrokenComponent shouldThrow={false} />
      </ErrorBoundary>,
    );
    await user.click(
      screen.getByRole("button", { name: "Intentar de nuevo" }),
    );

    expect(
      screen.getByText("Contenido funcionando perfecto"),
    ).toBeInTheDocument();
  });
});
