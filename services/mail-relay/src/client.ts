import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { config } from './config.js';

// Relay tự đăng ký như một "thiết bị" để tái dùng xác thực + endpoint sự kiện của agent.
export interface Identity {
  deviceId: number;
  deviceKey: string;
}

interface ApiResponse<T> {
  success: boolean;
  data: T | null;
  error: { message: string } | null;
}

async function call<T>(path: string, token: string | null, body?: unknown): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(config.dlpServerUrl + path, {
    method: body ? 'POST' : 'GET',
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = (await res.json()) as ApiResponse<T>;
  if (!res.ok || !json.success || json.data === null) {
    throw new Error(json.error?.message ?? `Lỗi gọi ${path}`);
  }
  return json.data;
}

export async function ensureIdentity(): Promise<Identity> {
  try {
    return JSON.parse(await readFile(config.statePath, 'utf8')) as Identity;
  } catch {
    const data = await call<{ deviceId: number; deviceKey: string }>('/api/v1/agent/enroll', null, {
      enrollSecret: config.enrollSecret,
      hostname: 'mail-relay',
      osVersion: 'smtp-relay',
      agentVersion: '1.0.0',
    });
    const id: Identity = { deviceId: data.deviceId, deviceKey: data.deviceKey };
    await mkdir(dirname(config.statePath), { recursive: true });
    await writeFile(config.statePath, JSON.stringify(id));
    return id;
  }
}

export interface EffectivePolicy {
  version: number;
  mode: 'block' | 'log_only';
  content: { bannedExtensions?: string[]; monitoring?: { encryptOnSend?: boolean } };
  encryptionKey?: string;
}

export function getPolicy(id: Identity): Promise<EffectivePolicy> {
  return call<EffectivePolicy>('/api/v1/agent/policy', `${id.deviceId}.${id.deviceKey}`);
}

export function reportEmail(
  id: Identity,
  action: 'blocked' | 'logged',
  rule: string,
  detail: Record<string, unknown>,
): Promise<unknown> {
  return call('/api/v1/agent/events', `${id.deviceId}.${id.deviceKey}`, {
    events: [{ occurredAt: new Date().toISOString(), channel: 'email', action, rule, detail }],
  });
}
