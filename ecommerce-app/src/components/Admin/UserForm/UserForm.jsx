import { useMemo } from "react";
import useFormReducer from "../../../hooks/useFormReducer";
import Button from "../../common/Button";
import Input from "../../common/Input";
import "./UserForm.css";

const EMPTY_FORM = {
  name: "",
  email: "",
  phone: "",
  role: "customer",
  password: "",
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function crearValidadorUsuario(isEdit) {
  return (valores) => {
    const errores = {};
    if (!valores.name.trim()) {
      errores.name = "El nombre es obligatorio";
    }
    if (!valores.email.trim() || !EMAIL_REGEX.test(valores.email.trim())) {
      errores.email = "Ingresa un correo electrónico válido";
    }
    if (valores.phone.trim() && !/^\d{10}$/.test(valores.phone.trim())) {
      errores.phone = "El teléfono debe tener exactamente 10 dígitos";
    }
    if (!isEdit) {
      if (!valores.password || valores.password.length < 8) {
        errores.password = "La contraseña debe tener al menos 8 caracteres";
      } else if (valores.password.length > 72) {
        errores.password = "La contraseña no debe superar los 72 caracteres";
      }
    }
    return errores;
  };
}

export default function UserForm({
  initialValues,
  isEdit = false,
  isSelf = false,
  submitting = false,
  onSubmit,
  onCancel,
}) {
  const mergedInitialValues = useMemo(
    () => ({
      ...EMPTY_FORM,
      ...initialValues,
    }),
    [initialValues],
  );

  const validar = useMemo(() => crearValidadorUsuario(isEdit), [isEdit]);

  const {
    valores,
    errores,
    enviando,
    onChange,
    handleSubmit,
  } = useFormReducer(mergedInitialValues, validar, {
    syncInitialValues: true,
    resetOnSuccess: !isEdit,
  });

  const buildPayload = (datos) => {
    const payload = {
      name: datos.name.trim(),
      email: datos.email.trim().toLowerCase(),
    };

    if (!isSelf) {
      payload.role = datos.role;
    }

    if (isEdit) {
      payload.phone = datos.phone.trim();
    } else {
      payload.password = datos.password;
    }

    return payload;
  };

  const enviar = async (datos) => {
    await onSubmit(buildPayload(datos));
  };

  const isBusy = submitting || enviando;

  return (
    <form className="user-admin-form" onSubmit={handleSubmit(enviar)} noValidate>
      <div className="user-admin-form-head">
        <div>
          <h2>{isEdit ? "Editar usuario" : "Registrar nuevo usuario"}</h2>
          <p className="muted">
            {isEdit
              ? "Actualiza los datos de contacto o el rol del usuario."
              : "Crea una cuenta manualmente con rol de cliente o administrador."}
          </p>
        </div>
        {onCancel && (
          <Button type="button" variant="secondary" size="sm" onClick={onCancel}>
            Cerrar
          </Button>
        )}
      </div>

      <div className="user-admin-form-grid">
        <div className="user-admin-form-field">
          <Input
            id="admin-user-name"
            name="name"
            label="Nombre completo *"
            value={valores.name}
            onChange={onChange}
            placeholder="Ej. Ana López"
          />
          {errores.name && (
            <span className="user-admin-form-error">{errores.name}</span>
          )}
        </div>

        <div className="user-admin-form-field">
          <Input
            id="admin-user-email"
            name="email"
            type="email"
            label="Correo electrónico *"
            value={valores.email}
            onChange={onChange}
            placeholder="correo@ejemplo.com"
          />
          {errores.email && (
            <span className="user-admin-form-error">{errores.email}</span>
          )}
        </div>

        {isEdit ? (
          <div className="user-admin-form-field">
            <Input
              id="admin-user-phone"
              name="phone"
              label="Teléfono (10 dígitos, opcional)"
              value={valores.phone}
              onChange={onChange}
              placeholder="5512345678"
            />
            {errores.phone && (
              <span className="user-admin-form-error">{errores.phone}</span>
            )}
          </div>
        ) : (
          <div className="user-admin-form-field">
            <Input
              id="admin-user-password"
              name="password"
              type="password"
              label="Contraseña inicial *"
              value={valores.password}
              onChange={onChange}
              placeholder="Mínimo 8 caracteres"
            />
            {errores.password && (
              <span className="user-admin-form-error">{errores.password}</span>
            )}
          </div>
        )}

        <div className="user-admin-form-field">
          <label htmlFor="admin-user-role" className="input-label">
            Rol
          </label>
          <select
            id="admin-user-role"
            name="role"
            className="input-field"
            value={valores.role}
            onChange={onChange}
            disabled={isSelf}
          >
            <option value="customer">Cliente</option>
            <option value="admin">Administrador</option>
          </select>
          {isSelf && (
            <span className="user-admin-form-hint">
              No puedes cambiar tu propio rol para evitar perder acceso al panel.
            </span>
          )}
        </div>
      </div>

      <div className="user-admin-form-actions">
        <Button type="submit" disabled={isBusy}>
          {isBusy
            ? "Guardando..."
            : isEdit
              ? "Guardar cambios"
              : "Crear usuario"}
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
