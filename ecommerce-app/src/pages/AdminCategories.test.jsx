import { render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import userEvent from "@testing-library/user-event";
import AdminCategories from "./AdminCategories";
import {
  createCategory,
  deleteCategory,
  getAllCategories,
  updateCategory,
} from "../services/categoriesService";

function renderWithQuery(ui) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  );
}

jest.mock("../services/categoriesService", () => ({
  getAllCategories: jest.fn(),
  createCategory: jest.fn(),
  updateCategory: jest.fn(),
  deleteCategory: jest.fn(),
}));

const MOCK_CATEGORIES = [
  {
    _id: "c1",
    name: "Electrónica",
    description: "Dispositivos y gadgets",
    imageURL: "https://placehold.co/800x600.png",
    parentCategory: null,
  },
  {
    _id: "c2",
    name: "Celulares",
    description: "Smartphones modernos",
    imageURL: "https://placehold.co/800x600.png",
    parentCategory: { _id: "c1", name: "Electrónica" },
  },
];

describe("AdminCategories", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.confirm = jest.fn(() => true);
  });

  it("lista categorías y permite crear, editar y eliminar una categoría", async () => {
    const user = userEvent.setup();
    getAllCategories.mockResolvedValueOnce(MOCK_CATEGORIES);
    createCategory.mockResolvedValueOnce({
      _id: "c3",
      name: "Audio",
      description: "Audífonos y bocinas",
      imageURL: "https://placehold.co/800x600.png",
      parentCategory: null,
    });
    updateCategory.mockResolvedValueOnce({
      _id: "c3",
      name: "Audio Pro",
      description: "Audífonos de estudio",
      imageURL: "https://placehold.co/800x600.png",
      parentCategory: null,
    });
    deleteCategory.mockResolvedValueOnce(undefined);

    renderWithQuery(<AdminCategories />);

    await waitFor(() => {
      expect(screen.getByRole("table")).toBeInTheDocument();
    });
    const table = screen.getByRole("table");
    expect(within(table).getByText("Electrónica")).toBeInTheDocument();
    expect(within(table).getByText("Celulares")).toBeInTheDocument();

    // Por defecto el formulario está oculto y solo aparece el botón "Agregar categoría"
    expect(screen.queryByLabelText(/Nombre \*/i)).not.toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: /Agregar categoría/i }),
    );

    // Crear nueva categoría
    await user.type(screen.getByLabelText(/Nombre \*/i), "Audio");
    await user.type(
      screen.getByLabelText(/Descripción \*/i),
      "Audífonos y bocinas",
    );
    await user.click(screen.getByRole("button", { name: /Crear categoría/i }));

    await waitFor(() => {
      expect(createCategory).toHaveBeenCalledWith({
        name: "Audio",
        description: "Audífonos y bocinas",
      });
    });
    expect(within(screen.getByRole("table")).getByText("Audio")).toBeInTheDocument();
    expect(screen.queryByLabelText(/Nombre \*/i)).not.toBeInTheDocument();

    // Editar la categoría recién creada
    const editButtons = screen.getAllByRole("button", { name: /^Editar$/i });
    await user.click(editButtons[0]);

    const nameInput = screen.getByLabelText(/Nombre \*/i);
    await user.clear(nameInput);
    await user.type(nameInput, "Audio Pro");
    const descInput = screen.getByLabelText(/Descripción \*/i);
    await user.clear(descInput);
    await user.type(descInput, "Audífonos de estudio");
    await user.click(screen.getByRole("button", { name: /Guardar cambios/i }));

    await waitFor(() => {
      expect(updateCategory).toHaveBeenCalledWith("c3", {
        name: "Audio Pro",
        description: "Audífonos de estudio",
        imageURL: "https://placehold.co/800x600.png",
      });
    });
    expect(within(screen.getByRole("table")).getByText("Audio Pro")).toBeInTheDocument();

    // Eliminar categoría
    const deleteButtons = screen.getAllByRole("button", { name: /^Eliminar$/i });
    await user.click(deleteButtons[0]);

    await waitFor(() => {
      expect(deleteCategory).toHaveBeenCalledWith("c3");
    });
    expect(
      within(screen.getByRole("table")).queryByText("Audio Pro"),
    ).not.toBeInTheDocument();
  });

  it("muestra errores de validación si se envía el formulario vacío", async () => {
    const user = userEvent.setup();
    getAllCategories.mockResolvedValueOnce([]);

    renderWithQuery(<AdminCategories />);

    await waitFor(() => {
      expect(
        screen.getByText(/Todavía no hay categorías registradas/i),
      ).toBeInTheDocument();
    });

    await user.click(
      screen.getByRole("button", { name: /Agregar categoría/i }),
    );
    await user.click(screen.getByRole("button", { name: /Crear categoría/i }));

    expect(
      screen.getByText(/El nombre de la categoría es obligatorio/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/La descripción es obligatoria/i),
    ).toBeInTheDocument();
    expect(createCategory).not.toHaveBeenCalled();
  });
});
