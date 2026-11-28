import { eq, desc } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { devices } from '../../db/schema.js';

type DeviceRow = typeof devices.$inferSelect;
type NewDevice = typeof devices.$inferInsert;

// Nơi DUY NHẤT trong module được truy vấn database.
export const deviceRepository = {
  async create(data: NewDevice) {
    const rows = await db.insert(devices).values(data).returning();
    return rows[0];
  },

  async findById(id: number): Promise<DeviceRow | null> {
    const rows = await db.select().from(devices).where(eq(devices.id, id));
    return rows[0] ?? null;
  },

  // Danh sách cho web quản trị: không trả keyHash.
  findAllForAdmin() {
    return db
      .select({
        id: devices.id,
        hostname: devices.hostname,
        adComputer: devices.adComputer,
        lastUser: devices.lastUser,
        osVersion: devices.osVersion,
        agentVersion: devices.agentVersion,
        ip: devices.ip,
        department: devices.department,
        company: devices.company,
        status: devices.status,
        lastSeenAt: devices.lastSeenAt,
        enrolledAt: devices.enrolledAt,
      })
      .from(devices)
      .orderBy(desc(devices.enrolledAt));
  },

  async touch(
    id: number,
    data: Partial<Pick<NewDevice, 'ip' | 'lastUser' | 'agentVersion' | 'hostname'>>,
  ) {
    const rows = await db
      .update(devices)
      .set({ ...data, lastSeenAt: new Date() })
      .where(eq(devices.id, id))
      .returning();
    return rows[0] ?? null;
  },

  async update(id: number, data: Partial<Pick<NewDevice, 'department' | 'company'>>) {
    const rows = await db.update(devices).set(data).where(eq(devices.id, id)).returning();
    return rows[0] ?? null;
  },
};
