import { render, screen } from "@testing-library/react";
import ProductCard from "./ProductCard";

jest.mock(
  "react-router-dom",
  () => ({
    Link: ({ children, to, ...rest }) => (
      <a href={to} {...rest}>
        {children}
      </a>
    ),
    useNavigate: () => jest.fn(),
  }),
  { virtual: true },
);

jest.mock("../../context/WishlistContext", () => ({
  useWishlist: () => ({
    isInWishlist: () => false,
    toggleWishlist: jest.fn(),
  }),
}));

jest.mock("../../context/CartContext", () => ({
  useCart: () => ({
    addToCart: jest.fn(),
    getQuantityInCart: () => 0,
  }),
}));

const IN_STOCK_PRODUCT = {
  _id: "p1",
  name: "Audífonos Pro",
  description: "Sonido Hi-Fi",
  price: 1500,
  stock: 8,
  imagesUrl: ["/img/products/placeholder.svg"],
};

describe("ProductCard", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("muestra el botón 'Agregar al carrito' solo cuando el usuario está autenticado y stock > 0", () => {
    localStorage.setItem("authToken", "fake-jwt-token");
    render(<ProductCard product={IN_STOCK_PRODUCT} />);

    expect(screen.getByTestId("add-to-cart-btn")).toBeInTheDocument();
  });

  it("oculta el botón 'Agregar al carrito' si el usuario NO está autenticado", () => {
    render(<ProductCard product={IN_STOCK_PRODUCT} />);

    expect(screen.queryByTestId("add-to-cart-btn")).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Inicia sesión para comprar/i }),
    ).toHaveAttribute("href", "/login");
  });

  it("oculta el botón 'Agregar al carrito' si stock es 0 aunque esté autenticado", () => {
    localStorage.setItem("authToken", "fake-jwt-token");
    render(<ProductCard product={{ ...IN_STOCK_PRODUCT, stock: 0 }} />);

    expect(screen.queryByTestId("add-to-cart-btn")).not.toBeInTheDocument();
    expect(screen.getByText("Agotado")).toBeInTheDocument();
  });
});
