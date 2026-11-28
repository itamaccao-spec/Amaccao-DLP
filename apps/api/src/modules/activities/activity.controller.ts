import type { Request, Response } from 'express';
import { ok, created } from '../../utils/response.js';
import { activityService } from './activity.service.js';
import { activityIngestSchema } from './activity.schema.js';

export const activityController = {
  // Agent (đã qua requireAgent → res.locals.deviceId).
  async ingest(req: Request, res: Response) {
    const deviceId = res.locals.deviceId as number;
    const data = activityIngestSchema.parse(req.body);
    const username = typeof req.body?.username === 'string' ? req.body.username : null;
    created(res, await activityService.ingest(deviceId, username, data));
  },

  async list(req: Request, res: Response) {
    const type = typeof req.query.type === 'string' ? req.query.type : undefined;
    ok(res, await activityService.listForAdmin(type));
  },
};
