# Loads env/production.env into the current PowerShell session.
param(
    [switch]$Quiet
)

$productionEnv = Join-Path (Split-Path $PSScriptRoot -Parent) "env\production.env"
if (-not (Test-Path $productionEnv)) {
    Write-Host "Missing env/production.env - run: npm run env:setup" -ForegroundColor Red
    exit 1
}

Get-Content $productionEnv | ForEach-Object {
    $line = $_.Trim()
    if (-not $line -or $line.StartsWith("#")) { return }
    $idx = $line.IndexOf("=")
    if ($idx -lt 1) { return }
    $name = $line.Substring(0, $idx).Trim()
    $value = $line.Substring($idx + 1).Trim()
    if (-not $name) { return }
    Set-Item -Path "Env:$name" -Value $value
    if (-not $Quiet) {
        $display = if ($name -like "*API_KEY*" -or $name -like "*SECRET*") { "***" } else { $value }
        Write-Host "  $name = $display"
    }
}
