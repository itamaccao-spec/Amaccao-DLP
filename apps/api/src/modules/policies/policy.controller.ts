import type { Request, Response } from 'express';
import { ok, created } from '../../utils/response.js';
import { policyService } from './policy.service.js';
import { createPolicySchema, setModeSchema } from './policy.schema.js';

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
    created(res, await policyService.create(data));
  },

  async getMode(_req: Request, res: Response) {
    ok(res, { mode: await policyService.getMode() });
  },

  async setMode(req: Request, res: Response) {
    const data = setModeSchema.parse(req.body);
    ok(res, await policyService.setMode(data));
  },
};
