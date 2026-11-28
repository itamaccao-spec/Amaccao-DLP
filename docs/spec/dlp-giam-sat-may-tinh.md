# Spec: Hệ thống DLP giám sát và chặn rò rỉ dữ liệu trên máy nhân viên

- Người viết: Anh (chủ dự án) + Claude
- Ngày: 2026-11-28
- Trạng thái: Nháp

## 1. Mục tiêu

Ngăn dữ liệu công ty bị đưa ra ngoài qua máy tính của khoảng 500 nhân viên: USB, upload web, mạng xã hội, email, in ấn. Khi có vi phạm thì **chặn ngay**, chụp màn hình làm bằng chứng và báo cho team IT. Mỗi tháng gửi báo cáo tuân thủ cho trưởng phòng.

## 2. Phạm vi

### Có làm

| # | Kênh | Hành vi của hệ thống |
|---|------|----------------------|
| 1 | USB / ổ cứng ngoài | Chặn mọi thiết bị lưu trữ ngoài, trừ USB có serial nằm trong danh sách cho phép |
| 2 | Truy cập web | **Mặc định cấm ra Internet, chỉ cho phép danh sách domain nội bộ + nghiệp vụ.** Chặn theo đích đến (domain), **không bóc nội dung HTTPS** (xem mục 5 và quyết định về AV). Site ngoài allowlist không vào được → không upload đi đâu được |
| 3 | Mạng xã hội / lưu trữ đám mây | Chặn hẳn Zalo, Facebook/Messenger, Telegram, Drive, Dropbox… cả bản web (ngoài allowlist) lẫn app desktop (tắt process). Lưu ý: không tách được "xem được nhưng cấm upload" — là chặn cả trang hoặc cho cả trang |
| 3b | Đồng bộ đám mây | Cấm đồng bộ Google Drive, OneDrive, Dropbox trên máy: tắt tiến trình đồng bộ + chặn endpoint đồng bộ (ngoài allowlist). **OneDrive tắt bằng GPO** "Prevent the usage of OneDrive for file storage", không kill process thô vì gắn với Explorer |
| 4 | Email | Outlook/mail hosting (SMTP): relay cục bộ chặn email có file đính kèm thuộc định dạng cấm, **kể cả gửi nội bộ**. Gmail web: file đính kèm chỉ chặn được bằng cách để `mail.google.com` ngoài allowlist, **không soi được từng file** |
| 5 | In ấn | Chỉ cho in ra máy in của công ty, ghi log ai in file gì, bao nhiêu trang. Chặn máy in ảo (Print to PDF, XPS, OneNote) và máy in lạ |
| 6 | Phần mềm | Chặn chạy phần mềm trong danh sách cấm. Ghi nhận khi antivirus bị tắt |
| 7 | Chống can thiệp | Phát hiện agent bị tắt hoặc mất liên lạc, báo IT |
| 8 | Bằng chứng | Chụp màn hình **chỉ khi có vi phạm**, giữ 90 ngày |
| 9 | Ngoại lệ | IT cấp ngoại lệ theo nhóm AD, theo máy hoặc theo serial USB, có hạn dùng và ghi log người cấp |
| 10 | Công tắc khẩn cấp | Một nút trên web chuyển toàn công ty (hoặc một nhóm) sang chế độ "chỉ ghi log, không chặn" trong vòng 1 phút |
| 11 | Báo cáo | Email tổng hợp vi phạm hằng tháng gửi trưởng phòng. Báo cáo không kèm ảnh |

**Định dạng cấm** (mặc định, sửa được trên web): `doc, docx, xls, xlsx, ppt, pptx, pdf, xml, csv, txt, zip, rar, 7z`. Agent nhận diện bằng cả **đuôi file lẫn nội dung** (magic bytes), nên đổi đuôi file vẫn bị bắt.

> Hệ quả cần chấp nhận: nhân viên sẽ không gửi được tài liệu cho nhau qua email hay Drive. Kênh chia sẻ file nội bộ duy nhất là **server file nội bộ**, cấu hình là domain/IP được phép trong chính sách.

### Không làm (để sau hoặc không bao giờ)

- Keylogger, ghi lại phím gõ: không làm.
- Chụp màn hình định kỳ: không làm, chỉ chụp khi vi phạm.
- Lưu nội dung file vi phạm: không lưu, chỉ lưu tên, đuôi, kích thước, hash.
- Máy macOS/Linux, điện thoại: không hỗ trợ.
- Trưởng phòng hay nhân viên đăng nhập web: không có ở bản này.
- Kernel driver: không viết (lý do ở mục 8).

## 3. Người dùng và quyền

| Vai trò | Được làm gì |
|---------|-------------|
| Quản trị DLP (2–5 người IT, nhóm AD `DLP-Admins`) | Xem tất cả sự kiện và ảnh màn hình, sửa chính sách, cấp ngoại lệ, bật công tắc khẩn cấp, xem danh sách máy |
| Trưởng phòng | Không đăng nhập. Nhận email báo cáo hằng tháng về phòng mình |
| Nhân viên | Không đăng nhập. Thấy thông báo tiếng Việt trên màn hình khi bị chặn |

Mọi thao tác của quản trị (sửa chính sách, cấp ngoại lệ, **mở xem ảnh màn hình**) đều ghi vào nhật ký kiểm toán.

## 4. Kiến trúc

```
┌─────────── Máy nhân viên (Windows 10/11, join AD, user không có admin) ───────────┐
│  DlpAgent (Windows Service, SYSTEM)                                               │
│   ├─ Policy engine: tải chính sách từ server, lưu cache mã hoá, mất mạng vẫn chặn │
│   ├─ USB guard: Device Installation Restrictions + allow theo serial              │
│   ├─ App guard: theo dõi process mới (ETW/WMI) → kill nếu nằm trong danh sách cấm │
│   ├─ Print guard: theo dõi spooler → huỷ job in ra máy in không được phép, ghi log│
│   ├─ Web filter: chặn theo DOMAIN (allowlist), KHÔNG bóc HTTPS → tránh đụng AV   │
│   ├─ SMTP relay (127.0.0.1:587): soi email Outlook, chặn nếu có file cấm          │
│   ├─ Health: heartbeat 1 phút/lần, kiểm tra antivirus (Security Center)           │
│   └─ Hàng đợi sự kiện + ảnh: lưu ổ đĩa khi mất mạng, gửi lại sau                   │
│  DlpUserHelper (chạy trong phiên user): chụp màn hình, hiện thông báo             │
│  DlpWatchdog (service thứ 2): bật lại agent nếu bị dừng                           │
└───────────────────────────────────────────────┬───────────────────────────────────┘
                                                 │ HTTPS (CA nội bộ) + khoá riêng mỗi máy
┌──────────────────── Server nội bộ ─────────────▼──────────────────────────────────┐
│  apps/api  (Node/Express/PostgreSQL – repo này)                                   │
│   ├─ /api/v1/agent/*  : đăng ký máy, heartbeat, tải chính sách, gửi sự kiện, ảnh  │
│   ├─ /api/v1/*        : API cho web quản trị (đăng nhập bằng AD/LDAP)             │
│   ├─ Job định kỳ      : xoá ảnh > 90 ngày, sự kiện > 12 tháng, gửi báo cáo tháng  │
│   └─ Ảnh màn hình lưu trên ổ đĩa server, DB chỉ giữ đường dẫn                      │
│  apps/web  (React) : trang quản trị cho IT                                        │
└───────────────────────────────────────────────────────────────────────────────────┘
Cấu hình đẩy qua GPO: cài MSI agent, Windows Firewall mặc định chặn ra Internet và
chỉ mở theo allowlist domain do agent quản lý, Outlook SMTP → localhost:587.
Web do AV của công ty soi nội dung; agent không cài CA MITM, không làm proxy HTTPS.
```

### Cách chặn từng kênh

- **USB**: agent ghi policy "Device Installation Restrictions" (chặn lớp thiết bị lưu trữ, cho phép theo instance ID/serial). Khi chính sách đổi thì gỡ và kết nối lại thiết bị đang cắm. Không cần driver.
- **Web** (không bóc HTTPS, để tránh đụng web-scanning của AV): mô hình **mặc định cấm, allowlist domain**.
  - Agent quản lý rule Windows Firewall + lọc DNS: chỉ cho ra các domain/IP trong allowlist (server nội bộ, hệ thống nghiệp vụ, các dịch vụ công ty cho phép). Mọi domain khác bị chặn.
  - Không soi nội dung → không chặn được theo *từng file* trên một site đã cho phép. Muốn cấm một dịch vụ (Drive, Dropbox, mạng xã hội) thì để domain đó **ngoài** allowlist.
  - Việc soi nội dung HTTPS (phát hiện file cấm đang upload) do **AV/web-gateway của công ty** đảm nhận, không phải agent.
  - Hệ quả: allowlist phải được dựng công phu trong giai đoạn thử, nếu không sẽ chặn nhầm dịch vụ nghiệp vụ (xem mục 9 và 11).
- **App desktop** (Zalo, Telegram, Dropbox, trình duyệt khác Chrome/Edge…): kill ngay khi khởi chạy. Nhận diện theo tên file, publisher và hash.
- **Đồng bộ đám mây**: `GoogleDriveFS.exe`, `Dropbox.exe` → kill process + chặn endpoint đồng bộ (`*.dropbox.com`, `clients*.google.com`…) ngoài allowlist. **OneDrive**: không kill, tắt bằng GPO "Prevent the usage of OneDrive for file storage" (nó gắn với Explorer, kill thô làm Explorer lỗi).
- **Outlook / mail hosting**: GPO trỏ SMTP của Outlook về `localhost:587`. Relay chuyển tiếp lệnh AUTH lên server mail hosting (**không lưu và không ghi log mật khẩu**), đọc MIME, gặp file cấm thì trả lỗi `550` kèm thông báo tiếng Việt, không thì chuyển tiếp qua TLS. Firewall chặn Outlook gửi thẳng ra ngoài.
- **Gmail web**: không bóc HTTPS nên không chặn được theo từng file đính kèm. Chỉ chặn được toàn bộ `mail.google.com` bằng cách để nó ngoài allowlist. Nếu công ty vẫn dùng Gmail để làm việc thì rò rỉ qua đính kèm Gmail web do AV/web-gateway lo, không phải agent. **Đây là lỗ hổng cần cân nhắc** (xem mục 11).
- **In**: theo dõi job in. Máy in không có trong danh sách cho phép thì huỷ job. Máy in hợp lệ thì ghi log tên file, số trang, máy in.
- **Antivirus**: đọc trạng thái Windows Security Center, gửi sự kiện khi AV bị tắt hoặc hết hạn.

Mỗi lần chặn, agent làm 3 việc: (1) hiện thông báo cho nhân viên, (2) chụp màn hình, (3) gửi sự kiện kèm ảnh lên server.

## 5. Quyết định kỹ thuật (em tự chọn, theo C20)

| Quyết định | Chọn | Lý do |
|------------|------|-------|
| Ngôn ngữ agent | **C# .NET 8**, xuất bản self-contained, đóng gói MSI | Gọi Windows API (WMI, ETW, registry, spooler, Security Center, Firewall) dễ nhất. AI viết C# tốt |
| Kernel driver | **Không dùng** | Driver lỗi là màn hình xanh trên 500 máy. Cần chứng chỉ EV và Microsoft ký. Mọi kênh đều chặn được ở user-mode nhờ user không có admin, kết hợp GPO và firewall |
| Soi web HTTPS | **Không làm trên agent** | Agent và AV cùng bóc HTTPS sẽ đánh nhau (hai MITM trên một máy). Chọn để **AV/web-gateway công ty soi nội dung**, agent chỉ chặn theo domain (allowlist) + app. Đổi lại: agent không chặn được theo từng file trên web |
| Ký số agent | **EV code signing**, ký cả exe/dll/MSI; IT allowlist theo publisher trên Defender/Kaspersky/Avast-AVG | Tránh bị chính AV công ty chặn (bài học iMonitor). Xem mục 9 |
| Server + web | Stack của repo này | Đã có sẵn khuôn, test và quy tắc. 500 máy × heartbeat mỗi phút ≈ 8 request/giây, Node xử lý thoải mái |
| Lưu ảnh | Ổ đĩa server nội bộ | Ước tính: ảnh JPEG ~200 KB, giả sử 2.000 vi phạm/tháng ≈ 0,4 GB/tháng |
| Định danh agent | Token đăng ký dùng một lần khi cài, sau đó mỗi máy một khoá riêng | Máy lạ không gửi dữ liệu giả lên được, và thu hồi được từng máy |
| Cập nhật agent | Agent tự tải bản mới từ server, **chỉ cài khi chữ ký Authenticode hợp lệ** | Không phải đi cài lại 500 máy, và chặn được bản cập nhật giả mạo |

## 6. Dữ liệu (bảng chính trong `apps/api/src/db/schema.ts`)

- `devices`: id, hostname, ad_computer, last_user, os_version, agent_version, ip, key_hash, status (`active`/`revoked`), last_seen_at, enrolled_at
- `policies`: id, version, content (JSON: định dạng cấm, domain cấm/cho phép, app cấm, máy in cho phép, chế độ `block`/`log_only`), created_by, created_at. Chỉ thêm bản mới, không sửa bản cũ
- `exceptions`: id, scope_type (`ad_group`/`device`/`usb_serial`/`user`), scope_value, channel (`usb`/`upload`/`email`/`print`/`app`), reason, expires_at, created_by, created_at, revoked_at
- `events`: id, device_id, username, occurred_at, channel, action (`blocked`/`logged`), rule, detail (JSON: tên file, đuôi, kích thước, sha256, domain, máy in, số trang, người nhận email), screenshot_id
- `screenshots`: id, event_id, file_path, size, taken_at
- `audit_logs`: id, admin_username, action, target, detail, created_at
- `settings`: key/value. Gồm công tắc khẩn cấp (`global_mode`, chế độ theo nhóm) và cấu hình gửi email báo cáo

Lưu giữ: ảnh 90 ngày, sự kiện 12 tháng (chờ pháp chế xác nhận), audit log 3 năm.

## 7. API

### Cho agent (xác thực bằng khoá của từng máy)

| Method | URL | Mô tả |
|--------|-----|-------|
| POST | /api/v1/agent/enroll | Đăng ký máy bằng token cài đặt, nhận khoá riêng |
| POST | /api/v1/agent/heartbeat | Báo còn sống. Response trả về phiên bản chính sách mới nhất, chế độ khẩn cấp, bản agent mới nhất |
| GET | /api/v1/agent/policy | Tải chính sách đã gộp ngoại lệ áp dụng cho máy/user này |
| POST | /api/v1/agent/events | Gửi một lô sự kiện |
| POST | /api/v1/agent/screenshots | Upload ảnh vi phạm |
| GET | /api/v1/agent/update | Tải gói cập nhật đã ký |

### Cho web quản trị (đăng nhập AD, phải thuộc `DLP-Admins`)

| Method | URL | Mô tả |
|--------|-----|-------|
| POST | /api/v1/auth/login | Đăng nhập LDAP |
| GET | /api/v1/dashboard | Số liệu tổng quan |
| GET | /api/v1/events | Lọc theo thời gian, kênh, phòng, user, máy |
| GET | /api/v1/screenshots/:id | Xem ảnh (ghi audit log) |
| GET | /api/v1/devices | Danh sách máy, online/offline, phiên bản |
| POST | /api/v1/devices/:id/revoke | Thu hồi máy |
| GET/POST | /api/v1/policies | Xem lịch sử / tạo bản chính sách mới |
| GET/POST/DELETE | /api/v1/exceptions | Quản lý ngoại lệ |
| PUT | /api/v1/settings/mode | Công tắc khẩn cấp: `block` ↔ `log_only` (toàn công ty hoặc theo nhóm) |
| GET | /api/v1/audit-logs | Nhật ký thao tác của quản trị |
| POST | /api/v1/enrollment-tokens | Tạo token cài đặt agent |

## 8. Giao diện web quản trị

1. **Tổng quan**: số vi phạm hôm nay/tuần, biểu đồ theo kênh, top phòng/user, số máy offline, AV bị tắt. Trạng thái công tắc khẩn cấp hiển thị nổi bật.
2. **Sự kiện**: bảng có lọc. Bấm vào một dòng xem chi tiết và ảnh.
3. **Máy tính**: danh sách 500 máy, lần cuối online, phiên bản agent, nút thu hồi.
4. **Chính sách**: sửa danh sách định dạng, domain, app, máy in. Xem lịch sử phiên bản và so sánh hai bản.
5. **Ngoại lệ**: thêm/xoá, có hạn dùng.
6. **Nhật ký kiểm toán**.

## 9. Rủi ro và cách giảm

| Rủi ro | Mức | Cách giảm |
|--------|-----|-----------|
| Agent chặn nhầm làm cả công ty ngừng việc | Cao | Công tắc khẩn cấp; thử 2 tuần trên máy IT + 1 phòng; mặc định khi agent lỗi là **cho qua và báo IT**, không chặn bừa |
| Firewall chỉ cho agent ra mạng → Windows Update, antivirus, phần mềm nghiệp vụ mất mạng | Cao | Lập danh sách allowlist process/domain ngay trong giai đoạn thử, cho phép theo từng process |
| Chính agent bị AV công ty (Kaspersky, Avast/AVG, Defender) chặn — như iMonitor trước đây | Cao | **Ký EV code signing** + IT allowlist theo publisher trên console AV tập trung + nộp false-positive cho từng hãng. Không dùng packer/obfuscator, cài vào `Program Files`, service đặt tên rõ ràng |
| Agent và AV cùng bóc HTTPS → đụng nhau, vỡ chuỗi chứng chỉ | Cao | **Đã chốt: agent KHÔNG bóc HTTPS.** Soi nội dung web do AV/web-gateway công ty lo. Agent chỉ chặn domain + app |
| Không soi nội dung → lọt file cấm upload lên site nằm trong allowlist (vd Gmail web) | Trung bình–Cao | AV/web-gateway chặn theo nội dung; allowlist càng hẹp càng ít lọt; cân nhắc để Gmail web ngoài allowlist (mục 11) |
| Relay SMTP giữ mật khẩu email khi chuyển tiếp AUTH | Trung bình | Chỉ chuyển tiếp trong bộ nhớ, không ghi log, không lưu ổ đĩa; có test kiểm tra |
| Người cố tình: chụp ảnh màn hình bằng điện thoại, gõ lại nội dung | Chấp nhận | DLP chỉ chặn được kênh kỹ thuật, phần còn lại là việc của nội quy |
| Pháp lý (Nghị định 13/2023) | Cao | **Điều kiện bắt buộc trước khi triển khai**: văn bản thông báo giám sát, nhân viên ký xác nhận; pháp chế duyệt thời hạn lưu trữ và việc chụp màn hình |
| Server DLP bị xâm nhập thì lộ ảnh màn hình của cả công ty | Cao | Chỉ mở trong mạng nội bộ, HTTPS, đăng nhập AD, ghi audit log khi xem ảnh, mã hoá ổ chứa ảnh |
| Một người + AI viết agent hệ thống | Cao | Làm từng bước nhỏ có test; agent thử trên máy ảo trước, rồi mới đến máy thật |

## 10. Thứ tự xây dựng

Triển khai một lần khi xong hết (theo C12), nhưng **xây dựng** vẫn đi từng bước, mỗi bước chạy được trên máy ảo:

1. Server: bảng `devices`, enroll, heartbeat + web danh sách máy
2. Agent khung: Windows Service + watchdog + enroll + heartbeat + hàng đợi offline
3. Chính sách + công tắc khẩn cấp (làm sớm vì là phao cứu sinh)
4. Sự kiện + ảnh màn hình + thông báo cho user (helper trong phiên user)
5. USB guard + ngoại lệ theo serial
6. App guard + phát hiện AV bị tắt
7. Print guard
8. Web filter: Firewall allowlist domain + lọc DNS (mặc định cấm, mở theo danh sách). Không bóc HTTPS
9. SMTP relay cho Outlook
10. Ngoại lệ theo nhóm AD, đăng nhập LDAP, audit log
11. Báo cáo tháng gửi trưởng phòng, job dọn dữ liệu cũ
12. Tự cập nhật agent có kiểm chữ ký, đóng gói MSI, bộ GPO mẫu
13. Thử nghiệm 2 tuần: máy IT + 1 phòng → sửa → triển khai 500 máy

## 11. Câu hỏi còn mở (cần chốt trước khi bắt đầu bước tương ứng)

- [ ] Pháp chế xác nhận thời hạn lưu sự kiện (đang để 12 tháng) và việc chụp màn hình (trước bước 4)
- [ ] Công ty dùng AV hãng nào (Kaspersky / Avast / AVG / Defender) và có console quản trị tập trung không — để allowlist agent theo publisher (trước khi ký số và trước pilot)
- [ ] AV công ty có bật web-scanning/SSL inspection không — vì agent đã bỏ phần soi web, nếu AV cũng không soi thì file cấm upload web sẽ không ai chặn (trước bước 8)
- [ ] Có để Gmail web (`mail.google.com`) trong allowlist không — nếu có thì chấp nhận lỗ hổng đính kèm Gmail web (trước bước 8)
- [ ] Danh sách phần mềm nghiệp vụ + domain cần ra Internet, để làm allowlist (trước bước 8)
- [ ] Địa chỉ server file nội bộ và các hệ thống nội bộ được phép (trước bước 8)
- [ ] Map phòng ban → email trưởng phòng: lấy từ thuộc tính `department`/`manager` trong AD có đủ không? (trước bước 11)
- [ ] Phòng nào thử nghiệm 2 tuần (trước bước 13)

## 12. Tiêu chí hoàn thành

- [ ] Cắm USB không có trong danh sách → không mở được ổ, có sự kiện + ảnh trên web trong vòng 1 phút (khi có mạng)
- [ ] USB có serial được cấp ngoại lệ → dùng bình thường
- [ ] Mở một domain ngoài allowlist (drive.google.com, dropbox.com, zalo.me, facebook.com, onedrive.live.com) → không vào được. Domain nội bộ trong allowlist → vào bình thường
- [ ] Chạy Zalo/Telegram/Drive-desktop/Dropbox hoặc trình duyệt lạ → bị tắt ngay
- [ ] Agent không cài CA MITM, không bật proxy HTTPS; AV công ty chạy web-scanning bình thường, không xung đột chứng chỉ
- [ ] Agent đã ký EV, được allowlist trên AV công ty → không bị quét/cách ly khi chạy service
- [ ] Outlook gửi email kèm `.pdf` (kể cả gửi nội bộ) → báo lỗi tiếng Việt, mail không đi. Email không kèm file → gửi bình thường
- [ ] In ra "Microsoft Print to PDF" → bị huỷ. In ra máy in công ty → in được, có log số trang
- [ ] Rút mạng: mọi chặn vẫn hoạt động, có mạng lại thì sự kiện được gửi bù đủ
- [ ] User thường không dừng, không gỡ được agent. Agent bị dừng bằng cách nào đó → watchdog bật lại, IT nhận cảnh báo
- [ ] Bật công tắc khẩn cấp → mọi máy online chuyển sang chỉ ghi log trong ≤ 1 phút
- [ ] Ảnh > 90 ngày bị xoá tự động. Mở xem ảnh có ghi audit log
- [ ] Mỗi API có test, `npm run typecheck && npm test` qua
- [ ] Chạy thử 2 tuần trên máy IT + 1 phòng, không có sự cố làm ngừng việc chưa xử lý
