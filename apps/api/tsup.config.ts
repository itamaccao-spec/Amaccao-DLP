import { defineConfig } from 'tsup';

// Gộp @amaccao/shared (TS nguồn) vào bản build để không phụ thuộc workspace lúc chạy production.
export default defineConfig({
  entry: ['src/server.ts'],
  format: ['esm'],
  outDir: 'dist',
  clean: true,
  noExternal: ['@amaccao/shared'],
});
