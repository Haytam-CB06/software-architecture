$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $repo

python scripts/seed_real_catalog.py
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
node scripts/seed_users.js
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
node scripts/seed_demo_extras.js
exit $LASTEXITCODE
