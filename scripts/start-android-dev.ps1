# Стабильный запуск LogDrive на Android-эмуляторе
param(
    [string]$Avd = "Pixel_10_Pro_XL",
    [switch]$ColdBoot,
    [switch]$SkipBuild
)

$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent
Set-Location $root

$sdk = "$env:LOCALAPPDATA\Android\Sdk"
$env:ANDROID_HOME = $sdk
$env:ANDROID_SDK_ROOT = $sdk

$adb = Join-Path $sdk "platform-tools\adb.exe"
$emulator = Join-Path $sdk "emulator\emulator.exe"
$localProps = Join-Path $root "android\local.properties"

function Write-Step($text) {
    Write-Host ""
    Write-Host ">> $text" -ForegroundColor Cyan
}

function Test-EmulatorRunning {
    if (-not (Test-Path $adb)) { return $false }
    $out = & $adb devices 2>&1 | Out-String
    return ($out -match "emulator-\d+\s+device")
}

function Wait-EmulatorBoot {
    param([int]$TimeoutSec = 120)
    for ($i = 1; $i -le $TimeoutSec; $i += 3) {
        if (Test-EmulatorRunning) {
            $boot = (& $adb shell getprop sys.boot_completed 2>&1) -join ""
            if ($boot -match "1") {
                Write-Host "Emulator ready." -ForegroundColor Green
                return $true
            }
        }
        Write-Host "  boot... ${i}s"
        Start-Sleep -Seconds 3
    }
    return $false
}

function Stop-Port8081 {
    Get-NetTCPConnection -LocalPort 8081 -State Listen -ErrorAction SilentlyContinue |
        Select-Object -ExpandProperty OwningProcess -Unique |
        ForEach-Object {
            if ($_ -and $_ -gt 0) {
                Write-Host "Stopping old Metro on PID $_"
                Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue
            }
        }
}

if (-not (Test-Path $adb)) {
    Write-Host "Android SDK not found. Install Android Studio + SDK." -ForegroundColor Red
    exit 1
}

# Gradle needs local.properties
if (-not (Test-Path $localProps)) {
    $sdkPath = $sdk -replace "\\", "/"
    "sdk.dir=$sdkPath" | Set-Content -Path $localProps -Encoding ASCII
    Write-Step "Created android/local.properties"
}

Write-Step "Checking emulator"
if (-not (Test-EmulatorRunning)) {
    $frozen = Get-Process -Name "qemu-system-x86_64", "emulator" -ErrorAction SilentlyContinue
    if ($frozen) {
        Write-Host "Found stuck emulator process, resetting..."
        & "$PSScriptRoot\reset-android-emulator.ps1"
        Start-Sleep -Seconds 2
    }

    if (-not (Test-Path $emulator)) {
        Write-Host "emulator.exe not found. Start AVD manually in Android Studio -> Device Manager." -ForegroundColor Red
        exit 1
    }

    $avds = & $emulator -list-avds 2>&1
    if ($avds -notcontains $Avd) {
        Write-Host "AVD '$Avd' not found. Available:" -ForegroundColor Yellow
        $avds | ForEach-Object { Write-Host "  $_" }
        exit 1
    }

    Write-Host "Starting $Avd ..."
    $emuArgs = @("-avd", $Avd, "-gpu", "host")
    if ($ColdBoot) { $emuArgs += "-no-snapshot-load" }

    Start-Process -FilePath $emulator -ArgumentList $emuArgs -WindowStyle Normal | Out-Null

    if (-not (Wait-EmulatorBoot)) {
        Write-Host "Emulator did not boot in time. Try: npm run emulator:reset" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "Emulator already connected." -ForegroundColor Green
}

Write-Step "adb reverse tcp:8081"
& $adb reverse tcp:8081 tcp:8081 | Out-Null
& $adb reverse --list

Write-Step "Metro bundler"
Stop-Port8081
Start-Sleep -Seconds 1

$metroJob = Start-Job -ScriptBlock {
    Set-Location $using:root
    npm run start 2>&1
}

for ($i = 1; $i -le 40; $i++) {
    $listening = Get-NetTCPConnection -LocalPort 8081 -State Listen -ErrorAction SilentlyContinue
    if ($listening) {
        Write-Host "Metro ready on :8081" -ForegroundColor Green
        break
    }
    Start-Sleep -Seconds 1
    if ($i -eq 40) {
        Write-Host "Metro did not start. Check job output." -ForegroundColor Red
        Receive-Job $metroJob -ErrorAction SilentlyContinue | Select-Object -Last 20
        exit 1
    }
}

if ($SkipBuild) {
    Write-Step "Launching installed app"
    & $adb shell am force-stop com.radikblack.avtojournal 2>$null
    & $adb shell am start -n com.radikblack.avtojournal/.MainActivity
    Write-Host ""
    Write-Host "App launched. Metro runs in background job." -ForegroundColor Green
    exit 0
}

Write-Step "Build and install (expo run:android)"
$env:CI = "1"
& (Join-Path $PSScriptRoot "load-production-env.ps1") -Quiet
npx expo run:android --no-bundler

Write-Host ""
Write-Host "Ready. If red screen appears, press R twice in emulator." -ForegroundColor Green
