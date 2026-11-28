import type {
  ApiResponse,
  CreateEmployeeInput,
  Employee,
  Device,
  DlpEvent,
  Policy,
  PolicyMode,
} from '@amaccao/shared';

// Nơi DUY NHẤT frontend gọi backend.
const BASE = '/api/v1';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(BASE + path, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  const body = (await res.json()) as ApiResponse<T>;
  if (!body.success) throw new Error(body.error?.message ?? 'Có lỗi xảy ra');
  return body.data as T;
}

export const api = {
  employees: {
    list: () => request<Employee[]>('/employees'),
    create: (data: CreateEmployeeInput) =>
      request<Employee>('/employees', { method: 'POST', body: JSON.stringify(data) }),
    remove: (id: number) => request<{ id: number }>(`/employees/${id}`, { method: 'DELETE' }),
  },
  devices: {
    list: () => request<Device[]>('/devices'),
  },
  events: {
    list: () => request<DlpEvent[]>('/events'),
    // Ảnh tải trực tiếp (không qua helper JSON); server trả file.
    screenshotUrl: (id: number) => `${BASE}/screenshots/${id}`,
  },
  policies: {
    list: () => request<Policy[]>('/policies'),
    getMode: () => request<{ mode: PolicyMode }>('/settings/mode'),
    setMode: (mode: PolicyMode) =>
      request<{ mode: PolicyMode }>('/settings/mode', {
        method: 'PUT',
        body: JSON.stringify({ mode }),
      }),
  },
};
