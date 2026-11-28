import { reportRepository } from './report.repository.js';
import { monthRange, cutoffDaysAgo } from './report.util.js';

export const reportService = {
  async monthly(month?: string) {
    const { from, to, label } = monthRange(month);
    const byChannel = await reportRepository.byChannel(from, to);
    const total = byChannel.reduce((sum, r) => sum + Number(r.total), 0);
    return { month: label, total, byChannel };
  },

  // Xu hướng theo ngày trong N ngày gần nhất (cho biểu đồ, báo cáo ngày/tuần).
  async trend(days = 14) {
    const to = new Date();
    const from = cutoffDaysAgo(days, to);
    const rows = await reportRepository.byDay(from, to);
    return { days, points: rows.map((r) => ({ day: r.day, total: Number(r.total) })) };
  },
};
