import type { Request, Response } from 'express';
import { ok, created } from '../../utils/response.js';
import { AppError } from '../../utils/app-error.js';
import { auditService } from '../audit/audit.service.js';
import { backupService } from './backup.service.js';
import { backupSchema } from './backup.schema.js';

export const backupController = {
  // Agent gửi bản backup (đã qua requireAgent).
  async save(req: Request, res: Response) {
    const deviceId = res.locals.deviceId as number;
    const data = backupSchema.parse(req.body);
    const username = typeof req.body?.username === 'string' ? req.body.username : null;
    created(res, await backupService.save(deviceId, username, data));
  },

  async list(req: Request, res: Response) {
    const deviceId = Number(req.query.deviceId);
    if (!Number.isInteger(deviceId) || deviceId <= 0) throw new AppError(400, 'Thiếu deviceId');
    ok(res, await backupService.list(deviceId));
  },

  async download(req: Request, res: Response) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError(400, 'id không hợp lệ');
    const { path, name } = await backupService.getPath(id);
    await auditService.record(res.locals.admin, 'backup.download', `backup#${id}`);
    res.download(path, name);
  },
};
