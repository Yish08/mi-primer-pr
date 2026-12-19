import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import {
  formatBackendErrorMessage,
  sendTelegramAlert,
} from "../utils/telegramNotifier.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const errorHandler = (err, req, res, next) => {
  const logFilePath = path.join(__dirname, "../../logs/error.log");
  const dateTime = new Date();
  const timestamp = dateTime.toISOString();
  const route = req.originalUrl || req.url;
  const logMessage = `${timestamp} | ${req.method} | ${route} ${err.message} | ${err.stack}\n`;
  const logDir = path.dirname(logFilePath);

  if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir, { recursive: true });
  }

  fs.appendFile(logFilePath, logMessage, (fsErr) => {
    if (fsErr) {
      console.error("Failed to write into log file: ", fsErr);
    }
  });

  if (process.env.NODE_ENV !== "test") {
    console.error(logMessage);
  }

  // Notifica a Telegram en segundo plano sin retrasar la respuesta HTTP
  const telegramMessage = formatBackendErrorMessage({
    method: req.method,
    url: route,
    timestamp,
    errorMessage: err.message,
  });
  sendTelegramAlert(telegramMessage);

  if (!res.headersSent) {
    res.status(500).json({
      status: "error",
      message: "Internal Server Error",
    });
  }
};

export default errorHandler;
