import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middlewares/error-handler.js';
import { healthRouter } from './modules/health/health.routes.js';
import { employeeRouter } from './modules/employees/employee.routes.js';
import { agentRouter, deviceRouter } from './modules/devices/device.routes.js';
import {
  agentPolicyRouter,
  policyRouter,
  settingsRouter,
} from './modules/policies/policy.routes.js';

export function createApp() {
  const app = express();
  app.use(cors({ origin: env.CORS_ORIGIN }));
  app.use(express.json());

  // Đăng ký route của các module ở đây
  app.use('/api/v1/health', healthRouter);
  app.use('/api/v1/employees', employeeRouter);
  app.use('/api/v1/agent', agentRouter);
  app.use('/api/v1/agent', agentPolicyRouter);
  app.use('/api/v1/devices', deviceRouter);
  app.use('/api/v1/policies', policyRouter);
  app.use('/api/v1/settings', settingsRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
