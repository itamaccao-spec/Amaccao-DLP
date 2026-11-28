import type { Request, Response } from 'express';
import { ok, created } from '../../utils/response.js';
import { AppError } from '../../utils/app-error.js';
import { deviceService } from './device.service.js';
import { enrollSchema, heartbeatSchema } from './device.schema.js';

// Tách cặp (deviceId, deviceKey) từ header "Authorization: Bearer <id>.<key>".
function parseAgentAuth(req: Request): { deviceId: number; deviceKey: string } {
  const header = req.header('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const dot = token.indexOf('.');
  const deviceId = dot > 0 ? Number(token.slice(0, dot)) : NaN;
  const deviceKey = dot > 0 ? token.slice(dot + 1) : '';
  if (!Number.isInteger(deviceId) || deviceId <= 0 || !deviceKey) {
    throw new AppError(401, 'Thiếu thông tin xác thực agent');
  }
  return { deviceId, deviceKey };
}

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
