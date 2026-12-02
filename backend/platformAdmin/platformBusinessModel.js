
import db from "../config/db.js";

// Retrieve businesses with pagination, search and status filters.
export async function getPlatformBusinesses({
  search = "",
  status = "",
  page = 1,
  limit = 10,
}) {
  const currentPage = Math.max(1, Number(page) || 1);
  const pageLimit = Math.min(100, Math.max(1, Number(limit) || 10));
  const offset = (currentPage - 1) * pageLimit;

  const conditions = [];
  const params = [];

  // Search by business name, email or phone.
  if (search.trim()) {
    conditions.push(`
      (
        business_name LIKE ?
        OR email LIKE ?
        OR phone LIKE ?
      )
    `);

    const searchTerm = `%${search.trim()}%`;
    params.push(searchTerm, searchTerm, searchTerm);
  }

  // Filter by subscription status.
  const allowedStatuses = [
    "trial",
    "active",
    "expired",
    "suspended",
    "cancelled",
  ];

  if (status && allowedStatuses.includes(status)) {
    conditions.push("subscription_status = ?");
    params.push(status);
  }

  const whereClause = conditions.length
    ? `WHERE ${conditions.join(" AND ")}`
    : "";

  // Retrieve total matching business records.
  const [countRows] = await db.execute(
    `SELECT COUNT(*) AS total
     FROM businesses
     ${whereClause}`,
    params
  );

  // Retrieve the current page of businesses.
  const [businesses] = await db.execute(
  `SELECT
     id,
     business_name,
     phone,
     email,
     address,
     currency,
     subscription_status,
     is_active,
     created_at
   FROM businesses
   ${whereClause}
   ORDER BY created_at DESC, id DESC
   LIMIT ${pageLimit} OFFSET ${offset}`,
  params
);

  return {
    businesses,
    pagination: {
      total: Number(countRows[0].total),
      page: currentPage,
      limit: pageLimit,
      totalPages: Math.ceil(
        Number(countRows[0].total) / pageLimit
      ),
    },
  };
}


// Retrieve the current business status and update it.
export async function updatePlatformBusinessStatus(businessId, isActive) {
  const [result] = await db.execute(
    `UPDATE businesses
     SET is_active = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [isActive ? 1 : 0, businessId]
  );

  return result.affectedRows > 0;
}
