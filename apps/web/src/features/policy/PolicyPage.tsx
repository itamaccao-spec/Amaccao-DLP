import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { usePolicy } from './usePolicy';
import { MonitoringCard } from './MonitoringCard';

export function PolicyPage() {
  const { mode, latest, loading, error, reload, changeMode } = usePolicy();
  const [busy, setBusy] = useState(false);

  const emergencyOn = mode === 'log_only';

  const toggle = async () => {
    const next = emergencyOn ? 'block' : 'log_only';
    const msg = emergencyOn
      ? 'Tắt chế độ khẩn cấp? Toàn bộ máy sẽ quay lại CHẶN theo chính sách.'
      : 'BẬT chế độ khẩn cấp? Toàn bộ máy sẽ NGỪNG chặn, chỉ ghi log. Dùng khi agent chặn nhầm.';
    if (!window.confirm(msg)) return;
    setBusy(true);
    try {
      await changeMode(next);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Card title="Công tắc khẩn cấp">
        {loading && <p>Đang tải...</p>}
        {error && <p className="error">{error}</p>}
        {!loading && mode && (
          <>
            <p style={{ fontSize: 18 }}>
              Chế độ hiện tại:{' '}
              {emergencyOn ? (
                <strong style={{ color: '#c0392b' }}>⚠️ CHỈ GHI LOG (khẩn cấp)</strong>
              ) : (
                <strong style={{ color: '#27ae60' }}>🛡️ ĐANG CHẶN</strong>
              )}
            </p>
            <Button onClick={toggle} disabled={busy}>
              {busy
                ? 'Đang đổi...'
                : emergencyOn
                  ? 'Tắt khẩn cấp (quay lại chặn)'
                  : 'Bật khẩn cấp (chỉ ghi log)'}
            </Button>
            <p style={{ color: '#888', marginTop: 8 }}>
              Mỗi máy nhận chế độ mới trong vòng 1 phút (lần heartbeat kế tiếp).
            </p>
          </>
        )}
      </Card>

      <MonitoringCard latest={latest} onSaved={reload} />

      <Card title="Chính sách hiện hành">
        {latest ? (
          <p>
            Phiên bản <strong>#{latest.id}</strong> — tạo bởi {latest.createdBy ?? '—'} lúc{' '}
            {new Date(latest.createdAt).toLocaleString('vi-VN')}.
          </p>
        ) : (
          <p>Chưa có chính sách nào. Agent đang dùng chính sách rỗng (version 0).</p>
        )}
      </Card>
    </>
  );
}
