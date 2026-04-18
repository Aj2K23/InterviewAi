# InterviewMirror AI — Start Server

Write-Host ""
Write-Host "=== InterviewMirror AI ===" -ForegroundColor Cyan
Write-Host "Starting local development server..." -ForegroundColor Green
Write-Host ""

# Try Python first (usually available)
$python = $null
foreach ($cmd in @("python", "python3", "py")) {
    try {
        $v = & $cmd --version 2>&1
        if ($v -match "Python") { $python = $cmd; break }
    } catch {}
}

if ($python) {
    Write-Host "Using Python HTTP server" -ForegroundColor Green
    Write-Host "Open: http://localhost:8080" -ForegroundColor Yellow
    Write-Host "Press Ctrl+C to stop" -ForegroundColor Gray
    Write-Host ""
    Start-Process "http://localhost:8080"
    & $python -m http.server 8080
} else {
    # Try npx serve
    Write-Host "Python not found. Trying npx serve..." -ForegroundColor Yellow
    try {
        Write-Host "Open: http://localhost:3000" -ForegroundColor Yellow
        Start-Process "http://localhost:3000"
        npx -y serve . -p 3000
    } catch {
        Write-Host ""
        Write-Host "ERROR: Could not start server." -ForegroundColor Red
        Write-Host "Please install Python or Node.js, then run this script again." -ForegroundColor Red
        Write-Host ""
        Write-Host "Alternative: Open index_standalone.html directly in Chrome" -ForegroundColor Yellow
    }
}
