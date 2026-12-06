// Seeds demo users: 1 admin, 1 requester and 12 donors around Khulna.
// Usage: npm run db:seed   (run after npm run db:setup). Safe to re-run.
// All demo accounts use the password from SEED_PASSWORD (default: Password123).
import bcrypt from "bcrypt";
import pool from "../src/config/db.js";
import { nextEligibleDate } from "../src/utils/blood.js";

const password = process.env.SEED_PASSWORD || "Password123";

const admin = { full_name: "LifeLink Admin", email: "admin@lifelink.test", phone: "01700000000", role: "admin", gender: "female", district: "Khulna" };
const requester = { full_name: "Rahim Uddin", email: "requester@lifelink.test", phone: "01800000001", role: "requester", gender: "male", district: "Khulna" };

// [name, gender, dob, blood, area, lat, lon, last donation (days ago | null), total donations, response rate]
const donors = [
  ["Arif Hossain",     "male",   "1998-03-12", "O+",  "Sonadanga",   22.8205, 89.5512, null, 4, 80],
  ["Nusrat Jahan",     "female", "2000-07-21", "A+",  "Boyra",       22.8295, 89.5378, 200,  2, 65],
  ["Tanvir Ahmed",     "male",   "1995-11-02", "B+",  "Khalishpur",  22.8640, 89.5330, null, 6, 90],
  ["Sadia Islam",      "female", "1999-01-30", "AB+", "Gollamari",   22.8010, 89.5340, 60,   1, 50],
  ["Mehedi Hasan",     "male",   "1997-05-18", "O-",  "Daulatpur",   22.8890, 89.5150, null, 3, 75],
  ["Farzana Akter",    "female", "2001-09-09", "A-",  "Nirala",      22.8090, 89.5560, 150,  0, 0],
  ["Rakibul Islam",    "male",   "1996-12-25", "B-",  "Shibbari",    22.8150, 89.5620, 30,   5, 85],
  ["Mim Chowdhury",    "female", "2002-02-14", "O+",  "Moylapota",   22.8140, 89.5590, null, 1, 40],
  ["Sabbir Rahman",    "male",   "1994-08-07", "A+",  "Rupsha",      22.7990, 89.5790, 100,  7, 95],
  ["Jannatul Ferdous", "female", "2000-04-03", "AB-", "Labanchora",  22.7880, 89.5600, null, 0, 0],
  ["Imran Kabir",      "male",   "1993-10-11", "O+",  "Fulbarigate", 22.8990, 89.5050, 95,   8, 70],
  ["Tasnim Rahman",    "female", "1999-06-27", "B+",  "Jashore Sadar", 23.1660, 89.2090, null, 2, 60],
];

const daysAgo = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
const phoneFor = (i) => `0190000${String(i + 1).padStart(4, "0")}`;

async function upsertUser(client, u, hash) {
  const { rows } = await client.query(
    `INSERT INTO users (full_name, email, phone, password_hash, role, gender, date_of_birth, district, account_status, is_verified)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'active', TRUE)
     ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name, password_hash = EXCLUDED.password_hash
     RETURNING user_id`,
    [u.full_name, u.email, u.phone, hash, u.role, u.gender, u.date_of_birth ?? null, u.district]
  );
  return rows[0].user_id;
}

const client = await pool.connect();
try {
  const hash = await bcrypt.hash(password, 12);
  await client.query("BEGIN");
  await upsertUser(client, admin, hash);
  await upsertUser(client, requester, hash);

  for (const [i, [full_name, gender, date_of_birth, blood_group, area, lat, lon, lastAgo, total, rate]] of donors.entries()) {
    const email = `donor${i + 1}@lifelink.test`;
    const district = area === "Jashore Sadar" ? "Jashore" : "Khulna";
    const userId = await upsertUser(client, { full_name, email, phone: phoneFor(i), role: "donor", gender, date_of_birth, district }, hash);
    const last = lastAgo === null ? null : daysAgo(lastAgo);
    await client.query(
      `INSERT INTO donor_profiles (user_id, blood_group, latitude, longitude, area, last_donation_date, next_eligible_date, total_donations, response_rate)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (user_id) DO NOTHING`,
      [userId, blood_group, lat, lon, area, last, nextEligibleDate(last, gender), total, rate]
    );
  }
  await client.query("COMMIT");
  console.log(`✔ Seeded admin, requester and ${donors.length} donors (password: ${password})`);
  console.log("  admin@lifelink.test | requester@lifelink.test | donor1..donor12@lifelink.test");
} catch (err) {
  await client.query("ROLLBACK");
  console.error("Seeding failed:", err.message);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
