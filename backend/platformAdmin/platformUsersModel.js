
import db from "../config/db.js";

// Retrieve all business users across Lux.
export async function getPlatformUsers({
  search = "",
  role = "",
  status = "",
  page = 1,
  limit = 10,
}) {
  const currentPage = Math.max(1, Number(page) || 1);
  const pageLimit = Math.min(100, Math.max(1, Number(limit) || 10));
  const offset = (currentPage - 1) * pageLimit;

  const conditions = [];
  const values = [];

  if (search.trim()) {
    conditions.push(`(
      u.full_name LIKE ?
      OR u.username LIKE ?
      OR u.email LIKE ?
      OR b.business_name LIKE ?
      OR b.email LIKE ?
    )`);

    const searchValue = `%${search.trim()}%`;

    values.push(
      searchValue,
      searchValue,
      searchValue,
      searchValue,
      searchValue
    );
  }

  if (role) {
    conditions.push("u.role = ?");
    values.push(role);
  }

  if (status === "active") {
    conditions.push("u.is_active = 1");
  } else if (status === "inactive") {
    conditions.push("u.is_active = 0");
  }

  const whereClause = conditions.length
    ? `WHERE ${conditions.join(" AND ")}`
    : "";

  const [countRows] = await db.execute(
    `SELECT COUNT(*) AS total
     FROM users u
     INNER JOIN businesses b ON b.id = u.business_id
     ${whereClause}`,
    values
  );

  const total = Number(countRows[0].total);

  const [users] = await db.execute(
    `SELECT
       u.id,
       u.full_name,
       u.username,
       u.email,
       u.role,
       u.is_active,
       u.created_at,
       u.business_id,
       b.business_name,
       b.email AS business_email
     FROM users u
     INNER JOIN businesses b ON b.id = u.business_id
     ${whereClause}
     ORDER BY u.created_at DESC, u.id DESC
     LIMIT ${pageLimit} OFFSET ${offset}`,
    values
  );

  return {
    users,
    pagination: {
      total,
      page: currentPage,
      limit: pageLimit,
      totalPages: Math.ceil(total / pageLimit),
    },
  };
}
