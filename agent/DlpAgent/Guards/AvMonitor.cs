using System.Management;
using System.Runtime.Versioning;

namespace DlpAgent;

// Định kỳ kiểm tra phần mềm diệt virus (root\SecurityCenter2). Báo sự kiện khi KHÔNG có AV
// hoặc AV bị tắt. Chỉ báo khi trạng thái chuyển xấu để khỏi spam.
[SupportedOSPlatform("windows")]
public sealed class AvMonitor
{
    private readonly EventReporter _reporter;
    private readonly ILogger _log;
    private bool _lastHealthy = true;

    public AvMonitor(EventReporter reporter, ILogger log)
    {
        _reporter = reporter;
        _log = log;
    }

    public async Task RunAsync(CancellationToken ct)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromMinutes(5));
        do
        {
            CheckOnce();
        } while (await SafeWait(timer, ct));
    }

    private void CheckOnce()
    {
        try
        {
            var (healthy, detail) = Inspect();
            if (!healthy && _lastHealthy)
                _reporter.Report("av", "logged", "Diệt virus không hoạt động", detail, captureScreenshot: false);
            _lastHealthy = healthy;
        }
        catch (Exception ex)
        {
            _log.LogWarning("AvMonitor lỗi: {Msg}", ex.Message);
        }
    }

    private static (bool healthy, object detail) Inspect()
    {
        using var searcher = new ManagementObjectSearcher(
            @"root\SecurityCenter2", "SELECT displayName, productState FROM AntiVirusProduct");
        var products = new List<object>();
        bool anyEnabled = false;
        foreach (ManagementObject mo in searcher.Get())
        {
            var name = mo["displayName"] as string ?? "?";
            var state = Convert.ToInt32(mo["productState"]);
            var enabled = AvRules.LooksEnabled(state);
            anyEnabled |= enabled;
            products.Add(new { name, enabled });
        }
        bool healthy = products.Count > 0 && anyEnabled;
        return (healthy, new { products });
    }

    private static async Task<bool> SafeWait(PeriodicTimer t, CancellationToken ct)
    {
        try { return await t.WaitForNextTickAsync(ct); }
        catch (OperationCanceledException) { return false; }
    }
}
