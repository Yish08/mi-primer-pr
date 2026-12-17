import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";
import Button from "../components/common/Button";
import Icon from "../components/common/Icon/Icon";
import Loading from "../components/common/Loading/Loading";
import ErrorMessage from "../components/common/ErrorMessage/ErrorMessage";
import ProductForm from "../components/Admin/ProductForm/ProductForm";
import useFetch from "../hooks/useFetch";
import { getAllCategories } from "../services/categoriesService";
import {
  createProduct,
  getProductById,
  updateProduct,
} from "../services/productsService";
import "./AdminProducts.css";

// Adapta el producto del backend a los valores del formulario
const toFormValues = (product) => ({
  name: product.name ?? "",
  description: product.description ?? "",
  price: product.price ?? "",
  stock: product.stock ?? "",
  category: product.category?._id ?? "",
  imageUrl: product.imagesUrl?.[0] ?? "",
});

// El backend responde { message } o, si falla express-validator, { errors: [{ msg }] }
const getApiError = (err, fallback) => {
  const data = err.response?.data;
  if (data?.errors?.length) return data.errors.map((e) => e.msg).join(". ");
  return data?.message || fallback;
};

export default function AdminProductForm() {
  const { productId } = useParams();
  const isEdit = Boolean(productId);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [submitError, setSubmitError] = useState(null);

  const {
    data,
    loading,
    error: loadError,
  } = useFetch(
    async () => {
      const [categoriesData, product] = await Promise.all([
        getAllCategories(),
        isEdit ? getProductById(productId) : null,
      ]);
      return {
        categories: categoriesData || [],
        initialValues: product ? toFormValues(product) : {},
      };
    },
    [isEdit, productId],
    {
      defaultErrorMessage: isEdit
        ? "No se pudo cargar el producto"
        : "No se pudieron cargar las categorías",
      preferBackendMessage: true,
    },
  );

  const categories = data?.categories || [];
  const initialValues = data?.initialValues || null;

  const saveProductMutation = useMutation({
    mutationFn: (payload) =>
      isEdit ? updateProduct(productId, payload) : createProduct(payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin", "products"] }),
        queryClient.invalidateQueries({ queryKey: ["admin", "stats"] }),
      ]);
      navigate("/admin/products");
    },
    onError: (err) => {
      setSubmitError(getApiError(err, "No se pudo guardar el producto"));
    },
  });

  const handleSubmit = async (payload) => {
    setSubmitError(null);
    try {
      await saveProductMutation.mutateAsync(payload);
    } catch {
      // Manejado en onError
    }
  };

  const submitting = saveProductMutation.isPending;

  const goBack = () => navigate("/admin/products");

  if (loading) {
    return (
      <div className="admin-page admin-page--narrow">
        <Loading message="Cargando..." />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="admin-page admin-page--narrow">
        <ErrorMessage message={loadError} />
      </div>
    );
  }

  return (
    <div className="admin-page admin-page--narrow">
      <header className="admin-header">
        <div>
          <p className="eyebrow">Panel de administración</p>
          <h1>{isEdit ? "Editar producto" : "Nuevo producto"}</h1>
        </div>
        <Button variant="secondary" onClick={goBack}>
          <Icon name="arrowLeft" size={16} />
          Volver a productos
        </Button>
      </header>

      {submitError && <ErrorMessage message={submitError} />}

      <ProductForm
        key={productId ?? "new"}
        initialValues={initialValues}
        categories={categories}
        isEdit={isEdit}
        submitting={submitting}
        onSubmit={handleSubmit}
        onCancel={goBack}
      />
    </div>
  );
}
