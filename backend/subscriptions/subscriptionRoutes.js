import express from "express";

import {
  getPlans,
  selectPlan,
  getCurrentSubscription,
  changeSubscriptionPlan,
  initiateSubscriptionPayment,
  handleSubscriptionMpesaCallback,
} from "./subscriptionController.js";

import {
  authenticateRegistrationToken,
} from "../middleware/registrationTokenMiddleware.js";

import {
  authenticateSubscriptionToken,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Public Daraja callback endpoint.
// Authentication is handled inside the callback controller.
router.post(
  "/mpesa/callback",
  express.json(),
  handleSubscriptionMpesaCallback
);

// Public endpoint: retrieve available subscription plans.
router.get("/plans", getPlans);

// Protected endpoint: select a plan after business registration.
router.post(
  "/select",
  authenticateRegistrationToken,
  selectPlan
);

// Administrator endpoint: retrieve the current business subscription.
// This remains accessible even if the subscription has expired.
router.get(
  "/current",
  authenticateSubscriptionToken,
  authorizeRoles("administrator"),
  getCurrentSubscription
);

// Administrator endpoint: change the business subscription plan.
router.post(
  "/change-plan",
  authenticateSubscriptionToken,
  authorizeRoles("administrator"),
  changeSubscriptionPlan
);

// Administrator endpoint: initiate an M-Pesa subscription payment.
router.post(
  "/mpesa/stk-push",
  authenticateSubscriptionToken,
  authorizeRoles("administrator"),
  initiateSubscriptionPayment
);

export default router;