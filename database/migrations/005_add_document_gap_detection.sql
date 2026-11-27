-- FormSaathi Migration 005: Document Gap Detection
-- Copyright (c) 2024-2026 FormSaathi Technologies Pvt. Ltd.
USE formsaathi;

ALTER TABLE documents
    ADD COLUMN document_type VARCHAR(120) NULL AFTER original_name,
    ADD COLUMN issue_date DATE NULL AFTER document_type,
    ADD COLUMN expiry_date DATE NULL AFTER issue_date,
    ADD COLUMN verification_status ENUM('UNVERIFIED', 'REVIEWED', 'REJECTED')
        NOT NULL DEFAULT 'UNVERIFIED' AFTER expiry_date;

CREATE TABLE IF NOT EXISTS application_documents (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    application_id BIGINT NOT NULL,
    document_id BIGINT NOT NULL,
    document_role ENUM('SOURCE_NOTICE', 'SUPPORTING') NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_app_docs_application
        FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE,
    CONSTRAINT fk_app_docs_document
        FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE,
    UNIQUE KEY uq_app_document_role (application_id, document_id, document_role),
    INDEX idx_app_docs_application (application_id),
    INDEX idx_app_docs_document (document_id)
);

CREATE TABLE IF NOT EXISTS application_requirements (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    application_id BIGINT NOT NULL,
    extracted_requirement_id BIGINT NULL,
    title VARCHAR(255) NOT NULL,
    requirement_type VARCHAR(80) NOT NULL,
    status ENUM('MISSING', 'AVAILABLE', 'EXPIRED', 'NEEDS_REVIEW', 'NOT_APPLICABLE')
        NOT NULL DEFAULT 'NEEDS_REVIEW',
    matched_document_id BIGINT NULL,
    source_page INT NULL,
    source_text TEXT NULL,
    reviewed_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_app_req_application
        FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE,
    CONSTRAINT fk_app_req_extracted
        FOREIGN KEY (extracted_requirement_id) REFERENCES extracted_requirements(id) ON DELETE SET NULL,
    CONSTRAINT fk_app_req_document
        FOREIGN KEY (matched_document_id) REFERENCES documents(id) ON DELETE SET NULL,
    UNIQUE KEY uq_app_extracted_requirement (application_id, extracted_requirement_id),
    INDEX idx_app_req_application_status (application_id, status)
);
