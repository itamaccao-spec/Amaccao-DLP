using System.Collections.Concurrent;

namespace DlpUserHelper;

// Gom hoạt động rồi gửi server mỗi 10 giây. Lỗi mạng thì giữ lại thử sau.
public sealed class HelperReporter : IDisposable
{
    private const int MaxQueue = 5000;
    private readonly HelperClient _client;
    private readonly string _username = Environment.UserName;
    private readonly ConcurrentQueue<object> _queue = new();
    private readonly System.Threading.Timer _timer;

    public HelperReporter(HelperClient client)
    {
        _client = client;
        _timer = new System.Threading.Timer(_ => Flush(), null, 10000, 10000);
    }

    public void Log(string type, object data)
    {
        if (_queue.Count >= MaxQueue) return;
        _queue.Enqueue(new { occurredAt = DateTime.UtcNow.ToString("o"), type, data });
    }

    private async void Flush()
    {
        var batch = new List<object>();
        while (batch.Count < 200 && _queue.TryDequeue(out var e)) batch.Add(e);
        if (batch.Count == 0) return;
        try
        {
            await _client.PostActivitiesAsync(
                new { username = _username, items = batch }, CancellationToken.None);
        }
        catch
        {
            foreach (var e in batch) _queue.Enqueue(e); // trả lại, thử sau
        }
    }

    public void Dispose() => _timer.Dispose();
}
