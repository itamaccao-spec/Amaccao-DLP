using System.Windows.Forms;

namespace DlpUserHelper;

// ⚠ Nhạy cảm: ghi nội dung clipboard (văn bản). Chỉ chạy khi captureClipboard = true.
// Poll trên luồng UI (STA) vì Clipboard cần STA. Chỉ lấy khi nội dung đổi.
public sealed class ClipboardCollector
{
    private readonly PolicyCache _policy;
    private readonly HelperReporter _reporter;
    private readonly KeywordAlert _alert;
    private readonly System.Windows.Forms.Timer _timer = new() { Interval = 2000 };
    private string _last = "";

    public ClipboardCollector(PolicyCache policy, HelperReporter reporter, KeywordAlert alert)
    {
        _policy = policy;
        _reporter = reporter;
        _alert = alert;
        _timer.Tick += (_, _) => Tick();
    }

    public void Start() => _timer.Start();

    private void Tick()
    {
        if (!_policy.Mon.CaptureClipboard) return;
        try
        {
            if (!Clipboard.ContainsText()) return;
            var text = Clipboard.GetText();
            if (text.Length == 0 || text == _last) return;
            _last = text;
            _reporter.Log("clipboard", new { text = text.Length > 500 ? text[..500] : text });
            _alert.Check("clipboard", text); // khớp từ khoá nhạy cảm thì cảnh báo
        }
        catch
        {
            // clipboard đang bị tiến trình khác giữ -> bỏ qua lần này
        }
    }
}
