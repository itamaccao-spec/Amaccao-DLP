using System.Runtime.InteropServices;
using System.Text;
using System.Windows.Forms;

namespace DlpUserHelper;

// ⚠ RẤT nhạy cảm + dễ bị AV gắn cờ: ghi phím gõ (keylogger). Chỉ chạy khi captureKeystrokes = true.
// Hook WH_KEYBOARD_LL cần message loop (Application.Run ở Program). Gom rồi gửi mỗi 10 giây.
public sealed class KeystrokeCollector
{
    private readonly PolicyCache _policy;
    private readonly HelperReporter _reporter;
    private readonly KeywordAlert _alert;
    private readonly Native.LowLevelKeyboardProc _proc; // giữ tham chiếu để không bị GC
    private readonly StringBuilder _buf = new();
    private readonly System.Windows.Forms.Timer _flush = new() { Interval = 10000 };
    private IntPtr _hook = IntPtr.Zero;

    public KeystrokeCollector(PolicyCache policy, HelperReporter reporter, KeywordAlert alert)
    {
        _policy = policy;
        _reporter = reporter;
        _alert = alert;
        _proc = HookCallback;
        _flush.Tick += (_, _) => Flush();
    }

    public void Install()
    {
        _hook = Native.SetWindowsHookEx(Native.WH_KEYBOARD_LL, _proc, Native.GetModuleHandle(null), 0);
        _flush.Start();
    }

    private IntPtr HookCallback(int nCode, IntPtr wParam, IntPtr lParam)
    {
        if (nCode >= 0 && _policy.Mon.CaptureKeystrokes &&
            (wParam == Native.WM_KEYDOWN || wParam == Native.WM_SYSKEYDOWN))
        {
            Append((Keys)Marshal.ReadInt32(lParam));
        }
        return Native.CallNextHookEx(_hook, nCode, wParam, lParam);
    }

    private void Append(Keys key)
    {
        string s = key switch
        {
            >= Keys.A and <= Keys.Z => key.ToString().ToLowerInvariant(),
            >= Keys.D0 and <= Keys.D9 => ((char)('0' + (key - Keys.D0))).ToString(),
            Keys.Space => " ",
            Keys.Return => "\n",
            Keys.Back => "[←]",
            Keys.Tab => "\t",
            _ => $"[{key}]",
        };
        lock (_buf)
        {
            if (_buf.Length < 4000) _buf.Append(s);
        }
    }

    private void Flush()
    {
        string text;
        lock (_buf)
        {
            if (_buf.Length == 0) return;
            text = _buf.ToString();
            _buf.Clear();
        }
        _reporter.Log("keystroke", new { window = Native.ForegroundTitle(), text });
        _alert.Check("keystroke", text); // khớp từ khoá nhạy cảm thì cảnh báo
    }
}
