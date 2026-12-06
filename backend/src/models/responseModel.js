import { query } from "../config/db.js";

export async function findForUpdate(client, requestId, donorId) {
  const { rows } = await client.query(
    `SELECT response_id, status FROM request_responses WHERE request_id = $1 AND donor_id = $2 FOR UPDATE`,
    [requestId, donorId]
  );
  return rows[0];
}

export async function upsertGoing(client, requestId, donorId) {
  const { rows } = await client.query(
    `INSERT INTO request_responses (request_id, donor_id, status, phone_shared)
     VALUES ($1, $2, 'going', TRUE)
     ON CONFLICT (request_id, donor_id) DO UPDATE
       SET status = 'going', phone_shared = TRUE, responded_at = now(), cancelled_at = NULL, cancel_reason = NULL
     RETURNING response_id, request_id, donor_id, status, phone_shared, responded_at`,
    [requestId, donorId]
  );
  return rows[0];
}

export async function cancel(client, responseId, reason) {
  const { rows } = await client.query(
    `UPDATE request_responses SET status = 'cancelled', phone_shared = FALSE, cancelled_at = now(), cancel_reason = $2
      WHERE response_id = $1
      RETURNING response_id, request_id, donor_id, status, cancelled_at, cancel_reason`,
    [responseId, reason ?? null]
  );
  return rows[0];
}

// Donor phone number is shown only while the donor's response is 'going' (privacy rule)
export async function listForRequest(requestId) {
  const { rows } = await query(
    `SELECT rr.response_id, rr.donor_id, u.full_name, d.blood_group, rr.status, rr.responded_at,
            rr.cancelled_at, rr.cancel_reason,
            CASE WHEN rr.status = 'going' AND rr.phone_shared THEN u.phone END AS donor_phone
       FROM request_responses rr
       JOIN donor_profiles d ON d.donor_id = rr.donor_id
       JOIN users u ON u.user_id = d.user_id
      WHERE rr.request_id = $1
      ORDER BY rr.responded_at`,
    [requestId]
  );
  return rows;
}

export async function listForDonor(donorId) {
  const { rows } = await query(
    `SELECT rr.response_id, rr.request_id, rr.status, rr.responded_at, rr.cancelled_at,
            r.patient_name, r.blood_group, r.needed_by, r.status AS request_status,
            h.name AS hospital_name,
            CASE WHEN rr.status = 'going' THEN r.contact_phone END AS contact_phone
       FROM request_responses rr
       JOIN blood_requests r ON r.request_id = rr.request_id
       JOIN hospitals h ON h.hospital_id = r.hospital_id
      WHERE rr.donor_id = $1
      ORDER BY rr.responded_at DESC`,
    [donorId]
  );
  return rows;
}
