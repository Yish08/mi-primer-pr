import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import useFormReducer from "./useFormReducer";

function TestForm({ initialValues, validar, onEnviar }) {
  const { valores, error, enviando, onChange, handleSubmit } = useFormReducer(
    initialValues,
    validar,
  );

  return (
    <form onSubmit={handleSubmit(onEnviar)} noValidate>
      <label htmlFor="email">Email</label>
      <input
        id="email"
        name="email"
        value={valores.email}
        onChange={onChange}
      />
      <label htmlFor="acepta">Acepta</label>
      <input
        id="acepta"
        name="acepta"
        type="checkbox"
        checked={valores.acepta}
        onChange={onChange}
      />
      {error && <p role="alert">{error}</p>}
      <button type="submit" disabled={enviando}>
        {enviando ? "Enviando..." : "Enviar"}
      </button>
    </form>
  );
}

describe("useFormReducer custom hook", () => {
  it("actualiza campos de texto y checkbox con un solo onChange y ejecuta handleSubmit", async () => {
    const user = userEvent.setup();
    const onEnviar = jest.fn().mockResolvedValue(undefined);

    render(
      <TestForm
        initialValues={{ email: "", acepta: false }}
        validar={({ email }) => (!email.trim() ? "Email requerido" : "")}
        onEnviar={onEnviar}
      />,
    );

    await user.type(screen.getByLabelText("Email"), "ana@eshop.com");
    await user.click(screen.getByLabelText("Acepta"));
    await user.click(screen.getByRole("button", { name: "Enviar" }));

    await waitFor(() => {
      expect(onEnviar).toHaveBeenCalledWith({
        email: "ana@eshop.com",
        acepta: true,
      });
    });
  });

  it("muestra error de validación y bloquea el envío cuando validar falla", async () => {
    const user = userEvent.setup();
    const onEnviar = jest.fn();

    render(
      <TestForm
        initialValues={{ email: "", acepta: false }}
        validar={({ email }) => (!email.trim() ? "Email requerido" : "")}
        onEnviar={onEnviar}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Enviar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Email requerido",
    );
    expect(onEnviar).not.toHaveBeenCalled();
  });

  it("captura y muestra el mensaje de error cuando onEnviar rechaza", async () => {
    const user = userEvent.setup();
    const onEnviar = jest
      .fn()
      .mockRejectedValue(new Error("Credenciales inválidas"));

    render(
      <TestForm
        initialValues={{ email: "ana@eshop.com", acepta: false }}
        onEnviar={onEnviar}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Enviar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Credenciales inválidas",
    );
  });

  it("maneja errores por campo (errores), resetOnSuccess y syncInitialValues desde el hook", async () => {
    const user = userEvent.setup();
    const onEnviar = jest.fn().mockResolvedValue(undefined);

    function FieldErrorsForm({ initial }) {
      const { valores, errores, onChange, handleSubmit } = useFormReducer(
        initial,
        ({ name }) => (!name.trim() ? { name: "Nombre obligatorio" } : {}),
        { syncInitialValues: true, resetOnSuccess: true },
      );

      return (
        <form onSubmit={handleSubmit(onEnviar)} noValidate>
          <input
            aria-label="Nombre"
            name="name"
            value={valores.name}
            onChange={onChange}
          />
          {errores.name && <span role="alert">{errores.name}</span>}
          <button type="submit">Guardar</button>
        </form>
      );
    }

    const { rerender } = render(<FieldErrorsForm initial={{ name: "" }} />);

    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Nombre obligatorio",
    );

    await user.type(screen.getByLabelText("Nombre"), "Mouse");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Guardar" }));
    await waitFor(() => {
      expect(onEnviar).toHaveBeenCalledWith({ name: "Mouse" });
    });
    expect(screen.getByLabelText("Nombre")).toHaveValue("");

    rerender(<FieldErrorsForm initial={{ name: "Teclado" }} />);
    expect(screen.getByLabelText("Nombre")).toHaveValue("Teclado");
  });
});
