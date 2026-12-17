import { render, screen } from "@testing-library/react";
import AdminNavbar from "./AdminNavbar";

let mockPathname = "/admin";

jest.mock(
  "react-router-dom",
  () => ({
    NavLink: ({ to, children, className, end, ...rest }) => (
      <a href={to} className={className} {...rest}>
        {children}
      </a>
    ),
    useLocation: () => ({ pathname: mockPathname }),
  }),
  { virtual: true },
);

describe("AdminNavbar", () => {
  it("muestra las 4 secciones en la barra superior y marca Dashboard como activo en /admin", () => {
    mockPathname = "/admin";
    render(<AdminNavbar />);

    const dashboardLink = screen.getByRole("link", { name: /Dashboard/i });
    const productsLink = screen.getByRole("link", { name: /Productos/i });
    const categoriesLink = screen.getByRole("link", { name: /Categorías/i });
    const usersLink = screen.getByRole("link", { name: /Usuarios/i });

    expect(dashboardLink).toHaveAttribute("aria-current", "page");
    expect(dashboardLink).toHaveClass("is-active");
    expect(productsLink).not.toHaveAttribute("aria-current");
    expect(categoriesLink).not.toHaveAttribute("aria-current");
    expect(usersLink).not.toHaveAttribute("aria-current");
    expect(
      screen.getByRole("link", { name: /Volver a la tienda/i }),
    ).toHaveAttribute("href", "/");
  });

  it("mantiene marcada la sección Productos cuando se está en /admin/products/new", () => {
    mockPathname = "/admin/products/new";
    render(<AdminNavbar />);

    expect(screen.getByRole("link", { name: /Productos/i })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(
      screen.getByRole("link", { name: /Dashboard/i }),
    ).not.toHaveAttribute("aria-current");
  });

  it("marca Categorías en /admin/categories y Usuarios en /admin/users", () => {
    mockPathname = "/admin/categories";
    const { rerender } = render(<AdminNavbar />);
    expect(screen.getByRole("link", { name: /Categorías/i })).toHaveAttribute(
      "aria-current",
      "page",
    );

    mockPathname = "/admin/users";
    rerender(<AdminNavbar />);
    expect(screen.getByRole("link", { name: /Usuarios/i })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("renderiza la versión móvil responsiva con la sección activa marcada", () => {
    mockPathname = "/admin/categories";
    render(<AdminNavbar isMobile={true} onLinkClick={jest.fn()} />);

    const categoriesLink = screen.getByRole("link", { name: /Categorías/i });
    expect(categoriesLink).toHaveAttribute("aria-current", "page");
    expect(categoriesLink).toHaveClass("is-active");
    expect(
      screen.getByRole("link", { name: /Volver a la tienda/i }),
    ).toBeInTheDocument();
  });
});
