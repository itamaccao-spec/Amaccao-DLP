using System.Runtime.InteropServices;
using System.Runtime.Versioning;

namespace DlpAgent;

// Phóng một tiến trình vào phiên user đang đăng nhập (từ service chạy ở session 0).
// Cần quyền SYSTEM. shortcut: chỉ xử lý console session; đa phiên (RDP) bổ sung sau.
[SupportedOSPlatform("windows")]
public static class SessionLauncher
{
    private const uint NO_SESSION = 0xFFFFFFFF;
    private const uint CREATE_UNICODE_ENVIRONMENT = 0x00000400;
    private const uint CREATE_NO_WINDOW = 0x08000000;

    // Phóng một exe cố định vào phiên user.
    public static void Launch(string exePath, ILogger log) => LaunchInternal(exePath, null, log);

    // Chạy một dòng lệnh bất kỳ trong phiên user (cho lệnh "run", "lock"...).
    // shortcut: truyền cmdLine dạng string cho CreateProcessW (hàm có thể ghi vào bộ đệm) — chấp nhận được.
    public static void LaunchCommand(string commandLine, ILogger log) => LaunchInternal(null, commandLine, log);

    // Logoff user đang đăng nhập ở console session.
    public static void LogoffActive()
    {
        var session = WTSGetActiveConsoleSessionId();
        if (session != NO_SESSION) WTSLogoffSession(IntPtr.Zero, (int)session, false);
    }

    private static void LaunchInternal(string? exePath, string? commandLine, ILogger log)
    {
        try
        {
            var session = WTSGetActiveConsoleSessionId();
            if (session == NO_SESSION) return; // chưa ai đăng nhập

            if (!WTSQueryUserToken(session, out var userToken))
            {
                log.LogWarning("WTSQueryUserToken lỗi {E}", Marshal.GetLastWin32Error());
                return;
            }
            try
            {
                if (!DuplicateTokenEx(userToken, 0, IntPtr.Zero, 2, 1, out var primary))
                {
                    log.LogWarning("DuplicateTokenEx lỗi {E}", Marshal.GetLastWin32Error());
                    return;
                }
                var env = IntPtr.Zero;
                try
                {
                    CreateEnvironmentBlock(out env, primary, false);
                    var si = new STARTUPINFO();
                    si.cb = Marshal.SizeOf<STARTUPINFO>();
                    si.lpDesktop = @"winsta0\default";

                    var ok = CreateProcessAsUser(
                        primary, exePath, commandLine, IntPtr.Zero, IntPtr.Zero, false,
                        CREATE_UNICODE_ENVIRONMENT | CREATE_NO_WINDOW, env,
                        exePath != null ? Path.GetDirectoryName(exePath) : null, ref si, out var pi);

                    if (ok)
                    {
                        CloseHandle(pi.hProcess);
                        CloseHandle(pi.hThread);
                        log.LogInformation("Đã phóng helper vào session {S}", session);
                    }
                    else
                    {
                        log.LogWarning("CreateProcessAsUser lỗi {E}", Marshal.GetLastWin32Error());
                    }
                }
                finally
                {
                    if (env != IntPtr.Zero) DestroyEnvironmentBlock(env);
                    CloseHandle(primary);
                }
            }
            finally
            {
                CloseHandle(userToken);
            }
        }
        catch (Exception ex)
        {
            log.LogWarning("Phóng helper lỗi: {Msg}", ex.Message);
        }
    }

    [DllImport("kernel32.dll")]
    private static extern uint WTSGetActiveConsoleSessionId();

    [DllImport("wtsapi32.dll", SetLastError = true)]
    private static extern bool WTSQueryUserToken(uint sessionId, out IntPtr token);

    [DllImport("wtsapi32.dll", SetLastError = true)]
    private static extern bool WTSLogoffSession(IntPtr hServer, int sessionId, bool wait);

    [DllImport("advapi32.dll", SetLastError = true)]
    private static extern bool DuplicateTokenEx(IntPtr existing, uint access, IntPtr attrs,
        int impersonationLevel, int tokenType, out IntPtr newToken);

    [DllImport("userenv.dll", SetLastError = true)]
    private static extern bool CreateEnvironmentBlock(out IntPtr env, IntPtr token, bool inherit);

    [DllImport("userenv.dll", SetLastError = true)]
    private static extern bool DestroyEnvironmentBlock(IntPtr env);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool CloseHandle(IntPtr handle);

    [DllImport("advapi32.dll", SetLastError = true, CharSet = CharSet.Unicode)]
    private static extern bool CreateProcessAsUser(IntPtr token, string? appName, string? cmdLine,
        IntPtr procAttrs, IntPtr threadAttrs, bool inherit, uint flags, IntPtr env,
        string? curDir, ref STARTUPINFO si, out PROCESS_INFORMATION pi);

    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    private struct STARTUPINFO
    {
        public int cb;
        public string? lpReserved;
        public string? lpDesktop;
        public string? lpTitle;
        public int dwX, dwY, dwXSize, dwYSize, dwXCountChars, dwYCountChars, dwFillAttribute, dwFlags;
        public short wShowWindow, cbReserved2;
        public IntPtr lpReserved2, hStdInput, hStdOutput, hStdError;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct PROCESS_INFORMATION
    {
        public IntPtr hProcess, hThread;
        public int dwProcessId, dwThreadId;
    }
}
