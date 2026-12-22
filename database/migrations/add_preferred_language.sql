-- Migration: Add preferred_language column to users table
-- Safe to run on existing livestock_health_db installations.
USE `livestock_health_db`;

ALTER TABLE `users`
  ADD COLUMN `preferred_language` ENUM('en', 'kn') NOT NULL DEFAULT 'en'
  AFTER `reminder_days_before`;
