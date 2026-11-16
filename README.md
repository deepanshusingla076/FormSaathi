# FormSaathi

## Intelligent Document and Application Assistant

FormSaathi is a public, general-purpose platform for understanding complex
forms, official notices, application instructions, and supporting documents.
It helps people turn lengthy or difficult documents into clear actions:

- understand what a form or notice is asking for;
- identify eligibility rules and required supporting documents;
- build a personalised application checklist;
- find missing, expired, or potentially incomplete documents;
- extract important dates and application deadlines;
- track application progress and follow-up work; and
- see the original page evidence behind an extracted answer.

The platform is designed for **any official application**, including
government services, benefits, permits, licences, employment programmes,
housing, healthcare, insurance, education, scholarships, admissions, and
other public or private forms. It is not limited to students or academic
applications.

> **Development status:** FormSaathi is an MVP. Its extracted explanations,
> document gaps, reminders, and eligibility results are decision-support
assistance, not legal advice or proof of identity, entitlement, or
eligibility. Always verify requirements and deadlines against the current
official source.

## Product vision

FormSaathi combines document intelligence and application organisation in one
workflow:

1. **Upload** an official PDF, notice, form, or supporting document.
2. **Understand** the document through text extraction, OCR, and structured
   summaries.
3. **Extract** eligibility criteria, required documents, instructions, dates,
   and other actionable requirements.
4. **Compare** the requirements with the user's available documents and
   profile.
5. **Act** on a checklist of missing items, follow-ups, and deadlines.
6. **Verify** each important result against the relevant source page.

## Feature status

### Available in the current MVP

- Account registration, login, and protected sessions
- Private PDF upload and user-owned document storage
- Page-level selectable-text extraction
- OCR fallback for scanned PDF pages
- OCR method and confidence metadata
- Detection of dates, phone numbers, and email addresses
- Structured requirement extraction with review status
- Applicant profile and rule-based eligibility evaluation where applicable
- Application and checklist management
- Source-page evidence for extracted requirements
- Hindi/English OCR support when the corresponding Tesseract language data
  is installed

### Planned platform capabilities

The following capabilities are part of the product direction described in the
project brief and require further implementation:

- PDF and image upload support
- Plain-language summaries of long official notices
- Multilingual explanations and assisted translation
- Document gap detection against an application checklist
- Expiry and completeness checks for supporting documents
- Automatic deadline extraction with reminders and notifications
- Application progress timelines and status tracking
- Evidence-linked answers across all extracted information
- Reusable document vault and document-to-application matching
- Production object storage, sharing controls, and notification delivery

## Architecture

The project has three local services:

| Service | Technology | Default URL | Purpose |
| --- | --- | --- | --- |
| Frontend | Next.js, React, TypeScript | `http://localhost:3000` | Web application |
| Backend | Express, Node.js, MySQL | `http://localhost:5000` | Authentication, documents, applications, and API |
| AI service | FastAPI, Python, PyMuPDF, Tesseract | `http://localhost:8000` | PDF extraction, OCR, requirement detection, and evaluation |

Uploaded files are stored in the private `storage\` directory with generated
filenames. The frontend never serves that directory directly.

## Prerequisites

- Windows PowerShell
- Node.js 20 or newer
- Python 3.11 or newer
- MySQL 8 or newer
- Tesseract OCR for scanned or image-only PDFs

Use the official Tesseract Windows build and either add its directory to
`PATH` or set `TESSERACT_CMD` to the full executable path.

## First-time setup

Run the following commands from the repository root.

### 1. Install frontend dependencies

```powershell
cd frontend
npm install
cd ..
```

### 2. Install backend dependencies and configure environment

```powershell
cd backend
npm install
Copy-Item .env.example .env
cd ..
```

Edit `backend\.env`:

```env
PORT=5000
AI_SERVICE_URL=http://localhost:8000
WEB_ORIGIN=http://localhost:3000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=formsaathi
JWT_SECRET=replace-with-a-long-random-secret
COOKIE_SECURE=false
```

Use a long random `JWT_SECRET`. Do not commit `.env` files or credentials.

### 3. Create and migrate the database

For a new local database, run the base schema first:

```powershell
mysql -u root -p < database\schema.sql
```

The current base schema already includes the username and OCR columns. Apply
the feature migrations that are not included in the base schema:

```powershell
mysql -u root -p < database\migrations\003_add_eligibility.sql
mysql -u root -p < database\migrations\004_add_audit_log.sql
```

For databases created from an older FormSaathi schema, apply only the
missing migrations in order. Migrations `001_add_username.sql` and
`002_add_ocr_metadata.sql` add legacy username and OCR support;
`003_add_eligibility.sql` adds the eligibility tables; and
`004_add_audit_log.sql` adds audit logging. Do not rerun a migration whose
columns or tables already exist.

If `applicant_profiles` or `extracted_requirements` is missing, apply
`003_add_eligibility.sql` before opening the eligibility pages.

### 4. Install and configure the AI service

```powershell
cd ai-services
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
cd ..
```

If PowerShell blocks activation for the current process:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

## Running the project

### Windows launcher

Start all three services:

```powershell
.\start.bat
```

Or:

```powershell
.\dev.ps1
```

Stop the launcher-managed services with:

```powershell
.\stop.bat
```

### Manual startup

Open three PowerShell windows.

```powershell
# Window 1: frontend
cd frontend
npm run dev
```

```powershell
# Window 2: backend
cd backend
npm start
```

```powershell
# Window 3: AI service
cd ai-services
.\.venv\Scripts\Activate.ps1
uvicorn main:app --reload --port 8000
```

Open `http://localhost:3000`.

## Health checks

```powershell
Invoke-RestMethod http://localhost:3000/api/health
Invoke-RestMethod http://localhost:5000/api/health
Invoke-RestMethod http://localhost:8000/health
```

The AI health response should report OCR as available after Tesseract is
installed and discoverable.

Interactive API documentation is available at:

```text
http://localhost:8000/docs
```

## API overview

All backend routes except registration, login, and health checks require the
HTTP-only session cookie.

### Authentication

```text
POST /api/auth/register
POST /api/auth/login
GET  /api/auth/me
POST /api/auth/logout
```

Example registration payload:

```json
{
  "username": "applicant_01",
  "email": "applicant@example.com",
  "password": "Use-a-strong-password1!",
  "confirmPassword": "Use-a-strong-password1!"
}
```

Passwords must be 12–128 characters and contain lowercase, uppercase,
numeric, and special characters.

### Documents

```text
GET  /api/documents
GET  /api/documents/:id
POST /api/documents
```

`POST /api/documents` accepts one PDF in a multipart field named `file`.
The backend validates the MIME type, file signature, size, and ownership,
then sends the document to the AI service. Each page stores extracted text,
the extraction method (`TEXT` or `OCR`), and OCR confidence where available.

### Applications, requirements, and checklists

```text
GET   /api/applications
POST  /api/applications
GET   /api/applications/:id
PATCH /api/applications/:id
POST  /api/applications/:id/checklist
PATCH /api/applications/:id/checklist/:itemId
```

### Applicant profile and eligibility

Eligibility is an optional part of the wider application workflow. It is
useful when an official notice defines measurable conditions such as income,
age, category, domicile, education, or disability status. Applications that
do not use eligibility rules can still use document analysis, requirements,
checklists, deadlines, and progress tracking.

```text
GET   /api/eligibility/profile
PUT   /api/eligibility/profile
GET   /api/eligibility/requirements
PATCH /api/eligibility/requirements/:id
POST  /api/eligibility/evaluate/:applicationId
```

The current profile and evaluation flow is:

1. Upload an official form, notice, or programme PDF.
2. Extract and review detected requirements.
3. Complete the profile fields relevant to the application.
4. Evaluate the profile against an application when eligibility rules apply.
5. Review every result and verify it against the current official guidelines.

### AI service

```text
GET  /health
POST /extract
POST /extract/text
POST /nlp/extract-requirements
POST /eligibility/evaluate
```

The AI service uses selectable PDF text when available and falls back to
Tesseract for pages with little or no text.

## Database layout

`database\schema.sql` creates the core tables:

- `users`
- `documents`
- `document_pages`
- `applications`
- `requirements`
- `requirement_evidence`
- `checklist_items`

Migration `003_add_eligibility.sql` adds:

- `extracted_requirements`
- `applicant_profiles`
- `eligibility_results`
- `eligibility_requirement_results`

Migration `004_add_audit_log.sql` adds `audit_log`.

## Testing and verification

Frontend lint and production build:

```powershell
cd frontend
npm run lint
npm run build
cd ..
```

Backend syntax and tests:

```powershell
cd backend
node --check src/server.js
node --check src/routes/auth.js
node --check src/routes/documents.js
npm test
cd ..
```

AI service syntax and tests:

```powershell
cd ai-services
.\.venv\Scripts\python.exe -m py_compile main.py
.\.venv\Scripts\python.exe -m pytest
cd ..
```

To check OCR readiness while the AI service is running:

```powershell
Invoke-RestMethod http://localhost:8000/health
```

## Synthetic test dataset

The `dataset\FormSaathi_Test_Dataset_v1\` directory contains synthetic and
curated test-data scaffolding for OCR and requirement extraction. Use
`dataset\generate_test_data.py` to generate synthetic PDFs when PyMuPDF is
installed:

```powershell
cd dataset
..\ai-services\.venv\Scripts\python.exe generate_test_data.py
cd ..
```

Never add real Aadhaar cards, bank statements, caste certificates, private
applications, or other personal documents to the repository. Keep source
URLs, retrieval dates, versions, and expected outputs with any permitted
test material.

## Security notes

- Passwords are hashed with bcrypt; they are never stored in plain text.
- Sessions use HTTP-only, SameSite cookies.
- Authentication attempts are rate limited.
- State-changing browser requests use origin protection.
- SQL statements use parameterized queries.
- Uploaded files use generated storage names and private storage.
- User ownership is checked before protected resources are returned.
- Secrets are loaded from environment variables.
- Sensitive document contents are not intentionally logged.

Before production deployment, add HTTPS, secure cookies, malware scanning,
backups, retention controls, object-storage access policies, account recovery,
email verification, and security testing.

## Repository layout

```text
FormSaathi/
├── frontend/       Next.js web application
├── backend/        Express API and private document storage
├── ai-services/    FastAPI extraction and eligibility services
├── database/       Base schema and ordered migrations
├── dataset/        Synthetic and curated test-data scaffolding
├── start.bat       Windows launcher
├── dev.ps1         PowerShell launcher
├── stop.bat        Launcher cleanup script
└── README.md
```
