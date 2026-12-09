@echo off
title PhotoSummit'26 Photo Booth
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js is not installed: https://nodejs.org & pause & exit /b)
if not exist node_modules call npm install
start "" http://localhost:3000
node local\server.js
pause
