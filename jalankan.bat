@echo off
setlocal EnableExtensions

cd /d "%~dp0"
set "SAPA_ROOT=%~dp0"
set "SAPA_PID_FILE=%TEMP%\sapa-asia-server.pid"
set "SAPA_URL_FILE=%TEMP%\sapa-asia-server.url"
set "SAPA_STATE_FILE=%TEMP%\sapa-asia-server.json"
set "SAPA_OUT_FILE=%TEMP%\sapa-asia-url-%RANDOM%-%RANDOM%.txt"
set "SAPA_ERR_FILE=%TEMP%\sapa-asia-err-%RANDOM%-%RANDOM%.txt"

where node >nul 2>&1
if errorlevel 1 (
  echo [Sapa Asia] Error: Node.js tidak ditemukan di PATH. Install Node.js terlebih dahulu.
  exit /b 1
)

if not exist "%~dp0landing\preview.mjs" (
  echo [Sapa Asia] Error: File landing\preview.mjs tidak ditemukan.
  exit /b 1
)

powershell -NoProfile -ExecutionPolicy Bypass -Command "$root = ($env:SAPA_ROOT).TrimEnd('\','/'); $pidFile = $env:SAPA_PID_FILE; $urlFile = $env:SAPA_URL_FILE; $stateFile = $env:SAPA_STATE_FILE; $foundPid = $null; $foundUrl = $null; $procs = @(Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" -ErrorAction SilentlyContinue | Where-Object { $_.CommandLine -match 'landing[\\/]preview\.mjs' }); if (Test-Path $stateFile) { try { $st = Get-Content $stateFile -Raw | ConvertFrom-Json; $stRoot = ([string]$st.root).TrimEnd('\','/'); if ($stRoot -ieq $root -and $st.pid) { $match = $procs | Where-Object { [int]$_.ProcessId -eq [int]$st.pid } | Select-Object -First 1; if ($match) { $foundPid = [int]$st.pid; $foundUrl = [string]$st.url } } } catch {} }; if (-not $foundPid -and (Test-Path $pidFile)) { try { $rawPid = [int](Get-Content $pidFile -ErrorAction SilentlyContinue | Select-Object -First 1); $match = $procs | Where-Object { [int]$_.ProcessId -eq $rawPid } | Select-Object -First 1; if ($match) { $foundPid = $rawPid } } catch {} }; if (-not $foundPid) { $match = $procs | Where-Object { $_.CommandLine -and $_.CommandLine.IndexOf($root, [StringComparison]::OrdinalIgnoreCase) -ge 0 } | Select-Object -First 1; if ($match) { $foundPid = [int]$match.ProcessId } }; if (-not $foundUrl -and (Test-Path $urlFile)) { try { $u = (Get-Content $urlFile -ErrorAction SilentlyContinue | Select-Object -First 1); if ($u) { $foundUrl = $u.Trim() } } catch {} }; if ($foundPid -and $foundUrl) { try { $capUri = ([Uri]$foundUrl).GetLeftPart('Authority') + '/api/capabilities'; $r = Invoke-WebRequest -Uri $capUri -UseBasicParsing -TimeoutSec 2; if ($r.StatusCode -ge 200 -and $r.StatusCode -lt 500) { Set-Content -Path $pidFile -Value $foundPid -Encoding Ascii; Set-Content -Path $urlFile -Value $foundUrl -Encoding Ascii; Write-Output ('REUSE|' + $foundPid + '|' + $foundUrl); exit 0 } } catch {} }; exit 1" > "%SAPA_OUT_FILE%" 2>nul

if not errorlevel 1 (
  for /f "tokens=2,3 delims=|" %%A in ('type "%SAPA_OUT_FILE%"') do (
    echo [Sapa Asia] Server sudah aktif di %%B ^(PID %%A^).
    if not "%SAPA_ASIA_NO_OPEN%"=="1" start "" "%%B"
    echo [Sapa Asia] Gunakan stop.bat untuk menghentikan server.
  )
  del /f /q "%SAPA_OUT_FILE%" "%SAPA_ERR_FILE%" >nul 2>&1
  exit /b 0
)

del /f /q "%SAPA_OUT_FILE%" >nul 2>&1
echo [Sapa Asia] Menyalakan server lokal Sapa Asia...

powershell -NoProfile -ExecutionPolicy Bypass -Command "$root = ($env:SAPA_ROOT).TrimEnd('\','/'); $p = Start-Process -FilePath 'node' -ArgumentList 'landing/preview.mjs' -WorkingDirectory $root -WindowStyle Hidden -RedirectStandardOutput $env:SAPA_OUT_FILE -RedirectStandardError $env:SAPA_ERR_FILE -PassThru; Set-Content -Path $env:SAPA_PID_FILE -Value $p.Id -Encoding Ascii"
if errorlevel 1 (
  echo [Sapa Asia] Error: Gagal menjalankan node landing/preview.mjs.
  del /f /q "%SAPA_OUT_FILE%" "%SAPA_ERR_FILE%" >nul 2>&1
  exit /b 1
)

powershell -NoProfile -ExecutionPolicy Bypass -Command "$pidVal = [int](Get-Content $env:SAPA_PID_FILE | Select-Object -First 1); $url = $null; for ($i = 0; $i -lt 50; $i++) { if (-not (Get-Process -Id $pidVal -ErrorAction SilentlyContinue)) { break }; if (Test-Path $env:SAPA_STATE_FILE) { try { $st = Get-Content $env:SAPA_STATE_FILE -Raw | ConvertFrom-Json; if ([int]$st.pid -eq $pidVal -and $st.url) { $url = [string]$st.url; break } } catch {} }; if (Test-Path $env:SAPA_OUT_FILE) { $line = Get-Content $env:SAPA_OUT_FILE -ErrorAction SilentlyContinue | Where-Object { $_ -match '^http://127\.0\.0\.1:\d+' } | Select-Object -First 1; if ($line) { $url = $line.Trim(); break } }; Start-Sleep -Milliseconds 200 }; if (-not $url) { exit 2 }; try { $resp = Invoke-WebRequest -Uri ($url.TrimEnd('/') + '/') -UseBasicParsing -TimeoutSec 4; if ($resp.StatusCode -lt 200 -or $resp.StatusCode -ge 500) { exit 3 } } catch { exit 3 }; Set-Content -Path $env:SAPA_URL_FILE -Value $url -Encoding Ascii"
if errorlevel 1 (
  echo [Sapa Asia] Error: Server gagal siap atau port lokal tidak merespons.
  if exist "%SAPA_ERR_FILE%" type "%SAPA_ERR_FILE%"
  call "%~dp0stop.bat" >nul 2>&1
  del /f /q "%SAPA_OUT_FILE%" "%SAPA_ERR_FILE%" >nul 2>&1
  exit /b 1
)

for /f "usebackq delims=" %%U in ("%SAPA_URL_FILE%") do set "SAPA_LIVE_URL=%%U"
for /f "usebackq delims=" %%P in ("%SAPA_PID_FILE%") do set "SAPA_LIVE_PID=%%P"

echo [Sapa Asia] Server aktif di %SAPA_LIVE_URL% ^(PID %SAPA_LIVE_PID%^).
if not "%SAPA_ASIA_NO_OPEN%"=="1" start "" "%SAPA_LIVE_URL%"
echo [Sapa Asia] Jalankan stop.bat di terminal lain untuk menghentikan server.

powershell -NoProfile -ExecutionPolicy Bypass -Command "$pidVal = [int]$env:SAPA_LIVE_PID; while (Get-Process -Id $pidVal -ErrorAction SilentlyContinue) { Start-Sleep -Milliseconds 400 }"

del /f /q "%SAPA_OUT_FILE%" "%SAPA_ERR_FILE%" >nul 2>&1
echo [Sapa Asia] Server dihentikan.
exit /b 0
