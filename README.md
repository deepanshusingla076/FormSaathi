# FormSaathi

**Intelligent Document & Application Assistant**

FormSaathi helps applicants decode complex government notices, scholarship circulars, and official forms into clear, source-backed actions. Upload a PDF or scanned image, extract bilingual (English + Hindi) eligibility rules and document requirements, check your profile and missing documents, and track deadlines — with every AI answer grounded in `[Page N]` citations from your uploaded file.

> **Disclaimer:** FormSaathi is an application-preparation and decision-support workspace. It does not submit applications on your behalf, and extracted summaries or readiness scores are not official eligibility guarantees. Always verify requirements and deadlines on the official portal named in the notice.

---

## Core Capabilities

| Area | What FormSaathi Does |
| --- | --- |
| **Document Vault & OCR** | Private upload for `PDF`, `JPG`, `JPEG`, and `PNG` (max 10 MB) with magic-byte validation, SHA-256 duplicate detection, PyMuPDF text extraction, OpenCV preprocessing, and Tesseract OCR fallback with confidence scoring. |
| **Bilingual NLP Extraction** | Extracts income limits, minimum marks/CGPA, caste/category rules, domicile, age limits, opening/closing dates, required documents, and relaxations in **English** and **Hindi (Devanagari)**. |
| **Grounded AI Explainer & Q&A** | Plain-language notice explanations and document Q&A (`POST /api/documents/:id/explain`) powered by Google Gemini (`GEMINI_API_KEY`) with deterministic extractive fallback and `[Page N]` citations. |
| **Document Gap Detection** | Links official source notices to supporting documents (`AVAILABLE`, `EXPIRED`, `MISSING`), checks cross-document consistency, and diffs two notices for added/removed/changed rules. |
| **Eligibility & Scholarships** | Rule-based applicant profile matching against extracted requirements and scholarship recommendations with `.ics` calendar export. |
| **Checklists, Readiness & Deadlines** | 8-stage application tracking, personalized smart checklists, weighted Readiness Score, risk-scored Deadline Monitor (`CRITICAL` / `HIGH` / `MODERATE`), and in-app notifications. |
| **Bilingual Glossary** | 100+ government and form terms explained in English and Hindi (`/help`). |

---

## Architecture

FormSaathi runs as three decoupled local services backed by MySQL:

```mermaid
flowchart LR
  User["Browser (Next.js UI :3000)"] -->|HTTP-only JWT Cookie| API["Express API (:5000)"]
  API -->|Parameterized SQL| DB[("MySQL 8 (:3306)")]
  API -->|Private Files| Vault["backend/storage/"]
  API -->|Multipart / JSON| AI["FastAPI AI Service (:8000)"]
  AI -->|PyMuPDF + OpenCV + Tesseract| OCR["Text & OCR Engine"]
  AI -->|Optional GEMINI_API_KEY| LLM["Gemini Grounded Explainer"]
```

| Service | Stack | Default URL | Responsibility |
| --- | --- | --- | --- |
| **Frontend** | Next.js 16, React 19, TypeScript, Tailwind CSS v4 | `http://localhost:3000` | Landing page, auth, workspace UI, dark/light theme |
| **Backend** | Node.js, Express, Zod, Multer, MySQL2 | `http://localhost:5000` | Auth, file vault, applications, gap detection, notifications |
| **AI Services** | Python 3.11+, FastAPI, PyMuPDF, OpenCV, Tesseract, Gemini | `http://localhost:8000` | PDF/image extraction, EN/HI NLP, grounded Q&A, eligibility engine |

---

## Prerequisites

- **Windows PowerShell** (or compatible shell)
- **Node.js 20+** and `npm`
- **Python 3.11+**
- **MySQL 8+**
- **Tesseract OCR** (required for scanned PDFs and image uploads — install the Windows binary and add it to `PATH` or set `TESSERACT_CMD` in `ai-services/.env`)

---

## First-Time Setup

Run all commands from the repository root (`FormSaathi/`).

### 1. Frontend

```powershell
cd frontend
npm install
cd ..
```

### 2. Backend & Database

```powershell
cd backend
npm install
Copy-Item .env.example .env
cd ..
```

Configure `backend/.env`:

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

Create the MySQL database and base schema (if setting up a fresh database):

```powershell
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS formsaathi;"
mysql -u root -p formsaathi < database\schema.sql
```

> **Auto-migration:** Starting the backend (`npm start`) automatically runs `src/config/migrate.js`, which idempotently creates and updates all required tables and columns (`003` through `008`). You do not need to run migration SQL files manually unless auditing.

### 3. AI Services

```powershell
cd ai-services
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
cd ..
```

If PowerShell blocks script activation in the current terminal:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

Create `ai-services/.env`:

```env
TESSERACT_CMD=C:\Program Files\Tesseract-OCR\tesseract.exe
BACKEND_ORIGIN=http://localhost:5000

# Optional — enables Gemini plain-language explanations with [Page N] citations.
# Without this key, /nlp/explain automatically uses deterministic extractive fallback.
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-flash-latest
```

> **Security:** Never commit `.env` files, database passwords, JWT secrets, or API keys.

---

## Running the Project

### Option A: Windows Launchers

```powershell
# Start frontend, backend, and AI services
.\start.bat
# or
.\dev.ps1

# Stop launcher-managed services
.\stop.bat
```

### Option B: Manual Startup (3 Terminals)

```powershell
# Terminal 1 — AI Services (:8000)
cd ai-services
.\.venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000

# Terminal 2 — Backend API (:5000)
cd backend
npm start

# Terminal 3 — Frontend (:3000)
cd frontend
npm run dev
```

Open **`http://localhost:3000`** in your browser.

### Health Checks

```powershell
Invoke-RestMethod http://localhost:3000/api/health
Invoke-RestMethod http://localhost:5000/api/health
Invoke-RestMethod http://localhost:8000/health
```

Interactive FastAPI docs are available at `http://localhost:8000/docs`.

---

## API Overview

All backend routes except `/api/health`, `/api/auth/register`, and `/api/auth/login` require the HTTP-only session cookie.

### Authentication
- `POST /api/auth/register` — Create account (12–128 char strong password)
- `POST /api/auth/login` — Authenticate and set HTTP-only JWT cookie
- `GET /api/auth/me` — Get current authenticated user
- `POST /api/auth/logout` — Clear session cookie

### Documents & Grounded AI
- `GET /api/documents` — List user's uploaded documents
- `POST /api/documents` — Upload `PDF`, `JPG`, `JPEG`, or `PNG` (`file` field)
- `GET /api/documents/:id` — Document details and extracted pages
- `PATCH /api/documents/:id` — Update `document_type`, `issue_date`, `expiry_date`, `verification_status`
- `GET /api/documents/:id/file` — Stream original uploaded file
- `GET /api/documents/:id/notice-analysis` — Structured notice summary & citations
- `POST /api/documents/:id/explain` — Grounded Gemini/extractive summary and Q&A
- `GET /api/documents/consistency-check` — Cross-document consistency audit
- `GET /api/documents/compare?doc1=...&doc2=...` — Diff requirements between two notices
- `DELETE /api/documents/:id` — Delete document and its extracted pages

### Applications, Gaps & Readiness
- `GET /api/applications` / `POST /api/applications` — List or create applications
- `GET /api/applications/:id` / `PATCH /api/applications/:id` / `DELETE /api/applications/:id`
- `POST /api/applications/:id/source-document` — Link official notice PDF
- `POST /api/applications/:id/supporting-document` — Link supporting certificate
- `POST /api/applications/:id/analyze-gaps` & `GET /api/applications/:id/gaps` — Detect `AVAILABLE`, `EXPIRED`, `MISSING` documents
- `GET /api/applications/:id/readiness` — Weighted readiness score & deadline urgency
- `POST /api/applications/:id/checklist` & `PATCH /api/applications/:id/checklist/:itemId`

### Eligibility, Recommendations, Deadlines & Help
- `GET /api/eligibility/profile` & `PUT /api/eligibility/profile`
- `POST /api/eligibility/evaluate/:applicationId`
- `GET /api/recommendations` — Scholarship matching against applicant profile
- `GET /api/notifications` & `PATCH /api/notifications/:id/read`
- `GET /api/terminology` — English + Hindi government glossary

### AI Service Endpoints (`:8000`)
- `GET /health`
- `POST /extract/text`
- `POST /nlp/extract-requirements`
- `POST /nlp/explain`
- `POST /eligibility/evaluate`

---

## Testing & Verification

```powershell
# Backend unit & E2E tests
cd backend
npm test
cd ..

# AI Services test suite
cd ai-services
.\.venv\Scripts\python.exe -m pytest -v
cd ..

# Frontend typecheck, lint, and production build
cd frontend
.\node_modules\.bin\tsc.cmd --noEmit
npm run lint
npm run build
cd ..
```

---

## Security Practices

- **Authentication:** Passwords hashed with `bcrypt`; sessions stored in `HttpOnly`, `SameSite` cookies; login/register endpoints rate-limited.
- **File Safety:** Magic-byte signature verification (`%PDF`, PNG, JPEG), 10 MB limit, randomized storage filenames in non-public `backend/storage/`, and strict per-user ownership checks.
- **Database Safety:** Parameterized SQL queries across all MySQL routes.
- **Origin Protection:** CORS and state-changing request origin checks bound to `WEB_ORIGIN`.

---

## Repository Structure

```text
FormSaathi/
├── frontend/       Next.js App Router web application & UI components
├── backend/        Express REST API, MySQL migrations, and private storage
├── ai-services/    FastAPI OCR, OpenCV preprocessing, EN/HI NLP, Gemini explainer
├── database/       Base SQL schema and ordered migrations (003–008)
├── dataset/        Synthetic test data generator and evaluation fixtures
├── docs/           Project documentation
├── start.bat       Windows multi-service launcher
├── dev.ps1         PowerShell multi-service launcher
├── stop.bat        Service shutdown helper
└── README.md
```
