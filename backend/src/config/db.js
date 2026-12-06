import pg from "pg";
import env from "./env.js";

// Return NUMERIC and BIGINT (e.g. COUNT) values as JS numbers instead of strings,
// and DATE columns as plain 'YYYY-MM-DD' strings (no timezone shift).
pg.types.setTypeParser(pg.types.builtins.NUMERIC, (v) => (v === null ? null : Number(v)));
pg.types.setTypeParser(pg.types.builtins.INT8, (v) => (v === null ? null : Number(v)));
pg.types.setTypeParser(pg.types.builtins.DATE, (v) => v);

// Supabase PostgreSQL connection (pooler URL from Project Settings → Database)
const pool = new pg.Pool({
  connectionString: env.databaseUrl,
  ssl: env.dbSsl ? { rejectUnauthorized: false } : false,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

pool.on("error", (err) => console.error("Unexpected PostgreSQL pool error:", err.message));

export const query = (text, params) => pool.query(text, params);

// Run several queries in one transaction. The callback receives a client.
export async function withTransaction(callback) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await callback(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

export async function checkConnection() {
  const { rows } = await pool.query("SELECT now() AS server_time, current_database() AS database");
  return rows[0];
}

export default pool;
