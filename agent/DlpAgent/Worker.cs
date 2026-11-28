using System.Net;
using System.Net.Sockets;
using System.Runtime.InteropServices;
using Microsoft.Extensions.Options;

namespace DlpAgent;

// Vòng đời agent: enroll một lần (giữ danh tính), rồi heartbeat đều đặn.
// Mất mạng thì bỏ qua nhịp này và thử lại nhịp sau — không làm agent chết.
public sealed class Worker : BackgroundService
{
    private const string AgentVersion = "1.0.0";

    private readonly ILogger<Worker> _log;
    private readonly DlpApiClient _api;
    private readonly AgentOptions _opt;
    private readonly AgentState _state;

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

        var interval = TimeSpan.FromSeconds(Math.Max(10, _opt.HeartbeatSeconds));
        using var timer = new PeriodicTimer(interval);
        do
        {
            await HeartbeatOnceAsync(ct);
        } while (await WaitQuietlyAsync(timer, ct));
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
            var body = new { ip = PrimaryIpv4(), lastUser = Environment.UserName, agentVersion = AgentVersion };
            var hb = await _api.HeartbeatAsync(_state.DeviceId!.Value, _state.DeviceKey!, body, ct);
            _log.LogInformation("Heartbeat OK: mode={Mode} policyVersion={Ver}", hb.Mode, hb.PolicyVersion);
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
}
