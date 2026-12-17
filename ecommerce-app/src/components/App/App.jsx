import { Suspense, lazy } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { CartProvider } from "../../context/CartContext";
import { WishlistProvider } from "../../context/WishlistContext";
import Layout from "../../layout/Layout";
import AdminLayout from "../Admin/AdminLayout/AdminLayout";
import Loading from "../common/Loading/Loading";
import CategoryPage from "../../pages/CategoryPage";
import GuestOnly from "../../pages/GuestOnly";
import Home from "../../pages/Home";
import Login from "../../pages/Login";
import Product from "../../pages/Product";
import ProtectedRoute from "../../pages/ProtectedRoute";
import Register from "../../pages/Register";
import SearchResults from "../../pages/SearchResults";

// Code splitting con React.lazy para rutas secundarias, protegidas y panel admin
const AdminCategories = lazy(() => import("../../pages/AdminCategories"));
const AdminDashboard = lazy(() => import("../../pages/AdminDashboard"));
const AdminProductForm = lazy(() => import("../../pages/AdminProductForm"));
const AdminProducts = lazy(() => import("../../pages/AdminProducts"));
const AdminUsers = lazy(() => import("../../pages/AdminUsers"));
const Cart = lazy(() => import("../../pages/Cart"));
const Checkout = lazy(() => import("../../pages/Checkout"));
const OrderConfirmation = lazy(() => import("../../pages/OrderConfirmation"));
const Orders = lazy(() => import("../../pages/Orders"));
const Profile = lazy(() => import("../../pages/Profile"));
const Settings = lazy(() => import("../../pages/Settings"));
const WishList = lazy(() => import("../../pages/WishList"));

function App() {
  return (
    <CartProvider>
      <WishlistProvider>
        <BrowserRouter>
          <Layout>
            <Suspense
              fallback={
                <div style={{ padding: "48px 16px" }}>
                  <Loading message="Cargando página..." />
                </div>
              }
            >
              <Routes>
                <Route path="/" element={<Home />} />
                <Route
                  path="/login"
                  element={
                    <GuestOnly>
                      <Login />
                    </GuestOnly>
                  }
                />
                <Route
                  path="/register"
                  element={
                    <GuestOnly>
                      <Register />
                    </GuestOnly>
                  }
                />
                <Route path="/search" element={<SearchResults />} />
                <Route path="/product/:productId" element={<Product />} />
                <Route path="/category/:categoryId" element={<CategoryPage />} />
                <Route
                  path="/cart"
                  element={
                    <ProtectedRoute>
                      <Cart />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute
                      allowedRoles={["admin", "customer", "cliente"]}
                    >
                      <Profile />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/checkout"
                  element={
                    <ProtectedRoute>
                      <Checkout />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/wishlist"
                  element={
                    <ProtectedRoute>
                      <WishList />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/orders"
                  element={
                    <ProtectedRoute>
                      <Orders />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/order-confirmation"
                  element={
                    <ProtectedRoute>
                      <OrderConfirmation />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/settings"
                  element={
                    <ProtectedRoute>
                      <Settings />
                    </ProtectedRoute>
                  }
                />
                {/* Un solo guard protege todas las rutas /admin/* con menú compartido */}
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute allowedRoles={["admin"]}>
                      <AdminLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<AdminDashboard />} />
                  <Route path="dashboard" element={<AdminDashboard />} />
                  <Route path="products" element={<AdminProducts />} />
                  <Route path="products/new" element={<AdminProductForm />} />
                  <Route
                    path="products/:productId/edit"
                    element={<AdminProductForm />}
                  />
                  <Route path="categories" element={<AdminCategories />} />
                  <Route path="users" element={<AdminUsers />} />
                </Route>
                <Route path="*" element={<div>Ruta no encontrada</div>} />
              </Routes>
            </Suspense>
          </Layout>
        </BrowserRouter>
      </WishlistProvider>
    </CartProvider>
  );
}

export default App;
