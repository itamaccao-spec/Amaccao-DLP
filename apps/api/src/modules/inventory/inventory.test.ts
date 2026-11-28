import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';

process.env.REQUIRE_ADMIN = 'false';

vi.mock('../devices/device.service.js', () => ({
  deviceService: { verifyAgent: vi.fn().mockResolvedValue({ id: 1, status: 'active' }) },
}));
vi.mock('./inventory.repository.js', () => ({
  inventoryRepository: { upsert: vi.fn(), get: vi.fn() },
}));

const { inventoryRepository: repo } = await import('./inventory.repository.js');
const { createApp } = await import('../../app.js');
const app = createApp();

describe('API inventory', () => {
  beforeEach(() => vi.clearAllMocks());

  it('POST /agent/inventory lưu kiểm kê', async () => {
    const res = await request(app)
      .post('/api/v1/agent/inventory')
      .set('Authorization', 'Bearer 1.k')
      .send({ hardware: { cpu: 'i5' }, software: [{ name: 'Word', version: '16' }] });
    expect(res.status).toBe(200);
    expect(vi.mocked(repo.upsert).mock.calls[0][0]).toBe(1);
  });

  it('GET /inventory?deviceId trả kiểm kê', async () => {
    vi.mocked(repo.get).mockResolvedValue({ deviceId: 1, hardware: { cpu: 'i5' } } as never);
    const res = await request(app).get('/api/v1/inventory?deviceId=1');
    expect(res.status).toBe(200);
    expect(res.body.data.hardware.cpu).toBe('i5');
  });
});
