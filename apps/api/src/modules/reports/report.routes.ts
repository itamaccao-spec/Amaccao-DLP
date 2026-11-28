import { Router } from 'express';
import { asyncHandler } from '../../utils/async-handler.js';
import { ok } from '../../utils/response.js';
import { reportService } from './report.service.js';

// Web quản trị: báo cáo theo tháng. ?month=YYYY-MM (mặc định tháng hiện tại).
export const reportRouter = Router();
reportRouter.get(
  '/monthly',
  asyncHandler(async (req, res) => ok(res, await reportService.monthly(req.query.month as string))),
);
