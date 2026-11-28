import { AppError } from '../../utils/app-error.js';
import { eventRepository } from './event.repository.js';
import { saveScreenshot } from './screenshot-store.js';
import type { IngestDto } from './event.schema.js';

export const eventService = {
  // Nhận một lô sự kiện từ agent đã xác thực (deviceId lấy từ token, không tin client).
  async ingest(deviceId: number, dto: IngestDto) {
    for (const ev of dto.events) {
      let screenshotId: number | null = null;
      if (ev.screenshotB64) {
        const { filePath, size } = await saveScreenshot(deviceId, ev.screenshotB64);
        const shot = await eventRepository.createScreenshot({
          filePath,
          size,
          takenAt: ev.occurredAt,
        });
        screenshotId = shot.id;
      }
      const row = await eventRepository.createEvent({
        deviceId,
        username: ev.username ?? null,
        occurredAt: ev.occurredAt,
        channel: ev.channel,
        action: ev.action,
        rule: ev.rule ?? null,
        detail: ev.detail ?? null,
        screenshotId,
      });
      if (screenshotId) await eventRepository.linkScreenshot(screenshotId, row.id);
    }
    return { count: dto.events.length };
  },

  listForAdmin() {
    return eventRepository.listForAdmin();
  },

  // Trả đường dẫn file ảnh để controller gửi về. Ném 404 nếu không có.
  async getScreenshotPath(id: number) {
    const shot = await eventRepository.findScreenshot(id);
    if (!shot) throw new AppError(404, 'Không tìm thấy ảnh màn hình');
    return shot.filePath;
  },
};
