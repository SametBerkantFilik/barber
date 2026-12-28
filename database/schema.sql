CREATE TABLE IF NOT EXISTS schema_migrations (
  id VARCHAR(80) NOT NULL PRIMARY KEY,
  applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS app_settings (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  slot_interval_minutes SMALLINT UNSIGNED NOT NULL DEFAULT 30,
  min_lead_minutes SMALLINT UNSIGNED NOT NULL DEFAULT 30,
  max_advance_days SMALLINT UNSIGNED NOT NULL DEFAULT 90,
  max_active_reservations_per_contact SMALLINT UNSIGNED NOT NULL DEFAULT 5,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash CHAR(64) NOT NULL PRIMARY KEY,
  expires_at DATETIME(3) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  revoked_at DATETIME(3) NULL,
  INDEX idx_admin_sessions_active (expires_at, revoked_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS site_contact (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  phone VARCHAR(40) NOT NULL DEFAULT '',
  whatsapp VARCHAR(40) NOT NULL DEFAULT '',
  email VARCHAR(160) NOT NULL DEFAULT '',
  address VARCHAR(500) NOT NULL DEFAULT '',
  maps_url VARCHAR(700) NOT NULL DEFAULT '',
  instagram VARCHAR(300) NOT NULL DEFAULT '',
  show_working_hours TINYINT(1) NOT NULL DEFAULT 0,
  booking_email_enabled TINYINT(1) NOT NULL DEFAULT 0,
  booking_notification_email VARCHAR(160) NOT NULL DEFAULT '',
  customer_email_enabled TINYINT(1) NOT NULL DEFAULT 1,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS services (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  price DECIMAL(10,2) NULL,
  price_label VARCHAR(120) NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  bookable TINYINT(1) NOT NULL DEFAULT 1,
  status VARCHAR(24) NOT NULL DEFAULT 'active',
  featured TINYINT(1) NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 0,
  icon VARCHAR(40) NOT NULL DEFAULT 'scissors',
  package_items JSON NULL,
  whatsapp_only TINYINT(1) NOT NULL DEFAULT 0,
  archived TINYINT(1) NOT NULL DEFAULT 0,
  duration_minutes SMALLINT UNSIGNED NOT NULL DEFAULT 30,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_services_display (archived, active, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS staff (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  booking_name VARCHAR(120) NOT NULL,
  title VARCHAR(80) NOT NULL DEFAULT '',
  image VARCHAR(200) NOT NULL DEFAULT '',
  image_alt VARCHAR(180) NOT NULL DEFAULT '',
  accent VARCHAR(24) NOT NULL DEFAULT '#c6a464',
  active TINYINT(1) NOT NULL DEFAULT 1,
  archived TINYINT(1) NOT NULL DEFAULT 0,
  schedule_mode VARCHAR(20) NOT NULL DEFAULT 'business',
  about_experience VARCHAR(300) NOT NULL DEFAULT '',
  about_specialties VARCHAR(500) NOT NULL DEFAULT '',
  about_services VARCHAR(500) NOT NULL DEFAULT '',
  about_style VARCHAR(500) NOT NULL DEFAULT '',
  about_bio TEXT NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_staff_active (archived, active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS staff_services (
  staff_id VARCHAR(64) NOT NULL,
  service_id VARCHAR(64) NOT NULL,
  PRIMARY KEY (staff_id, service_id),
  CONSTRAINT fk_staff_services_staff FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE,
  CONSTRAINT fk_staff_services_service FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS business_working_hours (
  day_key VARCHAR(16) NOT NULL PRIMARY KEY,
  enabled TINYINT(1) NOT NULL DEFAULT 1,
  open_time TIME NOT NULL,
  close_time TIME NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS staff_working_hours (
  staff_id VARCHAR(64) NOT NULL,
  day_key VARCHAR(16) NOT NULL,
  enabled TINYINT(1) NOT NULL DEFAULT 1,
  open_time TIME NOT NULL,
  close_time TIME NOT NULL,
  PRIMARY KEY (staff_id, day_key),
  CONSTRAINT fk_staff_hours_staff FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS schedule_closures (
  id VARCHAR(80) NOT NULL PRIMARY KEY,
  closure_date DATE NOT NULL,
  scope_type VARCHAR(20) NOT NULL DEFAULT 'business',
  staff_id VARCHAR(64) NULL,
  closure_type VARCHAR(20) NOT NULL,
  start_time TIME NULL,
  end_time TIME NULL,
  internal_note VARCHAR(500) NOT NULL DEFAULT '',
  public_message VARCHAR(500) NOT NULL DEFAULT '',
  show_public_message TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX idx_closures_date (closure_date, scope_type, staff_id),
  CONSTRAINT fk_closure_staff FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS schedule_closure_slots (
  closure_id VARCHAR(80) NOT NULL,
  slot_time TIME NOT NULL,
  PRIMARY KEY (closure_id, slot_time),
  CONSTRAINT fk_closure_slots_closure FOREIGN KEY (closure_id) REFERENCES schedule_closures(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS reservations (
  id VARCHAR(80) NOT NULL PRIMARY KEY,
  service_id VARCHAR(64) NOT NULL,
  staff_id VARCHAR(64) NOT NULL,
  appointment_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  duration_minutes SMALLINT UNSIGNED NOT NULL,
  customer_name VARCHAR(80) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  phone_normalized VARCHAR(20) NOT NULL DEFAULT '',
  customer_email VARCHAR(160) NOT NULL DEFAULT '',
  tracking_token_hash CHAR(64) NULL,
  note VARCHAR(400) NOT NULL DEFAULT '',
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  admin_seen_at DATETIME(3) NULL,
  notification_email_sent_at DATETIME(3) NULL,
  notification_email_error VARCHAR(500) NULL,
  customer_request_email_sent_at DATETIME(3) NULL,
  customer_request_email_error VARCHAR(500) NULL,
  customer_status_email_sent_at DATETIME(3) NULL,
  customer_status_email_error VARCHAR(500) NULL,
  INDEX idx_res_staff_date (staff_id, appointment_date, status, start_time, end_time),
  INDEX idx_res_admin_new (admin_seen_at, status, appointment_date),
  INDEX idx_res_contact_email (customer_email, status, appointment_date),
  INDEX idx_res_contact_phone (phone_normalized, status, appointment_date),
  UNIQUE KEY uq_res_tracking_token_hash (tracking_token_hash),
  CONSTRAINT fk_reservation_service FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE RESTRICT,
  CONSTRAINT fk_reservation_staff FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
