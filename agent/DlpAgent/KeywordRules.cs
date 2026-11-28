namespace DlpAgent;

// Thuần: tìm các từ khoá nhạy cảm xuất hiện trong một đoạn văn bản (không phân biệt hoa/thường).
public static class KeywordRules
{
    public static List<string> Match(string? text, string[] keywords)
    {
        var hits = new List<string>();
        if (string.IsNullOrEmpty(text) || keywords.Length == 0) return hits;
        var lower = text.ToLowerInvariant();
        foreach (var kw in keywords)
        {
            var k = kw.Trim().ToLowerInvariant();
            if (k.Length > 0 && lower.Contains(k)) hits.Add(kw);
        }
        return hits;
    }

#if DEBUG
    public static void SelfCheck()
    {
        var kws = new[] { "tuyệt mật", "Lương" };
        var hits = Match("Bảng LƯƠNG tháng 11 tuyệt mật", kws);
        System.Diagnostics.Debug.Assert(hits.Count == 2);
        System.Diagnostics.Debug.Assert(Match("văn bản thường", kws).Count == 0);
        System.Diagnostics.Debug.Assert(Match("", kws).Count == 0);
    }
#endif
}
