import useFormReducer from "../../../hooks/useFormReducer";
import Button from "../../common/Button";
import ErrorMessage from "../../common/ErrorMessage/ErrorMessage";
import Input from "../../common/Input";
import "./AddressForm.css";

const EMPTY_ADDRESS = {
  name: "",
  address: "",
  postalCode: "",
  city: "",
  country: "",
  isDefault: false,
  phone: "",
  state: "",
};

function validar({ name, address, phone, postalCode, city, country, state }) {
  if (
    !name.trim() ||
    !address.trim() ||
    !phone.trim() ||
    !postalCode.trim() ||
    !city.trim() ||
    !country.trim() ||
    !state.trim()
  ) {
    return "Completa todos los campos de la dirección";
  }
  return "";
}

const AddressForm = ({
  onSubmit,
  onCancel,
  initialValues = {},
  isEdit = false,
}) => {
  const { valores, error, enviando, onChange, handleSubmit } = useFormReducer(
    { ...EMPTY_ADDRESS, ...initialValues },
    validar,
    { syncInitialValues: true, resetOnSuccess: !isEdit },
  );

  return (
    <form className="address-form" onSubmit={handleSubmit(onSubmit)}>
      <h3>{isEdit ? "Editar Dirección" : "Nueva Dirección"}</h3>

      <Input
        label="Nombre de la dirección"
        name="name"
        value={valores.name}
        onChange={onChange}
        required
      />

      <Input
        label="Dirección"
        name="address"
        value={valores.address}
        onChange={onChange}
        required
      />

      <Input
        label="Numero de telefono"
        name="phone"
        value={valores.phone}
        onChange={onChange}
        required
      />

      <Input
        label="Código Postal"
        name="postalCode"
        value={valores.postalCode}
        onChange={onChange}
        required
      />

      <Input
        label="Ciudad"
        name="city"
        value={valores.city}
        onChange={onChange}
        required
      />

      <Input
        label="País"
        name="country"
        value={valores.country}
        onChange={onChange}
        required
      />

      <Input
        label="Estado"
        name="state"
        value={valores.state}
        onChange={onChange}
        required
      />

      <div className="form-checkbox">
        <input
          type="checkbox"
          name="isDefault"
          checked={valores.isDefault}
          onChange={onChange}
          id="defaultAddress"
        />
        <label htmlFor="defaultAddress">
          Establecer como dirección predeterminada
        </label>
      </div>

      {error && <ErrorMessage>{error}</ErrorMessage>}

      <div className="form-actions">
        <Button type="submit" disabled={enviando}>
          {isEdit ? "Guardar Cambios" : "Agregar Dirección"}
        </Button>
        {onCancel && (
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancelar
          </Button>
        )}
      </div>
    </form>
  );
};

export default AddressForm;
