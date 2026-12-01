@echo off
title Tracker Hallownest
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js 20 ou plus recent est requis : https://nodejs.org & pause & exit /b 1)
node src\main.mjs --open
pause
