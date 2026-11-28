using System.Text.Json;

namespace DlpAgent;

// Danh tính của máy sau khi enroll: deviceId + khoá riêng. Lưu ở ProgramData.
// shortcut: lưu khoá dạng chữ, chỉ dựa vào ACL thư mục (installer đặt quyền SYSTEM/Admins);
// nâng cấp mã hoá DPAPI khi làm bản MSI ở bước 12 của spec DLP.
public sealed class AgentState
{
    private static readonly string Dir =
        Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.CommonApplicationData), "AmaccaoDlp");
    private static readonly string FilePath = Path.Combine(Dir, "agent.json");

    private static readonly JsonSerializerOptions Json = new() { WriteIndented = true };

    public int? DeviceId { get; set; }
    public string? DeviceKey { get; set; }

    public bool IsEnrolled => DeviceId is > 0 && !string.IsNullOrEmpty(DeviceKey);

    public static AgentState Load()
    {
        try
        {
            if (File.Exists(FilePath))
                return JsonSerializer.Deserialize<AgentState>(File.ReadAllText(FilePath)) ?? new AgentState();
        }
        catch
        {
            // File hỏng → coi như chưa enroll, sẽ enroll lại.
        }
        return new AgentState();
    }

    public void Save()
    {
        Directory.CreateDirectory(Dir);
        File.WriteAllText(FilePath, JsonSerializer.Serialize(this, Json));
    }
}
