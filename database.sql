CREATE DATABASE IF NOT EXISTS `trabaholumina_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `trabaholumina_db`;

-- ----------------------------------------------------------------------------
-- 1. users
-- Central authentication and role table (applicant / employer / peso)
-- ----------------------------------------------------------------------------
CREATE TABLE `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `email` VARCHAR(255) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('applicant', 'employer', 'peso') NOT NULL,
  `status` ENUM('pending', 'approved') NOT NULL DEFAULT 'approved',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_users_email` (`email`),
  KEY `idx_users_role_status` (`role`, `status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. applicants
-- Profile details and resume file path linked 1-to-1 with an applicant user
-- ----------------------------------------------------------------------------
CREATE TABLE `applicants` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `full_name` VARCHAR(150) NOT NULL,
  `contact_number` VARCHAR(30) NOT NULL,
  `address` TEXT NOT NULL,
  `education` VARCHAR(255) NOT NULL,
  `resume_path` VARCHAR(500) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_applicants_user_id` (`user_id`),
  CONSTRAINT `fk_applicants_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. skills
-- Master lookup list of skills used by both applicants and job postings
-- ----------------------------------------------------------------------------
CREATE TABLE `skills` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_skills_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. applicant_skills
-- Many-to-many junction table linking applicants to their skills
-- ----------------------------------------------------------------------------
CREATE TABLE `applicant_skills` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `applicant_id` INT UNSIGNED NOT NULL,
  `skill_id` INT UNSIGNED NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_applicant_skill` (`applicant_id`, `skill_id`),
  KEY `idx_applicant_skills_skill_id` (`skill_id`),
  CONSTRAINT `fk_applicant_skills_applicant`
    FOREIGN KEY (`applicant_id`) REFERENCES `applicants` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_applicant_skills_skill`
    FOREIGN KEY (`skill_id`) REFERENCES `skills` (`id`)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. employers
-- Company profile linked 1-to-1 with an employer user (requires PESO approval)
-- ----------------------------------------------------------------------------
CREATE TABLE `employers` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `company_name` VARCHAR(200) NOT NULL,
  `contact_person` VARCHAR(150) NOT NULL,
  `contact_number` VARCHAR(30) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_employers_user_id` (`user_id`),
  CONSTRAINT `fk_employers_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 6. job_postings
-- Job openings created and managed by approved employers
-- ----------------------------------------------------------------------------
CREATE TABLE `job_postings` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `employer_id` INT UNSIGNED NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `description` TEXT NOT NULL,
  `slots` INT UNSIGNED NOT NULL DEFAULT 1,
  `status` ENUM('open', 'closed') NOT NULL DEFAULT 'open',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_job_postings_employer_id` (`employer_id`),
  KEY `idx_job_postings_status` (`status`),
  CONSTRAINT `fk_job_postings_employer`
    FOREIGN KEY (`employer_id`) REFERENCES `employers` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 7. job_skills
-- Many-to-many junction table linking job postings to required skills
-- ----------------------------------------------------------------------------
CREATE TABLE `job_skills` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `job_id` INT UNSIGNED NOT NULL,
  `skill_id` INT UNSIGNED NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_job_skill` (`job_id`, `skill_id`),
  KEY `idx_job_skills_skill_id` (`skill_id`),
  CONSTRAINT `fk_job_skills_job`
    FOREIGN KEY (`job_id`) REFERENCES `job_postings` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_job_skills_skill`
    FOREIGN KEY (`skill_id`) REFERENCES `skills` (`id`)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 8. applications
-- Tracks applicant submissions, statuses, and employer shortlist remarks
-- ----------------------------------------------------------------------------
CREATE TABLE `applications` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `applicant_id` INT UNSIGNED NOT NULL,
  `job_id` INT UNSIGNED NOT NULL,
  `status` ENUM('applied', 'shortlisted', 'rejected') NOT NULL DEFAULT 'applied',
  `remarks` TEXT DEFAULT NULL,
  `applied_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_applicant_job_application` (`applicant_id`, `job_id`),
  KEY `idx_applications_job_id_status` (`job_id`, `status`),
  CONSTRAINT `fk_applications_applicant`
    FOREIGN KEY (`applicant_id`) REFERENCES `applicants` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_applications_job`
    FOREIGN KEY (`job_id`) REFERENCES `job_postings` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- Seed Data: Initial PESO Staff Account & Common Job Fair Skills
-- (Replace placeholder password_hash with output of PHP password_hash())
-- ============================================================================
INSERT INTO `users` (`email`, `password_hash`, `role`, `status`) VALUES
  ('peso.admin@stalumina.gov.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'peso', 'approved');

INSERT INTO `skills` (`name`) VALUES
  ('Customer Service'),
  ('Data Entry'),
  ('Microsoft Office'),
  ('Bookkeeping'),
  ('Sales & Marketing'),
  ('Web Development'),
  ('Technical Support'),
  ('Graphic Design'),
  ('Driving (Professional)'),
  ('Welding & Fabrication');