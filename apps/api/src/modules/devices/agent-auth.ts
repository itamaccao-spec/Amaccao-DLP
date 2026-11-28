import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../../utils/app-error.js';
import { deviceService } from './device.service.js';

// Tách cặp (deviceId, deviceKey) từ header "Authorization: Bearer <id>.<key>".
export function parseAgentAuth(req: Request): { deviceId: number; deviceKey: string } {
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

// Middleware: xác thực agent rồi gắn deviceId vào res.locals cho controller dùng.
export function requireAgent(req: Request, res: Response, next: NextFunction) {
  (async () => {
    const { deviceId, deviceKey } = parseAgentAuth(req);
    await deviceService.verifyAgent(deviceId, deviceKey);
    res.locals.deviceId = deviceId;
  })().then(next, next);
}
