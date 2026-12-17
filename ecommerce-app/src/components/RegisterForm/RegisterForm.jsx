import { Link, useNavigate } from "react-router-dom";
import useFormReducer from "../../hooks/useFormReducer";
import { register } from "../../utils/auth";
import Button from "../common/Button";
import ErrorMessage from "../common/ErrorMessage/ErrorMessage";
import Input from "../common/Input";
import "./RegisterForm.css";

const VALORES_INICIALES = {
  name: "",
  email: "",
  password: "",
  phone: "",
};

function validar({ name, email, password, phone }) {
  if (!name.trim() || !email.trim() || !password || !phone.trim()) {
    return "Completa todos los campos obligatorios";
  }
  if (password.length < 8 || password.length > 72) {
    return "La contraseña debe tener entre 8 y 72 caracteres";
  }
  return "";
}

export default function RegisterForm() {
  const navigate = useNavigate();
  const { valores, error, enviando, onChange, handleSubmit } = useFormReducer(
    VALORES_INICIALES,
    validar,
  );

  const enviar = async ({ name, email, password, phone }) => {
    const result = await register(name, email, password, phone);

    if (!result.success) {
      throw new Error(result.error);
    }

    navigate("/");
    if (typeof window.location.assign === "function") {
      window.location.assign("/");
    } else {
      window.location.reload();
    }
  };

  return (
    <div className="register-container">
      <div className="register-card">
        <h2>Registrate</h2>
        <form className="register-form" onSubmit={handleSubmit(enviar)}>
          <div className="form-group">
            <Input
              id="name"
              name="name"
              label="Nombre: "
              type="text"
              value={valores.name}
              onChange={onChange}
              placeholder="Ingresa tu nombre"
              required
            />
          </div>
          <div className="form-group">
            <Input
              id="email"
              name="email"
              label="Email: "
              type="email"
              value={valores.email}
              onChange={onChange}
              placeholder="Ingresa tu email"
              required
            />
          </div>
          <div className="form-group">
            <Input
              id="password"
              name="password"
              label="Contraseña: "
              type="password"
              value={valores.password}
              onChange={onChange}
              placeholder="Mínimo 8 caracteres"
              minLength={8}
              maxLength={72}
              required
            />
          </div>
          <div className="form-group">
            <Input
              id="phone"
              name="phone"
              label="Teléfono: "
              type="tel"
              value={valores.phone}
              onChange={onChange}
              placeholder="Ingresa tu Teléfono"
              required
            />
          </div>

          {error && <ErrorMessage>{error}</ErrorMessage>}

          <Button disabled={enviando} type="submit" variant="primary">
            {enviando ? "Registrando..." : "Registrarme"}
          </Button>
        </form>
        <div className="register-footer">
          <Link to="/login">¿Ya tienes cuenta? Inicia sesión</Link>
        </div>
      </div>
    </div>
  );
}
