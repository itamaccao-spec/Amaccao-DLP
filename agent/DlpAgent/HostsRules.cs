using System.Text;

namespace DlpAgent;

// Thuần: dựng khối hosts chặn domain và ghép vào file hosts giữa 2 dấu mốc (idempotent).
public static class HostsRules
{
    public const string Begin = "# >>> AMACCAO DLP (managed) >>>";
    public const string End = "# <<< AMACCAO DLP (managed) <<<";

    public static string BuildBlock(string[]? domains)
    {
        var clean = (domains ?? Array.Empty<string>())
            .Select(d => d.Trim().ToLowerInvariant())
            .Where(d => d.Length > 0)
            .Distinct()
            .ToArray();
        if (clean.Length == 0) return "";
        var sb = new StringBuilder();
        sb.AppendLine(Begin);
        foreach (var d in clean)
        {
            sb.AppendLine($"0.0.0.0 {d}");
            if (!d.StartsWith("www.")) sb.AppendLine($"0.0.0.0 www.{d}");
        }
        sb.Append(End);
        return sb.ToString();
    }

    // Thay khối quản lý cũ bằng khối mới, giữ nguyên phần hosts còn lại.
    public static string Splice(string hosts, string managedBlock)
    {
        var lines = hosts.Replace("\r\n", "\n").Split('\n').ToList();
        int b = lines.FindIndex(l => l.Trim() == Begin);
        int e = lines.FindIndex(l => l.Trim() == End);
        if (b >= 0 && e >= b) lines.RemoveRange(b, e - b + 1);
        while (lines.Count > 0 && lines[^1].Trim().Length == 0) lines.RemoveAt(lines.Count - 1);
        var baseText = string.Join(Environment.NewLine, lines);
        if (managedBlock.Length == 0)
            return baseText.Length == 0 ? "" : baseText + Environment.NewLine;
        var prefix = baseText.Length == 0 ? "" : baseText + Environment.NewLine + Environment.NewLine;
        return prefix + managedBlock + Environment.NewLine;
    }

#if DEBUG
    public static void SelfCheck()
    {
        var block = BuildBlock(new[] { "Facebook.com", "facebook.com", "" });
        System.Diagnostics.Debug.Assert(block.Contains("0.0.0.0 facebook.com"));
        System.Diagnostics.Debug.Assert(block.Contains("0.0.0.0 www.facebook.com"));
        var once = Splice("127.0.0.1 localhost", block);
        var twice = Splice(once, block); // áp 2 lần vẫn ra như 1 lần
        System.Diagnostics.Debug.Assert(once == twice);
        var cleared = Splice(once, "");
        System.Diagnostics.Debug.Assert(!cleared.Contains(Begin));
        System.Diagnostics.Debug.Assert(cleared.Contains("127.0.0.1 localhost"));
    }
#endif
}
