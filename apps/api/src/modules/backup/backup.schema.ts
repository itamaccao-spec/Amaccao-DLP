import { z } from 'zod';

export const backupSchema = z.object({
  origPath: z.string().min(1).max(400),
  content: z.string().min(1), // nội dung file mã hoá base64
});

export type BackupDto = z.infer<typeof backupSchema>;
