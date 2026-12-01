
import db from "../config/db.js";

import {
  getActiveSubscriptionPlans,
  getActiveSubscriptionPlanById,
  createBusinessSubscription,
  getBusinessSubscription,
  getBusinessSubscriptionForUpdate,
  countActiveBusinessEmployees,
  getSubscriptionPlanLevel,
  updateBusinessSubscriptionPlan,
  scheduleBusinessSubscriptionPlanChange,
  createSubscriptionPayment,
  updateSubscriptionPaymentStkDetails,
  getSubscriptionPaymentByCheckoutId,
  getSubscriptionPaymentForUpdate,
  markSubscriptionPaymentFailed,
  markSubscriptionPaymentCompleted,
activateSubscriptionAfterPayment,
} from "../models/subscriptionModel.js";

import { createActivityLog } from "../activityLogs/activityLogModel.js";

import {
  initiateSubscriptionStkPush,
  normalizeKenyanPhoneNumber,
  validateSubscriptionDarajaConfig,
  isValidSubscriptionCallbackToken,
} from "../sales/darajaService.js";

// Retrieve the authenticated business's current subscription.
export async function getCurrentSubscription(req, res) {
  try {
    const businessId = req.user?.business_id;

    if (!Number.isSafeInteger(businessId) || businessId <= 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid business authentication.",
      });
    }

    const subscription = await getBusinessSubscription(businessId);

    if (!subscription) {
      return res.status(404).json({
        success: false,
        message: "No subscription was found for this business.",
      });
    }

    return res.status(200).json({
      success: true,
      subscription,
    });
  } catch (error) {
    console.error(
      "Retrieve current subscription error:",
      error.message
    );

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve your subscription.",
    });
  }
}

// Retrieve available subscription plans.
export async function getPlans(req, res) {
  try {
    const plans = await getActiveSubscriptionPlans();

    return res.status(200).json({
      success: true,
      plans,
    });
  } catch (error) {
    console.error("Retrieve subscription plans error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve subscription plans.",
    });
  }
}

// Select a subscription plan for a newly registered business.
export async function selectPlan(req, res) {
  let connection;

  try {
    const businessId = req.registration?.business_id;
    const { plan_id, billing_cycle = "monthly" } = req.body;

    // Validate the registration business ID.
    if (!Number.isSafeInteger(businessId) || businessId <= 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid registration session.",
      });
    }

    // Validate the selected plan.
    if (!Number.isSafeInteger(plan_id) || plan_id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid subscription plan.",
      });
    }

    // Validate the billing cycle.
    if (!["monthly", "annual"].includes(billing_cycle)) {
      return res.status(400).json({
        success: false,
        message: "Billing cycle must be monthly or annual.",
      });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    // Prevent a registration token from creating duplicate subscriptions.
    const [existingSubscriptions] = await connection.execute(
      `SELECT id
       FROM business_subscriptions
       WHERE active_business_id = ?
       LIMIT 1
       FOR UPDATE`,
      [businessId]
    );

    if (existingSubscriptions.length > 0) {
      await connection.rollback();

      return res.status(409).json({
        success: false,
        message: "A subscription has already been created for this business.",
      });
    }

    // Confirm that the selected plan exists and is active.
    const plan = await getActiveSubscriptionPlanById(
      plan_id,
      connection
    );

    if (!plan) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: "The selected subscription plan is unavailable.",
      });
    }

    // Create the 14-day trial subscription.
    const subscriptionId = await createBusinessSubscription(
      {
        business_id: businessId,
        plan_id: plan.id,
        billing_cycle,
      },
      connection
    );

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: "Subscription plan selected successfully. Your 14-day free trial has started.",
      subscription: {
        id: subscriptionId,
        business_id: businessId,
        plan_id: plan.id,
        plan_name: plan.plan_name,
        billing_cycle,
        status: "trial",
        trial_days: 14,
      },
    });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error(
          "Subscription rollback error:",
          rollbackError.message
        );
      }
    }

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "A subscription has already been created for this business.",
      });
    }

    console.error("Subscription plan selection error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to select subscription plan. Please try again.",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
}

// Change the authenticated business's subscription plan.
export async function changeSubscriptionPlan(req, res) {
  let connection;

  try {
    const businessId = req.user?.business_id;
    const user = req.user;
    const { plan_id, billing_cycle = "monthly" } = req.body;

    if (!Number.isSafeInteger(businessId) || businessId <= 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid business authentication.",
      });
    }

    if (!Number.isSafeInteger(plan_id) || plan_id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid subscription plan.",
      });
    }

    if (!["monthly", "annual"].includes(billing_cycle)) {
      return res.status(400).json({
        success: false,
        message: "Billing cycle must be monthly or annual.",
      });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    const currentSubscription =
      await getBusinessSubscriptionForUpdate(
        businessId,
        connection
      );

    if (!currentSubscription) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: "No subscription was found for this business.",
      });
    }

    if (currentSubscription.pending_plan_id !== null) {
      await connection.rollback();

      return res.status(409).json({
        success: false,
        message:
          "A subscription plan change is already scheduled. Please wait until it takes effect before requesting another change.",
      });
    }

    const targetPlan = await getActiveSubscriptionPlanById(
      plan_id,
      connection
    );

    if (!targetPlan) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: "The selected subscription plan is unavailable.",
      });
    }

    // Avoid unnecessary changes.
    if (
      Number(currentSubscription.plan_id) === Number(targetPlan.id) &&
      currentSubscription.billing_cycle === billing_cycle
    ) {
      await connection.commit();

      return res.status(200).json({
        success: true,
        message: "Your business is already using this plan and billing cycle.",
        change_type: "no_change",
      });
    }

    const currentLevel = getSubscriptionPlanLevel(
      currentSubscription.plan_code
    );

    const targetLevel = getSubscriptionPlanLevel(
      targetPlan.plan_code
    );

    if (currentLevel === null || targetLevel === null) {
      throw new Error("An unsupported subscription plan was detected.");
    }

    // Check the employee limit before changing or scheduling a plan.
    const employeeCount = await countActiveBusinessEmployees(
      businessId,
      connection
    );

    if (
      targetPlan.max_employees !== null &&
      employeeCount > Number(targetPlan.max_employees)
    ) {
      await connection.rollback();

      return res.status(409).json({
        success: false,
        message:
          `This plan allows ${targetPlan.max_employees} active employees, but your business currently has ${employeeCount}. Deactivate excess employee accounts before selecting this plan.`,
        employee_count: employeeCount,
        employee_limit: targetPlan.max_employees,
      });
    }

    // Higher-tier upgrades require confirmed payment.
if (targetLevel > currentLevel) {
  await connection.rollback();

  return res.status(409).json({
    success: false,
    message:
      "Subscription upgrades require payment. Please use the M-Pesa payment option to complete your upgrade.",
    change_type: "payment_required",
    payment_endpoint: "/api/subscriptions/mpesa/stk-push",
  });
}

    // Downgrades and billing-cycle changes take effect
    // at the next subscription boundary.
    const scheduledDate =
      currentSubscription.scheduled_boundary_date;

    if (!scheduledDate) {
      await connection.rollback();

      return res.status(409).json({
        success: false,
        message:
          "A billing or trial end date is unavailable. This change cannot be scheduled safely.",
      });
    }

    await scheduleBusinessSubscriptionPlanChange(
      currentSubscription.subscription_id,
      targetPlan.id,
      billing_cycle,
      scheduledDate,
      connection
    );

    const isDowngrade = targetLevel < currentLevel;

    await createActivityLog(
      {
        business_id: businessId,
        user_id: user.id,
        employee_name: user.full_name,
        username: user.username,
        action: isDowngrade
          ? "SUBSCRIPTION_PLAN_DOWNGRADE_SCHEDULED"
          : "SUBSCRIPTION_BILLING_CYCLE_CHANGE_SCHEDULED",
        entity_type: "subscription",
        entity_id: currentSubscription.subscription_id,
        description:
          `Subscription change from ${currentSubscription.plan_name} (${currentSubscription.billing_cycle}) to ${targetPlan.plan_name} (${billing_cycle}) scheduled for ${scheduledDate}.`,
        ip_address: req.ip,
      },
      connection
    );

    await connection.commit();

    return res.status(200).json({
      success: true,
      message: isDowngrade
        ? "Your plan downgrade has been scheduled successfully."
        : "Your billing-cycle change has been scheduled successfully.",
      change_type: isDowngrade
        ? "scheduled_downgrade"
        : "scheduled_billing_cycle_change",
      current_plan: currentSubscription.plan_name,
      pending_plan: targetPlan.plan_name,
      billing_cycle,
      scheduled_change_date: scheduledDate,
    });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error(
          "Subscription plan-change rollback error:",
          rollbackError.message
        );
      }
    }

    console.error(
      "Subscription plan-change error:",
      error.message
    );

    return res.status(500).json({
      success: false,
      message: "Unable to change your subscription plan. Please try again.",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
}


// Initiate an M-Pesa STK Push for a subscription payment.
export async function initiateSubscriptionPayment(req, res) {
  let connection;
  let paymentId;

  try {
    const businessId = req.user?.business_id;
    const user = req.user;
    const { plan_id, billing_cycle = "monthly", phone_number } = req.body;

    if (!Number.isSafeInteger(businessId) || businessId <= 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid business authentication.",
      });
    }

    if (!Number.isSafeInteger(plan_id) || plan_id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid subscription plan.",
      });
    }

    if (!["monthly", "annual"].includes(billing_cycle)) {
      return res.status(400).json({
        success: false,
        message: "Billing cycle must be monthly or annual.",
      });
    }

    const phoneNumber = normalizeKenyanPhoneNumber(phone_number);

    if (!phoneNumber) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid Kenyan M-Pesa phone number.",
      });
    }

    const configError = validateSubscriptionDarajaConfig();

    if (configError) {
      console.error("Subscription Daraja configuration error:", configError);

      return res.status(503).json({
        success: false,
        message: "M-Pesa payments are temporarily unavailable.",
      });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    const subscription = await getBusinessSubscriptionForUpdate(
      businessId,
      connection
    );

    if (!subscription) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: "No subscription was found for this business.",
      });
    }

    if (Number(subscription.is_permanent) === 1) {
      await connection.rollback();

      return res.status(409).json({
        success: false,
        message: "This permanent subscription does not require payment.",
      });
    }

    if (subscription.pending_plan_id !== null) {
      await connection.rollback();

      return res.status(409).json({
        success: false,
        message:
          "A subscription change is already scheduled. Please wait until it takes effect before making a payment.",
      });
    }

    const plan = await getActiveSubscriptionPlanById(
      plan_id,
      connection
    );

    if (!plan) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: "The selected subscription plan is unavailable.",
      });
    }

    const employeeCount = await countActiveBusinessEmployees(
      businessId,
      connection
    );

    if (
      plan.max_employees !== null &&
      employeeCount > Number(plan.max_employees)
    ) {
      await connection.rollback();

      return res.status(409).json({
        success: false,
        message:
          `This plan allows ${plan.max_employees} active employees, but your business currently has ${employeeCount}. Deactivate excess employee accounts before selecting this plan.`,
        employee_count: employeeCount,
        employee_limit: plan.max_employees,
      });
    }

    const amount = Number(
      billing_cycle === "annual"
        ? plan.annual_price
        : plan.monthly_price
    );

    if (!Number.isFinite(amount) || amount <= 0) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: "The selected plan does not have a valid payment amount.",
      });
    }

    // Prevent multiple unresolved STK requests for this subscription.
    const [pendingPayments] = await connection.execute(
      `SELECT id
       FROM subscription_payments
       WHERE subscription_id = ?
         AND status = 'pending'
       LIMIT 1
       FOR UPDATE`,
      [subscription.subscription_id]
    );

    if (pendingPayments.length > 0) {
      await connection.rollback();

      return res.status(409).json({
        success: false,
        message:
          "A subscription payment is already pending. Please complete it before starting another payment.",
      });
    }

    paymentId = await createSubscriptionPayment(
      {
        businessId,
        subscriptionId: subscription.subscription_id,
        planId: plan.id,
        billingCycle: billing_cycle,
        amount,
        currency: plan.currency,
        phoneNumber,
      },
      connection
    );

    await connection.commit();

    // Send the STK Push after the pending payment has been committed.
    const stkResponse = await initiateSubscriptionStkPush({
      phoneNumber,
      amount,
      subscriptionPaymentId: paymentId,
    });

    connection = await db.getConnection();
    await connection.beginTransaction();

    const affectedRows = await updateSubscriptionPaymentStkDetails(
      paymentId,
      stkResponse.merchantRequestId,
      stkResponse.checkoutRequestId,
      connection
    );

    if (affectedRows !== 1) {
      throw new Error("Unable to save the M-Pesa STK request identifiers.");
    }

    await connection.commit();

    return res.status(200).json({
      success: true,
      message:
        stkResponse.customerMessage ||
        "M-Pesa payment request sent. Please check your phone.",
      payment_id: paymentId,
      checkout_request_id: stkResponse.checkoutRequestId,
      amount,
      currency: plan.currency,
      plan_name: plan.plan_name,
      billing_cycle,
    });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error(
          "Subscription payment rollback error:",
          rollbackError.message
        );
      }
    }

    console.error(
      "Subscription STK Push error:",
      error.message
    );

    return res.status(500).json({
      success: false,
      message:
        "Unable to initiate the subscription payment. Please check the payment status before retrying.",
      payment_id: paymentId || undefined,
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
}


// Receive and process an M-Pesa subscription payment callback.
export async function handleSubscriptionMpesaCallback(req, res) {
  let connection;

  try {

    console.info("Subscription M-Pesa callback received:", {
  timestamp: new Date().toISOString(),
  hasToken: typeof req.query.token === "string",
  hasBody: Boolean(req.body),
  hasStkCallback: Boolean(req.body?.Body?.stkCallback),
});
    // Authenticate the callback using the separate subscription token.
    if (!isValidSubscriptionCallbackToken(req.query.token)) {
      return res.status(401).json({
        success: false,
        message: "Invalid callback authentication.",
      });
    }

    const callback = req.body?.Body?.stkCallback;

    if (!callback?.CheckoutRequestID) {
      return res.status(400).json({
        success: false,
        message: "Invalid M-Pesa callback payload.",
      });
    }

    const {
      MerchantRequestID,
      CheckoutRequestID,
      ResultCode,
      ResultDesc,
      CallbackMetadata,
    } = callback;

    connection = await db.getConnection();
    await connection.beginTransaction();

    // Lock the payment record to prevent duplicate processing.
    const payment = await getSubscriptionPaymentForUpdate(
      CheckoutRequestID,
      connection
    );

    if (!payment) {
      await connection.rollback();

      console.error(
        "Subscription callback: payment not found.",
        CheckoutRequestID
      );

      return res.status(404).json({
        success: false,
        message: "Subscription payment not found.",
      });
    }

    // A completed payment must never extend the subscription twice.
    if (payment.status === "completed") {
      await connection.commit();

      return res.status(200).json({
        success: true,
        message: "Payment callback already processed.",
      });
    }

    if (payment.status !== "pending") {
      await connection.commit();

      return res.status(200).json({
        success: true,
        message: "Payment is already closed.",
      });
    }

    // Confirm that the callback belongs to the stored STK request.
    if (
      !payment.merchant_request_id ||
      payment.merchant_request_id !== MerchantRequestID ||
      payment.checkout_request_id !== CheckoutRequestID
    ) {
      throw new Error("M-Pesa request identifier mismatch.");
    }

    // A non-zero result means the customer did not complete payment.
    if (Number(ResultCode) !== 0) {
      await markSubscriptionPaymentFailed(
        payment.id,
        ResultCode,
        ResultDesc || "M-Pesa payment was not completed.",
        connection
      );

      await connection.commit();

      return res.status(200).json({
        success: true,
        message: "Unsuccessful payment callback recorded.",
      });
    }

    // Extract the successful payment metadata.
    const items = CallbackMetadata?.Item;

    if (!Array.isArray(items)) {
      throw new Error("Successful callback is missing payment metadata.");
    }

    const getMetadataValue = (name) =>
      items.find((item) => item.Name === name)?.Value;

    const amount = Number(getMetadataValue("Amount"));
    const receiptNumber = getMetadataValue("MpesaReceiptNumber");
    const callbackPhone = normalizeKenyanPhoneNumber(
      String(getMetadataValue("PhoneNumber") ?? "")
    );

    const expectedPhone = normalizeKenyanPhoneNumber(
      payment.phone_number
    );

    // Verify the amount, phone number and M-Pesa receipt.
    if (
      !Number.isFinite(amount) ||
      amount !== Number(payment.amount) ||
      !receiptNumber ||
      !callbackPhone ||
      callbackPhone !== expectedPhone
    ) {
      throw new Error(
        "M-Pesa callback amount, phone number or receipt verification failed."
      );
    }

    // Lock the business subscription before activating it.
    const subscription = await getBusinessSubscriptionForUpdate(
      payment.business_id,
      connection
    );

    if (
      !subscription ||
      Number(subscription.subscription_id) !== Number(payment.subscription_id) ||
      Number(subscription.is_permanent) === 1
    ) {
      throw new Error(
        "The subscription associated with this payment is invalid."
      );
    }

    // Record the verified payment.
    const completed = await markSubscriptionPaymentCompleted(
      {
        paymentId: payment.id,
        receiptNumber,
        resultCode: ResultCode,
        resultDescription: ResultDesc || "Payment completed successfully.",
        checkoutRequestId: CheckoutRequestID,
      },
      connection
    );

    if (completed !== 1) {
      throw new Error("Unable to confirm the subscription payment.");
    }

    // Activate or renew the exact plan and billing cycle purchased.
    const activated = await activateSubscriptionAfterPayment(
      {
        businessId: payment.business_id,
        subscriptionId: payment.subscription_id,
        planId: payment.plan_id,
        billingCycle: payment.billing_cycle,
      },
      connection
    );

    if (activated !== 1) {
      throw new Error("Unable to activate the paid subscription.");
    }

    await connection.commit();

    console.info(
      "Subscription payment successfully confirmed:",
      payment.id,
      receiptNumber
    );

    return res.status(200).json({
      success: true,
      message: "Subscription payment confirmed successfully.",
    });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error(
          "Subscription callback rollback error:",
          rollbackError.message
        );
      }
    }

    console.error(
      "Subscription M-Pesa callback error:",
      error.message
    );

    // A server error allows the callback to be investigated or retried.
    return res.status(500).json({
      success: false,
      message: "Unable to process the subscription payment callback.",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
}
