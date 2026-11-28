import type { Request, Response } from 'express';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { ok, created } from '../../utils/response.js';
import { AppError } from '../../utils/app-error.js';
import { env } from '../../config/env.js';
import { deviceService } from './device.service.js';
import { parseAgentAuth } from './agent-auth.js';
import { auditService } from '../audit/audit.service.js';
import { commandService } from '../commands/command.service.js';
import { enrollSchema, heartbeatSchema, updateDeviceSchema } from './device.schema.js';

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

  // Agent hỏi có lệnh/ yêu cầu gì không (xem màn hình trực tiếp + lệnh điều khiển từ xa).
  async commands(_req: Request, res: Response) {
    const deviceId = res.locals.deviceId as number;
    const [captureNow, pending] = await Promise.all([
      deviceService.isLiveRequested(deviceId),
      commandService.pending(deviceId),
    ]);
    ok(res, { captureNow, commands: pending });
  },

  // Agent gửi một khung hình (ảnh JPEG thô).
  async liveFrame(req: Request, res: Response) {
    const deviceId = res.locals.deviceId as number;
    const buf = req.body as Buffer;
    if (!Buffer.isBuffer(buf) || buf.length === 0) throw new AppError(400, 'Khung hình rỗng');
    await deviceService.saveFrame(deviceId, buf);
    ok(res, { received: buf.length });
  },

  // Web quản trị
  async list(_req: Request, res: Response) {
    ok(res, await deviceService.listForAdmin());
  },

  // Admin phân nhóm máy vào phòng/ban/công ty.
  async update(req: Request, res: Response) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError(400, 'id máy không hợp lệ');
    const data = updateDeviceSchema.parse(req.body);
    const row = await deviceService.update(id, data);
    await auditService.record(res.locals.admin, 'device.update', `device#${id}`, {
      department: data.department ?? null,
      company: data.company ?? null,
    });
    ok(res, row);
  },

  // Admin bật xem màn hình trực tiếp cho một máy.
  async requestLive(req: Request, res: Response) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError(400, 'id máy không hợp lệ');
    ok(res, await deviceService.requestLive(id));
  },

  // Admin lấy khung hình mới nhất của một máy.
  async getFrame(req: Request, res: Response) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError(400, 'id máy không hợp lệ');
    const path = deviceService.framePath(id);
    if (!existsSync(path)) throw new AppError(404, 'Chưa có khung hình');
    res.sendFile(path);
  },
};
