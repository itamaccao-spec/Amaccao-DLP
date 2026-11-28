import { useState } from 'react';
import type { Device } from '@amaccao/shared';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { LiveView } from './LiveView';
import { RemoteControl } from './RemoteControl';
import { InventoryView } from './InventoryView';
import { BackupView } from './BackupView';
import { api } from '../../services/api';
import { useDevices, isOnline } from './useDevices';

function formatTime(value: string | null): string {
  if (!value) return 'Chưa từng';
  return new Date(value).toLocaleString('vi-VN');
}

const NO_GROUP = 'Chưa phân nhóm';

// Gom máy theo phòng/ban. Máy chưa gán vào nhóm "Chưa phân nhóm".
function groupByDepartment(items: Device[]): [string, Device[]][] {
  const map = new Map<string, Device[]>();
  for (const d of items) {
    const key = d.department?.trim() || NO_GROUP;
    (map.get(key) ?? map.set(key, []).get(key)!).push(d);
  }
  return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0], 'vi'));
}

export function DevicesPage() {
  const { items, loading, error, reload } = useDevices();
  const [live, setLive] = useState<{ id: number; hostname: string } | null>(null);
  const [control, setControl] = useState<{ id: number; hostname: string } | null>(null);
  const [inv, setInv] = useState<{ id: number; hostname: string } | null>(null);
  const [backup, setBackup] = useState<{ id: number; hostname: string } | null>(null);
  const onlineCount = items.filter((d) => isOnline(d.lastSeenAt)).length;

  const assign = async (d: Device) => {
    const department = window.prompt('Phòng/ban:', d.department ?? '');
    if (department === null) return;
    const company = window.prompt('Công ty/chi nhánh:', d.company ?? '');
    if (company === null) return;
    await api.devices.update(d.id, { department: department.trim() || null, company: company.trim() || null });
    reload();
  };

  return (
    <>
      {live && <LiveView deviceId={live.id} hostname={live.hostname} onClose={() => setLive(null)} />}
      {control && (
        <RemoteControl deviceId={control.id} hostname={control.hostname} onClose={() => setControl(null)} />
      )}
      {inv && <InventoryView deviceId={inv.id} hostname={inv.hostname} onClose={() => setInv(null)} />}
      {backup && <BackupView deviceId={backup.id} hostname={backup.hostname} onClose={() => setBackup(null)} />}
      <Card title={`Máy tính (${onlineCount}/${items.length} online)`}>
        <div className="form-row">
          <Button variant="ghost" onClick={reload} disabled={loading}>
            {loading ? 'Đang tải...' : 'Làm mới'}
          </Button>
        </div>
        {error && <p className="error">{error}</p>}
        {!loading && !error && items.length === 0 && <p>Chưa có máy nào đăng ký.</p>}

        {groupByDepartment(items).map(([group, devices]) => (
          <div key={group} style={{ marginTop: 16 }}>
            <h3 style={{ margin: '8px 0' }}>
              {group} <span style={{ color: '#888', fontWeight: 'normal' }}>({devices.length})</span>
            </h3>
            <table>
              <thead>
                <tr>
                  <th>Trạng thái</th>
                  <th>Máy</th>
                  <th>Công ty</th>
                  <th>Người dùng</th>
                  <th>Agent</th>
                  <th>IP</th>
                  <th>Lần cuối online</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {devices.map((d) => {
                  const online = isOnline(d.lastSeenAt);
                  const revoked = d.status === 'revoked';
                  return (
                    <tr key={d.id}>
                      <td>{revoked ? '⛔ Thu hồi' : online ? '🟢 Online' : '⚪ Offline'}</td>
                      <td>{d.hostname}</td>
                      <td>{d.company ?? '—'}</td>
                      <td>{d.lastUser ?? '—'}</td>
                      <td>{d.agentVersion ?? '—'}</td>
                      <td>{d.ip ?? '—'}</td>
                      <td>{formatTime(d.lastSeenAt)}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <Button variant="ghost" onClick={() => assign(d)}>
                          Phân nhóm
                        </Button>
                        <Button variant="ghost" onClick={() => setLive({ id: d.id, hostname: d.hostname })}>
                          Xem màn hình
                        </Button>
                        <Button variant="ghost" onClick={() => setControl({ id: d.id, hostname: d.hostname })}>
                          Điều khiển
                        </Button>
                        <Button variant="ghost" onClick={() => setInv({ id: d.id, hostname: d.hostname })}>
                          Kiểm kê
                        </Button>
                        <Button variant="ghost" onClick={() => setBackup({ id: d.id, hostname: d.hostname })}>
                          Backup
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ))}
      </Card>
    </>
  );
}
