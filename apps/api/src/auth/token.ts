import { createHmac, timingSafeEqual } from 'node:crypto';
import { env } from '../config/env.js';

// Token phiên quản trị tự ký bằng HMAC-SHA256 (gọn, không cần thư viện JWT ngoài).
function sign(data: string): string {
  return createHmac('sha256', env.AUTH_SECRET).update(data).digest('base64url');
}

export function signToken(payload: Record<string, unknown>, ttlSeconds = 8 * 3600): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const body = Buffer.from(JSON.stringify({ ...payload, exp })).toString('base64url');
  return `${body}.${sign(body)}`;
}

export function verifyToken(token: string): Record<string, unknown> | null {
  const dot = token.lastIndexOf('.');
  if (dot <= 0) return null;
  const body = token.slice(0, dot);
  const sig = Buffer.from(token.slice(dot + 1));
  const expected = Buffer.from(sign(body));
  if (sig.length !== expected.length || !timingSafeEqual(sig, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString()) as Record<string, unknown>;
    if (typeof payload.exp === 'number' && payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}
