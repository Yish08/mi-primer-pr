import express from "express";
import rateLimit from "express-rate-limit";
import { body } from "express-validator";
import { logFrontendError } from "../controllers/logErrorController.js";
import validate from "../middlewares/validation.js";

const router = express.Router();

const logErrorLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Demasiados reportes de error desde esta IP",
  },
});

const logErrorValidation = [
  body("message")
    .isString()
    .withMessage("message must be a string")
    .trim()
    .notEmpty()
    .withMessage("message is required")
    .isLength({ max: 1000 })
    .withMessage("message is too long"),
  body("url")
    .optional({ values: "falsy" })
    .isString()
    .withMessage("url must be a string")
    .isLength({ max: 500 })
    .withMessage("url is too long"),
  body("componentStack")
    .optional({ values: "falsy" })
    .isString()
    .withMessage("componentStack must be a string")
    .isLength({ max: 2000 })
    .withMessage("componentStack is too long"),
  body("timestamp")
    .optional({ values: "falsy" })
    .isString()
    .withMessage("timestamp must be a string")
    .isLength({ max: 64 })
    .withMessage("timestamp is too long"),
];

router.post(
  "/log-error",
  logErrorLimiter,
  logErrorValidation,
  validate,
  logFrontendError,
);

export default router;
