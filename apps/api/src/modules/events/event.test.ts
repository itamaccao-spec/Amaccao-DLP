import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';

process.env.REQUIRE_ADMIN = 'false'; // dev bypass để test không cần token admin

// requireAgent gọi deviceService.verifyAgent -> mock cho qua.
vi.mock('../devices/device.service.js', () => ({
  deviceService: { verifyAgent: vi.fn().mockResolvedValue({ id: 1, status: 'active' }) },
}));

vi.mock('./screenshot-store.js', () => ({
  saveScreenshot: vi.fn().mockResolvedValue({ filePath: '/data/screenshots/1/a.jpg', size: 1234 }),
}));

vi.mock('./event.repository.js', () => ({
  eventRepository: {
    createEvent: vi.fn(),
    createScreenshot: vi.fn(),
    linkScreenshot: vi.fn(),
    listForAdmin: vi.fn(),
    findScreenshot: vi.fn(),
  },
}));

const { eventRepository: repo } = await import('./event.repository.js');
const { saveScreenshot } = await import('./screenshot-store.js');
const { createApp } = await import('../../app.js');
const app = createApp();

const AUTH = 'Bearer 1.devkey';
const oneEvent = {
  occurredAt: '2026-11-28T03:00:00.000Z',
  channel: 'usb',
  action: 'blocked',
  rule: 'Chặn USB lạ',
};

describe('API events + screenshots', () => {
  beforeEach(() => vi.clearAllMocks());

  it('POST /agent/events ghi lô sự kiện, trả số lượng', async () => {
    vi.mocked(repo.createEvent).mockResolvedValue({ id: 10 } as never);
    const res = await request(app)
      .post('/api/v1/agent/events')
      .set('Authorization', AUTH)
      .send({ events: [oneEvent] });
    expect(res.status).toBe(201);
    expect(res.body.data.count).toBe(1);
    expect(repo.createEvent).toHaveBeenCalledOnce();
    // deviceId lấy từ token, không từ body:
    expect(vi.mocked(repo.createEvent).mock.calls[0][0]).toMatchObject({ deviceId: 1 });
    expect(saveScreenshot).not.toHaveBeenCalled();
  });

  it('POST /agent/events kèm ảnh thì lưu ảnh và liên kết', async () => {
    vi.mocked(repo.createScreenshot).mockResolvedValue({ id: 5 } as never);
    vi.mocked(repo.createEvent).mockResolvedValue({ id: 11 } as never);
    const res = await request(app)
      .post('/api/v1/agent/events')
      .set('Authorization', AUTH)
      .send({ events: [{ ...oneEvent, screenshotB64: 'AQID' }] });
    expect(res.status).toBe(201);
    expect(saveScreenshot).toHaveBeenCalledWith(1, 'AQID');
    expect(repo.linkScreenshot).toHaveBeenCalledWith(5, 11);
  });

  it('POST /agent/events trả 401 khi thiếu xác thực', async () => {
    const res = await request(app).post('/api/v1/agent/events').send({ events: [oneEvent] });
    expect(res.status).toBe(401);
    expect(repo.createEvent).not.toHaveBeenCalled();
  });

  it('POST /agent/events trả 400 khi kênh sai', async () => {
    const res = await request(app)
      .post('/api/v1/agent/events')
      .set('Authorization', AUTH)
      .send({ events: [{ ...oneEvent, channel: 'linh-tinh' }] });
    expect(res.status).toBe(400);
    expect(repo.createEvent).not.toHaveBeenCalled();
  });

  it('GET /events trả danh sách', async () => {
    vi.mocked(repo.listForAdmin).mockResolvedValue([{ id: 10 }] as never);
    const res = await request(app).get('/api/v1/events');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
  });

  it('GET /screenshots/:id trả 404 khi không có ảnh', async () => {
    vi.mocked(repo.findScreenshot).mockResolvedValue(null);
    const res = await request(app).get('/api/v1/screenshots/999');
    expect(res.status).toBe(404);
  });
});
