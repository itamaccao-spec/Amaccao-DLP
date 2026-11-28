import { unlink } from 'node:fs/promises';
import { resolve } from 'node:path';
import { env } from '../../config/env.js';
import { maintenanceRepository } from './maintenance.repository.js';
import { cutoffDaysAgo } from '../reports/report.util.js';

export const maintenanceService = {
  // Xoá ảnh màn hình quá hạn (kèm file trên ổ đĩa) và sự kiện quá hạn. Idempotent.
  async cleanup() {
    const shotCutoff = cutoffDaysAgo(env.SCREENSHOT_RETENTION_DAYS);
    const oldShots = await maintenanceRepository.screenshotsBefore(shotCutoff);
    for (const s of oldShots) {
      try {
        await unlink(resolve(s.filePath));
      } catch {
        /* file đã mất thì bỏ qua */
      }
    }
    await maintenanceRepository.deleteScreenshotsBefore(shotCutoff);

    const eventCutoff = cutoffDaysAgo(env.EVENT_RETENTION_DAYS);
    const deletedEvents = await maintenanceRepository.deleteEventsBefore(eventCutoff);
    const deletedActivities = await maintenanceRepository.deleteActivitiesBefore(eventCutoff);

    const oldBackups = await maintenanceRepository.backupsBefore(eventCutoff);
    for (const b of oldBackups) {
      try {
        await unlink(resolve(b.filePath));
      } catch {
        /* file đã mất thì bỏ qua */
      }
    }
    await maintenanceRepository.deleteBackupsBefore(eventCutoff);

    return {
      deletedScreenshots: oldShots.length,
      deletedEvents: deletedEvents.length,
      deletedActivities: deletedActivities.length,
      deletedBackups: oldBackups.length,
    };
  },
};
