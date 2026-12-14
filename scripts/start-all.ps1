# ============================================================
# Radiology Platform - Start everything
# ============================================================
$ErrorActionPreference = "Stop"

$root     = "D:\Radiology software\radiology-platform"
$backend  = Join-Path $root "backend"
$frontend = Join-Path $root "frontend"
$venvAct  = Join-Path $backend ".venv\Scripts\Activate.ps1"

Write-Host ""
Write-Host "=== Radiology Platform - Start ===" -ForegroundColor Cyan
Write-Host ""

if (-not (Test-Path $backend)) {
    Write-Host "ERROR: backend folder not found: $backend" -ForegroundColor Red
    exit 1
}
if (-not (Test-Path $frontend)) {
    Write-Host "ERROR: frontend folder not found: $frontend" -ForegroundColor Red
    exit 1
}
if (-not (Test-Path $venvAct)) {
    Write-Host "ERROR: python virtual environment missing at:" -ForegroundColor Red
    Write-Host "  $venvAct" -ForegroundColor Red
    exit 1
}

Write-Host "Checking Orthanc on http://127.0.0.1:8042 ..." -ForegroundColor Cyan
try {
    $orthanc = Invoke-RestMethod -Uri "http://127.0.0.1:8042/system" -TimeoutSec 4
    Write-Host ("  Orthanc is UP. Version: {0}" -f $orthanc.Version) -ForegroundColor Green
} catch {
    Write-Host "  Orthanc NOT reachable. DICOM and viewer will not work until started." -ForegroundColor Yellow
}

Write-Host ""
Write-Host "Starting backend on http://127.0.0.1:8010 ..." -ForegroundColor Cyan
$backendCmd = @"
Set-Location '$backend'
. '$venvAct'
python -m uvicorn app.main:app --host 127.0.0.1 --port 8010 --reload
"@
Start-Process -FilePath "powershell.exe" -ArgumentList @("-NoExit", "-Command", $backendCmd) | Out-Null
Start-Sleep -Seconds 3

Write-Host "Starting frontend on http://localhost:5173 ..." -ForegroundColor Cyan
$frontendCmd = @"
Set-Location '$frontend'
npm run dev
"@
Start-Process -FilePath "powershell.exe" -ArgumentList @("-NoExit", "-Command", $frontendCmd) | Out-Null
Start-Sleep -Seconds 6

Write-Host ""
Write-Host "Verifying services ..." -ForegroundColor Cyan

try {
    $health = Invoke-WebRequest -Uri "http://127.0.0.1:8010/api/health" -UseBasicParsing -TimeoutSec 4
    Write-Host "  Backend   OK -> $($health.Content)" -ForegroundColor Green
} catch {
    Write-Host "  Backend   not yet up. Check the new PowerShell window." -ForegroundColor Yellow
}

$fe = Get-NetTCPConnection -LocalPort 5173 -ErrorAction SilentlyContinue
if ($fe) {
    Write-Host "  Frontend  OK -> listening on 5173" -ForegroundColor Green
} else {
    Write-Host "  Frontend  not yet up. Check the new PowerShell window." -ForegroundColor Yellow
}

Write-Host ""
Write-Host "Open in your browser:" -ForegroundColor Cyan
Write-Host "  http://localhost:5173/" -ForegroundColor White
Write-Host ""
Write-Host "Default logins:" -ForegroundColor Cyan
Write-Host "  admin         / admin123     (ADMIN)" -ForegroundColor White
Write-Host "  centre1       / centre123    (DIAGNOSTIC_CENTRE)" -ForegroundColor White
Write-Host "  radiologist1  / radio123     (RADIOLOGIST)" -ForegroundColor White
Write-Host ""
Write-Host "Done." -ForegroundColor Green

