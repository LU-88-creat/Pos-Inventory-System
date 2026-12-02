
import db from "../config/db.js";

// Record an activity performed by a platform administrator.
export async function createPlatformAuditLog({
  adminId = null,
  action,
  description = null,
  ipAddress = null,
}) {
  await db.execute(
    `INSERT INTO platform_audit_logs (
      admin_id,
      action,
      description,
      ip_address
    ) VALUES (?, ?, ?, ?)`,
    [adminId, action, description, ipAddress]
  );
}

// Retrieve platform audit logs with pagination and optional filters.
export async function getPlatformAuditLogs({
  search = "",
  action = "",
  page = 1,
  limit = 20,
}) {
    const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(
    100,
    Math.max(1, Number(limit) || 20)
  );

  const offset = (safePage - 1) * safeLimit;

  const conditions = [];
  const values = [];

  if (search) {
    conditions.push(
      `(pal.action LIKE ? OR pal.description LIKE ? OR pa.full_name LIKE ?)`
    );

    const searchValue = `%${search}%`;
    values.push(searchValue, searchValue, searchValue);
  }

  if (action) {
    conditions.push("pal.action = ?");
    values.push(action);
  }

  const whereClause = conditions.length
    ? `WHERE ${conditions.join(" AND ")}`
    : "";

  const [rows] = await db.execute(
    `SELECT
       pal.id,
       pal.admin_id,
       pa.full_name AS admin_name,
       pal.action,
       pal.description,
       pal.ip_address,
       pal.created_at
     FROM platform_audit_logs pal
     LEFT JOIN platform_admins pa
       ON pa.id = pal.admin_id
     ${whereClause}
          ORDER BY pal.created_at DESC, pal.id DESC
     LIMIT ${safeLimit} OFFSET ${offset}`,
    values
  );

  const [countRows] = await db.execute(
    `SELECT COUNT(*) AS total
     FROM platform_audit_logs pal
     LEFT JOIN platform_admins pa
       ON pa.id = pal.admin_id
     ${whereClause}`,
    values
  );

  const total = Number(countRows[0].total);

  return {
    logs: rows,
    pagination: {
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit),
    },
  };
}
