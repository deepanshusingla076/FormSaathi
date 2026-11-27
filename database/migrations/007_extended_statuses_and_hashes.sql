-- FormSaathi Migration 007: Extended Application Statuses & File Hashes
-- Copyright (c) 2024-2026 FormSaathi Technologies Pvt. Ltd.
USE formsaathi;

-- 1. Extend application statuses to include the full lifecycle
ALTER TABLE applications
  MODIFY COLUMN status ENUM(
    'NOT_STARTED', 'DRAFT', 'IN_PROGRESS',
    'DOCUMENTS_PENDING', 'READY_TO_APPLY',
    'SUBMITTED', 'COMPLETED', 'CLOSED'
  ) NOT NULL DEFAULT 'DRAFT';

-- 2. Add file hash column for duplicate detection
SET @dbname = DATABASE();
SET @tablename = "documents";

SET @preparedStatement = (SELECT IF(
  (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = @dbname
      AND TABLE_NAME = @tablename
      AND COLUMN_NAME = "file_hash"
  ) > 0,
  "SELECT 1",
  "ALTER TABLE documents ADD COLUMN file_hash VARCHAR(64) NULL AFTER stored_name"
));
PREPARE alterIfNotExists FROM @preparedStatement;
EXECUTE alterIfNotExists;
DEALLOCATE PREPARE alterIfNotExists;

-- 3. Add index on file_hash for fast duplicate lookups
SET @preparedStatement = (SELECT IF(
  (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS
    WHERE TABLE_SCHEMA = @dbname
      AND TABLE_NAME = @tablename
      AND INDEX_NAME = "idx_documents_hash"
  ) > 0,
  "SELECT 1",
  "ALTER TABLE documents ADD INDEX idx_documents_hash (file_hash)"
));
PREPARE alterIfNotExists FROM @preparedStatement;
EXECUTE alterIfNotExists;
DEALLOCATE PREPARE alterIfNotExists;

-- 4. Add personal notes column to applications
SET @tablename = "applications";
SET @preparedStatement = (SELECT IF(
  (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = @dbname
      AND TABLE_NAME = @tablename
      AND COLUMN_NAME = "notes"
  ) > 0,
  "SELECT 1",
  "ALTER TABLE applications ADD COLUMN notes TEXT NULL AFTER status"
));
PREPARE alterIfNotExists FROM @preparedStatement;
EXECUTE alterIfNotExists;
DEALLOCATE PREPARE alterIfNotExists;
