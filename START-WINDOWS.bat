@echo off
cd /d "%~dp0"
where npm >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Install the LTS version from https://nodejs.org and run this file again.
  pause
  exit /b 1
)
if not exist node_modules (
  echo First start: installing, this needs the internet...
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo The install did not finish. Check your internet connection and try again.
    pause
    exit /b 1
  )
)
echo Starting the website. Keep this window open. Press Ctrl+C to stop.
call npm run dev
pause
