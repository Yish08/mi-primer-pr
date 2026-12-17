import useFormReducer from "../../hooks/useFormReducer";
import "./Newsletter.css";

const VALORES_INICIALES = { email: "" };

function validar({ email }) {
  if (!email.trim()) {
    return "Ingresa un correo electrónico";
  }
  return "";
}

export default function Newsletter() {
  const { valores, onChange, handleSubmit } = useFormReducer(
    VALORES_INICIALES,
    validar,
    { resetOnSuccess: true },
  );

  const enviar = ({ email }) => {
    console.log("Newsletter signup:", email);
  };

  return (
    <section className="footer-newsletter">
      <div className="container">
        <div className="newsletter-content">
          <div className="newsletter-text">
            <h3>¡Suscríbete a nuestro newsletter!</h3>
            <p>
              Recibe ofertas exclusivas y novedades directamente en tu email
            </p>
          </div>
          <form className="newsletter-form" onSubmit={handleSubmit(enviar)}>
            <div className="newsletter-input-group">
              <input
                type="email"
                name="email"
                className="newsletter-input"
                placeholder="tu@email.com"
                value={valores.email}
                onChange={onChange}
                required
              />
              <button type="submit" className="newsletter-btn">
                Suscribirse
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
