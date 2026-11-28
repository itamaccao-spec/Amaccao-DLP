import { desc, eq } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { policies, settings } from '../../db/schema.js';
import type { PolicyContent } from '@amaccao/shared';

type PolicyRow = typeof policies.$inferSelect;

const MODE_KEY = 'global_mode';

// Nơi DUY NHẤT trong module được truy vấn database.
export const policyRepository = {
  listAll() {
    return db.select().from(policies).orderBy(desc(policies.id));
  },

  async getLatest(): Promise<PolicyRow | null> {
    const rows = await db.select().from(policies).orderBy(desc(policies.id)).limit(1);
    return rows[0] ?? null;
  },

  async create(content: PolicyContent, createdBy: string | null) {
    const rows = await db.insert(policies).values({ content, createdBy }).returning();
    return rows[0];
  },

  async getMode(): Promise<string | null> {
    return policyRepository.getSetting(MODE_KEY);
  },

  async getSetting(key: string): Promise<string | null> {
    const rows = await db.select().from(settings).where(eq(settings.key, key));
    return rows[0]?.value ?? null;
  },

  async setSetting(key: string, value: string, updatedBy: string | null) {
    await db
      .insert(settings)
      .values({ key, value, updatedBy, updatedAt: new Date() })
      .onConflictDoUpdate({ target: settings.key, set: { value, updatedBy, updatedAt: new Date() } });
  },

  async setMode(value: string, updatedBy: string | null) {
    await db
      .insert(settings)
      .values({ key: MODE_KEY, value, updatedBy, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: settings.key,
        set: { value, updatedBy, updatedAt: new Date() },
      });
  },
};
