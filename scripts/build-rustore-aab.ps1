# Сборка production AAB для RuStore (локально, без EAS)
$ErrorActionPreference = "Stop"
Set-Location (Join-Path $PSScriptRoot "..")

if (-not (Test-Path "android\keystore.properties")) {
    Write-Host "Copy android\keystore.properties.example -> android\keystore.properties" -ForegroundColor Red
    exit 1
}

Push-Location android
try {
    .\gradlew.bat :app:bundleRelease
    $aab = "app\build\outputs\bundle\release\app-release.aab"
    if (Test-Path $aab) {
        $full = (Resolve-Path $aab).Path
        $sizeMb = [math]::Round((Get-Item $full).Length / 1MB, 1)
        Write-Host ""
        Write-Host "Done: $full ($sizeMb MB)" -ForegroundColor Green
    }
} finally {
    Pop-Location
}
