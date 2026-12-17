import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import userEvent from "@testing-library/user-event";
import AdminDashboard from "./AdminDashboard";
import { getAdminStats } from "../services/adminService";

function renderWithQuery(ui) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  );
}

const mockNavigate = jest.fn();

jest.mock(
  "react-router-dom",
  () => ({
    useNavigate: () => mockNavigate,
  }),
  { virtual: true },
);

jest.mock("../services/adminService", () => ({
  getAdminStats: jest.fn(),
  updateOrderStatus: jest.fn(),
}));

const MOCK_STATS = {
  totalProducts: 12,
  totalUsers: 8,
  totalOrders: 5,
  totalCategories: 4,
  totals: {
    products: 12,
    users: 8,
    orders: 5,
    categories: 4,
    totalRevenue: 14500,
    averageOrderValue: 2900,
    inStockCount: 9,
    lowStockCount: 2,
    outOfStockCount: 1,
    adminUsersCount: 2,
    customerUsersCount: 6,
  },
  charts: {
    ordersByStatus: [
      { status: "pending", count: 2 },
      { status: "delivered", count: 3 },
    ],
    revenueByMonth: [
      {
        period: "2026-12",
        revenue: 14500,
        orders: 5,
        paidRevenue: 14500,
        paidOrders: 5,
        pendingRevenue: 2500,
        pendingOrders: 1,
      },
    ],
    ordersByDay: [
      {
        date: "2026-12-01",
        orders: 2,
        revenue: 5200,
        paidOrders: 2,
        paidRevenue: 5200,
        pendingOrders: 1,
        pendingRevenue: 1200,
        items: 3,
      },
      {
        date: "2026-12-08",
        orders: 3,
        revenue: 9300,
        paidOrders: 3,
        paidRevenue: 9300,
        pendingOrders: 1,
        pendingRevenue: 2500,
        items: 4,
      },
    ],
    salesLast30Days: [
      {
        date: "2026-12-01",
        orders: 2,
        revenue: 5200,
        paidOrders: 2,
        paidRevenue: 5200,
        pendingOrders: 1,
        pendingRevenue: 1200,
        items: 3,
      },
      {
        date: "2026-12-08",
        orders: 3,
        revenue: 9300,
        paidOrders: 3,
        paidRevenue: 9300,
        pendingOrders: 1,
        pendingRevenue: 2500,
        items: 4,
      },
    ],
    productsByCategory: [{ name: "Celulares", count: 6, stock: 25 }],
    topProducts: [
      { productId: "p1", name: "iPhone 15 Pro", unitsSold: 4, revenue: 5196 },
    ],
  },
  products: [
    {
      _id: "p1",
      name: "iPhone 15 Pro",
      description: "Smartphone Apple",
      price: 1299,
      stock: 3,
      category: { _id: "c1", name: "Celulares" },
    },
  ],
  users: [
    {
      _id: "u1",
      name: "Yliana Díaz",
      email: "yyda08@gmail.com",
      role: "admin",
      createdAt: "2026-12-01T10:00:00.000Z",
    },
  ],
  orders: [
    {
      _id: "65f1a2b3c4d5e6f7a8b9c0d1",
      user: { name: "Ana López", email: "ana@eshop.com" },
      products: [
        {
          productId: { _id: "p1", name: "iPhone 15 Pro", price: 1299 },
          quantity: 2,
          price: 1299,
        },
      ],
      address: {
        name: "Ana López",
        address: "Av. Reforma 100",
        city: "CDMX",
        postalCode: "06600",
        country: "México",
      },
      paymentMethod: {
        type: "credit_card",
        cardHolderName: "Ana López",
        last4: "4242",
      },
      shippingCost: 0,
      totalPrice: 2598,
      status: "delivered",
      paymentStatus: "paid",
      createdAt: "2026-12-02T10:00:00.000Z",
    },
  ],
};

describe("AdminDashboard", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("muestra estado de carga, luego tarjetas KPI, gráficas y pestañas de órdenes, productos y usuarios", async () => {
    const user = userEvent.setup();
    getAdminStats.mockResolvedValueOnce(MOCK_STATS);

    renderWithQuery(<AdminDashboard />);
    expect(
      screen.getByText(/Cargando métricas del panel/i),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByTestId("kpi-products")).toHaveTextContent("12");
    });
    expect(screen.getByTestId("kpi-users")).toHaveTextContent("8");
    expect(screen.getByTestId("kpi-orders")).toHaveTextContent("5");
    expect(screen.getByText("Ventas de los últimos 30 días")).toBeInTheDocument();
    expect(screen.getByText("Ana López")).toBeInTheDocument();

    // Seleccionar la orden despliega el detalle completo justo debajo de la fila
    await user.click(screen.getByRole("button", { name: /Ver detalle/i }));
    expect(screen.getByTestId("admin-order-detail")).toBeInTheDocument();
    expect(screen.getByText(/Productos que compró el cliente/i)).toBeInTheDocument();
    expect(screen.getByText("Av. Reforma 100")).toBeInTheDocument();
    expect(screen.getByText(/Terminación: \*\*\*\* 4242/)).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /Productos/i }));
    expect(screen.getAllByText("iPhone 15 Pro").length).toBeGreaterThan(0);

    await user.click(screen.getByRole("tab", { name: /Usuarios/i }));
    expect(screen.getByText("Yliana Díaz")).toBeInTheDocument();
  });

  it("muestra mensaje de error cuando falla la carga de métricas", async () => {
    getAdminStats.mockRejectedValueOnce(
      Object.assign(new Error("Forbidden"), {
        response: { status: 403, data: { message: "Admin access required" } },
      }),
    );

    renderWithQuery(<AdminDashboard />);

    await waitFor(() => {
      expect(screen.getByText("Admin access required")).toBeInTheDocument();
    });
  });
});
