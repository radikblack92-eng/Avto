# Генерация ZIP-подписи для RuStore (поле 3 в консоли)
$ErrorActionPreference = "Stop"

$root = Split-Path $PSScriptRoot -Parent
$signingDir = Join-Path $root "android\signing"
$pepkJar = Join-Path $signingDir "pepk.jar"
$keystore = Join-Path $root "android\app\logdrive-release.keystore"
$output = Join-Path $signingDir "pepk_out.zip"
$java = "C:\Program Files\Android\Android Studio\jbr\bin\java.exe"

# Скопируйте encryptionkey из RuStore Консоли (шаг 2 модального окна).
# Если не меняли — используется стандартный ключ Google PEPK:
$encryptionKey = "eb10fe8f7c7c9df715022017b00c6471f8ba8170b13049a11e6c09ffe3056a104a3bbe4ac5a955f4ba4fe93fc8cef27558a3eb9d2a529a2092761fb833b656cd48b9de6a"

$propsFile = Join-Path $root "android\keystore.properties"
if (-not (Test-Path $propsFile)) {
    Write-Host "Нет android\keystore.properties" -ForegroundColor Red
    exit 1
}

$props = @{}
Get-Content $propsFile | ForEach-Object {
    if ($_ -match '^([^#=]+)=(.*)$') { $props[$matches[1].Trim()] = $matches[2].Trim() }
}

New-Item -ItemType Directory -Force -Path $signingDir | Out-Null
if (-not (Test-Path $pepkJar)) {
    Invoke-WebRequest -Uri "https://www.gstatic.com/play-apps-publisher-rapid/signing-tool/prod/pepk.jar" -OutFile $pepkJar
}

& $java -jar $pepkJar `
    --keystore=$keystore `
    --alias=$($props['keyAlias']) `
    --output=$output `
    --encryptionkey=$encryptionKey `
    --include-cert `
    --keystore-pass=$($props['storePassword']) `
    --key-pass=$($props['keyPassword'])

Write-Host ""
Write-Host "ZIP для RuStore (поле 3):" -ForegroundColor Green
Write-Host $output
Write-Host ""
Write-Host "PEM для RuStore (поле 4):" -ForegroundColor Green
Write-Host (Join-Path $root "android\app\upload_certificate.pem")
