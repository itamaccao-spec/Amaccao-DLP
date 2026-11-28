using System.Diagnostics;

namespace DlpUserHelper;

// Thống kê thời lượng dùng app: 5 giây/lần xem cửa sổ đang focus; app đổi thì chốt phiên trước.
public sealed class AppUsageCollector
{
    private readonly PolicyCache _policy;
    private readonly HelperReporter _reporter;
    private System.Threading.Timer? _timer;
    private string _app = "";
    private string _title = "";
    private DateTime _since = DateTime.UtcNow;

    public AppUsageCollector(PolicyCache policy, HelperReporter reporter)
    {
        _policy = policy;
        _reporter = reporter;
    }

    public void Start() => _timer = new System.Threading.Timer(_ => Tick(), null, 5000, 5000);

    private void Tick()
    {
        if (!_policy.Mon.TrackAppUsage) return;
        Native.GetWindowThreadProcessId(Native.GetForegroundWindow(), out var pid);
        string app;
        try { app = Process.GetProcessById((int)pid).ProcessName; }
        catch { app = ""; }
        var title = Native.ForegroundTitle();

        if (app != _app)
        {
            Emit();
            _app = app;
            _title = title;
            _since = DateTime.UtcNow;
        }
        else
        {
            _title = title;
        }
    }

    private void Emit()
    {
        if (_app.Length == 0) return;
        var seconds = (int)(DateTime.UtcNow - _since).TotalSeconds;
        if (seconds <= 0) return;
        _reporter.Log("app_usage", new { app = _app, title = _title, seconds });
    }
}
