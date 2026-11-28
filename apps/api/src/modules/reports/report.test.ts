import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';

process.env.REQUIRE_ADMIN = 'false';

vi.mock('./report.repository.js', () => ({
  reportRepository: { byChannel: vi.fn(), byDay: vi.fn() },
}));
vi.mock('../maintenance/maintenance.repository.js', () => ({
  maintenanceRepository: {
    screenshotsBefore: vi.fn(),
    deleteScreenshotsBefore: vi.fn(),
    deleteEventsBefore: vi.fn(),
    deleteActivitiesBefore: vi.fn(),
    backupsBefore: vi.fn().mockResolvedValue([]),
    deleteBackupsBefore: vi.fn(),
  },
}));
vi.mock('node:fs/promises', () => ({ unlink: vi.fn().mockResolvedValue(undefined) }));

const { reportRepository } = await import('./report.repository.js');
const { maintenanceRepository } = await import('../maintenance/maintenance.repository.js');
const { createApp } = await import('../../app.js');
const app = createApp();

describe('reports + maintenance', () => {
  it('GET /reports/monthly tổng hợp theo kênh', async () => {
    vi.mocked(reportRepository.byChannel).mockResolvedValue([
      { channel: 'usb', action: 'blocked', total: 3 },
      { channel: 'app', action: 'blocked', total: 2 },
    ] as never);
    const res = await request(app).get('/api/v1/reports/monthly?month=2026-11');
    expect(res.status).toBe(200);
    expect(res.body.data.month).toBe('2026-11');
    expect(res.body.data.total).toBe(5);
    expect(res.body.data.byChannel).toHaveLength(2);
  });

  it('GET /reports/trend trả điểm theo ngày', async () => {
    vi.mocked(reportRepository.byDay).mockResolvedValue([
      { day: '2026-11-27', total: 4 },
      { day: '2026-11-28', total: 1 },
    ] as never);
    const res = await request(app).get('/api/v1/reports/trend?days=7');
    expect(res.status).toBe(200);
    expect(res.body.data.points).toHaveLength(2);
    expect(res.body.data.points[0]).toEqual({ day: '2026-11-27', total: 4 });
  });

  it('POST /maintenance/cleanup xoá ảnh + sự kiện quá hạn', async () => {
    vi.mocked(maintenanceRepository.screenshotsBefore).mockResolvedValue([
      { id: 1, filePath: '/x/a.jpg' },
    ] as never);
    vi.mocked(maintenanceRepository.deleteScreenshotsBefore).mockResolvedValue([{ id: 1 }] as never);
    vi.mocked(maintenanceRepository.deleteEventsBefore).mockResolvedValue([{ id: 7 }, { id: 8 }] as never);
    vi.mocked(maintenanceRepository.deleteActivitiesBefore).mockResolvedValue([{ id: 9 }] as never);
    const res = await request(app).post('/api/v1/maintenance/cleanup');
    expect(res.status).toBe(200);
    expect(res.body.data.deletedScreenshots).toBe(1);
    expect(res.body.data.deletedEvents).toBe(2);
  });
});
