import { z } from 'zod';

const types = [
  'lock',
  'logoff',
  'shutdown',
  'restart',
  'message',
  'run',
  'list_procs',
  'kill_proc',
] as const;

export const enqueueSchema = z.object({
  deviceId: z.number().int().positive(),
  type: z.enum(types),
  args: z.record(z.unknown()).optional(),
});

export const resultSchema = z.object({
  status: z.enum(['done', 'failed']),
  result: z.string().max(2000).nullish(),
});

export type EnqueueDto = z.infer<typeof enqueueSchema>;
export type ResultDto = z.infer<typeof resultSchema>;
