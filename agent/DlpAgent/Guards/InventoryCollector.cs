using Microsoft.Win32;
using System.Management;
using System.Runtime.Versioning;

namespace DlpAgent;

// Kiểm kê phần cứng (WMI) + phần mềm đã cài (registry), gửi server 6 giờ/lần.
// So với lần trước để báo phần mềm mới cài / đã gỡ (activity software_install/remove).
[SupportedOSPlatform("windows")]
public sealed class InventoryCollector
{
    private static readonly string LastFile = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.CommonApplicationData),
        "AmaccaoDlp", "software.txt");

    private readonly DlpApiClient _api;
    private readonly AgentState _state;
    private readonly ActivityReporter _reporter;
    private readonly ILogger _log;

    public InventoryCollector(DlpApiClient api, AgentState state, ActivityReporter reporter, ILogger log)
    {
        _api = api;
        _state = state;
        _reporter = reporter;
        _log = log;
    }

    public async Task RunAsync(CancellationToken ct)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromHours(6));
        do
        {
            await CollectOnce(ct);
        } while (await SafeWait(timer, ct));
    }

    private async Task CollectOnce(CancellationToken ct)
    {
        try
        {
            var hardware = GatherHardware();
            var software = GatherSoftware();
            await _api.SendInventoryAsync(_state.DeviceId!.Value, _state.DeviceKey!,
                new { hardware, software }, ct);
            DiffAndReport(software);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            _log.LogWarning("Kiểm kê lỗi: {Msg}", ex.Message);
        }
    }

    private void DiffAndReport(List<Dictionary<string, string>> software)
    {
        var newSet = software.Select(s => $"{s["name"]}|{s.GetValueOrDefault("version", "")}").ToHashSet();
        var hadBaseline = File.Exists(LastFile);
        var oldSet = hadBaseline
            ? File.ReadAllLines(LastFile).Where(l => l.Length > 0).ToHashSet()
            : new HashSet<string>();

        if (hadBaseline) // lần đầu chỉ lập mốc, không báo cả danh sách là "mới cài"
        {
            var (installed, removed) = SoftwareDiff.Diff(oldSet, newSet);
            foreach (var s in installed) _reporter.Log("software_install", new { item = s });
            foreach (var s in removed) _reporter.Log("software_remove", new { item = s });
        }
        Directory.CreateDirectory(Path.GetDirectoryName(LastFile)!);
        File.WriteAllLines(LastFile, newSet);
    }

    private static object GatherHardware()
    {
        string cs = "", model = "", cpu = "", os = "";
        long ramBytes = 0;
        First("SELECT Manufacturer, Model, TotalPhysicalMemory FROM Win32_ComputerSystem", mo =>
        {
            cs = mo["Manufacturer"] as string ?? "";
            model = mo["Model"] as string ?? "";
            ramBytes = ToLong(mo["TotalPhysicalMemory"]);
        });
        First("SELECT Name FROM Win32_Processor", mo => cpu = mo["Name"] as string ?? "");
        First("SELECT Caption, Version FROM Win32_OperatingSystem",
            mo => os = $"{mo["Caption"]} ({mo["Version"]})");
        return new
        {
            manufacturer = cs,
            model,
            cpu,
            os,
            ramGb = Math.Round(ramBytes / 1024.0 / 1024 / 1024, 1),
        };
    }

    // Đọc danh sách phần mềm từ các key Uninstall (64-bit, 32-bit, HKCU).
    private static List<Dictionary<string, string>> GatherSoftware()
    {
        var result = new List<Dictionary<string, string>>();
        var seen = new HashSet<string>();
        ReadUninstall(RegistryHive.LocalMachine, RegistryView.Registry64, result, seen);
        ReadUninstall(RegistryHive.LocalMachine, RegistryView.Registry32, result, seen);
        ReadUninstall(RegistryHive.CurrentUser, RegistryView.Default, result, seen);
        return result;
    }

    private static void ReadUninstall(
        RegistryHive hive, RegistryView view, List<Dictionary<string, string>> result, HashSet<string> seen)
    {
        try
        {
            using var baseKey = RegistryKey.OpenBaseKey(hive, view);
            using var uninstall = baseKey.OpenSubKey(
                @"SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall");
            if (uninstall is null) return;
            foreach (var name in uninstall.GetSubKeyNames())
            {
                using var app = uninstall.OpenSubKey(name);
                var display = app?.GetValue("DisplayName") as string;
                if (string.IsNullOrWhiteSpace(display)) continue;
                var version = app?.GetValue("DisplayVersion") as string ?? "";
                var key = $"{display}|{version}";
                if (!seen.Add(key)) continue;
                result.Add(new Dictionary<string, string>
                {
                    ["name"] = display,
                    ["version"] = version,
                    ["publisher"] = app?.GetValue("Publisher") as string ?? "",
                });
            }
        }
        catch
        {
            // key không đọc được -> bỏ qua
        }
    }

    private static void First(string query, Action<ManagementBaseObject> use)
    {
        try
        {
            using var s = new ManagementObjectSearcher(query);
            foreach (ManagementBaseObject mo in s.Get()) { use(mo); break; }
        }
        catch
        {
            // WMI lỗi -> bỏ qua trường đó
        }
    }

    private static long ToLong(object? v) => long.TryParse(v?.ToString(), out var n) ? n : 0;

    private static async Task<bool> SafeWait(PeriodicTimer t, CancellationToken ct)
    {
        try { return await t.WaitForNextTickAsync(ct); }
        catch (OperationCanceledException) { return false; }
    }
}
