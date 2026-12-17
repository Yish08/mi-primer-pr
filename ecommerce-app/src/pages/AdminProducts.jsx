import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import Button from "../components/common/Button";
import Icon from "../components/common/Icon/Icon";
import Loading from "../components/common/Loading/Loading";
import ErrorMessage from "../components/common/ErrorMessage/ErrorMessage";
import ProductTable from "../components/Admin/ProductTable/ProductTable";
import { getFetchErrorMessage } from "../hooks/useFetch";
import { deleteProduct, getAllProducts } from "../services/productsService";
import "./AdminProducts.css";
import "./AdminCategories.css";

const PRODUCTS_QUERY_KEY = ["admin", "products"];

export default function AdminProducts() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [deletingId, setDeletingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  const {
    data: products = [],
    isLoading: loading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: PRODUCTS_QUERY_KEY,
    queryFn: getAllProducts,
  });

  const error = queryError
    ? getFetchErrorMessage(queryError, {
        defaultErrorMessage: "No se pudieron cargar los productos",
        preferBackendMessage: true,
      })
    : null;

  const deleteProductMutation = useMutation({
    mutationFn: (product) => deleteProduct(product._id),
    onMutate: (product) => {
      setDeletingId(product._id);
    },
    onSuccess: (_data, product) => {
      queryClient.setQueryData(PRODUCTS_QUERY_KEY, (prev = []) =>
        prev.filter((p) => p._id !== product._id),
      );
      queryClient.invalidateQueries({ queryKey: ["admin", "stats"] });
    },
    onError: (err) => {
      alert(err.response?.data?.message || "No se pudo eliminar el producto");
    },
    onSettled: () => {
      setDeletingId(null);
    },
  });

  const filteredProducts = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return products;
    return products.filter((product) => {
      const name = (product.name || "").toLowerCase();
      const desc = (product.description || "").toLowerCase();
      const category = (product.category?.name || "").toLowerCase();
      return (
        name.includes(query) ||
        desc.includes(query) ||
        category.includes(query)
      );
    });
  }, [products, searchTerm]);

  const handleEdit = (id) => navigate(`/admin/products/${id}/edit`);

  const handleDelete = (product) => {
    const confirmed = window.confirm(
      `¿Eliminar "${product.name}"? Esta acción no se puede deshacer.`,
    );
    if (!confirmed) return;
    deleteProductMutation.mutate(product);
  };

  if (loading) {
    return (
      <div className="admin-page">
        <Loading message="Cargando productos..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="admin-page">
        <ErrorMessage message={error}>
          <Button variant="outline" onClick={() => refetch()}>
            Reintentar
          </Button>
        </ErrorMessage>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <header className="admin-header">
        <div>
          <p className="eyebrow">Panel de administración</p>
          <h1>Productos</h1>
          <p className="admin-subtitle">
            {products.length} productos en catálogo
          </p>
        </div>
        <div className="admin-header-actions">
          <Button variant="outline" onClick={() => refetch()}>
            <Icon name="refresh" size={16} />
            Actualizar
          </Button>
          <Button onClick={() => navigate("/admin/products/new")}>
            <Icon name="plus" size={16} />
            Crear producto
          </Button>
        </div>
      </header>

      {products.length > 0 && (
        <div className="admin-toolbar">
          <p className="muted">
            Mostrando {filteredProducts.length} de {products.length} productos
          </p>
          <div className="admin-search-box">
            <Icon name="search" size={16} />
            <input
              type="search"
              className="admin-search-input"
              placeholder="Buscar producto o categoría..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Buscar productos"
            />
          </div>
        </div>
      )}

      {filteredProducts.length ? (
        <ProductTable
          products={filteredProducts}
          onEdit={handleEdit}
          onDelete={handleDelete}
          deletingId={deletingId}
        />
      ) : (
        <p className="admin-empty">
          {products.length
            ? "No hay productos que coincidan con tu búsqueda."
            : "Todavía no hay productos."}
        </p>
      )}
    </div>
  );
}
