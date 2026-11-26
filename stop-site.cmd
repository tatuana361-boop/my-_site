@echo off
chcp 65001 >nul
set "FOUND="
for /f "tokens=5" %%p in ('netstat -ano ^| findstr /r /c:":3000 .*LISTENING"') do (
  taskkill /PID %%p /T /F >nul 2>&1
  set "FOUND=1"
)
if defined FOUND (echo Сайт остановлен.) else (echo Сайт не был запущен.)
ping -n 4 127.0.0.1 >nul
