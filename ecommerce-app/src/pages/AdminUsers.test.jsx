import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import userEvent from "@testing-library/user-event";
import AdminUsers from "./AdminUsers";
import {
  createUser,
  deleteUser,
  getAllUsers,
  updateUser,
} from "../services/usersService";

function renderWithQuery(ui) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  );
}

jest.mock("../services/usersService", () => ({
  getAllUsers: jest.fn(),
  createUser: jest.fn(),
  updateUser: jest.fn(),
  deleteUser: jest.fn(),
}));

jest.mock("../utils/auth", () => ({
  getCurrentUser: () => ({
    userId: "u1",
    name: "Yliana Admin",
    email: "admin@eshop.com",
    role: "admin",
  }),
}));

const MOCK_USERS = [
  {
    _id: "u1",
    name: "Yliana Admin",
    email: "admin@eshop.com",
    phone: "5511223344",
    role: "admin",
    createdAt: "2026-11-01T10:00:00.000Z",
  },
  {
    _id: "u2",
    name: "Carlos Cliente",
    email: "carlos@eshop.com",
    phone: "5599887766",
    role: "customer",
    createdAt: "2026-12-01T10:00:00.000Z",
  },
];

describe("AdminUsers", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.confirm = jest.fn(() => true);
  });

  it("muestra usuarios sin contraseñas, protege la cuenta propia y permite cambiar rol y eliminar", async () => {
    const user = userEvent.setup();
    getAllUsers.mockResolvedValueOnce(MOCK_USERS);
    updateUser.mockResolvedValueOnce({
      ...MOCK_USERS[1],
      role: "admin",
    });
    deleteUser.mockResolvedValueOnce(undefined);

    renderWithQuery(<AdminUsers />);

    await waitFor(() => {
      expect(screen.getByText("Yliana Admin")).toBeInTheDocument();
    });
    expect(screen.getByText("Carlos Cliente")).toBeInTheDocument();
    expect(screen.getByText("Tú")).toBeInTheDocument();
    expect(screen.queryByText(/password/i)).not.toBeInTheDocument();

    // La cuenta del propio admin tiene deshabilitado cambiar su rol y eliminarse
    expect(
      screen.getByRole("button", { name: /Hacer cliente/i }),
    ).toBeDisabled();
    const deleteButtons = screen.getAllByRole("button", { name: /^Eliminar$/i });
    expect(deleteButtons[0]).toBeDisabled();
    expect(deleteButtons[1]).not.toBeDisabled();

    // Promover a Carlos a administrador
    await user.click(screen.getByRole("button", { name: /Hacer admin/i }));
    await waitFor(() => {
      expect(updateUser).toHaveBeenCalledWith("u2", { role: "admin" });
    });

    // Eliminar a Carlos
    await user.click(deleteButtons[1]);
    await waitFor(() => {
      expect(deleteUser).toHaveBeenCalledWith("u2");
    });
    expect(screen.queryByText("Carlos Cliente")).not.toBeInTheDocument();
  });

  it("permite abrir el formulario y crear un nuevo usuario", async () => {
    const user = userEvent.setup();
    getAllUsers.mockResolvedValueOnce(MOCK_USERS);
    createUser.mockResolvedValueOnce({
      _id: "u3",
      name: "Sofía Ventas",
      email: "sofia@eshop.com",
      role: "customer",
      createdAt: "2026-12-08T10:00:00.000Z",
    });

    renderWithQuery(<AdminUsers />);

    await waitFor(() => {
      expect(screen.getByText("Yliana Admin")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /Nuevo usuario/i }));
    await user.type(screen.getByLabelText(/Nombre completo \*/i), "Sofía Ventas");
    await user.type(
      screen.getByLabelText(/Correo electrónico \*/i),
      "sofia@eshop.com",
    );
    await user.type(
      screen.getByLabelText(/Contraseña inicial \*/i),
      "Segura1234",
    );
    await user.click(screen.getByRole("button", { name: /Crear usuario/i }));

    await waitFor(() => {
      expect(createUser).toHaveBeenCalledWith({
        name: "Sofía Ventas",
        email: "sofia@eshop.com",
        password: "Segura1234",
        role: "customer",
      });
    });
    expect(screen.getByText("Sofía Ventas")).toBeInTheDocument();
  });
});
