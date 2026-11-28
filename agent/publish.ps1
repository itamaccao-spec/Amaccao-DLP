# Đóng gói agent thành gói self-contained (không cần cài .NET trên máy nhân viên) rồi nén thành ZIP.
# Chạy: powershell -ExecutionPolicy Bypass -File agent\publish.ps1
param(
  [string]$Runtime = 'win-x64',
  [string]$OutDir = "$PSScriptRoot\publish"
)
$ErrorActionPreference = 'Stop'

if (Test-Path $OutDir) { Remove-Item $OutDir -Recurse -Force }
New-Item -ItemType Directory -Path $OutDir | Out-Null

foreach ($proj in @('DlpAgent', 'DlpWatchdog', 'DlpUserHelper')) {
  Write-Host "Publish $proj..."
  dotnet publish "$PSScriptRoot\$proj\$proj.csproj" -c Release -r $Runtime `
    --self-contained true -p:PublishSingleFile=true -o "$OutDir\$proj"
}

$zip = "$OutDir\DlpAgent.zip"
if (Test-Path $zip) { Remove-Item $zip -Force }
Compress-Archive -Path `
  "$OutDir\DlpAgent\*", "$OutDir\DlpWatchdog\*", "$OutDir\DlpUserHelper\*", `
  "$PSScriptRoot\install-agent.ps1", "$PSScriptRoot\uninstall-agent.ps1" `
  -DestinationPath $zip
Write-Host "Đã tạo $zip"
Write-Host "Ký số (EV code signing) gói này trước khi phát hành để AV không chặn:"
Write-Host "  signtool sign /fd SHA256 /a /tr http://timestamp.digicert.com /td SHA256 `"$zip`""
