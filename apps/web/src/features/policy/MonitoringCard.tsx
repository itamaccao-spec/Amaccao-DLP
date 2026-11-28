import { useState } from 'react';
import type { MonitoringFlags, Policy, PolicyContent } from '@amaccao/shared';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { api } from '../../services/api';

const EMPTY_MON: MonitoringFlags = {
  blockUsbWrite: false,
  logFileOps: false,
  logWebHistory: false,
  trackAppUsage: false,
  captureKeystrokes: false,
  captureClipboard: false,
  encryptOnSend: false,
};

const EMPTY_CONTENT: PolicyContent = {
  bannedExtensions: [],
  blockedApps: [],
  allowedDomains: [],
  blockedDomains: [],
  allowedPrinters: [],
  allowedUsbSerials: [],
  monitoring: EMPTY_MON,
};

const FLAGS: { key: keyof MonitoringFlags; label: string; warn?: boolean }[] = [
  { key: 'encryptOnSend', label: 'Mã hoá file khi gửi ra ngoài (USB + đính kèm email)' },
  { key: 'blockUsbWrite', label: 'Cấm copy ra USB (USB chỉ đọc)' },
  { key: 'logFileOps', label: 'Ghi thao tác file trên USB' },
  { key: 'logWebHistory', label: 'Thu lịch sử web' },
  { key: 'trackAppUsage', label: 'Thống kê thời lượng app + idle' },
  { key: 'captureClipboard', label: 'Ghi clipboard', warn: true },
  { key: 'captureKeystrokes', label: 'Ghi gõ phím (keylogger)', warn: true },
];

export function MonitoringCard({ latest, onSaved }: { latest: Policy | null; onSaved: () => void }) {
  const base = latest?.content ?? EMPTY_CONTENT;
  const [flags, setFlags] = useState<MonitoringFlags>({ ...EMPTY_MON, ...base.monitoring });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const toggle = (k: keyof MonitoringFlags) => setFlags((f) => ({ ...f, [k]: !f[k] }));

  const save = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await api.policies.create({ ...EMPTY_CONTENT, ...base, monitoring: flags });
      setMsg('Đã lưu. Các máy sẽ áp dụng trong vòng 1 phút (lần heartbeat kế tiếp).');
      onSaved();
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card title="Tính năng giám sát & mã hoá">
      <p style={{ color: '#888' }}>Admin bật/tắt từng tính năng. Lưu sẽ tạo một phiên bản chính sách mới.</p>
      {FLAGS.map((f) => (
        <label key={f.key} style={{ display: 'block', margin: '6px 0' }}>
          <input type="checkbox" checked={flags[f.key]} onChange={() => toggle(f.key)} /> {f.label}{' '}
          {f.warn && <strong style={{ color: '#c0392b' }}>⚠ nhạy cảm (cần pháp chế)</strong>}
        </label>
      ))}
      <Button onClick={save} disabled={busy}>
        {busy ? 'Đang lưu...' : 'Lưu (tạo phiên bản mới)'}
      </Button>
      {msg && <p style={{ color: '#27ae60' }}>{msg}</p>}
    </Card>
  );
}
