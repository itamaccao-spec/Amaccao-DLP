import { mkdir, writeFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { env } from '../../config/env.js';

// Ghi ảnh JPEG (base64) xuống ổ đĩa server, mỗi máy một thư mục. Trả đường dẫn + kích thước.
export async function saveScreenshot(deviceId: number, b64: string) {
  const buf = Buffer.from(b64, 'base64');
  const dir = join(env.SCREENSHOT_DIR, String(deviceId));
  await mkdir(dir, { recursive: true });
  const filePath = join(dir, `${Date.now()}-${randomBytes(4).toString('hex')}.jpg`);
  await writeFile(filePath, buf);
  return { filePath, size: buf.length };
}
