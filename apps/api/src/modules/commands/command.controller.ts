import type { Request, Response } from 'express';
import { ok, created } from '../../utils/response.js';
import { AppError } from '../../utils/app-error.js';
import { auditService } from '../audit/audit.service.js';
import { commandService } from './command.service.js';
import { enqueueSchema, resultSchema } from './command.schema.js';

export const commandController = {
  // Admin ra lệnh cho một máy.
  async enqueue(req: Request, res: Response) {
    const data = enqueueSchema.parse(req.body);
    const cmd = await commandService.enqueue(data, res.locals.admin);
    await auditService.record(res.locals.admin, 'command.enqueue', `device#${data.deviceId}`, {
      type: data.type,
    });
    created(res, cmd);
  },

  // Admin xem lịch sử lệnh của một máy.
  async list(req: Request, res: Response) {
    const deviceId = Number(req.query.deviceId);
    if (!Number.isInteger(deviceId) || deviceId <= 0) throw new AppError(400, 'Thiếu deviceId');
    ok(res, await commandService.list(deviceId));
  },

  // Agent báo kết quả thực thi (đã qua requireAgent).
  async result(req: Request, res: Response) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError(400, 'id lệnh không hợp lệ');
    const data = resultSchema.parse(req.body);
    ok(res, await commandService.complete(id, res.locals.deviceId as number, data));
  },
};
