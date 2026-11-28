-- =====================================================================
-- BOOST - Database schema (MySQL 8.0+)
-- Idempotent: it can be executed several times without losing data.
--
--   mysql -u root -p < backend/database/schema.sql
--   (or: cd backend && npm run db:init)
-- =====================================================================

-- Interpret this file as UTF-8 whatever the default charset of the mysql client is.
SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS boostSoft CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE boostSoft;

-- ---------------------------------------------------------------------
-- users: every account (client, professional or admin)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  idUser        INT AUTO_INCREMENT PRIMARY KEY,
  userName      VARCHAR(20)  NOT NULL COMMENT 'Identity document number, used to log in',
  fullName      VARCHAR(120) NOT NULL,
  email         VARCHAR(160) NOT NULL,
  password      VARCHAR(255) NOT NULL COMMENT 'bcrypt hash',
  role          ENUM('client','professional','admin') NOT NULL DEFAULT 'client',
  phoneNumber   VARCHAR(20)  NULL,
  city          VARCHAR(80)  NULL,
  address       VARCHAR(200) NULL,
  birthDate     DATE         NULL,
  occupation    VARCHAR(120) NULL,
  bio           TEXT         NULL,
  profileImage  VARCHAR(255) NULL,
  resetToken    CHAR(64)     NULL COMMENT 'SHA-256 hash of the password reset token',
  resetTokenExp DATETIME     NULL,
  createdAt     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_userName (userName),
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_resetToken (resetToken)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- professional: professional profile and credential verification
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS professional (
  idProfessional      INT AUTO_INCREMENT PRIMARY KEY,
  idUser              INT NOT NULL,
  profession          VARCHAR(60)  NULL,
  experience          INT          NULL,
  languages           JSON         NULL,
  softSkills          JSON         NULL,
  professionalLicense VARCHAR(60)  NULL,
  profileImage        VARCHAR(255) NULL COMMENT 'Legacy column; users.profileImage is the source of truth',
  verificationStatus  ENUM('pending','verified','rejected') NOT NULL DEFAULT 'pending',
  verifiedAt          DATETIME     NULL,
  verifiedBy          INT          NULL,
  rejectionReason     VARCHAR(500) NULL,
  UNIQUE KEY uq_professional_user (idUser),
  KEY idx_professional_status (verificationStatus),
  CONSTRAINT fk_professional_user FOREIGN KEY (idUser) REFERENCES users (idUser) ON DELETE CASCADE,
  CONSTRAINT fk_professional_verifier FOREIGN KEY (verifiedBy) REFERENCES users (idUser) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- availability: time slots published by a professional
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS availability (
  idAvailability INT AUTO_INCREMENT PRIMARY KEY,
  idProfessional INT  NOT NULL,
  date           DATE NOT NULL,
  startTime      TIME NOT NULL,
  endTime        TIME NOT NULL,
  status         ENUM('available','booked','blocked') NOT NULL DEFAULT 'available',
  createdAt      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_availability_slot (idProfessional, date, startTime),
  KEY idx_availability_lookup (idProfessional, date, status),
  CONSTRAINT fk_availability_professional FOREIGN KEY (idProfessional) REFERENCES professional (idProfessional) ON DELETE CASCADE,
  CONSTRAINT chk_availability_time CHECK (endTime > startTime)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- session: an appointment between a client and a professional.
-- Sessions are never deleted: they are cancelled (history is kept).
-- activeAvailability + UNIQUE guarantees that a slot has at most one active booking,
-- even with concurrent requests.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `session` (
  idSession          INT AUTO_INCREMENT PRIMARY KEY,
  idUser             INT NOT NULL COMMENT 'Client',
  idProfessional     INT NOT NULL,
  idAvailability     INT NOT NULL,
  service            VARCHAR(150) NULL COMMENT 'Service or topic of the session',
  status             ENUM('booked','completed','cancelled') NOT NULL DEFAULT 'booked',
  cancelledBy        ENUM('client','professional','system') NULL,
  createdAt          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  activeAvailability INT GENERATED ALWAYS AS (IF(status = 'booked', idAvailability, NULL)) STORED,
  UNIQUE KEY uq_session_active_slot (activeAvailability),
  KEY idx_session_client (idUser, status),
  KEY idx_session_professional (idProfessional, status),
  CONSTRAINT fk_session_client FOREIGN KEY (idUser) REFERENCES users (idUser) ON DELETE CASCADE,
  CONSTRAINT fk_session_professional FOREIGN KEY (idProfessional) REFERENCES professional (idProfessional) ON DELETE CASCADE,
  CONSTRAINT fk_session_availability FOREIGN KEY (idAvailability) REFERENCES availability (idAvailability)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- activity_log: audit trail (who booked, which service, date and time, ...)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS activity_log (
  idLog          INT AUTO_INCREMENT PRIMARY KEY,
  idSession      INT NULL,
  idProfessional INT NULL COMMENT 'Professional the entry belongs to (for filtering)',
  actorUserId    INT NULL,
  action         VARCHAR(40) NOT NULL COMMENT 'booked, rescheduled, cancelled, completed, credential_submitted, credential_verified, credential_rejected',
  detail         JSON NULL,
  createdAt      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_log_session (idSession),
  KEY idx_log_professional (idProfessional, createdAt),
  CONSTRAINT fk_log_session FOREIGN KEY (idSession) REFERENCES `session` (idSession) ON DELETE SET NULL,
  CONSTRAINT fk_log_professional FOREIGN KEY (idProfessional) REFERENCES professional (idProfessional) ON DELETE SET NULL,
  CONSTRAINT fk_log_actor FOREIGN KEY (actorUserId) REFERENCES users (idUser) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- activity: tasks a professional assigns to a client (activity manager)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS activity (
  idActivity     INT AUTO_INCREMENT PRIMARY KEY,
  idSession      INT NULL,
  idProfessional INT NOT NULL,
  idUser         INT NOT NULL COMMENT 'Client',
  title          VARCHAR(150) NOT NULL,
  description    TEXT NULL,
  dueDate        DATE NULL,
  status         ENUM('pending','done') NOT NULL DEFAULT 'pending',
  completedAt    DATETIME NULL,
  createdAt      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_activity_client (idUser, status),
  KEY idx_activity_professional (idProfessional, status),
  CONSTRAINT fk_activity_session FOREIGN KEY (idSession) REFERENCES `session` (idSession) ON DELETE SET NULL,
  CONSTRAINT fk_activity_professional FOREIGN KEY (idProfessional) REFERENCES professional (idProfessional) ON DELETE CASCADE,
  CONSTRAINT fk_activity_client FOREIGN KEY (idUser) REFERENCES users (idUser) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- digitalresource: marketplace of digital resources
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS digitalresource (
  idResource     INT AUTO_INCREMENT PRIMARY KEY,
  idProfessional INT NOT NULL,
  title          VARCHAR(150) NOT NULL,
  description    TEXT NULL,
  url            VARCHAR(500) NOT NULL,
  category       VARCHAR(60)  NOT NULL,
  price          DECIMAL(10,2) NOT NULL DEFAULT 0,
  createdAt      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_resource_category (category),
  KEY idx_resource_professional (idProfessional),
  CONSTRAINT fk_resource_professional FOREIGN KEY (idProfessional) REFERENCES professional (idProfessional) ON DELETE CASCADE,
  CONSTRAINT chk_resource_price CHECK (price >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- payment: SIMULATED payments (demo mode, no real money is processed)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS payment (
  idPayment  INT AUTO_INCREMENT PRIMARY KEY,
  idUser     INT NOT NULL,
  idResource INT NULL,
  idSession  INT NULL,
  amount     DECIMAL(10,2) NOT NULL,
  currency   CHAR(3) NOT NULL DEFAULT 'COP',
  status     ENUM('approved','rejected','pending') NOT NULL DEFAULT 'approved',
  mode       ENUM('demo') NOT NULL DEFAULT 'demo',
  reference  VARCHAR(40) NOT NULL,
  createdAt  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_payment_reference (reference),
  KEY idx_payment_user (idUser),
  CONSTRAINT fk_payment_user FOREIGN KEY (idUser) REFERENCES users (idUser) ON DELETE CASCADE,
  CONSTRAINT fk_payment_resource FOREIGN KEY (idResource) REFERENCES digitalresource (idResource) ON DELETE SET NULL,
  CONSTRAINT fk_payment_session FOREIGN KEY (idSession) REFERENCES `session` (idSession) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- resource_acquisition: which user obtained which resource
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS resource_acquisition (
  idAcquisition INT AUTO_INCREMENT PRIMARY KEY,
  idUser        INT NOT NULL,
  idResource    INT NOT NULL,
  idPayment     INT NULL,
  createdAt     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_acquisition (idUser, idResource),
  CONSTRAINT fk_acquisition_user FOREIGN KEY (idUser) REFERENCES users (idUser) ON DELETE CASCADE,
  CONSTRAINT fk_acquisition_resource FOREIGN KEY (idResource) REFERENCES digitalresource (idResource) ON DELETE CASCADE,
  CONSTRAINT fk_acquisition_payment FOREIGN KEY (idPayment) REFERENCES payment (idPayment) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- contact_message: messages from the contact form or to a professional
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS contact_message (
  idMessage      INT AUTO_INCREMENT PRIMARY KEY,
  idSender       INT NULL COMMENT 'Authenticated sender, if any',
  idProfessional INT NULL COMMENT 'Recipient professional; NULL = message to the BOOST team',
  name           VARCHAR(120) NOT NULL,
  email          VARCHAR(160) NOT NULL,
  subject        VARCHAR(150) NULL,
  message        TEXT NOT NULL,
  status         ENUM('new','read') NOT NULL DEFAULT 'new',
  createdAt      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_contact_professional (idProfessional, status),
  CONSTRAINT fk_contact_sender FOREIGN KEY (idSender) REFERENCES users (idUser) ON DELETE SET NULL,
  CONSTRAINT fk_contact_professional FOREIGN KEY (idProfessional) REFERENCES professional (idProfessional) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
