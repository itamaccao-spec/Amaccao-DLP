import { and, eq, desc } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { commands } from '../../db/schema.js';

type NewCommand = typeof commands.$inferInsert;

// Nơi DUY NHẤT trong module được truy vấn database.
export const commandRepository = {
  async create(data: NewCommand) {
    const rows = await db.insert(commands).values(data).returning();
    return rows[0];
  },

  // Lệnh chờ của một máy (để agent lấy về chạy).
  pendingForDevice(deviceId: number, limit = 20) {
    return db
      .select({ id: commands.id, type: commands.type, args: commands.args })
      .from(commands)
      .where(and(eq(commands.deviceId, deviceId), eq(commands.status, 'pending')))
      .orderBy(commands.id)
      .limit(limit);
  },

  // Ghi kết quả, chỉ cho đúng máy sở hữu lệnh (chống máy khác ghi đè).
  async markResult(id: number, deviceId: number, status: string, result: string | null) {
    const rows = await db
      .update(commands)
      .set({ status, result, doneAt: new Date() })
      .where(and(eq(commands.id, id), eq(commands.deviceId, deviceId)))
      .returning({ id: commands.id });
    return rows[0] ?? null;
  },

  listForDevice(deviceId: number, limit = 50) {
    return db
      .select()
      .from(commands)
      .where(eq(commands.deviceId, deviceId))
      .orderBy(desc(commands.id))
      .limit(limit);
  },
};
