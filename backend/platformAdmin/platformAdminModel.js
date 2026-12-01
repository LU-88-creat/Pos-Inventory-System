
import db from "../config/db.js";

// Find a platform administrator by email.
export async function getPlatformAdminByEmail(email) {
  const [rows] = await db.execute(
    `SELECT
       id,
       full_name,
       email,
       password,
       role,
       is_active,
       last_login
     FROM platform_admins
     WHERE email = ?
     LIMIT 1`,
    [email]
  );

  return rows[0] || null;
}

// Find a platform administrator by ID.
export async function getPlatformAdminById(id) {
  const [rows] = await db.execute(
    `SELECT
       id,
       full_name,
       email,
       role,
       is_active,
       last_login
     FROM platform_admins
     WHERE id = ?
     LIMIT 1`,
    [id]
  );

  return rows[0] || null;
}

// Update the administrator's last login time.
export async function updatePlatformAdminLastLogin(id) {
  await db.execute(
    `UPDATE platform_admins
     SET last_login = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [id]
  );
}
