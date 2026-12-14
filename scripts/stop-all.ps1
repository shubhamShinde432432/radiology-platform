# ============================================================
# Radiology Platform - Stop everything
# ============================================================
# Kills backend (8010), frontend (5173), and any leftover
# uvicorn/node processes launched from this project.
# ============================================================

$ErrorActionPreference = "Continue"

function Stop-ByPort {
    param([int]$Port, [string]$Label)
    Write-Host "Stopping $Label on port $Port ..." -ForegroundColor Cyan
    $conns = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
    if (-not $conns) {
        Write-Host "  Nothing listening on $Port." -ForegroundColor Yellow
        return
    }
    foreach ($c in $conns) {
        $procId = $c.OwningProcess
        try {
            $proc = Get-Process -Id $procId -ErrorAction Stop
            Write-Host ("  Killing PID {0} ({1})" -f $procId, $proc.ProcessName) -ForegroundColor Yellow
            # Kill the process and any children
            Get-CimInstance Win32_Process -Filter "ParentProcessId = $procId" -ErrorAction SilentlyContinue |
                ForEach-Object {
                    try {
                        Write-Host ("    Killing child PID {0} ({1})" -f $_.ProcessId, $_.Name) -ForegroundColor DarkYellow
                        Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
                    } catch {}
                }
            Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
        } catch {
            Write-Host "  Could not kill PID $procId : $($_.Exception.Message)" -ForegroundColor Red
        }
    }
}

function Stop-Stragglers {
    # Kill any uvicorn or node processes whose command line mentions this project.
    Write-Host "Stopping leftover uvicorn / vite processes ..." -ForegroundColor Cyan
    $patterns = @("uvicorn", "app.main:app", "vite", "npm run dev")
    $procs = Get-CimInstance Win32_Process -ErrorAction SilentlyContinue
    foreach ($p in $procs) {
        if (-not $p.CommandLine) { continue }
        $cmd = $p.CommandLine
        if ($cmd -notmatch "radiology-platform") { continue }
        $matched = $false
        foreach ($pat in $patterns) {
            if ($cmd -match [regex]::Escape($pat)) { $matched = $true; break }
        }
        if (-not $matched) { continue }
        try {
            Write-Host ("  Killing leftover PID {0} ({1})" -f $p.ProcessId, $p.Name) -ForegroundColor Yellow
            Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue
        } catch {}
    }
}

Write-Host ""
Write-Host "=== Radiology Platform - Stop ===" -ForegroundColor Cyan
Write-Host ""

Stop-ByPort -Port 8010 -Label "backend"
Stop-ByPort -Port 5173 -Label "frontend"
Stop-Stragglers

Start-Sleep -Seconds 2

Write-Host ""
Write-Host "Verifying ports are free ..." -ForegroundColor Cyan
$p1 = Get-NetTCPConnection -LocalPort 8010 -State Listen -ErrorAction SilentlyContinue
$p2 = Get-NetTCPConnection -LocalPort 5173 -State Listen -ErrorAction SilentlyContinue
if ($p1) { Write-Host "  Port 8010 STILL LISTENING (unexpected)" -ForegroundColor Red } else { Write-Host "  8010 free" -ForegroundColor Green }
if ($p2) { Write-Host "  Port 5173 STILL LISTENING (unexpected)" -ForegroundColor Red } else { Write-Host "  5173 free" -ForegroundColor Green }

Write-Host ""
Write-Host "Done." -ForegroundColor Green

