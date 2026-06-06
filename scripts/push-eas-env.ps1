# Загружает env/production.env в EAS (preview + production).
$ErrorActionPreference = "Stop"
Set-Location (Split-Path $PSScriptRoot -Parent)

$envFile = Join-Path $PWD "env\production.env"
if (-not (Test-Path $envFile)) {
    Write-Host "Missing env/production.env — run: npm run env:setup" -ForegroundColor Red
    exit 1
}

Write-Host "Checking EAS login..."
npx eas whoami | Out-Null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Run first: npx eas login" -ForegroundColor Yellow
    exit 1
}

foreach ($environment in @("preview", "production")) {
    Write-Host "Pushing env to EAS environment: $environment"
    npx eas env:push --environment $environment --path $envFile --force
    if ($LASTEXITCODE -ne 0) {
        exit $LASTEXITCODE
    }
}

Write-Host "Done. Rebuild APK/AAB: npm run android:release" -ForegroundColor Green
