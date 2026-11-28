import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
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
import {
  agentEventRouter,
  eventRouter,
  screenshotRouter,
} from './modules/events/event.routes.js';
import { agentActivityRouter, activityRouter } from './modules/activities/activity.routes.js';
import { agentCommandRouter, commandRouter } from './modules/commands/command.routes.js';
import { agentInventoryRouter, inventoryRouter } from './modules/inventory/inventory.routes.js';
import { agentBackupRouter, backupRouter } from './modules/backup/backup.routes.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { downloadRouter } from './modules/download/download.routes.js';
import { auditRouter } from './modules/audit/audit.routes.js';
import { reportRouter } from './modules/reports/report.routes.js';
import { maintenanceRouter } from './modules/maintenance/maintenance.routes.js';
import { requireAdmin } from './middlewares/require-admin.js';

export function createApp() {
  const app = express();
  app.use(cors({ origin: env.CORS_ORIGIN }));
  // Giới hạn 10mb để chứa lô sự kiện kèm ảnh màn hình vi phạm (base64).
  app.use(express.json({ limit: '10mb' }));

  // Công khai: health, đăng nhập quản trị
  app.use('/api/v1/health', healthRouter);
  app.use('/api/v1/auth', authRouter);
  app.use('/download', downloadRouter); // tải gói agent công khai (có khoá) cho máy ở xa

  // Agent dùng xác thực riêng (Bearer <deviceId>.<key>)
  app.use('/api/v1/agent', agentRouter);
  app.use('/api/v1/agent', agentPolicyRouter);
  app.use('/api/v1/agent', agentEventRouter);
  app.use('/api/v1/agent', agentActivityRouter);
  app.use('/api/v1/agent', agentCommandRouter);
  app.use('/api/v1/agent', agentInventoryRouter);
  app.use('/api/v1/agent', agentBackupRouter);

  // API quản trị: bắt buộc đăng nhập khi REQUIRE_ADMIN=true
  app.use('/api/v1/employees', requireAdmin, employeeRouter);
  app.use('/api/v1/devices', requireAdmin, deviceRouter);
  app.use('/api/v1/policies', requireAdmin, policyRouter);
  app.use('/api/v1/settings', requireAdmin, settingsRouter);
  app.use('/api/v1/events', requireAdmin, eventRouter);
  app.use('/api/v1/activities', requireAdmin, activityRouter);
  app.use('/api/v1/commands', requireAdmin, commandRouter);
  app.use('/api/v1/inventory', requireAdmin, inventoryRouter);
  app.use('/api/v1/backups', requireAdmin, backupRouter);
  app.use('/api/v1/screenshots', requireAdmin, screenshotRouter);
  app.use('/api/v1/audit', requireAdmin, auditRouter);
  app.use('/api/v1/reports', requireAdmin, reportRouter);
  app.use('/api/v1/maintenance', requireAdmin, maintenanceRouter);

  // Production: phục vụ luôn web đã build (SPA) từ cùng tiến trình. Dev thì WEB_DIR không tồn tại -> bỏ qua.
  const webDir = resolve(env.WEB_DIR);
  if (existsSync(webDir)) {
    app.use(express.static(webDir));
    app.use((req, res, next) => {
      if (req.method === 'GET' && !req.path.startsWith('/api')) {
        res.sendFile(resolve(webDir, 'index.html'));
      } else {
        next();
      }
    });
  }

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
