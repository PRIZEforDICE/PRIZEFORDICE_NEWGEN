-- =============================================================================
-- PRIZE FOR DICE — Optional Hostinger MySQL / MariaDB Reference Schema
-- =============================================================================
-- IMPORTANT:
--   - This file is a REFERENCE schema only and is NOT auto-executed by the app.
--   - PocketBase + existing DATA_DIR stores remain the Single Source of Truth
--     for authentication, user accounts, CMS content, news, schedules, and files.
--   - Execute this schema manually ONLY on your approved staging/production
--     database AFTER verifying credentials and backups.
-- =============================================================================

SET NAMES utf8mb4;
SET time_zone = '+00:00';

-- 1. Aggregated daily pageviews (zero PII, optimized for burst batch upserts)
CREATE TABLE IF NOT EXISTS `pfd_analytics_daily` (
  `event_date` CHAR(10) NOT NULL COMMENT 'YYYY-MM-DD in Asia/Bangkok',
  `page_path` VARCHAR(120) NOT NULL,
  `view_count` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`event_date`, `page_path`),
  KEY `idx_analytics_date` (`event_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Campaign submissions (optional high-concurrency write path with idempotency)
CREATE TABLE IF NOT EXISTS `pfd_campaign_submissions` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `campaign_slug` VARCHAR(64) NOT NULL,
  `idempotency_key` VARCHAR(96) NOT NULL,
  `payload_json` JSON NOT NULL,
  `member_ref` VARCHAR(64) NULL COMMENT 'Optional PocketBase member ID reference',
  `status` ENUM('pending', 'accepted', 'flagged', 'archived') NOT NULL DEFAULT 'accepted',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_campaign_idempotency` (`campaign_slug`, `idempotency_key`),
  KEY `idx_campaign_status_created` (`campaign_slug`, `status`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Interactive / game score telemetry (optional leaderboard & anti-duplicate writes)
CREATE TABLE IF NOT EXISTS `pfd_game_events` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `game_slug` VARCHAR(48) NOT NULL,
  `idempotency_key` VARCHAR(96) NOT NULL,
  `player_ref` VARCHAR(64) NULL,
  `score` INT UNSIGNED NOT NULL DEFAULT 0,
  `duration_ms` INT UNSIGNED NOT NULL DEFAULT 0,
  `metadata_json` JSON NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_game_idempotency` (`game_slug`, `idempotency_key`),
  KEY `idx_game_score_created` (`game_slug`, `score` DESC, `created_at` DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Background job records (optional idempotent worker coordination)
CREATE TABLE IF NOT EXISTS `pfd_background_jobs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `job_type` VARCHAR(64) NOT NULL,
  `dedupe_key` VARCHAR(128) NULL,
  `state` ENUM('queued', 'running', 'completed', 'failed') NOT NULL DEFAULT 'queued',
  `attempts` TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `last_error_code` VARCHAR(48) NULL,
  `run_after` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_job_dedupe` (`job_type`, `dedupe_key`),
  KEY `idx_job_poll` (`state`, `run_after`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
