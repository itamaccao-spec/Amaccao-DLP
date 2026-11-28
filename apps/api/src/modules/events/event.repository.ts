import { eq, desc } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { events, screenshots } from '../../db/schema.js';

type NewEvent = typeof events.$inferInsert;
type NewScreenshot = typeof screenshots.$inferInsert;
type ScreenshotRow = typeof screenshots.$inferSelect;

// Nơi DUY NHẤT trong module được truy vấn database.
export const eventRepository = {
  async createEvent(data: NewEvent) {
    const rows = await db.insert(events).values(data).returning();
    return rows[0];
  },

  async createScreenshot(data: NewScreenshot) {
    const rows = await db.insert(screenshots).values(data).returning();
    return rows[0];
  },

  async linkScreenshot(screenshotId: number, eventId: number) {
    await db.update(screenshots).set({ eventId }).where(eq(screenshots.id, screenshotId));
  },

  // shortcut: chưa lọc theo thời gian/phòng/kênh; trả N bản mới nhất. Thêm bộ lọc khi UI cần.
  listForAdmin(limit = 200) {
    return db.select().from(events).orderBy(desc(events.id)).limit(limit);
  },

  async findScreenshot(id: number): Promise<ScreenshotRow | null> {
    const rows = await db.select().from(screenshots).where(eq(screenshots.id, id));
    return rows[0] ?? null;
  },
};
