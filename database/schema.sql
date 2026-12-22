-- ============================================================================
-- Livestock Health Recorder & Vaccination Tracker
-- Database Schema for MySQL 8.0+ / MariaDB 10.5+
-- Database Name: livestock_health_db
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `livestock_health_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `livestock_health_db`;

-- ----------------------------------------------------------------------------
-- 1. users
-- Stores registered farmers, livestock owners, and veterinary users.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `full_name` VARCHAR(120) NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `phone_number` VARCHAR(25) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `village` VARCHAR(100) NOT NULL,
  `district` VARCHAR(100) NOT NULL,
  `role` ENUM('farmer', 'veterinarian', 'admin') NOT NULL DEFAULT 'farmer',
  `reminder_days_before` INT UNSIGNED NOT NULL DEFAULT 7,
  `preferred_language` ENUM('en', 'kn') NOT NULL DEFAULT 'en',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. veterinary_doctors
-- Stores veterinary doctors managed by each user.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `veterinary_doctors` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `doctor_name` VARCHAR(120) NOT NULL,
  `qualification` VARCHAR(150) NOT NULL,
  `phone_number` VARCHAR(25) NOT NULL,
  `email` VARCHAR(150) DEFAULT NULL,
  `address` TEXT DEFAULT NULL,
  `specialization` VARCHAR(150) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_doctors_user` (`user_id`),
  KEY `idx_doctors_name` (`doctor_name`),
  CONSTRAINT `fk_doctors_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. animals
-- Stores registered livestock animals linked to their owner account.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `animals` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `animal_code` VARCHAR(30) NOT NULL,
  `animal_name` VARCHAR(100) NOT NULL,
  `animal_type` ENUM('Cow', 'Buffalo', 'Goat', 'Sheep', 'Poultry', 'Other') NOT NULL,
  `breed` VARCHAR(100) NOT NULL,
  `gender` ENUM('Male', 'Female', 'Unknown') NOT NULL,
  `age` VARCHAR(50) DEFAULT NULL,
  `date_of_birth` DATE DEFAULT NULL,
  `weight_kg` DECIMAL(7,2) DEFAULT NULL,
  `color` VARCHAR(60) DEFAULT NULL,
  `tag_number` VARCHAR(60) NOT NULL,
  `owner_name` VARCHAR(120) NOT NULL,
  `health_status` ENUM('Healthy', 'Sick', 'Under Treatment', 'Recovered') NOT NULL DEFAULT 'Healthy',
  `registration_date` DATE NOT NULL,
  `notes` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_animals_code` (`animal_code`),
  UNIQUE KEY `uq_animals_user_tag` (`user_id`, `tag_number`),
  KEY `idx_animals_user` (`user_id`),
  KEY `idx_animals_type` (`animal_type`),
  KEY `idx_animals_status` (`health_status`),
  KEY `idx_animals_reg_date` (`registration_date`),
  CONSTRAINT `fk_animals_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. health_records
-- Stores chronological medical examination and treatment records per animal.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `health_records` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `animal_id` INT UNSIGNED NOT NULL,
  `doctor_id` INT UNSIGNED DEFAULT NULL,
  `doctor_name` VARCHAR(120) NOT NULL,
  `examination_date` DATE NOT NULL,
  `symptoms` TEXT NOT NULL,
  `disease_name` VARCHAR(150) DEFAULT NULL,
  `diagnosis` TEXT NOT NULL,
  `treatment_given` TEXT NOT NULL,
  `medicines_prescribed` TEXT DEFAULT NULL,
  `health_status` ENUM('Healthy', 'Sick', 'Under Treatment', 'Recovered') NOT NULL DEFAULT 'Under Treatment',
  `next_checkup_date` DATE DEFAULT NULL,
  `additional_notes` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_health_user` (`user_id`),
  KEY `idx_health_animal` (`animal_id`),
  KEY `idx_health_doctor` (`doctor_id`),
  KEY `idx_health_exam_date` (`examination_date`),
  KEY `idx_health_status` (`health_status`),
  CONSTRAINT `fk_health_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_health_animal`
    FOREIGN KEY (`animal_id`) REFERENCES `animals` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_health_doctor`
    FOREIGN KEY (`doctor_id`) REFERENCES `veterinary_doctors` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. vaccinations
-- Stores vaccination history and user-entered next due dates.
-- Note: Status (Completed, Upcoming, Overdue) is calculated dynamically
-- from the current date, vaccination_date, next_due_date, and is_completed.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `vaccinations` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `animal_id` INT UNSIGNED NOT NULL,
  `doctor_id` INT UNSIGNED DEFAULT NULL,
  `doctor_name` VARCHAR(120) NOT NULL,
  `vaccine_name` VARCHAR(150) NOT NULL,
  `disease_prevented` VARCHAR(150) NOT NULL,
  `vaccination_date` DATE NOT NULL,
  `next_due_date` DATE DEFAULT NULL,
  `vaccine_dose` VARCHAR(80) NOT NULL,
  `vaccination_status` ENUM('Completed', 'Upcoming', 'Overdue') NOT NULL DEFAULT 'Completed',
  `is_reminder_completed` TINYINT(1) NOT NULL DEFAULT 0,
  `completed_at` TIMESTAMP NULL DEFAULT NULL,
  `notes` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_vaccinations_user` (`user_id`),
  KEY `idx_vaccinations_animal` (`animal_id`),
  KEY `idx_vaccinations_doctor` (`doctor_id`),
  KEY `idx_vaccinations_date` (`vaccination_date`),
  KEY `idx_vaccinations_due_date` (`next_due_date`),
  KEY `idx_vaccinations_status` (`vaccination_status`),
  CONSTRAINT `fk_vaccinations_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_vaccinations_animal`
    FOREIGN KEY (`animal_id`) REFERENCES `animals` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_vaccinations_doctor`
    FOREIGN KEY (`doctor_id`) REFERENCES `veterinary_doctors` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 6. notifications
-- Stores reminders, activity logs, and alerts per user.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `notifications` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `animal_id` INT UNSIGNED DEFAULT NULL,
  `vaccination_id` INT UNSIGNED DEFAULT NULL,
  `notification_type` ENUM(
    'vaccination_reminder',
    'health_record',
    'animal_activity',
    'vaccination_activity',
    'doctor_activity',
    'system'
  ) NOT NULL DEFAULT 'system',
  `title` VARCHAR(180) NOT NULL,
  `message` TEXT NOT NULL,
  `priority` ENUM('low', 'medium', 'high') NOT NULL DEFAULT 'medium',
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `due_date` DATE DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_notifications_user` (`user_id`),
  KEY `idx_notifications_animal` (`animal_id`),
  KEY `idx_notifications_vaccination` (`vaccination_id`),
  KEY `idx_notifications_read` (`is_read`),
  KEY `idx_notifications_created` (`created_at`),
  CONSTRAINT `fk_notifications_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_notifications_animal`
    FOREIGN KEY (`animal_id`) REFERENCES `animals` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_notifications_vaccination`
    FOREIGN KEY (`vaccination_id`) REFERENCES `vaccinations` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
