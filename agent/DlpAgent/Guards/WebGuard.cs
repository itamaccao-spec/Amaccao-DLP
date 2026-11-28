using System.Runtime.Versioning;

namespace DlpAgent;

// Lọc web bằng file hosts (máy-rộng, chạy được từ service SYSTEM, không soi nội dung).
// Chặn các domain trong blockedDomains; mode=log_only thì gỡ khối chặn.
// shortcut: hosts không báo được từng lượt truy cập bị chặn (không có proxy); chỉ báo khi
// cập nhật danh sách. Allowlist default-deny tầng mạng nằm ở proxy/firewall (ngoài agent).
[SupportedOSPlatform("windows")]
public sealed class WebGuard
{
    private static readonly string HostsPath = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.System), "drivers", "etc", "hosts");

    private readonly EventReporter _reporter;
    private readonly ILogger _log;
    private string? _lastBlock;

    public WebGuard(EventReporter reporter, ILogger log)
    {
        _reporter = reporter;
        _log = log;
    }

    public void Apply(EffectivePolicy policy, bool blocking)
    {
        try
        {
            var domains = blocking ? policy.Content.BlockedDomains : Array.Empty<string>();
            var block = HostsRules.BuildBlock(domains);
            if (block == _lastBlock) return; // không đổi -> khỏi ghi lại

            var current = File.Exists(HostsPath) ? File.ReadAllText(HostsPath) : "";
            File.WriteAllText(HostsPath, HostsRules.Splice(current, block));
            _lastBlock = block;

            var count = blocking ? policy.Content.BlockedDomains?.Length ?? 0 : 0;
            _log.LogInformation("WebGuard: cập nhật hosts, chặn {Count} domain", count);
            _reporter.Report("web", "logged", "Cập nhật danh sách chặn web",
                new { blockedCount = count, enforcing = blocking }, captureScreenshot: false);
        }
        catch (Exception ex)
        {
            _log.LogWarning("WebGuard ghi hosts lỗi: {Msg}", ex.Message);
        }
    }
}
