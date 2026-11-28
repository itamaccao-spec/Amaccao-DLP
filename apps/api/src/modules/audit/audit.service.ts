import { auditRepository } from './audit.repository.js';

export const auditService = {
  // Ghi nhật ký kiểm toán. Lỗi audit KHÔNG được làm hỏng nghiệp vụ chính.
  async record(actor: string, action: string, target: string | null, detail?: Record<string, unknown>) {
    try {
      await auditRepository.create({ actor, action, target, detail: detail ?? null });
    } catch {
      /* nuốt lỗi audit */
    }
  },

  list() {
    return auditRepository.list();
  },
};
