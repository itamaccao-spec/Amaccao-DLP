# Cài agent cho máy Ở XA (một lệnh): tải gói từ máy chủ công khai rồi cài.
# CHẠY BẰNG QUYỀN ADMINISTRATOR.
#   powershell -ExecutionPolicy Bypass -File bootstrap-install.ps1 `
#     -ServerUrl https://dlp.amaccao.vn -EnrollSecret <secret>
param(
  [Parameter(Mandatory = $true)][string]$ServerUrl,     # vd https://dlp.amaccao.vn
  [Parameter(Mandatory = $true)][string]$EnrollSecret,
  [string]$InstallDir = "$env:ProgramFiles\AmaccaoDlp"
)
$ErrorActionPreference = 'Stop'
$ServerUrl = $ServerUrl.TrimEnd('/')
$tmp = Join-Path $env:TEMP "dlp-agent-setup"
if (Test-Path $tmp) { Remove-Item $tmp -Recurse -Force }
New-Item -ItemType Directory -Path $tmp | Out-Null

$zip = Join-Path $tmp 'DlpAgent.zip'
Write-Host "Tải agent từ $ServerUrl ..." -ForegroundColor Cyan
Invoke-WebRequest "$ServerUrl/download/agent?key=$EnrollSecret" -OutFile $zip -UseBasicParsing

Write-Host 'Giải nén...' -ForegroundColor Cyan
Expand-Archive $zip -DestinationPath $tmp -Force

Write-Host 'Cài đặt (dịch vụ Windows)...' -ForegroundColor Cyan
& "$tmp\install-agent.ps1" -SourceDir $tmp -ServerUrl $ServerUrl -EnrollSecret $EnrollSecret -InstallDir $InstallDir

Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
Write-Host 'Xong. Máy sẽ hiện trong console DLP trong ~1 phút.' -ForegroundColor Green
