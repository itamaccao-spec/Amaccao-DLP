using System.Diagnostics;
using System.Net;
using System.Net.Sockets;
using System.Runtime.InteropServices;
using System.Runtime.Versioning;
using Microsoft.Extensions.Options;

namespace DlpAgent;

// Vòng đời agent: enroll một lần (giữ danh tính), rồi heartbeat đều đặn.
// Mất mạng thì bỏ qua nhịp này và thử lại nhịp sau — không làm agent chết.
[SupportedOSPlatform("windows")]
public sealed class Worker : BackgroundService
{
    private const string AgentVersion = "1.0.0";

    private readonly ILogger<Worker> _log;
    private readonly DlpApiClient _api;
    private readonly AgentOptions _opt;
    private readonly AgentState _state;
    private readonly EnforcementState _enf = new();
    private EventReporter? _reporter;
    private ActivityReporter? _activity;
    private UsbGuard? _usb;
    private AppGuard? _app;
    private PrintGuard? _print;
    private WebGuard? _web;
    private UsbWriteGuard? _usbWrite;
    private FileOpsWatcher? _fileOps;
    private EncryptionGuard? _encryption;
    private BackupWatcher? _backup;
    private bool _updateStaged;

    public Worker(ILogger<Worker> log, DlpApiClient api, IOptions<AgentOptions> opt)
    {
        _log = log;
        _api = api;
        _opt = opt.Value;
        _state = AgentState.Load();
    }

    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        if (!_state.IsEnrolled)
            await EnrollWithRetryAsync(ct);
        if (!_state.IsEnrolled)
            return; // bị huỷ khi đang enroll

#if DEBUG
        UsbRules.SelfCheck();
        AppRules.SelfCheck();
        AvRules.SelfCheck();
        PrintRules.SelfCheck();
        HostsRules.SelfCheck();
        VersionRules.SelfCheck();
        ChromeTime.SelfCheck();
        FileEncryptor.SelfCheck();
        SoftwareDiff.SelfCheck();
        KeywordRules.SelfCheck();
#endif
        StartEnforcement(ct);
        await RefreshPolicyAsync(ct); // tải chính sách & áp hosts ngay sau khi guard sẵn sàng

        var interval = TimeSpan.FromSeconds(Math.Max(10, _opt.HeartbeatSeconds));
        using var timer = new PeriodicTimer(interval);
        do
        {
            await HeartbeatOnceAsync(ct);
        } while (await WaitQuietlyAsync(timer, ct));
    }

    // Bật các guard sau khi đã có danh tính máy. Guard nào lỗi cũng không chặn guard khác.
    private void StartEnforcement(CancellationToken ct)
    {
        _reporter = new EventReporter(_api, _state.DeviceId!.Value, _state.DeviceKey!, _log);
        _ = _reporter.FlushLoopAsync(ct);
        _usb = new UsbGuard(_enf, _reporter, _log);
        _usb.Start();
        _app = new AppGuard(_enf, _reporter, _log);
        _app.Start();
        _print = new PrintGuard(_enf, _reporter, _log);
        _print.Start();
        _web = new WebGuard(_reporter, _log);
        _ = new AvMonitor(_reporter, _log).RunAsync(ct);

        // Giám sát thụ động (nhật ký hoạt động)
        _activity = new ActivityReporter(_api, _state.DeviceId!.Value, _state.DeviceKey!, _log);
        _ = _activity.FlushLoopAsync(ct);
        _usbWrite = new UsbWriteGuard(_log);
        _fileOps = new FileOpsWatcher(_enf, _activity, _log);
        _fileOps.Start();
        _encryption = new EncryptionGuard(_enf, _log);
        _encryption.Start();
        _backup = new BackupWatcher(_enf, _api, _state, _log);
        _backup.Start();
        var keyword = new KeywordScanner(_enf, _reporter);
        _ = new WebHistoryCollector(_enf, _activity, keyword, _log).RunAsync(ct);
        _ = new InventoryCollector(_api, _state, _activity, _log).RunAsync(ct);
        _ = SuperviseHelperAsync(ct);
        _ = PollCommandsAsync(ct);
    }

    // Lấy lệnh điều khiển từ xa, thực thi rồi báo kết quả. Poll mỗi 5 giây.
    private async Task PollCommandsAsync(CancellationToken ct)
    {
        var exec = new CommandExecutor(_log);
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(5));
        do
        {
            try
            {
                var res = await _api.GetCommandsAsync(_state.DeviceId!.Value, _state.DeviceKey!, ct);
                foreach (var cmd in res.Commands ?? Array.Empty<RemoteCommand>())
                {
                    var (status, result) = exec.Execute(cmd);
                    try
                    {
                        await _api.PostCommandResultAsync(
                            _state.DeviceId!.Value, _state.DeviceKey!, cmd.Id, status, result, ct);
                    }
                    catch (Exception ex) when (ex is not OperationCanceledException)
                    {
                        _log.LogWarning("Gửi kết quả lệnh lỗi: {Msg}", ex.Message);
                    }
                }
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                _log.LogWarning("Poll lệnh lỗi: {Msg}", ex.Message);
            }
        } while (await WaitQuietlyAsync(timer, ct));
    }

    // Đảm bảo helper (DlpUserHelper) luôn chạy trong phiên user; phóng lại nếu chưa có.
    private async Task SuperviseHelperAsync(CancellationToken ct)
    {
        var exe = Path.Combine(AppContext.BaseDirectory, "DlpUserHelper.exe");
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(30));
        do
        {
            try
            {
                if (File.Exists(exe) && Process.GetProcessesByName("DlpUserHelper").Length == 0)
                    SessionLauncher.Launch(exe, _log);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                _log.LogWarning("Giám sát helper lỗi: {Msg}", ex.Message);
            }
        } while (await WaitQuietlyAsync(timer, ct));
    }

    // Tải chính sách hiệu lực. Gọi lúc khởi động và mỗi khi heartbeat báo version/mode đổi.
    private async Task RefreshPolicyAsync(CancellationToken ct)
    {
        try
        {
            var p = await _api.GetPolicyAsync(_state.DeviceId!.Value, _state.DeviceKey!, ct);
            _enf.Update(p);
            _web?.Apply(p, _enf.IsBlocking); // cập nhật danh sách chặn web theo chính sách
            _usbWrite?.Apply(_enf.Mon.BlockUsbWrite); // cấm/cho ghi USB theo chính sách
            _log.LogInformation("Cập nhật chính sách: version={Ver} mode={Mode}", p.Version, p.Mode);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            _log.LogWarning("Tải chính sách lỗi ({Msg}), giữ chính sách cũ", ex.Message);
        }
    }

    // Tải gói agent mới về thư mục staging. shortcut: việc thay thế + khởi động lại do watchdog/
    // trình cài (install-agent.ps1) thực hiện; agent chỉ tải sẵn để giảm thời gian ngừng.
    private async Task TryStageUpdateAsync(string version, CancellationToken ct)
    {
        try
        {
            var dir = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.CommonApplicationData),
                "AmaccaoDlp", "update");
            Directory.CreateDirectory(dir);
            var dest = Path.Combine(dir, "DlpAgent.zip");
            await _api.DownloadPackageAsync(_state.DeviceId!.Value, _state.DeviceKey!, dest, ct);
            _updateStaged = true;
            _log.LogInformation("Đã tải bản agent {Version} về {Dest}, chờ cài", version, dest);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            _log.LogWarning("Tải bản cập nhật lỗi: {Msg}", ex.Message);
        }
    }

    private async Task EnrollWithRetryAsync(CancellationToken ct)
    {
        while (!ct.IsCancellationRequested)
        {
            try
            {
                var body = new
                {
                    enrollSecret = _opt.EnrollSecret,
                    hostname = Environment.MachineName,
                    adComputer = (string?)null,
                    osVersion = RuntimeInformation.OSDescription,
                    agentVersion = AgentVersion,
                };
                var result = await _api.EnrollAsync(body, ct);
                _state.DeviceId = result.DeviceId;
                _state.DeviceKey = result.DeviceKey;
                _state.Save();
                _log.LogInformation("Đã enroll, deviceId={DeviceId}", result.DeviceId);
                return;
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                _log.LogWarning("Enroll thất bại ({Msg}), thử lại sau 10s", ex.Message);
                await DelayQuietlyAsync(TimeSpan.FromSeconds(10), ct);
            }
        }
    }

    private async Task HeartbeatOnceAsync(CancellationToken ct)
    {
        if (!_state.IsEnrolled) return;
        try
        {
            var body = new
            {
                ip = PrimaryIpv4(),
                lastUser = Environment.UserName,
                agentVersion = AgentVersion,
                hostname = Environment.MachineName, // cập nhật khi máy đổi tên
            };
            var hb = await _api.HeartbeatAsync(_state.DeviceId!.Value, _state.DeviceKey!, body, ct);
            _log.LogInformation("Heartbeat OK: mode={Mode} policyVersion={Ver}", hb.Mode, hb.PolicyVersion);
            // Server đổi chính sách hoặc gạt công tắc khẩn cấp -> tải lại.
            if (hb.PolicyVersion != _enf.Version || hb.Mode != _enf.Policy.Mode)
                await RefreshPolicyAsync(ct);
            // Có bản agent mới hơn -> tải về chờ cài (chỉ một lần).
            if (!_updateStaged && VersionRules.IsNewer(hb.LatestAgentVersion, AgentVersion))
                await TryStageUpdateAsync(hb.LatestAgentVersion!, ct);
        }
        catch (HttpRequestException ex) when (ex.StatusCode == HttpStatusCode.Unauthorized)
        {
            // Máy bị thu hồi hoặc khoá sai. Không tự enroll lại để tôn trọng việc thu hồi.
            _log.LogWarning("Heartbeat bị từ chối (401): máy có thể đã bị thu hồi");
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            _log.LogWarning("Heartbeat lỗi ({Msg}), sẽ thử lại nhịp sau", ex.Message);
        }
    }

    // lastUser dùng Environment.UserName (là SYSTEM khi chạy như service).
    // shortcut: lấy đúng user đang đăng nhập cần WTS/WMI; làm ở bước thu thập sự kiện (bước 4).

    private static string? PrimaryIpv4()
    {
        try
        {
            return Dns.GetHostEntry(Dns.GetHostName()).AddressList
                .FirstOrDefault(a => a.AddressFamily == AddressFamily.InterNetwork)?.ToString();
        }
        catch
        {
            return null;
        }
    }

    private static async Task<bool> WaitQuietlyAsync(PeriodicTimer timer, CancellationToken ct)
    {
        try { return await timer.WaitForNextTickAsync(ct); }
        catch (OperationCanceledException) { return false; }
    }

    private static async Task DelayQuietlyAsync(TimeSpan delay, CancellationToken ct)
    {
        try { await Task.Delay(delay, ct); }
        catch (OperationCanceledException) { }
    }

    public override void Dispose()
    {
        _usb?.Dispose();
        _app?.Dispose();
        _print?.Dispose();
        _fileOps?.Dispose();
        _encryption?.Dispose();
        _backup?.Dispose();
        base.Dispose();
    }
}
