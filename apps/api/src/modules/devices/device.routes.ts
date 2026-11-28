import { Router, raw } from 'express';
import { asyncHandler } from '../../utils/async-handler.js';
import { requireAgent } from './agent-auth.js';
import { deviceController as c } from './device.controller.js';

// Agent gọi: /api/v1/agent/*
export const agentRouter = Router();
agentRouter.post('/enroll', asyncHandler(c.enroll));
agentRouter.post('/heartbeat', asyncHandler(c.heartbeat));
agentRouter.get('/download', requireAgent, asyncHandler(c.download));
agentRouter.get('/commands', requireAgent, asyncHandler(c.commands));
agentRouter.post('/live-frame', requireAgent, raw({ type: 'image/jpeg', limit: '5mb' }), asyncHandler(c.liveFrame));

// Web quản trị gọi: /api/v1/devices
export const deviceRouter = Router();
deviceRouter.get('/', asyncHandler(c.list));
deviceRouter.put('/:id', asyncHandler(c.update));
deviceRouter.post('/:id/live', asyncHandler(c.requestLive));
deviceRouter.get('/:id/frame', asyncHandler(c.getFrame));
