# Запуск LogDrive на Android-эмуляторе (без Expo Go)
$ErrorActionPreference = "Stop"
Set-Location (Split-Path $PSScriptRoot -Parent)

$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$adb = Join-Path $env:ANDROID_HOME "platform-tools\adb.exe"

Write-Host "ANDROID_HOME=$env:ANDROID_HOME"

if (-not (Test-Path $adb)) {
    Write-Host "adb not found. Install Android SDK in Android Studio." -ForegroundColor Red
    exit 1
}

$devices = & $adb devices | Select-String "device$"
if (-not $devices) {
    Write-Host "No emulator/device. Start Pixel in Android Studio -> Device Manager." -ForegroundColor Yellow
}

# Stop stuck Metro on 8081 from old expo start
Get-NetTCPConnection -LocalPort 8081 -ErrorAction SilentlyContinue |
    Select-Object -ExpandProperty OwningProcess -Unique |
    ForEach-Object {
        if ($_ -and $_ -ne 0) {
            Write-Host "Stopping process on port 8081 (PID $_)"
            Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue
        }
    }

Start-Sleep -Seconds 1
Write-Host "Building and launching native app..."
npx expo run:android
