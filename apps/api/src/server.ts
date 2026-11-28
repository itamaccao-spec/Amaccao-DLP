import { createApp } from './app.js';
import { env } from './config/env.js';
import { maintenanceService } from './modules/maintenance/maintenance.service.js';

createApp().listen(env.API_PORT, () => {
  console.log(`API đang chạy tại http://localhost:${env.API_PORT}/api/v1/health`);
});

// Job dọn dữ liệu quá hạn: chạy khi khởi động rồi mỗi 24 giờ. Lỗi không làm sập server.
async function runCleanup() {
  try {
    const r = await maintenanceService.cleanup();
    console.log(`Dọn dữ liệu: xoá ${r.deletedScreenshots} ảnh, ${r.deletedEvents} sự kiện`);
  } catch (err) {
    console.error('Dọn dữ liệu lỗi:', (err as Error).message);
  }
}
void runCleanup();
setInterval(runCleanup, 24 * 60 * 60 * 1000);
