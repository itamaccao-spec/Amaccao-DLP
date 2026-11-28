import type { Request, Response } from 'express';
import { resolve } from 'node:path';
import { ok, created } from '../../utils/response.js';
import { AppError } from '../../utils/app-error.js';
import { auditService } from '../audit/audit.service.js';
import { eventService } from './event.service.js';
import { ingestSchema } from './event.schema.js';

export const eventController = {
  // Agent (đã qua requireAgent → res.locals.deviceId).
  async ingest(_req: Request, res: Response) {
    const deviceId = res.locals.deviceId as number;
    const data = ingestSchema.parse(_req.body);
    created(res, await eventService.ingest(deviceId, data));
  },

  // Web quản trị
  async list(_req: Request, res: Response) {
    ok(res, await eventService.listForAdmin());
  },

  // shortcut: chưa ghi audit log khi xem ảnh (bước 10 spec). Chỉ mạng nội bộ + đăng nhập AD sẽ bù.
  async viewScreenshot(req: Request, res: Response) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError(400, 'id ảnh không hợp lệ');
    const filePath = await eventService.getScreenshotPath(id);
    await auditService.record(res.locals.admin, 'screenshot.view', `screenshot#${id}`);
    res.sendFile(resolve(filePath));
  },
};
