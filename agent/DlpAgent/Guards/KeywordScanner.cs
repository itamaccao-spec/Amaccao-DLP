using System.Runtime.Versioning;

namespace DlpAgent;

// Quét văn bản tìm từ khoá nhạy cảm; khớp thì tạo cảnh báo (sự kiện channel keyword).
[SupportedOSPlatform("windows")]
public sealed class KeywordScanner
{
    private readonly EnforcementState _state;
    private readonly EventReporter _events;

    public KeywordScanner(EnforcementState state, EventReporter events)
    {
        _state = state;
        _events = events;
    }

    public void Scan(string source, string? text)
    {
        foreach (var kw in KeywordRules.Match(text, _state.Keywords))
        {
            var snippet = text!.Length > 200 ? text[..200] : text;
            _events.Report("keyword", "logged", $"Phát hiện từ khoá: {kw}",
                new { keyword = kw, source, text = snippet }, captureScreenshot: false);
        }
    }
}
