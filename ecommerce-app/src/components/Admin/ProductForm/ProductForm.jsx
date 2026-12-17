import { useState } from "react";
import useFormReducer from "../../../hooks/useFormReducer";
import Button from "../../common/Button";
import Input from "../../common/Input";
import ImageUpload from "../ImageUpload/ImageUpload";
import "./ProductForm.css";

const PLACEHOLDER_IMAGE = "/img/products/placeholder.svg";

const EMPTY_FORM = {
  name: "",
  description: "",
  price: "",
  stock: "",
  category: "",
  imageUrl: "",
};

// Las subcategorias se muestran como "Padre: Hija"
const categoryLabel = (category) =>
  category.parentCategory?.name
    ? `${category.parentCategory.name}: ${category.name}`
    : category.name;

function validarProducto(valores) {
  const newErrors = {};
  if (!valores.name.trim()) newErrors.name = "El nombre es obligatorio";
  if (valores.price === "" || Number(valores.price) < 0) {
    newErrors.price = "El precio debe ser un número mayor o igual a 0";
  }
  if (
    valores.stock !== "" &&
    (!Number.isInteger(Number(valores.stock)) || Number(valores.stock) < 0)
  ) {
    newErrors.stock = "El stock debe ser un entero mayor o igual a 0";
  }
  return newErrors;
}

export default function ProductForm({
  initialValues,
  categories = [],
  isEdit = false,
  submitting = false,
  onSubmit,
  onCancel,
}) {
  // Mientras la imagen se sube a Cloudinary no se puede guardar el producto
  const [uploadingImage, setUploadingImage] = useState(false);
  const {
    valores,
    errores: errors,
    enviando,
    onChange,
    handleSubmit,
    setCampo,
  } = useFormReducer({ ...EMPTY_FORM, ...initialValues }, validarProducto, {
    syncInitialValues: true,
    bloqueado: uploadingImage,
  });

  const buildPayload = (datos) => {
    const payload = {
      name: datos.name.trim(),
      description: datos.description.trim(),
      price: Number(datos.price),
      stock: datos.stock === "" ? 0 : Number(datos.stock),
    };

    // Al editar siempre se manda: null le quita la categoria al producto
    if (isEdit) payload.category = datos.category || null;
    else if (datos.category) payload.category = datos.category;

    // La URL viene de Cloudinary (ImageUpload). Al editar, quitar la imagen
    // la regresa al placeholder; al crear, el backend pone el placeholder solo.
    if (datos.imageUrl) payload.imagesUrl = [datos.imageUrl];
    else if (isEdit) payload.imagesUrl = [PLACEHOLDER_IMAGE];

    return payload;
  };

  const enviar = async (datos) => {
    await onSubmit(buildPayload(datos));
  };

  const sortedCategories = [...categories].sort((a, b) =>
    categoryLabel(a).localeCompare(categoryLabel(b), "es"),
  );

  const isBusy = submitting || enviando;

  return (
    <form className="product-form" onSubmit={handleSubmit(enviar)} noValidate>
      <div className="product-form-field product-form-full">
        <Input
          id="product-name"
          name="name"
          label="Nombre *"
          value={valores.name}
          onChange={onChange}
          placeholder="Ej. Audífonos inalámbricos"
        />
        {errors.name && <span className="product-form-error">{errors.name}</span>}
      </div>

      <div className="product-form-field product-form-full">
        <label htmlFor="product-description" className="input-label">
          Descripción
        </label>
        <textarea
          id="product-description"
          name="description"
          className="input-field product-form-textarea"
          value={valores.description}
          onChange={onChange}
          rows={4}
        />
      </div>

      <div className="product-form-field">
        <Input
          id="product-price"
          name="price"
          type="number"
          min="0"
          step="0.01"
          label="Precio *"
          value={valores.price}
          onChange={onChange}
        />
        {errors.price && (
          <span className="product-form-error">{errors.price}</span>
        )}
      </div>

      <div className="product-form-field">
        <Input
          id="product-stock"
          name="stock"
          type="number"
          min="0"
          step="1"
          label="Stock"
          value={valores.stock}
          onChange={onChange}
        />
        {errors.stock && (
          <span className="product-form-error">{errors.stock}</span>
        )}
      </div>

      <div className="product-form-field">
        <label htmlFor="product-category" className="input-label">
          Categoría
        </label>
        <select
          id="product-category"
          name="category"
          className="input-field"
          value={valores.category}
          onChange={onChange}
        >
          <option value="">Sin categoría</option>
          {sortedCategories.map((category) => (
            <option key={category._id} value={category._id}>
              {categoryLabel(category)}
            </option>
          ))}
        </select>
      </div>

      <div className="product-form-field product-form-full">
        <ImageUpload
          value={valores.imageUrl === PLACEHOLDER_IMAGE ? "" : valores.imageUrl}
          onChange={(url) => setCampo("imageUrl", url)}
          onUploadingChange={setUploadingImage}
        />
      </div>

      <div className="product-form-actions product-form-full">
        <Button type="submit" disabled={isBusy || uploadingImage}>
          {isBusy
            ? "Guardando..."
            : uploadingImage
              ? "Subiendo imagen..."
              : isEdit
                ? "Guardar Cambios"
                : "Crear Producto"}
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
