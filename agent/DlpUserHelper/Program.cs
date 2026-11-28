using System.Windows.Forms;

namespace DlpUserHelper;

// Helper chạy trong phiên user (service DlpAgent phóng vào session). Thu app-usage, idle,
// clipboard, gõ phím theo cờ monitoring. Thoát êm nếu máy chưa enroll.
internal static class Program
{
    [STAThread]
    private static void Main()
    {
        var id = HelperClient.LoadIdentity();
        if (id is null) return;

        var client = new HelperClient(id, HelperClient.LoadServerUrl());
        using var reporter = new HelperReporter(client);
        using var policy = new PolicyCache(client);

        var alert = new KeywordAlert(policy, client);
        new AppUsageCollector(policy, reporter).Start();
        new IdleCollector(policy, reporter).Start();
        new ClipboardCollector(policy, reporter, alert).Start();
        new KeystrokeCollector(policy, reporter, alert).Install();
        _ = new LiveCapturer(client).RunAsync(CancellationToken.None);
        using var watermark = new WatermarkOverlay(policy); // tự ẩn/hiện theo cờ

        Application.Run(); // message pump cho hook bàn phím + timer clipboard + watermark
    }
}
