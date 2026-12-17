import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { Duplex } from "node:stream";
import http from "node:http";
import express from "express";
import {
  formatBackendErrorMessage,
  formatFrontendErrorMessage,
  sendTelegramAlert,
} from "./telegramNotifier.js";
import logErrorRoutes from "../routes/logErrorRoutes.js";
import errorHandler from "../middlewares/errorHandler.js";

function requestApp(app, path, { method = "POST", headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const payload = body !== undefined ? Buffer.from(body) : null;
    const socket = new Duplex({
      read() {},
      write(_chunk, _enc, cb) {
        cb();
      },
    });
    socket.remoteAddress = "127.0.0.1";

    const req = new http.IncomingMessage(socket);
    req.method = method;
    req.url = path;
    req.headers = Object.fromEntries(
      Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]),
    );
    if (payload) {
      req.headers["content-length"] = String(payload.length);
    }

    const res = new http.ServerResponse(req);
    const chunks = [];
    const origWrite = res.write.bind(res);
    const origEnd = res.end.bind(res);

    res.write = (chunk, encoding, cb) => {
      if (chunk) {
        chunks.push(
          Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding),
        );
      }
      return origWrite(chunk, encoding, cb);
    };

    res.end = (chunk, encoding, cb) => {
      if (chunk) {
        chunks.push(
          Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding),
        );
      }
      origEnd(chunk, encoding, cb);
      const rawText = Buffer.concat(chunks).toString("utf8");
      resolve({
        status: res.statusCode,
        json: async () => (rawText ? JSON.parse(rawText) : null),
      });
    };

    res.on("error", reject);
    app.handle(req, res, reject);

    if (payload) {
      req.push(payload);
    }
    req.push(null);
  });
}

describe("Notificaciones de errores a Telegram", () => {
  it("sendTelegramAlert envía POST a la API sendMessage leyendo TELEGRAM_TOKEN y TELEGRAM_CHAT_ID de env", async () => {
    const prevToken = process.env.TELEGRAM_TOKEN;
    const prevChatId = process.env.TELEGRAM_CHAT_ID;
    process.env.TELEGRAM_TOKEN = "fake-bot-token";
    process.env.TELEGRAM_CHAT_ID = "123456789";

    let capturedUrl = null;
    let capturedOptions = null;
    const mockFetch = async (url, options) => {
      capturedUrl = url;
      capturedOptions = options;
      return { ok: true, status: 200 };
    };

    try {
      const text = formatBackendErrorMessage({
        method: "GET",
        url: "/api/products",
        timestamp: "2026-12-03T21:00:00.000Z",
        errorMessage: "Database timeout",
      });

      const result = await sendTelegramAlert(text, {
        fetchImpl: mockFetch,
        allowInTest: true,
      });

      assert.equal(result.sent, true);
      assert.equal(
        capturedUrl,
        "https://api.telegram.org/botfake-bot-token/sendMessage",
      );
      assert.equal(capturedOptions.method, "POST");

      const parsedBody = JSON.parse(capturedOptions.body);
      assert.equal(parsedBody.chat_id, "123456789");
      assert.match(parsedBody.text, /\/api\/products/);
      assert.match(parsedBody.text, /GET/);
      assert.match(parsedBody.text, /2026-12-03T21:00:00.000Z/);
      assert.match(parsedBody.text, /Database timeout/);
    } finally {
      if (prevToken === undefined) delete process.env.TELEGRAM_TOKEN;
      else process.env.TELEGRAM_TOKEN = prevToken;
      if (prevChatId === undefined) delete process.env.TELEGRAM_CHAT_ID;
      else process.env.TELEGRAM_CHAT_ID = prevChatId;
    }
  });

  it("sendTelegramAlert no falla ni intenta enviar si faltan las variables de entorno", async () => {
    const prevToken = process.env.TELEGRAM_TOKEN;
    const prevChatId = process.env.TELEGRAM_CHAT_ID;
    delete process.env.TELEGRAM_TOKEN;
    delete process.env.TELEGRAM_CHAT_ID;

    let called = false;
    try {
      const result = await sendTelegramAlert("Prueba", {
        fetchImpl: async () => {
          called = true;
          return { ok: true };
        },
        allowInTest: true,
      });
      assert.equal(result.sent, false);
      assert.equal(result.reason, "missing-config");
      assert.equal(called, false);
    } finally {
      if (prevToken !== undefined) process.env.TELEGRAM_TOKEN = prevToken;
      if (prevChatId !== undefined) process.env.TELEGRAM_CHAT_ID = prevChatId;
    }
  });

  it("formatFrontendErrorMessage incluye página, hora, mensaje y componente", () => {
    const msg = formatFrontendErrorMessage({
      message: "Cannot read properties of undefined",
      url: "https://eshop.app/product/123",
      componentStack: "at ProductDetails",
      timestamp: "2026-12-03T21:10:00.000Z",
    });
    assert.match(msg, /Frontend/);
    assert.match(msg, /https:\/\/eshop\.app\/product\/123/);
    assert.match(msg, /Cannot read properties of undefined/);
    assert.match(msg, /at ProductDetails/);
  });

  it("POST /api/log-error valida el body (422 sin message) y acepta reportes del frontend (202)", async () => {
    const app = express();
    app.use(express.json());
    app.use("/api", logErrorRoutes);
    app.use(errorHandler);

    const resInvalid = await requestApp(app, "/api/log-error", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    assert.equal(resInvalid.status, 422);

    const resValid = await requestApp(app, "/api/log-error", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: "Error de prueba en React",
        url: "http://localhost:3000/cart",
        componentStack: "at Cart",
      }),
    });
    const bodyValid = await resValid.json();
    assert.equal(resValid.status, 202);
    assert.equal(bodyValid.ok, true);
  });
});
