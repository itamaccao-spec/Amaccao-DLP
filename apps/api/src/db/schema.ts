import { pgTable, serial, varchar, timestamp, jsonb, integer } from 'drizzle-orm/pg-core';
import type { PolicyContent } from '@amaccao/shared';

// Khai báo bảng. Sửa xong chạy: npm run db:generate --workspace=apps/api
export const employees = pgTable('employees', {
  id: serial('id').primaryKey(),
  code: varchar('code', { length: 20 }).notNull().unique(),
  fullName: varchar('full_name', { length: 150 }).notNull(),
  email: varchar('email', { length: 150 }),
  department: varchar('department', { length: 100 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// DLP: máy nhân viên đã cài agent. Mỗi máy một khoá riêng (chỉ lưu hash).
export const devices = pgTable('devices', {
  id: serial('id').primaryKey(),
  hostname: varchar('hostname', { length: 150 }).notNull(),
  adComputer: varchar('ad_computer', { length: 150 }),
  lastUser: varchar('last_user', { length: 150 }),
  osVersion: varchar('os_version', { length: 100 }),
  agentVersion: varchar('agent_version', { length: 50 }),
  ip: varchar('ip', { length: 45 }),
  department: varchar('department', { length: 100 }), // phòng/ban
  company: varchar('company', { length: 100 }), // công ty/chi nhánh
  keyHash: varchar('key_hash', { length: 64 }).notNull(),
  status: varchar('status', { length: 20 }).notNull().default('active'), // active | revoked
  lastSeenAt: timestamp('last_seen_at'),
  enrolledAt: timestamp('enrolled_at').defaultNow().notNull(),
});

// DLP: các phiên bản chính sách. Chỉ thêm bản mới, không sửa bản cũ. id = số phiên bản.
export const policies = pgTable('policies', {
  id: serial('id').primaryKey(),
  content: jsonb('content').$type<PolicyContent>().notNull(),
  createdBy: varchar('created_by', { length: 150 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// DLP: cấu hình key/value. Dùng cho công tắc khẩn cấp (global_mode = block | log_only).
export const settings = pgTable('settings', {
  key: varchar('key', { length: 50 }).primaryKey(),
  value: varchar('value', { length: 200 }).notNull(),
  updatedBy: varchar('updated_by', { length: 150 }),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// DLP: sự kiện vi phạm/ghi nhận do agent gửi lên.
export const events = pgTable('events', {
  id: serial('id').primaryKey(),
  deviceId: integer('device_id').notNull(),
  username: varchar('username', { length: 150 }),
  occurredAt: timestamp('occurred_at').notNull(),
  channel: varchar('channel', { length: 20 }).notNull(), // usb|app|print|web|email|software|av
  action: varchar('action', { length: 10 }).notNull(), // blocked|logged
  rule: varchar('rule', { length: 150 }),
  detail: jsonb('detail').$type<Record<string, unknown>>(),
  screenshotId: integer('screenshot_id'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// DLP: nhật ký kiểm toán cho thao tác quản trị nhạy cảm (sửa chính sách, xem ảnh, gạt công tắc...).
export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  actor: varchar('actor', { length: 150 }).notNull(),
  action: varchar('action', { length: 60 }).notNull(),
  target: varchar('target', { length: 150 }),
  detail: jsonb('detail').$type<Record<string, unknown>>(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// DLP: nhật ký hoạt động thụ động (log liên tục, khác "sự kiện vi phạm"): thao tác file,
// lịch sử web, thời lượng app, idle, gõ phím, clipboard... Lượng lớn nên tách bảng riêng.
export const activities = pgTable('activities', {
  id: serial('id').primaryKey(),
  deviceId: integer('device_id').notNull(),
  username: varchar('username', { length: 150 }),
  occurredAt: timestamp('occurred_at').notNull(),
  type: varchar('type', { length: 30 }).notNull(), // file_op|web_history|app_usage|idle|keystroke|clipboard
  data: jsonb('data').$type<Record<string, unknown>>(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// DLP: bản backup tài liệu nhân viên sửa. File trên ổ đĩa, DB giữ đường dẫn.
export const backups = pgTable('backups', {
  id: serial('id').primaryKey(),
  deviceId: integer('device_id').notNull(),
  username: varchar('username', { length: 150 }),
  origPath: varchar('orig_path', { length: 400 }).notNull(),
  filePath: varchar('file_path', { length: 400 }).notNull(),
  size: integer('size').notNull(),
  backedAt: timestamp('backed_at').defaultNow().notNull(),
});

// DLP: kiểm kê phần cứng/phần mềm của máy (một dòng mỗi máy, cập nhật đè).
export const inventories = pgTable('inventories', {
  deviceId: integer('device_id').primaryKey(),
  hardware: jsonb('hardware').$type<Record<string, unknown>>(),
  software: jsonb('software').$type<unknown[]>(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// DLP: hàng đợi lệnh điều khiển từ xa. Agent poll, thực thi rồi ghi kết quả.
export const commands = pgTable('commands', {
  id: serial('id').primaryKey(),
  deviceId: integer('device_id').notNull(),
  type: varchar('type', { length: 30 }).notNull(), // lock|logoff|shutdown|restart|message|run|list_procs|kill_proc
  args: jsonb('args').$type<Record<string, unknown>>(),
  status: varchar('status', { length: 20 }).notNull().default('pending'), // pending|done|failed
  result: varchar('result', { length: 2000 }),
  createdBy: varchar('created_by', { length: 150 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  doneAt: timestamp('done_at'),
});

// DLP: ảnh màn hình bằng chứng. File nằm trên ổ đĩa server, DB chỉ giữ đường dẫn.
export const screenshots = pgTable('screenshots', {
  id: serial('id').primaryKey(),
  eventId: integer('event_id'),
  filePath: varchar('file_path', { length: 300 }).notNull(),
  size: integer('size').notNull(),
  takenAt: timestamp('taken_at').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
