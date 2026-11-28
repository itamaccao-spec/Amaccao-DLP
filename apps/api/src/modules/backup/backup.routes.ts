import { Router } from 'express';
import { asyncHandler } from '../../utils/async-handler.js';
import { requireAgent } from '../devices/agent-auth.js';
import { backupController as c } from './backup.controller.js';

// Agent gửi: /api/v1/agent/backup
export const agentBackupRouter = Router();
agentBackupRouter.post('/backup', requireAgent, asyncHandler(c.save));

// Web quản trị: /api/v1/backups
export const backupRouter = Router();
backupRouter.get('/', asyncHandler(c.list));
backupRouter.get('/:id/download', asyncHandler(c.download));
