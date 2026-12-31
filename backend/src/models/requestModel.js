import { query } from "../config/db.js";

const COLUMNS = `r.request_id, r.requester_id, r.hospital_id, r.patient_name, r.blood_group,
  r.units_needed, r.units_committed, r.urgency, r.needed_by, r.contact_phone, r.notes,
  r.ai_parsed, r.status, r.created_at, r.updated_at, r.closed_at,
  h.name AS hospital_name, h.district AS hospital_district,
  u.full_name AS requester_name`;

const FROM = `FROM blood_requests r
  JOIN hospitals h ON h.hospital_id = r.hospital_id
  JOIN users u ON u.user_id = r.requester_id`;

export async function create(client, r) {
  const { rows } = await client.query(
    `INSERT INTO blood_requests (requester_id, hospital_id, patient_name, blood_group, units_needed,
                                 urgency, needed_by, contact_phone, notes, ai_parsed, raw_text)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING request_id`,
    [r.requester_id, r.hospital_id, r.patient_name, r.blood_group, r.units_needed, r.urgency, r.needed_by, r.contact_phone, r.notes ?? null,
      r.ai_parsed ?? false, r.raw_text ?? null]
  );
  return rows[0].request_id;
}

export async function findById(id) {
  const { rows } = await query(
    `SELECT ${COLUMNS}, h.latitude AS hospital_latitude, h.longitude AS hospital_longitude ${FROM} WHERE r.request_id = $1`,
    [id]
  );
  return rows[0];
}

export async function list({ requesterId, status, statuses, blood_group, urgency, district, limit, offset }) {
  const where = [];
  const params = [];
  const add = (sql, value) => { params.push(value); where.push(sql.replace("?", `$${params.length}`)); };

  if (requesterId) add("r.requester_id = ?", requesterId);
  if (status) add("r.status = ?", status);
  else if (statuses) add("r.status = ANY(?::request_status_type[])", statuses);
  if (blood_group) add("r.blood_group = ?", blood_group);
  if (urgency) add("r.urgency = ?", urgency);
  if (district) add("lower(h.district) = lower(?)", district);

  params.push(limit, offset);
  const { rows } = await query(
    `SELECT ${COLUMNS}, count(*) OVER() AS total_count ${FROM}
      ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
      ORDER BY CASE r.urgency WHEN 'critical' THEN 0 WHEN 'urgent' THEN 1 ELSE 2 END, r.needed_by, r.request_id DESC
      LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  return rows;
}

const EDITABLE = ["hospital_id", "patient_name", "units_needed", "urgency", "needed_by", "contact_phone", "notes"];

export async function update(id, fields) {
  const keys = EDITABLE.filter((k) => fields[k] !== undefined);
  if (!keys.length) return;
  const sets = keys.map((k, i) => `${k} = $${i + 2}`).join(", ");
  await query(`UPDATE blood_requests SET ${sets} WHERE request_id = $1`, [id, ...keys.map((k) => fields[k])]);
}

export async function setStatus(id, status, client = { query }) {
  await client.query(
    `UPDATE blood_requests
        SET status = $2,
            closed_at = CASE WHEN $2::request_status_type IN ('fulfilled','closed','cancelled','removed') THEN now() ELSE NULL END
      WHERE request_id = $1`,
    [id, status]
  );
}

// Row lock used by the "I'm Going" transaction so two donors cannot take the last unit
export async function lockForUpdate(client, id) {
  const { rows } = await client.query(
    `SELECT request_id, requester_id, patient_name, blood_group, units_needed, units_committed, status, contact_phone
       FROM blood_requests WHERE request_id = $1 FOR UPDATE`,
    [id]
  );
  return rows[0];
}

export async function setCommitted(client, id, unitsCommitted, status) {
  await client.query(
    `UPDATE blood_requests
        SET units_committed = $2, status = $3,
            closed_at = CASE WHEN $3::request_status_type = 'fulfilled' THEN now() ELSE NULL END
      WHERE request_id = $1`,
    [id, unitsCommitted, status]
  );
}

// ---------- donor matches ----------
export async function saveMatches(client, requestId, matches) {
  // donors from an earlier run who are no longer eligible lose their rank (the row is kept)
  await client.query(
    `UPDATE donor_matches SET ai_rank = NULL WHERE request_id = $1 AND donor_id <> ALL($2::int[])`,
    [requestId, matches.map((m) => m.donor_id)]
  );
  const inserted = [];
  for (const m of matches) {
    const { rows } = await client.query(
      `INSERT INTO donor_matches (request_id, donor_id, distance_km, ai_rank, ai_score, ai_reason, match_method)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (request_id, donor_id) DO UPDATE
         SET distance_km = EXCLUDED.distance_km, ai_rank = EXCLUDED.ai_rank,
             ai_score = EXCLUDED.ai_score, ai_reason = EXCLUDED.ai_reason,
             match_method = EXCLUDED.match_method
       RETURNING match_id, donor_id, (xmax = 0) AS is_new`,
      [requestId, m.donor_id, m.distance_km, m.rank, m.score, m.reason, m.match_method]
    );
    inserted.push({ ...rows[0], user_id: m.user_id });
  }
  return inserted;
}

export async function listMatches(requestId) {
  const { rows } = await query(
    `SELECT m.match_id, m.donor_id, u.full_name, u.district, d.area, d.blood_group,
            m.distance_km, m.ai_rank AS rank, m.ai_score AS score, m.ai_reason AS reason,
            m.match_method, m.notified_at, d.total_donations, d.response_rate,
            rr.status AS response_status
       FROM donor_matches m
       JOIN donor_profiles d ON d.donor_id = m.donor_id
       JOIN users u ON u.user_id = d.user_id
       LEFT JOIN request_responses rr ON rr.request_id = m.request_id AND rr.donor_id = m.donor_id
      WHERE m.request_id = $1 AND (m.ai_rank IS NOT NULL OR rr.status IS NOT NULL)
      ORDER BY m.ai_rank NULLS LAST, m.distance_km NULLS LAST`,
    [requestId]
  );
  return rows;
}

export async function markMatchesNotified(client, matchIds) {
  if (!matchIds.length) return;
  await client.query(`UPDATE donor_matches SET notified_at = now() WHERE match_id = ANY($1::int[])`, [matchIds]);
}

// Requests matched to a donor ("matched requests" on the donor dashboard)
export async function listForDonor(donorId) {
  const { rows } = await query(
    `SELECT ${COLUMNS}, m.distance_km, m.ai_rank AS rank, m.ai_reason AS reason, rr.status AS my_response
       FROM donor_matches m
       JOIN blood_requests r ON r.request_id = m.request_id
       JOIN hospitals h ON h.hospital_id = r.hospital_id
       JOIN users u ON u.user_id = r.requester_id
       LEFT JOIN request_responses rr ON rr.request_id = r.request_id AND rr.donor_id = m.donor_id
      WHERE m.donor_id = $1 AND r.status IN ('open','in_progress','fulfilled')
      ORDER BY CASE r.urgency WHEN 'critical' THEN 0 WHEN 'urgent' THEN 1 ELSE 2 END, r.needed_by`,
    [donorId]
  );
  return rows;
}
