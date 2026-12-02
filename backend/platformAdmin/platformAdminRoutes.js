
import express from "express";

import {
  platformAdminLogin,
  getPlatformAdminProfile,
  getPlatformDashboardOverview,
  getPlatformBusinessesList,
  getPlatformBusinessDetailsView,
  getPlatformSubscriptionStatsView,
  getPlatformSubscriptionsView,
  getPlatformSubscriptionPlansView,
  getPlatformUsersView,
  getPlatformSupportTicketsView,
  getPlatformSupportTicketDetailsView,
  createPlatformAdminTicketReplyView,
  updatePlatformSupportTicketStatusView,
  getAvailablePlatformAdminsView,
  assignPlatformSupportTicketView,
  updatePlatformBusinessStatusView,
  updatePlatformSubscriptionPlanView,
} from "./platformAdminController.js";

import {
  getPlatformAuditLogsView,
} from "./platformAuditLogsController.js";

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


// Activate or deactivate a business.
router.patch(
  "/businesses/:businessId/status",
  authenticatePlatformAdmin,
  updatePlatformBusinessStatusView
);


// Platform subscription management routes.
router.get(
  "/subscriptions/stats",
  authenticatePlatformAdmin,
  getPlatformSubscriptionStatsView
);

router.get(
  "/subscriptions",
  authenticatePlatformAdmin,
  getPlatformSubscriptionsView
);

router.get(
  "/subscription-plans",
  authenticatePlatformAdmin,
  getPlatformSubscriptionPlansView
);


// Immediately change a business subscription plan.
router.patch(
  "/businesses/:businessId/subscription-plan",
  authenticatePlatformAdmin,
  updatePlatformSubscriptionPlanView
);


router.get(
  "/users",
  authenticatePlatformAdmin,
  getPlatformUsersView
);

router.get(
  "/support-tickets",
  authenticatePlatformAdmin,
  getPlatformSupportTicketsView
);

// View one support ticket and its conversation.
router.get(
  "/support-tickets/:ticketId",
  authenticatePlatformAdmin,
  getPlatformSupportTicketDetailsView
);

// Send a platform administrator reply.
router.post(
  "/support-tickets/:ticketId/replies",
  authenticatePlatformAdmin,
  createPlatformAdminTicketReplyView
);

// Update support ticket status.
router.patch(
  "/support-tickets/:ticketId/status",
  authenticatePlatformAdmin,
  updatePlatformSupportTicketStatusView
);

// Retrieve active platform administrators.
router.get(
  "/support-ticket-admins",
  authenticatePlatformAdmin,
  getAvailablePlatformAdminsView
);

// Assign a support ticket to an administrator.
router.patch(
  "/support-tickets/:ticketId/assign",
  authenticatePlatformAdmin,
  assignPlatformSupportTicketView
);

// Platform audit logs.
router.get(
  "/audit-logs",
  authenticatePlatformAdmin,
  getPlatformAuditLogsView
);

export default router;
