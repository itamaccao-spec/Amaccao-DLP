import { Router } from 'express';
import { asyncHandler } from '../../utils/async-handler.js';
import { policyController as c } from './policy.controller.js';

// Agent gọi: /api/v1/agent/policy
export const agentPolicyRouter = Router();
agentPolicyRouter.get('/policy', asyncHandler(c.getEffective));

// Web quản trị. shortcut: chưa có đăng nhập AD/LDAP, mở cho tới bước 10 của spec DLP.
export const policyRouter = Router();
policyRouter.get('/', asyncHandler(c.list));
policyRouter.post('/', asyncHandler(c.create));

// Công tắc khẩn cấp + phiên bản agent mới nhất: /api/v1/settings/*
export const settingsRouter = Router();
settingsRouter.get('/mode', asyncHandler(c.getMode));
settingsRouter.put('/mode', asyncHandler(c.setMode));
settingsRouter.get('/agent-version', asyncHandler(c.getAgentVersion));
settingsRouter.put('/agent-version', asyncHandler(c.setAgentVersion));
