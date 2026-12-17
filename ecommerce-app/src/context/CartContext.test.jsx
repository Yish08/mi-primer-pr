import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CART_ACTIONS, CartProvider, cartReducer, useCart } from "./CartContext";

jest.mock("../services/cartService", () => ({
  getCart: jest.fn(),
  replaceCart: jest.fn(),
}));

jest.mock("../services/productsService", () => ({
  getProductById: jest.fn(),
}));

jest.mock("../utils/auth", () => ({
  getCurrentUser: () => null,
}));

const SAMPLE_PRODUCT = {
  _id: "p1",
  name: "Teclado Mecánico",
  price: 1200,
  stock: 2,
};

function CartConsumerDemo() {
  const {
    cartItems,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    getTotalItems,
    getTotalPrice,
  } = useCart();

  return (
    <div>
      <span data-testid="total-items">{getTotalItems()}</span>
      <span data-testid="total-price">{getTotalPrice()}</span>
      <span data-testid="item-count">{cartItems.length}</span>
      <button onClick={() => addToCart(SAMPLE_PRODUCT, 1)}>Agregar</button>
      <button onClick={() => updateQuantity("p1", 5)}>Subir a 5</button>
      <button onClick={() => removeFromCart("p1")}>Eliminar</button>
      <button onClick={() => clearCart()}>Vaciar</button>
    </div>
  );
}

describe("CartContext con useReducer y acciones tipadas", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("aplica acciones tipadas en cartReducer respetando el stock disponible", () => {
    const initial = {
      cartItems: [],
      cartId: null,
      initialized: false,
      stockNotices: [],
    };

    const added = cartReducer(initial, {
      type: CART_ACTIONS.ADD_ITEM,
      payload: { product: SAMPLE_PRODUCT, quantity: 1 },
    });
    expect(added.cartItems).toHaveLength(1);
    expect(added.cartItems[0].quantity).toBe(1);

    const capped = cartReducer(added, {
      type: CART_ACTIONS.UPDATE_QUANTITY,
      payload: { productId: "p1", quantity: 10 },
    });
    expect(capped.cartItems[0].quantity).toBe(2);

    const cleared = cartReducer(capped, { type: CART_ACTIONS.CLEAR_CART });
    expect(cleared.cartItems).toHaveLength(0);
  });

  it("permite agregar, actualizar cantidad con tope de stock, eliminar y vaciar vía CartProvider", async () => {
    const user = userEvent.setup();
    render(
      <CartProvider>
        <CartConsumerDemo />
      </CartProvider>,
    );

    await user.click(screen.getByRole("button", { name: "Agregar" }));
    expect(screen.getByTestId("total-items")).toHaveTextContent("1");
    expect(screen.getByTestId("total-price")).toHaveTextContent("1200");

    // Intenta subir a 5 pero el stock es 2
    await user.click(screen.getByRole("button", { name: "Subir a 5" }));
    expect(screen.getByTestId("total-items")).toHaveTextContent("2");
    expect(screen.getByTestId("total-price")).toHaveTextContent("2400");

    await user.click(screen.getByRole("button", { name: "Eliminar" }));
    expect(screen.getByTestId("item-count")).toHaveTextContent("0");
  });
});
