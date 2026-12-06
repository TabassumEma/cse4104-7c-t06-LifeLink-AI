import { query } from "../config/db.js";

// notifications: [{ user_id, request_id, type, title, message }]
export async function createMany(client, notifications) {
  if (!notifications.length) return;
  const values = [];
  const params = [];
  notifications.forEach((n, i) => {
    const b = i * 5;
    values.push(`($${b + 1}, $${b + 2}, $${b + 3}, $${b + 4}, $${b + 5})`);
    params.push(n.user_id, n.request_id ?? null, n.type, n.title, n.message);
  });
  await client.query(
    `INSERT INTO notifications (user_id, request_id, type, title, message) VALUES ${values.join(", ")}`,
    params
  );
}

export async function listForUser(userId, { unreadOnly, limit, offset }) {
  const { rows } = await query(
    `SELECT notification_id, request_id, type, title, message, channel, is_read, sent_at,
            count(*) OVER() AS total_count,
            count(*) FILTER (WHERE NOT is_read) OVER() AS unread_count
       FROM notifications
      WHERE user_id = $1 ${unreadOnly ? "AND NOT is_read" : ""}
      ORDER BY sent_at DESC, notification_id DESC
      LIMIT $2 OFFSET $3`,
    [userId, limit, offset]
  );
  return rows;
}

export async function markRead(userId, notificationId) {
  const { rows } = await query(
    `UPDATE notifications SET is_read = TRUE WHERE notification_id = $1 AND user_id = $2
     RETURNING notification_id, is_read`,
    [notificationId, userId]
  );
  return rows[0];
}

export async function markAllRead(userId) {
  const { rowCount } = await query(`UPDATE notifications SET is_read = TRUE WHERE user_id = $1 AND NOT is_read`, [userId]);
  return rowCount;
}
