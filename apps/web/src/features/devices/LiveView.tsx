import { useEffect, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { api } from '../../services/api';

// Xem màn hình trực tiếp (near-live): giữ phiên xem bằng cách gọi requestLive định kỳ,
// và làm mới ảnh ~1.5 giây/lần.
export function LiveView({ deviceId, hostname, onClose }: { deviceId: number; hostname: string; onClose: () => void }) {
  const [tick, setTick] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const keepAlive = () => api.devices.requestLive(deviceId).catch((e) => alive && setError((e as Error).message));
    keepAlive();
    const kaTimer = setInterval(keepAlive, 10000);
    const frameTimer = setInterval(() => alive && setTick((t) => t + 1), 1500);
    return () => {
      alive = false;
      clearInterval(kaTimer);
      clearInterval(frameTimer);
    };
  }, [deviceId]);

  return (
    <Card title={`Màn hình: ${hostname}`}>
      <div className="form-row">
        <Button variant="ghost" onClick={onClose}>
          Đóng
        </Button>
        <span style={{ color: '#888' }}>Tự làm mới ~1.5 giây/lần.</span>
      </div>
      {error && <p className="error">{error}</p>}
      <img
        src={`${api.devices.frameUrl(deviceId)}?t=${tick}`}
        alt="Màn hình máy"
        style={{ maxWidth: '100%', border: '1px solid #ddd', borderRadius: 4 }}
        onError={() => setError('Chưa nhận được khung hình (máy phải online và có người đăng nhập).')}
      />
    </Card>
  );
}
