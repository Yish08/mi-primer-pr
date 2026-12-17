import {
  formatFrontendErrorMessage,
  sendTelegramAlert,
} from "../utils/telegramNotifier.js";

const logFrontendError = async (req, res) => {
  const { message, url, componentStack, timestamp } = req.body;

  const alertText = formatFrontendErrorMessage({
    message,
    url,
    componentStack,
    timestamp: timestamp || new Date().toISOString(),
  });

  // Se dispara sin bloquear con errores al cliente
  await sendTelegramAlert(alertText);

  return res.status(202).json({
    ok: true,
    message: "Error registrado",
  });
};

export { logFrontendError };
