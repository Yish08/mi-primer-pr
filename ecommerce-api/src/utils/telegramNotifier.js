const TELEGRAM_API_BASE = "https://api.telegram.org";
const MAX_MESSAGE_LENGTH = 3900;

/**
 * Formatea una alerta de error del backend (Express) para Telegram.
 */
export function formatBackendErrorMessage({
  method,
  url,
  timestamp,
  errorMessage,
}) {
  return [
    "🚨 Error en Backend (eShop API)",
    `• Ruta: ${url || "desconocida"}`,
    `• Método: ${method || "desconocido"}`,
    `• Hora: ${timestamp || new Date().toISOString()}`,
    `• Error: ${errorMessage || "Sin mensaje"}`,
  ].join("\n");
}

/**
 * Formatea una alerta de error del frontend (React Error Boundary) para Telegram.
 */
export function formatFrontendErrorMessage({
  message,
  url,
  componentStack,
  timestamp,
}) {
  const lines = [
    "⚠️ Error en Frontend (eShop React)",
    `• Página: ${url || "desconocida"}`,
    `• Hora: ${timestamp || new Date().toISOString()}`,
    `• Error: ${message || "Error inesperado en el navegador"}`,
  ];

  if (componentStack) {
    lines.push(`• Componente:\n${String(componentStack).trim().slice(0, 600)}`);
  }

  return lines.join("\n");
}

/**
 * Envía un mensaje a Telegram usando la API sendMessage.
 * Lee TELEGRAM_TOKEN y TELEGRAM_CHAT_ID exclusivamente desde process.env.
 * Nunca lanza excepciones hacia el caller para no tumbar la app si Telegram falla.
 *
 * @param {string} text - Texto del mensaje a enviar
 * @param {Object} [options] - Opciones internas (ej. fetchImpl para pruebas unitarias)
 * @returns {Promise<{ sent: boolean, reason?: string }>}
 */
export async function sendTelegramAlert(text, options = {}) {
  const { fetchImpl = globalThis.fetch, allowInTest = false } = options;

  if (process.env.NODE_ENV === "test" && !allowInTest) {
    return { sent: false, reason: "test-env" };
  }

  const token = process.env.TELEGRAM_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();

  if (!token || !chatId) {
    return { sent: false, reason: "missing-config" };
  }

  if (typeof fetchImpl !== "function") {
    return { sent: false, reason: "fetch-unavailable" };
  }

  const safeText = String(text || "").slice(0, MAX_MESSAGE_LENGTH);

  try {
    const response = await fetchImpl(
      `${TELEGRAM_API_BASE}/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: safeText,
        }),
        signal:
          typeof AbortSignal !== "undefined" && AbortSignal.timeout
            ? AbortSignal.timeout(5000)
            : undefined,
      },
    );

    if (!response?.ok) {
      console.error(
        `Telegram alert failed with status ${response?.status ?? "unknown"}`,
      );
      return { sent: false, reason: "http-error" };
    }

    return { sent: true };
  } catch (err) {
    console.error("Failed to send Telegram alert:", err?.message || err);
    return { sent: false, reason: "network-error" };
  }
}

export default sendTelegramAlert;
