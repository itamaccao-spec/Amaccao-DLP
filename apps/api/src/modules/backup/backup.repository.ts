import { eq, desc } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { backups } from '../../db/schema.js';

type NewBackup = typeof backups.$inferInsert;

// Nơi DUY NHẤT trong module được truy vấn database.
export const backupRepository = {
  async create(data: NewBackup) {
    const rows = await db.insert(backups).values(data).returning();
    return rows[0];
  },

  listForDevice(deviceId: number, limit = 100) {
    return db
      .select({
        id: backups.id,
        deviceId: backups.deviceId,
        username: backups.username,
        origPath: backups.origPath,
        size: backups.size,
        backedAt: backups.backedAt,
      })
      .from(backups)
      .where(eq(backups.deviceId, deviceId))
      .orderBy(desc(backups.id))
      .limit(limit);
  },

  async get(id: number) {
    const rows = await db.select().from(backups).where(eq(backups.id, id));
    return rows[0] ?? null;
  },
};
