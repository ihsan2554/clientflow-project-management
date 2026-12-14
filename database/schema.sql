-- ============================================================================
-- Project & Client Management System - Database Schema
-- MySQL 8.x
-- ============================================================================

DROP DATABASE IF EXISTS project_management;
CREATE DATABASE project_management CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE project_management;

-- ----------------------------------------------------------------------------
-- users
-- ----------------------------------------------------------------------------
CREATE TABLE users (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name          VARCHAR(120) NOT NULL,
  email         VARCHAR(190) NOT NULL,
  password      VARCHAR(255) NOT NULL,
  role          ENUM('admin','manager','member') NOT NULL DEFAULT 'member',
  department    VARCHAR(100) DEFAULT NULL,
  phone         VARCHAR(40)  DEFAULT NULL,
  status        ENUM('active','inactive') NOT NULL DEFAULT 'active',
  avatar_url    VARCHAR(255) DEFAULT NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_role (role),
  KEY idx_users_status (status)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- clients
-- ----------------------------------------------------------------------------
CREATE TABLE clients (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  company_name   VARCHAR(160) NOT NULL,
  contact_person VARCHAR(120) NOT NULL,
  email          VARCHAR(190) NOT NULL,
  phone          VARCHAR(40)  DEFAULT NULL,
  website        VARCHAR(190) DEFAULT NULL,
  industry       VARCHAR(100) DEFAULT NULL,
  address        VARCHAR(255) DEFAULT NULL,
  city           VARCHAR(100) DEFAULT NULL,
  state          VARCHAR(100) DEFAULT NULL,
  country        VARCHAR(100) DEFAULT NULL,
  status         ENUM('lead','active','inactive','completed') NOT NULL DEFAULT 'lead',
  notes          TEXT DEFAULT NULL,
  created_by     INT UNSIGNED DEFAULT NULL,
  created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_clients_email (email),
  KEY idx_clients_status (status),
  KEY idx_clients_industry (industry),
  KEY idx_clients_company (company_name),
  CONSTRAINT fk_clients_created_by FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- projects
-- ----------------------------------------------------------------------------
CREATE TABLE projects (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name         VARCHAR(180) NOT NULL,
  client_id    INT UNSIGNED NOT NULL,
  description  TEXT DEFAULT NULL,
  manager_id   INT UNSIGNED DEFAULT NULL,
  start_date   DATE DEFAULT NULL,
  deadline     DATE DEFAULT NULL,
  budget       DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  status       ENUM('planning','in_progress','on_hold','completed','cancelled') NOT NULL DEFAULT 'planning',
  priority     ENUM('low','medium','high','critical') NOT NULL DEFAULT 'medium',
  progress     TINYINT UNSIGNED NOT NULL DEFAULT 0,
  created_by   INT UNSIGNED DEFAULT NULL,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_projects_client (client_id),
  KEY idx_projects_manager (manager_id),
  KEY idx_projects_status (status),
  KEY idx_projects_priority (priority),
  KEY idx_projects_deadline (deadline),
  CONSTRAINT fk_projects_client  FOREIGN KEY (client_id)  REFERENCES clients (id) ON DELETE CASCADE,
  CONSTRAINT fk_projects_manager FOREIGN KEY (manager_id) REFERENCES users (id)  ON DELETE SET NULL,
  CONSTRAINT fk_projects_created_by FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT chk_projects_progress CHECK (progress BETWEEN 0 AND 100)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- project_members  (many-to-many users <-> projects)
-- ----------------------------------------------------------------------------
CREATE TABLE project_members (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  project_id   INT UNSIGNED NOT NULL,
  user_id      INT UNSIGNED NOT NULL,
  role_in_project VARCHAR(80) DEFAULT 'Contributor',
  added_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_project_member (project_id, user_id),
  KEY idx_pm_user (user_id),
  CONSTRAINT fk_pm_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
  CONSTRAINT fk_pm_user    FOREIGN KEY (user_id)    REFERENCES users (id)    ON DELETE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- tasks
-- ----------------------------------------------------------------------------
CREATE TABLE tasks (
  id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name            VARCHAR(200) NOT NULL,
  description     TEXT DEFAULT NULL,
  project_id      INT UNSIGNED NOT NULL,
  assigned_to     INT UNSIGNED DEFAULT NULL,
  priority        ENUM('low','medium','high','critical') NOT NULL DEFAULT 'medium',
  status          ENUM('todo','in_progress','review','completed') NOT NULL DEFAULT 'todo',
  due_date        DATE DEFAULT NULL,
  estimated_hours DECIMAL(6,2) DEFAULT 0.00,
  actual_hours    DECIMAL(6,2) DEFAULT 0.00,
  progress        TINYINT UNSIGNED NOT NULL DEFAULT 0,
  created_by      INT UNSIGNED DEFAULT NULL,
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_tasks_project (project_id),
  KEY idx_tasks_assigned (assigned_to),
  KEY idx_tasks_status (status),
  KEY idx_tasks_priority (priority),
  KEY idx_tasks_due (due_date),
  CONSTRAINT fk_tasks_project FOREIGN KEY (project_id)  REFERENCES projects (id) ON DELETE CASCADE,
  CONSTRAINT fk_tasks_user    FOREIGN KEY (assigned_to) REFERENCES users (id)    ON DELETE SET NULL,
  CONSTRAINT fk_tasks_created_by FOREIGN KEY (created_by) REFERENCES users (id)  ON DELETE SET NULL,
  CONSTRAINT chk_tasks_progress CHECK (progress BETWEEN 0 AND 100)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- invoices
-- ----------------------------------------------------------------------------
CREATE TABLE invoices (
  id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  invoice_number  VARCHAR(40) NOT NULL,
  client_id       INT UNSIGNED NOT NULL,
  project_id      INT UNSIGNED DEFAULT NULL,
  invoice_date    DATE NOT NULL,
  due_date        DATE NOT NULL,
  amount          DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  amount_paid     DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  status          ENUM('draft','sent','paid','partially_paid','overdue') NOT NULL DEFAULT 'draft',
  notes           TEXT DEFAULT NULL,
  created_by      INT UNSIGNED DEFAULT NULL,
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_invoice_number (invoice_number),
  KEY idx_invoices_client (client_id),
  KEY idx_invoices_project (project_id),
  KEY idx_invoices_status (status),
  KEY idx_invoices_due (due_date),
  CONSTRAINT fk_invoices_client  FOREIGN KEY (client_id)  REFERENCES clients (id)  ON DELETE CASCADE,
  CONSTRAINT fk_invoices_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE SET NULL,
  CONSTRAINT fk_invoices_created_by FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- payments
-- ----------------------------------------------------------------------------
CREATE TABLE payments (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  invoice_id    INT UNSIGNED NOT NULL,
  amount        DECIMAL(12,2) NOT NULL,
  payment_date  DATE NOT NULL,
  method        ENUM('bank_transfer','credit_card','cash','cheque','paypal','other') NOT NULL DEFAULT 'bank_transfer',
  reference     VARCHAR(120) DEFAULT NULL,
  notes         VARCHAR(255) DEFAULT NULL,
  recorded_by   INT UNSIGNED DEFAULT NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_payments_invoice (invoice_id),
  KEY idx_payments_date (payment_date),
  CONSTRAINT fk_payments_invoice FOREIGN KEY (invoice_id) REFERENCES invoices (id) ON DELETE CASCADE,
  CONSTRAINT fk_payments_user    FOREIGN KEY (recorded_by) REFERENCES users (id)   ON DELETE SET NULL
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- notes  (polymorphic: attached to client or project)
-- ----------------------------------------------------------------------------
CREATE TABLE notes (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  entity_type  ENUM('client','project','task') NOT NULL,
  entity_id    INT UNSIGNED NOT NULL,
  body         TEXT NOT NULL,
  created_by   INT UNSIGNED DEFAULT NULL,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_notes_entity (entity_type, entity_id),
  KEY idx_notes_user (created_by),
  CONSTRAINT fk_notes_user FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- activities  (audit / activity log)
-- ----------------------------------------------------------------------------
CREATE TABLE activities (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id      INT UNSIGNED DEFAULT NULL,
  action       VARCHAR(80) NOT NULL,
  entity_type  VARCHAR(40) DEFAULT NULL,
  entity_id    INT UNSIGNED DEFAULT NULL,
  description  VARCHAR(255) NOT NULL,
  meta         JSON DEFAULT NULL,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_activities_user (user_id),
  KEY idx_activities_entity (entity_type, entity_id),
  KEY idx_activities_created (created_at),
  CONSTRAINT fk_activities_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- notifications
-- ----------------------------------------------------------------------------
CREATE TABLE notifications (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id      INT UNSIGNED NOT NULL,
  type         VARCHAR(60) NOT NULL,
  title        VARCHAR(160) NOT NULL,
  message      VARCHAR(255) NOT NULL,
  link         VARCHAR(190) DEFAULT NULL,
  is_read      TINYINT(1) NOT NULL DEFAULT 0,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_notifications_user (user_id, is_read),
  KEY idx_notifications_created (created_at),
  CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- Helpful composite / covering indexes for dashboard queries
-- ----------------------------------------------------------------------------
CREATE INDEX idx_projects_status_deadline ON projects (status, deadline);
CREATE INDEX idx_tasks_status_due ON tasks (status, due_date);
CREATE INDEX idx_invoices_status_due ON invoices (status, due_date);
