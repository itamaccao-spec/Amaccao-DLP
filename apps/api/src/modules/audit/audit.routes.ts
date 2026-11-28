import { Router } from 'express';
import { asyncHandler } from '../../utils/async-handler.js';
import { ok } from '../../utils/response.js';
import { auditService } from './audit.service.js';

// Web quản trị xem nhật ký kiểm toán.
export const auditRouter = Router();
auditRouter.get(
  '/',
  asyncHandler(async (_req, res) => ok(res, await auditService.list())),
);
