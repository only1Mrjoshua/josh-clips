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
start "Josh Clips - backend" cmd /k "cd /d "%~dp0backend" && npm start"

echo Starting frontend on http://localhost:5173 ...
start "Josh Clips - frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"

echo Waiting for servers to start...
timeout /t 6 /nobreak >nul

start "" http://localhost:5173
exit
