import { Router } from 'express';
import { asyncHandler } from '../../utils/async-handler.js';
import { requireAgent } from './agent-auth.js';
import { deviceController as c } from './device.controller.js';

// Agent gọi: /api/v1/agent/*
export const agentRouter = Router();
agentRouter.post('/enroll', asyncHandler(c.enroll));
agentRouter.post('/heartbeat', asyncHandler(c.heartbeat));
agentRouter.get('/download', requireAgent, asyncHandler(c.download));

// Web quản trị gọi: /api/v1/devices
// shortcut: chưa có đăng nhập AD/LDAP, mở cho tới bước 10 của spec DLP.
export const deviceRouter = Router();
deviceRouter.get('/', asyncHandler(c.list));
