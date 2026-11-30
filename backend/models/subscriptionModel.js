
import db from "../config/db.js";


// Retrieve the current subscription, plan, and enabled features for a business.
export async function getBusinessSubscription(businessId) {
  const [rows] = await db.execute(
    `SELECT
       bs.id AS subscription_id,
       bs.business_id,
       bs.plan_id,
       bs.status,
       bs.is_permanent,
       bs.billing_cycle,
       bs.start_date,
       bs.trial_ends_at,
       bs.current_period_start,
       bs.current_period_end,
       bs.grace_period_ends_at,
       sp.plan_code,
       sp.plan_name,
       sp.max_employees,
       bs.pending_plan_id,
       bs.pending_billing_cycle,
       bs.scheduled_change_date,
       pending_sp.plan_name AS pending_plan_name,
       CASE
  -- Permanent active subscriptions, such as the demo account.
  WHEN bs.status = 'active'
    AND bs.is_permanent = 1
    THEN 1

  -- Ordinary active subscriptions must not be expired.
  WHEN bs.status = 'active'
    AND bs.current_period_end IS NOT NULL
    AND bs.current_period_end >= CURRENT_DATE()
    THEN 1

  -- Trial subscriptions are accessible only before expiry.
  WHEN bs.status = 'trial'
    AND bs.trial_ends_at IS NOT NULL
    AND bs.trial_ends_at >= CURRENT_TIMESTAMP
    THEN 1

  ELSE 0
END AS has_access,
       COALESCE(
         (
           SELECT JSON_ARRAYAGG(spf.feature_code)
           FROM subscription_plan_features spf
           WHERE spf.plan_id = bs.plan_id
             AND spf.is_enabled = 1
         ),
         JSON_ARRAY()
       ) AS enabled_features
     FROM business_subscriptions bs
     INNER JOIN subscription_plans sp
       ON sp.id = bs.plan_id
     LEFT JOIN subscription_plans pending_sp
       ON pending_sp.id = bs.pending_plan_id
     WHERE bs.active_business_id = ?
     LIMIT 1`,
    [businessId]
  );

  const subscription = rows[0] || null;

  if (!subscription) {
    return null;
  }

  if (typeof subscription.enabled_features === "string") {
    subscription.enabled_features = JSON.parse(
      subscription.enabled_features
    );
  }

  return subscription;
}


// Retrieve all active subscription plans with their configured features.
export async function getActiveSubscriptionPlans(connection = db) {
  const [rows] = await connection.execute(
    `SELECT
       sp.id,
       sp.plan_code,
       sp.plan_name,
       sp.description,
       sp.monthly_price,
       sp.annual_price,
       sp.currency,
       sp.max_employees,
       spf.feature_code,
       spf.feature_name,
       spf.is_enabled
     FROM subscription_plans sp
     LEFT JOIN subscription_plan_features spf
       ON spf.plan_id = sp.id
     WHERE sp.is_active = 1
     ORDER BY sp.id ASC, spf.id ASC`
  );

  const plans = new Map();

  for (const row of rows) {
    if (!plans.has(row.id)) {
      plans.set(row.id, {
        id: row.id,
        plan_code: row.plan_code,
        plan_name: row.plan_name,
        description: row.description,
        monthly_price: row.monthly_price,
        annual_price: row.annual_price,
        currency: row.currency,
        max_employees: row.max_employees,
        features: [],
      });
    }

    if (row.feature_code) {
      plans.get(row.id).features.push({
        feature_code: row.feature_code,
        feature_name: row.feature_name,
        is_enabled: row.is_enabled,
      });
    }
  }

  return Array.from(plans.values());
}

// Retrieve one active subscription plan by ID.
export async function getActiveSubscriptionPlanById(
  planId,
  connection = db
) {
  const [rows] = await connection.execute(
    `SELECT
       id,
       plan_code,
       plan_name,
       description,
       monthly_price,
       annual_price,
       currency,
       max_employees
     FROM subscription_plans
     WHERE id = ?
       AND is_active = 1
     LIMIT 1`,
    [planId]
  );

  return rows[0] || null;
}


// Create an initial subscription for a newly registered business.
export async function createBusinessSubscription(
  {
    business_id,
    plan_id,
    billing_cycle = "monthly",
  },
  connection = db
) {
  const [result] = await connection.execute(
    `INSERT INTO business_subscriptions (
       business_id,
       active_business_id,
       plan_id,
       billing_cycle,
       status,
       start_date,
       trial_ends_at
     )
     VALUES (
       ?, ?, ?, ?, 'trial',
       CURRENT_DATE(),
       DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 14 DAY)
     )`,
    [
      business_id,
      business_id,
      plan_id,
      billing_cycle,
    ]
  );

  return result.insertId;
}

// Retrieve a business subscription and lock it during a transaction.
export async function getBusinessSubscriptionForUpdate(
  businessId,
  connection
) {
  const [rows] = await connection.execute(
    `SELECT
       bs.id AS subscription_id,
       bs.business_id,
       bs.plan_id,
       bs.billing_cycle,
       bs.status,
       bs.is_permanent,
       bs.trial_ends_at,
       bs.current_period_start,
       bs.current_period_end,
       DATE_FORMAT(
        CASE
          WHEN bs.status = 'trial' THEN bs.trial_ends_at
          ELSE bs.current_period_end
        END,
        '%Y-%m-%d'
      ) AS scheduled_boundary_date,
       bs.pending_plan_id,
       bs.pending_billing_cycle,
       bs.scheduled_change_date,
       sp.plan_code,
       sp.plan_name,
       sp.max_employees
     FROM business_subscriptions bs
     INNER JOIN subscription_plans sp
       ON sp.id = bs.plan_id
     WHERE bs.active_business_id = ?
     LIMIT 1
     FOR UPDATE`,
    [businessId]
  );

  return rows[0] || null;
}

// Count active employees belonging to a business.
export async function countActiveBusinessEmployees(
  businessId,
  connection
) {
  const [rows] = await connection.execute(
    `SELECT COUNT(*) AS employee_count
     FROM users
     WHERE business_id = ?
       AND is_active = 1`,
    [businessId]
  );

  return Number(rows[0].employee_count);
}

// Compare subscription plan levels.
export function getSubscriptionPlanLevel(planCode) {
  const planLevels = {
    STARTER: 1,
    BUSINESS: 2,
    ENTERPRISE: 3,
  };

  return planLevels[planCode] ?? null;
}

// Apply an immediate subscription plan change.
export async function updateBusinessSubscriptionPlan(
  subscriptionId,
  planId,
  billingCycle,
  connection
) {
  const [result] = await connection.execute(
    `UPDATE business_subscriptions
     SET
       plan_id = ?,
       billing_cycle = ?,
       pending_plan_id = NULL,
       pending_billing_cycle = NULL,
       scheduled_change_date = NULL,
       updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [
      planId,
      billingCycle,
      subscriptionId,
    ]
  );

  return result.affectedRows;
}

// Schedule a subscription downgrade for the next billing boundary.
export async function scheduleBusinessSubscriptionPlanChange(
  subscriptionId,
  planId,
  billingCycle,
  scheduledChangeDate,
  connection
) {
  const [result] = await connection.execute(
    `UPDATE business_subscriptions
     SET
       pending_plan_id = ?,
       pending_billing_cycle = ?,
       scheduled_change_date = ?,
       updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [
      planId,
      billingCycle,
      scheduledChangeDate,
      subscriptionId,
    ]
  );

  return result.affectedRows;
}

// Apply a scheduled subscription plan change.
export async function applyScheduledBusinessSubscriptionPlanChange(
  subscriptionId,
  connection
) {
  const [result] = await connection.execute(
    `UPDATE business_subscriptions
     SET
       plan_id = pending_plan_id,
       billing_cycle = pending_billing_cycle,
       pending_plan_id = NULL,
       pending_billing_cycle = NULL,
       scheduled_change_date = NULL,
       updated_at = CURRENT_TIMESTAMP
     WHERE id = ?
       AND pending_plan_id IS NOT NULL
       AND scheduled_change_date IS NOT NULL
       AND scheduled_change_date <= CURRENT_DATE()`,
    [subscriptionId]
  );

  return result.affectedRows;
}

// Create a pending M-Pesa subscription payment.
export async function createSubscriptionPayment(
  {
    businessId,
    subscriptionId,
    planId,
    billingCycle,
    amount,
    currency = "KES",
    phoneNumber,
  },
  connection
) {
  const [result] = await connection.execute(
    `INSERT INTO subscription_payments (
       business_id,
       subscription_id,
       plan_id,
       billing_cycle,
       amount,
       currency,
       payment_method,
       phone_number,
       status
     )
     VALUES (?, ?, ?, ?, ?, ?, 'mpesa', ?, 'pending')`,
    [
      businessId,
      subscriptionId,
      planId,
      billingCycle,
      amount,
      currency,
      phoneNumber,
    ]
  );

  return result.insertId;
}


// Save the Daraja STK request identifiers for a subscription payment.
export async function updateSubscriptionPaymentStkDetails(
  paymentId,
  merchantRequestId,
  checkoutRequestId,
  connection
) {
  const [result] = await connection.execute(
    `UPDATE subscription_payments
     SET
       merchant_request_id = ?,
       checkout_request_id = ?,
       updated_at = CURRENT_TIMESTAMP
     WHERE id = ?
       AND status = 'pending'`,
    [
      merchantRequestId,
      checkoutRequestId,
      paymentId,
    ]
  );

  return result.affectedRows;
}

// Retrieve a subscription payment by its Daraja checkout request ID.
export async function getSubscriptionPaymentByCheckoutId(
  checkoutRequestId,
  connection = db
) {
  const [rows] = await connection.execute(
    `SELECT *
     FROM subscription_payments
     WHERE checkout_request_id = ?
     LIMIT 1`,
    [checkoutRequestId]
  );

  return rows[0] || null;
}


// Retrieve and lock a subscription payment during callback processing.
export async function getSubscriptionPaymentForUpdate(
  checkoutRequestId,
  connection
) {
  const [rows] = await connection.execute(
    `SELECT *
     FROM subscription_payments
     WHERE checkout_request_id = ?
     LIMIT 1
     FOR UPDATE`,
    [checkoutRequestId]
  );

  return rows[0] || null;
}


// Mark a subscription payment as failed.
export async function markSubscriptionPaymentFailed(
  paymentId,
  resultCode,
  resultDescription,
  connection
) {
  const [result] = await connection.execute(
    `UPDATE subscription_payments
     SET
       status = 'failed',
       result_code = ?,
       result_description = ?,
       updated_at = CURRENT_TIMESTAMP
     WHERE id = ?
       AND status = 'pending'`,
    [
      String(resultCode),
      resultDescription,
      paymentId,
    ]
  );

  return result.affectedRows;
}


// Mark a verified M-Pesa subscription payment as completed.
export async function markSubscriptionPaymentCompleted(
  {
    paymentId,
    receiptNumber,
    resultCode,
    resultDescription,
    checkoutRequestId,
  },
  connection
) {
  const [result] = await connection.execute(
    `UPDATE subscription_payments
     SET
       status = 'completed',
       result_code = ?,
       result_description = ?,
       mpesa_receipt_number = ?,
       transaction_id = ?,
       paid_at = CURRENT_TIMESTAMP,
       confirmed_at = CURRENT_TIMESTAMP,
       updated_at = CURRENT_TIMESTAMP
     WHERE id = ?
       AND status = 'pending'`,
    [
      String(resultCode),
      resultDescription,
      receiptNumber,
      checkoutRequestId,
      paymentId,
    ]
  );

  return result.affectedRows;
}


// Activate or renew a subscription after verified payment.
export async function activateSubscriptionAfterPayment(
  {
    businessId,
    subscriptionId,
    planId,
    billingCycle,
  },
  connection
) {
  const [result] = await connection.execute(
    `UPDATE business_subscriptions
     SET
       plan_id = ?,
       billing_cycle = ?,

       current_period_start = CASE
         WHEN status = 'trial'
           AND trial_ends_at >= CURRENT_TIMESTAMP
           THEN DATE(trial_ends_at)

         WHEN status = 'active'
           AND current_period_end IS NOT NULL
           AND current_period_end >= CURRENT_DATE()
           THEN DATE_ADD(current_period_end, INTERVAL 1 DAY)

         ELSE CURRENT_DATE()
       END,

       current_period_end = CASE
         WHEN status = 'trial'
           AND trial_ends_at >= CURRENT_TIMESTAMP
           THEN
             CASE
               WHEN ? = 'annual'
                 THEN DATE_SUB(
                   DATE_ADD(DATE(trial_ends_at), INTERVAL 1 YEAR),
                   INTERVAL 1 DAY
                 )
               ELSE DATE_SUB(
                 DATE_ADD(DATE(trial_ends_at), INTERVAL 1 MONTH),
                 INTERVAL 1 DAY
               )
             END

         WHEN status = 'active'
           AND current_period_end IS NOT NULL
           AND current_period_end >= CURRENT_DATE()
           THEN
             CASE
               WHEN ? = 'annual'
                 THEN DATE_ADD(current_period_end, INTERVAL 1 YEAR)
               ELSE DATE_ADD(current_period_end, INTERVAL 1 MONTH)
             END

         ELSE
           CASE
             WHEN ? = 'annual'
               THEN DATE_SUB(
                 DATE_ADD(CURRENT_DATE(), INTERVAL 1 YEAR),
                 INTERVAL 1 DAY
               )
             ELSE DATE_SUB(
               DATE_ADD(CURRENT_DATE(), INTERVAL 1 MONTH),
               INTERVAL 1 DAY
             )
           END
       END,

       status = 'active',
       grace_period_ends_at = NULL,
       updated_at = CURRENT_TIMESTAMP

     WHERE id = ?
       AND business_id = ?
       AND is_permanent = 0`,
    [
      planId,
      billingCycle,
      billingCycle,
      billingCycle,
      subscriptionId,
      businessId,
    ]
  );

  return result.affectedRows;
}
