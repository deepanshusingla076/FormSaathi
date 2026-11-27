-- FormSaathi Migration 005: AI Scholarship Recommendation Engine
-- Copyright (c) 2024-2026 FormSaathi Technologies Pvt. Ltd.
-- All rights reserved.

USE formsaathi;

-- 1. Extend applicant_profiles with course, academic_year, and gender if not already present
SET @dbname = DATABASE();
SET @tablename = "applicant_profiles";

SET @preparedStatement = (SELECT IF(
  (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = @dbname
      AND TABLE_NAME = @tablename
      AND COLUMN_NAME = "course"
  ) > 0,
  "SELECT 1",
  "ALTER TABLE applicant_profiles ADD COLUMN course VARCHAR(100) NULL"
));
PREPARE alterIfNotExists FROM @preparedStatement;
EXECUTE alterIfNotExists;
DEALLOCATE PREPARE alterIfNotExists;

SET @preparedStatement = (SELECT IF(
  (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = @dbname
      AND TABLE_NAME = @tablename
      AND COLUMN_NAME = "academic_year"
  ) > 0,
  "SELECT 1",
  "ALTER TABLE applicant_profiles ADD COLUMN academic_year VARCHAR(50) NULL"
));
PREPARE alterIfNotExists FROM @preparedStatement;
EXECUTE alterIfNotExists;
DEALLOCATE PREPARE alterIfNotExists;

SET @preparedStatement = (SELECT IF(
  (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = @dbname
      AND TABLE_NAME = @tablename
      AND COLUMN_NAME = "gender"
  ) > 0,
  "SELECT 1",
  "ALTER TABLE applicant_profiles ADD COLUMN gender ENUM('MALE', 'FEMALE', 'OTHER') NULL"
));
PREPARE alterIfNotExists FROM @preparedStatement;
EXECUTE alterIfNotExists;
DEALLOCATE PREPARE alterIfNotExists;

-- 2. Master Scholarships Catalog Table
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
);

-- 3. Detailed Criteria Table for Each Scholarship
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
);

-- 4. Seed Verified Official Indian Scholarships
INSERT INTO scholarships (
    code, name, authority, description, benefits, eligible_courses,
    target_categories, target_gender, target_state, min_percentage,
    max_income, min_age, max_age, disability_only, deadline,
    official_portal_url, guidelines_url, is_active
) VALUES
(
    'FS-POSE-2026',
    'Promotion of Science Education (POSE) Scholarship Scheme 2026-27',
    'Haryana State Council for Science, Innovation & Technology (HSCSIT), Government of Haryana',
    'Merit scholarship for meritorious students pursuing basic and natural science undergraduate and postgraduate programmes (B.Sc., BS, Integrated M.Sc.) in Haryana.',
    '₹4,000 per month for B.Sc. students + ₹4,000 one-time contingency grant; ₹6,000 per month for M.Sc. students + ₹5,000 contingency grant.',
    'Basic & Natural Sciences, B.Sc., B.S., M.Sc., Integrated MS',
    'GENERAL,OBC,SC,ST,EWS',
    'ALL',
    'Haryana',
    80.00,
    NULL,
    17,
    30,
    FALSE,
    '2026-09-30',
    'https://harchhatravratti.highereduhry.ac.in/',
    'https://harchhatravratti.highereduhry.ac.in/Notices/POSEGuidelinesandAnnesures2026.pdf',
    TRUE
),
(
    'FS-CSSS-2026',
    'Central Sector Scheme of Scholarships for College and University Students (CSSS)',
    'Department of Higher Education, Ministry of Education, Government of India',
    'Central scholarship awarded to meritorious students from low-income families pursuing regular graduate and postgraduate courses in colleges and universities.',
    '₹12,000 per annum for the first 3 years of graduation; ₹20,000 per annum at the postgraduate stage.',
    'Regular Degree, B.A., B.Sc., B.Com., B.Tech., M.A., M.Sc.',
    'GENERAL,OBC,SC,ST,EWS',
    'ALL',
    NULL,
    80.00,
    450000.00,
    17,
    28,
    FALSE,
    '2026-10-31',
    'https://scholarships.gov.in/',
    'https://scholarships.gov.in/public/schemeGuidelines/CSSS_GUIDLINES_07022024_updated.pdf',
    TRUE
),
(
    'FS-SC-POSTMATRIC',
    'Post-Matric Scholarship Scheme for SC Students',
    'Ministry of Social Justice & Empowerment, Government of India / State Governments',
    'Centrally sponsored scheme providing financial assistance to Scheduled Caste students at post-matriculation or post-secondary stage to enable them to complete their education.',
    '100% compulsory non-refundable fees reimbursed + monthly maintenance allowance up to ₹13,500 per year + study tour and thesis grants.',
    'Class 11, 12, Diploma, ITI, B.A., B.Sc., B.Tech, M.A., M.Sc., Professional Degrees',
    'SC',
    'ALL',
    NULL,
    50.00,
    250000.00,
    NULL,
    35,
    FALSE,
    '2026-08-31',
    'https://scholarships.gov.in/',
    'https://scholarships.gov.in/All-Scholarships',
    TRUE
),
(
    'FS-ST-FELLOWSHIP',
    'National Fellowship and Scholarship for Higher Education of ST Students',
    'Ministry of Tribal Affairs, Government of India',
    'Provides financial support to meritorious Scheduled Tribe students admitted into notified Top-Class Institutes (IITs, NITs, IIMs, AIIMS, Central Universities).',
    'Full tuition fees paid directly to the institute + ₹3,000/month living expenses + ₹5,000/year books allowance + ₹45,000 one-time computer grant.',
    'Professional, Technical, B.Tech, MBBS, MBA, M.Tech, Ph.D.',
    'ST',
    'ALL',
    NULL,
    55.00,
    600000.00,
    NULL,
    35,
    FALSE,
    '2026-11-30',
    'https://scholarships.gov.in/',
    'https://scholarships.gov.in/public/schemeGuidelines/tribalfellowshipguideline.pdf',
    TRUE
),
(
    'FS-PRAGATI-2026',
    'AICTE Pragati Scholarship Scheme for Girl Students',
    'All India Council for Technical Education (AICTE), Ministry of Education',
    'Empowers young women pursuing technical education in AICTE-approved degree and diploma institutions across India (up to two daughters per family).',
    '₹50,000 per annum towards tuition fees, computer purchase, stationery, books, and equipment for each year of study.',
    'Technical Degree, Diploma, B.Tech, B.E., B.Pharm, B.Arch, Polytechnic',
    'GENERAL,OBC,SC,ST,EWS',
    'FEMALE',
    NULL,
    60.00,
    800000.00,
    16,
    30,
    FALSE,
    '2026-12-31',
    'https://www.aicte-pragati-saksham-gov.in/',
    'https://aicte-qa.aicte-india.org/sites/default/files/prasak-1920-faq.pdf',
    TRUE
),
(
    'FS-DEPWD-2026',
    'Scholarship for Students with Disabilities (DEPwD)',
    'Department of Empowerment of Persons with Disabilities, Ministry of Social Justice',
    'Comprehensive scholarship support for students with 40% or more benchmark disabilities studying from Class 9th through postgraduate and professional degrees.',
    'Full tuition fee coverage + maintenance allowance up to ₹4,000/month + book allowance + disability assistive device allowances.',
    'All Courses, Graduate, Postgraduate, Diploma, Professional',
    'GENERAL,OBC,SC,ST,EWS',
    'ALL',
    NULL,
    45.00,
    250000.00,
    NULL,
    35,
    TRUE,
    '2026-11-15',
    'https://scholarships.gov.in/',
    'https://scholarships.gov.in/public/schemeGuidelines/DEPDGuidelines_1.pdf',
    TRUE
),
(
    'FS-OBC-POSTMATRIC',
    'Post-Matric Scholarship for OBC & EWS Students',
    'Ministry of Social Justice & Empowerment, Government of India',
    'Assistance to students belonging to Other Backward Classes (OBC - Non Creamy Layer) and Economically Weaker Sections (EWS) pursuing post-matric studies.',
    'Maintenance allowance up to ₹10,000/year + study tour charges + thesis typing charges + reader allowance for blind students.',
    'Class 11, 12, Graduate, Postgraduate, Diploma, ITI, Technical Degrees',
    'OBC,EWS',
    'ALL',
    NULL,
    50.00,
    250000.00,
    NULL,
    35,
    FALSE,
    '2026-10-31',
    'https://scholarships.gov.in/',
    'https://scholarships.gov.in/All-Scholarships',
    TRUE
),
(
    'FS-HAR-PMS-2026',
    'Haryana State Meritorious Post-Matric Scholarship for BC/OBC',
    'Directorate of Higher Education, Government of Haryana',
    'State government scholarship for Backward Classes (Block A & B) students with Haryana domicile pursuing higher education in recognised institutions.',
    'Tuition fee reimbursement + monthly maintenance allowance + annual book grant.',
    'B.A., B.Sc., B.Com., B.Tech, M.A., Professional Courses',
    'OBC',
    'ALL',
    'Haryana',
    60.00,
    300000.00,
    NULL,
    30,
    FALSE,
    '2026-08-31',
    'https://harchhatravratti.highereduhry.ac.in/',
    'https://harchhatravratti.highereduhry.ac.in/Eligibility',
    TRUE
)
ON DUPLICATE KEY UPDATE name=VALUES(name), benefits=VALUES(benefits), deadline=VALUES(deadline);

-- 5. Seed Criteria for Evaluation
-- POSE (FS-POSE-2026)
INSERT INTO scholarship_criteria (scholarship_id, criterion_type, operator, required_value, required_text, unit, description, is_mandatory, weight)
SELECT id, 'domicile_requirement', '=', NULL, 'Haryana', 'state', 'Applicant must be a permanent resident of Haryana', TRUE, 25 FROM scholarships WHERE code = 'FS-POSE-2026';
INSERT INTO scholarship_criteria (scholarship_id, criterion_type, operator, required_value, required_text, unit, description, is_mandatory, weight)
SELECT id, 'percentage_threshold', '>=', 80.00, NULL, 'percentage', 'Minimum 80% marks in Class 12th board examination', TRUE, 30 FROM scholarships WHERE code = 'FS-POSE-2026';
INSERT INTO scholarship_criteria (scholarship_id, criterion_type, operator, required_value, required_text, unit, description, is_mandatory, weight)
SELECT id, 'course_requirement', 'CONTAINS', NULL, 'Science', 'course', 'Enrolled in B.Sc. or Integrated M.Sc. basic natural science course', TRUE, 20 FROM scholarships WHERE code = 'FS-POSE-2026';
INSERT INTO scholarship_criteria (scholarship_id, criterion_type, operator, required_value, required_text, unit, description, is_mandatory, weight)
SELECT id, 'age_limit', '<=', 30.00, NULL, 'years', 'Age must not exceed 30 years as of application closing date', FALSE, 15 FROM scholarships WHERE code = 'FS-POSE-2026';
INSERT INTO scholarship_criteria (scholarship_id, criterion_type, operator, required_value, required_text, unit, description, is_mandatory, weight)
SELECT id, 'document_required', 'PRESENT', NULL, 'Marksheet', 'document', 'Class 10th and 12th Marksheets required', TRUE, 10 FROM scholarships WHERE code = 'FS-POSE-2026';

-- CSSS (FS-CSSS-2026)
INSERT INTO scholarship_criteria (scholarship_id, criterion_type, operator, required_value, required_text, unit, description, is_mandatory, weight)
SELECT id, 'income_limit', '<=', 450000.00, NULL, 'INR/year', 'Annual family income must not exceed ₹4,50,000 from all sources', TRUE, 35 FROM scholarships WHERE code = 'FS-CSSS-2026';
INSERT INTO scholarship_criteria (scholarship_id, criterion_type, operator, required_value, required_text, unit, description, is_mandatory, weight)
SELECT id, 'percentage_threshold', '>=', 80.00, NULL, 'percentage', 'Minimum 80th percentile / 80% marks in Class 12th', TRUE, 35 FROM scholarships WHERE code = 'FS-CSSS-2026';
INSERT INTO scholarship_criteria (scholarship_id, criterion_type, operator, required_value, required_text, unit, description, is_mandatory, weight)
SELECT id, 'document_required', 'PRESENT', NULL, 'Income Certificate', 'document', 'Current financial year Income Certificate issued by Revenue Authority', TRUE, 15 FROM scholarships WHERE code = 'FS-CSSS-2026';
INSERT INTO scholarship_criteria (scholarship_id, criterion_type, operator, required_value, required_text, unit, description, is_mandatory, weight)
SELECT id, 'document_required', 'PRESENT', NULL, 'Aadhaar Card', 'document', 'Aadhaar Card linked to active student bank account', TRUE, 15 FROM scholarships WHERE code = 'FS-CSSS-2026';

-- Post-Matric SC (FS-SC-POSTMATRIC)
INSERT INTO scholarship_criteria (scholarship_id, criterion_type, operator, required_value, required_text, unit, description, is_mandatory, weight)
SELECT id, 'caste_category', '=', NULL, 'SC', 'category', 'Applicant must belong to Scheduled Caste (SC) category', TRUE, 40 FROM scholarships WHERE code = 'FS-SC-POSTMATRIC';
INSERT INTO scholarship_criteria (scholarship_id, criterion_type, operator, required_value, required_text, unit, description, is_mandatory, weight)
SELECT id, 'income_limit', '<=', 250000.00, NULL, 'INR/year', 'Annual family income must not exceed ₹2,50,000', TRUE, 30 FROM scholarships WHERE code = 'FS-SC-POSTMATRIC';
INSERT INTO scholarship_criteria (scholarship_id, criterion_type, operator, required_value, required_text, unit, description, is_mandatory, weight)
SELECT id, 'percentage_threshold', '>=', 50.00, NULL, 'percentage', 'Minimum 50% passing marks in previous examination', TRUE, 20 FROM scholarships WHERE code = 'FS-SC-POSTMATRIC';
INSERT INTO scholarship_criteria (scholarship_id, criterion_type, operator, required_value, required_text, unit, description, is_mandatory, weight)
SELECT id, 'document_required', 'PRESENT', NULL, 'Caste Certificate', 'document', 'Valid government-issued SC Caste Certificate', TRUE, 10 FROM scholarships WHERE code = 'FS-SC-POSTMATRIC';

-- ST Fellowship (FS-ST-FELLOWSHIP)
INSERT INTO scholarship_criteria (scholarship_id, criterion_type, operator, required_value, required_text, unit, description, is_mandatory, weight)
SELECT id, 'caste_category', '=', NULL, 'ST', 'category', 'Applicant must belong to Scheduled Tribe (ST) category', TRUE, 40 FROM scholarships WHERE code = 'FS-ST-FELLOWSHIP';
INSERT INTO scholarship_criteria (scholarship_id, criterion_type, operator, required_value, required_text, unit, description, is_mandatory, weight)
SELECT id, 'income_limit', '<=', 600000.00, NULL, 'INR/year', 'Annual family income must not exceed ₹6,00,000', TRUE, 30 FROM scholarships WHERE code = 'FS-ST-FELLOWSHIP';
INSERT INTO scholarship_criteria (scholarship_id, criterion_type, operator, required_value, required_text, unit, description, is_mandatory, weight)
SELECT id, 'percentage_threshold', '>=', 55.00, NULL, 'percentage', 'Minimum 55% marks in qualifying degree or entrance examination', TRUE, 30 FROM scholarships WHERE code = 'FS-ST-FELLOWSHIP';

-- Pragati AICTE (FS-PRAGATI-2026)
INSERT INTO scholarship_criteria (scholarship_id, criterion_type, operator, required_value, required_text, unit, description, is_mandatory, weight)
SELECT id, 'gender_requirement', '=', NULL, 'FEMALE', 'gender', 'Scheme is exclusively for female students', TRUE, 35 FROM scholarships WHERE code = 'FS-PRAGATI-2026';
INSERT INTO scholarship_criteria (scholarship_id, criterion_type, operator, required_value, required_text, unit, description, is_mandatory, weight)
SELECT id, 'income_limit', '<=', 800000.00, NULL, 'INR/year', 'Annual family income must not exceed ₹8,00,000', TRUE, 35 FROM scholarships WHERE code = 'FS-PRAGATI-2026';
INSERT INTO scholarship_criteria (scholarship_id, criterion_type, operator, required_value, required_text, unit, description, is_mandatory, weight)
SELECT id, 'percentage_threshold', '>=', 60.00, NULL, 'percentage', 'Minimum 60% marks in Class 10th / 12th', TRUE, 20 FROM scholarships WHERE code = 'FS-PRAGATI-2026';
INSERT INTO scholarship_criteria (scholarship_id, criterion_type, operator, required_value, required_text, unit, description, is_mandatory, weight)
SELECT id, 'course_requirement', 'CONTAINS', NULL, 'Technical', 'course', 'Enrolled in technical degree or diploma (Engineering/Pharmacy/Architecture)', TRUE, 10 FROM scholarships WHERE code = 'FS-PRAGATI-2026';

-- DEPwD Disability (FS-DEPWD-2026)
INSERT INTO scholarship_criteria (scholarship_id, criterion_type, operator, required_value, required_text, unit, description, is_mandatory, weight)
SELECT id, 'disability_requirement', '=', 1.00, 'DISABILITY', 'status', 'Applicant must have benchmark disability (minimum 40%) with certificate', TRUE, 45 FROM scholarships WHERE code = 'FS-DEPWD-2026';
INSERT INTO scholarship_criteria (scholarship_id, criterion_type, operator, required_value, required_text, unit, description, is_mandatory, weight)
SELECT id, 'income_limit', '<=', 250000.00, NULL, 'INR/year', 'Annual family income must not exceed ₹2,50,000', TRUE, 35 FROM scholarships WHERE code = 'FS-DEPWD-2026';
INSERT INTO scholarship_criteria (scholarship_id, criterion_type, operator, required_value, required_text, unit, description, is_mandatory, weight)
SELECT id, 'percentage_threshold', '>=', 45.00, NULL, 'percentage', 'Minimum 45% marks in previous examination', TRUE, 20 FROM scholarships WHERE code = 'FS-DEPWD-2026';

-- Post-Matric OBC/EWS (FS-OBC-POSTMATRIC)
INSERT INTO scholarship_criteria (scholarship_id, criterion_type, operator, required_value, required_text, unit, description, is_mandatory, weight)
SELECT id, 'caste_category', 'IN', NULL, 'OBC,EWS', 'category', 'Applicant must belong to OBC (Non-Creamy Layer) or EWS category', TRUE, 40 FROM scholarships WHERE code = 'FS-OBC-POSTMATRIC';
INSERT INTO scholarship_criteria (scholarship_id, criterion_type, operator, required_value, required_text, unit, description, is_mandatory, weight)
SELECT id, 'income_limit', '<=', 250000.00, NULL, 'INR/year', 'Annual family income must not exceed ₹2,50,000', TRUE, 35 FROM scholarships WHERE code = 'FS-OBC-POSTMATRIC';
INSERT INTO scholarship_criteria (scholarship_id, criterion_type, operator, required_value, required_text, unit, description, is_mandatory, weight)
SELECT id, 'percentage_threshold', '>=', 50.00, NULL, 'percentage', 'Minimum 50% passing marks in qualifying exam', TRUE, 25 FROM scholarships WHERE code = 'FS-OBC-POSTMATRIC';

-- Haryana Har-Chhatravratti OBC (FS-HAR-PMS-2026)
INSERT INTO scholarship_criteria (scholarship_id, criterion_type, operator, required_value, required_text, unit, description, is_mandatory, weight)
SELECT id, 'domicile_requirement', '=', NULL, 'Haryana', 'state', 'Applicant must have permanent resident / domicile of Haryana', TRUE, 35 FROM scholarships WHERE code = 'FS-HAR-PMS-2026';
INSERT INTO scholarship_criteria (scholarship_id, criterion_type, operator, required_value, required_text, unit, description, is_mandatory, weight)
SELECT id, 'caste_category', '=', NULL, 'OBC', 'category', 'Applicant must belong to Backward Class (BC-A / BC-B) category', TRUE, 35 FROM scholarships WHERE code = 'FS-HAR-PMS-2026';
INSERT INTO scholarship_criteria (scholarship_id, criterion_type, operator, required_value, required_text, unit, description, is_mandatory, weight)
SELECT id, 'income_limit', '<=', 300000.00, NULL, 'INR/year', 'Annual family income must not exceed ₹3,00,000', TRUE, 30 FROM scholarships WHERE code = 'FS-HAR-PMS-2026';
