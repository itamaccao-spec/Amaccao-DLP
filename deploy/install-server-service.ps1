# Cài MÁY CHỦ DLP chạy nền + tự khởi động cùng Windows (dùng Scheduled Task, không cần NSSM).
# CHẠY BẰNG POWERSHELL QUYỀN ADMINISTRATOR, trong thư mục repo đã build (npm run build).
#   powershell -ExecutionPolicy Bypass -File deploy\install-server-service.ps1
$ErrorActionPreference = 'Stop'

if (-not ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole(
    [Security.Principal.WindowsBuiltinRole]::Administrator)) {
  Write-Error 'Phải chạy bằng PowerShell QUYỀN ADMINISTRATOR.'
  exit 1
}

$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$node = (Get-Command node -ErrorAction Stop).Source
$dist = Join-Path $root 'apps\api\dist\server.js'
if (-not (Test-Path $dist)) { Write-Error "Chưa build: không thấy $dist. Chạy 'npm run build' trước."; exit 1 }
if (-not (Test-Path (Join-Path $root '.env'))) { Write-Error 'Thiếu .env ở thư mục gốc.'; exit 1 }

$taskName = 'AmaccaoDlpServer'

# Giải phóng cổng 4100 (nếu đang có tiến trình khác giữ)
Get-NetTCPConnection -LocalPort 4100 -State Listen -ErrorAction SilentlyContinue |
  Select-Object -ExpandProperty OwningProcess -Unique |
  ForEach-Object { Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue }

$action = New-ScheduledTaskAction -Execute $node `
  -Argument '--env-file-if-exists=.env apps\api\dist\server.js' -WorkingDirectory $root
$trigger = New-ScheduledTaskTrigger -AtStartup
$principal = New-ScheduledTaskPrincipal -UserId 'SYSTEM' -LogonType ServiceAccount -RunLevel Highest
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries `
  -RestartCount 999 -RestartInterval (New-TimeSpan -Minutes 1) -ExecutionTimeLimit (New-TimeSpan -Seconds 0)

Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger `
  -Principal $principal -Settings $settings -Force | Out-Null
Start-ScheduledTask -TaskName $taskName

Start-Sleep -Seconds 4
try {
  $h = Invoke-RestMethod 'http://localhost:4100/api/v1/health' -TimeoutSec 8
  Write-Host "XONG. Máy chủ chạy nền (task $taskName), health=$($h.data.status)." -ForegroundColor Green
} catch {
  Write-Warning "Đã tạo task nhưng chưa thấy health — xem log ở data\ hoặc chạy 'Start-ScheduledTask -TaskName $taskName'."
}
Write-Host "Gỡ sau này:  Unregister-ScheduledTask -TaskName $taskName -Confirm:`$false"
