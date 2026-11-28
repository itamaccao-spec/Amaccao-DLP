import { reportRepository } from './report.repository.js';
import { monthRange } from './report.util.js';

export const reportService = {
  async monthly(month?: string) {
    const { from, to, label } = monthRange(month);
    const byChannel = await reportRepository.byChannel(from, to);
    const total = byChannel.reduce((sum, r) => sum + Number(r.total), 0);
    return { month: label, total, byChannel };
  },
};
