import { query } from "../config/db.js";
import { PUBLIC_USER_COLUMNS } from "./userModel.js";

export async function logAction(client, { admin_id, action_type, target_type, target_id, reason }) {
  await client.query(
    `INSERT INTO admin_actions (admin_id, action_type, target_type, target_id, reason) VALUES ($1, $2, $3, $4, $5)`,
    [admin_id, action_type, target_type, target_id, reason ?? null]
  );
}

export async function listUsers({ role, status, q, limit, offset }) {
  const where = [];
  const params = [];
  if (role) { params.push(role); where.push(`u.role = $${params.length}`); }
  if (status) { params.push(status); where.push(`u.account_status = $${params.length}`); }
  if (q) { params.push(`%${q}%`); where.push(`(u.full_name ILIKE $${params.length} OR u.email ILIKE $${params.length} OR u.phone ILIKE $${params.length})`); }
  params.push(limit, offset);
  const { rows } = await query(
    `SELECT ${PUBLIC_USER_COLUMNS}, d.blood_group, count(*) OVER() AS total_count
       FROM users u LEFT JOIN donor_profiles d ON d.user_id = u.user_id
      ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
      ORDER BY u.created_at DESC
      LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  return rows;
}

export async function setUserStatus(client, userId, action) {
  const sql = {
    verify: `UPDATE users SET is_verified = TRUE, account_status = 'active' WHERE user_id = $1`,
    block: `UPDATE users SET account_status = 'blocked', token_version = token_version + 1 WHERE user_id = $1`,
    unblock: `UPDATE users SET account_status = 'active' WHERE user_id = $1`,
  }[action];
  await client.query(sql, [userId]);
}

export async function listActions(limit = 50) {
  const { rows } = await query(
    `SELECT a.action_id, a.action_type, a.target_type, a.target_id, a.reason, a.created_at,
            u.full_name AS admin_name
       FROM admin_actions a JOIN users u ON u.user_id = a.admin_id
      ORDER BY a.created_at DESC LIMIT $1`,
    [limit]
  );
  return rows;
}

export async function dashboardStats() {
  const { rows } = await query(`
    SELECT
      (SELECT count(*) FROM users)                                        AS total_users,
      (SELECT count(*) FROM users WHERE role = 'donor')                   AS total_donors,
      (SELECT count(*) FROM users WHERE role = 'requester')               AS total_requesters,
      (SELECT count(*) FROM users WHERE account_status = 'blocked')       AS blocked_users,
      (SELECT count(*) FROM users WHERE NOT is_verified AND role <> 'admin') AS unverified_users,
      (SELECT count(*) FROM blood_requests)                               AS total_requests,
      (SELECT count(*) FROM blood_requests WHERE status IN ('open','in_progress')) AS active_requests,
      (SELECT count(*) FROM blood_requests WHERE status = 'fulfilled')    AS fulfilled_requests,
      (SELECT count(*) FROM donations)                                    AS total_donations,
      (SELECT count(*) FROM hospitals WHERE status = 'pending')           AS pending_hospitals`);
  return rows[0];
}

export async function bloodGroupStats() {
  const { rows } = await query(`
    SELECT g.blood_group,
           count(d.donor_id) AS donors,
           count(d.donor_id) FILTER (WHERE d.is_available AND (d.next_eligible_date IS NULL OR d.next_eligible_date <= CURRENT_DATE)) AS eligible_donors,
           (SELECT count(*) FROM blood_requests r WHERE r.blood_group = g.blood_group AND r.status IN ('open','in_progress')) AS active_requests
      FROM unnest(enum_range(NULL::blood_group_type)) AS g(blood_group)
      LEFT JOIN (donor_profiles d JOIN users u ON u.user_id = d.user_id AND u.account_status = 'active')
             ON d.blood_group = g.blood_group
     GROUP BY g.blood_group
     ORDER BY g.blood_group`);
  return rows;
}
