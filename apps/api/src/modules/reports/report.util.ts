// Thuần: đổi "YYYY-MM" thành khoảng [đầu tháng, đầu tháng sau). Mặc định tháng hiện tại nếu sai.
export function monthRange(month?: string): { from: Date; to: Date; label: string } {
  const now = new Date();
  let year = now.getUTCFullYear();
  let mon = now.getUTCMonth(); // 0-based
  const m = /^(\d{4})-(\d{2})$/.exec(month ?? '');
  if (m) {
    year = Number(m[1]);
    mon = Number(m[2]) - 1;
  }
  const from = new Date(Date.UTC(year, mon, 1));
  const to = new Date(Date.UTC(year, mon + 1, 1));
  const label = `${from.getUTCFullYear()}-${String(from.getUTCMonth() + 1).padStart(2, '0')}`;
  return { from, to, label };
}

// Thuần: mốc thời gian = bây giờ trừ đi N ngày.
export function cutoffDaysAgo(days: number, now: Date = new Date()): Date {
  return new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
}
