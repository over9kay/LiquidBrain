@echo off
rem Starts the local map editor. Double-click this file.
rem Before it starts, the folder is brought up to the newest version when that is safe
rem (tools\update.mjs; files you have changed yourself are never overwritten).
cd /d "%~dp0.."
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed on this computer.
  echo Get the LTS version from https://nodejs.org , install it, then double-click this file again.
  echo.
  pause
  exit /b 1
)
rem One block on purpose: the update may replace this very file, and a block is read whole before it runs.
(
  node tools\update.mjs
  node editor\server.mjs
  echo.
  pause
  exit /b
)
