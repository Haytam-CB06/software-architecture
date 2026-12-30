# Starts the whole shop with one command:   .\platform\start.ps1
# -Dev also opens every service and database on this computer.
param([switch]$Dev)

$envFile = Join-Path $PSScriptRoot '.env'
if (-not (Test-Path $envFile)) {
    # The secret that signs login tokens. Made once, kept on this computer, never in git.
    $bytes = New-Object byte[] 32
    $random = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    $random.GetBytes($bytes)
    $secret = -join ($bytes | ForEach-Object { $_.ToString('x2') })
    [System.IO.File]::WriteAllText($envFile, "JWT_SECRET=$secret`n")
}

$compose = @('compose', '-f', (Join-Path $PSScriptRoot 'docker-compose.yml'))
if ($Dev) { $compose += @('-f', (Join-Path $PSScriptRoot 'docker-compose.dev.yml')) }

& docker @compose up -d --build --wait
if ($LASTEXITCODE -ne 0) {
    Write-Host 'Something did not start. Is Docker Desktop running? See what went wrong with:'
    Write-Host '  docker compose -f platform/docker-compose.yml logs --tail 30'
    exit 1
}

& docker @compose exec -T catalog python -m app.seed
& docker @compose exec -T accounts node src/seed.js

Write-Host ''
Write-Host 'The shop is ready: http://localhost:8000'
Write-Host 'Stop it with:      docker compose -f platform/docker-compose.yml stop'
