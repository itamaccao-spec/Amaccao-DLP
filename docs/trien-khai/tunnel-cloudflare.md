# Máy ở xa (khác mạng) — Cloudflare Tunnel, KHÔNG mở port

## Vì sao làm được mà không mở port

- **Agent chỉ gọi RA ngoài** (enroll, heartbeat, gửi sự kiện, poll lệnh, xem màn hình). Server không
  bao giờ gọi ngược vào máy trạm → **máy nhân viên/router nhà không cần mở port nào** (giống iMonitor).
- Chỉ cần **máy chủ DLP có địa chỉ công khai**. iMonitor dùng cloud của họ; mình tự host thì dùng
  **Cloudflare Tunnel**: `cloudflared` **tự dial RA** Cloudflare, tạo tên miền HTTPS công khai trỏ về
  server nội bộ — **không mở port inbound nào trên firewall công ty**.

```
Máy trạm ở xa ──HTTPS──> Cloudflare ──(tunnel outbound)── cloudflared ── http://localhost:4100 (server DLP)
```

## Thử nhanh (không cần tên miền)

Trên máy chủ DLP (đã `npm start`, cổng 4100):
```
cloudflared tunnel --url http://localhost:4100
```
Cloudflare in ra một URL tạm dạng `https://<ngẫu-nhiên>.trycloudflare.com`. Dùng URL này làm `ServerUrl`
để test cài agent ở máy bất kỳ ngoài Internet. (URL tạm, tắt lệnh là mất — chỉ để thử.)

## Production (tên miền cố định, chạy nền)

Cần một **tên miền quản lý trên Cloudflare** (gói free là đủ).

1. Cài `cloudflared` trên máy chủ (https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/install-and-setup/).
2. Đăng nhập + tạo tunnel:
   ```
   cloudflared tunnel login
   cloudflared tunnel create amaccao-dlp
   cloudflared tunnel route dns amaccao-dlp dlp.amaccao.vn
   ```
3. File cấu hình `config.yml`:
   ```yaml
   tunnel: amaccao-dlp
   credentials-file: C:\Users\<user>\.cloudflared\<tunnel-id>.json
   ingress:
     - hostname: dlp.amaccao.vn
       service: http://localhost:4100
     - service: http_status:404
   ```
4. Chạy nền như dịch vụ Windows:
   ```
   cloudflared service install
   ```
   Giờ `https://dlp.amaccao.vn` → server DLP, HTTPS tự động, không mở port.

## Cài agent cho máy ở xa

1. Đảm bảo gói agent đã nằm trên máy chủ: chạy `agent\publish.ps1`, chép `DlpAgent.zip` vào
   `AGENT_PACKAGE_PATH` (mặc định `data\agent\DlpAgent.zip`).
2. Trên máy ở xa, PowerShell **quyền Admin**, một lệnh:
   ```powershell
   powershell -ExecutionPolicy Bypass -File bootstrap-install.ps1 `
     -ServerUrl https://dlp.amaccao.vn -EnrollSecret <AGENT_ENROLL_SECRET>
   ```
   Script tự tải gói từ `https://dlp.amaccao.vn/download/agent?key=<secret>`, giải nén, cài dịch vụ.
   (Lấy `bootstrap-install.ps1` từ repo hoặc gửi kèm — nó nằm trong thư mục `agent\`.)
3. Máy hiện 🟢 trong console trong ~1 phút.

## Bảo mật khi mở ra Internet

- **Đổi `AGENT_ENROLL_SECRET`** thành chuỗi ngẫu nhiên dài — nó vừa chặn đăng ký bừa, vừa là khoá tải gói.
- Bật `REQUIRE_ADMIN=true` để console quản trị cần đăng nhập.
- Nên bật **Cloudflare Access/WAF** trước đường `/api/v1/*` quản trị và `/download` để thêm lớp xác thực.
- Cân nhắc giới hạn quốc gia/mạng trên Cloudflare. Dữ liệu giám sát rất nhạy cảm.
