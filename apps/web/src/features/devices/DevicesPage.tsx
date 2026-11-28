import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { LiveView } from './LiveView';
import { useDevices, isOnline } from './useDevices';

function formatTime(value: string | null): string {
  if (!value) return 'Chưa từng';
  return new Date(value).toLocaleString('vi-VN');
}

export function DevicesPage() {
  const { items, loading, error, reload } = useDevices();
  const [live, setLive] = useState<{ id: number; hostname: string } | null>(null);
  const onlineCount = items.filter((d) => isOnline(d.lastSeenAt)).length;

  return (
    <>
      {live && <LiveView deviceId={live.id} hostname={live.hostname} onClose={() => setLive(null)} />}
      <Card title={`Máy tính (${onlineCount}/${items.length} online)`}>
      <div className="form-row">
        <Button variant="ghost" onClick={reload} disabled={loading}>
          {loading ? 'Đang tải...' : 'Làm mới'}
        </Button>
      </div>
      {error && <p className="error">{error}</p>}
      {!loading && !error && items.length === 0 && <p>Chưa có máy nào đăng ký.</p>}
      {items.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Trạng thái</th>
              <th>Máy</th>
              <th>Người dùng</th>
              <th>Hệ điều hành</th>
              <th>Agent</th>
              <th>IP</th>
              <th>Lần cuối online</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {items.map((d) => {
              const online = isOnline(d.lastSeenAt);
              const revoked = d.status === 'revoked';
              return (
                <tr key={d.id}>
                  <td>{revoked ? '⛔ Thu hồi' : online ? '🟢 Online' : '⚪ Offline'}</td>
                  <td>{d.hostname}</td>
                  <td>{d.lastUser ?? '—'}</td>
                  <td>{d.osVersion ?? '—'}</td>
                  <td>{d.agentVersion ?? '—'}</td>
                  <td>{d.ip ?? '—'}</td>
                  <td>{formatTime(d.lastSeenAt)}</td>
                  <td>
                    <Button variant="ghost" onClick={() => setLive({ id: d.id, hostname: d.hostname })}>
                      Xem màn hình
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      </Card>
    </>
  );
}
