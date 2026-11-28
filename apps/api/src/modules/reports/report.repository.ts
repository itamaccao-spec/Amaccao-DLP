import { and, gte, lt, count, sql } from 'drizzle-orm';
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

  // Đếm sự kiện theo từng ngày trong khoảng [from, to).
  byDay(from: Date, to: Date) {
    const day = sql<string>`to_char(date_trunc('day', ${events.occurredAt}), 'YYYY-MM-DD')`;
    return db
      .select({ day, total: count() })
      .from(events)
      .where(and(gte(events.occurredAt, from), lt(events.occurredAt, to)))
      .groupBy(day)
      .orderBy(day);
  },
};
