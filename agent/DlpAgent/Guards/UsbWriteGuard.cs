using Microsoft.Win32;
using System.Runtime.Versioning;

namespace DlpAgent;

// Cấm copy RA USB bằng cách đặt USB sang chế độ chỉ-đọc (WriteProtect máy-rộng).
// Khác UsbGuard (chặn hẳn thiết bị): ở đây vẫn cho đọc, chỉ cấm ghi.
// shortcut: có hiệu lực ở lần gắn thiết bị kế tiếp; cần quyền admin (service SYSTEM có).
[SupportedOSPlatform("windows")]
public sealed class UsbWriteGuard
{
    private const string KeyPath = @"SYSTEM\CurrentControlSet\Control\StorageDevicePolicies";
    private readonly ILogger _log;
    private bool? _last;

    public UsbWriteGuard(ILogger log) => _log = log;

    public void Apply(bool blockWrite)
    {
        if (_last == blockWrite) return; // không đổi -> khỏi ghi registry
        try
        {
            using var key = Registry.LocalMachine.CreateSubKey(KeyPath);
            key.SetValue("WriteProtect", blockWrite ? 1 : 0, RegistryValueKind.DWord);
            _last = blockWrite;
            _log.LogInformation("UsbWriteGuard: USB {State}", blockWrite ? "chỉ đọc (cấm ghi)" : "cho ghi");
        }
        catch (Exception ex)
        {
            _log.LogWarning("UsbWriteGuard ghi registry lỗi: {Msg}", ex.Message);
        }
    }
}
