import { Router } from 'express';
import { asyncHandler } from '../../utils/async-handler.js';
import { requireAgent } from '../devices/agent-auth.js';
import { commandController as c } from './command.controller.js';

// Agent báo kết quả: /api/v1/agent/commands/:id/result
export const agentCommandRouter = Router();
agentCommandRouter.post('/commands/:id/result', requireAgent, asyncHandler(c.result));

// Web quản trị: /api/v1/commands
export const commandRouter = Router();
commandRouter.post('/', asyncHandler(c.enqueue));
commandRouter.get('/', asyncHandler(c.list));
