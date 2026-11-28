import { Router } from 'express';
import { asyncHandler } from '../../utils/async-handler.js';
import { requireAgent } from '../devices/agent-auth.js';
import { inventoryController as c } from './inventory.controller.js';

// Agent gửi: /api/v1/agent/inventory
export const agentInventoryRouter = Router();
agentInventoryRouter.post('/inventory', requireAgent, asyncHandler(c.save));

// Web quản trị: /api/v1/inventory?deviceId=
export const inventoryRouter = Router();
inventoryRouter.get('/', asyncHandler(c.get));
