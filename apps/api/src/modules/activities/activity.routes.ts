import { Router } from 'express';
import { asyncHandler } from '../../utils/async-handler.js';
import { requireAgent } from '../devices/agent-auth.js';
import { activityController as c } from './activity.controller.js';

// Agent gửi: /api/v1/agent/activities
export const agentActivityRouter = Router();
agentActivityRouter.post('/activities', requireAgent, asyncHandler(c.ingest));

// Web quản trị: /api/v1/activities?type=...
export const activityRouter = Router();
activityRouter.get('/', asyncHandler(c.list));
