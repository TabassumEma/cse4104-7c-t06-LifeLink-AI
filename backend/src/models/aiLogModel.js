import { query } from "../config/db.js";

export async function create({ request_id, user_id, task, status, latency_ms, error_message }) {
  await query(
    `INSERT INTO ai_logs (request_id, user_id, task, status, latency_ms, error_message) VALUES ($1, $2, $3, $4, $5, $6)`,
    [request_id ?? null, user_id, task, status, latency_ms, error_message ?? null]
  );
}

export async function list(limit = 50) {
  const { rows } = await query(
    `SELECT l.log_id, l.request_id, l.task, l.status, l.latency_ms, l.error_message, l.created_at, u.full_name AS user_name
       FROM ai_logs l JOIN users u ON u.user_id = l.user_id
      ORDER BY l.created_at DESC, l.log_id DESC LIMIT $1`,
    [limit]
  );
  return rows;
}

export async function summary() {
  const { rows } = await query(
    `SELECT count(*) AS total,
            count(*) FILTER (WHERE status = 'success')  AS success,
            count(*) FILTER (WHERE status = 'fallback') AS fallback,
            count(*) FILTER (WHERE status = 'failed')   AS failed,
            round(avg(latency_ms) FILTER (WHERE status = 'success')) AS avg_latency_ms
       FROM ai_logs`
  );
  return rows[0];
}
