import { useCallback, useEffect, useState } from 'react';
import type { Activity } from '@amaccao/shared';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { api } from '../../services/api';

const TYPES: { value: string; label: string }[] = [
  { value: '', label: 'Tất cả' },
  { value: 'file_op', label: 'Thao tác file' },
  { value: 'web_history', label: 'Lịch sử web' },
  { value: 'app_usage', label: 'Thời lượng app' },
  { value: 'idle', label: 'Nghỉ (idle)' },
  { value: 'keystroke', label: 'Gõ phím' },
  { value: 'clipboard', label: 'Clipboard' },
  { value: 'chat', label: 'Chat' },
];

function summarize(a: Activity): string {
  const d = a.data ?? {};
  switch (a.type) {
    case 'file_op':
      return `${d.action ?? '?'}: ${d.path ?? ''}`;
    case 'web_history':
      return `${d.title ? `${d.title} — ` : ''}${d.url ?? ''}`;
    case 'app_usage':
      return `${d.app ?? '?'} (${d.seconds ?? 0}s)`;
    case 'idle':
      return `nghỉ ${d.seconds ?? 0}s`;
    default:
      return JSON.stringify(d);
  }
}

export function ActivitiesPage() {
  const [type, setType] = useState('');
  const [items, setItems] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await api.activities.list(type || undefined));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [type]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <Card title={`Hoạt động (${items.length})`}>
      <div className="form-row">
        <select value={type} onChange={(e) => setType(e.target.value)}>
          {TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
        <Button variant="ghost" onClick={load} disabled={loading}>
          {loading ? 'Đang tải...' : 'Làm mới'}
        </Button>
      </div>
      {error && <p className="error">{error}</p>}
      {!loading && !error && items.length === 0 && <p>Chưa có hoạt động nào.</p>}
      {items.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Thời điểm</th>
              <th>Người dùng</th>
              <th>Loại</th>
              <th>Chi tiết</th>
            </tr>
          </thead>
          <tbody>
            {items.map((a) => (
              <tr key={a.id}>
                <td>{new Date(a.occurredAt).toLocaleString('vi-VN')}</td>
                <td>{a.username ?? '—'}</td>
                <td>{TYPES.find((t) => t.value === a.type)?.label ?? a.type}</td>
                <td>{summarize(a)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  );
}
