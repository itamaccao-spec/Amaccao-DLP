import type { Request, Response } from 'express';
import { ok } from '../../utils/response.js';
import { AppError } from '../../utils/app-error.js';
import { inventoryRepository } from './inventory.repository.js';
import { inventorySchema } from './inventory.schema.js';

export const inventoryController = {
  // Agent gửi kiểm kê (đã qua requireAgent).
  async save(req: Request, res: Response) {
    const deviceId = res.locals.deviceId as number;
    const data = inventorySchema.parse(req.body);
    await inventoryRepository.upsert(deviceId, data);
    ok(res, { saved: true });
  },

  // Admin xem kiểm kê một máy.
  async get(req: Request, res: Response) {
    const deviceId = Number(req.query.deviceId);
    if (!Number.isInteger(deviceId) || deviceId <= 0) throw new AppError(400, 'Thiếu deviceId');
    ok(res, await inventoryRepository.get(deviceId));
  },
};
