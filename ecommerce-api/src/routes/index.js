import express from "express";
import authRoutes from "./authRoutes.js";
import cartRoutes from "./cartRoutes.js";
import categoryRoutes from "./categoryRoutes.js";
import orderRoutes from "./orderRoutes.js";
import paymentMethodRoutes from "./paymentMethodRoutes.js";
import productRoutes from "./productRoutes.js";
import userRoutes from "./userRoutes.js";
import wishlistRoutes from "./wishlistRoutes.js";
import addressRoutes from "./addressRoutes.js";
import uploadRoutes from "./uploadRoutes.js";
import logErrorRoutes from "./logErrorRoutes.js";
import adminRoutes from "./adminRoutes.js";

const router = express.Router();

router.use("/auth", authRoutes);
router.use(cartRoutes);
router.use(categoryRoutes);
router.use(orderRoutes);
router.use(paymentMethodRoutes);
router.use(productRoutes);
router.use(userRoutes);
router.use(wishlistRoutes);
router.use(addressRoutes);
router.use(uploadRoutes);
router.use(logErrorRoutes);
router.use(adminRoutes);

export default router;
