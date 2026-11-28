# Kế hoạch pilot 2 tuần (bước 13)

Thử nghiệm trên **phòng IT + 1 phòng ban** trước khi bung toàn công ty (~500 máy).

## Trước khi bắt đầu (checklist bắt buộc)

- [ ] **Pháp chế** duyệt: chụp màn hình khi vi phạm, hạn lưu (ảnh 90 ngày, sự kiện 12 tháng), thông báo cho nhân viên (Nghị định 13/2023).
- [ ] Có **nội quy/cam kết** nhân viên đã ký về giám sát thiết bị công ty.
- [ ] Chốt **hãng AV** + đã allowlist agent trên console AV (xem `gpo-va-usb.md` mục 2).
- [ ] Chốt **allowlist**: domain được phép, domain chặn (mạng xã hội/cloud cá nhân), app cấm (zalo, OneDrive, GoogleDriveFS, Dropbox...), máy in được phép, serial USB ngoại lệ.
- [ ] Server DLP chạy HTTPS, chỉ trong mạng nội bộ, ổ chứa ảnh đã mã hoá.
- [ ] Đổi `AGENT_ENROLL_SECRET`, `AUTH_SECRET`, mật khẩu admin khỏi giá trị mặc định; bật `REQUIRE_ADMIN=true`.
- [ ] Gói agent đã **ký số EV**.

## Giai đoạn 1 — Tuần 1: chỉ theo dõi (log_only)

- Cài agent cho IT + 1 phòng (~20-40 máy) qua GPO.
- Bật **công tắc khẩn cấp = log_only**: agent ghi sự kiện nhưng KHÔNG chặn.
- Mỗi ngày xem tab **Sự kiện** + **Báo cáo**: xem có chặn nhầm việc hợp lệ không (ví dụ máy in thật, phần mềm nghiệp vụ).
- Tinh chỉnh allowlist cho tới khi "nếu bật chặn thì sẽ chặn đúng".

## Giai đoạn 2 — Tuần 2: bật chặn (block)

- Gạt công tắc sang **block** cho nhóm pilot.
- Theo dõi phản hồi nhân viên + số vụ chặn nhầm. Có sự cố gấp → gạt lại log_only ngay (phao cứu sinh).
- Kiểm tra end-to-end:
  - [ ] Cắm USB lạ → bị chặn + có sự kiện + ảnh.
  - [ ] Mở app cấm → bị tắt + thông báo tiếng Việt.
  - [ ] In ra máy in ngoài allowlist → bị huỷ.
  - [ ] Vào domain bị chặn → không truy cập được.
  - [ ] Tắt AV → có cảnh báo trong sự kiện.
  - [ ] Gỡ/giết agent (tài khoản thường, không admin) → watchdog bật lại.

## Tiêu chí thành công (để bung toàn công ty)

- Chặn đúng: **0 vụ chặn nhầm** việc hợp lệ trong 3 ngày cuối tuần 2.
- Agent ổn định: không máy nào agent chết quá 5 phút (watchdog hoạt động).
- Hiệu năng: agent < 2% CPU trung bình, < 150MB RAM; máy không ì.
- AV không chặn agent trên toàn bộ máy pilot.
- Phản hồi nhân viên không có vấn đề pháp lý/đạo đức nghiêm trọng.

## Rollback

- Sự cố diện rộng: gạt **công tắc khẩn cấp = log_only** (tức thì, không cần đụng từng máy).
- Cần gỡ hẳn: chạy `uninstall-agent.ps1` qua GPO, hoặc thu hồi máy (đặt status=revoked → agent nhận 401 và ngừng).

## Sau pilot

- Tổng kết số liệu từ tab Báo cáo, chốt allowlist cuối.
- Hoàn thiện bước tự cập nhật (thay thế file + restart qua watchdog) nếu chưa xong.
- Lên lịch bung theo đợt (vài phòng/ngày), không bung 500 máy cùng lúc.
