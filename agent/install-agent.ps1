# Cài agent DLP + watchdog thành Windows Service. CHẠY BẰNG QUYỀN ADMINISTRATOR.
# Dùng khi triển khai thủ công hoặc qua GPO startup script.
param(
  [string]$InstallDir = "$env:ProgramFiles\AmaccaoDlp",
  [Parameter(Mandatory = $true)][string]$ServerUrl,
  [Parameter(Mandatory = $true)][string]$EnrollSecret,
  [string]$SourceDir = $PSScriptRoot
)
$ErrorActionPreference = 'Stop'

# 1) Chép file vào thư mục cài
New-Item -ItemType Directory -Path $InstallDir -Force | Out-Null
Copy-Item "$SourceDir\*" $InstallDir -Recurse -Force

# 2) Ghi cấu hình (server + enroll secret). Secret chỉ dùng lúc đăng ký lần đầu.
$appsettings = @{ Agent = @{ ServerUrl = $ServerUrl; EnrollSecret = $EnrollSecret; HeartbeatSeconds = 60 } }
$appsettings | ConvertTo-Json -Depth 5 | Set-Content "$InstallDir\appsettings.json" -Encoding utf8

# 3) Tạo service (xoá cũ nếu có) và đặt tự khởi động
foreach ($svc in @(
    @{ Name = 'DlpAgent'; Exe = 'DlpAgent.exe' },
    @{ Name = 'DlpWatchdog'; Exe = 'DlpWatchdog.exe' }
  )) {
  if (Get-Service $svc.Name -ErrorAction SilentlyContinue) {
    sc.exe stop $svc.Name | Out-Null
    sc.exe delete $svc.Name | Out-Null
    Start-Sleep -Seconds 1
  }
  sc.exe create $svc.Name binPath= "`"$InstallDir\$($svc.Exe)`"" start= auto | Out-Null
  sc.exe failure $svc.Name reset= 60 actions= restart/5000/restart/5000/restart/5000 | Out-Null
}

Start-Service DlpAgent
Start-Service DlpWatchdog
Write-Host "Đã cài và chạy DlpAgent + DlpWatchdog."
