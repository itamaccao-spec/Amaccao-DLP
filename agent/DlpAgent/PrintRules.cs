namespace DlpAgent;

public static class PrintRules
{
    // Win32_PrintJob.Name dạng "Tên máy in,JobId" -> lấy phần tên máy in.
    public static string ExtractPrinter(string? jobName)
    {
        if (string.IsNullOrEmpty(jobName)) return "";
        var comma = jobName.IndexOf(',');
        return (comma > 0 ? jobName[..comma] : jobName).Trim();
    }

    // Quyết định cho in. Allowlist RỖNG = chưa cấu hình -> KHÔNG hạn chế (tránh chặn nhầm cả công ty).
    // Có cấu hình thì chỉ máy in trong danh sách mới được in.
    public static bool IsAllowed(string printer, string[]? allowed)
    {
        if (allowed is null || allowed.Length == 0) return true;
        if (string.IsNullOrEmpty(printer)) return true;
        return allowed.Any(p => string.Equals(p, printer, StringComparison.OrdinalIgnoreCase));
    }

#if DEBUG
    public static void SelfCheck()
    {
        System.Diagnostics.Debug.Assert(ExtractPrinter("HP LaserJet,12") == "HP LaserJet");
        System.Diagnostics.Debug.Assert(IsAllowed("HP", null));            // chưa cấu hình -> cho in
        System.Diagnostics.Debug.Assert(IsAllowed("HP", new[] { "hp" }));  // trong danh sách
        System.Diagnostics.Debug.Assert(!IsAllowed("Canon", new[] { "HP" }));
    }
#endif
}
