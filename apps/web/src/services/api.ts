import type {
  ApiResponse,
  Activity,
  AuditLog,
  Backup,
  Command,
  CreateEmployeeInput,
  Employee,
  Device,
  DlpEvent,
  Inventory,
  MonthlyReport,
  Policy,
  PolicyContent,
  PolicyMode,
  Trend,
} from '@amaccao/shared';

// Nơi DUY NHẤT frontend gọi backend.
const BASE = '/api/v1';
const TOKEN_KEY = 'dlp_token';

export const auth = {
  token: () => localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = auth.token();
  const res = await fetch(BASE + path, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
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
    update: (id: number, data: { department?: string | null; company?: string | null }) =>
      request<Device>(`/devices/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    requestLive: (id: number) => request<{ until: number }>(`/devices/${id}/live`, { method: 'POST' }),
    // Khung hình mới nhất. shortcut: <img> không gửi được token; production cần token qua cookie/param.
    frameUrl: (id: number) => `${BASE}/devices/${id}/frame`,
  },
  events: {
    list: () => request<DlpEvent[]>('/events'),
    // Ảnh tải trực tiếp (không qua helper JSON); server trả file.
    screenshotUrl: (id: number) => `${BASE}/screenshots/${id}`,
  },
  activities: {
    list: (type?: string) =>
      request<Activity[]>(`/activities${type ? `?type=${encodeURIComponent(type)}` : ''}`),
  },
  commands: {
    enqueue: (deviceId: number, type: string, args?: Record<string, unknown>) =>
      request<Command>('/commands', { method: 'POST', body: JSON.stringify({ deviceId, type, args }) }),
    list: (deviceId: number) => request<Command[]>(`/commands?deviceId=${deviceId}`),
  },
  inventory: {
    get: (deviceId: number) => request<Inventory | null>(`/inventory?deviceId=${deviceId}`),
  },
  backups: {
    list: (deviceId: number) => request<Backup[]>(`/backups?deviceId=${deviceId}`),
    downloadUrl: (id: number) => `${BASE}/backups/${id}/download`,
  },
  policies: {
    list: () => request<Policy[]>('/policies'),
    create: (content: PolicyContent) =>
      request<Policy>('/policies', { method: 'POST', body: JSON.stringify({ content }) }),
    getMode: () => request<{ mode: PolicyMode }>('/settings/mode'),
    setMode: (mode: PolicyMode) =>
      request<{ mode: PolicyMode }>('/settings/mode', {
        method: 'PUT',
        body: JSON.stringify({ mode }),
      }),
  },
  audit: {
    list: () => request<AuditLog[]>('/audit'),
  },
  reports: {
    monthly: (month: string) => request<MonthlyReport>(`/reports/monthly?month=${month}`),
    trend: (days = 14) => request<Trend>(`/reports/trend?days=${days}`),
  },
  maintenance: {
    cleanup: () =>
      request<{ deletedScreenshots: number; deletedEvents: number }>('/maintenance/cleanup', {
        method: 'POST',
      }),
  },
  session: {
    login: (username: string, password: string) =>
      request<{ token: string; user: { username: string } }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      }),
  },
};
