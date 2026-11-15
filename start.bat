@echo off
setlocal

set "ROOT=%~dp0"

if not exist "%ROOT%frontend\node_modules" (
    echo Frontend dependencies are missing.
    echo Run: cd frontend ^&^& npm install
    pause
    exit /b 1
)

if not exist "%ROOT%backend\node_modules" (
    echo Backend dependencies are missing.
    echo Run: cd backend ^&^& npm install
    pause
    exit /b 1
)

if not exist "%ROOT%ai-services\.venv\Scripts\python.exe" (
    echo AI service environment is missing.
    echo Run: cd ai-services ^&^& python -m venv .venv
    pause
    exit /b 1
)

if not exist "%ROOT%backend\.env" (
    echo Warning: backend\.env was not found.
    echo Copy backend\.env.example to backend\.env and configure MySQL.
    pause
)

start "FormSaathi Frontend" cmd /k "cd /d ""%ROOT%frontend"" && npm run dev"
start "FormSaathi Backend" cmd /k "cd /d ""%ROOT%backend"" && npm start"
start "FormSaathi AI Services" cmd /k "cd /d ""%ROOT%ai-services"" && ""%ROOT%ai-services\.venv\Scripts\python.exe"" -m uvicorn main:app --reload --port 8000"

echo FormSaathi services are starting in separate windows.
echo Frontend: http://localhost:3000
echo Backend:  http://localhost:5000/api/health
echo AI:       http://localhost:8000/health

endlocal
