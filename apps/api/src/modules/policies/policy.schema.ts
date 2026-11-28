import { z } from 'zod';

const stringList = z.array(z.string().trim().min(1)).default([]);

// Nội dung một chính sách mới. Tất cả danh sách mặc định rỗng.
// Cờ bật/tắt các tính năng giám sát. Loại nhạy cảm (gõ phím, clipboard) mặc định TẮT.
const monitoringSchema = z
  .object({
    blockUsbWrite: z.boolean().default(false), // cấm copy ra USB (USB chỉ đọc)
    logFileOps: z.boolean().default(false), // ghi thao tác file trên ổ rời
    logWebHistory: z.boolean().default(false), // thu lịch sử trình duyệt
    trackAppUsage: z.boolean().default(false), // thống kê thời lượng dùng app + idle
    captureKeystrokes: z.boolean().default(false), // ⚠ gõ phím — nhạy cảm, cần pháp chế duyệt
    captureClipboard: z.boolean().default(false), // ⚠ clipboard — nhạy cảm
    encryptOnSend: z.boolean().default(false), // mã hoá file copy ra USB + đính kèm email
    backupEditedFiles: z.boolean().default(false), // tự backup tài liệu nhân viên sửa lên server
    screenWatermark: z.boolean().default(false), // dán watermark lên màn hình (chống chụp ảnh)
  })
  .default({});

export const policyContentSchema = z.object({
  bannedExtensions: stringList,
  blockedApps: stringList,
  allowedDomains: stringList,
  blockedDomains: stringList, // domain agent chặn tại máy (hosts): mạng xã hội, cloud cá nhân...
  allowedPrinters: stringList,
  allowedUsbSerials: stringList, // serial USB được phép (ngoại lệ); còn lại bị chặn
  keywords: stringList, // từ khoá nhạy cảm: gõ/dán/tiêu đề cửa sổ/web khớp thì tạo cảnh báo
  monitoring: monitoringSchema,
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

// Đặt phiên bản agent mới nhất (dạng x.y.z).
export const setAgentVersionSchema = z.object({
  version: z
    .string()
    .regex(/^\d+\.\d+\.\d+$/, 'Phiên bản phải dạng x.y.z'),
});

export type CreatePolicyDto = z.infer<typeof createPolicySchema>;
export type SetModeDto = z.infer<typeof setModeSchema>;
