// Type dùng chung giữa frontend và backend.
// Đổi ở đây thì cả hai bên cùng được TypeScript kiểm tra.

export interface ApiError {
  message: string;
  details?: unknown;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T | null;
  error: ApiError | null;
}

export interface Employee {
  id: number;
  code: string;
  fullName: string;
  email: string | null;
  department: string | null;
  createdAt: string;
}

export type CreateEmployeeInput = Pick<Employee, 'code' | 'fullName'> &
  Partial<Pick<Employee, 'email' | 'department'>>;

// DLP: chế độ áp dụng chính sách. log_only = công tắc khẩn cấp, chỉ ghi không chặn.
export type PolicyMode = 'block' | 'log_only';

// DLP: nội dung một phiên bản chính sách (các danh sách agent dùng để chặn).
export interface PolicyContent {
  bannedExtensions: string[]; // đuôi file cấm: docx, pdf, xml...
  blockedApps: string[]; // tên tiến trình bị tắt: zalo.exe...
  allowedDomains: string[]; // domain được ra Internet (allowlist tầng mạng/proxy)
  blockedDomains: string[]; // domain agent chặn tại máy qua file hosts
  allowedPrinters: string[]; // máy in được phép
  allowedUsbSerials: string[]; // serial USB được phép (ngoại lệ); còn lại bị chặn
  keywords: string[]; // từ khoá nhạy cảm để cảnh báo
  monitoring: MonitoringFlags;
}

// DLP: cờ bật/tắt tính năng giám sát thụ động. Loại nhạy cảm mặc định tắt.
export interface MonitoringFlags {
  blockUsbWrite: boolean;
  logFileOps: boolean;
  logWebHistory: boolean;
  trackAppUsage: boolean;
  captureKeystrokes: boolean;
  captureClipboard: boolean;
  encryptOnSend: boolean; // mã hoá file khi gửi ra ngoài (USB/email)
  backupEditedFiles: boolean; // tự backup tài liệu nhân viên sửa
  screenWatermark: boolean; // dán watermark lên màn hình
}

// DLP: chính sách hiệu lực agent tải về.
export interface EffectivePolicy {
  version: number;
  mode: PolicyMode;
  content: PolicyContent;
  encryptionKey: string; // khoá công ty (base64) để mã hoá/giải mã file; chỉ gửi cho agent
}

export interface Policy {
  id: number;
  content: PolicyContent;
  createdBy: string | null;
  createdAt: string;
}

// DLP: một dòng nhật ký hoạt động thụ động.
export interface Activity {
  id: number;
  deviceId: number;
  username: string | null;
  occurredAt: string;
  type: string;
  data: Record<string, unknown> | null;
  createdAt: string;
}

// DLP: báo cáo theo tháng.
export interface MonthlyReport {
  month: string;
  total: number;
  byChannel: { channel: string; action: string; total: number }[];
}

// DLP: xu hướng sự kiện theo ngày.
export interface Trend {
  days: number;
  points: { day: string; total: number }[];
}

// DLP: một bản backup tài liệu.
export interface Backup {
  id: number;
  deviceId: number;
  username: string | null;
  origPath: string;
  size: number;
  backedAt: string;
}

// DLP: kiểm kê phần cứng/phần mềm một máy.
export interface Inventory {
  deviceId: number;
  hardware: Record<string, unknown> | null;
  software: Record<string, unknown>[] | null;
  updatedAt: string;
}

// DLP: một lệnh điều khiển từ xa.
export interface Command {
  id: number;
  deviceId: number;
  type: string;
  args: Record<string, unknown> | null;
  status: string; // pending|done|failed
  result: string | null;
  createdBy: string | null;
  createdAt: string;
  doneAt: string | null;
}

// DLP: một dòng nhật ký kiểm toán thao tác quản trị.
export interface AuditLog {
  id: number;
  actor: string;
  action: string;
  target: string | null;
  detail: Record<string, unknown> | null;
  createdAt: string;
}

// DLP: kênh và loại hành động của một sự kiện.
export type EventChannel = 'usb' | 'app' | 'print' | 'web' | 'email' | 'software' | 'av';
export type EventAction = 'blocked' | 'logged';

// DLP: một sự kiện vi phạm/ghi nhận (bản web quản trị thấy).
export interface DlpEvent {
  id: number;
  deviceId: number;
  username: string | null;
  occurredAt: string;
  channel: string;
  action: string;
  rule: string | null;
  detail: Record<string, unknown> | null;
  screenshotId: number | null;
  createdAt: string;
}

// DLP: máy nhân viên đã cài agent (bản web quản trị thấy, không có keyHash).
export interface Device {
  id: number;
  hostname: string;
  adComputer: string | null;
  lastUser: string | null;
  osVersion: string | null;
  agentVersion: string | null;
  ip: string | null;
  department: string | null; // phòng/ban
  company: string | null; // công ty/chi nhánh
  status: string; // 'active' | 'revoked'
  lastSeenAt: string | null;
  enrolledAt: string;
}
