import { Router } from 'express';
import { asyncHandler } from '../../utils/async-handler.js';
import { requireAdmin } from '../../middlewares/require-admin.js';
import { authController as c } from './auth.controller.js';

// Đăng nhập mở; /me cần token hợp lệ.
export const authRouter = Router();
authRouter.post('/login', asyncHandler(c.login));
authRouter.get('/me', requireAdmin, c.me);
