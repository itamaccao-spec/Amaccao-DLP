# Cài máy chủ DLP (máy admin)

Máy chủ gồm **web quản trị + API** chạy trong **một tiến trình Node**, dùng **PostgreSQL**.

## Yêu cầu
- Windows Server (hoặc máy để làm server), hoặc Linux.
- **Node.js 20+**, **PostgreSQL 16+**.
- Mạng nội bộ: máy trạm (agent) truy cập được tới cổng API của máy chủ.

## Các bước

1. **Cài PostgreSQL**, tạo database + user:
   ```sql
   CREATE ROLE amaccao LOGIN PASSWORD 'ĐẶT_MẬT_KHẨU_MẠNH';
   CREATE DATABASE amaccao OWNER amaccao;
   ```

2. **Lấy mã nguồn** (clone từ GitHub nội bộ):
   ```
   git clone https://github.com/itamaccao-spec/Amaccao-DLP.git
   cd Amaccao-DLP
   ```

3. **Cấu hình**: `copy .env.example .env` rồi sửa `.env`:
   - `DATABASE_URL` trỏ đúng Postgres.
   - Đổi `AGENT_ENROLL_SECRET`, `AUTH_SECRET`, `ADMIN_PASSWORD` thành chuỗi ngẫu nhiên.
   - Đặt `REQUIRE_ADMIN=true` (bắt buộc đăng nhập).
   - `API_PORT` (mặc định 4100) — mở firewall cổng này cho mạng nội bộ.

4. **Cài + build + migrate** (một lệnh):
   ```
   powershell -ExecutionPolicy Bypass -File deploy\install-server.ps1
   ```
   (hoặc thủ công: `npm ci` → `npm run build` → `npm run db:migrate`)

5. **Chạy**: `npm start` → mở `http://<ip-máy-chủ>:4100` để vào web quản trị.
   - Đăng nhập bằng `ADMIN_USER`/`ADMIN_PASSWORD` trong `.env`.

6. **Đưa gói agent lên máy chủ** để máy trạm tự cập nhật: chép `DlpAgent.zip`
   (tạo bằng `agent\publish.ps1`) vào đường dẫn `AGENT_PACKAGE_PATH` (mặc định `data\agent\DlpAgent.zip`).

## Chạy nền như dịch vụ Windows (NSSM)

`npm start` chạy ở tiền cảnh. Để chạy nền + tự khởi động, dùng [NSSM](https://nssm.cc):
```
nssm install AmaccaoDlpServer "C:\Program Files\nodejs\node.exe" "apps\api\dist\server.js"
nssm set AmaccaoDlpServer AppDirectory  C:\đường-dẫn\Amaccao-DLP
nssm set AmaccaoDlpServer AppEnvironmentExtra NODE_ENV=production
nssm start AmaccaoDlpServer
```

## Khuyến nghị production
- Đặt **HTTPS** trước API (reverse proxy: Caddy/Nginx/IIS) — dữ liệu giám sát nhạy cảm.
- Chỉ mở trong **mạng nội bộ**, không public ra Internet.
- **Mã hoá ổ đĩa** chứa `data/` (ảnh màn hình, backup).
- Sao lưu định kỳ Postgres + thư mục `data/`.

## Cập nhật phiên bản
```
git pull
powershell -ExecutionPolicy Bypass -File deploy\install-server.ps1
```
rồi khởi động lại dịch vụ (`nssm restart AmaccaoDlpServer`).
