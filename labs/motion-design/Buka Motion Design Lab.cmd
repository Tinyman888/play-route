@echo off
setlocal
title Play Route - Motion Design Lab
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Node.js is required to open the packaged preview.
  pause
  exit /b 1
)
node "%~dp0serve.mjs" --open
if errorlevel 1 pause
