import type { Request, Response, NextFunction } from 'express';
import { env } from '../config/env.js';
import { AppError } from '../utils/app-error.js';
import { verifyToken } from '../auth/token.js';

// Bảo vệ API quản trị. Dev (REQUIRE_ADMIN=false) bỏ qua để web chạy không cần đăng nhập;
// production bật REQUIRE_ADMIN=true thì bắt buộc token admin hợp lệ.
export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!env.REQUIRE_ADMIN) {
    res.locals.admin = env.ADMIN_USER;
    return next();
  }
  const header = req.header('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const payload = token ? verifyToken(token) : null;
  if (!payload || payload.role !== 'admin') {
    return next(new AppError(401, 'Cần đăng nhập quản trị'));
  }
  res.locals.admin = String(payload.sub ?? 'admin');
  next();
}
