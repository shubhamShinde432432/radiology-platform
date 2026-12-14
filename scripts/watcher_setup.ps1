$ErrorActionPreference = "Stop"

$root    = "D:\Radiology software\radiology-platform"
$scripts = Join-Path $root "scripts"
$backend = Join-Path $root "backend"
$venvAct = Join-Path $backend ".venv\Scripts\Activate.ps1"
$reqFile = Join-Path $scripts "watcher_requirements.txt"

Write-Host ""
Write-Host "=== Radiology Platform - Watcher setup ===" -ForegroundColor Cyan
Write-Host ""

if (-not (Test-Path $reqFile)) {
    Write-Host "ERROR: missing $reqFile" -ForegroundColor Red
    exit 1
}

if (Test-Path $venvAct) {
    Write-Host "Using backend virtual environment ..." -ForegroundColor Cyan
    . $venvAct
} else {
    Write-Host "No backend venv found. Installing into system Python." -ForegroundColor Yellow
}

Write-Host "Installing watcher dependencies ..." -ForegroundColor Cyan
python -m pip install --upgrade pip
python -m pip install -r $reqFile

Write-Host ""
Write-Host "Creating standard folders ..." -ForegroundColor Cyan
$folders = @("C:\DICOM_IN", "C:\DICOM_PROCESSED", "C:\DICOM_UNMATCHED", "C:\DICOM_FAILED")
foreach ($f in $folders) {
    New-Item -ItemType Directory -Force -Path $f | Out-Null
    Write-Host "  $f" -ForegroundColor Green
}

Write-Host ""
Write-Host "Setup complete." -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "  1. Edit scripts\watcher_config.ini - set ApiKey to match backend\.env"
Write-Host "  2. Run scripts\watcher_start.ps1"
Write-Host "  3. Drop a .dcm file into C:\DICOM_IN to test"

