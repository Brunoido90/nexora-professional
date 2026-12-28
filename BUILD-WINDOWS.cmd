@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 24 LTS wird benoetigt. Installiere es von https://nodejs.org/
  pause
  exit /b 1
)
echo [1/4] Abhaengigkeiten installieren...
call npm ci
if errorlevel 1 goto failed
echo [2/4] Syntax pruefen...
call npm run check
if errorlevel 1 goto failed
echo [3/4] Automatisierte Tests...
call npm test
if errorlevel 1 goto failed
echo [4/4] Windows-Installer erstellen...
call npm run dist:win
if errorlevel 1 goto failed
echo Fertig. Die EXE liegt in "%CD%\dist".
pause
exit /b 0
:failed
echo Der Build ist fehlgeschlagen. Bitte die obige Fehlermeldung pruefen.
pause
exit /b 1
