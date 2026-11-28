import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';

// Bật bắt buộc đăng nhập cho bộ test này (env đọc lúc import).
process.env.REQUIRE_ADMIN = 'true';
process.env.ADMIN_USER = 'admin';
process.env.ADMIN_PASSWORD = 'secret123';

vi.mock('../audit/audit.repository.js', () => ({
  auditRepository: { create: vi.fn(), list: vi.fn() },
}));

const { createApp } = await import('../../app.js');
const app = createApp();

describe('auth + bảo vệ API quản trị', () => {
  it('đăng nhập sai mật khẩu -> 401', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({ username: 'admin', password: 'sai' });
    expect(res.status).toBe(401);
  });

  it('đăng nhập đúng -> trả token', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ username: 'admin', password: 'secret123' });
    expect(res.status).toBe(200);
    expect(typeof res.body.data.token).toBe('string');
  });

  it('gọi API quản trị không token -> 401', async () => {
    const res = await request(app).get('/api/v1/devices');
    expect(res.status).toBe(401);
  });

  it('có token hợp lệ thì qua được requireAdmin', async () => {
    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ username: 'admin', password: 'secret123' });
    const token = login.body.data.token;
    const res = await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.username).toBe('admin');
  });
});
