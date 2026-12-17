import { Component } from "react";
import apiClient from "../../services/apiClient";
import "./ErrorBoundary.css";

const MENSAJES_AMIGABLES = [
    {
        titulo: "¡Ups! Tuvimos un pequeño tropiezo",
        subtitulo:
            "Nada de qué preocuparse: tu cuenta y tu carrito siguen a salvo. Solo necesitamos refrescar esta pantalla.",
    },
    {
        titulo: "Esta pantalla se tomó un respiro",
        subtitulo:
            "A veces los cables se cruzan por un segundo. Con un clic volvemos a dejar todo como estaba.",
    },
    {
        titulo: "Algo se atoró en el camino",
        subtitulo:
            "Es un detallito pasajero. Intenta de nuevo o vuelve al inicio para seguir explorando eShop.",
    },
];

export class ErrorBoundary extends Component {
    constructor(props) {
        super(props);
        this.state = {
            huboError: false,
            error: null,
            mostrarDetalles: false,
            copiado: false,
            intentos: 0,
            mensajeIndex: 0,
        };
    }

    static getDerivedStateFromError(error) {
        return {
            huboError: true,
            error,
            mensajeIndex: Math.floor(Math.random() * MENSAJES_AMIGABLES.length),
        };
    }

    componentDidCatch(error, info) {
        console.error("Error atrapado por el boundary: ", error, info);

        Promise.resolve(
            apiClient.post("/log-error", {
                message: error?.message || "Error inesperado en el frontend",
                url:
                    typeof window !== "undefined" ? window.location.href : "",
                componentStack: info?.componentStack
                    ? info.componentStack.slice(0, 1500)
                    : "",
                timestamp: new Date().toISOString(),
            }),
        ).catch(() => {
            // Si el backend no responde, nunca generamos un segundo error en el navegador
        });
    }

    handleRetry = () => {
        this.setState((prev) => ({
            huboError: false,
            error: null,
            mostrarDetalles: false,
            copiado: false,
            intentos: prev.intentos + 1,
        }));
    };

    handleReload = () => {
        window.location.reload();
    };

    handleGoHome = () => {
        window.location.assign("/");
    };

    handleToggleDetalles = () => {
        this.setState((prev) => ({
            mostrarDetalles: !prev.mostrarDetalles,
        }));
    };

    handleCopyError = async () => {
        const detalle = this.state.error?.message || "Error inesperado de interfaz";
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(detalle);
            }
            this.setState({ copiado: true });
            this.copyTimer = setTimeout(() => {
                this.setState({ copiado: false });
            }, 2500);
        } catch {
            this.setState({ copiado: false });
        }
    };

    componentWillUnmount() {
        if (this.copyTimer) {
            clearTimeout(this.copyTimer);
        }
    }

    render() {
        if (this.state.huboError) {
            const { error, mostrarDetalles, copiado, intentos, mensajeIndex } =
                this.state;
            const mensaje =
                MENSAJES_AMIGABLES[mensajeIndex] || MENSAJES_AMIGABLES[0];

            return (
                <main className="eb-wrapper" role="alert" aria-live="polite">
                    <div className="eb-card">
                        <div className="eb-illustration" aria-hidden="true">
                            <div className="eb-glow" />
                            <svg
                                className="eb-svg"
                                viewBox="0 0 120 120"
                                fill="none"
                                xmlns="http://www.w3.org/2000/svg"
                            >
                                {/* Chispas suaves */}
                                <circle className="eb-spark eb-spark-1" cx="22" cy="34" r="4" />
                                <circle className="eb-spark eb-spark-2" cx="98" cy="28" r="3.5" />
                                <circle className="eb-spark eb-spark-3" cx="96" cy="84" r="3" />

                                {/* Bolsa de compras amigable */}
                                <path
                                    d="M42 42V34C42 24.0589 50.0589 16 60 16C69.9411 16 78 24.0589 78 34V42"
                                    stroke="currentColor"
                                    strokeWidth="5"
                                    strokeLinecap="round"
                                    className="eb-bag-handle"
                                />
                                <rect
                                    x="26"
                                    y="40"
                                    width="68"
                                    height="60"
                                    rx="16"
                                    className="eb-bag-body"
                                />
                                {/* Carita tranquila */}
                                <circle cx="48" cy="66" r="4" className="eb-bag-eye" />
                                <circle cx="72" cy="66" r="4" className="eb-bag-eye" />
                                <path
                                    d="M52 79C55 82.5 65 82.5 68 79"
                                    stroke="currentColor"
                                    strokeWidth="3.5"
                                    strokeLinecap="round"
                                    className="eb-bag-smile"
                                />
                                {/* Curita simpática en la esquina */}
                                <rect
                                    x="72"
                                    y="36"
                                    width="24"
                                    height="11"
                                    rx="5.5"
                                    transform="rotate(28 72 36)"
                                    className="eb-bandaid"
                                />
                            </svg>
                        </div>

                        <span className="eb-badge">
                            <span className="eb-badge-dot" aria-hidden="true" />
                            Solucionable en segundos
                        </span>

                        <h1 className="eb-title">{mensaje.titulo}</h1>
                        <p className="eb-subtitle">{mensaje.subtitulo}</p>

                        {intentos > 0 && (
                            <p className="eb-hint">
                                Si reintentar no lo destraba, una recarga rápida o volver al
                                inicio suele dejar todo al 100%.
                            </p>
                        )}

                        <div className="eb-actions">
                            <button
                                type="button"
                                className="eb-btn eb-btn-primary"
                                onClick={this.handleRetry}
                            >
                                Intentar de nuevo
                            </button>
                            <button
                                type="button"
                                className="eb-btn eb-btn-secondary"
                                onClick={this.handleReload}
                            >
                                Recargar página
                            </button>
                            <button
                                type="button"
                                className="eb-btn eb-btn-ghost"
                                onClick={this.handleGoHome}
                            >
                                Volver al inicio
                            </button>
                        </div>

                        <div className="eb-footer">
                            <button
                                type="button"
                                className="eb-details-toggle"
                                onClick={this.handleToggleDetalles}
                                aria-expanded={mostrarDetalles}
                            >
                                {mostrarDetalles
                                    ? "Ocultar detalles técnicos"
                                    : "¿Qué pasó exactamente? (detalles técnicos)"}
                            </button>

                            {mostrarDetalles && (
                                <div className="eb-details-box">
                                    <code className="eb-details-code">
                                        {error?.message || "Error inesperado al renderizar la vista."}
                                    </code>
                                    <button
                                        type="button"
                                        className="eb-copy-btn"
                                        onClick={this.handleCopyError}
                                    >
                                        {copiado ? "¡Copiado!" : "Copiar"}
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </main>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;