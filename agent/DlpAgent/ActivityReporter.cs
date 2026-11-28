using System.Collections.Concurrent;
using System.Runtime.Versioning;

namespace DlpAgent;

// Gom nhật ký hoạt động (thụ động, lượng lớn) rồi gửi server theo lô 10 giây/lần.
[SupportedOSPlatform("windows")]
public sealed class ActivityReporter
{
    private const int MaxQueue = 5000; // chặn phình bộ nhớ khi server chết lâu

    private readonly DlpApiClient _api;
    private readonly int _deviceId;
    private readonly string _deviceKey;
    private readonly ILogger _log;
    private readonly ConcurrentQueue<object> _queue = new();

    public ActivityReporter(DlpApiClient api, int deviceId, string deviceKey, ILogger log)
    {
        _api = api;
        _deviceId = deviceId;
        _deviceKey = deviceKey;
        _log = log;
    }

    public void Log(string type, object data)
    {
        if (_queue.Count >= MaxQueue) return;
        _queue.Enqueue(new { occurredAt = DateTime.UtcNow.ToString("o"), type, data });
    }

    public async Task FlushLoopAsync(CancellationToken ct)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(10));
        while (await SafeWait(timer, ct))
        {
            var batch = new List<object>();
            while (batch.Count < 200 && _queue.TryDequeue(out var e)) batch.Add(e);
            if (batch.Count == 0) continue;
            try
            {
                await _api.SendActivitiesAsync(_deviceId, _deviceKey,
                    new { username = Environment.UserName, items = batch }, ct);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                _log.LogWarning("Gửi hoạt động lỗi ({Msg}), giữ lại thử sau", ex.Message);
                foreach (var e in batch) _queue.Enqueue(e);
            }
        }
    }

    private static async Task<bool> SafeWait(PeriodicTimer t, CancellationToken ct)
    {
        try { return await t.WaitForNextTickAsync(ct); }
        catch (OperationCanceledException) { return false; }
    }
}
