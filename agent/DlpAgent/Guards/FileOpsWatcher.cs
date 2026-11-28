using System.Runtime.Versioning;

namespace DlpAgent;

// Ghi nhật ký thao tác file trên ổ RỜI (USB): tạo/xoá — tức copy ra/xoá trên USB.
// Bật/tắt theo cờ monitoring.logFileOps. Rà lại danh sách ổ rời mỗi 15 giây.
[SupportedOSPlatform("windows")]
public sealed class FileOpsWatcher : IDisposable
{
    private readonly EnforcementState _state;
    private readonly ActivityReporter _reporter;
    private readonly ILogger _log;
    private readonly Dictionary<string, FileSystemWatcher> _watchers = new();
    private Timer? _timer;

    public FileOpsWatcher(EnforcementState state, ActivityReporter reporter, ILogger log)
    {
        _state = state;
        _reporter = reporter;
        _log = log;
    }

    public void Start() => _timer = new Timer(_ => Reconcile(), null, 0, 15000);

    private void Reconcile()
    {
        try
        {
            if (!_state.Mon.LogFileOps)
            {
                ClearWatchers();
                return;
            }
            var drives = DriveInfo.GetDrives()
                .Where(d => d.DriveType == DriveType.Removable && d.IsReady)
                .Select(d => d.Name)
                .ToHashSet();

            foreach (var gone in _watchers.Keys.Where(k => !drives.Contains(k)).ToList())
            {
                _watchers[gone].Dispose();
                _watchers.Remove(gone);
            }
            foreach (var d in drives)
            {
                if (_watchers.ContainsKey(d)) continue;
                try
                {
                    var w = new FileSystemWatcher(d)
                    {
                        IncludeSubdirectories = true,
                        EnableRaisingEvents = true,
                        NotifyFilter = NotifyFilters.FileName,
                    };
                    w.Created += (_, e) => _reporter.Log("file_op", new { action = "create", path = e.FullPath });
                    w.Deleted += (_, e) => _reporter.Log("file_op", new { action = "delete", path = e.FullPath });
                    _watchers[d] = w;
                    _log.LogInformation("FileOpsWatcher: theo dõi ổ rời {Drive}", d);
                }
                catch (Exception ex)
                {
                    _log.LogWarning("FileOpsWatcher mở ổ {Drive} lỗi: {Msg}", d, ex.Message);
                }
            }
        }
        catch (Exception ex)
        {
            _log.LogWarning("FileOpsWatcher lỗi: {Msg}", ex.Message);
        }
    }

    private void ClearWatchers()
    {
        foreach (var w in _watchers.Values) w.Dispose();
        _watchers.Clear();
    }

    public void Dispose()
    {
        _timer?.Dispose();
        ClearWatchers();
    }
}
