import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import CategoryForm from "../components/Admin/CategoryForm/CategoryForm";
import Badge from "../components/common/Badge/Badge";
import Button from "../components/common/Button";
import ErrorMessage from "../components/common/ErrorMessage/ErrorMessage";
import Icon from "../components/common/Icon/Icon";
import Loading from "../components/common/Loading/Loading";
import { getFetchErrorMessage } from "../hooks/useFetch";
import {
  createCategory,
  deleteCategory,
  getAllCategories,
  updateCategory,
} from "../services/categoriesService";
import "./AdminProducts.css";
import "./AdminCategories.css";

const PLACEHOLDER_IMAGE = "https://placehold.co/800x600.png";
const CATEGORIES_QUERY_KEY = ["admin", "categories"];

const getApiError = (err, fallback) => {
  const data = err.response?.data;
  if (data?.errors?.length) return data.errors.map((e) => e.msg).join(". ");
  return data?.message || fallback;
};

export default function AdminCategories() {
  const queryClient = useQueryClient();
  const formSectionRef = useRef(null);
  const [formMode, setFormMode] = useState(null); // null | "create" | "edit"
  const [editingCategory, setEditingCategory] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const {
    data: categories = [],
    isLoading: loading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: CATEGORIES_QUERY_KEY,
    queryFn: getAllCategories,
  });

  const error = queryError
    ? getFetchErrorMessage(queryError, {
        defaultErrorMessage: "No se pudieron cargar las categorías",
        preferBackendMessage: true,
      })
    : null;

  const createCategoryMutation = useMutation({
    mutationFn: (payload) => createCategory(payload),
    onSuccess: (created) => {
      queryClient.setQueryData(CATEGORIES_QUERY_KEY, (prev = []) => [
        created,
        ...prev,
      ]);
      queryClient.invalidateQueries({ queryKey: ["admin", "stats"] });
      setFormMode(null);
      setFeedback({
        type: "success",
        text: `Categoría "${created.name}" creada correctamente.`,
      });
    },
    onError: (err) => {
      setFeedback({
        type: "error",
        text: getApiError(err, "No se pudo guardar la categoría"),
      });
    },
  });

  const updateCategoryMutation = useMutation({
    mutationFn: ({ id, payload }) => updateCategory(id, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(CATEGORIES_QUERY_KEY, (prev = []) =>
        prev.map((cat) => (cat._id === updated._id ? updated : cat)),
      );
      queryClient.invalidateQueries({ queryKey: ["admin", "stats"] });
      setEditingCategory(null);
      setFormMode(null);
      setFeedback({
        type: "success",
        text: `Categoría "${updated.name}" actualizada correctamente.`,
      });
    },
    onError: (err) => {
      setFeedback({
        type: "error",
        text: getApiError(err, "No se pudo guardar la categoría"),
      });
    },
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: (category) => deleteCategory(category._id),
    onMutate: (category) => {
      setDeletingId(category._id);
      setFeedback(null);
    },
    onSuccess: (_data, category) => {
      queryClient.setQueryData(CATEGORIES_QUERY_KEY, (prev = []) =>
        prev.filter((c) => c._id !== category._id),
      );
      queryClient.invalidateQueries({ queryKey: ["admin", "stats"] });
      if (editingCategory?._id === category._id) {
        setEditingCategory(null);
        setFormMode(null);
      }
      setFeedback({
        type: "success",
        text: `Categoría "${category.name}" eliminada.`,
      });
    },
    onError: (err) => {
      setFeedback({
        type: "error",
        text: getApiError(err, "No se pudo eliminar la categoría"),
      });
    },
    onSettled: () => {
      setDeletingId(null);
    },
  });

  const filteredCategories = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return categories;
    return categories.filter((cat) => {
      const name = (cat.name || "").toLowerCase();
      const desc = (cat.description || "").toLowerCase();
      const parentName = (cat.parentCategory?.name || "").toLowerCase();
      return (
        name.includes(query) ||
        desc.includes(query) ||
        parentName.includes(query)
      );
    });
  }, [categories, searchTerm]);

  const formInitialValues = useMemo(() => {
    if (!editingCategory) return undefined;
    return {
      name: editingCategory.name ?? "",
      description: editingCategory.description ?? "",
      imageURL: editingCategory.imageURL ?? "",
      parentCategory:
        editingCategory.parentCategory?._id ??
        (typeof editingCategory.parentCategory === "string"
          ? editingCategory.parentCategory
          : ""),
    };
  }, [editingCategory]);

  const handleOpenCreate = () => {
    setEditingCategory(null);
    setFormMode((prev) => (prev === "create" ? null : "create"));
    setFeedback(null);
  };

  const handleCloseForm = () => {
    setFormMode(null);
    setEditingCategory(null);
    setFeedback(null);
  };

  const handleSubmit = async (payload) => {
    setFeedback(null);
    try {
      if (formMode === "edit" && editingCategory) {
        await updateCategoryMutation.mutateAsync({
          id: editingCategory._id,
          payload,
        });
      } else {
        await createCategoryMutation.mutateAsync(payload);
      }
    } catch {
      // Manejado en onError de la mutación
    }
  };

  const handleStartEdit = (category) => {
    setEditingCategory(category);
    setFormMode("edit");
    setFeedback(null);
    formSectionRef.current?.scrollIntoView?.({
      behavior: "smooth",
      block: "start",
    });
  };

  const handleDelete = (category) => {
    const confirmed = window.confirm(
      `¿Eliminar la categoría "${category.name}"? Esta acción no se puede deshacer.`,
    );
    if (!confirmed) return;
    deleteCategoryMutation.mutate(category);
  };

  const submitting =
    createCategoryMutation.isPending || updateCategoryMutation.isPending;

  if (loading) {
    return (
      <div className="admin-page">
        <Loading message="Cargando categorías..." />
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
    <div className="admin-page admin-categories">
      <header className="admin-header">
        <div>
          <p className="eyebrow">Panel de administración</p>
          <h1>Categorías</h1>
          <p className="admin-subtitle">
            {categories.length} categorías registradas en la tienda
          </p>
        </div>
        <div className="admin-header-actions">
          <Button variant="outline" onClick={() => refetch()}>
            <Icon name="refresh" size={16} />
            Actualizar
          </Button>
          <Button onClick={handleOpenCreate}>
            <Icon name="plus" size={16} />
            {formMode === "create"
              ? "Ocultar formulario"
              : "Agregar categoría"}
          </Button>
        </div>
      </header>

      {feedback && (
        <div
          className={`admin-feedback admin-feedback--${feedback.type}`}
          role={feedback.type === "error" ? "alert" : "status"}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            className="admin-feedback-close"
            onClick={() => setFeedback(null)}
            aria-label="Cerrar aviso"
          >
            <Icon name="x" size={16} />
          </button>
        </div>
      )}

      {formMode && (
        <section ref={formSectionRef} aria-label="Formulario de categoría">
          <CategoryForm
            key={editingCategory?._id ?? "new-category"}
            initialValues={formMode === "edit" ? formInitialValues : undefined}
            categories={categories}
            editingId={formMode === "edit" ? editingCategory?._id : null}
            submitting={submitting}
            onSubmit={handleSubmit}
            onCancel={handleCloseForm}
          />
        </section>
      )}

      <section className="admin-section-card" aria-label="Listado de categorías">
        <div className="admin-toolbar">
          <div>
            <h2>Listado de categorías</h2>
            <p className="muted">
              Mostrando {filteredCategories.length} de {categories.length}
            </p>
          </div>
          <div className="admin-search-box">
            <Icon name="search" size={16} />
            <input
              type="search"
              className="admin-search-input"
              placeholder="Buscar por nombre o descripción..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Buscar categorías"
            />
          </div>
        </div>

        {filteredCategories.length > 0 ? (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Categoría</th>
                  <th>Tipo / Padre</th>
                  <th className="admin-table-actions">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredCategories.map((category) => {
                  const isBeingEdited = editingCategory?._id === category._id;
                  return (
                    <tr
                      key={category._id}
                      className={isBeingEdited ? "is-editing-row" : ""}
                    >
                      <td data-label="Categoría">
                        <div className="category-row-main">
                          <div className="category-row-thumb">
                            <img
                              src={category.imageURL || PLACEHOLDER_IMAGE}
                              alt={category.name}
                              onError={(e) => {
                                e.currentTarget.src = PLACEHOLDER_IMAGE;
                              }}
                            />
                          </div>
                          <div className="category-row-info">
                            <span className="category-row-name">
                              {category.name}
                            </span>
                            <span className="category-row-desc">
                              {category.description}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td data-label="Tipo / Padre">
                        {category.parentCategory?.name ? (
                          <Badge
                            text={`Subcategoría de ${category.parentCategory.name}`}
                            variant="info"
                          />
                        ) : (
                          <Badge text="Principal" variant="success" />
                        )}
                      </td>
                      <td className="admin-table-actions">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleStartEdit(category)}
                        >
                          {isBeingEdited ? "Editando" : "Editar"}
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => handleDelete(category)}
                          disabled={deletingId === category._id}
                        >
                          {deletingId === category._id
                            ? "Eliminando..."
                            : "Eliminar"}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="admin-empty">
            {categories.length
              ? "No hay categorías que coincidan con tu búsqueda."
              : "Todavía no hay categorías registradas."}
          </p>
        )}
      </section>
    </div>
  );
}
