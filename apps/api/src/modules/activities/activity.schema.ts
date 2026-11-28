import { z } from 'zod';

const types = [
  'file_op',
  'web_history',
  'app_usage',
  'idle',
  'keystroke',
  'clipboard',
  'chat',
  'keyword',
  'software_install',
  'software_remove',
] as const;

export const activityInputSchema = z.object({
  occurredAt: z.coerce.date(),
  type: z.enum(types),
  data: z.record(z.unknown()).optional(),
});

export const activityIngestSchema = z.object({
  items: z.array(activityInputSchema).min(1).max(500),
});

export type ActivityIngestDto = z.infer<typeof activityIngestSchema>;
