namespace DlpAgent;

// Giữ chính sách hiệu lực hiện tại cho các guard đọc. Worker cập nhật khi version/mode đổi.
public sealed class EnforcementState
{
    private volatile EffectivePolicy _policy =
        new(0, "block", new PolicyContent(null, null, null, null, null, null));

    public EffectivePolicy Policy => _policy;
    public int Version => _policy.Version;

    // Mặc định an toàn: coi là đang CHẶN khi chưa rõ mode (chỉ log_only mới ngừng chặn).
    public bool IsBlocking => _policy.Mode != "log_only";

    public void Update(EffectivePolicy p) => _policy = p;
}
