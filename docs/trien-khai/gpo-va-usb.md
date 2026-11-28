# Triển khai agent DLP qua GPO + chặn USB theo serial

Tài liệu cho IT khi triển khai thật (bước 12). Giả định môi trường Active Directory.

## 1. Chuẩn bị gói

1. Chạy `agent\publish.ps1` → ra `publish\DlpAgent.zip` (self-contained, không cần cài .NET).
2. **Ký số gói bằng chứng chỉ EV code signing** (bắt buộc) để Windows SmartScreen và AV không chặn.
3. Chép `DlpAgent.zip` lên server DLP tại đường dẫn `AGENT_PACKAGE_PATH` để máy tự cập nhật.

## 2. Allowlist agent ở phần mềm diệt virus (QUAN TRỌNG)

Phần mềm trước (iMonitor) hay bị AV chặn vì chạy ngầm + can thiệp mạng. Agent này không bóc
HTTPS, nhưng vẫn nên khai báo ngoại lệ tập trung trên console AV của công ty:

- Thêm thư mục `C:\Program Files\AmaccaoDlp\` vào danh sách tin cậy.
- Thêm chữ ký số (publisher) của gói đã ký vào allowlist.
- Với Windows Defender: đẩy GPO `Exclusions > Path` tới `C:\Program Files\AmaccaoDlp\`.

## 3. Triển khai bằng GPO

**Cách A — Startup script (đơn giản):**

1. Chép thư mục giải nén + `install-agent.ps1` lên share đọc-được cho máy (ví dụ `\\dc\dlp$`).
2. Tạo GPO → *Computer Configuration > Policies > Windows Settings > Scripts > Startup*.
3. Thêm PowerShell script gọi:
   ```
   powershell -ExecutionPolicy Bypass -File \\dc\dlp$\install-agent.ps1 ^
     -SourceDir \\dc\dlp$ -ServerUrl http://dlp.cong-ty.local:4100 -EnrollSecret <secret>
   ```
4. Gán GPO cho OU chứa máy nhân viên. Máy chạy script khi khởi động (quyền SYSTEM = đủ để tạo service).

**Cách B — MSI:** đóng gói bằng WiX rồi *Software Installation* trong GPO. (Chưa làm trong repo này;
startup script đủ cho pilot.)

## 4. Chặn USB chắc theo serial (Device Installation Restrictions)

Agent phát hiện + chặn mềm USB, nhưng để **chặn chắc theo serial** (ngoại lệ cho USB được duyệt),
dùng GPO gốc của Windows:

*Computer Configuration > Administrative Templates > System > Device Installation > Device Installation Restrictions*

1. Bật **Prevent installation of devices not described by other policy settings**.
2. Bật **Allow installation of devices that match any of these device IDs** và thêm ID USB được duyệt
   (lấy Hardware ID / serial từ Device Manager hoặc cột serial trong sự kiện DLP).

Như vậy Windows chặn mọi USB lưu trữ trừ các serial được allowlist; agent lo phần phát hiện,
ghi sự kiện và chụp màn hình.

## 5. Kiểm tra sau cài

- `Get-Service DlpAgent, DlpWatchdog` → đều Running, Startup = Automatic.
- Trang web DLP → tab **Máy tính**: máy hiện 🟢 trong vòng 1 phút.
- Cắm USB lạ → tab **Sự kiện** có dòng `usb / Đã chặn` kèm ảnh.

## 6. Tự cập nhật

- Đặt phiên bản mới nhất: `PUT /api/v1/settings/agent-version { "version": "1.1.0" }` (cần đăng nhập quản trị).
- Heartbeat trả `latestAgentVersion`; agent tải `DlpAgent.zip` về `%ProgramData%\AmaccaoDlp\update\`.
- Trình cài/watchdog thay thế file rồi khởi động lại service (bước hoàn thiện sau pilot).
