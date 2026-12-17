import { Link, useNavigate } from "react-router-dom";
import useFormReducer from "../../hooks/useFormReducer";
import { login } from "../../utils/auth";
import Button from "../common/Button";
import ErrorMessage from "../common/ErrorMessage/ErrorMessage";
import Input from "../common/Input";
import "./LoginForm.css";

const VALORES_INICIALES = {
  email: "",
  password: "",
};

function validar({ email, password }) {
  if (!email.trim() || !password) {
    return "Ingresa tu email y tu contraseña";
  }
  return "";
}

export default function LoginForm() {
  const navigate = useNavigate();
  const { valores, error, enviando, onChange, handleSubmit } = useFormReducer(
    VALORES_INICIALES,
    validar,
  );

  const enviar = async ({ email, password }) => {
    await new Promise((resolve) => setTimeout(resolve, 800));
    const result = await login(email, password);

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
    <div className="login-container">
      <div className="login-card">
        <h2>Iniciar Sesión</h2>
        <form className="login-form" onSubmit={handleSubmit(enviar)}>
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
              placeholder="Ingresa tu contraseña"
              required
            />
          </div>

          {error && <ErrorMessage>{error}</ErrorMessage>}

          <Button disabled={enviando} type="submit" variant="primary">
            {enviando ? "Iniciando sesión..." : "Iniciar Sesión"}
          </Button>
        </form>
        <div className="login-footer">
          <Link to="/">Volver al inicio</Link>
        </div>
      </div>
    </div>
  );
}
