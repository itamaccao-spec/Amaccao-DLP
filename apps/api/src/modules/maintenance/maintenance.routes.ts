import { Router } from 'express';
import { asyncHandler } from '../../utils/async-handler.js';
import { ok } from '../../utils/response.js';
import { auditService } from '../audit/audit.service.js';
import { maintenanceService } from './maintenance.service.js';

// Web quản trị: chạy dọn dữ liệu quá hạn thủ công (job nền cũng gọi hàm này mỗi ngày).
export const maintenanceRouter = Router();
maintenanceRouter.post(
  '/cleanup',
  asyncHandler(async (_req, res) => {
    const result = await maintenanceService.cleanup();
    await auditService.record(res.locals.admin, 'maintenance.cleanup', null, result);
    ok(res, result);
  }),
);
