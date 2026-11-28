import type { Request, Response } from 'express';
import { ok, created } from '../../utils/response.js';
import { auditService } from '../audit/audit.service.js';
import { policyService } from './policy.service.js';
import { createPolicySchema, setModeSchema, setAgentVersionSchema } from './policy.schema.js';

export const policyController = {
  // Agent tải chính sách hiệu lực
  async getEffective(_req: Request, res: Response) {
    ok(res, await policyService.getEffective());
  },

  // Web quản trị
  async list(_req: Request, res: Response) {
    ok(res, await policyService.list());
  },

  async create(req: Request, res: Response) {
    const data = createPolicySchema.parse(req.body);
    const policy = await policyService.create(data);
    await auditService.record(res.locals.admin, 'policy.create', `policy#${policy?.id}`);
    created(res, policy);
  },

  async getMode(_req: Request, res: Response) {
    ok(res, { mode: await policyService.getMode() });
  },

  async setMode(req: Request, res: Response) {
    const data = setModeSchema.parse(req.body);
    const result = await policyService.setMode(data);
    await auditService.record(res.locals.admin, 'settings.mode', null, { mode: data.mode });
    ok(res, result);
  },

  async getAgentVersion(_req: Request, res: Response) {
    ok(res, { version: await policyService.getAgentVersion() });
  },

  async setAgentVersion(req: Request, res: Response) {
    const version = setAgentVersionSchema.parse(req.body).version;
    const result = await policyService.setAgentVersion(version, res.locals.admin);
    await auditService.record(res.locals.admin, 'settings.agentVersion', null, { version });
    ok(res, result);
  },
};
