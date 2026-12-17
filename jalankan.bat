@echo off
setlocal EnableDelayedExpansion

title Sapa Asia

cd /d "%~dp0"

echo.
echo  ============================================
echo   Sapa Asia - menjalankan server lokal
echo  ============================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo  [X] Node.js tidak ditemukan di PATH.
  echo      Install Node.js dulu dari https://nodejs.org
  echo.
  pause
  exit /b 1
)

if not exist "landing\preview.mjs" (
  echo  [X] landing\preview.mjs tidak ditemukan.
  echo      Jalankan file .bat ini dari folder proyek Sapa Asia.
  echo.
  pause
  exit /b 1
)

set "SAPA_OUT=%TEMP%\sapa-asia-url-%RANDOM%.txt"
if exist "%SAPA_OUT%" del /q "%SAPA_OUT%" >nul 2>nul

echo  Menyalakan server...

start "" /b cmd /c "node landing\preview.mjs > ""%SAPA_OUT%"" 2>&1"

set "SAPA_URL="
set /a SAPA_TRIES=0

:poll
set /a SAPA_TRIES+=1
if !SAPA_TRIES! gtr 80 goto :pollfail
if not exist "%SAPA_OUT%" (
  ping -n 1 -w 250 127.0.0.1 >nul
  goto :poll
)

set "SAPA_URL="
for /f "usebackq tokens=*" %%u in (`type "%SAPA_OUT%" 2^>nul`) do if not defined SAPA_URL set "SAPA_URL=%%u"

if not defined SAPA_URL (
  ping -n 1 -w 250 127.0.0.1 >nul
  goto :poll
)
goto :ready

:pollfail
echo.
echo  [X] Server tidak memberi URL dalam 20 detik.
if exist "%SAPA_OUT%" (
  echo      Keluaran server:
  type "%SAPA_OUT%"
)
echo.
pause
exit /b 1

:ready
echo  Server aktif di: !SAPA_URL!
echo.

set "CHROME="
for %%p in (
  "%ProgramFiles%\Google\Chrome\Application\chrome.exe"
  "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
  "%LocalAppData%\Google\Chrome\Application\chrome.exe"
) do if not defined CHROME if exist %%~p set "CHROME=%%~p"

if defined CHROME (
  echo  Membuka Chrome...
  start "" "!CHROME!" --new-window "!SAPA_URL!"
) else (
  echo  [!] Chrome tidak ditemukan. Membuka browser default...
  start "" "!SAPA_URL!"
)

echo.
echo  Server berjalan di !SAPA_URL!
echo  Tutup jendela ini untuk menghentikan server.

powershell -NoProfile -Command "$u = [uri]'!SAPA_URL!'; $p = (Get-NetTCPConnection -LocalPort $u.Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess; if ($p) { Wait-Process -Id $p -ErrorAction SilentlyContinue }"

if exist "%SAPA_OUT%" del /q "%SAPA_OUT%" >nul 2>nul
echo.
echo  Server dihentikan.
endlocal
exit /b 0
