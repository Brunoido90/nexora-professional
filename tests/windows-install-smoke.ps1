$ErrorActionPreference = 'Stop'
$setup = @(Get-ChildItem -Path 'dist' -Filter 'Nexora-Professional-*-Windows-x64.exe' -File)
if ($setup.Count -ne 1) { throw "Expected one Windows x64 installer, found $($setup.Count)" }
$installDir = Join-Path $env:RUNNER_TEMP 'NexoraSmokeInstall'
$smokeDir = Join-Path $env:RUNNER_TEMP 'NexoraSmokeOutput'
New-Item -ItemType Directory -Force -Path $smokeDir | Out-Null
Write-Host "Testing the generated NSIS installer on a disposable Windows runner"
$install = Start-Process -FilePath $setup[0].FullName -ArgumentList @('/S', "/D=$installDir") -Wait -PassThru
if ($install.ExitCode -ne 0) { throw "Installation failed: exit code $($install.ExitCode)" }
$exe = Join-Path $installDir 'Nexora Professional.exe'
if (!(Test-Path -LiteralPath $exe)) { throw "Installed application was not found at $exe" }
$env:CI = 'true'
$env:NEXORA_CI_SMOKE_DIRECTORY = $smokeDir
$app = Start-Process -FilePath $exe -ArgumentList '--nexora-ci-smoke' -PassThru
try {
  if (!$app.WaitForExit(120000)) {
    Stop-Process -Id $app.Id -Force -ErrorAction SilentlyContinue
    throw 'Installed Nexora did not finish its smoke test within 120 seconds.'
  }
  $report = Join-Path $smokeDir 'smoke-result.json'
  if (!(Test-Path -LiteralPath $report)) { throw "No smoke result produced; exit code $($app.ExitCode)" }
  Get-Content -LiteralPath $report
  $result = Get-Content -LiteralPath $report -Raw | ConvertFrom-Json
  if ($app.ExitCode -ne 0 -or !$result.ok) { throw "Installed-browser smoke test failed: $($result.error)" }
  Write-Host "Installer and actual browser smoke test passed."
} finally {
  New-Item -ItemType Directory -Force -Path 'dist/smoke' | Out-Null
  foreach ($name in @('smoke-result.json', 'dashboard.png')) {
    $file = Join-Path $smokeDir $name
    if (Test-Path -LiteralPath $file) { Copy-Item -LiteralPath $file -Destination 'dist/smoke' -Force }
  }
}
