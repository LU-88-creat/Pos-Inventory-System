
import db from "../config/db.js";

// Retrieve subscription statistics for the platform dashboard.
export async function getPlatformSubscriptionStats() {
  const [rows] = await db.execute(
    `SELECT
       COUNT(*) AS total_subscriptions,
       SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active_subscriptions,
       SUM(CASE WHEN status = 'trial' THEN 1 ELSE 0 END) AS trial_subscriptions,
       SUM(CASE WHEN status = 'expired' THEN 1 ELSE 0 END) AS expired_subscriptions,
       SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled_subscriptions,
       SUM(CASE WHEN status = 'past_due' THEN 1 ELSE 0 END) AS past_due_subscriptions,
       SUM(CASE WHEN status = 'suspended' THEN 1 ELSE 0 END) AS suspended_subscriptions
     FROM business_subscriptions
     WHERE active_business_id IS NOT NULL`
  );

  const stats = rows[0];

  return {
    total: Number(stats.total_subscriptions || 0),
    active: Number(stats.active_subscriptions || 0),
    trial: Number(stats.trial_subscriptions || 0),
    expired: Number(stats.expired_subscriptions || 0),
    cancelled: Number(stats.cancelled_subscriptions || 0),
    pastDue: Number(stats.past_due_subscriptions || 0),
    suspended: Number(stats.suspended_subscriptions || 0),
  };
}

// Retrieve paginated business subscriptions with search and filters.
export async function getPlatformSubscriptions({
  search = "",
  status = "",
  planId = "",
  page = 1,
  limit = 10,
}) {
  const pageNumber = Math.max(1, Number(page) || 1);
  const pageLimit = Math.min(100, Math.max(1, Number(limit) || 10));
  const offset = (pageNumber - 1) * pageLimit;

  const conditions = ["bs.active_business_id IS NOT NULL"];
  const params = [];

  if (search.trim()) {
    conditions.push(
      "(b.business_name LIKE ? OR b.email LIKE ? OR b.phone LIKE ?)"
    );

    const searchValue = `%${search.trim()}%`;
    params.push(searchValue, searchValue, searchValue);
  }

  if (status) {
    conditions.push("bs.status = ?");
    params.push(status);
  }

  if (planId) {
    conditions.push("bs.plan_id = ?");
    params.push(Number(planId));
  }

  const whereClause = conditions.join(" AND ");

  const [countRows] = await db.execute(
    `SELECT COUNT(*) AS total
     FROM business_subscriptions bs
     INNER JOIN businesses b ON b.id = bs.business_id
     WHERE ${whereClause}`,
    params
  );

  const [rows] = await db.execute(
    `SELECT
       bs.id AS subscription_id,
       bs.business_id,
       b.business_name,
       b.email AS business_email,
       b.phone AS business_phone,
       b.currency AS business_currency,
       bs.plan_id,
       sp.plan_name,
       sp.plan_code,
       sp.monthly_price,
       sp.annual_price,
       sp.currency AS plan_currency,
       sp.max_employees,
       bs.billing_cycle,
       bs.status,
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
       bs.created_at
     FROM business_subscriptions bs
     INNER JOIN businesses b ON b.id = bs.business_id
     LEFT JOIN subscription_plans sp ON sp.id = bs.plan_id
     WHERE ${whereClause}
     ORDER BY bs.created_at DESC, bs.id DESC
     LIMIT ${pageLimit} OFFSET ${offset}`,
    params
  );

  const total = Number(countRows[0].total || 0);

  return {
    subscriptions: rows,
    pagination: {
      page: pageNumber,
      limit: pageLimit,
      total,
      totalPages: Math.ceil(total / pageLimit),
    },
  };
}

// Retrieve available subscription plans for filtering.
export async function getPlatformSubscriptionPlans() {
  const [rows] = await db.execute(
    `SELECT
       id,
       plan_code,
       plan_name,
       monthly_price,
       annual_price,
       currency,
       max_employees,
       is_active
     FROM subscription_plans
     ORDER BY monthly_price ASC, id ASC`
  );

  return rows;
}


/**
 * Immediately change a business subscription plan.
 * Preserves subscription status, billing cycle and period dates.
 */
export async function updatePlatformSubscriptionPlan({
  businessId,
  planId,
}) {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // Lock and retrieve the business's current subscription.
    const [subscriptionRows] = await connection.execute(
      `SELECT
         bs.id AS subscription_id,
         bs.plan_id,
         bs.billing_cycle,
         sp.plan_name,
         sp.plan_code
       FROM business_subscriptions bs
       LEFT JOIN subscription_plans sp
         ON sp.id = bs.plan_id
       WHERE bs.business_id = ?
         AND bs.active_business_id IS NOT NULL
       ORDER BY bs.created_at DESC, bs.id DESC
       LIMIT 1
       FOR UPDATE`,
      [businessId]
    );

    if (!subscriptionRows.length) {
      await connection.rollback();
      return { error: "SUBSCRIPTION_NOT_FOUND" };
    }

    const currentSubscription = subscriptionRows[0];

    // Confirm that the selected plan exists and is active.
    const [planRows] = await connection.execute(
      `SELECT
         id,
         plan_name,
         plan_code
       FROM subscription_plans
       WHERE id = ?
         AND is_active = 1
       LIMIT 1`,
      [planId]
    );

    if (!planRows.length) {
      await connection.rollback();
      return { error: "PLAN_NOT_FOUND" };
    }

    const newPlan = planRows[0];

    // Avoid unnecessary updates and duplicate audit entries.
    if (Number(currentSubscription.plan_id) === Number(planId)) {
      await connection.commit();

      return {
        changed: false,
        previousPlan: currentSubscription,
        newPlan,
      };
    }

    // Apply the new plan immediately.
    // Preserve billing cycle, status and subscription dates.
    // Clear any previously scheduled plan change.
    await connection.execute(
      `UPDATE business_subscriptions
       SET
         plan_id = ?,
         pending_plan_id = NULL,
         pending_billing_cycle = NULL,
         scheduled_change_date = NULL,
         updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [planId, currentSubscription.subscription_id]
    );

    await connection.commit();

    return {
      changed: true,
      previousPlan: currentSubscription,
      newPlan,
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
