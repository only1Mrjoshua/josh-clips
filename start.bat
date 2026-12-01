@echo off
title Josh Clips launcher
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed or not on PATH. Install it from https://nodejs.org
  pause
  exit /b 1
)

echo Installing backend dependencies (first run can take a few minutes)...
pushd "%~dp0backend"
call npm install
if errorlevel 1 (
  popd
  echo.
  echo Backend npm install failed. Check your internet connection and try again.
  pause
  exit /b 1
)
popd

echo Installing frontend dependencies...
pushd "%~dp0frontend"
call npm install
if errorlevel 1 (
  popd
  echo.
  echo Frontend npm install failed. Check your internet connection and try again.
  pause
  exit /b 1
)
popd
echo.

echo Starting backend on http://localhost:4000 ...
start "" /b /d "%~dp0backend" cmd /c npm start

echo Starting frontend on http://localhost:5173 (browser opens when ready)...
echo Close this window or press Ctrl+C to stop everything.
echo.
cd /d "%~dp0frontend"
call npm run dev -- --open
