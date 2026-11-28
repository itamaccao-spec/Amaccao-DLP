import { and, desc, eq } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { activities } from '../../db/schema.js';

type NewActivity = typeof activities.$inferInsert;

// Nơi DUY NHẤT trong module được truy vấn database.
export const activityRepository = {
  createMany(rows: NewActivity[]) {
    return db.insert(activities).values(rows).returning({ id: activities.id });
  },

  // shortcut: chưa phân trang; lọc theo type nếu có, trả N bản mới nhất.
  listForAdmin(type: string | undefined, limit = 300) {
    const where = type ? eq(activities.type, type) : undefined;
    return db
      .select()
      .from(activities)
      .where(and(where))
      .orderBy(desc(activities.id))
      .limit(limit);
  },
};
