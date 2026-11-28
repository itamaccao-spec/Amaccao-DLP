import { describe, it, expect } from 'vitest';
import { monthRange, cutoffDaysAgo } from './report.util.js';

describe('report util', () => {
  it('monthRange cho đúng khoảng một tháng', () => {
    const r = monthRange('2026-02');
    expect(r.label).toBe('2026-02');
    expect(r.from.toISOString()).toBe('2026-02-01T00:00:00.000Z');
    expect(r.to.toISOString()).toBe('2026-03-01T00:00:00.000Z');
  });

  it('monthRange sai định dạng -> tháng hiện tại', () => {
    const r = monthRange('bậy');
    expect(/^\d{4}-\d{2}$/.test(r.label)).toBe(true);
  });

  it('cutoffDaysAgo trừ đúng số ngày', () => {
    const now = new Date('2026-11-28T00:00:00.000Z');
    expect(cutoffDaysAgo(90, now).toISOString()).toBe('2026-08-30T00:00:00.000Z');
  });
});
