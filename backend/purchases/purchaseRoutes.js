
import express from "express";

import {
  listPurchases,
  getPurchase,
  addPurchase,
  orderPurchaseController,
  receivePurchaseController,
} from "./purchaseController.js";

import {
  addPurchasePayment,
  listPurchasePayments,
  listAllPurchasePayments,
} from "./purchasePaymentController.js";

import {
  authenticateToken,
  authorizeRoles,
  authorizeFeature,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// All purchase endpoints require authentication.
router.use(authenticateToken);

// Purchase management: administrator and storekeeper.
router.get(
  "/",
  authorizeFeature("purchases"),
  authorizeRoles("administrator", "storekeeper"),
  listPurchases
);

router.post(
  "/",
  authorizeFeature("purchases"),
  authorizeRoles("administrator", "storekeeper"),
  addPurchase
);

router.patch(
  "/:id/order",
  authorizeFeature("purchases"),
  authorizeRoles("administrator", "storekeeper"),
  orderPurchaseController
);

router.patch(
  "/:id/receive",
  authorizeFeature("purchases"),
  authorizeRoles("administrator", "storekeeper"),
  receivePurchaseController
);

// Supplier payment endpoints: administrator only.
router.get(
  "/payments/history",
  authorizeFeature("supplier_payment_history"),
  authorizeRoles("administrator"),
  listAllPurchasePayments
);

router.post(
  "/:id/payments",
  authorizeFeature("purchases"),
  authorizeRoles("administrator"),
  addPurchasePayment
);

router.get(
  "/:id/payments",
  authorizeFeature("purchases"),
  authorizeRoles("administrator"),
  listPurchasePayments
);

// Purchase details: administrator and storekeeper.
router.get(
  "/:id",
  authorizeFeature("purchases"),
  authorizeRoles("administrator", "storekeeper"),
  getPurchase
);

export default router;
