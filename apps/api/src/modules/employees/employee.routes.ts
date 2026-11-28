import { Router } from 'express';
import { asyncHandler } from '../../utils/async-handler.js';
import { employeeController as c } from './employee.controller.js';

export const employeeRouter = Router();

employeeRouter.get('/', asyncHandler(c.list));
employeeRouter.get('/:id', asyncHandler(c.get));
employeeRouter.post('/', asyncHandler(c.create));
employeeRouter.patch('/:id', asyncHandler(c.update));
employeeRouter.delete('/:id', asyncHandler(c.remove));
