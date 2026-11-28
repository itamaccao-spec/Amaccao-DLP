import type { Request, Response } from 'express';
import { ok, created } from '../../utils/response.js';
import { deviceService } from './device.service.js';
import { parseAgentAuth } from './agent-auth.js';
import { enrollSchema, heartbeatSchema } from './device.schema.js';

export const deviceController = {
  // Agent
  async enroll(req: Request, res: Response) {
    const data = enrollSchema.parse(req.body);
    created(res, await deviceService.enroll(data));
  },

  async heartbeat(req: Request, res: Response) {
    const { deviceId, deviceKey } = parseAgentAuth(req);
    const data = heartbeatSchema.parse(req.body);
    ok(res, await deviceService.heartbeat(deviceId, deviceKey, data));
  },

  // Web quản trị
  async list(_req: Request, res: Response) {
    ok(res, await deviceService.listForAdmin());
  },
};
