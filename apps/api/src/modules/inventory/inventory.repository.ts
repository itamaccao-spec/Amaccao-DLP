import { eq } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { inventories } from '../../db/schema.js';
import type { InventoryDto } from './inventory.schema.js';

// Nơi DUY NHẤT trong module được truy vấn database.
export const inventoryRepository = {
  async upsert(deviceId: number, data: InventoryDto) {
    const values = {
      deviceId,
      hardware: data.hardware ?? null,
      software: data.software ?? null,
      updatedAt: new Date(),
    };
    await db
      .insert(inventories)
      .values(values)
      .onConflictDoUpdate({
        target: inventories.deviceId,
        set: { hardware: values.hardware, software: values.software, updatedAt: values.updatedAt },
      });
  },

  async get(deviceId: number) {
    const rows = await db.select().from(inventories).where(eq(inventories.deviceId, deviceId));
    return rows[0] ?? null;
  },
};
