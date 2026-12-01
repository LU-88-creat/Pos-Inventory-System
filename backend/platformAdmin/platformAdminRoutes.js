
import express from "express";

import {
  platformAdminLogin,
  getPlatformAdminProfile,
  getPlatformDashboardOverview,
  getPlatformBusinessesList,
  getPlatformBusinessDetailsView,
} from "./platformAdminController.js";

import {
  authenticatePlatformAdmin,
} from "./platformAdminMiddleware.js";

const router = express.Router();

// Public platform administrator login.
router.post("/login", platformAdminLogin);

// Protected platform administrator profile.
router.get("/me", authenticatePlatformAdmin, getPlatformAdminProfile);

// Protected platform dashboard statistics.
router.get(
  "/dashboard",
  authenticatePlatformAdmin,
  getPlatformDashboardOverview
);

// Protected businesses management endpoint.
router.get(
  "/businesses",
  authenticatePlatformAdmin,
  getPlatformBusinessesList
);

// Protected business details endpoint.
router.get(
  "/businesses/:businessId",
  authenticatePlatformAdmin,
  getPlatformBusinessDetailsView
);

export default router;
