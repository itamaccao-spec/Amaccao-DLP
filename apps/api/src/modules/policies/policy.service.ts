import { randomBytes } from 'node:crypto';
import type { EffectivePolicy, PolicyContent, PolicyMode } from '@amaccao/shared';
import { policyRepository } from './policy.repository.js';
import type { CreatePolicyDto, SetModeDto } from './policy.schema.js';

const ENC_KEY = 'encryption_key';

// Khoá công ty để mã hoá file: sinh một lần rồi lưu lại, mọi máy dùng chung.
async function ensureEncryptionKey(): Promise<string> {
  const existing = await policyRepository.getSetting(ENC_KEY);
  if (existing) return existing;
  const key = randomBytes(32).toString('base64');
  await policyRepository.setSetting(ENC_KEY, key, 'system');
  return key;
}

const EMPTY_CONTENT: PolicyContent = {
  bannedExtensions: [],
  blockedApps: [],
  allowedDomains: [],
  blockedDomains: [],
  allowedPrinters: [],
  allowedUsbSerials: [],
  keywords: [],
  monitoring: {
    blockUsbWrite: false,
    logFileOps: false,
    logWebHistory: false,
    trackAppUsage: false,
    captureKeystrokes: false,
    captureClipboard: false,
    encryptOnSend: false,
    backupEditedFiles: false,
    screenWatermark: false,
  },
};

// Mặc định khi chưa đặt: chế độ chặn (an toàn), không có chính sách nào → version 0.
function normalizeMode(raw: string | null): PolicyMode {
  return raw === 'log_only' ? 'log_only' : 'block';
}

export const policyService = {
  list() {
    return policyRepository.listAll();
  },

  create(data: CreatePolicyDto) {
    return policyRepository.create(data.content, data.createdBy ?? null);
  },

  async getMode(): Promise<PolicyMode> {
    return normalizeMode(await policyRepository.getMode());
  },

  async setMode(data: SetModeDto): Promise<{ mode: PolicyMode }> {
    await policyRepository.setMode(data.mode, data.updatedBy ?? null);
    return { mode: data.mode };
  },

  // Phiên bản agent mới nhất server muốn các máy chạy (dùng cho tự cập nhật).
  getAgentVersion(): Promise<string | null> {
    return policyRepository.getSetting('latest_agent_version');
  },

  async setAgentVersion(version: string, updatedBy: string | null) {
    await policyRepository.setSetting('latest_agent_version', version, updatedBy);
    return { version };
  },

  // Tóm tắt cho heartbeat: phiên bản mới nhất + chế độ hiện tại.
  async getSummary(): Promise<{ policyVersion: number; mode: PolicyMode }> {
    const [latest, mode] = await Promise.all([policyRepository.getLatest(), policyService.getMode()]);
    return { policyVersion: latest?.id ?? 0, mode };
  },

  // Chính sách hiệu lực agent tải về (kèm khoá mã hoá — chỉ endpoint agent dùng).
  async getEffective(): Promise<EffectivePolicy> {
    const [latest, mode, encryptionKey] = await Promise.all([
      policyRepository.getLatest(),
      policyService.getMode(),
      ensureEncryptionKey(),
    ]);
    return { version: latest?.id ?? 0, mode, content: latest?.content ?? EMPTY_CONTENT, encryptionKey };
  },
};
