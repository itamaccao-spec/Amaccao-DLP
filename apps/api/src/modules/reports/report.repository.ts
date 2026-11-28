import { and, gte, lt, count } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { events } from '../../db/schema.js';

// Nơi DUY NHẤT trong module được truy vấn database.
export const reportRepository = {
  // Đếm sự kiện theo kênh + hành động trong khoảng [from, to).
  byChannel(from: Date, to: Date) {
    return db
      .select({ channel: events.channel, action: events.action, total: count() })
      .from(events)
      .where(and(gte(events.occurredAt, from), lt(events.occurredAt, to)))
      .groupBy(events.channel, events.action);
  },
};
