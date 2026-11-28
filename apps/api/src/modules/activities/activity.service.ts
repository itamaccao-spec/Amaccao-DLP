import { activityRepository } from './activity.repository.js';
import type { ActivityIngestDto } from './activity.schema.js';

export const activityService = {
  async ingest(deviceId: number, username: string | null, dto: ActivityIngestDto) {
    const rows = dto.items.map((i) => ({
      deviceId,
      username,
      occurredAt: i.occurredAt,
      type: i.type,
      data: i.data ?? null,
    }));
    await activityRepository.createMany(rows);
    return { count: rows.length };
  },

  listForAdmin(type?: string) {
    return activityRepository.listForAdmin(type);
  },
};
