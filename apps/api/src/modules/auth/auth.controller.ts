import type { Request, Response } from 'express';
import { ok } from '../../utils/response.js';
import { auditService } from '../audit/audit.service.js';
import { authService } from './auth.service.js';
import { loginSchema } from './auth.schema.js';

export const authController = {
  async login(req: Request, res: Response) {
    const data = loginSchema.parse(req.body);
    const result = await authService.login(data);
    await auditService.record(data.username, 'auth.login', null);
    ok(res, result);
  },

  // Trả thông tin phiên hiện tại (đã qua requireAdmin).
  me(_req: Request, res: Response) {
    ok(res, { username: res.locals.admin, role: 'admin' });
  },
};
