import { query } from "../config/db.js";

const DONOR_COLUMNS = `d.donor_id, d.user_id, d.blood_group, d.latitude, d.longitude, d.area,
  d.is_available, d.last_donation_date, d.next_eligible_date, d.total_donations,
  d.response_rate, d.updated_at,
  (d.next_eligible_date IS NULL OR d.next_eligible_date <= CURRENT_DATE) AS is_eligible`;

export async function createDonorProfile(client, p) {
  const { rows } = await client.query(
    `INSERT INTO donor_profiles (user_id, blood_group, latitude, longitude, area, last_donation_date, next_eligible_date)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING donor_id, blood_group, area, latitude, longitude, is_available, last_donation_date, next_eligible_date`,
    [p.user_id, p.blood_group, p.latitude ?? null, p.longitude ?? null, p.area ?? null, p.last_donation_date ?? null, p.next_eligible_date ?? null]
  );
  return rows[0];
}

export async function findByUserId(userId) {
  const { rows } = await query(`SELECT ${DONOR_COLUMNS} FROM donor_profiles d WHERE d.user_id = $1`, [userId]);
  return rows[0];
}

const EDITABLE = ["blood_group", "latitude", "longitude", "area", "is_available", "last_donation_date", "next_eligible_date"];

export async function updateByUserId(userId, fields) {
  const keys = EDITABLE.filter((k) => fields[k] !== undefined);
  if (keys.length) {
    const sets = keys.map((k, i) => `${k} = $${i + 2}`).join(", ");
    await query(`UPDATE donor_profiles SET ${sets} WHERE user_id = $1`, [userId, ...keys.map((k) => fields[k])]);
  }
  return findByUserId(userId);
}

// Directory search for requesters/admins. Phone numbers are NOT returned (privacy rule).
export async function search({ blood_group, district, eligible_only, limit, offset }) {
  const where = [`u.account_status = 'active'`, `u.role = 'donor'`];
  const params = [];
  if (blood_group) { params.push(blood_group); where.push(`d.blood_group = $${params.length}`); }
  if (district) { params.push(district); where.push(`lower(u.district) = lower($${params.length})`); }
  if (eligible_only) where.push(`d.is_available AND (d.next_eligible_date IS NULL OR d.next_eligible_date <= CURRENT_DATE)`);

  params.push(limit, offset);
  const { rows } = await query(
    `SELECT d.donor_id, u.full_name, u.district, d.area, d.blood_group, d.is_available,
            d.next_eligible_date, d.total_donations, d.response_rate,
            (d.next_eligible_date IS NULL OR d.next_eligible_date <= CURRENT_DATE) AS is_eligible,
            count(*) OVER() AS total_count
       FROM donor_profiles d JOIN users u ON u.user_id = d.user_id
      WHERE ${where.join(" AND ")}
      ORDER BY d.is_available DESC, d.total_donations DESC, d.donor_id
      LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  return rows;
}

// Rule-based candidate list for a request (the non-AI fallback from the System Design):
// compatible blood group, active account, available, past the donation cooldown,
// not the requester themself, and not already going to another active request.
export async function findEligibleCandidates({ groups, excludeUserId }) {
  const { rows } = await query(
    `SELECT d.donor_id, d.user_id, u.full_name, u.district, d.area, d.blood_group,
            d.latitude, d.longitude, d.total_donations, d.response_rate, d.last_donation_date
       FROM donor_profiles d JOIN users u ON u.user_id = d.user_id
      WHERE d.blood_group = ANY($1::blood_group_type[])
        AND u.account_status = 'active'
        AND d.is_available
        AND (d.next_eligible_date IS NULL OR d.next_eligible_date <= CURRENT_DATE)
        AND d.user_id <> $2
        AND NOT EXISTS (
          SELECT 1 FROM request_responses rr JOIN blood_requests br ON br.request_id = rr.request_id
           WHERE rr.donor_id = d.donor_id AND rr.status = 'going' AND br.status IN ('open','in_progress','fulfilled'))`,
    [groups, excludeUserId]
  );
  return rows;
}
