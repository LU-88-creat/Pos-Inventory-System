
import db from "../config/db.js";

// Retrieve support tickets across all Lux businesses.
export async function getPlatformSupportTickets({
  search = "",
  status = "",
  priority = "",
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
      st.subject LIKE ?
      OR st.description LIKE ?
      OR b.business_name LIKE ?
      OR b.email LIKE ?
    )`);

    const searchValue = `%${search.trim()}%`;

    values.push(
      searchValue,
      searchValue,
      searchValue,
      searchValue
    );
  }

  if (status) {
    conditions.push("st.status = ?");
    values.push(status);
  }

  if (priority) {
    conditions.push("st.priority = ?");
    values.push(priority);
  }

  const whereClause = conditions.length
    ? `WHERE ${conditions.join(" AND ")}`
    : "";

  const [countRows] = await db.execute(
    `SELECT COUNT(*) AS total
     FROM support_tickets st
     INNER JOIN businesses b ON b.id = st.business_id
     ${whereClause}`,
    values
  );

  const total = Number(countRows[0].total);

  const [tickets] = await db.execute(
    `SELECT
       st.id,
       st.business_id,
       st.subject,
       st.description,
       st.priority,
       st.status,
       st.assigned_admin_id,
       st.created_at,
       st.updated_at,
       b.business_name,
       b.email AS business_email,
       (
         SELECT COUNT(*)
         FROM support_ticket_replies str
         WHERE str.ticket_id = st.id
       ) AS reply_count
     FROM support_tickets st
     INNER JOIN businesses b ON b.id = st.business_id
     ${whereClause}
     ORDER BY
       CASE st.priority
         WHEN 'urgent' THEN 1
         WHEN 'high' THEN 2
         WHEN 'normal' THEN 3
         WHEN 'low' THEN 4
       END,
       st.created_at DESC,
       st.id DESC
     LIMIT ${pageLimit} OFFSET ${offset}`,
    values
  );

  return {
    tickets,
    pagination: {
      total,
      page: currentPage,
      limit: pageLimit,
      totalPages: Math.ceil(total / pageLimit),
    },
  };
}


// Retrieve one support ticket and its conversation.
export async function getPlatformSupportTicketById(ticketId) {
  const [ticketRows] = await db.execute(
    `SELECT
       st.id,
       st.business_id,
       st.subject,
       st.description,
       st.priority,
       st.status,
       st.assigned_admin_id,
       st.created_at,
       st.updated_at,
       b.business_name,
       b.email AS business_email,
       pa.full_name AS assigned_admin_name
     FROM support_tickets st
     INNER JOIN businesses b ON b.id = st.business_id
     LEFT JOIN platform_admins pa
       ON pa.id = st.assigned_admin_id
     WHERE st.id = ?
     LIMIT 1`,
    [ticketId]
  );

  if (ticketRows.length === 0) {
    return null;
  }

  const [replies] = await db.execute(
    `SELECT
       r.id,
       r.ticket_id,
       r.sender_type,
       r.sender_id,
       r.message,
       r.created_at,
       CASE
         WHEN r.sender_type = 'platform_admin'
           THEN pa.full_name
         WHEN r.sender_type = 'business_user'
           THEN COALESCE(u.full_name, u.username, 'Business user')
         ELSE 'Unknown sender'
       END AS sender_name
     FROM support_ticket_replies r
     LEFT JOIN platform_admins pa
       ON pa.id = r.sender_id
       AND r.sender_type = 'platform_admin'
     LEFT JOIN users u
       ON u.id = r.sender_id
       AND r.sender_type = 'business_user'
     WHERE r.ticket_id = ?
     ORDER BY r.created_at ASC, r.id ASC`,
    [ticketId]
  );

  return {
    ...ticketRows[0],
    replies,
  };
}

// Add a reply from a platform administrator.
export async function createPlatformAdminTicketReply({
  ticketId,
  adminId,
  message,
}) {
  const [result] = await db.execute(
    `INSERT INTO support_ticket_replies (
       ticket_id,
       sender_type,
       sender_id,
       message
     )
     VALUES (?, 'platform_admin', ?, ?)`,
    [ticketId, adminId, message]
  );

  return result.insertId;
}


 // Update a support ticket's status.
export async function updatePlatformSupportTicketStatus({
  ticketId,
  status,
}) {
  const [result] = await db.execute(
    `UPDATE support_tickets
     SET status = ?
     WHERE id = ?`,
    [status, ticketId]
  );

  return result.affectedRows > 0;
}


// Retrieve active platform administrators for ticket assignment.
export async function getAvailablePlatformAdmins() {
  const [admins] = await db.execute(
    `SELECT
       id,
       full_name,
       email,
       role
     FROM platform_admins
     WHERE is_active = 1
     ORDER BY full_name ASC`
  );

  return admins;
}

// Assign a support ticket to a platform administrator.
export async function assignPlatformSupportTicket({
  ticketId,
  adminId,
}) {
  const [result] = await db.execute(
    `UPDATE support_tickets
     SET assigned_admin_id = ?
     WHERE id = ?`,
    [adminId, ticketId]
  );

  return result.affectedRows > 0;
}
