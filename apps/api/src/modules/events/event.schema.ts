import { z } from 'zod';

const channels = ['usb', 'app', 'print', 'web', 'email', 'software', 'av', 'keyword'] as const;

// Một sự kiện agent gửi lên. screenshotB64 chỉ gửi khi vi phạm (ảnh JPEG mã base64).
export const eventInputSchema = z.object({
  username: z.string().max(150).optional(),
  occurredAt: z.coerce.date(),
  channel: z.enum(channels),
  action: z.enum(['blocked', 'logged']),
  rule: z.string().max(150).optional(),
  detail: z.record(z.unknown()).optional(),
  screenshotB64: z.string().optional(),
});

export const ingestSchema = z.object({
  events: z.array(eventInputSchema).min(1).max(100),
});

export type EventInput = z.infer<typeof eventInputSchema>;
export type IngestDto = z.infer<typeof ingestSchema>;
