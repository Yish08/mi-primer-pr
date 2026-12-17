import express from "express";
import { getAdminStats } from "../controllers/adminController.js";
import authMiddleware from "../middlewares/authMiddleware.js";
import isAdmin from "../middlewares/isAdminMiddleware.js";

const router = express.Router();

router.get("/admin/stats", authMiddleware, isAdmin, getAdminStats);

export default router;
