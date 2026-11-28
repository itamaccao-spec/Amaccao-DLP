# Gỡ agent DLP. CHẠY BẰNG QUYỀN ADMINISTRATOR.
param([string]$InstallDir = "$env:ProgramFiles\AmaccaoDlp")
$ErrorActionPreference = 'SilentlyContinue'

foreach ($name in @('DlpWatchdog', 'DlpAgent')) {
  if (Get-Service $name -ErrorAction SilentlyContinue) {
    sc.exe stop $name | Out-Null
    sc.exe delete $name | Out-Null
  }
}
Start-Sleep -Seconds 1
Remove-Item $InstallDir -Recurse -Force
Write-Host "Đã gỡ agent."
