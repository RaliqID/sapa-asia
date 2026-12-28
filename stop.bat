@echo off
setlocal EnableExtensions

set "SAPA_ROOT=%~dp0"
set "SAPA_PID_FILE=%TEMP%\sapa-asia-server.pid"
set "SAPA_URL_FILE=%TEMP%\sapa-asia-server.url"
set "SAPA_STATE_FILE=%TEMP%\sapa-asia-server.json"

powershell -NoProfile -ExecutionPolicy Bypass -Command "$root = ($env:SAPA_ROOT).TrimEnd('\','/'); $pids = New-Object System.Collections.Generic.HashSet[int]; $procs = @(Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" -ErrorAction SilentlyContinue | Where-Object { $_.CommandLine -match 'landing[\\/]preview\.mjs' }); if (Test-Path $env:SAPA_STATE_FILE) { try { $st = Get-Content $env:SAPA_STATE_FILE -Raw | ConvertFrom-Json; $stRoot = ([string]$st.root).TrimEnd('\','/'); if ($stRoot -ieq $root -and $st.pid) { $null = $pids.Add([int]$st.pid) } } catch {} }; if (Test-Path $env:SAPA_PID_FILE) { try { $raw = [int](Get-Content $env:SAPA_PID_FILE -ErrorAction SilentlyContinue | Select-Object -First 1); if ($raw -gt 0) { $null = $pids.Add($raw) } } catch {} }; foreach ($pr in $procs) { if ($pr.CommandLine -and $pr.CommandLine.IndexOf($root, [StringComparison]::OrdinalIgnoreCase) -ge 0) { $null = $pids.Add([int]$pr.ProcessId) } }; $stopped = @(); foreach ($pr in $procs) { $id = [int]$pr.ProcessId; if ($pids.Contains($id)) { & taskkill /PID $id /T /F *> $null; if (Get-Process -Id $id -ErrorAction SilentlyContinue) { Stop-Process -Id $id -Force -ErrorAction SilentlyContinue }; $stopped += $id } }; foreach ($id in $stopped) { for ($i = 0; $i -lt 20; $i++) { if (-not (Get-Process -Id $id -ErrorAction SilentlyContinue)) { break }; Start-Sleep -Milliseconds 100 } }; if ($stopped.Count -gt 0) { Write-Output ('[Sapa Asia] Server dihentikan (PID: ' + ($stopped -join ', ') + ').') } else { Write-Output '[Sapa Asia] Tidak ada server Sapa Asia yang sedang berjalan.' }"

del /f /q "%SAPA_PID_FILE%" "%SAPA_URL_FILE%" "%SAPA_STATE_FILE%" >nul 2>&1
del /f /q "%TEMP%\sapa-asia-url-*.txt" "%TEMP%\sapa-asia-err-*.txt" >nul 2>&1
exit /b 0
