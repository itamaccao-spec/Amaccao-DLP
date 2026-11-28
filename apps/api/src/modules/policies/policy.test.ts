import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';

process.env.REQUIRE_ADMIN = 'false'; // dev bypass để test không cần token admin

vi.mock('./policy.repository.js', () => ({
  policyRepository: {
    listAll: vi.fn(),
    getLatest: vi.fn(),
    create: vi.fn(),
    getMode: vi.fn(),
    setMode: vi.fn(),
    getSetting: vi.fn(),
    setSetting: vi.fn(),
  },
}));

const { policyRepository: repo } = await import('./policy.repository.js');
const { createApp } = await import('../../app.js');
const app = createApp();

const content = {
  bannedExtensions: ['docx', 'pdf'],
  blockedApps: ['zalo.exe'],
  allowedDomains: ['intranet.amaccao.vn'],
  blockedDomains: ['facebook.com'],
  allowedPrinters: ['HP-Office'],
  allowedUsbSerials: ['07A1B2C3'],
  keywords: ['tuyệt mật', 'lương'],
  monitoring: {
    blockUsbWrite: false,
    logFileOps: true,
    logWebHistory: true,
    trackAppUsage: true,
    captureKeystrokes: false,
    captureClipboard: false,
    encryptOnSend: true,
    backupEditedFiles: false,
    screenWatermark: false,
  },
};
const policyRow = { id: 3, content, createdBy: 'it-admin', createdAt: new Date('2026-11-28') };

describe('API policies + settings', () => {
  beforeEach(() => vi.clearAllMocks());

  it('GET /agent/policy trả chính sách rỗng, version 0 khi chưa có', async () => {
    vi.mocked(repo.getLatest).mockResolvedValue(null);
    vi.mocked(repo.getMode).mockResolvedValue(null);
    const res = await request(app).get('/api/v1/agent/policy');
    expect(res.status).toBe(200);
    expect(res.body.data.version).toBe(0);
    expect(res.body.data.mode).toBe('block'); // mặc định an toàn
    expect(res.body.data.content.bannedExtensions).toEqual([]);
  });

  it('GET /agent/policy trả chính sách mới nhất + mode hiện tại', async () => {
    vi.mocked(repo.getLatest).mockResolvedValue(policyRow);
    vi.mocked(repo.getMode).mockResolvedValue('log_only');
    const res = await request(app).get('/api/v1/agent/policy');
    expect(res.body.data.version).toBe(3);
    expect(res.body.data.mode).toBe('log_only');
    expect(res.body.data.content.blockedApps).toContain('zalo.exe');
  });

  it('POST /policies tạo phiên bản mới', async () => {
    vi.mocked(repo.create).mockResolvedValue(policyRow);
    const res = await request(app)
      .post('/api/v1/policies')
      .send({ content, createdBy: 'it-admin' });
    expect(res.status).toBe(201);
    expect(res.body.data.id).toBe(3);
  });

  it('POST /policies trả 400 khi content sai kiểu', async () => {
    const res = await request(app)
      .post('/api/v1/policies')
      .send({ content: { bannedExtensions: 'không-phải-mảng' } });
    expect(res.status).toBe(400);
    expect(repo.create).not.toHaveBeenCalled();
  });

  it('GET /settings/mode trả block khi chưa đặt', async () => {
    vi.mocked(repo.getMode).mockResolvedValue(null);
    const res = await request(app).get('/api/v1/settings/mode');
    expect(res.body.data.mode).toBe('block');
  });

  it('PUT /settings/mode bật công tắc khẩn cấp sang log_only', async () => {
    vi.mocked(repo.setMode).mockResolvedValue(undefined);
    const res = await request(app)
      .put('/api/v1/settings/mode')
      .send({ mode: 'log_only', updatedBy: 'it-admin' });
    expect(res.status).toBe(200);
    expect(res.body.data.mode).toBe('log_only');
    expect(repo.setMode).toHaveBeenCalledWith('log_only', 'it-admin');
  });

  it('PUT /settings/mode trả 400 khi mode không hợp lệ', async () => {
    const res = await request(app).put('/api/v1/settings/mode').send({ mode: 'tat-het' });
    expect(res.status).toBe(400);
    expect(repo.setMode).not.toHaveBeenCalled();
  });
});
