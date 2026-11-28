using System.Collections.Concurrent;
using System.Runtime.Versioning;

namespace DlpAgent;

// Tự backup tài liệu nhân viên sửa: canh thư mục Documents/Desktop của các user, file tài liệu
// thay đổi (dưới giới hạn kích thước) thì tải lên server. Bật theo monitoring.backupEditedFiles.
// shortcut: backup mỗi lần lưu khác nhau (theo thời điểm sửa); file rất lớn bị bỏ qua; đọc cả vào RAM.
[SupportedOSPlatform("windows")]
public sealed class BackupWatcher : IDisposable
{
    private const long MaxBytes = 8 * 1024 * 1024;
    private static readonly string[] Exts =
        { ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx", ".pdf", ".txt", ".csv" };

    private readonly EnforcementState _state;
    private readonly DlpApiClient _api;
    private readonly AgentState _agent;
    private readonly ILogger _log;
    private readonly List<FileSystemWatcher> _watchers = new();
    private readonly ConcurrentQueue<string> _queue = new();
    private readonly Dictionary<string, long> _lastWrite = new(); // path -> ticks đã backup
    private System.Threading.Timer? _timer;

    public BackupWatcher(EnforcementState state, DlpApiClient api, AgentState agent, ILogger log)
    {
        _state = state;
        _api = api;
        _agent = agent;
        _log = log;
    }

    public void Start()
    {
        foreach (var dir in TargetDirs())
        {
            try
            {
                var w = new FileSystemWatcher(dir)
                {
                    IncludeSubdirectories = true,
                    EnableRaisingEvents = true,
                    NotifyFilter = NotifyFilters.LastWrite | NotifyFilters.FileName,
                };
                w.Created += (_, e) => OnChange(e.FullPath);
                w.Changed += (_, e) => OnChange(e.FullPath);
                _watchers.Add(w);
            }
            catch (Exception ex)
            {
                _log.LogWarning("BackupWatcher mở {Dir} lỗi: {Msg}", dir, ex.Message);
            }
        }
        _timer = new System.Threading.Timer(_ => Process(), null, 5000, 5000);
    }

    private static IEnumerable<string> TargetDirs()
    {
        string usersRoot = Path.Combine(Path.GetPathRoot(Environment.SystemDirectory) ?? "C:\\", "Users");
        if (!Directory.Exists(usersRoot)) yield break;
        foreach (var user in Directory.GetDirectories(usersRoot))
        {
            foreach (var sub in new[] { "Documents", "Desktop" })
            {
                var d = Path.Combine(user, sub);
                if (Directory.Exists(d)) yield return d;
            }
        }
    }

    private void OnChange(string path)
    {
        if (Exts.Contains(Path.GetExtension(path).ToLowerInvariant())) _queue.Enqueue(path);
    }

    private void Process()
    {
        if (!_state.Mon.BackupEditedFiles) { _queue.Clear(); return; }
        var seen = new HashSet<string>();
        var n = _queue.Count;
        for (var i = 0; i < n; i++)
        {
            if (!_queue.TryDequeue(out var path)) break;
            if (!seen.Add(path)) continue;
            try
            {
                if (!File.Exists(path)) continue;
                var info = new FileInfo(path);
                if (info.Length == 0 || info.Length > MaxBytes) continue;
                var ticks = info.LastWriteTimeUtc.Ticks;
                if (_lastWrite.TryGetValue(path, out var last) && last == ticks) continue; // chưa đổi
                if (IsLocked(path)) { _queue.Enqueue(path); continue; } // đang mở, thử lại

                var bytes = File.ReadAllBytes(path);
                _ = _api.SendBackupAsync(_agent.DeviceId!.Value, _agent.DeviceKey!,
                    new { username = Environment.UserName, origPath = path, content = Convert.ToBase64String(bytes) },
                    CancellationToken.None);
                _lastWrite[path] = ticks;
            }
            catch (Exception ex)
            {
                _log.LogWarning("Backup {Path} lỗi: {Msg}", path, ex.Message);
            }
        }
    }

    private static bool IsLocked(string path)
    {
        try
        {
            using var fs = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite);
            return false;
        }
        catch (IOException) { return true; }
        catch { return false; }
    }

    public void Dispose()
    {
        _timer?.Dispose();
        foreach (var w in _watchers) w.Dispose();
    }
}
