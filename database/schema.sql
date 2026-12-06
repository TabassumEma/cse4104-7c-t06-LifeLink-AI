-- =====================================================================
-- LifeLink AI – PostgreSQL schema (Supabase)            CSE4104-7C-T06
-- Matches CSE4104-7C-T06_ERDiagram.pdf (Week 04 System Design)
-- Database design & table creation: Lamia Sultana
--
-- Run in Supabase: SQL Editor → paste this file → Run
-- (or apply it as a migration through the Supabase MCP / CLI)
-- Safe to re-run: drops and recreates all LifeLink objects.
-- =====================================================================

-- ---------- clean re-run ----------
DROP TABLE IF EXISTS ai_logs, admin_actions, notifications, donations,
  request_responses, donor_matches, blood_requests, hospitals,
  donor_profiles, password_resets, users CASCADE;

DROP TYPE IF EXISTS user_role, gender_type, account_status_type, blood_group_type,
  hospital_status_type, urgency_type, request_status_type, match_method_type,
  response_status_type, confirmed_via_type, notification_type, channel_type,
  admin_action_type, target_type, ai_task_type, ai_status_type CASCADE;

-- ---------- enum types ----------
CREATE TYPE user_role            AS ENUM ('donor','requester','admin');
CREATE TYPE gender_type          AS ENUM ('male','female');
CREATE TYPE account_status_type  AS ENUM ('pending','active','blocked');
CREATE TYPE blood_group_type     AS ENUM ('A+','A-','B+','B-','O+','O-','AB+','AB-');
CREATE TYPE hospital_status_type AS ENUM ('pending','approved');
CREATE TYPE urgency_type         AS ENUM ('normal','urgent','critical');
CREATE TYPE request_status_type  AS ENUM ('open','in_progress','fulfilled','closed','cancelled','removed');
CREATE TYPE match_method_type    AS ENUM ('ai','fallback');
CREATE TYPE response_status_type AS ENUM ('going','cancelled','donated','no_show');
CREATE TYPE confirmed_via_type   AS ENUM ('requester','admin');
CREATE TYPE notification_type    AS ENUM ('new_match','request_update','no_longer_needed','cooldown_reminder','account');
CREATE TYPE channel_type         AS ENUM ('in_app','email');
CREATE TYPE admin_action_type    AS ENUM ('verify','block','unblock','remove_request','create_admin');
CREATE TYPE target_type          AS ENUM ('user','request');
CREATE TYPE ai_task_type         AS ENUM ('rank_donors','parse_request');
CREATE TYPE ai_status_type       AS ENUM ('success','failed','fallback');

-- ---------- 1. users ----------
CREATE TABLE users (
  user_id             INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  full_name           VARCHAR(100) NOT NULL CHECK (length(trim(full_name)) >= 3),
  email               VARCHAR(120) NOT NULL UNIQUE CHECK (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone               VARCHAR(15)  NOT NULL UNIQUE CHECK (phone ~ '^(\+?880)?01[3-9][0-9]{8}$'),
  password_hash       VARCHAR(255) NOT NULL,
  role                user_role    NOT NULL,
  gender              gender_type,
  date_of_birth       DATE CHECK (date_of_birth < CURRENT_DATE),
  district            VARCHAR(50),
  account_status      account_status_type NOT NULL DEFAULT 'pending',
  is_verified         BOOLEAN NOT NULL DEFAULT FALSE,
  email_notifications BOOLEAN NOT NULL DEFAULT TRUE,
  token_version       INT NOT NULL DEFAULT 0,          -- incremented on logout / password change to revoke JWTs
  last_login_at       TIMESTAMPTZ,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------- 2. password_resets ----------
CREATE TABLE password_resets (
  reset_id    INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id     INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  token_hash  VARCHAR(255) NOT NULL UNIQUE,
  expires_at  TIMESTAMPTZ NOT NULL,
  used_at     TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_reset_user ON password_resets(user_id);

-- ---------- 3. donor_profiles (1:1 with users where role = donor) ----------
CREATE TABLE donor_profiles (
  donor_id            INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id             INT NOT NULL UNIQUE REFERENCES users(user_id) ON DELETE CASCADE,
  blood_group         blood_group_type NOT NULL,
  latitude            NUMERIC(9,6) CHECK (latitude  BETWEEN -90  AND 90),
  longitude           NUMERIC(9,6) CHECK (longitude BETWEEN -180 AND 180),
  area                VARCHAR(100),
  is_available        BOOLEAN NOT NULL DEFAULT TRUE,
  last_donation_date  DATE,
  next_eligible_date  DATE,
  total_donations     INT NOT NULL DEFAULT 0 CHECK (total_donations >= 0),
  response_rate       NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (response_rate BETWEEN 0 AND 100),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (next_eligible_date IS NULL OR last_donation_date IS NULL OR next_eligible_date >= last_donation_date)
);
CREATE INDEX idx_donor_group    ON donor_profiles(blood_group);
CREATE INDEX idx_donor_eligible ON donor_profiles(is_available, next_eligible_date);

-- ---------- 4. hospitals ----------
CREATE TABLE hospitals (
  hospital_id  INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name         VARCHAR(150) NOT NULL,
  address      VARCHAR(255),
  district     VARCHAR(50),
  latitude     NUMERIC(9,6) CHECK (latitude  BETWEEN -90  AND 90),
  longitude    NUMERIC(9,6) CHECK (longitude BETWEEN -180 AND 180),
  phone        VARCHAR(15),
  status       hospital_status_type NOT NULL DEFAULT 'approved',
  added_by     INT REFERENCES users(user_id) ON DELETE SET NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (name, district)
);

-- ---------- 5. blood_requests ----------
CREATE TABLE blood_requests (
  request_id       INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  requester_id     INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  hospital_id      INT NOT NULL REFERENCES hospitals(hospital_id) ON DELETE RESTRICT,
  patient_name     VARCHAR(100) NOT NULL,
  blood_group      blood_group_type NOT NULL,
  units_needed     SMALLINT NOT NULL CHECK (units_needed BETWEEN 1 AND 10),
  units_committed  SMALLINT NOT NULL DEFAULT 0 CHECK (units_committed >= 0),
  urgency          urgency_type NOT NULL,
  needed_by        TIMESTAMPTZ NOT NULL,
  contact_phone    VARCHAR(15) NOT NULL CHECK (contact_phone ~ '^(\+?880)?01[3-9][0-9]{8}$'),
  notes            TEXT,
  raw_text         TEXT,
  ai_parsed        BOOLEAN NOT NULL DEFAULT FALSE,
  status           request_status_type NOT NULL DEFAULT 'open',
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  closed_at        TIMESTAMPTZ,
  CONSTRAINT chk_units CHECK (units_committed <= units_needed)
);
CREATE INDEX idx_request_status    ON blood_requests(status, blood_group);
CREATE INDEX idx_request_requester ON blood_requests(requester_id);

-- ---------- 6. donor_matches (request ↔ donor, M:N) ----------
CREATE TABLE donor_matches (
  match_id      INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  request_id    INT NOT NULL REFERENCES blood_requests(request_id) ON DELETE CASCADE,
  donor_id      INT NOT NULL REFERENCES donor_profiles(donor_id) ON DELETE CASCADE,
  distance_km   NUMERIC(6,2) CHECK (distance_km >= 0),
  ai_rank       SMALLINT CHECK (ai_rank >= 1),
  ai_score      NUMERIC(5,2) CHECK (ai_score BETWEEN 0 AND 100),
  ai_reason     VARCHAR(255),
  match_method  match_method_type NOT NULL,
  notified_at   TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uk_match UNIQUE (request_id, donor_id)
);
CREATE INDEX idx_match_donor ON donor_matches(donor_id);

-- ---------- 7. request_responses ("I'm Going") ----------
CREATE TABLE request_responses (
  response_id    INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  request_id     INT NOT NULL REFERENCES blood_requests(request_id) ON DELETE CASCADE,
  donor_id       INT NOT NULL REFERENCES donor_profiles(donor_id) ON DELETE CASCADE,
  status         response_status_type NOT NULL DEFAULT 'going',
  phone_shared   BOOLEAN NOT NULL DEFAULT FALSE,
  responded_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  cancelled_at   TIMESTAMPTZ,
  cancel_reason  VARCHAR(255),
  CONSTRAINT uk_response UNIQUE (request_id, donor_id)
);
CREATE INDEX idx_response_donor ON request_responses(donor_id);

-- ---------- 8. donations ----------
CREATE TABLE donations (
  donation_id    INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  donor_id       INT NOT NULL REFERENCES donor_profiles(donor_id) ON DELETE CASCADE,
  request_id     INT REFERENCES blood_requests(request_id) ON DELETE SET NULL,
  hospital_id    INT REFERENCES hospitals(hospital_id) ON DELETE SET NULL,
  donation_date  DATE NOT NULL CHECK (donation_date <= CURRENT_DATE),
  units          SMALLINT NOT NULL DEFAULT 1 CHECK (units BETWEEN 1 AND 2),
  confirmed_via  confirmed_via_type,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_donation_donor ON donations(donor_id);

-- ---------- 9. notifications ----------
CREATE TABLE notifications (
  notification_id  INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id          INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  request_id       INT REFERENCES blood_requests(request_id) ON DELETE CASCADE,
  type             notification_type NOT NULL,
  title            VARCHAR(120),
  message          TEXT,
  channel          channel_type NOT NULL DEFAULT 'in_app',
  is_read          BOOLEAN NOT NULL DEFAULT FALSE,
  sent_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_notif_user ON notifications(user_id, is_read);

-- ---------- 10. admin_actions (audit log) ----------
CREATE TABLE admin_actions (
  action_id    INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  admin_id     INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  action_type  admin_action_type NOT NULL,
  target_type  target_type NOT NULL,
  target_id    INT NOT NULL,
  reason       VARCHAR(255),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------- 11. ai_logs ----------
CREATE TABLE ai_logs (
  log_id         INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  request_id     INT REFERENCES blood_requests(request_id) ON DELETE SET NULL,
  user_id        INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  task           ai_task_type NOT NULL,
  status         ai_status_type NOT NULL,
  latency_ms     INT CHECK (latency_ms >= 0),
  error_message  VARCHAR(255),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------- updated_at trigger ----------
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_users_updated    BEFORE UPDATE ON users          FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_donors_updated   BEFORE UPDATE ON donor_profiles FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_requests_updated BEFORE UPDATE ON blood_requests FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------- Row Level Security ----------
-- All access goes through the Express API, which connects as the database owner.
-- RLS is enabled with no policies so the public Supabase REST API (anon key) cannot
-- read or change these tables directly.
ALTER TABLE users             ENABLE ROW LEVEL SECURITY;
ALTER TABLE password_resets   ENABLE ROW LEVEL SECURITY;
ALTER TABLE donor_profiles    ENABLE ROW LEVEL SECURITY;
ALTER TABLE hospitals         ENABLE ROW LEVEL SECURITY;
ALTER TABLE blood_requests    ENABLE ROW LEVEL SECURITY;
ALTER TABLE donor_matches     ENABLE ROW LEVEL SECURITY;
ALTER TABLE request_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE donations         ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications     ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_actions     ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_logs           ENABLE ROW LEVEL SECURITY;
