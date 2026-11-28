import { describe, it, expect } from 'vitest';
import { signToken, verifyToken } from './token.js';

describe('auth token', () => {
  it('ký rồi xác thực được', () => {
    const t = signToken({ sub: 'admin', role: 'admin' });
    const p = verifyToken(t);
    expect(p?.sub).toBe('admin');
    expect(p?.role).toBe('admin');
  });

  it('từ chối token bị sửa', () => {
    const t = signToken({ sub: 'admin' });
    expect(verifyToken(t + 'x')).toBeNull();
    expect(verifyToken('rac.khonghople')).toBeNull();
  });

  it('từ chối token hết hạn', () => {
    const t = signToken({ sub: 'admin' }, -1);
    expect(verifyToken(t)).toBeNull();
  });
});
