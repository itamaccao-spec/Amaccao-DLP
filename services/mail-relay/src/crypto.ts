import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

// Cùng định dạng với agent C# (FileEncryptor): MAGIC(6) + VER(1) + NONCE(12) + TAG(16) + CIPHERTEXT.
// AES-256-GCM. File .amcenc chỉ máy có khoá công ty (máy cài agent DLP) mới giải mã được.
const MAGIC = Buffer.from('AMCENC');
const VERSION = 1;

export function isEncrypted(data: Buffer): boolean {
  return data.length >= 35 && data.subarray(0, 6).equals(MAGIC);
}

export function encryptBuffer(plain: Buffer, keyB64: string): Buffer {
  const key = Buffer.from(keyB64, 'base64');
  const nonce = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, nonce);
  const ct = Buffer.concat([cipher.update(plain), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([MAGIC, Buffer.from([VERSION]), nonce, tag, ct]);
}

export function decryptBuffer(data: Buffer, keyB64: string): Buffer {
  const key = Buffer.from(keyB64, 'base64');
  const nonce = data.subarray(7, 19);
  const tag = data.subarray(19, 35);
  const ct = data.subarray(35);
  const d = createDecipheriv('aes-256-gcm', key, nonce);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(ct), d.final()]);
}
