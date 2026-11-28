import { createApp } from './app.js';
import { env } from './config/env.js';

createApp().listen(env.API_PORT, () => {
  console.log(`API đang chạy tại http://localhost:${env.API_PORT}/api/v1/health`);
});
