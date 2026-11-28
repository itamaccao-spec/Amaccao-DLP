import { mkdir, writeFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import { randomBytes } from 'node:crypto';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/app-error.js';
import { backupRepository } from './backup.repository.js';
import type { BackupDto } from './backup.schema.js';

export const backupService = {
  async save(deviceId: number, username: string | null, dto: BackupDto) {
    const buf = Buffer.from(dto.content, 'base64');
    const dir = join(env.BACKUP_DIR, String(deviceId));
    await mkdir(dir, { recursive: true });
    const safe = basename(dto.origPath).replace(/[^\w.\-]/g, '_');
    const filePath = join(dir, `${Date.now()}-${randomBytes(3).toString('hex')}-${safe}`);
    await writeFile(filePath, buf);
    const row = await backupRepository.create({
      deviceId,
      username,
      origPath: dto.origPath,
      filePath,
      size: buf.length,
    });
    return { id: row?.id, size: buf.length };
  },

  list(deviceId: number) {
    return backupRepository.listForDevice(deviceId);
  },

  async getPath(id: number) {
    const row = await backupRepository.get(id);
    if (!row) throw new AppError(404, 'Không tìm thấy bản backup');
    return { path: resolve(row.filePath), name: basename(row.origPath) };
  },
};
