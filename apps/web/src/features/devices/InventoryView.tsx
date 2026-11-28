import { useEffect, useState } from 'react';
import type { Inventory } from '@amaccao/shared';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { api } from '../../services/api';

export function InventoryView({ deviceId, hostname, onClose }: { deviceId: number; hostname: string; onClose: () => void }) {
  const [inv, setInv] = useState<Inventory | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api.inventory
      .get(deviceId)
      .then(setInv)
      .catch((e) => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, [deviceId]);

  const hw = inv?.hardware ?? {};
  const sw = inv?.software ?? [];

  return (
    <Card title={`Kiểm kê: ${hostname}`}>
      <div className="form-row">
        <Button variant="ghost" onClick={onClose}>
          Đóng
        </Button>
      </div>
      {loading && <p>Đang tải...</p>}
      {error && <p className="error">{error}</p>}
      {!loading && !inv && <p>Máy chưa gửi kiểm kê (agent gửi 6 giờ/lần).</p>}
      {inv && (
        <>
          <h3>Phần cứng</h3>
          <ul>
            {Object.entries(hw).map(([k, v]) => (
              <li key={k}>
                <strong>{k}:</strong> {String(v)}
              </li>
            ))}
          </ul>
          <h3>Phần mềm đã cài ({sw.length})</h3>
          <table>
            <thead>
              <tr>
                <th>Tên</th>
                <th>Phiên bản</th>
                <th>Nhà phát hành</th>
              </tr>
            </thead>
            <tbody>
              {sw.map((s, i) => (
                <tr key={i}>
                  <td>{String(s.name ?? '')}</td>
                  <td>{String(s.version ?? '')}</td>
                  <td>{String(s.publisher ?? '')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </Card>
  );
}
