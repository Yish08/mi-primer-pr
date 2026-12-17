import useFormReducer from "../../../hooks/useFormReducer";
import Button from "../../common/Button";
import ErrorMessage from "../../common/ErrorMessage/ErrorMessage";
import Input from "../../common/Input";
import "./PaymentForm.css";

const EMPTY_PAYMENT = {
  cardNumber: "",
  type: "credit_card",
  cardHolderName: "",
  expiryDate: "",
  cvv: "",
  isDefault: false,
};

function validar({ cardNumber, cardHolderName, expiryDate, cvv }) {
  if (
    !cardNumber.trim() ||
    !cardHolderName.trim() ||
    !expiryDate.trim() ||
    !cvv.trim()
  ) {
    return "Completa todos los datos del método de pago";
  }
  return "";
}

const PaymentForm = ({
  onSubmit,
  onCancel,
  initialValues = {},
  isEdit = false,
}) => {
  const { valores, error, enviando, onChange, handleSubmit } = useFormReducer(
    { ...EMPTY_PAYMENT, ...initialValues },
    validar,
    { syncInitialValues: true, resetOnSuccess: !isEdit },
  );

  return (
    <form className="payment-form" onSubmit={handleSubmit(onSubmit)}>
      <h3>{isEdit ? "Editar Método de Pago" : "Nuevo Método de Pago"}</h3>

      <Input
        label="Número de tarjeta"
        name="cardNumber"
        value={valores.cardNumber}
        onChange={onChange}
        pattern="[0-9]{4}-[0-9]{4}-[0-9]{4}-[0-9]{4}"
        placeHolder="1234-5678-9012-3456"
        required
      />

      <Input
        label="Nombre del titular"
        name="cardHolderName"
        value={valores.cardHolderName}
        onChange={onChange}
        required
      />
      <div className="form-row">
        <label>Tipo de Pago</label>
        <select name="type" value={valores.type} onChange={onChange}>
          <option value="credit_card">Tarjeta de Credito</option>
          <option value="debit_card">Tarjeta de Debito</option>
          <option value="paypal">Paypal</option>
          <option value="bank_transfer">Transferencia Bancaria</option>
          <option value="cash_on_delivery">Pagar al entregar</option>
        </select>
      </div>

      <div className="form-row">
        <Input
          label="Fecha de expiración"
          name="expiryDate"
          value={valores.expiryDate}
          onChange={onChange}
          placeHolder="MM/YY"
          pattern="[0-9]{2}/[0-9]{2}"
          required
        />

        <Input
          label="CVV"
          name="cvv"
          value={valores.cvv}
          onChange={onChange}
          type="password"
          maxLength="4"
          pattern="[0-9]{3,4}"
          required
        />
      </div>

      <div className="form-checkbox">
        <input
          type="checkbox"
          name="isDefault"
          checked={valores.isDefault}
          onChange={onChange}
          id="isDefaultPayment"
        />
        <label htmlFor="isDefaultPayment">
          Establecer como método de pago predeterminado
        </label>
      </div>

      {error && <ErrorMessage>{error}</ErrorMessage>}

      <div className="form-actions">
        <Button type="submit" disabled={enviando}>
          {isEdit ? "Guardar Cambios" : "Agregar Método de Pago"}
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

export default PaymentForm;
