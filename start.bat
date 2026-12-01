@echo off
title Josh Clips launcher
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed or not on PATH. Install it from https://nodejs.org
  pause
  exit /b 1
)

if not exist "backend\node_modules" (
  echo Installing backend dependencies...
  pushd backend
  call npm install
  popd
)

if not exist "frontend\node_modules" (
  echo Installing frontend dependencies...
  pushd frontend
  call npm install
  popd
)

echo Starting backend on http://localhost:4000 ...
start "" /b /d "%~dp0backend" cmd /c npm start

echo Starting frontend on http://localhost:5173 (browser opens when ready)...
echo Close this window or press Ctrl+C to stop everything.
echo.
cd /d "%~dp0frontend"
call npm run dev -- --open
