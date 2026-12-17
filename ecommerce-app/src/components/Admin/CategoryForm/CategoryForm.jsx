import { useMemo } from "react";
import useFormReducer from "../../../hooks/useFormReducer";
import Button from "../../common/Button";
import Input from "../../common/Input";
import "./CategoryForm.css";

const DEFAULT_CATEGORY_IMAGE = "https://placehold.co/800x600.png";

const EMPTY_FORM = {
  name: "",
  description: "",
  imageURL: "",
  parentCategory: "",
};

function validarCategoria(valores) {
  const errores = {};
  if (!valores.name.trim()) {
    errores.name = "El nombre de la categoría es obligatorio";
  }
  if (!valores.description.trim()) {
    errores.description = "La descripción es obligatoria";
  }
  return errores;
}

export default function CategoryForm({
  initialValues,
  categories = [],
  editingId = null,
  submitting = false,
  onSubmit,
  onCancel,
}) {
  const isEdit = Boolean(editingId);

  const mergedInitialValues = useMemo(
    () => ({
      ...EMPTY_FORM,
      ...initialValues,
    }),
    [initialValues],
  );

  const {
    valores,
    errores,
    enviando,
    onChange,
    handleSubmit,
  } = useFormReducer(mergedInitialValues, validarCategoria, {
    syncInitialValues: true,
    resetOnSuccess: !isEdit,
  });

  // Excluimos la propia categoría al editar para evitar auto-referencias
  const parentOptions = useMemo(
    () =>
      categories
        .filter((cat) => String(cat._id) !== String(editingId))
        .sort((a, b) => a.name.localeCompare(b.name, "es")),
    [categories, editingId],
  );

  const buildPayload = (datos) => {
    const payload = {
      name: datos.name.trim(),
      description: datos.description.trim(),
    };

    const trimmedImage = datos.imageURL.trim();
    if (trimmedImage) {
      payload.imageURL = trimmedImage;
    } else if (isEdit) {
      payload.imageURL = DEFAULT_CATEGORY_IMAGE;
    }

    // Se omite si está vacío para pasar isMongoId opcional y guardar null en BD
    if (datos.parentCategory) {
      payload.parentCategory = datos.parentCategory;
    }

    return payload;
  };

  const enviar = async (datos) => {
    await onSubmit(buildPayload(datos));
  };

  const isBusy = submitting || enviando;

  return (
    <form className="category-form" onSubmit={handleSubmit(enviar)} noValidate>
      <div className="category-form-head">
        <div>
          <h2>{isEdit ? "Editar categoría" : "Nueva categoría"}</h2>
          <p className="muted">
            {isEdit
              ? "Actualiza los datos de la categoría seleccionada."
              : "Agrega una nueva categoría o subcategoría al catálogo."}
          </p>
        </div>
        {onCancel && (
          <Button type="button" variant="secondary" size="sm" onClick={onCancel}>
            {isEdit ? "Cancelar edición" : "Cerrar"}
          </Button>
        )}
      </div>

      <div className="category-form-grid">
        <div className="category-form-field">
          <Input
            id="category-name"
            name="name"
            label="Nombre *"
            value={valores.name}
            onChange={onChange}
            placeholder="Ej. Electrónica"
          />
          {errores.name && (
            <span className="category-form-error">{errores.name}</span>
          )}
        </div>

        <div className="category-form-field">
          <label htmlFor="category-parent" className="input-label">
            Categoría padre (opcional)
          </label>
          <select
            id="category-parent"
            name="parentCategory"
            className="input-field"
            value={valores.parentCategory}
            onChange={onChange}
          >
            <option value="">Ninguna (categoría principal)</option>
            {parentOptions.map((cat) => (
              <option key={cat._id} value={cat._id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="category-form-field category-form-full">
          <label htmlFor="category-description" className="input-label">
            Descripción *
          </label>
          <textarea
            id="category-description"
            name="description"
            className="input-field category-form-textarea"
            value={valores.description}
            onChange={onChange}
            rows={3}
            placeholder="Describe brevemente qué productos pertenecen a esta categoría"
          />
          {errores.description && (
            <span className="category-form-error">{errores.description}</span>
          )}
        </div>

        <div className="category-form-field category-form-full">
          <Input
            id="category-image"
            name="imageURL"
            label="URL de imagen (opcional)"
            value={valores.imageURL}
            onChange={onChange}
            placeholder="https://placehold.co/800x600.png"
          />
        </div>
      </div>

      <div className="category-form-actions">
        <Button type="submit" disabled={isBusy}>
          {isBusy
            ? "Guardando..."
            : isEdit
              ? "Guardar cambios"
              : "Crear categoría"}
        </Button>
        {onCancel && (
          <Button
            type="button"
            variant="secondary"
            onClick={onCancel}
            disabled={isBusy}
          >
            Cancelar
          </Button>
        )}
      </div>
    </form>
  );
}
