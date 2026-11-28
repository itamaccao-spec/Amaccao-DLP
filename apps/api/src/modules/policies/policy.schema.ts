import { z } from 'zod';

const stringList = z.array(z.string().trim().min(1)).default([]);

// Nội dung một chính sách mới. Tất cả danh sách mặc định rỗng.
export const policyContentSchema = z.object({
  bannedExtensions: stringList,
  blockedApps: stringList,
  allowedDomains: stringList,
  blockedDomains: stringList, // domain agent chặn tại máy (hosts): mạng xã hội, cloud cá nhân...
  allowedPrinters: stringList,
  allowedUsbSerials: stringList, // serial USB được phép (ngoại lệ); còn lại bị chặn
});

export const createPolicySchema = z.object({
  content: policyContentSchema,
  createdBy: z.string().max(150).nullish(),
});

// Công tắc khẩn cấp.
export const setModeSchema = z.object({
  mode: z.enum(['block', 'log_only']),
  updatedBy: z.string().max(150).nullish(),
});

export type CreatePolicyDto = z.infer<typeof createPolicySchema>;
export type SetModeDto = z.infer<typeof setModeSchema>;
