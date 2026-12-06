import { query } from "../config/db.js";

// Columns that are safe to send to the client (never password_hash / token_version)
export const PUBLIC_USER_COLUMNS = `u.user_id, u.full_name, u.email, u.phone, u.role, u.gender,
  u.date_of_birth, u.district, u.account_status, u.is_verified, u.email_notifications,
  u.last_login_at, u.created_at, u.updated_at`;

export async function createUser(client, u) {
  const { rows } = await client.query(
    `INSERT INTO users (full_name, email, phone, password_hash, role, gender, date_of_birth, district, account_status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'active')
     RETURNING user_id, full_name, email, phone, role, gender, date_of_birth, district,
               account_status, is_verified, email_notifications, created_at, token_version`,
    [u.full_name, u.email, u.phone, u.password_hash, u.role, u.gender ?? null, u.date_of_birth ?? null, u.district ?? null]
  );
  return rows[0];
}

export async function findByEmailWithSecret(email) {
  const { rows } = await query(
    `SELECT user_id, full_name, email, phone, role, password_hash, account_status, is_verified, token_version
       FROM users WHERE lower(email) = lower($1)`,
    [email]
  );
  return rows[0];
}

export async function findSecretById(userId) {
  const { rows } = await query(`SELECT user_id, password_hash, token_version FROM users WHERE user_id = $1`, [userId]);
  return rows[0];
}

export async function findById(userId) {
  const { rows } = await query(`SELECT ${PUBLIC_USER_COLUMNS} FROM users u WHERE u.user_id = $1`, [userId]);
  return rows[0];
}

export async function emailOrPhoneTaken(email, phone) {
  const { rows } = await query(
    `SELECT lower(email) = lower($1) AS email_taken, phone = $2 AS phone_taken
       FROM users WHERE lower(email) = lower($1) OR phone = $2`,
    [email, phone]
  );
  return {
    email: rows.some((r) => r.email_taken),
    phone: rows.some((r) => r.phone_taken),
  };
}

export async function touchLogin(userId) {
  await query(`UPDATE users SET last_login_at = now() WHERE user_id = $1`, [userId]);
}

// Revokes every JWT issued before now (used by logout and password change)
export async function bumpTokenVersion(userId, client = { query }) {
  await client.query(`UPDATE users SET token_version = token_version + 1 WHERE user_id = $1`, [userId]);
}

export async function updatePassword(client, userId, passwordHash) {
  await client.query(
    `UPDATE users SET password_hash = $2, token_version = token_version + 1 WHERE user_id = $1`,
    [userId, passwordHash]
  );
}

const EDITABLE = ["full_name", "phone", "gender", "date_of_birth", "district", "email_notifications"];

export async function updateProfile(userId, fields, client = { query }) {
  const keys = EDITABLE.filter((k) => fields[k] !== undefined);
  if (!keys.length) return;
  const sets = keys.map((k, i) => `${k} = $${i + 2}`).join(", ");
  await client.query(`UPDATE users SET ${sets} WHERE user_id = $1`, [userId, ...keys.map((k) => fields[k])]);
}

// ---------- password resets ----------
export async function createPasswordReset(userId, tokenHash, expiresAt) {
  await query(`UPDATE password_resets SET used_at = now() WHERE user_id = $1 AND used_at IS NULL`, [userId]);
  await query(
    `INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES ($1, $2, $3)`,
    [userId, tokenHash, expiresAt]
  );
}

export async function findValidReset(client, tokenHash) {
  const { rows } = await client.query(
    `SELECT reset_id, user_id FROM password_resets
      WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now()
      FOR UPDATE`,
    [tokenHash]
  );
  return rows[0];
}

export async function markResetUsed(client, resetId) {
  await client.query(`UPDATE password_resets SET used_at = now() WHERE reset_id = $1`, [resetId]);
}
