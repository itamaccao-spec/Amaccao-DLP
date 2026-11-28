namespace DlpAgent;

// Logic thuần để tách serial USB và quyết định cho phép — tách riêng cho dễ kiểm thử.
public static class UsbRules
{
    // PNPDeviceID dạng: USBSTOR\Disk&Ven_X&Prod_Y&Rev_1\07A1B2C3&0
    // Serial là đoạn cuối, bỏ hậu tố "&0". Rỗng nếu không tách được.
    public static string ExtractSerial(string? pnpDeviceId)
    {
        if (string.IsNullOrEmpty(pnpDeviceId)) return "";
        var parts = pnpDeviceId.Split('\\');
        var last = parts.Length > 0 ? parts[^1] : "";
        var amp = last.IndexOf('&');
        return amp > 0 ? last[..amp] : last;
    }

    // Serial rỗng (không đọc được) hoặc không có trong allowlist -> KHÔNG được phép (an toàn).
    public static bool IsAllowed(string serial, string[]? allowed)
    {
        if (string.IsNullOrEmpty(serial) || allowed is null) return false;
        return allowed.Any(s => string.Equals(s, serial, StringComparison.OrdinalIgnoreCase));
    }

#if DEBUG
    // Tự kiểm tra logic khi chạy bản DEBUG (thay unit test tạm thời cho agent).
    public static void SelfCheck()
    {
        System.Diagnostics.Debug.Assert(
            ExtractSerial(@"USBSTOR\Disk&Ven_A&Prod_B&Rev_1\07A1B2C3&0") == "07A1B2C3");
        System.Diagnostics.Debug.Assert(ExtractSerial("") == "");
        System.Diagnostics.Debug.Assert(IsAllowed("07A1B2C3", new[] { "07a1b2c3" }));
        System.Diagnostics.Debug.Assert(!IsAllowed("07A1B2C3", new[] { "OTHER" }));
        System.Diagnostics.Debug.Assert(!IsAllowed("", new[] { "" }));
    }
#endif
}
