@echo off
REM ============================================================================
REM FormSaathi — Intelligent Document and Application Preparation Platform
REM Copyright (c) 2024-2026 FormSaathi Technologies Pvt. Ltd.
REM All rights reserved.
REM
REM Development Server Stopper
REM Gracefully terminates all FormSaathi development processes
REM ============================================================================

title FormSaathi - Stopping Services
color 0C

echo.
echo  ╔══════════════════════════════════════════════════════════╗
echo  ║        Stopping FormSaathi Development Services         ║
echo  ╚══════════════════════════════════════════════════════════╝
echo.

echo [1/3] Stopping Node.js processes (Frontend + Backend)...
taskkill /f /im "node.exe" /fi "WINDOWTITLE eq FormSaathi*" >nul 2>nul
for /f "tokens=5" %%p in ('netstat -aon ^| findstr ":3000.*LISTENING" 2^>nul') do (
    taskkill /f /pid %%p >nul 2>nul
    echo       Killed process on port 3000 (PID %%p)
)
for /f "tokens=5" %%p in ('netstat -aon ^| findstr ":5000.*LISTENING" 2^>nul') do (
    taskkill /f /pid %%p >nul 2>nul
    echo       Killed process on port 5000 (PID %%p)
)

echo [2/3] Stopping Python processes (AI Services)...
for /f "tokens=5" %%p in ('netstat -aon ^| findstr ":8000.*LISTENING" 2^>nul') do (
    taskkill /f /pid %%p >nul 2>nul
    echo       Killed process on port 8000 (PID %%p)
)

echo [3/3] Closing FormSaathi terminal windows...
taskkill /fi "WINDOWTITLE eq FormSaathi*" >nul 2>nul

echo.
echo  All FormSaathi services stopped.
echo  To restart: run start.bat
echo.

timeout /t 3 /nobreak >nul
