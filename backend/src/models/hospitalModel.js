import { query } from "../config/db.js";

const COLUMNS = `hospital_id, name, address, district, latitude, longitude, phone, status, added_by, created_at`;

export async function list({ district, q, includePending, limit, offset }) {
  const where = [];
  const params = [];
  if (!includePending) where.push(`status = 'approved'`);
  if (district) { params.push(district); where.push(`lower(district) = lower($${params.length})`); }
  if (q) { params.push(`%${q}%`); where.push(`(name ILIKE $${params.length} OR address ILIKE $${params.length})`); }
  params.push(limit, offset);
  const { rows } = await query(
    `SELECT ${COLUMNS}, count(*) OVER() AS total_count FROM hospitals
      ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
      ORDER BY district, name
      LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  return rows;
}

export async function findById(id) {
  const { rows } = await query(`SELECT ${COLUMNS} FROM hospitals WHERE hospital_id = $1`, [id]);
  return rows[0];
}

export async function create(h) {
  const { rows } = await query(
    `INSERT INTO hospitals (name, address, district, latitude, longitude, phone, status, added_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING ${COLUMNS}`,
    [h.name, h.address ?? null, h.district, h.latitude ?? null, h.longitude ?? null, h.phone ?? null, h.status, h.added_by]
  );
  return rows[0];
}

export async function approve(id) {
  const { rows } = await query(
    `UPDATE hospitals SET status = 'approved' WHERE hospital_id = $1 RETURNING ${COLUMNS}`,
    [id]
  );
  return rows[0];
}
