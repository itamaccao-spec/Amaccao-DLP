import type { Request, Response } from 'express';
import { ok, created } from '../../utils/response.js';
import { employeeService } from './employee.service.js';
import { createEmployeeSchema, updateEmployeeSchema, idParamSchema } from './employee.schema.js';

// Controller: đọc request → validate → gọi service → trả response.
export const employeeController = {
  async list(_req: Request, res: Response) {
    ok(res, await employeeService.list());
  },

  async get(req: Request, res: Response) {
    const { id } = idParamSchema.parse(req.params);
    ok(res, await employeeService.get(id));
  },

  async create(req: Request, res: Response) {
    const data = createEmployeeSchema.parse(req.body);
    created(res, await employeeService.create(data));
  },

  async update(req: Request, res: Response) {
    const { id } = idParamSchema.parse(req.params);
    const data = updateEmployeeSchema.parse(req.body);
    ok(res, await employeeService.update(id, data));
  },

  async remove(req: Request, res: Response) {
    const { id } = idParamSchema.parse(req.params);
    await employeeService.remove(id);
    ok(res, { id });
  },
};
