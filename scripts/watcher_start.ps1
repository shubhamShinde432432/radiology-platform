$ErrorActionPreference = "Stop"

$root    = "D:\Radiology software\radiology-platform"
$scripts = Join-Path $root "scripts"
$backend = Join-Path $root "backend"
$venvAct = Join-Path $backend ".venv\Scripts\Activate.ps1"
$watcher = Join-Path $scripts "watcher.py"

if (-not (Test-Path $watcher)) {
    Write-Host "ERROR: missing $watcher" -ForegroundColor Red
    exit 1
}

if (Test-Path $venvAct) {
    . $venvAct
}

Write-Host ""
Write-Host "Starting DICOM folder watcher (Ctrl+C to stop) ..." -ForegroundColor Cyan
Write-Host ""
python $watcher

