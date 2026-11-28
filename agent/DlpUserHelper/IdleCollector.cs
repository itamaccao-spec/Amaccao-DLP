namespace DlpUserHelper;

// Ghi nhận thời gian nghỉ: báo một lần khi vượt 60 giây không thao tác, reset khi hoạt động lại.
public sealed class IdleCollector
{
    private readonly PolicyCache _policy;
    private readonly HelperReporter _reporter;
    private System.Threading.Timer? _timer;
    private bool _reported;

    public IdleCollector(PolicyCache policy, HelperReporter reporter)
    {
        _policy = policy;
        _reporter = reporter;
    }

    public void Start() => _timer = new System.Threading.Timer(_ => Tick(), null, 30000, 30000);

    private void Tick()
    {
        if (!_policy.Mon.TrackAppUsage) return;
        var idle = Native.IdleSeconds();
        if (idle >= 60 && !_reported)
        {
            _reporter.Log("idle", new { seconds = idle });
            _reported = true;
        }
        else if (idle < 60)
        {
            _reported = false;
        }
    }
}
