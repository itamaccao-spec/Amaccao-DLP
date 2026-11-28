using Microsoft.Data.Sqlite;
using System.Runtime.Versioning;

namespace DlpAgent;

// Thu lịch sử duyệt web từ Chrome/Edge (đọc file History SQLite trong profile người dùng).
// Không soi HTTPS — chỉ đọc lịch sử trình duyệt tự lưu. Bật theo monitoring.logWebHistory.
// shortcut: chỉ Chrome/Edge profile Default; Firefox/profile khác bổ sung sau. Mốc tính từ lúc
// agent khởi động (không hồi cứu lịch sử cũ) để tránh đổ cả nghìn dòng.
[SupportedOSPlatform("windows")]
public sealed class WebHistoryCollector
{
    private static readonly string[] RelPaths =
    {
        @"AppData\Local\Google\Chrome\User Data\Default\History",
        @"AppData\Local\Microsoft\Edge\User Data\Default\History",
    };

    private readonly EnforcementState _state;
    private readonly ActivityReporter _reporter;
    private readonly KeywordScanner _keyword;
    private readonly ILogger _log;
    private readonly Dictionary<string, long> _last = new(); // theo từng file: chrome-time lớn nhất đã gửi

    public WebHistoryCollector(EnforcementState state, ActivityReporter reporter, KeywordScanner keyword, ILogger log)
    {
        _state = state;
        _reporter = reporter;
        _keyword = keyword;
        _log = log;
    }

    public async Task RunAsync(CancellationToken ct)
    {
        var baseline = ChromeTime.FromUtc(DateTime.UtcNow);
        using var timer = new PeriodicTimer(TimeSpan.FromMinutes(2));
        do
        {
            if (_state.Mon.LogWebHistory) Collect(baseline);
        } while (await SafeWait(timer, ct));
    }

    private void Collect(long baseline)
    {
        try
        {
            var usersDir = Path.Combine(Path.GetPathRoot(Environment.SystemDirectory) ?? "C:\\", "Users");
            foreach (var userDir in Directory.GetDirectories(usersDir))
            {
                foreach (var rel in RelPaths)
                {
                    var path = Path.Combine(userDir, rel);
                    if (File.Exists(path)) CollectFile(path, baseline);
                }
            }
        }
        catch (Exception ex)
        {
            _log.LogWarning("WebHistoryCollector lỗi: {Msg}", ex.Message);
        }
    }

    private void CollectFile(string path, long baseline)
    {
        var since = _last.TryGetValue(path, out var v) ? v : baseline;
        var temp = Path.Combine(Path.GetTempPath(), $"dlp-hist-{Guid.NewGuid():N}.db");
        try
        {
            // Copy ra temp vì file đang bị trình duyệt khoá.
            using (var src = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite))
            using (var dst = File.Create(temp))
                src.CopyTo(dst);

            using var conn = new SqliteConnection($"Data Source={temp};Mode=ReadOnly");
            conn.Open();
            using var cmd = conn.CreateCommand();
            cmd.CommandText =
                "SELECT url, title, last_visit_time FROM urls WHERE last_visit_time > $since " +
                "ORDER BY last_visit_time LIMIT 500";
            cmd.Parameters.AddWithValue("$since", since);
            using var reader = cmd.ExecuteReader();
            long max = since;
            while (reader.Read())
            {
                var url = reader.GetString(0);
                var title = reader.IsDBNull(1) ? "" : reader.GetString(1);
                var t = reader.GetInt64(2);
                if (t > max) max = t;
                _reporter.Log("web_history",
                    new { url, title, at = ChromeTime.ToUtc(t).ToString("o") });
                _keyword.Scan("web", $"{title} {url}");
            }
            _last[path] = max;
        }
        catch (Exception ex)
        {
            _log.LogWarning("Đọc lịch sử {Path} lỗi: {Msg}", path, ex.Message);
        }
        finally
        {
            try { File.Delete(temp); } catch { /* bỏ qua */ }
        }
    }

    private static async Task<bool> SafeWait(PeriodicTimer t, CancellationToken ct)
    {
        try { return await t.WaitForNextTickAsync(ct); }
        catch (OperationCanceledException) { return false; }
    }
}

// Chrome/Edge lưu thời gian = số micro-giây từ 1601-01-01 UTC.
public static class ChromeTime
{
    private static readonly DateTime Epoch = new(1601, 1, 1, 0, 0, 0, DateTimeKind.Utc);

    public static DateTime ToUtc(long micros) => Epoch.AddTicks(micros * 10);
    public static long FromUtc(DateTime utc) => (utc - Epoch).Ticks / 10;

#if DEBUG
    public static void SelfCheck()
    {
        System.Diagnostics.Debug.Assert(ToUtc(0) == Epoch);
        var now = new DateTime(2026, 11, 28, 0, 0, 0, DateTimeKind.Utc);
        System.Diagnostics.Debug.Assert(ToUtc(FromUtc(now)) == now);
    }
#endif
}
