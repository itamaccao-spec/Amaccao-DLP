import type { EffectivePolicy, PolicyContent, PolicyMode } from '@amaccao/shared';
import { policyRepository } from './policy.repository.js';
import type { CreatePolicyDto, SetModeDto } from './policy.schema.js';

const EMPTY_CONTENT: PolicyContent = {
  bannedExtensions: [],
  blockedApps: [],
  allowedDomains: [],
  blockedDomains: [],
  allowedPrinters: [],
  allowedUsbSerials: [],
  monitoring: {
    blockUsbWrite: false,
    logFileOps: false,
    logWebHistory: false,
    trackAppUsage: false,
    captureKeystrokes: false,
    captureClipboard: false,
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

  // Chính sách hiệu lực agent tải về.
  async getEffective(): Promise<EffectivePolicy> {
    const [latest, mode] = await Promise.all([policyRepository.getLatest(), policyService.getMode()]);
    return { version: latest?.id ?? 0, mode, content: latest?.content ?? EMPTY_CONTENT };
  },
};
