# FormSaathi

FormSaathi is a secure document and application preparation assistant for
scholarships, admissions, and public-service applications. It helps a user
organise documents, preserve source pages, and prepare traceable application
work.

## Current implementation

This repository contains a working MVP foundation:

```text
frontend/       Next.js, TypeScript, Tailwind CSS
backend/        Express, MySQL, authentication, document APIs
ai-services/    FastAPI, PyMuPDF page-level PDF extraction
database/       MySQL schema
start.bat       Windows service launcher
```

Implemented:

- Original FormSaathi landing, login, registration, and dashboard screens
- Registration with username, email, password, and confirmation password
- Strong password validation and bcrypt password hashing
- HTTP-only, SameSite session cookie
- Authentication rate limiting
- Browser-origin protection for state-changing requests
- Protected document routes
- Private PDF storage with generated filenames
- PDF size, MIME, and file-signature validation
- Page-level PDF text extraction
- User-owned document listing
- Evidence-ready database tables for applications and requirements

Not yet implemented:

- OCR for image-only scans
- Requirement extraction and review workflow
- Eligibility evaluation
- Application and checklist APIs
- Production object storage
- Account recovery and email verification
- Automated integration tests

These features must be added as tested modules. The system must never
present uncertain extraction as verified eligibility.

## Prerequisites

- Node.js 20 or newer
- Python 3.11 or newer
- MySQL 8 or newer
- PowerShell on Windows

## First-time setup

### 1. Install frontend dependencies

```powershell
cd frontend
npm install
```

### 2. Install backend dependencies

```powershell
cd ..\backend
npm install
Copy-Item .env.example .env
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

Use a long random `JWT_SECRET`. Never commit `.env`.

### 3. Create the database

For a new local database:

```powershell
cd ..
mysql -u root -p < database\schema.sql
```

The schema creates users, documents, extracted pages, applications,
requirements, evidence, and checklist items.

If you created the database with an earlier FormSaathi schema, run the
one-time migration after the schema:

```powershell
mysql -u root -p < database\migrations\001_add_username.sql
```

### 4. Install the AI service

```powershell
cd ai-services
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

## Run the project

The simplest Windows workflow is:

```text
start.bat
```

Or start services manually:

```powershell
# Terminal 1
cd frontend
npm run dev

# Terminal 2
cd ..\backend
npm start

# Terminal 3
cd ..\ai-services
.\.venv\Scripts\Activate.ps1
uvicorn main:app --reload --port 8000
```

Open `http://localhost:3000`.

## Service checks

```text
Frontend: GET http://localhost:3000/api/health
Backend:  GET http://localhost:5000/api/health
AI:       GET http://localhost:8000/health
```

## API outline

### Authentication

```text
POST /api/auth/register
POST /api/auth/login
GET  /api/auth/me
POST /api/auth/logout
```

Registration payload:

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
POST /api/documents
```

`POST /api/documents` accepts one PDF in a multipart field named `file`.
The backend validates the file, stores it privately, sends it to the AI
service, and stores extracted page text.

### AI service

```text
GET  /health
POST /extract-text
```

## Security model

- Passwords are never stored in plain text.
- Sessions use HTTP-only cookies.
- Session cookies use SameSite protection.
- Authentication attempts are rate limited.
- State-changing browser requests are origin checked.
- SQL uses parameterised queries.
- Uploaded files use generated storage names.
- Uploaded files are outside the public frontend directory.
- PDF type, size, and file signature are validated.
- User ownership is checked before document access.
- API responses do not expose stored file paths or password hashes.
- Secrets are loaded from environment variables.
- Sensitive document content is not logged intentionally.

Before public deployment, add HTTPS, secure cookies, malware scanning,
object-storage access policies, backups, retention controls, audit logs,
account recovery, and security testing.

## Folder structure

```text
FormSaathi/
├── frontend/
│   └── src/app/
│       ├── api/health/
│       ├── dashboard/
│       ├── login/
│       ├── register/
│       └── page.tsx
├── backend/
│   ├── src/config/
│   ├── src/middleware/
│   ├── src/routes/
│   ├── src/utils/
│   └── storage/
├── ai-services/
│   ├── main.py
│   └── requirements.txt
├── database/
│   └── schema.sql
├── start.bat
└── README.md
```

## Development data

Use synthetic or redacted documents while developing. Do not commit real
identity numbers, bank details, addresses, passwords, or government
documents. Keep a separate, access-controlled test dataset and manually
label expected page references and extraction results.

## Verification

```powershell
cd frontend
npm run lint
npm run build

cd ..\backend
node --check src/server.js
node --check src/routes/auth.js
node --check src/routes/documents.js

cd ..\ai-services
.\.venv\Scripts\python.exe -m py_compile main.py
```

## Project status

The current release is a secure MVP foundation, not a finished production
deployment. Complete the intelligence modules only after collecting
permitted, representative, labelled sample documents and defining the
expected outputs.
