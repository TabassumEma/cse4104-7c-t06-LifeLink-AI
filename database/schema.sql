-- LifeLink AI – MySQL 8 database schema (CSE4104-7C-T06)
-- Matches CSE4104-7C-T06_ERDiagram.pdf (Week 04 System Design)

CREATE DATABASE IF NOT EXISTS lifelink_ai CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE lifelink_ai;

CREATE TABLE users (
  user_id         INT AUTO_INCREMENT PRIMARY KEY,
  full_name       VARCHAR(100) NOT NULL,
  email           VARCHAR(120) NOT NULL UNIQUE,
  phone           VARCHAR(15)  NOT NULL UNIQUE,
  password_hash   VARCHAR(255) NOT NULL,
  role            ENUM('donor','requester','admin') NOT NULL,
  gender          ENUM('male','female'),
  date_of_birth   DATE,
  district        VARCHAR(50),
  account_status  ENUM('pending','active','blocked') NOT NULL DEFAULT 'pending',
  is_verified     BOOLEAN NOT NULL DEFAULT FALSE,
  email_notifications BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at   DATETIME,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE password_resets (
  reset_id    INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT NOT NULL,
  token_hash  VARCHAR(255) NOT NULL UNIQUE,
  expires_at  DATETIME NOT NULL,
  used_at     DATETIME,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_reset_user FOREIGN KEY (user_id) REFERENCES users(user_id)
);

CREATE TABLE donor_profiles (
  donor_id            INT AUTO_INCREMENT PRIMARY KEY,
  user_id             INT NOT NULL UNIQUE,
  blood_group         ENUM('A+','A-','B+','B-','O+','O-','AB+','AB-') NOT NULL,
  latitude            DECIMAL(9,6),
  longitude           DECIMAL(9,6),
  area                VARCHAR(100),
  is_available        BOOLEAN NOT NULL DEFAULT TRUE,
  last_donation_date  DATE,
  next_eligible_date  DATE,
  total_donations     INT NOT NULL DEFAULT 0,
  response_rate       DECIMAL(5,2) NOT NULL DEFAULT 0,
  updated_at          DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_donor_user FOREIGN KEY (user_id) REFERENCES users(user_id),
  INDEX idx_donor_group (blood_group),
  INDEX idx_donor_eligible (is_available, next_eligible_date)
);

CREATE TABLE hospitals (
  hospital_id  INT AUTO_INCREMENT PRIMARY KEY,
  name         VARCHAR(150) NOT NULL,
  address      VARCHAR(255),
  district     VARCHAR(50),
  latitude     DECIMAL(9,6),
  longitude    DECIMAL(9,6),
  phone        VARCHAR(15),
  status       ENUM('pending','approved') NOT NULL DEFAULT 'approved',
  added_by     INT NULL,
  CONSTRAINT fk_hospital_user FOREIGN KEY (added_by) REFERENCES users(user_id)
);

CREATE TABLE blood_requests (
  request_id       INT AUTO_INCREMENT PRIMARY KEY,
  requester_id     INT NOT NULL,
  hospital_id      INT NOT NULL,
  patient_name     VARCHAR(100) NOT NULL,
  blood_group      ENUM('A+','A-','B+','B-','O+','O-','AB+','AB-') NOT NULL,
  units_needed     TINYINT NOT NULL,
  units_committed  TINYINT NOT NULL DEFAULT 0,
  urgency          ENUM('normal','urgent','critical') NOT NULL,
  needed_by        DATETIME NOT NULL,
  contact_phone    VARCHAR(15) NOT NULL,
  notes            TEXT,
  raw_text         TEXT,
  ai_parsed        BOOLEAN NOT NULL DEFAULT FALSE,
  status           ENUM('open','in_progress','fulfilled','closed','cancelled','removed') NOT NULL DEFAULT 'open',
  created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  closed_at        DATETIME,
  CONSTRAINT fk_request_user FOREIGN KEY (requester_id) REFERENCES users(user_id),
  CONSTRAINT fk_request_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals(hospital_id),
  CONSTRAINT chk_units CHECK (units_needed BETWEEN 1 AND 10 AND units_committed <= units_needed),
  INDEX idx_request_status (status, blood_group)
);

CREATE TABLE donor_matches (
  match_id      INT AUTO_INCREMENT PRIMARY KEY,
  request_id    INT NOT NULL,
  donor_id      INT NOT NULL,
  distance_km   DECIMAL(6,2),
  ai_rank       SMALLINT,
  ai_score      DECIMAL(5,2),
  ai_reason     VARCHAR(255),
  match_method  ENUM('ai','fallback') NOT NULL,
  notified_at   DATETIME,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_match_request FOREIGN KEY (request_id) REFERENCES blood_requests(request_id),
  CONSTRAINT fk_match_donor FOREIGN KEY (donor_id) REFERENCES donor_profiles(donor_id),
  UNIQUE KEY uk_match (request_id, donor_id)
);

CREATE TABLE request_responses (
  response_id    INT AUTO_INCREMENT PRIMARY KEY,
  request_id     INT NOT NULL,
  donor_id       INT NOT NULL,
  status         ENUM('going','cancelled','donated','no_show') NOT NULL DEFAULT 'going',
  phone_shared   BOOLEAN NOT NULL DEFAULT FALSE,
  responded_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  cancelled_at   DATETIME,
  cancel_reason  VARCHAR(255),
  CONSTRAINT fk_response_request FOREIGN KEY (request_id) REFERENCES blood_requests(request_id),
  CONSTRAINT fk_response_donor FOREIGN KEY (donor_id) REFERENCES donor_profiles(donor_id),
  UNIQUE KEY uk_response (request_id, donor_id)
);

CREATE TABLE donations (
  donation_id    INT AUTO_INCREMENT PRIMARY KEY,
  donor_id       INT NOT NULL,
  request_id     INT NULL,
  hospital_id    INT NULL,
  donation_date  DATE NOT NULL,
  units          TINYINT NOT NULL DEFAULT 1,
  confirmed_via  ENUM('requester','admin'),
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_donation_donor FOREIGN KEY (donor_id) REFERENCES donor_profiles(donor_id),
  CONSTRAINT fk_donation_request FOREIGN KEY (request_id) REFERENCES blood_requests(request_id),
  CONSTRAINT fk_donation_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals(hospital_id)
);

CREATE TABLE notifications (
  notification_id  INT AUTO_INCREMENT PRIMARY KEY,
  user_id          INT NOT NULL,
  request_id       INT NULL,
  type             ENUM('new_match','request_update','no_longer_needed','cooldown_reminder','account') NOT NULL,
  title            VARCHAR(120),
  message          TEXT,
  channel          ENUM('in_app','email') NOT NULL DEFAULT 'in_app',
  is_read          BOOLEAN NOT NULL DEFAULT FALSE,
  sent_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users(user_id),
  CONSTRAINT fk_notif_request FOREIGN KEY (request_id) REFERENCES blood_requests(request_id)
);

CREATE TABLE admin_actions (
  action_id    INT AUTO_INCREMENT PRIMARY KEY,
  admin_id     INT NOT NULL,
  action_type  ENUM('verify','block','unblock','remove_request','create_admin') NOT NULL,
  target_type  ENUM('user','request') NOT NULL,
  target_id    INT NOT NULL,
  reason       VARCHAR(255),
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_action_admin FOREIGN KEY (admin_id) REFERENCES users(user_id)
);

CREATE TABLE ai_logs (
  log_id         INT AUTO_INCREMENT PRIMARY KEY,
  request_id     INT NULL,
  user_id        INT NOT NULL,
  task           ENUM('rank_donors','parse_request') NOT NULL,
  status         ENUM('success','failed','fallback') NOT NULL,
  latency_ms     INT,
  error_message  VARCHAR(255),
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_ailog_request FOREIGN KEY (request_id) REFERENCES blood_requests(request_id),
  CONSTRAINT fk_ailog_user FOREIGN KEY (user_id) REFERENCES users(user_id)
);
