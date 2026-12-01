
import db from "../config/db.js";

// Retrieve platform-wide dashboard statistics.
export async function getPlatformDashboardStats() {
  const [businessRows] = await db.execute(`
    SELECT COUNT(*) AS total_businesses
    FROM businesses
  `);

  const [userRows] = await db.execute(`
    SELECT COUNT(*) AS total_users
    FROM users
  `);

  const [subscriptionRows] = await db.execute(`
    SELECT COUNT(*) AS active_subscriptions
    FROM business_subscriptions
    WHERE status = 'active'
      AND active_business_id IS NOT NULL
  `);

  const [ticketRows] = await db.execute(`
    SELECT COUNT(*) AS open_tickets
    FROM support_tickets
    WHERE status IN ('open', 'in_progress')
  `);

  return {
    totalBusinesses: Number(businessRows[0].total_businesses),
    totalUsers: Number(userRows[0].total_users),
    activeSubscriptions: Number(subscriptionRows[0].active_subscriptions),
    openTickets: Number(ticketRows[0].open_tickets),
  };
}
