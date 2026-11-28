using System.Diagnostics;
using System.Management;
using System.Runtime.Versioning;

namespace DlpAgent;

// Phát hiện USB lưu trữ cắm vào. Serial không nằm trong allowlist -> báo sự kiện;
// mode=block thì gỡ thiết bị (best-effort).
// shortcut: chặn chắc theo serial nên dùng Device Installation Restriction (GPO) ở bước 12;
// đây là lớp phát hiện + chặn mềm, cần quyền admin để gỡ thiết bị.
[SupportedOSPlatform("windows")]
public sealed class UsbGuard : IDisposable
{
    private readonly EnforcementState _state;
    private readonly EventReporter _reporter;
    private readonly ILogger _log;
    private ManagementEventWatcher? _watcher;

    public UsbGuard(EnforcementState state, EventReporter reporter, ILogger log)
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
                "__InstanceCreationEvent", TimeSpan.FromSeconds(2), "TargetInstance ISA 'Win32_DiskDrive'");
            _watcher = new ManagementEventWatcher(q);
            _watcher.EventArrived += OnArrived;
            _watcher.Start();
            _log.LogInformation("UsbGuard: đang theo dõi ổ đĩa cắm vào");
        }
        catch (Exception ex)
        {
            _log.LogWarning("UsbGuard không khởi động được: {Msg}", ex.Message);
        }
    }

    private void OnArrived(object sender, EventArrivedEventArgs e)
    {
        try
        {
            var disk = (ManagementBaseObject)e.NewEvent["TargetInstance"];
            if (disk["InterfaceType"] as string != "USB") return; // chỉ quan tâm USB

            var pnp = disk["PNPDeviceID"] as string ?? "";
            var serial = UsbRules.ExtractSerial(pnp);
            var caption = disk["Caption"] as string ?? "USB";

            if (UsbRules.IsAllowed(serial, _state.Policy.Content.AllowedUsbSerials))
            {
                _log.LogInformation("USB được phép: {Serial}", serial);
                return;
            }

            var blocking = _state.IsBlocking;
            var action = blocking ? "blocked" : "logged";
            _reporter.Report("usb", action, "USB lưu trữ không được phép",
                new { serial, caption }, captureScreenshot: true);

            if (blocking)
            {
                TryRemove(pnp);
                UserNotifier.Notify("Cảnh báo bảo mật AMACCAO",
                    "Thiết bị USB này không được phép sử dụng và đã bị chặn theo chính sách công ty.");
            }
        }
        catch (Exception ex)
        {
            _log.LogWarning("UsbGuard xử lý lỗi: {Msg}", ex.Message);
        }
    }

    // Gỡ thiết bị bằng pnputil (cần quyền admin). Thiết bị có thể hiện lại ở lần cắm sau.
    private void TryRemove(string instanceId)
    {
        try
        {
            Process.Start(new ProcessStartInfo("pnputil", $"/remove-device \"{instanceId}\"")
            {
                UseShellExecute = false,
                CreateNoWindow = true,
            });
        }
        catch (Exception ex)
        {
            _log.LogWarning("Gỡ USB lỗi: {Msg}", ex.Message);
        }
    }

    public void Dispose()
    {
        _watcher?.Stop();
        _watcher?.Dispose();
    }
}
