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
