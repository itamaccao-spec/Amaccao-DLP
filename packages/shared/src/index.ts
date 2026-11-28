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

// DLP: máy nhân viên đã cài agent (bản web quản trị thấy, không có keyHash).
export interface Device {
  id: number;
  hostname: string;
  adComputer: string | null;
  lastUser: string | null;
  osVersion: string | null;
  agentVersion: string | null;
  ip: string | null;
  status: string; // 'active' | 'revoked'
  lastSeenAt: string | null;
  enrolledAt: string;
}
