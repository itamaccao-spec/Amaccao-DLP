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
});

export const env = envSchema.parse(process.env);
