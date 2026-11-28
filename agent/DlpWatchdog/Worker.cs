using System.Runtime.Versioning;
using System.ServiceProcess;

namespace DlpWatchdog;

// Service độc lập: nếu DlpAgent bị dừng thì bật lại. Chỉ có tác dụng khi cả hai
// đã cài làm Windows Service và watchdog chạy quyền đủ để Start service khác.
[SupportedOSPlatform("windows")]
public sealed class Worker : BackgroundService
{
    private const string TargetService = "DlpAgent";
    private static readonly TimeSpan Interval = TimeSpan.FromSeconds(30);

    private readonly ILogger<Worker> _log;

    public Worker(ILogger<Worker> log) => _log = log;

    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        using var timer = new PeriodicTimer(Interval);
        do
        {
            EnsureAgentRunning();
        } while (await WaitQuietlyAsync(timer, ct));
    }

    private void EnsureAgentRunning()
    {
        try
        {
            using var sc = new ServiceController(TargetService);
            if (sc.Status is ServiceControllerStatus.Stopped or ServiceControllerStatus.Paused)
            {
                _log.LogWarning("DlpAgent đang {Status}, bật lại", sc.Status);
                sc.Start();
            }
        }
        catch (Exception ex)
        {
            // Service chưa cài hoặc không đủ quyền — chỉ ghi log, không làm watchdog chết.
            _log.LogWarning("Không kiểm tra được DlpAgent: {Msg}", ex.Message);
        }
    }

    private static async Task<bool> WaitQuietlyAsync(PeriodicTimer timer, CancellationToken ct)
    {
        try { return await timer.WaitForNextTickAsync(ct); }
        catch (OperationCanceledException) { return false; }
    }
}
