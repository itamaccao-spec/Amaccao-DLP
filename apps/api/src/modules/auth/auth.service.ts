import { createHash, timingSafeEqual } from 'node:crypto';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/app-error.js';
import { signToken } from '../../auth/token.js';
import type { LoginDto } from './auth.schema.js';

function safeEq(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

function sha256(s: string): string {
  return createHash('sha256').update(s).digest('hex');
}

export const authService = {
  async login(data: LoginDto) {
    // shortcut: xác thực dev theo tài khoản env. Production nối LDAP/AD qua LDAP_URL khi triển khai.
    if (env.LDAP_URL) {
      throw new AppError(501, 'Đăng nhập LDAP/AD chưa được cấu hình ở môi trường này');
    }
    const okUser = safeEq(data.username, env.ADMIN_USER);
    const okPass = safeEq(sha256(data.password), sha256(env.ADMIN_PASSWORD));
    if (!okUser || !okPass) throw new AppError(401, 'Sai tài khoản hoặc mật khẩu');
    return {
      token: signToken({ sub: data.username, role: 'admin' }),
      user: { username: data.username, role: 'admin' },
    };
  },
};
