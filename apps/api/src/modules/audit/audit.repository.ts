import { desc } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { auditLogs } from '../../db/schema.js';

type NewAudit = typeof auditLogs.$inferInsert;

// Nơi DUY NHẤT trong module được truy vấn database.
export const auditRepository = {
  async create(data: NewAudit) {
    const rows = await db.insert(auditLogs).values(data).returning();
    return rows[0];
  },

  list(limit = 200) {
    return db.select().from(auditLogs).orderBy(desc(auditLogs.id)).limit(limit);
  },
};
