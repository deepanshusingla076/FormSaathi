-- FormSaathi Migration 003: Eligibility Engine Tables
-- Copyright (c) 2024-2026 FormSaathi Technologies Pvt. Ltd.
USE formsaathi;

-- NLP-extracted requirements from official PDF documents
CREATE TABLE IF NOT EXISTS extracted_requirements (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    document_id BIGINT NOT NULL,
    page_number INT NOT NULL,
    requirement_type VARCHAR(80) NOT NULL,
    description TEXT NOT NULL,
    operator VARCHAR(10) NULL COMMENT '<= >= = != CONTAINS',
    required_value DECIMAL(15, 4) NULL,
    unit VARCHAR(50) NULL,
    source_text TEXT NOT NULL COMMENT 'verbatim text from PDF page',
    nlp_confidence DECIMAL(5, 3) NOT NULL DEFAULT 0.000,
    review_status ENUM('CONFIRMED', 'NEEDS_REVIEW', 'REJECTED') NOT NULL DEFAULT 'NEEDS_REVIEW',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_extr_req_document FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE,
    INDEX idx_extr_req_doc (document_id),
    INDEX idx_extr_req_type (requirement_type)
);

-- User-provided eligibility data for evaluation
CREATE TABLE IF NOT EXISTS applicant_profiles (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL UNIQUE,
    annual_income DECIMAL(12, 2) NULL COMMENT 'INR per year',
    caste_category ENUM('GENERAL', 'OBC', 'SC', 'ST', 'EWS') NULL,
    disability_status BOOLEAN NOT NULL DEFAULT FALSE,
    tenth_percentage DECIMAL(5, 2) NULL,
    twelfth_percentage DECIMAL(5, 2) NULL,
    graduation_cgpa DECIMAL(4, 2) NULL,
    institution_type ENUM('GOVERNMENT', 'PRIVATE_AIDED', 'PRIVATE_UNAIDED') NULL,
    state_of_domicile VARCHAR(60) NULL,
    date_of_birth DATE NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_profile_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Eligibility evaluation results
CREATE TABLE IF NOT EXISTS eligibility_results (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    application_id BIGINT NOT NULL,
    overall_status ENUM('LIKELY_ELIGIBLE', 'LIKELY_INELIGIBLE', 'NEEDS_REVIEW', 'INCOMPLETE_DATA') NOT NULL,
    evaluated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_elig_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_elig_app FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE,
    INDEX idx_elig_app (application_id)
);

-- Per-requirement evaluation detail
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
);
