import { useCallback, useEffect, useState } from 'react';
import type { MonthlyReport, Trend } from '@amaccao/shared';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { api } from '../../services/api';

function TrendChart() {
  const [trend, setTrend] = useState<Trend | null>(null);
  useEffect(() => {
    api.reports.trend(14).then(setTrend).catch(() => setTrend(null));
  }, []);
  if (!trend || trend.points.length === 0) return <p>Chưa có dữ liệu 14 ngày qua.</p>;
  const max = Math.max(1, ...trend.points.map((p) => p.total));
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 160 }}>
      {trend.points.map((p) => (
        <div key={p.day} style={{ flex: 1, textAlign: 'center' }} title={`${p.day}: ${p.total}`}>
          <div style={{ fontSize: 11 }}>{p.total}</div>
          <div
            style={{
              height: `${(p.total / max) * 120}px`,
              background: '#2d7ef7',
              borderRadius: 3,
            }}
          />
          <div style={{ fontSize: 10, color: '#888' }}>{p.day.slice(5)}</div>
        </div>
      ))}
    </div>
  );
}

const CHANNEL_LABEL: Record<string, string> = {
  usb: 'USB',
  app: 'Ứng dụng',
  print: 'In ấn',
  web: 'Web',
  email: 'Email',
  software: 'Phần mềm',
  av: 'Diệt virus',
};

function thisMonth(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function ReportsPage() {
  const [month, setMonth] = useState(thisMonth());
  const [report, setReport] = useState<MonthlyReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setReport(await api.reports.monthly(month));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [month]);

  useEffect(() => {
    load();
  }, [load]);

  const cleanup = async () => {
    setMsg(null);
    if (!window.confirm('Chạy dọn dữ liệu quá hạn ngay? Sẽ xoá ảnh/sự kiện vượt hạn lưu.')) return;
    try {
      const r = await api.maintenance.cleanup();
      setMsg(`Đã xoá ${r.deletedScreenshots} ảnh và ${r.deletedEvents} sự kiện quá hạn.`);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <>
      <Card title="Báo cáo theo tháng">
        <div className="form-row">
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
          <Button onClick={load}>Xem</Button>
        </div>
        {error && <p className="error">{error}</p>}
        {report && (
          <>
            <p>
              Tháng <strong>{report.month}</strong> — tổng <strong>{report.total}</strong> sự kiện.
            </p>
            {report.byChannel.length > 0 ? (
              <table>
                <thead>
                  <tr>
                    <th>Kênh</th>
                    <th>Hành động</th>
                    <th>Số lượng</th>
                  </tr>
                </thead>
                <tbody>
                  {report.byChannel.map((r, i) => (
                    <tr key={i}>
                      <td>{CHANNEL_LABEL[r.channel] ?? r.channel}</td>
                      <td>{r.action === 'blocked' ? 'Đã chặn' : 'Chỉ ghi log'}</td>
                      <td>{r.total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p>Không có sự kiện trong tháng này.</p>
            )}
          </>
        )}
      </Card>

      <Card title="Xu hướng 14 ngày (số sự kiện/ngày)">
        <TrendChart />
      </Card>

      <Card title="Dọn dữ liệu quá hạn">
        <p style={{ color: '#888' }}>
          Xoá ảnh màn hình và sự kiện vượt hạn lưu (chạy tự động mỗi ngày). Có thể chạy ngay:
        </p>
        <Button onClick={cleanup}>Dọn ngay</Button>
        {msg && <p style={{ color: '#27ae60' }}>{msg}</p>}
      </Card>
    </>
  );
}
