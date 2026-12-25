@echo off
REM ============================================
REM HRMS Application Startup Script
REM ============================================

setlocal enabledelayedexpansion

color 0A
cls

echo.
echo ============================================
echo   HRMS Application Startup
echo ============================================
echo.

REM Get the script directory
set "SCRIPT_DIR=%~dp0"
cd /d "%SCRIPT_DIR%"

REM Check if Node.js is installed
echo [1/3] Checking Node.js...
node --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Node.js is not installed!
    echo Install from: https://nodejs.org/
    pause
    exit /b 1
)
for /f "tokens=*" %%i in ('node --version') do echo Node.js %%i found
echo.

REM Start Backend in a new window
echo [2/3] Starting Backend (NestJS)...
echo Starting on http://localhost:3001
start "HRMS Backend" cmd /k "cd /d "%SCRIPT_DIR%backend" && npm run start:dev"
timeout /t 3 /nobreak >nul

REM Start Frontend in a new window
echo [3/3] Starting Frontend (Next.js)...
echo Starting on http://localhost:3000
start "HRMS Frontend" cmd /k "cd /d "%SCRIPT_DIR%frontend" && npm run dev"
timeout /t 3 /nobreak >nul

echo.
echo Waiting for services to start...
timeout /t 15 /nobreak >nul

echo.
echo ============================================
echo   Services Started!
echo ============================================
echo.
echo Frontend:  http://localhost:3000
echo Backend:   http://localhost:3001
echo.
echo Opening application in browser...
start "" "http://localhost:3000"

echo.
echo To stop:
echo   - Close the Backend window
echo   - Close the Frontend window
echo.
pause
