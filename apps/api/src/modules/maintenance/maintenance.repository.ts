import { lt } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { activities, backups, events, screenshots } from '../../db/schema.js';

// Nơi DUY NHẤT trong module được truy vấn database.
export const maintenanceRepository = {
  screenshotsBefore(date: Date) {
    return db.select().from(screenshots).where(lt(screenshots.takenAt, date));
  },

  deleteScreenshotsBefore(date: Date) {
    return db.delete(screenshots).where(lt(screenshots.takenAt, date)).returning({ id: screenshots.id });
  },

  deleteEventsBefore(date: Date) {
    return db.delete(events).where(lt(events.createdAt, date)).returning({ id: events.id });
  },

  deleteActivitiesBefore(date: Date) {
    return db.delete(activities).where(lt(activities.createdAt, date)).returning({ id: activities.id });
  },

  backupsBefore(date: Date) {
    return db.select().from(backups).where(lt(backups.backedAt, date));
  },

  deleteBackupsBefore(date: Date) {
    return db.delete(backups).where(lt(backups.backedAt, date)).returning({ id: backups.id });
  },
};
