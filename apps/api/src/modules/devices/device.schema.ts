import { z } from 'zod';

// Agent gửi khi đăng ký máy lần đầu.
export const enrollSchema = z.object({
  enrollSecret: z.string().min(1, 'Thiếu enroll secret'),
  hostname: z.string().trim().min(1, 'Thiếu hostname').max(150),
  adComputer: z.string().max(150).nullish(),
  osVersion: z.string().max(100).nullish(),
  agentVersion: z.string().max(50).nullish(),
});

// Agent gửi mỗi phút để báo còn sống. hostname để cập nhật khi máy đổi tên.
export const heartbeatSchema = z.object({
  ip: z.string().max(45).nullish(),
  lastUser: z.string().max(150).nullish(),
  agentVersion: z.string().max(50).nullish(),
  hostname: z.string().trim().max(150).nullish(),
});

// Admin phân nhóm máy vào phòng/ban/công ty.
export const updateDeviceSchema = z.object({
  department: z.string().max(100).nullish(),
  company: z.string().max(100).nullish(),
});

export type EnrollDto = z.infer<typeof enrollSchema>;
export type HeartbeatDto = z.infer<typeof heartbeatSchema>;
export type UpdateDeviceDto = z.infer<typeof updateDeviceSchema>;
