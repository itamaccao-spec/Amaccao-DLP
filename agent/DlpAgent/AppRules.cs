namespace DlpAgent;

// Logic thuần: tên tiến trình có nằm trong danh sách cấm không (so khớp không phân biệt hoa/thường,
// chấp nhận khai báo có/không có đuôi .exe).
public static class AppRules
{
    public static bool IsBlocked(string? processName, string[]? blocked)
    {
        if (string.IsNullOrEmpty(processName) || blocked is null) return false;
        var name = Normalize(processName);
        return blocked.Any(b => Normalize(b) == name);
    }

    private static string Normalize(string s)
    {
        s = s.Trim().ToLowerInvariant();
        return s.EndsWith(".exe") ? s[..^4] : s;
    }

#if DEBUG
    public static void SelfCheck()
    {
        System.Diagnostics.Debug.Assert(IsBlocked("Zalo.exe", new[] { "zalo.exe" }));
        System.Diagnostics.Debug.Assert(IsBlocked("zalo", new[] { "zalo.exe" }));
        System.Diagnostics.Debug.Assert(IsBlocked("ZALO.EXE", new[] { "zalo" }));
        System.Diagnostics.Debug.Assert(!IsBlocked("word.exe", new[] { "zalo.exe" }));
        System.Diagnostics.Debug.Assert(!IsBlocked("", new[] { "zalo.exe" }));
    }
#endif
}
