# FormSaathi Development Launcher
# Copyright (c) 2024-2026 FormSaathi Technologies Pvt. Ltd.
# Start: .\dev.ps1
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\frontend'; npm run dev" -WindowStyle Normal
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\backend'; node src/server.js" -WindowStyle Normal
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\ai-services'; .\.venv\Scripts\Activate.ps1; uvicorn main:app --reload --port 8000" -WindowStyle Normal
Write-Host "FormSaathi services started. Open http://localhost:3000"
