import { Router } from 'express';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { timingSafeEqual } from 'node:crypto';
import { env } from '../../config/env.js';
import { asyncHandler } from '../../utils/async-handler.js';
import { AppError } from '../../utils/app-error.js';

// Tải gói agent cho máy ở xa (CÔNG KHAI, không cần đăng nhập quản trị) — bảo vệ bằng enroll secret.
// Máy trạm chưa có agent nên không thể dùng token thiết bị; dùng ?key=<AGENT_ENROLL_SECRET>.
export const downloadRouter = Router();

function checkKey(key: unknown) {
  const a = Buffer.from(String(key ?? ''));
  const b = Buffer.from(env.AGENT_ENROLL_SECRET);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    throw new AppError(403, 'Sai khoá tải (key)');
  }
}

downloadRouter.get(
  '/agent',
  asyncHandler(async (req, res) => {
    checkKey(req.query.key);
    const path = resolve(env.AGENT_PACKAGE_PATH);
    if (!existsSync(path)) throw new AppError(404, 'Chưa có gói agent trên máy chủ');
    res.download(path, 'DlpAgent.zip');
  }),
);
