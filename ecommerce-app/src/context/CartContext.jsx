import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useRef,
} from "react";
import { getCart, replaceCart } from "../services/cartService";
import { getProductById } from "../services/productsService";
import { getCurrentUser } from "../utils/auth";

const CartContext = createContext();

export const CART_ACTIONS = {
  LOAD_SERVER_CART: "cart/LOAD_SERVER_CART",
  SET_INITIALIZED: "cart/SET_INITIALIZED",
  ADD_ITEM: "cart/ADD_ITEM",
  REMOVE_ITEM: "cart/REMOVE_ITEM",
  UPDATE_QUANTITY: "cart/UPDATE_QUANTITY",
  CLEAR_CART: "cart/CLEAR_CART",
  APPLY_STOCK_SYNC: "cart/APPLY_STOCK_SYNC",
  DISMISS_STOCK_NOTICES: "cart/DISMISS_STOCK_NOTICES",
};

// Tope de unidades que se pueden tener de un producto: su stock.
// Si un producto viejo no trae stock, no se limita (syncStock lo corrige).
const maxQuantity = (product) =>
  Number.isFinite(product?.stock) ? Math.max(0, product.stock) : Infinity;

function mergeCarts(localCart, serverCart) {
  const merged = [...serverCart];

  localCart.forEach((localItem) => {
    const i = merged.findIndex((item) => item._id === localItem._id);
    if (i >= 0) {
      // El producto del servidor trae el stock actual: nunca pasar de ahí
      merged[i] = {
        ...merged[i],
        quantity: Math.min(
          Math.max(merged[i].quantity, localItem.quantity),
          maxQuantity(merged[i]),
        ),
      };
    } else {
      merged.push(localItem);
    }
  });

  return merged;
}

function getInitialCartState() {
  let cartItems = [];
  try {
    const savedCart = localStorage.getItem("cart");
    cartItems = savedCart ? JSON.parse(savedCart) : [];
  } catch {
    cartItems = [];
  }
  return {
    cartItems,
    cartId: null,
    initialized: false,
    stockNotices: [],
  };
}

export function cartReducer(state, action) {
  switch (action.type) {
    case CART_ACTIONS.LOAD_SERVER_CART: {
      const { cartId, items = [] } = action.payload;
      const nextItems =
        items.length > 0 ? mergeCarts(state.cartItems, items) : state.cartItems;
      return {
        ...state,
        cartId,
        cartItems: nextItems,
      };
    }
    case CART_ACTIONS.SET_INITIALIZED:
      return {
        ...state,
        initialized: true,
      };
    case CART_ACTIONS.ADD_ITEM: {
      const { product, quantity = 1 } = action.payload;
      const max = maxQuantity(product);
      const existingItem = state.cartItems.find(
        (item) => item._id === product._id,
      );

      if (existingItem) {
        const nextQty = Math.min(existingItem.quantity + quantity, max);
        if (nextQty === existingItem.quantity) return state;
        return {
          ...state,
          cartItems: state.cartItems.map((item) =>
            item._id === product._id
              ? { ...item, ...product, quantity: nextQty }
              : item,
          ),
        };
      }

      const initialQty = Math.min(quantity, max);
      if (initialQty <= 0) return state;
      return {
        ...state,
        cartItems: [...state.cartItems, { ...product, quantity: initialQty }],
      };
    }
    case CART_ACTIONS.REMOVE_ITEM:
      return {
        ...state,
        cartItems: state.cartItems.filter(
          (item) => item._id !== action.payload.productId,
        ),
      };
    case CART_ACTIONS.UPDATE_QUANTITY: {
      const { productId, quantity } = action.payload;
      if (quantity <= 0) {
        return {
          ...state,
          cartItems: state.cartItems.filter((item) => item._id !== productId),
        };
      }
      return {
        ...state,
        cartItems: state.cartItems.map((item) =>
          item._id === productId
            ? { ...item, quantity: Math.min(quantity, maxQuantity(item)) }
            : item,
        ),
      };
    }
    case CART_ACTIONS.CLEAR_CART:
      return {
        ...state,
        cartItems: [],
      };
    case CART_ACTIONS.APPLY_STOCK_SYNC: {
      const { fresh, notices } = action.payload;
      let changed = false;
      const nextItems = state.cartItems.flatMap((item) => {
        if (!fresh.has(item._id)) return [item];
        const product = fresh.get(item._id);
        const max = product ? maxQuantity(product) : 0;
        if (max === 0) {
          changed = true;
          return [];
        }
        const quantity = Math.min(item.quantity, max);
        if (
          quantity !== item.quantity ||
          product.stock !== item.stock ||
          product.price !== item.price
        ) {
          changed = true;
        }
        return [{ ...item, ...product, quantity }];
      });

      return {
        ...state,
        cartItems: changed ? nextItems : state.cartItems,
        stockNotices: notices,
      };
    }
    case CART_ACTIONS.DISMISS_STOCK_NOTICES:
      return {
        ...state,
        stockNotices: [],
      };
    default:
      return state;
  }
}

export function CartProvider({ children }) {
  const [state, dispatch] = useReducer(
    cartReducer,
    undefined,
    getInitialCartState,
  );
  const { cartItems, cartId, initialized, stockNotices } = state;

  // Copia del carrito para leerlo dentro de funciones async sin closures viejos
  const cartItemsRef = useRef(cartItems);
  useEffect(() => {
    cartItemsRef.current = cartItems;
  }, [cartItems]);

  useEffect(() => {
    const user = getCurrentUser();
    if (!user) return;

    getCart(user.userId)
      .then((serverCart) => {
        dispatch({
          type: CART_ACTIONS.LOAD_SERVER_CART,
          payload: {
            cartId: serverCart.cartId,
            items: serverCart.items || [],
          },
        });
      })
      .catch(() => {
        // Si falla la carga inicial, se mantiene el carrito local
      })
      .finally(() => {
        dispatch({ type: CART_ACTIONS.SET_INITIALIZED });
      });
  }, []);

  // Actualizar localStorage y servidor cuando cambie el carrito, el cartId o la inicializacion
  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(cartItems));

    const user = getCurrentUser();
    if (user && initialized && cartId) {
      replaceCart(cartId, user.userId, cartItems).catch(() => {});
    }
  }, [cartItems, initialized, cartId]);

  const removeFromCart = useCallback((productId) => {
    dispatch({
      type: CART_ACTIONS.REMOVE_ITEM,
      payload: { productId },
    });
  }, []);

  const updateQuantity = useCallback((productId, newQuantity) => {
    dispatch({
      type: CART_ACTIONS.UPDATE_QUANTITY,
      payload: { productId, quantity: newQuantity },
    });
  }, []);

  // Nunca deja pasar del stock. Devuelve cuantas unidades se agregaron de verdad
  // (0 si ya estaban todas las disponibles en el carrito).
  const addToCart = useCallback((product, quantity = 1) => {
    const max = maxQuantity(product);
    const current =
      cartItemsRef.current.find((item) => item._id === product._id)?.quantity ??
      0;
    const added = Math.max(0, Math.min(quantity, max - current));
    if (added === 0) return 0;

    dispatch({
      type: CART_ACTIONS.ADD_ITEM,
      payload: { product, quantity },
    });
    return added;
  }, []);

  // Consulta el stock real de cada producto del carrito y ajusta las cantidades:
  // otra persona pudo comprar mientras tanto. Asi el checkout no falla por stock.
  const syncStock = useCallback(async () => {
    const items = cartItemsRef.current;
    if (items.length === 0) return [];

    const results = await Promise.allSettled(
      items.map((item) => getProductById(item._id)),
    );

    const fresh = new Map();
    results.forEach((result, i) => {
      if (result.status === "fulfilled") {
        fresh.set(items[i]._id, result.value);
      } else if (result.reason?.response?.status === 404) {
        fresh.set(items[i]._id, null);
      }
    });

    const notices = [];
    items.forEach((item) => {
      if (!fresh.has(item._id)) return;
      const product = fresh.get(item._id);
      if (!product) {
        notices.push(
          `"${item.name}" ya no está disponible y lo quitamos de tu carrito.`,
        );
      } else if (maxQuantity(product) === 0) {
        notices.push(`"${product.name}" se agotó y lo quitamos de tu carrito.`);
      } else if (item.quantity > maxQuantity(product)) {
        const quedan = product.stock === 1 ? "queda" : "quedan";
        notices.push(
          `Solo ${quedan} ${product.stock} de "${product.name}", ajustamos la cantidad.`,
        );
      }
    });

    dispatch({
      type: CART_ACTIONS.APPLY_STOCK_SYNC,
      payload: { fresh, notices },
    });
    return notices;
  }, []);

  const dismissStockNotices = useCallback(() => {
    dispatch({ type: CART_ACTIONS.DISMISS_STOCK_NOTICES });
  }, []);

  const clearCart = useCallback(() => {
    dispatch({ type: CART_ACTIONS.CLEAR_CART });
  }, []);

  const getQuantityInCart = useCallback(
    (productId) =>
      cartItems.find((item) => item._id === productId)?.quantity ?? 0,
    [cartItems],
  );

  const getTotalItems = useCallback(
    () => cartItems.reduce((total, item) => total + item.quantity, 0),
    [cartItems],
  );

  const getTotalPrice = useCallback(
    () =>
      cartItems.reduce((total, item) => total + item.price * item.quantity, 0),
    [cartItems],
  );

  const value = {
    cartItems,
    total: getTotalPrice(),
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    getQuantityInCart,
    getTotalItems,
    getTotalPrice,
    syncStock,
    stockNotices,
    dismissStockNotices,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context)
    throw new Error("useCart debe ser usado dentro de CartProvider");
  return context;
}
