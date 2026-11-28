namespace DlpUserHelper;

// Quét văn bản (gõ phím, clipboard) tìm từ khoá nhạy cảm; khớp thì gửi cảnh báo về server.
public sealed class KeywordAlert
{
    private readonly PolicyCache _policy;
    private readonly HelperClient _client;

    public KeywordAlert(PolicyCache policy, HelperClient client)
    {
        _policy = policy;
        _client = client;
    }

    public void Check(string source, string? text)
    {
        var keywords = _policy.Keywords;
        if (string.IsNullOrEmpty(text) || keywords.Length == 0) return;
        var lower = text.ToLowerInvariant();
        foreach (var kw in keywords)
        {
            var k = kw.Trim().ToLowerInvariant();
            if (k.Length == 0 || !lower.Contains(k)) continue;
            var snippet = text.Length > 200 ? text[..200] : text;
            _ = _client.PostEventAsync("keyword", $"Phát hiện từ khoá: {kw}",
                new { keyword = kw, source, text = snippet }, CancellationToken.None);
        }
    }
}
