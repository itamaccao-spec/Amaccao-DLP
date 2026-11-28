import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { api } from '../../services/api';
import { useEvents } from './useEvents';

const CHANNEL_LABEL: Record<string, string> = {
  usb: 'USB',
  app: 'Ứng dụng',
  print: 'In ấn',
  web: 'Web',
  email: 'Email',
  software: 'Phần mềm',
  av: 'Diệt virus',
  keyword: '🔔 Từ khoá',
};

function formatTime(value: string): string {
  return new Date(value).toLocaleString('vi-VN');
}

export function EventsPage() {
  const { items, loading, error, reload } = useEvents();

  return (
    <Card title={`Sự kiện (${items.length})`}>
      <div className="form-row">
        <Button variant="ghost" onClick={reload} disabled={loading}>
          {loading ? 'Đang tải...' : 'Làm mới'}
        </Button>
      </div>
      {error && <p className="error">{error}</p>}
      {!loading && !error && items.length === 0 && <p>Chưa có sự kiện nào.</p>}
      {items.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Thời điểm</th>
              <th>Kênh</th>
              <th>Hành động</th>
              <th>Người dùng</th>
              <th>Quy tắc</th>
              <th>Ảnh</th>
            </tr>
          </thead>
          <tbody>
            {items.map((e) => (
              <tr key={e.id}>
                <td>{formatTime(e.occurredAt)}</td>
                <td>{CHANNEL_LABEL[e.channel] ?? e.channel}</td>
                <td>{e.action === 'blocked' ? '⛔ Đã chặn' : '📝 Chỉ ghi log'}</td>
                <td>{e.username ?? '—'}</td>
                <td>{e.rule ?? '—'}</td>
                <td>
                  {e.screenshotId ? (
                    <a href={api.events.screenshotUrl(e.screenshotId)} target="_blank" rel="noreferrer">
                      Xem ảnh
                    </a>
                  ) : (
                    '—'
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  );
}
