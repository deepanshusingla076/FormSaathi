@echo off
REM ============================================================================
REM FormSaathi — Intelligent Document and Application Preparation Platform
REM Copyright (c) 2024-2026 FormSaathi Technologies Pvt. Ltd.
REM All rights reserved.
REM
REM Development Server Launcher
REM Starts: Frontend (3000) + Backend (5000) + AI Services (8000)
REM ============================================================================

title FormSaathi Launcher
color 0A

echo.
echo  ╔══════════════════════════════════════════════════════════╗
echo  ║           FormSaathi Development Environment            ║
echo  ║     Document and Application Preparation Platform       ║
echo  ╚══════════════════════════════════════════════════════════╝
echo.

set ROOT=%~dp0

REM --- Check prerequisites ---
echo [1/6] Checking Node.js...
where node >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo ERROR: Node.js is not installed. Install from https://nodejs.org
    pause
    exit /b 1
)
for /f "tokens=1" %%v in ('node -v') do echo       Found %%v

echo [2/6] Checking Python...
where python >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo ERROR: Python is not installed. Install from https://python.org
    pause
    exit /b 1
)
for /f "tokens=1" %%v in ('python --version 2^>^&1') do echo       Found %%v

echo [3/6] Checking MySQL...
where mysql >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo WARNING: MySQL CLI not on PATH. Database may not be reachable.
) else (
    echo       MySQL CLI found
)

REM --- Start AI Services ---
echo [4/6] Starting AI Services on port 8000...
start "FormSaathi AI Services" cmd /k "cd /d "%ROOT%ai-services" && if exist .venv\Scripts\activate.bat (call .venv\Scripts\activate.bat) && uvicorn main:app --reload --port 8000 --host 0.0.0.0"
timeout /t 2 /nobreak >nul

REM --- Start Backend ---
echo [5/6] Starting Backend API on port 5000...
start "FormSaathi Backend" cmd /k "cd /d "%ROOT%backend" && node src/server.js"
timeout /t 2 /nobreak >nul

REM --- Start Frontend ---
echo [6/6] Starting Frontend on port 3000...
start "FormSaathi Frontend" cmd /k "cd /d "%ROOT%frontend" && npm run dev"

echo.
echo  ╔══════════════════════════════════════════════════════════╗
echo  ║  All services starting...                               ║
echo  ║                                                         ║
echo  ║  Frontend:    http://localhost:3000                      ║
echo  ║  Backend:     http://localhost:5000/api/health           ║
echo  ║  AI Services: http://localhost:8000/health               ║
echo  ║  API Docs:    http://localhost:8000/docs                 ║
echo  ║                                                         ║
echo  ║  To stop: run stop.bat or close all terminal windows    ║
echo  ╚══════════════════════════════════════════════════════════╝
echo.

timeout /t 5 /nobreak >nul
start http://localhost:3000
