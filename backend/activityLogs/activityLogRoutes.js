import express from "express";

import {
  authenticateToken,
  authorizeRoles,
  authorizeFeature,
} from "../middleware/authMiddleware.js";

import { listActivityLogs } from "./activityLogController.js";

const router = express.Router();

// Only authenticated administrators can view activity logs.
router.use(authenticateToken);
router.use(authorizeFeature("audit_trail"));
router.use(authorizeRoles("administrator"));

router.get("/", listActivityLogs);

export default router;