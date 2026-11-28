// Logic thuần quét đính kèm — tách riêng cho dễ kiểm thử.

export interface Attachment {
  filename: string;
  size: number;
}

export interface ScanResult {
  blocked: boolean;
  offending: string[]; // tên file vi phạm
}

export function extensionOf(filename: string): string {
  const base = filename.trim().toLowerCase();
  const dot = base.lastIndexOf('.');
  return dot >= 0 ? base.slice(dot + 1) : '';
}

// Chặn nếu có đính kèm với đuôi nằm trong danh sách cấm.
export function scanAttachments(items: Attachment[], bannedExtensions: string[]): ScanResult {
  const banned = new Set(bannedExtensions.map((e) => e.toLowerCase().replace(/^\./, '').trim()));
  const offending = items
    .filter((i) => i.filename && banned.has(extensionOf(i.filename)))
    .map((i) => i.filename);
  return { blocked: offending.length > 0, offending };
}
