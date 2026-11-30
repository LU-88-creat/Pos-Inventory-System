
import express from "express";

import {
  listSuppliers,
  getSupplier,
  addSupplier,
  editSupplier,
  changeSupplierStatus,
} from "./supplierController.js";

import {
  authenticateToken,
  authorizeRoles,
  authorizeFeature,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Require login and administrator/storekeeper role.
router.use(authenticateToken);
router.use(authorizeFeature("suppliers"));
router.use(authorizeRoles("administrator", "storekeeper"));

// List and search suppliers
router.get("/", listSuppliers);

// Retrieve one supplier
router.get("/:id", getSupplier);

// Create a supplier
router.post("/", addSupplier);

// Update supplier details
router.put("/:id", editSupplier);

// Activate or deactivate a supplier
router.patch("/:id/status", changeSupplierStatus);

export default router;
