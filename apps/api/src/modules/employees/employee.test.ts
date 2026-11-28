import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';

// Giả lập repository để test không cần database thật
vi.mock('./employee.repository.js', () => ({
  employeeRepository: {
    findAll: vi.fn(),
    findById: vi.fn(),
    findByCode: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
}));

const { employeeRepository: repo } = await import('./employee.repository.js');
const { createApp } = await import('../../app.js');
const app = createApp();

const sample = {
  id: 1,
  code: 'NV001',
  fullName: 'Nguyễn Văn A',
  email: 'a@amaccao.vn',
  department: 'Phòng IT',
  createdAt: new Date('2026-11-28'),
};

describe('API /api/v1/employees', () => {
  beforeEach(() => vi.clearAllMocks());

  it('GET / trả danh sách nhân viên', async () => {
    vi.mocked(repo.findAll).mockResolvedValue([sample]);
    const res = await request(app).get('/api/v1/employees');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(1);
  });

  it('GET /:id trả 404 khi không có', async () => {
    vi.mocked(repo.findById).mockResolvedValue(null);
    const res = await request(app).get('/api/v1/employees/99');
    expect(res.status).toBe(404);
    expect(res.body.error.message).toBe('Không tìm thấy nhân viên');
  });

  it('POST / tạo nhân viên mới', async () => {
    vi.mocked(repo.findByCode).mockResolvedValue(null);
    vi.mocked(repo.create).mockResolvedValue(sample);
    const res = await request(app)
      .post('/api/v1/employees')
      .send({ code: 'NV001', fullName: 'Nguyễn Văn A' });
    expect(res.status).toBe(201);
    expect(res.body.data.code).toBe('NV001');
  });

  it('POST / trả 400 khi thiếu họ tên', async () => {
    const res = await request(app).post('/api/v1/employees').send({ code: 'NV002' });
    expect(res.status).toBe(400);
    expect(res.body.error.details.fullName).toBeDefined();
  });

  it('POST / trả 409 khi trùng mã', async () => {
    vi.mocked(repo.findByCode).mockResolvedValue(sample);
    const res = await request(app)
      .post('/api/v1/employees')
      .send({ code: 'NV001', fullName: 'Người khác' });
    expect(res.status).toBe(409);
  });

  it('DELETE /:id xoá nhân viên', async () => {
    vi.mocked(repo.remove).mockResolvedValue(true);
    const res = await request(app).delete('/api/v1/employees/1');
    expect(res.status).toBe(200);
  });
});
