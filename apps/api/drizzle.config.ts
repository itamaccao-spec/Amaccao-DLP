import { existsSync } from 'node:fs';
import { defineConfig } from 'drizzle-kit';

// Đọc DATABASE_URL từ file .env ở thư mục gốc (nếu có)
if (existsSync('../../.env')) process.loadEnvFile('../../.env');

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: './drizzle',
  dbCredentials: { url: process.env.DATABASE_URL ?? '' },
});
