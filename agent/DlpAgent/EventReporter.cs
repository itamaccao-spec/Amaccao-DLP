using System.Collections.Concurrent;
using System.Runtime.Versioning;

namespace DlpAgent;

// Gom sự kiện rồi gửi server theo lô. Mất mạng thì giữ lại, thử nhịp sau.
[SupportedOSPlatform("windows")]
public sealed class EventReporter
{
    private const int MaxQueue = 2000; // chặn phình bộ nhớ khi server chết lâu

    private readonly DlpApiClient _api;
    private readonly int _deviceId;
    private readonly string _deviceKey;
    private readonly ILogger _log;
    private readonly ConcurrentQueue<object> _queue = new();

    public EventReporter(DlpApiClient api, int deviceId, string deviceKey, ILogger log)
    {
        _api = api;
        _deviceId = deviceId;
        _deviceKey = deviceKey;
        _log = log;
    }

    // Ghi nhận một sự kiện. Chỉ chụp màn hình khi thật sự CHẶN (bằng chứng vi phạm).
    public void Report(string channel, string action, string rule, object? detail, bool captureScreenshot)
    {
        if (_queue.Count >= MaxQueue) return; // shortcut: bỏ sự kiện khi hàng đợi đầy
        string? shot = captureScreenshot && action == "blocked" ? ScreenCapturer.CaptureJpegBase64() : null;
        _queue.Enqueue(new
        {
            occurredAt = DateTime.UtcNow.ToString("o"),
            channel,
            action,
            rule,
            username = Environment.UserName,
            detail,
            screenshotB64 = shot,
        });
    }

    public async Task FlushLoopAsync(CancellationToken ct)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(5));
        while (await SafeWait(timer, ct))
        {
            var batch = new List<object>();
            while (batch.Count < 20 && _queue.TryDequeue(out var e)) batch.Add(e);
            if (batch.Count == 0) continue;
            try
            {
                await _api.SendEventsAsync(_deviceId, _deviceKey, new { events = batch }, ct);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                _log.LogWarning("Gửi sự kiện lỗi ({Msg}), giữ lại thử sau", ex.Message);
                foreach (var e in batch) _queue.Enqueue(e); // trả lại hàng đợi
            }
        }
    }

    private static async Task<bool> SafeWait(PeriodicTimer t, CancellationToken ct)
    {
        try { return await t.WaitForNextTickAsync(ct); }
        catch (OperationCanceledException) { return false; }
    }
}
