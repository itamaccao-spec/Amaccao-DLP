using System.Diagnostics;
using System.Management;
using System.Runtime.Versioning;

namespace DlpAgent;

// Phát hiện tiến trình khởi chạy; nếu tên nằm trong danh sách cấm thì tắt (mode=block) và báo sự kiện.
// shortcut: tắt theo tên tiến trình; app đổi tên file sẽ lách được — chặn chắc cần AppLocker/WDAC (bước 12).
[SupportedOSPlatform("windows")]
public sealed class AppGuard : IDisposable
{
    private readonly EnforcementState _state;
    private readonly EventReporter _reporter;
    private readonly ILogger _log;
    private ManagementEventWatcher? _watcher;

    public AppGuard(EnforcementState state, EventReporter reporter, ILogger log)
    {
        _state = state;
        _reporter = reporter;
        _log = log;
    }

    public void Start()
    {
        try
        {
            var q = new WqlEventQuery(
                "__InstanceCreationEvent", TimeSpan.FromSeconds(1), "TargetInstance ISA 'Win32_Process'");
            _watcher = new ManagementEventWatcher(q);
            _watcher.EventArrived += OnArrived;
            _watcher.Start();
            _log.LogInformation("AppGuard: đang theo dõi tiến trình khởi chạy");
        }
        catch (Exception ex)
        {
            _log.LogWarning("AppGuard không khởi động được: {Msg}", ex.Message);
        }
    }

    private void OnArrived(object sender, EventArrivedEventArgs e)
    {
        try
        {
            var proc = (ManagementBaseObject)e.NewEvent["TargetInstance"];
            var name = proc["Name"] as string;
            if (!AppRules.IsBlocked(name, _state.Policy.Content.BlockedApps)) return;

            var blocking = _state.IsBlocking;
            var action = blocking ? "blocked" : "logged";
            _reporter.Report("app", action, "Ứng dụng bị cấm", new { name }, captureScreenshot: true);

            if (blocking)
            {
                TryKill(Convert.ToInt32(proc["ProcessId"]));
                UserNotifier.Notify("Cảnh báo bảo mật AMACCAO",
                    $"Ứng dụng \"{name}\" không được phép và đã bị đóng theo chính sách công ty.");
            }
        }
        catch (Exception ex)
        {
            _log.LogWarning("AppGuard xử lý lỗi: {Msg}", ex.Message);
        }
    }

    private void TryKill(int pid)
    {
        try { Process.GetProcessById(pid).Kill(); }
        catch (Exception ex) { _log.LogWarning("Tắt tiến trình {Pid} lỗi: {Msg}", pid, ex.Message); }
    }

    public void Dispose()
    {
        _watcher?.Stop();
        _watcher?.Dispose();
    }
}
