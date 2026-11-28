import { useCallback, useEffect, useState } from 'react';
import type { Command } from '@amaccao/shared';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { api } from '../../services/api';

export function RemoteControl({ deviceId, hostname, onClose }: { deviceId: number; hostname: string; onClose: () => void }) {
  const [history, setHistory] = useState<Command[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    api.commands.list(deviceId).then(setHistory).catch((e) => setError((e as Error).message));
  }, [deviceId]);

  useEffect(() => {
    load();
    const t = setInterval(load, 3000); // theo dõi kết quả
    return () => clearInterval(t);
  }, [load]);

  const send = async (type: string, args?: Record<string, unknown>) => {
    setError(null);
    const danger = type === 'shutdown' || type === 'restart' || type === 'logoff';
    if (danger && !window.confirm(`Chắc chắn gửi lệnh "${type}" tới ${hostname}?`)) return;
    try {
      await api.commands.enqueue(deviceId, type, args);
      load();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const sendMessage = () => {
    const text = window.prompt('Nội dung thông báo gửi tới nhân viên:');
    if (text) send('message', { text });
  };
  const runCommand = () => {
    const command = window.prompt('Lệnh chạy trên máy (ví dụ notepad.exe):');
    if (command) send('run', { command });
  };

  return (
    <Card title={`Điều khiển từ xa: ${hostname}`}>
      <div className="form-row" style={{ flexWrap: 'wrap', gap: 6 }}>
        <Button onClick={() => send('lock')}>Khoá máy</Button>
        <Button onClick={() => send('logoff')}>Đăng xuất</Button>
        <Button onClick={() => send('restart')}>Khởi động lại</Button>
        <Button onClick={() => send('shutdown')}>Tắt máy</Button>
        <Button onClick={sendMessage}>Gửi thông báo</Button>
        <Button onClick={runCommand}>Chạy lệnh</Button>
        <Button variant="ghost" onClick={onClose}>
          Đóng
        </Button>
      </div>
      {error && <p className="error">{error}</p>}
      {history.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Lúc</th>
              <th>Lệnh</th>
              <th>Trạng thái</th>
              <th>Kết quả</th>
            </tr>
          </thead>
          <tbody>
            {history.map((c) => (
              <tr key={c.id}>
                <td>{new Date(c.createdAt).toLocaleString('vi-VN')}</td>
                <td>{c.type}</td>
                <td>
                  {c.status === 'done' ? '✅ xong' : c.status === 'failed' ? '❌ lỗi' : '⏳ chờ'}
                </td>
                <td>{c.result ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  );
}
