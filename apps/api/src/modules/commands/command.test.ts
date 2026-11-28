import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';

process.env.REQUIRE_ADMIN = 'false';

vi.mock('../devices/device.service.js', () => ({
  deviceService: { verifyAgent: vi.fn().mockResolvedValue({ id: 1, status: 'active' }) },
}));
vi.mock('./command.repository.js', () => ({
  commandRepository: {
    create: vi.fn(),
    pendingForDevice: vi.fn(),
    markResult: vi.fn(),
    listForDevice: vi.fn(),
  },
}));

const { commandRepository: repo } = await import('./command.repository.js');
const { createApp } = await import('../../app.js');
const app = createApp();

describe('API commands (điều khiển từ xa)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('POST /commands ra lệnh cho máy', async () => {
    vi.mocked(repo.create).mockResolvedValue({ id: 9, type: 'shutdown' } as never);
    const res = await request(app).post('/api/v1/commands').send({ deviceId: 1, type: 'shutdown' });
    expect(res.status).toBe(201);
    expect(vi.mocked(repo.create).mock.calls[0][0]).toMatchObject({ deviceId: 1, type: 'shutdown' });
  });

  it('POST /commands 400 khi type sai', async () => {
    const res = await request(app).post('/api/v1/commands').send({ deviceId: 1, type: 'phá-máy' });
    expect(res.status).toBe(400);
    expect(repo.create).not.toHaveBeenCalled();
  });

  it('POST /agent/commands/:id/result agent báo kết quả', async () => {
    vi.mocked(repo.markResult).mockResolvedValue({ id: 9 } as never);
    const res = await request(app)
      .post('/api/v1/agent/commands/9/result')
      .set('Authorization', 'Bearer 1.devkey')
      .send({ status: 'done', result: 'OK' });
    expect(res.status).toBe(200);
    expect(res.body.data.updated).toBe(true);
    expect(vi.mocked(repo.markResult).mock.calls[0]).toEqual([9, 1, 'done', 'OK']);
  });

  it('GET /commands?deviceId liệt kê lịch sử', async () => {
    vi.mocked(repo.listForDevice).mockResolvedValue([{ id: 9, type: 'shutdown' }] as never);
    const res = await request(app).get('/api/v1/commands?deviceId=1');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
  });
});
