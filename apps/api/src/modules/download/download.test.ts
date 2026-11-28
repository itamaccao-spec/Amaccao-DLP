import { describe, it, expect } from 'vitest';
import request from 'supertest';

process.env.REQUIRE_ADMIN = 'false';
process.env.AGENT_ENROLL_SECRET = 'test-secret';
process.env.AGENT_PACKAGE_PATH = './data/agent/__khong-ton-tai__.zip';

const { createApp } = await import('../../app.js');
const app = createApp();

describe('tải agent công khai', () => {
  it('sai khoá -> 403', async () => {
    const res = await request(app).get('/download/agent?key=sai');
    expect(res.status).toBe(403);
  });

  it('đúng khoá nhưng chưa có gói -> 404', async () => {
    const res = await request(app).get('/download/agent?key=test-secret');
    expect(res.status).toBe(404);
  });
});
