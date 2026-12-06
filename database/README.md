# Database – PostgreSQL on Supabase

Database design and table creation: **Lamia Sultana** (Week 06)

- `schema.sql` – creates the 11 tables, 16 enum types, primary keys, foreign keys, CHECK
  validations, indexes, `updated_at` triggers and row level security (matches the Week 04 ER diagram)
- `seed.sql` – hospitals in Khulna division
- [`CSE4104-7C-T06_DatabaseDesign.pdf`](../documentation/CSE4104-7C-T06_DatabaseDesign.pdf) – ER diagram, relationships, full data dictionary
- `LifeLink_AI_ERD.dbml` – ER diagram source for https://dbdiagram.io

## Create the database

Either:

1. **Supabase SQL Editor** – paste `schema.sql`, run, then paste `seed.sql`, run; or
2. **From the backend** – set `DATABASE_URL` in `backend/.env`, then `npm run db:setup` and `npm run db:seed`

## Changes from the Week 04 MySQL design

| Week 04 (MySQL) | Week 06 (PostgreSQL / Supabase) |
|---|---|
| `INT AUTO_INCREMENT` | `INT GENERATED ALWAYS AS IDENTITY` |
| inline `ENUM(...)` | named enum types (e.g. `blood_group_type`) |
| `DATETIME` | `TIMESTAMPTZ` (time zone safe) |
| `ON UPDATE CURRENT_TIMESTAMP` | `set_updated_at()` trigger |
| FKs without delete rules | `ON DELETE CASCADE / SET NULL / RESTRICT` chosen per relationship |
| – | extra CHECK rules: email / BD phone format, coordinates, units 1–10, scores 0–100 |
| – | `users.token_version` (JWT logout / revocation), `updated_at` on users and requests |
| – | row level security on all tables (only the backend can access data) |
