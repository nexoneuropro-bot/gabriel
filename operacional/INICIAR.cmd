@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Instale Node.js 22.13 ou superior.& pause & exit /b 1)
node -e "require('node:sqlite')" || (echo E necessario Node.js 22.13 ou superior com SQLite.& pause & exit /b 1)
if not exist "private-data\nutricomp.sqlite" (
  node server.cjs init-admin
  if errorlevel 1 (pause & exit /b 1)
  echo Guarde a senha temporaria acima em local seguro.
  pause
)
set NC_HOST=127.0.0.1
set PORT=4190
set NC_PUBLIC_URL=http://127.0.0.1:4190
start "Nutricomp - piloto" http://127.0.0.1:4190/
node server.cjs
pause
