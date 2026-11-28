# Cài/cập nhật MÁY CHỦ DLP (web quản trị + API) trên máy admin.
# Chạy trong thư mục repo đã clone. Yêu cầu: Node 20+, PostgreSQL 16+ đã chạy.
#   powershell -ExecutionPolicy Bypass -File deploy\install-server.ps1
param([switch]$SkipInstall)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
Set-Location $root

Write-Host '== 1. Kiểm tra Node ==' -ForegroundColor Cyan
node -v; npm -v

if (-not (Test-Path "$root\.env")) {
  Copy-Item "$root\.env.example" "$root\.env"
  Write-Warning "Đã tạo .env từ mẫu — SỬA .env (DATABASE_URL, đổi AGENT_ENROLL_SECRET/AUTH_SECRET/mật khẩu, REQUIRE_ADMIN=true) rồi chạy lại."
  exit 1
}

if (-not $SkipInstall) {
  Write-Host '== 2. Cài thư viện ==' -ForegroundColor Cyan
  npm ci
}

Write-Host '== 3. Build web + API ==' -ForegroundColor Cyan
npm run build

Write-Host '== 4. Chạy migration cơ sở dữ liệu ==' -ForegroundColor Cyan
npm run db:migrate

Write-Host ''
Write-Host 'XONG. Chạy máy chủ:  npm start' -ForegroundColor Green
Write-Host 'Chạy nền như dịch vụ Windows: xem docs\trien-khai\may-chu.md (phần NSSM).'
