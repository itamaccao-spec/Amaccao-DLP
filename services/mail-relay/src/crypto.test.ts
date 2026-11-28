import { describe, it, expect } from 'vitest';
import { randomBytes } from 'node:crypto';
import { encryptBuffer, decryptBuffer, isEncrypted } from './crypto.js';

describe('mail-relay crypto', () => {
  const key = randomBytes(32).toString('base64');

  it('mã hoá rồi giải mã lại đúng nội dung', () => {
    const plain = Buffer.from('bí mật công ty AMACCAO', 'utf8');
    const enc = encryptBuffer(plain, key);
    expect(isEncrypted(enc)).toBe(true);
    expect(isEncrypted(plain)).toBe(false);
    expect(decryptBuffer(enc, key).equals(plain)).toBe(true);
  });

  it('sai khoá thì giải mã thất bại', () => {
    const enc = encryptBuffer(Buffer.from('x'), key);
    expect(() => decryptBuffer(enc, randomBytes(32).toString('base64'))).toThrow();
  });
});
