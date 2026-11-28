namespace DlpAgent;

// Thuần: so sánh phiên bản dạng x.y.z.
public static class VersionRules
{
    public static bool IsNewer(string? latest, string current)
    {
        if (string.IsNullOrEmpty(latest)) return false;
        var a = Parse(latest);
        var b = Parse(current);
        for (int i = 0; i < 3; i++)
            if (a[i] != b[i]) return a[i] > b[i];
        return false;
    }

    private static int[] Parse(string v)
    {
        var parts = v.Split('.');
        var r = new int[3];
        for (int i = 0; i < 3 && i < parts.Length; i++) int.TryParse(parts[i], out r[i]);
        return r;
    }

#if DEBUG
    public static void SelfCheck()
    {
        System.Diagnostics.Debug.Assert(IsNewer("1.0.1", "1.0.0"));
        System.Diagnostics.Debug.Assert(IsNewer("1.1.0", "1.0.9"));
        System.Diagnostics.Debug.Assert(!IsNewer("1.0.0", "1.0.0"));
        System.Diagnostics.Debug.Assert(!IsNewer(null, "1.0.0"));
        System.Diagnostics.Debug.Assert(!IsNewer("0.9.9", "1.0.0"));
    }
#endif
}
