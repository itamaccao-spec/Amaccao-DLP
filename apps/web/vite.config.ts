import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Gọi /api từ frontend sẽ được chuyển sang backend, khỏi lo CORS khi dev
    proxy: { '/api': 'http://localhost:4000' },
  },
});
