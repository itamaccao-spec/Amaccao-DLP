import { z } from 'zod';

// Đọc và kiểm tra biến môi trường một lần duy nhất khi khởi động.
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().default('postgres://amaccao:amaccao@localhost:5432/amaccao'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
});

export const env = envSchema.parse(process.env);
