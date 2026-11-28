import { z } from 'zod';

// Đọc và kiểm tra biến môi trường một lần duy nhất khi khởi động.
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().default(4100),
  DATABASE_URL: z.string().default('postgres://amaccao:amaccao@localhost:5432/amaccao'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  // Agent trình secret này khi đăng ký máy. PHẢI đổi ở production.
  // shortcut: một secret dùng chung, chưa phải token dùng-một-lần; nâng cấp ở bước 12 của spec DLP.
  AGENT_ENROLL_SECRET: z.string().default('dev-enroll-secret'),
  // Thư mục lưu ảnh màn hình vi phạm trên server. Production nên để ổ riêng, mã hoá.
  SCREENSHOT_DIR: z.string().default('./data/screenshots'),
  // Xác thực quản trị. Bật REQUIRE_ADMIN ở production để bắt đăng nhập cho mọi API quản trị.
  AUTH_SECRET: z.string().default('dev-auth-secret-change-me'),
  REQUIRE_ADMIN: z
    .string()
    .default('false')
    .transform((v) => v === 'true'),
  // shortcut: xác thực dev theo tài khoản env; production nối LDAP/AD qua LDAP_URL (bước triển khai).
  ADMIN_USER: z.string().default('admin'),
  ADMIN_PASSWORD: z.string().default('admin123'),
  LDAP_URL: z.string().optional(),
  // Hạn lưu dữ liệu (pháp chế duyệt). Ảnh màn hình 90 ngày, sự kiện 12 tháng.
  SCREENSHOT_RETENTION_DAYS: z.coerce.number().default(90),
  EVENT_RETENTION_DAYS: z.coerce.number().default(365),
  // Gói agent để máy tự tải khi cập nhật (tạo bằng agent/publish.ps1).
  AGENT_PACKAGE_PATH: z.string().default('./data/agent/DlpAgent.zip'),
  // Khung hình "xem màn hình trực tiếp" (chỉ giữ khung mới nhất mỗi máy).
  LIVE_DIR: z.string().default('./data/live'),
  // Nơi lưu bản backup tài liệu nhân viên sửa.
  BACKUP_DIR: z.string().default('./data/backups'),
  // Thư mục web đã build để máy chủ phục vụ luôn (production). Trống/không tồn tại = bỏ qua (dev).
  WEB_DIR: z.string().default('./web'),
});

export const env = envSchema.parse(process.env);
