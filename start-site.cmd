@echo off
chcp 65001 >nul
cd /d "%~dp0"
title FORENSIC PARTNER - сайт

rem Параметр "hidden" — запуск из start-site.vbs без окна: без пауз, вывод в data\site.log.
set "HIDDEN="
if /i "%~1"=="hidden" set "HIDDEN=1"

set "NODE=%LOCALAPPDATA%\Programs\node-v22.20.0-win-x64\node.exe"
if not exist "%NODE%" (
  echo Не найден Node.js: %NODE%
  echo Установите Node.js 22 LTS с https://nodejs.org и запустите этот файл снова.
  if not defined HIDDEN pause
  exit /b 1
)

set "NODE_OPTIONS=--disable-warning=ExperimentalWarning"

netstat -ano | findstr /r /c:":3000 .*LISTENING" >nul
if not errorlevel 1 (
  if defined HIDDEN exit /b 0
  echo Сайт уже запущен: http://localhost:3000
  start "" http://localhost:3000
  ping -n 6 127.0.0.1 >nul
  exit /b 0
)

if defined HIDDEN (
  if not exist data mkdir data
  call :run >> "data\site.log" 2>&1
  exit /b
)

call :run
pause
exit /b

:run
echo.
echo ===== %date% %time% =====
if not exist ".next\BUILD_ID" (
  echo Сборка сайта, это займёт несколько минут...
  "%NODE%" node_modules\next\dist\bin\next build
  if errorlevel 1 (
    echo Сборка не удалась. Пришлите текст ошибки выше.
    exit /b 1
  )
)
echo Сайт:    http://localhost:3000
echo Админка: http://localhost:3000/admin
echo.
"%NODE%" --require ./core/trust-proxy.cjs node_modules\next\dist\bin\next start --hostname 127.0.0.1 --port 3000
exit /b
