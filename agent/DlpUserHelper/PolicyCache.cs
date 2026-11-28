namespace DlpUserHelper;

// Giữ cờ giám sát hiện tại, làm mới từ server mỗi 60 giây.
public sealed class PolicyCache : IDisposable
{
    private volatile MonFlags _mon = new(false, false, false, false);
    private volatile string[] _keywords = Array.Empty<string>();
    private readonly HelperClient _client;
    private readonly System.Threading.Timer _timer;

    public PolicyCache(HelperClient client)
    {
        _client = client;
        _timer = new System.Threading.Timer(async _ => await Refresh(), null, 0, 60000);
    }

    public MonFlags Mon => _mon;
    public string[] Keywords => _keywords;

    private async Task Refresh()
    {
        try
        {
            var (mon, keywords) = await _client.GetPolicyAsync(CancellationToken.None);
            _mon = mon;
            _keywords = keywords;
        }
        catch { /* giữ giá trị cũ nếu lỗi mạng */ }
    }

    public void Dispose() => _timer.Dispose();
}
