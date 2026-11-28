import { describe, it, expect } from 'vitest';
import { extensionOf, scanAttachments } from './rules.js';

describe('mail-relay rules', () => {
  it('lấy đuôi file', () => {
    expect(extensionOf('bao-cao.PDF')).toBe('pdf');
    expect(extensionOf('archive.tar.gz')).toBe('gz');
    expect(extensionOf('noext')).toBe('');
  });

  it('chặn khi có đính kèm đuôi cấm', () => {
    const r = scanAttachments(
      [
        { filename: 'ds-luong.xlsx', size: 1000 },
        { filename: 'anh.png', size: 500 },
      ],
      ['xlsx', 'docx'],
    );
    expect(r.blocked).toBe(true);
    expect(r.offending).toEqual(['ds-luong.xlsx']);
  });

  it('cho qua khi không có đuôi cấm', () => {
    const r = scanAttachments([{ filename: 'anh.png', size: 500 }], ['xlsx']);
    expect(r.blocked).toBe(false);
    expect(r.offending).toEqual([]);
  });

  it('bỏ dấu chấm đầu trong danh sách cấm, không phân biệt hoa thường', () => {
    const r = scanAttachments([{ filename: 'X.DOCX', size: 1 }], ['.docx']);
    expect(r.blocked).toBe(true);
  });
});
