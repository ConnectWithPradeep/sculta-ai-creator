@echo off
setlocal
cd /d "%~dp0"
title Sculta AI Studio - Setup

echo.
echo ==========================================
echo        SCULTA AI STUDIO - FIRST RUN
echo ==========================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found.
  echo Please install the LTS version from https://nodejs.org/
  echo Then double-click START.bat again.
  pause
  exit /b 1
)

for /f "tokens=1" %%v in ('node -p "Number(process.versions.node.split('.')[0])"') do set NODEMAJOR=%%v
if %NODEMAJOR% LSS 18 (
  echo Please install Node.js 18 or newer from https://nodejs.org/
  pause
  exit /b 1
)

if not exist "backend\.env" (
  echo.
  echo You need a free Gemini API key for AI prompt generation.
  echo Get one at: https://aistudio.google.com/apikey
  echo.
  set /p GEMINIKEY=Paste your Gemini API key here: 
  if "%GEMINIKEY%"=="" (
    echo No key entered. You can add it later to backend\.env
    copy "backend\.env.example" "backend\.env" >nul
  ) else (
    >"backend\.env" echo GEMINI_API_KEY=%GEMINIKEY%
    >>"backend\.env" echo GEMINI_MODEL=gemini-2.5-flash
    >>"backend\.env" echo PORT=5000
  )
)

echo.
echo Installing project packages. This may take a few minutes...
call npm install
if errorlevel 1 (
  echo.
  echo Installation failed. Check your internet connection and try again.
  pause
  exit /b 1
)

echo.
echo Starting Sculta AI Studio...
echo Keep this window open while using the website.
echo The website will open at http://localhost:5173
echo.
start "" http://localhost:5173
call npm run dev
pause
