@echo off
rem Starts the local map editor. Double-click this file.
cd /d "%~dp0.."
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed on this computer.
  echo Get the LTS version from https://nodejs.org , install it, then double-click this file again.
  echo.
  pause
  exit /b 1
)
node editor\server.mjs
echo.
pause
