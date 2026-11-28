import { useEffect, useState } from 'react';
import type { Backup } from '@amaccao/shared';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { api } from '../../services/api';

export function BackupView({ deviceId, hostname, onClose }: { deviceId: number; hostname: string; onClose: () => void }) {
  const [items, setItems] = useState<Backup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api.backups
      .list(deviceId)
      .then(setItems)
      .catch((e) => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, [deviceId]);

  return (
    <Card title={`Backup tài liệu: ${hostname}`}>
      <div className="form-row">
        <Button variant="ghost" onClick={onClose}>
          Đóng
        </Button>
      </div>
      {loading && <p>Đang tải...</p>}
      {error && <p className="error">{error}</p>}
      {!loading && !error && items.length === 0 && <p>Chưa có bản backup nào.</p>}
      {items.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Lúc</th>
              <th>Người dùng</th>
              <th>File</th>
              <th>KB</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {items.map((b) => (
              <tr key={b.id}>
                <td>{new Date(b.backedAt).toLocaleString('vi-VN')}</td>
                <td>{b.username ?? '—'}</td>
                <td>{b.origPath}</td>
                <td>{Math.round(b.size / 1024)}</td>
                <td>
                  <a href={api.backups.downloadUrl(b.id)}>Tải</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  );
}
