import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';

process.env.REQUIRE_ADMIN = 'false';

vi.mock('../devices/device.service.js', () => ({
  deviceService: { verifyAgent: vi.fn().mockResolvedValue({ id: 1, status: 'active' }) },
}));
vi.mock('./activity.repository.js', () => ({
  activityRepository: { createMany: vi.fn(), listForAdmin: vi.fn() },
}));

const { activityRepository: repo } = await import('./activity.repository.js');
const { createApp } = await import('../../app.js');
const app = createApp();

const AUTH = 'Bearer 1.devkey';

describe('API activities', () => {
  beforeEach(() => vi.clearAllMocks());

  it('POST /agent/activities ghi lô, trả số lượng', async () => {
    vi.mocked(repo.createMany).mockResolvedValue([{ id: 1 }, { id: 2 }] as never);
    const res = await request(app)
      .post('/api/v1/agent/activities')
      .set('Authorization', AUTH)
      .send({
        username: 'nv.test',
        items: [
          { occurredAt: '2026-11-28T03:00:00Z', type: 'app_usage', data: { app: 'word.exe', seconds: 60 } },
          { occurredAt: '2026-11-28T03:01:00Z', type: 'web_history', data: { url: 'vnexpress.net' } },
        ],
      });
    expect(res.status).toBe(201);
    expect(res.body.data.count).toBe(2);
    expect(vi.mocked(repo.createMany).mock.calls[0][0][0]).toMatchObject({ deviceId: 1, username: 'nv.test' });
  });

  it('POST /agent/activities 400 khi type sai', async () => {
    const res = await request(app)
      .post('/api/v1/agent/activities')
      .set('Authorization', AUTH)
      .send({ items: [{ occurredAt: '2026-11-28T03:00:00Z', type: 'bậy' }] });
    expect(res.status).toBe(400);
    expect(repo.createMany).not.toHaveBeenCalled();
  });

  it('GET /activities trả danh sách', async () => {
    vi.mocked(repo.listForAdmin).mockResolvedValue([{ id: 1, type: 'app_usage' }] as never);
    const res = await request(app).get('/api/v1/activities?type=app_usage');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(vi.mocked(repo.listForAdmin).mock.calls[0][0]).toBe('app_usage');
  });
});
