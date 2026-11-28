import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';

process.env.REQUIRE_ADMIN = 'false'; // dev bypass để test không cần token admin
import { createHash } from 'node:crypto';

vi.mock('./device.repository.js', () => ({
  deviceRepository: {
    create: vi.fn(),
    findById: vi.fn(),
    findAllForAdmin: vi.fn(),
    touch: vi.fn(),
  },
}));

// Heartbeat hỏi policyService để biết mode/version — mock để test không cần DB.
vi.mock('../policies/policy.service.js', () => ({
  policyService: {
    getSummary: vi.fn().mockResolvedValue({ policyVersion: 3, mode: 'block' }),
    getAgentVersion: vi.fn().mockResolvedValue('1.0.0'),
  },
}));

const { deviceRepository: repo } = await import('./device.repository.js');
const { createApp } = await import('../../app.js');
const app = createApp();

const sha256 = (v: string) => createHash('sha256').update(v).digest('hex');
const KEY = 'a'.repeat(64); // khoá chữ giả lập

const device = {
  id: 1,
  hostname: 'PC-IT-01',
  adComputer: 'PC-IT-01$',
  lastUser: null,
  osVersion: 'Windows 11',
  agentVersion: '1.0.0',
  ip: null,
  department: null,
  company: null,
  keyHash: sha256(KEY),
  status: 'active',
  lastSeenAt: null,
  enrolledAt: new Date('2026-11-28'),
};

describe('API agent + devices', () => {
  beforeEach(() => vi.clearAllMocks());

  it('POST /agent/enroll trả về deviceId và deviceKey khi secret đúng', async () => {
    vi.mocked(repo.create).mockResolvedValue(device);
    const res = await request(app)
      .post('/api/v1/agent/enroll')
      .send({ enrollSecret: 'dev-enroll-secret', hostname: 'PC-IT-01' });
    expect(res.status).toBe(201);
    expect(res.body.data.deviceId).toBe(1);
    expect(res.body.data.deviceKey).toHaveLength(64);
  });

  it('POST /agent/enroll trả 401 khi secret sai', async () => {
    const res = await request(app)
      .post('/api/v1/agent/enroll')
      .send({ enrollSecret: 'sai-secret', hostname: 'PC-IT-01' });
    expect(res.status).toBe(401);
    expect(repo.create).not.toHaveBeenCalled();
  });

  it('POST /agent/enroll trả 400 khi thiếu hostname', async () => {
    const res = await request(app)
      .post('/api/v1/agent/enroll')
      .send({ enrollSecret: 'dev-enroll-secret' });
    expect(res.status).toBe(400);
    expect(res.body.error.details.hostname).toBeDefined();
  });

  it('POST /agent/heartbeat cập nhật lastSeen khi khoá đúng', async () => {
    vi.mocked(repo.findById).mockResolvedValue(device);
    vi.mocked(repo.touch).mockResolvedValue({ ...device, lastSeenAt: new Date() });
    const res = await request(app)
      .post('/api/v1/agent/heartbeat')
      .set('Authorization', `Bearer 1.${KEY}`)
      .send({ ip: '10.0.0.5', agentVersion: '1.0.0' });
    expect(res.status).toBe(200);
    expect(res.body.data.mode).toBe('block');
    expect(repo.touch).toHaveBeenCalledWith(1, expect.objectContaining({ ip: '10.0.0.5' }));
  });

  it('POST /agent/heartbeat trả 401 khi khoá sai', async () => {
    vi.mocked(repo.findById).mockResolvedValue(device);
    const res = await request(app)
      .post('/api/v1/agent/heartbeat')
      .set('Authorization', `Bearer 1.${'b'.repeat(64)}`)
      .send({});
    expect(res.status).toBe(401);
    expect(repo.touch).not.toHaveBeenCalled();
  });

  it('POST /agent/heartbeat trả 401 khi thiếu Authorization', async () => {
    const res = await request(app).post('/api/v1/agent/heartbeat').send({});
    expect(res.status).toBe(401);
  });

  it('POST /agent/heartbeat trả 401 khi máy đã bị thu hồi', async () => {
    vi.mocked(repo.findById).mockResolvedValue({ ...device, status: 'revoked' });
    const res = await request(app)
      .post('/api/v1/agent/heartbeat')
      .set('Authorization', `Bearer 1.${KEY}`)
      .send({});
    expect(res.status).toBe(401);
  });

  it('GET /devices trả danh sách máy', async () => {
    vi.mocked(repo.findAllForAdmin).mockResolvedValue([device] as never);
    const res = await request(app).get('/api/v1/devices');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].hostname).toBe('PC-IT-01');
  });
});
