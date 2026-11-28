namespace DlpAgent;

// Cấu hình đọc từ appsettings.json (mục "Agent"). Bản MSI thật sẽ ghi đè khi cài.
public sealed class AgentOptions
{
    public string ServerUrl { get; set; } = "http://localhost:4000";
    public string EnrollSecret { get; set; } = "";
    public int HeartbeatSeconds { get; set; } = 60;
}
