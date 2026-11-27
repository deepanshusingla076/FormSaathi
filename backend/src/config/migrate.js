const fs = require("fs");
const path = require("path");
const { getPool } = require("./db");

async function columnExists(pool, tableName, columnName) {
  const [rows] = await pool.execute(
    `SELECT COUNT(*) AS cnt
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = ?
       AND COLUMN_NAME = ?`,
    [tableName, columnName],
  );
  return Number(rows[0]?.cnt || 0) > 0;
}

async function indexExists(pool, tableName, indexName) {
  const [rows] = await pool.execute(
    `SELECT COUNT(*) AS cnt
     FROM INFORMATION_SCHEMA.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = ?
       AND INDEX_NAME = ?`,
    [tableName, indexName],
  );
  return Number(rows[0]?.cnt || 0) > 0;
}

async function ensureColumn(pool, tableName, columnName, alterSql) {
  if (!(await columnExists(pool, tableName, columnName))) {
    await pool.query(`ALTER TABLE ${tableName} ADD COLUMN ${alterSql}`);
  }
}

async function ensureMigrations() {
  const pool = getPool();

  // 1. Migration 003: Eligibility tables
  await pool.query(`
    CREATE TABLE IF NOT EXISTS extracted_requirements (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      document_id BIGINT NOT NULL,
      page_number INT NOT NULL,
      requirement_type VARCHAR(80) NOT NULL,
      description TEXT NOT NULL,
      operator VARCHAR(10) NULL,
      required_value DECIMAL(15, 4) NULL,
      unit VARCHAR(50) NULL,
      source_text TEXT NOT NULL,
      nlp_confidence DECIMAL(5, 3) NOT NULL DEFAULT 0.000,
      review_status ENUM('CONFIRMED', 'NEEDS_REVIEW', 'REJECTED') NOT NULL DEFAULT 'NEEDS_REVIEW',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_extr_req_document FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE,
      INDEX idx_extr_req_doc (document_id),
      INDEX idx_extr_req_type (requirement_type)
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS applicant_profiles (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      user_id BIGINT NOT NULL UNIQUE,
      annual_income DECIMAL(12, 2) NULL,
      caste_category ENUM('GENERAL', 'OBC', 'SC', 'ST', 'EWS') NULL,
      disability_status BOOLEAN NOT NULL DEFAULT FALSE,
      tenth_percentage DECIMAL(5, 2) NULL,
      twelfth_percentage DECIMAL(5, 2) NULL,
      graduation_cgpa DECIMAL(4, 2) NULL,
      institution_type ENUM('GOVERNMENT', 'PRIVATE_AIDED', 'PRIVATE_UNAIDED') NULL,
      state_of_domicile VARCHAR(60) NULL,
      date_of_birth DATE NULL,
      course VARCHAR(100) NULL,
      academic_year VARCHAR(50) NULL,
      gender ENUM('MALE', 'FEMALE', 'OTHER') NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_profile_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await ensureColumn(pool, "applicant_profiles", "course", "course VARCHAR(100) NULL");
  await ensureColumn(pool, "applicant_profiles", "academic_year", "academic_year VARCHAR(50) NULL");
  await ensureColumn(pool, "applicant_profiles", "gender", "gender ENUM('MALE', 'FEMALE', 'OTHER') NULL");

  await pool.query(`
    CREATE TABLE IF NOT EXISTS eligibility_results (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      user_id BIGINT NOT NULL,
      application_id BIGINT NOT NULL,
      overall_status ENUM('LIKELY_ELIGIBLE', 'LIKELY_INELIGIBLE', 'NEEDS_REVIEW', 'INCOMPLETE_DATA') NOT NULL,
      evaluated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_elig_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      CONSTRAINT fk_elig_app FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE,
      INDEX idx_elig_app (application_id)
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS eligibility_requirement_results (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      eligibility_result_id BIGINT NOT NULL,
      requirement_id BIGINT NOT NULL,
      status ENUM('MEETS', 'FAILS', 'NEEDS_REVIEW', 'NOT_CHECKED') NOT NULL,
      user_value TEXT NULL,
      threshold TEXT NULL,
      evidence_page INT NULL,
      notes TEXT NULL,
      CONSTRAINT fk_erresult_result FOREIGN KEY (eligibility_result_id) REFERENCES eligibility_results(id) ON DELETE CASCADE,
      CONSTRAINT fk_erresult_req FOREIGN KEY (requirement_id) REFERENCES extracted_requirements(id) ON DELETE CASCADE
    )
  `);

  // 2. Migration 004: Audit log
  await pool.query(`
    CREATE TABLE IF NOT EXISTS audit_log (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      user_id BIGINT NULL,
      action VARCHAR(80) NOT NULL,
      resource_type VARCHAR(40) NOT NULL,
      resource_id BIGINT NULL,
      ip_address VARCHAR(45) NULL,
      user_agent TEXT NULL,
      metadata JSON NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_audit_user (user_id),
      INDEX idx_audit_action (action),
      INDEX idx_audit_time (created_at)
    )
  `);

  // 3. Migration 005 + 007: Document columns, gap detection tables, extended statuses
  await ensureColumn(pool, "documents", "document_type", "document_type VARCHAR(120) NULL AFTER original_name");
  await ensureColumn(pool, "documents", "issue_date", "issue_date DATE NULL AFTER document_type");
  await ensureColumn(pool, "documents", "expiry_date", "expiry_date DATE NULL AFTER issue_date");
  await ensureColumn(
    pool,
    "documents",
    "verification_status",
    "verification_status ENUM('UNVERIFIED', 'REVIEWED', 'REJECTED') NOT NULL DEFAULT 'UNVERIFIED' AFTER expiry_date",
  );
  await ensureColumn(pool, "documents", "file_hash", "file_hash VARCHAR(64) NULL AFTER stored_name");

  if (!(await indexExists(pool, "documents", "idx_documents_hash"))) {
    await pool.query("ALTER TABLE documents ADD INDEX idx_documents_hash (file_hash)");
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS application_documents (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      application_id BIGINT NOT NULL,
      document_id BIGINT NOT NULL,
      document_role ENUM('SOURCE_NOTICE', 'SUPPORTING') NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_app_docs_application FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE,
      CONSTRAINT fk_app_docs_document FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE,
      UNIQUE KEY uq_app_document_role (application_id, document_id, document_role),
      INDEX idx_app_docs_application (application_id),
      INDEX idx_app_docs_document (document_id)
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS application_requirements (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      application_id BIGINT NOT NULL,
      extracted_requirement_id BIGINT NULL,
      title VARCHAR(255) NOT NULL,
      requirement_type VARCHAR(80) NOT NULL,
      status ENUM('MISSING', 'AVAILABLE', 'EXPIRED', 'NEEDS_REVIEW', 'NOT_APPLICABLE') NOT NULL DEFAULT 'NEEDS_REVIEW',
      matched_document_id BIGINT NULL,
      source_page INT NULL,
      source_text TEXT NULL,
      reviewed_at TIMESTAMP NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_app_req_application FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE,
      CONSTRAINT fk_app_req_extracted FOREIGN KEY (extracted_requirement_id) REFERENCES extracted_requirements(id) ON DELETE SET NULL,
      CONSTRAINT fk_app_req_document FOREIGN KEY (matched_document_id) REFERENCES documents(id) ON DELETE SET NULL,
      UNIQUE KEY uq_app_extracted_requirement (application_id, extracted_requirement_id),
      INDEX idx_app_req_application_status (application_id, status)
    )
  `);

  await pool.query(`
    ALTER TABLE applications
    MODIFY COLUMN status ENUM(
      'NOT_STARTED', 'DRAFT', 'IN_PROGRESS',
      'DOCUMENTS_PENDING', 'READY_TO_APPLY',
      'SUBMITTED', 'COMPLETED', 'CLOSED'
    ) NOT NULL DEFAULT 'DRAFT'
  `);
  await ensureColumn(pool, "applications", "notes", "notes TEXT NULL AFTER status");

  // 4. Migration 006: Scholarships catalog & seed data
  await pool.query(`
    CREATE TABLE IF NOT EXISTS scholarships (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      code VARCHAR(50) NOT NULL UNIQUE,
      name VARCHAR(255) NOT NULL,
      authority VARCHAR(255) NOT NULL,
      description TEXT NOT NULL,
      benefits TEXT NOT NULL,
      eligible_courses VARCHAR(255) NULL,
      target_categories VARCHAR(100) NULL,
      target_gender ENUM('ALL', 'FEMALE', 'MALE') NOT NULL DEFAULT 'ALL',
      target_state VARCHAR(100) NULL,
      min_percentage DECIMAL(5, 2) NULL,
      max_income DECIMAL(12, 2) NULL,
      min_age INT NULL,
      max_age INT NULL,
      disability_only BOOLEAN NOT NULL DEFAULT FALSE,
      deadline DATE NULL,
      official_portal_url VARCHAR(500) NOT NULL,
      guidelines_url VARCHAR(500) NULL,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_scholarships_active (is_active),
      INDEX idx_scholarships_category (target_categories),
      INDEX idx_scholarships_state (target_state)
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS scholarship_criteria (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      scholarship_id BIGINT NOT NULL,
      criterion_type VARCHAR(80) NOT NULL,
      operator VARCHAR(10) NULL,
      required_value DECIMAL(15, 4) NULL,
      required_text VARCHAR(255) NULL,
      unit VARCHAR(50) NULL,
      description TEXT NOT NULL,
      is_mandatory BOOLEAN NOT NULL DEFAULT TRUE,
      weight INT NOT NULL DEFAULT 20,
      CONSTRAINT fk_criteria_scholarship FOREIGN KEY (scholarship_id) REFERENCES scholarships(id) ON DELETE CASCADE,
      INDEX idx_criteria_scholarship (scholarship_id),
      INDEX idx_criteria_type (criterion_type)
    )
  `);

  const [countRows] = await pool.execute("SELECT COUNT(*) AS cnt FROM scholarships");
  if (Number(countRows[0]?.cnt || 0) === 0) {
    const seedPath = path.resolve(__dirname, "../../../database/migrations/006_add_scholarships.sql");
    if (fs.existsSync(seedPath)) {
      const sql = fs.readFileSync(seedPath, "utf8");
      const seedStart = sql.indexOf("-- 4. Seed");
      if (seedStart !== -1) {
        const seedSql = sql
          .slice(seedStart)
          .split(/;\s*(?:\r?\n|$)/)
          .map((stmt) => stmt.replace(/^(--[^\r\n]*[\r\n]+|\s)+/, "").trim())
          .filter((stmt) => stmt && /^(INSERT|SET)/i.test(stmt));
        for (const stmt of seedSql) {
          await pool.query(stmt);
        }
      }
    }
  }

  // 5. Migration 008: Notifications table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS notifications (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      user_id BIGINT NOT NULL,
      application_id BIGINT NULL,
      type ENUM('DEADLINE_REMINDER', 'GAP_ALERT', 'SYSTEM') NOT NULL DEFAULT 'DEADLINE_REMINDER',
      title VARCHAR(255) NOT NULL,
      message TEXT NOT NULL,
      due_date DATE NULL,
      is_read BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      CONSTRAINT fk_notifications_application FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE,
      INDEX idx_notifications_user_read (user_id, is_read, created_at)
    )
  `);
}

module.exports = { ensureMigrations };
