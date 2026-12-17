import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { Duplex } from "node:stream";
import http from "node:http";
import express from "express";
import jwt from "jsonwebtoken";
import adminRoutes from "./adminRoutes.js";
import errorHandler from "../middlewares/errorHandler.js";
import Product from "../models/Product.js";
import User from "../models/User.js";
import Order from "../models/Order.js";
import Category from "../models/Category.js";

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret-key";

function signToken(role) {
  return jwt.sign(
    { userId: "507f1f77bcf86cd799439011", name: "Tester", role },
    process.env.JWT_SECRET,
    { expiresIn: "1h" },
  );
}

function requestApp(app, path, { headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const socket = new Duplex({
      read() {},
      write(_chunk, _enc, cb) {
        cb();
      },
    });
    const req = new http.IncomingMessage(socket);
    req.method = "GET";
    req.url = path;
    req.headers = Object.fromEntries(
      Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]),
    );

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
    req.push(null);
  });
}

describe("Admin Stats Route (GET /api/admin/stats)", () => {
  const app = express();
  app.use(express.json());
  app.use("/api", adminRoutes);
  app.use(errorHandler);

  it("bloquea sin token (401) y bloquea a rol customer (403)", async () => {
    const resNoAuth = await requestApp(app, "/api/admin/stats");
    assert.equal(resNoAuth.status, 401);

    const resCustomer = await requestApp(app, "/api/admin/stats", {
      headers: { Authorization: `Bearer ${signToken("customer")}` },
    });
    assert.equal(resCustomer.status, 403);
  });

  it("devuelve totales con countDocuments, métricas, gráficas y colecciones completas para admin (200)", async () => {
    const origProductCount = Product.countDocuments;
    const origUserCount = User.countDocuments;
    const origOrderCount = Order.countDocuments;
    const origCategoryCount = Category.countDocuments;
    const origProductFind = Product.find;
    const origUserFind = User.find;
    const origOrderFind = Order.find;

    try {
      Product.countDocuments = async () => 2;
      User.countDocuments = async () => 2;
      Order.countDocuments = async () => 1;
      Category.countDocuments = async () => 1;

      Product.find = () => ({
        populate() {
          return this;
        },
        sort: async () => [
          {
            _id: "p1",
            name: "Teclado",
            price: 1200,
            stock: 10,
            category: { _id: "c1", name: "Gadgets" },
          },
          {
            _id: "p2",
            name: "Mouse",
            price: 500,
            stock: 0,
            category: { _id: "c1", name: "Gadgets" },
          },
        ],
      });

      let selectedUserFields = null;
      User.find = () => ({
        select(fields) {
          selectedUserFields = fields;
          return this;
        },
        sort: async () => [
          { _id: "u1", name: "Admin", email: "admin@eshop.com", role: "admin" },
          {
            _id: "u2",
            name: "Cliente",
            email: "cliente@eshop.com",
            role: "customer",
          },
        ],
      });

      Order.find = () => ({
        sort() {
          return this;
        },
        populate() {
          return this;
        },
        then(resolve, reject) {
          return Promise.resolve([
            {
              _id: "o1",
              user: { _id: "u2", name: "Cliente", email: "cliente@eshop.com" },
              products: [
                {
                  productId: { _id: "p1", name: "Teclado", price: 1200 },
                  quantity: 2,
                  price: 1200,
                },
              ],
              totalPrice: 2400,
              status: "delivered",
              paymentStatus: "paid",
              createdAt: "2026-12-01T10:00:00.000Z",
            },
            {
              _id: "o2",
              user: { _id: "u2", name: "Cliente", email: "cliente@eshop.com" },
              products: [
                {
                  productId: { _id: "p1", name: "Teclado", price: 1200 },
                  quantity: 1,
                  price: 1200,
                },
              ],
              totalPrice: 1200,
              status: "processing",
              paymentStatus: "pending",
              createdAt: "2026-12-01T12:00:00.000Z",
            },
          ]).then(resolve, reject);
        },
      });

      const res = await requestApp(app, "/api/admin/stats", {
        headers: { Authorization: `Bearer ${signToken("admin")}` },
      });
      const body = await res.json();

      assert.equal(res.status, 200);
      assert.equal(body.totalProducts, 2);
      assert.equal(body.totalUsers, 2);
      assert.equal(body.totalOrders, 1);
      assert.equal(body.totals.totalRevenue, 2400);
      assert.equal(body.totals.pendingRevenue, 1200);
      assert.equal(body.totals.outOfStockCount, 1);
      assert.equal(body.products.length, 2);
      assert.equal(body.users.length, 2);
      assert.equal(body.orders.length, 2);
      assert.equal(body.charts.topProducts[0].name, "Teclado");
      assert.equal(body.charts.ordersByDay.length, 1);
      assert.equal(body.charts.ordersByDay[0].date, "2026-12-01");
      assert.equal(body.charts.ordersByDay[0].paidRevenue, 2400);
      assert.equal(body.charts.ordersByDay[0].pendingRevenue, 1200);
      assert.equal(body.charts.ordersByDay[0].orders, 1);
      assert.equal(body.charts.ordersByDay[0].pendingOrders, 1);
      assert.ok(Array.isArray(body.charts.salesLast30Days));
      assert.match(selectedUserFields, /-password/);
    } finally {
      Product.countDocuments = origProductCount;
      User.countDocuments = origUserCount;
      Order.countDocuments = origOrderCount;
      Category.countDocuments = origCategoryCount;
      Product.find = origProductFind;
      User.find = origUserFind;
      Order.find = origOrderFind;
    }
  });
});
