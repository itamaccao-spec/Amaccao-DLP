import { randomBytes, createHash, timingSafeEqual } from 'node:crypto';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/app-error.js';
import { deviceRepository } from './device.repository.js';
import { policyService } from '../policies/policy.service.js';
import type { EnrollDto, HeartbeatDto } from './device.schema.js';

function sha256(value: string) {
  return createHash('sha256').update(value).digest('hex');
}

// So sánh hash chống timing attack (cả hai đều 64 ký tự hex).
function hashEquals(a: string, b: string) {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}

export const deviceService = {
  // Đăng ký máy: trả về khoá dạng chữ MỘT LẦN DUY NHẤT, server chỉ giữ hash.
  async enroll(data: EnrollDto) {
    if (!hashEquals(sha256(data.enrollSecret), sha256(env.AGENT_ENROLL_SECRET))) {
      throw new AppError(401, 'Enroll secret không đúng');
    }
    const deviceKey = randomBytes(32).toString('hex');
    const device = await deviceRepository.create({
      hostname: data.hostname,
      adComputer: data.adComputer ?? null,
      osVersion: data.osVersion ?? null,
      agentVersion: data.agentVersion ?? null,
      keyHash: sha256(deviceKey),
    });
    return { deviceId: device.id, deviceKey };
  },

  // Xác thực agent từ cặp (deviceId, deviceKey). Ném 401 nếu sai.
  async verifyAgent(deviceId: number, deviceKey: string) {
    const device = await deviceRepository.findById(deviceId);
    if (!device || device.status !== 'active' || !hashEquals(device.keyHash, sha256(deviceKey))) {
      throw new AppError(401, 'Agent không hợp lệ hoặc đã bị thu hồi');
    }
    return device;
  },

  async heartbeat(deviceId: number, deviceKey: string, data: HeartbeatDto) {
    await deviceService.verifyAgent(deviceId, deviceKey);
    await deviceRepository.touch(deviceId, {
      ip: data.ip ?? null,
      lastUser: data.lastUser ?? null,
      agentVersion: data.agentVersion ?? null,
    });
    const [summary, latestAgentVersion] = await Promise.all([
      policyService.getSummary(),
      policyService.getAgentVersion(),
    ]);
    return { ...summary, latestAgentVersion };
  },

  listForAdmin() {
    return deviceRepository.findAllForAdmin();
  },
};
