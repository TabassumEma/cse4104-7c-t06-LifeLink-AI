// Creates all tables in the Supabase PostgreSQL database from database/schema.sql
// and loads database/seed.sql (hospitals). Usage: npm run db:setup
// WARNING: schema.sql drops existing LifeLink tables first.
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pool from "../src/config/db.js";

const dbDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../database");

try {
  for (const file of ["schema.sql", "seed.sql"]) {
    const sql = await fs.readFile(path.join(dbDir, file), "utf8");
    await pool.query(sql);
    console.log(`✔ ran database/${file}`);
  }
  const { rows } = await pool.query(
    `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE' ORDER BY table_name`
  );
  console.log(`✔ ${rows.length} tables: ${rows.map((r) => r.table_name).join(", ")}`);
} catch (err) {
  console.error("Database setup failed:", err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
