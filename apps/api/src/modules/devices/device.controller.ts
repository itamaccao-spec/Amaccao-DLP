import type { Request, Response } from 'express';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { ok, created } from '../../utils/response.js';
import { AppError } from '../../utils/app-error.js';
import { env } from '../../config/env.js';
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

  // Agent tải gói cập nhật (đã qua requireAgent).
  async download(_req: Request, res: Response) {
    const path = resolve(env.AGENT_PACKAGE_PATH);
    if (!existsSync(path)) throw new AppError(404, 'Chưa có gói agent trên server');
    res.download(path);
  },

  // Web quản trị
  async list(_req: Request, res: Response) {
    ok(res, await deviceService.listForAdmin());
  },
};
