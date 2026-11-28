import { Router } from 'express';
import { asyncHandler } from '../../utils/async-handler.js';
import { requireAgent } from '../devices/agent-auth.js';
import { eventController as c } from './event.controller.js';

// Agent gọi: /api/v1/agent/events
export const agentEventRouter = Router();
agentEventRouter.post('/events', requireAgent, asyncHandler(c.ingest));

// Web quản trị gọi: /api/v1/events
// shortcut: chưa có đăng nhập AD/LDAP, mở cho tới bước 10 của spec DLP.
export const eventRouter = Router();
eventRouter.get('/', asyncHandler(c.list));

// Web quản trị xem ảnh: /api/v1/screenshots/:id
export const screenshotRouter = Router();
screenshotRouter.get('/:id', asyncHandler(c.viewScreenshot));
