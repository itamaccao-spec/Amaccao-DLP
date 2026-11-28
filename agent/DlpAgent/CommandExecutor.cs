using System.Diagnostics;
using System.Runtime.Versioning;
using System.Text.Json;

namespace DlpAgent;

// Thực thi lệnh điều khiển từ xa (chạy trong service SYSTEM; lệnh cần phiên user thì phóng qua SessionLauncher).
[SupportedOSPlatform("windows")]
public sealed class CommandExecutor
{
    private readonly ILogger _log;

    public CommandExecutor(ILogger log) => _log = log;

    public (string status, string result) Execute(RemoteCommand cmd)
    {
        try
        {
            switch (cmd.Type)
            {
                case "message":
                    UserNotifier.Notify("AMACCAO DLP", Arg(cmd, "text") ?? "Thông báo từ quản trị");
                    return ("done", "đã gửi thông báo");
                case "lock":
                    SessionLauncher.LaunchCommand(@"C:\Windows\System32\rundll32.exe user32.dll,LockWorkStation", _log);
                    return ("done", "đã khoá máy");
                case "logoff":
                    SessionLauncher.LogoffActive();
                    return ("done", "đã đăng xuất user");
                case "shutdown":
                    Run("shutdown.exe", "/s /t 0");
                    return ("done", "đang tắt máy");
                case "restart":
                    Run("shutdown.exe", "/r /t 0");
                    return ("done", "đang khởi động lại");
                case "run":
                    var command = Arg(cmd, "command");
                    if (string.IsNullOrWhiteSpace(command)) return ("failed", "thiếu tham số command");
                    SessionLauncher.LaunchCommand(command, _log);
                    return ("done", "đã chạy lệnh");
                default:
                    return ("failed", "chưa hỗ trợ lệnh " + cmd.Type);
            }
        }
        catch (Exception ex)
        {
            return ("failed", ex.Message);
        }
    }

    private static string? Arg(RemoteCommand c, string key) =>
        c.Args != null && c.Args.TryGetValue(key, out var v) && v.ValueKind == JsonValueKind.String
            ? v.GetString()
            : null;

    private static void Run(string file, string args) =>
        Process.Start(new ProcessStartInfo(file, args) { UseShellExecute = false, CreateNoWindow = true });
}
