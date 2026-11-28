using System.Management;
using System.Runtime.Versioning;

namespace DlpAgent;

// Theo dõi lệnh in. Máy in không nằm trong allowlist -> huỷ job (mode=block) và báo sự kiện.
// shortcut: huỷ qua WMI Win32_PrintJob; job in rất nhanh có thể in xong trước khi huỷ kịp —
// chặn chắc nên dùng quyền in theo AD/printer permission (bước 12).
[SupportedOSPlatform("windows")]
public sealed class PrintGuard : IDisposable
{
    private readonly EnforcementState _state;
    private readonly EventReporter _reporter;
    private readonly ILogger _log;
    private ManagementEventWatcher? _watcher;

    public PrintGuard(EnforcementState state, EventReporter reporter, ILogger log)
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
                "__InstanceCreationEvent", TimeSpan.FromSeconds(1), "TargetInstance ISA 'Win32_PrintJob'");
            _watcher = new ManagementEventWatcher(q);
            _watcher.EventArrived += OnArrived;
            _watcher.Start();
            _log.LogInformation("PrintGuard: đang theo dõi lệnh in");
        }
        catch (Exception ex)
        {
            _log.LogWarning("PrintGuard không khởi động được: {Msg}", ex.Message);
        }
    }

    private void OnArrived(object sender, EventArrivedEventArgs e)
    {
        try
        {
            var job = (ManagementBaseObject)e.NewEvent["TargetInstance"];
            var printer = PrintRules.ExtractPrinter(job["Name"] as string);
            if (PrintRules.IsAllowed(printer, _state.Policy.Content.AllowedPrinters)) return;

            var document = job["Document"] as string;
            var owner = job["Owner"] as string;
            var blocking = _state.IsBlocking;
            var action = blocking ? "blocked" : "logged";
            _reporter.Report("print", action, "In ra máy in không được phép",
                new { printer, document, owner }, captureScreenshot: true);

            if (blocking)
            {
                TryCancel(job);
                UserNotifier.Notify("Cảnh báo bảo mật AMACCAO",
                    $"Máy in \"{printer}\" không được phép. Lệnh in đã bị huỷ theo chính sách công ty.");
            }
        }
        catch (Exception ex)
        {
            _log.LogWarning("PrintGuard xử lý lỗi: {Msg}", ex.Message);
        }
    }

    private void TryCancel(ManagementBaseObject job)
    {
        try { ((ManagementObject)job).Delete(); }
        catch (Exception ex) { _log.LogWarning("Huỷ lệnh in lỗi: {Msg}", ex.Message); }
    }

    public void Dispose()
    {
        _watcher?.Stop();
        _watcher?.Dispose();
    }
}
