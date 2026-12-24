@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js bulunamadi. https://nodejs.org adresinden LTS surumunu kurup tekrar dene.
  pause
  exit /b 1
)
if not exist node_modules call npm install --omit=dev
if errorlevel 1 ( pause & exit /b 1 )
start "" http://localhost:3000
node server.js
pause
