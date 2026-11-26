@echo off
setlocal
title Play Route by PlayMedia - Local Preview
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0Serve-Play-Route.ps1"
if errorlevel 1 pause
