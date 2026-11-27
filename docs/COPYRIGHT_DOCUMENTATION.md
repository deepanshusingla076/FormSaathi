# FormSaathi — Software Copyright Registration Documentation

**Software Title:** FormSaathi — Intelligent Document and Application Assistant  
**Owner / Author:** FormSaathi Technologies Pvt. Ltd.  
**Year of Creation / Publication:** 2024–2026  
**Nature of Work:** Computer Software (Web Application, REST API Backend, and Python NLP/OCR Microservice)

---

## 1. Abstract
FormSaathi is an original, end-to-end intelligent document analysis and application preparation platform designed to help citizens, students, and applicants navigate official government notifications, scholarship circulars, admission guidelines, and supporting document requirements. Unlike generic PDF viewers or ungrounded chatbots, FormSaathi combines selectable-text extraction, OCR fallback, structured requirement parsing, a Document Gap Detection Engine, rule-based eligibility evaluation, cross-document consistency verification, application readiness scoring, deadline risk monitoring, and bilingual (English/Hindi) government terminology explanations—with every extracted rule citing its source page and verbatim text.

---

## 2. System Architecture (Original Three-Tier Design)
| Layer | Technology Stack | Primary Responsibilities |
| --- | --- | --- |
| **Frontend** | Next.js 16, React 19, TypeScript, Tailwind CSS 4 | Responsive workspace UI, notice analysis viewer, gap & readiness dashboards, deadline risk monitor, bilingual terminology guide |
| **Backend API** | Node.js 20, Express 5, MySQL 8 (`mysql2`), Zod, Multer | Authentication (JWT + HTTP-only cookies), private file storage, SHA-256 duplicate detection, gap detection engine, readiness scoring, consistency checker, notice comparison |
| **AI / NLP Service** | Python 3.11, FastAPI, PyMuPDF (`fitz`), Tesseract OCR, Pillow | Multi-format extraction (PDF, JPG, JPEG, PNG), OCR confidence scoring, structured requirement NLP extraction, rule-based eligibility evaluation |

---

## 3. Inventory of Original Modules & Algorithms
1. **Multi-Format Ingestion & Duplicate Detection (`backend/src/routes/documents.js`, `ai-services/routers/extract.py`)**
   - Magic-byte file signature verification for PDF (`%PDF`), PNG, and JPEG.
   - SHA-256 content hashing against per-user document records to prevent duplicate uploads (`HTTP 409`).
   - Hybrid PyMuPDF text extraction + Tesseract OCR fallback with per-page confidence reporting.
2. **Structured Government Notice Analysis (`GET /api/documents/:id/notice-analysis`)**
   - Organizes extracted notice content into Purpose, Eligibility Criteria, Required Documents, Important Dates, Fees & Benefits, Important Instructions, and OCR Quality Warnings—strictly citing source page numbers and never fabricating missing values.
3. **Document Gap Detection Engine (`POST /api/applications/:id/analyze-gaps`)**
   - Matches supporting documents against requirements extracted from linked `SOURCE_NOTICE` documents, classifying each requirement as `AVAILABLE`, `EXPIRED`, `NEEDS_REVIEW`, or `MISSING` with source-page traceability.
4. **Rule-Based Eligibility Evaluation & Scholarship Matching (`backend/src/routes/eligibility.js`, `backend/src/routes/recommendations.js`, `ai-services/routers/eligibility.py`)**
   - Evaluates numeric, categorical, domicile, gender, and academic criteria against the user's `applicant_profiles` record, returning `LIKELY_ELIGIBLE`, `LIKELY_INELIGIBLE`, `NEEDS_REVIEW`, or `INCOMPLETE_DATA`, and persists evaluation history.
5. **Application Readiness Score & Deadline Risk Monitor (`GET /api/applications/:id/readiness`, `GET /api/applications/deadline-risks`)**
   - Transparent weighted score: Checklist Completion (40%) + Document Readiness (35%) + Eligibility Status (25%), paired with deadline urgency classification (`PAST_DUE`, `CRITICAL`, `HIGH`, `MODERATE`, `LOW`).
6. **Cross-Document Consistency Checker & Smart Notice Comparison (`GET /api/documents/consistency-check`, `GET /api/documents/compare`)**
   - Detects cross-document applicant name/DOB mismatches, expired documents, and low-confidence OCR pages; diffs two notices into added, removed, and modified requirements.
7. **Bilingual Government Terminology Explainer (`backend/src/routes/terminology.js`, `frontend/src/app/(workspace)/help/page.tsx`)**
   - Searchable English + Hindi (हिंदी) glossary explaining Indian administrative and scholarship terms (Tehsildar, SDM, NCL, EWS, Bonafide, NPCI/Aadhaar Seeding, UDID, OTR, etc.).

---

## 4. Database Schema Summary
- **18 tables across 7 sequential SQL migrations** (`database/schema.sql` + `database/migrations/001`–`007`), covering users, documents, document pages, extracted requirements, applicant profiles, eligibility results & requirement outcomes, applications, checklist items, application-document links, application requirement gaps, scholarships, scholarship criteria, and audit logs.

---

## 5. Compliance & Disclaimer Design
- FormSaathi is strictly a **decision-support and document-preparation assistant**.
- All eligibility evaluations, readiness scores, and consistency checks include explicit non-official disclaimers.
- No government seals, emblems, or official impersonation assets are used anywhere in the application.
