import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useWishlist } from "../../context/WishlistContext";
import { isAuthenticated } from "../../utils/auth";
import AddToCartButton from "../common/AddToCartButton/AddToCartButton";
import Badge from "../common/Badge";
import Icon from "../common/Icon/Icon";
import "./ProductCard.css";

export default function ProductCard({
  product,
  orientation = "vertical",
  className = "",
}) {
  const { isInWishlist, toggleWishlist } = useWishlist();
  const [authenticated, setAuthenticated] = useState(() => isAuthenticated());
  // La foto que el carrito animado se lleva al Header
  const imageRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const syncAuth = () => setAuthenticated(isAuthenticated());
    window.addEventListener("storage", syncAuth);
    syncAuth();
    return () => window.removeEventListener("storage", syncAuth);
  }, []);
  if (!product) {
    return (
      <div
        className="product-card"
        style={{ padding: "24px", textAlign: "center" }}
      >
        <p className="muted">Producto no disponible</p>
      </div>
    );
  }

  const { _id, name, price, stock, imagesUrl, description, discount } = product;

  const currentStock = typeof stock === "number" ? stock : 0;
  const stockBadge =
    currentStock <= 0
      ? { text: "Agotado", variant: "error" }
      : currentStock <= 5
        ? { text: `¡${currentStock === 1 ? "Queda" : "Quedan"} ${currentStock}!`, variant: "warning" }
        : { text: "En stock", variant: "success" };

  const hasDiscount = Boolean(discount && Number(discount) > 0);
  const productLink = _id ? `/product/${_id}` : "#";
  const cardClass = `product-card product-card--${orientation} ${className}`.trim();

  const isFavorite = Boolean(_id && isInWishlist(_id));
  const favoriteLabel = isFavorite ? "Quitar de favoritos" : "Agregar a favoritos";

  const handleToggleWishlist = (e) => {
    e?.stopPropagation();
    if (!isAuthenticated()) {
      navigate("/login");
      return;
    }
    toggleWishlist(product);
  };

  return (
    <div className={cardClass} data-testid="product-card">
      <button
        type="button"
        className={`product-card-wishlist${isFavorite ? " is-active" : ""}`}
        onClick={handleToggleWishlist}
        aria-pressed={isFavorite}
        aria-label={favoriteLabel}
        title={favoriteLabel}
      >
        <Icon name="heart" size={20} />
      </button>
      <Link to={productLink} className="product-card-image-link">
        <img
          ref={imageRef}
          src={imagesUrl?.[0] || "/img/products/placeholder.svg"}
          alt={name || "Producto"}
          className="product-card-image"
          onError={(event) => {
            event.target.onerror = null;
            event.target.src = "/img/products/placeholder.svg";
          }}
        />
      </Link>
      <div className="product-card-content">
        <h3 className="product-card-title">
          <Link
            to={productLink}
            style={{ color: "inherit", textDecoration: "none" }}
          >
            {name}
          </Link>
        </h3>
        {description && (
          <p
            className="muted"
            style={{ fontSize: "13px", marginBottom: "8px" }}
          >
            {description.length > 60
              ? `${description.substring(0, 60)}...`
              : description}
          </p>
        )}
        <div className="product-card-price">${price}</div>
      </div>
      <div className="product-card-actions">
        <div style={{ display: "flex", gap: "8px" }}>
          <Badge text={stockBadge.text} variant={stockBadge.variant} />
          {hasDiscount && (
            <Badge text={`-${discount}%`} variant="warning" />
          )}
        </div>
        {authenticated && currentStock > 0 ? (
          <AddToCartButton product={product} imageRef={imageRef} size="sm" />
        ) : !authenticated && currentStock > 0 ? (
          <Link to="/login" className="product-card-login-link">
            Inicia sesión para comprar
          </Link>
        ) : null}
      </div>
    </div>
  );
}
