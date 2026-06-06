param(
    [string]$EncryptionKey = "000098c50258c795733cbe19a41ecbc799e323b3fb41d019a62ba661d832c927c4016026d43030bdec8fd9aca082a48a21581e3255a976c27b81478d051c515b0eba3a2c"
)

$ErrorActionPreference = "Stop"

$root = Split-Path $PSScriptRoot -Parent
$javaBin = "C:\Program Files\Android\Android Studio\jbr\bin"
$keytool = Join-Path $javaBin "keytool.exe"
$java = Join-Path $javaBin "java.exe"

$signingDir = Join-Path $root "android\signing"
$keystore = Join-Path $root "android\app\rustore-release.keystore"
$pepkJar = Join-Path $signingDir "pepk.jar"
$pepkZip = Join-Path $signingDir "pepk_out.zip"
$uploadPem = Join-Path $root "android\app\upload_certificate.pem"
$propsFile = Join-Path $root "android\keystore.properties"

$storePass = "Ld92_RuStore_2026!Avto"
$keyPass = $storePass
$dname = "CN=LogDrive, OU=Mobile, O=radikblack, L=Moscow, ST=Moscow, C=RU"

New-Item -ItemType Directory -Force -Path $signingDir | Out-Null

if (-not (Test-Path $pepkJar)) {
    Invoke-WebRequest -Uri "https://www.gstatic.com/play-apps-publisher-rapid/signing-tool/prod/pepk.jar" -OutFile $pepkJar
}

function Invoke-Keytool([string[]]$KeytoolArgs) {
    & $keytool @KeytoolArgs
    if ($LASTEXITCODE -ne 0) { throw "keytool failed" }
}

if (-not (Test-Path $keystore)) {
    Write-Host "Creating keystore with sign + upload keys..."
    Invoke-Keytool @(
        "-genkeypair", "-v",
        "-keystore", $keystore,
        "-alias", "sign",
        "-keyalg", "RSA", "-keysize", "2048",
        "-validity", "36500",
        "-storepass", $storePass,
        "-keypass", $keyPass,
        "-dname", $dname
    )
    Invoke-Keytool @(
        "-genkeypair", "-v",
        "-keystore", $keystore,
        "-alias", "upload_key",
        "-keyalg", "RSA", "-keysize", "2048",
        "-validity", "36500",
        "-storepass", $storePass,
        "-keypass", $keyPass,
        "-dname", $dname
    )
} else {
    Write-Host "Keystore exists: $keystore"
}

@(
    "storePassword=$storePass",
    "keyPassword=$keyPass",
    "keyAlias=upload_key",
    "storeFile=rustore-release.keystore"
) | ForEach-Object { $_ } | Set-Content -Path $propsFile -Encoding ascii

Write-Host "Export upload_certificate.pem..."
Invoke-Keytool @(
    "-exportcert", "-rfc",
    "-alias", "upload",
    "-keystore", $keystore,
    "-storepass", $storePass,
    "-file", $uploadPem
)

Write-Host "Generate pepk_out.zip from sign key..."
if (Test-Path $pepkZip) { Remove-Item $pepkZip -Force }

$encPem = Join-Path $signingDir "encryption_public_key.pem"
if (Test-Path $encPem) {
    Write-Host "Mode: rsa-aes-encryption"
    & $java -jar $pepkJar `
        --keystore=$keystore `
        --alias=sign `
        --output=$pepkZip `
        --rsa-aes-encryption `
        --encryption-key-path=$encPem `
        --include-cert `
        --keystore-pass=$storePass `
        --key-pass=$keyPass
} else {
    Write-Host "Mode: encryptionkey hex"
    & $java -jar $pepkJar `
        --keystore=$keystore `
        --alias=sign `
        --output=$pepkZip `
        --encryptionkey=$EncryptionKey `
        --include-cert `
        --keystore-pass=$storePass `
        --key-pass=$keyPass
}

if ($LASTEXITCODE -ne 0) { throw "pepk.jar failed" }

Write-Host ""
Write-Host "RuStore field 3 ZIP: $pepkZip"
Write-Host "RuStore field 4 PEM: $uploadPem"
Write-Host "Rebuild AAB: npm run android:rustore-aab"
