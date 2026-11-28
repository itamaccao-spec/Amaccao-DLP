namespace DlpAgent;

// Giữ chính sách hiệu lực hiện tại cho các guard đọc. Worker cập nhật khi version/mode đổi.
public sealed class EnforcementState
{
    private static readonly MonitoringFlags AllOff =
        new(false, false, false, false, false, false, false, false, false);

    private volatile EffectivePolicy _policy =
        new(0, "block", new PolicyContent(null, null, null, null, null, null, null, null), null);

    public EffectivePolicy Policy => _policy;
    public int Version => _policy.Version;

    // Mặc định an toàn: coi là đang CHẶN khi chưa rõ mode (chỉ log_only mới ngừng chặn).
    public bool IsBlocking => _policy.Mode != "log_only";

    // Cờ giám sát; thiếu thì coi như tắt hết.
    public MonitoringFlags Mon => _policy.Content.Monitoring ?? AllOff;

    // Từ khoá nhạy cảm để cảnh báo.
    public string[] Keywords => _policy.Content.Keywords ?? Array.Empty<string>();

    // Khoá công ty để mã hoá/giải mã (null nếu server chưa gửi).
    public byte[]? EncryptionKey
    {
        get
        {
            var k = _policy.EncryptionKey;
            if (string.IsNullOrEmpty(k)) return null;
            try { return Convert.FromBase64String(k); }
            catch { return null; }
        }
    }

    public void Update(EffectivePolicy p) => _policy = p;
}
