
import db from "../config/db.js";

// Retrieve detailed information about a business.
export async function getPlatformBusinessDetails(businessId) {
  // Retrieve business information.
  const [businessRows] = await db.execute(
    `SELECT
       id,
       business_name,
       phone,
       email,
       address,
       currency,
       subscription_status,
       is_active,
       created_at,
       updated_at
     FROM businesses
     WHERE id = ?
     LIMIT 1`,
    [businessId]
  );

  if (!businessRows.length) {
    return null;
  }

  // Retrieve subscription and plan information.
  const [subscriptionRows] = await db.execute(
    `SELECT
       bs.id AS subscription_id,
       bs.status,
       bs.billing_cycle,
       bs.start_date,
       bs.trial_ends_at,
       bs.current_period_start,
       bs.current_period_end,
       bs.grace_period_ends_at,
       bs.cancelled_at,
       bs.is_permanent,
       bs.pending_plan_id,
       bs.pending_billing_cycle,
       bs.scheduled_change_date,
       sp.id AS plan_id,
       sp.plan_code,
       sp.plan_name,
       sp.monthly_price,
       sp.annual_price,
       sp.currency AS plan_currency,
       sp.max_employees
     FROM business_subscriptions bs
     LEFT JOIN subscription_plans sp
       ON sp.id = bs.plan_id
     WHERE bs.business_id = ?
     ORDER BY bs.created_at DESC, bs.id DESC
     LIMIT 1`,
    [businessId]
  );

  // Count registered users for this business.
  const [userRows] = await db.execute(
    `SELECT COUNT(*) AS total_users
     FROM users
     WHERE business_id = ?`,
    [businessId]
  );

  // Count completed subscription payments.
  const [paymentRows] = await db.execute(
    `SELECT
       COUNT(*) AS total_payments,
       COALESCE(SUM(amount), 0) AS total_paid
     FROM subscription_payments
     WHERE business_id = ?
       AND status = 'completed'`,
    [businessId]
  );

  // Retrieve recent subscription payment history.
  const [payments] = await db.execute(
    `SELECT
       id,
       amount,
       currency,
       payment_method,
       phone_number,
       mpesa_receipt_number,
       payment_reference,
       status,
       paid_at,
       created_at
     FROM subscription_payments
     WHERE business_id = ?
     ORDER BY created_at DESC, id DESC
     LIMIT 10`,
    [businessId]
  );

  return {
    business: businessRows[0],
    subscription: subscriptionRows[0] || null,
    users: {
      total: Number(userRows[0].total_users),
    },
    payments: {
      total: Number(paymentRows[0].total_payments),
      totalPaid: Number(paymentRows[0].total_paid),
      history: payments,
    },
  };
}
