using System.Collections.Concurrent;
using System.Runtime.Versioning;

namespace DlpAgent;

// Mã hoá file khi gửi ra ngoài (copy ra USB) và tự giải mã khi file .amcenc về máy có agent.
// Bật theo monitoring.encryptOnSend. Người lạ (máy không có agent/khoá) mở .amcenc là vô nghĩa.
// shortcut: có khe hở plaintext ngắn trước khi mã hoá xong; không airtight như driver kernel.
[SupportedOSPlatform("windows")]
public sealed class EncryptionGuard : IDisposable
{
    private readonly EnforcementState _state;
    private readonly ILogger _log;
    private readonly Dictionary<string, FileSystemWatcher> _removable = new();
    private FileSystemWatcher[] _fixed = Array.Empty<FileSystemWatcher>();
    private readonly ConcurrentQueue<(string path, bool encrypt)> _queue = new();
    private System.Threading.Timer? _driveTimer;
    private System.Threading.Timer? _procTimer;

    public EncryptionGuard(EnforcementState state, ILogger log)
    {
        _state = state;
        _log = log;
    }

    public void Start()
    {
        StartFixedWatchers();
        _driveTimer = new System.Threading.Timer(_ => ReconcileRemovable(), null, 0, 15000);
        _procTimer = new System.Threading.Timer(_ => ProcessQueue(), null, 3000, 3000);
    }

    // Ổ cố định: canh file .amcenc xuất hiện -> giải mã (máy có agent mới đọc được).
    private void StartFixedWatchers()
    {
        var list = new List<FileSystemWatcher>();
        foreach (var d in Drives(DriveType.Fixed))
        {
            try
            {
                var w = new FileSystemWatcher(d, "*" + FileEncryptor.Ext)
                {
                    IncludeSubdirectories = true,
                    EnableRaisingEvents = true,
                    NotifyFilter = NotifyFilters.FileName,
                };
                w.Created += (_, e) => _queue.Enqueue((e.FullPath, false));
                list.Add(w);
            }
            catch (Exception ex)
            {
                _log.LogWarning("EncryptionGuard mở ổ {Drive} lỗi: {Msg}", d, ex.Message);
            }
        }
        _fixed = list.ToArray();
    }

    // Ổ rời: khi bật encryptOnSend, file mới copy ra -> mã hoá.
    private void ReconcileRemovable()
    {
        try
        {
            if (!_state.Mon.EncryptOnSend)
            {
                foreach (var w in _removable.Values) w.Dispose();
                _removable.Clear();
                return;
            }
            var drives = Drives(DriveType.Removable).ToHashSet();
            foreach (var gone in _removable.Keys.Where(k => !drives.Contains(k)).ToList())
            {
                _removable[gone].Dispose();
                _removable.Remove(gone);
            }
            foreach (var d in drives)
            {
                if (_removable.ContainsKey(d)) continue;
                try
                {
                    var w = new FileSystemWatcher(d)
                    {
                        IncludeSubdirectories = true,
                        EnableRaisingEvents = true,
                        NotifyFilter = NotifyFilters.FileName | NotifyFilters.LastWrite,
                    };
                    w.Created += (_, e) => EnqueueEncrypt(e.FullPath);
                    w.Changed += (_, e) => EnqueueEncrypt(e.FullPath);
                    _removable[d] = w;
                }
                catch (Exception ex)
                {
                    _log.LogWarning("EncryptionGuard ổ rời {Drive} lỗi: {Msg}", d, ex.Message);
                }
            }
        }
        catch (Exception ex)
        {
            _log.LogWarning("EncryptionGuard rà ổ rời lỗi: {Msg}", ex.Message);
        }
    }

    private void EnqueueEncrypt(string path)
    {
        if (path.EndsWith(FileEncryptor.Ext, StringComparison.OrdinalIgnoreCase)) return; // đã mã hoá rồi
        _queue.Enqueue((path, true));
    }

    private void ProcessQueue()
    {
        var key = _state.EncryptionKey;
        var n = _queue.Count;
        for (var i = 0; i < n; i++)
        {
            if (!_queue.TryDequeue(out var item)) break;
            try
            {
                if (!File.Exists(item.path)) continue;
                if (IsLocked(item.path)) { _queue.Enqueue(item); continue; } // chờ ghi xong
                if (key is null) continue;

                if (item.encrypt)
                {
                    if (!_state.Mon.EncryptOnSend) continue;
                    var data = File.ReadAllBytes(item.path);
                    if (FileEncryptor.IsEncrypted(data)) continue;
                    File.WriteAllBytes(item.path + FileEncryptor.Ext, FileEncryptor.Encrypt(data, key));
                    File.Delete(item.path);
                    _log.LogInformation("Đã mã hoá file ra ngoài: {Path}", item.path);
                }
                else
                {
                    var data = File.ReadAllBytes(item.path);
                    if (!FileEncryptor.IsEncrypted(data)) continue;
                    var outPath = item.path[..^FileEncryptor.Ext.Length];
                    File.WriteAllBytes(outPath, FileEncryptor.Decrypt(data, key));
                    File.Delete(item.path);
                    _log.LogInformation("Đã giải mã file trên máy DLP: {Path}", outPath);
                }
            }
            catch (Exception ex)
            {
                _log.LogWarning("Xử lý mã hoá {Path} lỗi: {Msg}", item.path, ex.Message);
            }
        }
    }

    private static IEnumerable<string> Drives(DriveType type) =>
        DriveInfo.GetDrives().Where(d => d.DriveType == type && d.IsReady).Select(d => d.Name);

    private static bool IsLocked(string path)
    {
        try
        {
            using var fs = new FileStream(path, FileMode.Open, FileAccess.ReadWrite, FileShare.None);
            return false;
        }
        catch (IOException) { return true; }
        catch { return false; }
    }

    public void Dispose()
    {
        _driveTimer?.Dispose();
        _procTimer?.Dispose();
        foreach (var w in _removable.Values) w.Dispose();
        foreach (var w in _fixed) w.Dispose();
    }
}
