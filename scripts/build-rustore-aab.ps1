# Build production AAB for RuStore (local Gradle, no EAS)
$ErrorActionPreference = "Stop"
Set-Location (Join-Path $PSScriptRoot "..")

if (-not (Test-Path "android\keystore.properties")) {
    Write-Host "Copy android\keystore.properties.example -> android\keystore.properties" -ForegroundColor Red
    exit 1
}

Write-Host "Loading env/production.env for release bundle..."
& (Join-Path $PSScriptRoot "load-production-env.ps1") -Quiet

Push-Location android
try {
    .\gradlew.bat :app:clean :app:bundleRelease
    $aab = "app\build\outputs\bundle\release\app-release.aab"
    if (Test-Path $aab) {
        Pop-Location
        node (Join-Path $PSScriptRoot "verify-embedded-proxy-config.mjs")
        Push-Location android
        $full = (Resolve-Path $aab).Path
        $sizeMb = [math]::Round((Get-Item $full).Length / 1MB, 1)
        Write-Host ""
        Write-Host "Done: $full size=${sizeMb}MB" -ForegroundColor Green
    }
} finally {
    Pop-Location
}
