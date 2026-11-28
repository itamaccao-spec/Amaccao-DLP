using System.Runtime.InteropServices;

namespace DlpAgent;

// Hiện thông báo cho user đang đăng nhập, kể cả khi agent chạy ở session 0 (Windows Service).
// Dùng WTSSendMessage nên không cần tiến trình helper riêng.
public static class UserNotifier
{
    [DllImport("kernel32.dll")]
    private static extern uint WTSGetActiveConsoleSessionId();

    [DllImport("wtsapi32.dll", SetLastError = true, CharSet = CharSet.Unicode)]
    private static extern bool WTSSendMessage(
        IntPtr hServer, int sessionId, string title, int titleBytes,
        string message, int messageBytes, int style, int timeout, out int response, bool wait);

    private const int MB_OK = 0x0, MB_ICONWARNING = 0x30;
    private const uint NO_SESSION = 0xFFFFFFFF;

    public static void Notify(string title, string message)
    {
        try
        {
            uint session = WTSGetActiveConsoleSessionId();
            if (session == NO_SESSION) return; // không có ai đăng nhập
            // Unicode: độ dài tính bằng byte = số ký tự * 2.
            WTSSendMessage(IntPtr.Zero, (int)session, title, title.Length * 2,
                message, message.Length * 2, MB_OK | MB_ICONWARNING, 0, out _, false);
        }
        catch
        {
            // Thông báo lỗi tuyệt đối không được làm sập agent.
        }
    }
}
