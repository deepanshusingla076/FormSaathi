-- FormSaathi Database Schema
-- Copyright (c) 2024-2026 FormSaathi Technologies Pvt. Ltd.
-- All rights reserved.
-- 
-- For older databases, apply only migrations whose changes are missing.
-- A new database needs migrations 003, 004, and 005 after this schema.
--
-- applicant_profiles (migration 003) links 1-to-1 with users(id)
-- and stores user eligibility attributes for scheme evaluation.

CREATE DATABASE IF NOT EXISTS formsaathi;
USE formsaathi;

CREATE TABLE IF NOT EXISTS users (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(40) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS documents (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    original_name VARCHAR(255) NOT NULL,
    stored_name VARCHAR(255) NOT NULL UNIQUE,
    status ENUM('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED')
        NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_documents_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE CASCADE,
    INDEX idx_documents_user_created (user_id, created_at)
);

CREATE TABLE IF NOT EXISTS document_pages (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    document_id BIGINT NOT NULL,
    page_number INT NOT NULL,
    extracted_text MEDIUMTEXT NOT NULL,
    extraction_method ENUM('TEXT', 'OCR') NOT NULL DEFAULT 'TEXT',
    ocr_confidence DECIMAL(5, 3) NULL,
    CONSTRAINT fk_document_pages_document
        FOREIGN KEY (document_id) REFERENCES documents(id)
        ON DELETE CASCADE,
    UNIQUE KEY uq_document_page (document_id, page_number)
);

CREATE TABLE IF NOT EXISTS applications (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    name VARCHAR(255) NOT NULL,
    deadline DATE NULL,
    status ENUM('DRAFT', 'IN_PROGRESS', 'SUBMITTED', 'CLOSED')
        NOT NULL DEFAULT 'DRAFT',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_applications_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS requirements (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    application_id BIGINT NOT NULL,
    requirement_type VARCHAR(80) NOT NULL,
    description TEXT NOT NULL,
    operator VARCHAR(10) NULL,
    required_value DECIMAL(12, 2) NULL,
    unit VARCHAR(30) NULL,
    review_status ENUM('CONFIRMED', 'NEEDS_REVIEW')
        NOT NULL DEFAULT 'NEEDS_REVIEW',
    CONSTRAINT fk_requirements_application
        FOREIGN KEY (application_id) REFERENCES applications(id)
        ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS requirement_evidence (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    requirement_id BIGINT NOT NULL,
    page_number INT NOT NULL,
    source_text TEXT NOT NULL,
    CONSTRAINT fk_evidence_requirement
        FOREIGN KEY (requirement_id) REFERENCES requirements(id)
        ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS checklist_items (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    application_id BIGINT NOT NULL,
    title VARCHAR(255) NOT NULL,
    completed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_checklist_application
        FOREIGN KEY (application_id) REFERENCES applications(id)
        ON DELETE CASCADE
);
