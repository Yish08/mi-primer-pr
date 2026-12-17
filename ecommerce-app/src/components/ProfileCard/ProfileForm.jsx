import useFormReducer from "../../hooks/useFormReducer";
import Button from "../common/Button";
import ErrorMessage from "../common/ErrorMessage/ErrorMessage";
import Input from "../common/Input";

const EMPTY_PROFILE = {
  name: "",
  email: "",
  phone: "",
};

function validar({ name, email, phone }) {
  if (!name.trim() || !email.trim()) {
    return "El nombre y el correo electrónico son obligatorios";
  }
  if (phone.trim() && !/^\d{10}$/.test(phone.trim())) {
    return "El teléfono debe tener 10 dígitos";
  }
  return "";
}

const ProfileForm = ({
  onSubmit,
  onCancel,
  initialValues = {},
  isSaving = false,
}) => {
  const { valores, error, enviando, onChange, handleSubmit } = useFormReducer(
    { ...EMPTY_PROFILE, ...initialValues },
    validar,
    { syncInitialValues: true },
  );

  const enviar = async (datos) => {
    await onSubmit({
      name: datos.name.trim(),
      email: datos.email.trim(),
      phone: datos.phone.trim(),
    });
  };

  const disabled = isSaving || enviando;

  return (
    <form className="profile-form" onSubmit={handleSubmit(enviar)}>
      <Input
        id="profile-name"
        label="Nombre"
        name="name"
        value={valores.name}
        onChange={onChange}
        required
      />

      <Input
        id="profile-email"
        label="Correo electrónico"
        type="email"
        name="email"
        value={valores.email}
        onChange={onChange}
        required
      />

      <Input
        id="profile-phone"
        label="Teléfono"
        type="tel"
        name="phone"
        value={valores.phone}
        onChange={onChange}
        placeholder="10 dígitos"
        pattern="\d{10}"
        maxLength={10}
        inputMode="numeric"
        title="El teléfono debe tener 10 dígitos"
      />

      {error && <ErrorMessage>{error}</ErrorMessage>}

      <div className="profile-form-actions">
        {onCancel && (
          <Button
            type="button"
            variant="secondary"
            onClick={onCancel}
            disabled={disabled}
          >
            Cancelar
          </Button>
        )}
        <Button type="submit" disabled={disabled}>
          {disabled ? "Guardando..." : "Guardar cambios"}
        </Button>
      </div>
    </form>
  );
};

export default ProfileForm;
