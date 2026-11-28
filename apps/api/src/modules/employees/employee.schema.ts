import { z } from 'zod';

export const createEmployeeSchema = z.object({
  code: z.string().trim().min(1, 'Mã nhân viên bắt buộc').max(20),
  fullName: z.string().trim().min(1, 'Họ tên bắt buộc').max(150),
  email: z.string().email('Email không hợp lệ').nullish(),
  department: z.string().max(100).nullish(),
});

export const updateEmployeeSchema = createEmployeeSchema.partial();

export const idParamSchema = z.object({ id: z.coerce.number().int().positive() });

export type CreateEmployeeDto = z.infer<typeof createEmployeeSchema>;
export type UpdateEmployeeDto = z.infer<typeof updateEmployeeSchema>;
