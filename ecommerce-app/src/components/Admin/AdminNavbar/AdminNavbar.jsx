import { NavLink, useLocation } from "react-router-dom";
import Icon from "../../common/Icon/Icon";
import "./AdminNavbar.css";

export const ADMIN_NAV_ITEMS = [
  {
    id: "dashboard",
    label: "Dashboard",
    to: "/admin",
    icon: "grid",
    match: (pathname) => pathname === "/admin" || pathname === "/admin/dashboard",
  },
  {
    id: "products",
    label: "Productos",
    to: "/admin/products",
    icon: "package",
    match: (pathname) => pathname.startsWith("/admin/products"),
  },
  {
    id: "categories",
    label: "Categorías",
    to: "/admin/categories",
    icon: "tag",
    match: (pathname) => pathname.startsWith("/admin/categories"),
  },
  {
    id: "users",
    label: "Usuarios",
    to: "/admin/users",
    icon: "user",
    match: (pathname) => pathname.startsWith("/admin/users"),
  },
];

export default function AdminNavbar({ isMobile = false, onLinkClick }) {
  const { pathname } = useLocation();

  if (isMobile) {
    return (
      <div className="mobile-navigation admin-mobile-navigation">
        {ADMIN_NAV_ITEMS.map((item) => {
          const isActive = item.match(pathname);
          return (
            <NavLink
              key={item.id}
              to={item.to}
              end={item.id === "dashboard"}
              onClick={onLinkClick}
              className={`mobile-nav-link admin-mobile-link${
                isActive ? " is-active" : ""
              }`}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon name={item.icon} size={18} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
        <NavLink
          to="/"
          onClick={onLinkClick}
          className="mobile-nav-link admin-mobile-back"
        >
          <Icon name="arrowLeft" size={18} />
          <span>Volver a la tienda</span>
        </NavLink>
      </div>
    );
  }

  return (
    <div className="navigation admin-topbar">
      <div className="container">
        <div className="admin-topbar-content">
          <div className="admin-topbar-brand" aria-hidden="true">
            <span className="admin-topbar-badge">
              <Icon name="shield" size={15} />
            </span>
            <span className="admin-topbar-title">Panel Admin</span>
          </div>

          <nav
            className="admin-topbar-nav"
            aria-label="Menú de administración"
          >
            {ADMIN_NAV_ITEMS.map((item) => {
              const isActive = item.match(pathname);
              return (
                <NavLink
                  key={item.id}
                  to={item.to}
                  end={item.id === "dashboard"}
                  className={`admin-topbar-link${isActive ? " is-active" : ""}`}
                  aria-current={isActive ? "page" : undefined}
                >
                  <Icon name={item.icon} size={16} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <NavLink
            to="/"
            className="admin-topbar-store-link"
            aria-label="Volver a la tienda"
            title="Volver a la tienda"
          >
            <Icon name="arrowLeft" size={15} />
            <span>Tienda</span>
          </NavLink>
        </div>
      </div>
    </div>
  );
}
